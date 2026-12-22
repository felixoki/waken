import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import {
  EntityConfig,
  EntityName,
  Event,
  FactName,
  MapName,
  Mood,
  TimePhase,
} from "../types";
import { CROWD_MIN, DAY, PHASE_STARTS } from "../globals";
import { configs } from "../configs";
import { MapLoader } from "../loaders/Map";
import { timetable } from "../story/schedule";
import { conditions, StoryContext } from "../story/conditions";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const villager = (away: boolean, map = MapName.VILLAGE): EntityConfig =>
  ({
    id: `v${Math.random()}`,
    name: EntityName.VISITOR1,
    map,
    anchor: { map, x: 0, y: 0 },
    away,
  }) as EntityConfig;

const crowd = (entities: EntityConfig[]) => {
  const runs: { id: string; running: boolean }[] = [];
  const broadcast = handlers.broadcast.entity;
  handlers.broadcast.entity = ((
    _io: Server,
    _world: World,
    event: Event,
    data: { id: string; running: boolean },
  ) => {
    if (event === Event.ENTITY_RUN) runs.push(data);
  }) as typeof broadcast;

  const world = {
    entities: { all: entities },
    chunks: { getChunkByEntity: () => undefined },
  } as unknown as World;

  handlers.schedule.crowd(world, {} as Server);
  handlers.broadcast.entity = broadcast;
  return runs;
};

describe("village crowd", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("runs while enough villagers are out on its map", () => {
    const people = {
      id: "people",
      name: EntityName.PEOPLE,
      map: MapName.VILLAGE,
    } as EntityConfig;
    const out = Array.from({ length: CROWD_MIN }, () => villager(false));

    assert.deepEqual(crowd([people, ...out]), [
      { id: "people", running: true },
    ]);
    assert.deepEqual(crowd([people, ...out]), []);

    out[0].away = true;
    assert.deepEqual(crowd([people, ...out]), [
      { id: "people", running: false },
    ]);

    out[0].away = false;
    out[1].map = MapName.TAVERN;
    assert.deepEqual(crowd([people, ...out]), []);
  });

  test("the real schedules fill the village by day and empty it at night", () => {
    const loader = new MapLoader();
    const spots = new Map<string, MapName>();
    for (const [name, config] of Object.entries(configs.maps)) {
      if (!config.json) continue;
      for (const [spot] of loader.parseSpots(
        name as MapName,
        loader.load(config.json),
      ))
        spots.set(spot, name as MapName);
    }

    const village = loader
      .parseEntities(
        MapName.VILLAGE,
        loader.load(configs.maps[MapName.VILLAGE].json!),
      )
      .filter((e) => configs.schedules[e.name] && e.anchor);

    const count = (tier: number, raining: boolean, progress: number) => {
      const context = {
        facts: { [FactName.TIER]: tier, [FactName.DAY]: 5 },
        flagged: () => false,
        present: () => true,
        at: () => false,
        stock: () => 0,
        tamed: () => false,
        raining,
      } as unknown as StoryContext;

      let phase = TimePhase.DAWN;
      for (const start of PHASE_STARTS)
        if (progress >= start.start) phase = start.phase;

      return village.filter((e) => {
        const placement = timetable.place(
          configs.schedules[e.name],
          { phase, progress, day: 5 },
          e.name,
          false,
          (when) => conditions.passes(when, context),
        );
        if ("away" in placement) return false;
        if ("spot" in placement) return spots.get(placement.spot) === MapName.VILLAGE;
        return true;
      }).length;
    };

    for (const tier of [1, 2, 3])
      for (const raining of [false, true]) {
        assert.ok(count(tier, raining, 0.3) >= CROWD_MIN, `tier ${tier} midday`);
        assert.ok(count(tier, raining, 0.8) < CROWD_MIN, `tier ${tier} night`);
      }
  });
});

describe("nightmares", () => {
  const PACERS = [
    EntityName.CITIZEN1,
    EntityName.CITIZEN2,
    EntityName.CITIZEN7,
    EntityName.CITIZEN13,
  ];

  const night = (days = 0, rested = 0) => {
    const time = { current: 0, days, phase: TimePhase.DAWN };
    const entities = [...PACERS, EntityName.CITIZEN3].map(
      (name) =>
        ({
          id: name,
          name,
          map: MapName.VILLAGE,
          anchor: { map: MapName.VILLAGE, x: 0, y: 0 },
        }) as EntityConfig,
    );
    const world = {
      entities: { all: entities },
      chunks: {
        getChunkByEntity: () => undefined,
        removeEntity: () => {},
        registerEntity: () => {},
        toChunkKey: () => "",
      },
      spots: new Map(),
      items: { get: () => 0 },
      isRaining: () => false,
      story: { rested, has: () => false },
      economy: { getMood: () => Mood.HAPPY, getTier: () => 1 },
      getTime: () => ({ ...time }),
    } as unknown as World;

    const step = (progress: number) => {
      time.current = progress * DAY;
      time.phase = PHASE_STARTS.filter((p) => progress >= p.start).at(-1)!.phase;

      const broadcast = handlers.broadcast.entity;
      handlers.broadcast.entity = (() => {}) as typeof broadcast;
      handlers.schedule.apply(world, {} as Server);
      handlers.broadcast.entity = broadcast;

      return entities.filter((entity) => entity.restless);
    };

    return { time, entities, world, step };
  };

  const STEPS = Array.from({ length: 200 }, (_, i) => i / 200);

  test("only one villager paces at a time, outside and at night", () => {
    const seen = new Set<EntityName>();
    let shared = 0;

    for (let day = 0; day < 40; day++) {
      const { step, entities } = night(day);
      const tonight = new Set<EntityName>();

      for (const progress of STEPS) {
        const pacing = step(progress);
        assert.ok(pacing.length <= 1);

        for (const entity of pacing) {
          assert.ok(progress >= 0.6);
          assert.ok(!entity.away);
          tonight.add(entity.name);
          seen.add(entity.name);
        }
      }

      assert.ok(!entities.at(-1)!.restless);
      if (tonight.size > 1) shared++;
    }

    assert.deepEqual([...seen].sort(), [...PACERS].sort());
    assert.ok(shared > 0);
  });

  test("the next one waits while the last is still being talked to", () => {
    const { step } = night(1);
    let held: EntityConfig | undefined;

    for (const progress of STEPS) {
      const pacing = step(progress);
      if (!held && pacing.length) {
        held = pacing[0];
        held.isLocked = true;
      }
      if (held) assert.deepEqual(pacing, [held]);
    }

    assert.ok(held);
    held.isLocked = false;
    assert.ok(!step(0.1).length);
  });

  test("a nightmare shows in what they say until the next day is over", () => {
    const { step, time, world } = night(1);
    const { mood } = handlers.village;
    const pacer = STEPS.map(step).find((pacing) => pacing.length)![0];

    assert.equal(mood(world, pacer.name), Mood.SLEEPLESS);
    time.days = 2;
    assert.equal(mood(world, pacer.name), Mood.SLEEPLESS);
    time.days = 3;
    assert.equal(mood(world, pacer.name), Mood.HAPPY);
  });

  test("bedding makes nightmares rarer", () => {
    const count = (rested: number) =>
      Array.from({ length: 300 }, (_, day) =>
        handlers.village.nightmare(night(day, rested).world, PACERS[0]),
      ).filter(Boolean).length;

    assert.ok(count(1) > 0);
    assert.ok(count(1) < count(0));
  });
});
