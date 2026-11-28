import { describe, test } from "node:test";
import assert from "node:assert/strict";
import * as biomes from "./biomes";
import { maps } from "./maps";
import { animations } from "./animations";
import { BiomeConfig } from "../types/generation";
import { EntityName } from "../types";

const names = new Set<string>(Object.values(EntityName));

const collect = (value: unknown, path: string, out: Map<EntityName, string>) => {
  if (typeof value === "string") {
    if (names.has(value) && !out.has(value as EntityName))
      out.set(value as EntityName, path);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collect(item, path, out);
    return;
  }
  if (value && typeof value === "object")
    for (const [key, item] of Object.entries(value))
      collect(item, path ? `${path}.${key}` : key, out);
};

const sheets = new Set(
  Object.values(maps).flatMap((map) => map.spritesheets.map((s) => s.key)),
);

const configs = Object.values(biomes).filter(
  (value): value is BiomeConfig =>
    !!value && typeof value === "object" && "objects" in value,
);

describe("biome spawns", () => {
  test("every spawned entity has a sheet for each animated state", () => {
    const missing: string[] = [];

    for (const biome of configs) {
      const spawned = new Map<EntityName, string>();
      collect(biome, "", spawned);

      for (const [name, path] of spawned) {
        const states = Object.keys(animations[name] ?? {});
        const absent = states.filter((state) => !sheets.has(`${name}-${state}`));
        if (absent.length)
          missing.push(`${biome.id} ${path}: ${name} (${absent.join(", ")})`);
      }
    }

    assert.ok(configs.length > 0);
    assert.deepEqual(missing, []);
  });
});
