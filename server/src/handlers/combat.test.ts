import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import { configs } from "../configs";
import { EffectName, Event, Hit, MapName, SpellName } from "../types";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

after(async () => {
  redis.disconnect();
  await pg.end();
});

const setup = () => {
  const emitted: Event[] = [];
  const reflected: unknown[] = [];
  const record = (event: Event, data?: { reflected?: boolean }) => {
    emitted.push(event);
    if (data?.reflected) reflected.push(data);
  };
  const caster = {
    id: "p1",
    socketId: "s1",
    map: MapName.FOREST,
    health: 100,
    isDead: false,
    x: 0,
    y: 0,
    effects: [],
    inventory: [],
    robe: [],
  };
  const goblin = {
    id: "g1",
    name: "goblin1",
    map: MapName.FOREST,
    health: 100,
    x: 10,
    y: 0,
    effects: [] as { name: EffectName }[],
  };
  const socket = {
    id: "s1",
    emit: record,
    to: () => ({ emit: record }),
  } as unknown as Socket;
  const io = {
    to: () => ({ emit: record, except: () => ({ emit: record }) }),
  } as unknown as Server;
  const world = {
    staged: new Set<string>(),
    affected: new Set<string>(),
    zones: { at: () => [] },
    parties: { getByPlayerId: () => undefined },
    chunks: {
      getChunkByEntity: () => "forest:0:0",
      toChunkKey: () => "forest:0:0",
    },
    players: {
      get: (id: string) => (id === caster.id ? caster : undefined),
      update: (_id: string, changes: object) => Object.assign(caster, changes),
    },
    entities: {
      get: (id: string) => (id === goblin.id ? goblin : undefined),
      update: (_id: string, changes: object) => Object.assign(goblin, changes),
    },
  } as unknown as World;

  return { emitted, reflected, caster, goblin, socket, io, world };
};

describe("combat.hit", () => {
  test("a hit without damage applies its effects and hurts no one", () => {
    const { emitted, goblin, socket, io, world } = setup();
    const grease = configs.spells[SpellName.GREASE];
    const hit = {
      attackerId: "p1",
      targetId: "g1",
      config: { ...grease, damage: { ...grease.damage, amount: 0 } },
    } as Hit;

    handlers.combat.hit(hit, socket, io, world);

    assert.equal(goblin.health, 100);
    assert.deepEqual(
      goblin.effects.map((e) => e.name),
      [EffectName.GREASE],
    );
    assert.ok(!emitted.includes(Event.ENTITY_HURT));
  });

  test("burning grease hurts the caster who stands in it, without reflecting", () => {
    const { reflected, caster, socket, io, world } = setup();
    const grease = configs.spells[SpellName.GREASE];
    Object.assign(caster, {
      effects: [
        { name: EffectName.REFLECT, expiresAt: Date.now() + 5000, ownerId: "" },
      ],
    });
    const hit = {
      attackerId: "p1",
      targetId: "p1",
      config: { ...grease, ...grease.pool!.fire },
    } as Hit;

    const random = Math.random;
    Math.random = () => 0.5;
    handlers.combat.hit(hit, socket, io, world);
    Math.random = random;

    assert.ok(caster.health < 100);
    assert.deepEqual(reflected, []);
  });
});
