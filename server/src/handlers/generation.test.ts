import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { generation } from "./generation";
import { BiomeConfig, TerrainName, WaterSound } from "../types/generation";
import type { WaterResult } from "../biomes/generators/Water";

describe("water sounds", () => {
  test("rivers and lakes are marked, creeks and marsh stay silent", () => {
    const W = TerrainName.WATER;
    const G = TerrainName.GROUND;
    const grid = [W, W, W, W, W, G];
    const owner = new Int16Array([-1, 0, 2, 3, 4, 0]);
    const water = {
      bodies: [
        { kind: "lake", cells: [1, 2] },
        { kind: "creek", cells: [3] },
        { kind: "marsh", cells: [4] },
      ],
      owner,
    } as unknown as WaterResult;

    const bytes = Buffer.from(generation.waters(grid, water), "base64");

    assert.deepEqual(
      [...bytes],
      [WaterSound.RIVER, WaterSound.LAKE, WaterSound.LAKE, 0, 0, 0],
    );
  });
});

describe("wells", () => {
  const G = TerrainName.GRASS;
  const D = TerrainName.GROUND;
  const width = 120;
  const height = 120;
  const config = { width, height, tileWidth: 16, tileHeight: 16, terrain: [G] } as unknown as BiomeConfig;
  const spawn = { x: 8, y: 8 };

  const tiles = (terrain: TerrainName[], seed: string) =>
    generation.find.positions
      .well(config, terrain, spawn, 10, seed)
      .map((p) => ({ x: Math.floor(p.x / 16), y: Math.floor(p.y / 16), i: Math.floor(p.y / 16) * width + Math.floor(p.x / 16) }));

  test("ten wells on open grass stand apart", () => {
    const terrain = new Array<TerrainName>(width * height).fill(G);

    for (const seed of ["a", "b", "forest", "1234"]) {
      const wells = tiles(terrain, seed);
      assert.equal(wells.length, 10);

      for (const a of wells)
        for (const b of wells)
          if (a !== b) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= 15, `${seed}: ${JSON.stringify([a, b])}`);
    }
  });

  test("wells only stand on grass and never share a spot when grass is scarce", () => {
    const terrain = new Array<TerrainName>(width * height).fill(D);
    for (let y = 80; y < 90; y++) for (let x = 80; x < 100; x++) terrain[y * width + x] = G;

    const wells = tiles(terrain, "scarce");
    assert.ok(wells.length > 0);
    assert.ok(wells.every((w) => terrain[w.i] === G));
    assert.equal(new Set(wells.map((w) => w.i)).size, wells.length);

    for (const a of wells)
      for (const b of wells)
        if (a !== b) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= 7);
  });
});
