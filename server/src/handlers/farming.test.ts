import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import { EntityConfig, EntityName, MapName, TimePhase } from "../types";
import { DAY } from "../globals";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const time = { days: 10, current: 1000, phase: TimePhase.DAY };
const now = 10 * DAY + 1000;

const crop = (state?: EntityConfig["crop"]): EntityConfig =>
  ({
    id: "c",
    name: EntityName.CARROT_PLANT,
    map: MapName.VILLAGE,
    x: 0,
    y: 0,
    createdAt: Date.now(),
    crop: state,
  }) as EntityConfig;

const worldWith = (entities: EntityConfig[]) => {
  const byId = new Map(entities.map((e) => [e.id, e]));

  return {
    getTime: () => time,
    chunks: { toChunkKey: () => null },
    entities: {
      all: entities,
      get: (id: string) => byId.get(id),
      update: (id: string, patch: Partial<EntityConfig>) =>
        Object.assign(byId.get(id)!, patch),
    },
  } as unknown as World;
};

describe("crop clock", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("watering stamps game time, not wall time", () => {
    const entity = crop({ plantedAt: now - DAY });
    const world = worldWith([entity]);
    const socket = { emit: () => {} } as unknown as Socket;

    handlers.farming.water({ id: "c" }, socket, {} as Server, world);

    assert.equal(entity.crop?.wateredAt, now);
    assert.equal(entity.crop?.plantedAt, now - DAY);
  });

  test("rebase moves wall-clock stamps onto the game clock", () => {
    const old = crop({ growth: 1, watered: true, wateredAt: Date.now() });

    assert.deepEqual(handlers.farming.rebase(old, now), {
      growth: 1,
      watered: true,
      wateredAt: now,
      plantedAt: now,
      thirstyAt: undefined,
    });
    assert.equal(handlers.farming.rebase(crop(), now)?.plantedAt, now);
  });

  test("rebase keeps game-clock stamps", () => {
    const entity = crop({ plantedAt: now - 2 * DAY, wateredAt: now - DAY });

    assert.deepEqual(handlers.farming.rebase(entity, now), {
      plantedAt: now - 2 * DAY,
      wateredAt: now - DAY,
      thirstyAt: undefined,
    });
  });

  test("growing stamps when the crop turned thirsty", () => {
    const entity = crop({ plantedAt: now - DAY, watered: true });
    const world = worldWith([entity]);

    handlers.farming.grow(
      { id: "c", stage: 1 },
      {} as Socket,
      {} as Server,
      world,
    );

    assert.equal(entity.crop?.watered, false);
    assert.equal(entity.crop?.thirstyAt, now);
  });

  test("rebase starts the thirst clock for old thirsty crops", () => {
    const old = crop({ growth: 1, watered: false, wateredAt: now - 3 * DAY });
    const seedling = crop({ growth: 0, plantedAt: now - 3 * DAY });
    const later = crop({ growth: 1, thirstyAt: now + DAY });

    assert.equal(handlers.farming.rebase(old, now)?.thirstyAt, now);
    assert.equal(handlers.farming.rebase(seedling, now)?.thirstyAt, undefined);
    assert.equal(handlers.farming.rebase(later, now)?.thirstyAt, now);
  });

  test("rebase leaves other entities alone", () => {
    const item = { ...crop(), name: EntityName.CARROT } as EntityConfig;

    assert.equal(handlers.farming.rebase(item, now), undefined);
  });
});
