import { after, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { load } from "./load";
import { save } from "./save";
import { pg } from "./postgres";
import { redis } from "./redis";

const cache = new Map<string, string>();
let rejectSet = false;
let rows: Record<string, unknown>[] = [];

const world = {
  entities: [],
  chunks: {},
  time: {},
  relics: [],
  story: {},
  economy: {},
  weather: {},
} as unknown as Parameters<typeof save.world>[1];

const player = {
  playerId: "p",
  position: { x: 1, y: 2 },
  health: 50,
  data: {},
} as unknown as Parameters<typeof save.player>[1];

describe("save", () => {
  beforeEach(() => {
    cache.clear();
    rejectSet = false;
    rows = [];
    redis.get = (async (key: string) =>
      cache.get(key) ?? null) as unknown as typeof redis.get;
    redis.setex = (async (key: string, _: number, value: string) => {
      if (rejectSet) throw new Error("OOM");
      cache.set(key, value);
      return "OK";
    }) as unknown as typeof redis.setex;
    redis.del = (async (key: string) =>
      Number(cache.delete(key))) as unknown as typeof redis.del;
    pg.query = (async (sql: string) =>
      ({
        rows: sql.startsWith("SELECT") ? rows : [],
      })) as unknown as typeof pg.query;
  });

  after(() => {
    redis.disconnect();
  });

  test("world load reads postgres when the cache write fails", async () => {
    cache.set("world:w", JSON.stringify({ stale: true }));
    rejectSet = true;
    await save.world("w", world);
    assert.equal(cache.has("world:w"), false);

    rejectSet = false;
    rows = [{ fresh: true }];
    assert.deepEqual(await load.world("w"), { fresh: true });
  });

  test("player load reads postgres when the cache write fails", async () => {
    cache.set("player:w:p", JSON.stringify({ stale: true }));
    rejectSet = true;
    await save.player("w", player);
    assert.equal(cache.has("player:w:p"), false);

    rejectSet = false;
    rows = [{ position_x: 1, position_y: 2, health: 50, data: {} }];
    assert.deepEqual(await load.player("w", "p"), {
      position: { x: 1, y: 2 },
      health: 50,
      data: {},
    });
  });

  test("a failed postgres write drops the cached world", async () => {
    cache.set("world:w", JSON.stringify({ stale: true }));
    pg.query = (async () => {
      throw new Error("connection refused");
    }) as unknown as typeof pg.query;
    await save.world("w", world);
    assert.equal(cache.has("world:w"), false);
  });
});
