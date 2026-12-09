import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { generateBiome } from "./index";
import { levels } from "../configs/levels";
import { EntityName, MapName } from "../types";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

after(async () => {
  redis.disconnect();
  await pg.end();
});

const dungeon = levels.find((level) => level.map === MapName.DUNGEON)!;

const generate = (seed: string, unlocked: number, opened: MapName[]) =>
  generateBiome(dungeon.biomes!, seed, unlocked, 0, opened)!.entities;

describe("dungeon lair", () => {
  test("the Nether stairs lie in the lair, right behind Orc3", () => {
    for (const seed of ["a", "b", "c"]) {
      const entities = generate(seed, 5, [MapName.NETHER]);
      const stairs = entities.filter((e) => e.name === EntityName.NETHERSTAIRS);
      const orc = entities.find((e) => e.name === EntityName.ORC3)!;

      assert.equal(stairs.length, 1);
      assert.ok(Math.hypot(stairs[0].x - orc.x, stairs[0].y - orc.y) < 160);
    }
  });

  test("there are no Nether stairs below tier 5", () => {
    const entities = generate("d", 4, [MapName.NETHER]);

    assert.ok(!entities.some((e) => e.name === EntityName.NETHERSTAIRS));
  });

  test("there are no Nether stairs before To the Marrow", () => {
    const entities = generate("a", 5, [MapName.ISLES]);

    assert.ok(!entities.some((e) => e.name === EntityName.NETHERSTAIRS));
  });
});
