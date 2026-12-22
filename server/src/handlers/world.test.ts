import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { handlers } from "./index";
import { World } from "../World";
import { Server } from "socket.io";
import {
  ComponentName,
  EntityConfig,
  EntityName,
  ImprovementName,
  LooseKind,
  MapName,
  StoryFlag,
  TimePhase,
  VillageState,
  WeatherName,
} from "../types";
import { configs } from "../configs";
import { converter } from "../story/converter";
import { save } from "../db/save";
import { load } from "../db/load";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";
import { DAY } from "../globals";

const server = () =>
  ({ emit: () => true, to: () => ({ emit: () => true }) }) as unknown as Server;

const named = (component: ComponentName) =>
  (Object.keys(configs.entities) as EntityName[]).find((name) =>
    configs.entities[name]?.components.some((c) => c.name === component),
  )!;

const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));

const entity = (id: string, map: MapName, name = EntityName.WOOD): EntityConfig =>
  ({ id, map, name, x: 0, y: 0 }) as EntityConfig;

describe("world persistence", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("save leaves out entities on instanced maps", async () => {
    let saved: EntityConfig[] = [];
    save.world = (async (_: string, state: { entities: EntityConfig[] }) => {
      saved = state.entities;
    }) as typeof save.world;

    const world = {
      entities: {
        all: [entity("v", MapName.VILLAGE), entity("f", MapName.FOREST)],
      },
      players: { all: [], get: () => undefined },
      getTime: () => ({}),
      relics: { snapshot: () => [] },
      story: { snapshot: () => ({}) },
      economy: { state: () => ({}) },
      weather: { current: WeatherName.CLOUDY, remaining: 0, lightning: 0 },
    } as unknown as World;

    await handlers.world.save("w", world);

    assert.deepEqual(
      saved.map((e) => e.id),
      ["v"],
    );
  });

  test("restore drops entities on instanced maps from old saves", async () => {
    load.world = (async () => ({
      entities: [
        entity("v", MapName.VILLAGE),
        entity("f", MapName.FOREST),
        entity("d", MapName.DUNGEON),
      ],
    })) as unknown as typeof load.world;

    const added: string[] = [];
    const world = {
      entities: {
        add: (id: string) => added.push(id),
        spawners: { get: () => undefined },
      },
      chunks: { registerEntity: () => {} },
      dropped: { add: () => {} },
    } as unknown as World;

    await handlers.world.restore("w", world);

    assert.ok(added.includes("v"));
    assert.ok(!added.includes("f"));
    assert.ok(!added.includes("d"));
  });

  test("restore re-reads map lights instead of trusting the save", async () => {
    load.world = (async () => ({
      entities: [entity("v", MapName.VILLAGE), entity("stale", MapName.VILLAGE, EntityName.LIGHT)],
    })) as unknown as typeof load.world;

    const added = new Map<string, EntityConfig>();
    const world = {
      entities: {
        add: (id: string, config: EntityConfig) => added.set(id, config),
        spawners: { get: () => undefined },
      },
      chunks: { registerEntity: () => {} },
      dropped: { add: () => {} },
    } as unknown as World;

    await handlers.world.restore("w", world);

    const lights = [...added.values()].filter((e) => e.name === EntityName.LIGHT);
    assert.ok(!added.has("stale"));
    assert.ok(added.has("v"));
    assert.deepEqual(
      lights.map((e) => e.map).sort(),
      [MapName.BATHHOUSE, MapName.BLACKSMITH_HOUSE, MapName.GLASSBLOWER_HOUSE, MapName.HERBALIST_HOUSE, MapName.VILLAGE].sort(),
    );
  });

  test("restore tracks loose items for decay, except relics", async () => {
    load.world = (async () => ({
      entities: [
        { ...entity("loot", MapName.VILLAGE), loose: LooseKind.LOOT },
        { ...entity("drop", MapName.VILLAGE), loose: LooseKind.DROP, dropped: true },
        { ...entity("relic", MapName.VILLAGE, EntityName.SILVER_SWORD), loose: LooseKind.DROP },
        entity("placed", MapName.VILLAGE),
      ],
    })) as unknown as typeof load.world;

    const dropped = new Set<string>();
    const world = {
      entities: { add: () => {}, spawners: { get: () => undefined } },
      chunks: { registerEntity: () => {} },
      dropped,
    } as unknown as World;

    await handlers.world.restore("w", world);

    assert.deepEqual([...dropped].sort(), ["drop", "loot"]);
  });

  test("restore keeps loose items' game-clock age and gives old saves a fresh lifetime", async () => {
    const now = 3 * DAY + 100;
    load.world = (async () => ({
      time: { days: 3, current: 100 },
      entities: [
        { ...entity("aged", MapName.VILLAGE), loose: LooseKind.LOOT, droppedAt: now - 1000 },
        { ...entity("legacy", MapName.VILLAGE), loose: LooseKind.LOOT, createdAt: 0 },
        { ...entity("ahead", MapName.VILLAGE), loose: LooseKind.DROP, droppedAt: now + 5000 },
      ],
    })) as unknown as typeof load.world;

    const added = new Map<string, EntityConfig>();
    const world = {
      entities: {
        add: (id: string, config: EntityConfig) => added.set(id, config),
        spawners: { get: () => undefined },
      },
      chunks: { registerEntity: () => {} },
      dropped: new Set<string>(),
      setTime: () => {},
    } as unknown as World;

    await handlers.world.restore("w", world);

    assert.equal(added.get("aged")?.droppedAt, now - 1000);
    assert.equal(added.get("legacy")?.droppedAt, now);
    assert.equal(added.get("ahead")?.droppedAt, now);
  });

  test("restore clears locks saved mid-use", async () => {
    load.world = (async () => ({
      entities: [
        {
          ...entity("chest", MapName.VILLAGE, EntityName.CHEST1),
          isLocked: true,
          lockedBy: "player1",
        },
        { ...entity("npc", MapName.VILLAGE, EntityName.STUDENT), isLocked: true },
      ],
    })) as unknown as typeof load.world;

    const added: EntityConfig[] = [];
    const world = {
      entities: {
        add: (_: string, e: EntityConfig) => added.push(e),
        spawners: { get: () => undefined },
      },
      chunks: { registerEntity: () => {} },
      dropped: { add: () => {} },
    } as unknown as World;

    await handlers.world.restore("w", world);

    for (const id of ["chest", "npc"]) {
      const restored = added.find((e) => e.id === id);
      assert.equal(restored?.isLocked, false);
      assert.equal(restored?.lockedBy, undefined);
    }
  });

  test("save includes weather and meatEaten", async () => {
    let saved: Parameters<typeof save.world>[1] | undefined;
    save.world = (async (_: string, state: Parameters<typeof save.world>[1]) => {
      saved = state;
    }) as typeof save.world;

    const world = {
      entities: { all: [] },
      players: { all: [], get: () => undefined },
      getTime: () => ({}),
      relics: { snapshot: () => [] },
      story: { snapshot: () => ({}) },
      economy: { state: () => ({ meatEaten: true }) },
      weather: {
        current: WeatherName.STORM,
        remaining: 4000,
        lightning: 900,
        soaked: 123,
        waded: 456,
      },
    } as unknown as World;

    await handlers.world.save("w", world);

    assert.deepEqual(saved?.weather, {
      current: WeatherName.STORM,
      remaining: 4000,
      lightning: 900,
    });
    assert.equal(saved?.economy.meatEaten, true);
  });

  test("restore applies saved weather and ignores unknown names", async () => {
    const restore = async (current: string) => {
      load.world = (async () => ({
        weather: { current, remaining: 4000, lightning: 900 },
      })) as unknown as typeof load.world;

      const world = {
        weather: {
          current: WeatherName.CLOUDY,
          remaining: 0,
          lightning: 0,
          soaked: 0,
          waded: 0,
        },
      } as unknown as World;

      await handlers.world.restore("w", world);
      return world.weather;
    };

    const rain = await restore(WeatherName.RAIN);
    assert.equal(rain.current, WeatherName.RAIN);
    assert.equal(rain.remaining, 4000);
    assert.equal(rain.lightning, 900);

    const unknown = await restore("hail");
    assert.equal(unknown.current, WeatherName.CLOUDY);
    assert.equal(unknown.remaining, 0);
  });

  test("a played world survives save and restore", async () => {
    const before = new World(server());
    before.load();

    before.setTime({ days: 3, current: 5000, phase: TimePhase.DAY });
    const now = converter.clock(before.getTime());
    before.weather.current = WeatherName.RAIN;
    before.weather.remaining = 1234;
    before.story.set(StoryFlag.BARREN_BUCKET);
    before.story.befriend(EntityName.BLACKSMITH);
    before.story.setLean(EntityName.BLACKSMITH, 2);
    before.story.village = VillageState.STRAINED;
    before.story.cultDays = 2;
    before.economy.setTier(2);
    before.economy.improve(ImprovementName.STORAGE);
    before.economy.meatEaten = true;
    before.relics.claim(EntityName.SILVER_SWORD, "p1");

    const village = (id: string, name: EntityName, extra: Partial<EntityConfig>) =>
      before.entities.add(id, {
        id,
        name,
        map: MapName.VILLAGE,
        x: 100,
        y: 100,
        health: 10,
        maxHealth: 10,
        createdAt: 0,
        isLocked: false,
        ...extra,
      });

    village("chest", named(ComponentName.STORAGE), {
      storing: [{ name: EntityName.WOOD, quantity: 12, stackable: true }, null],
    });
    village("crop", named(ComponentName.GROWABLE), {
      crop: { growth: 1, watered: true, plantedAt: now - 900, wateredAt: now - 100, thirstyAt: now - 50 },
    });
    village("pet", named(ComponentName.CAPTURABLE), {
      tame: { isTamed: true, fedAt: now - 300, follows: "p1" },
    });
    village("drop", EntityName.WOOD, { loose: LooseKind.DROP, droppedAt: now - 1000, quantity: 3 });

    let saved: unknown;
    save.world = (async (_: string, state: unknown) => {
      saved = plain(state);
    }) as typeof save.world;
    save.player = (async () => {}) as typeof save.player;
    await handlers.world.save("w", before);

    load.world = (async () => saved) as unknown as typeof load.world;
    const after = new World(server());
    await handlers.world.restore("w", after);

    const reread = new Set([EntityName.ZONE, EntityName.LIGHT]);
    const kept = (world: World) =>
      world.entities.all.filter((e) => !reread.has(e.name)).sort((a, b) => a.id.localeCompare(b.id));
    const count = (world: World, name: EntityName) =>
      world.entities.all.filter((e) => e.name === name).length;

    assert.deepEqual(plain(kept(after)), plain(kept(before)));
    assert.equal(count(after, EntityName.ZONE), count(before, EntityName.ZONE));
    assert.equal(count(after, EntityName.LIGHT), count(before, EntityName.LIGHT));
    assert.ok(after.dropped.has("drop"));
    assert.deepEqual(after.getTime(), before.getTime());
    assert.equal(after.weather.current, WeatherName.RAIN);
    assert.equal(after.weather.remaining, 1234);
    assert.deepEqual(after.story.snapshot(), before.story.snapshot());
    assert.deepEqual(plain(after.economy.state()), plain(before.economy.state()));
    assert.deepEqual(
      after.relics.snapshot(() => true),
      before.relics.snapshot(() => true),
    );
  });
});
