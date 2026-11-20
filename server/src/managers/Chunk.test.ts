import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ChunkManager } from "./Chunk";
import { CHUNK_PIXEL_SIZE } from "../globals";
import { MapName } from "../types";

const keys = (chunks: ChunkManager): string[] => [
  ...(chunks as unknown as { entitiesInChunk: Map<string, Set<string>> })
    .entitiesInChunk.keys(),
];

describe("chunk sets", () => {
  test("a dream chunk is dropped once its last entity is removed", () => {
    const chunks = new ChunkManager();
    chunks.registerEntity("a", MapName.FOREST, 0, 0, "party1");
    chunks.registerEntity("b", MapName.FOREST, 0, 0, "party1");

    chunks.removeEntity("a");
    assert.equal(keys(chunks).length, 1);

    chunks.removeEntity("b");
    assert.deepEqual(keys(chunks), []);
  });

  test("moving the last entity out drops the chunk it left", () => {
    const chunks = new ChunkManager();
    chunks.registerEntity("a", MapName.FOREST, 0, 0, "party1");

    chunks.moveEntity("a", MapName.FOREST, CHUNK_PIXEL_SIZE, 0, "party1");

    assert.deepEqual(keys(chunks), [
      chunks.toChunkKey(MapName.FOREST, CHUNK_PIXEL_SIZE, 0, "party1"),
    ]);
    assert.deepEqual(chunks.getEntitiesByPrefix(`${MapName.FOREST}:party1`), [
      "a",
    ]);
  });
});
