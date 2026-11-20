import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { schedules } from "./schedules";
import { animations } from "./animations";
import { maps } from "./maps";
import { MapLoader } from "../loaders/Map";
import { EntityName, MapName, SpotName } from "../types";

const loader = new MapLoader();
const spots = new Map<SpotName, MapName>();

for (const [name, config] of Object.entries(maps)) {
  if (!config.json) continue;
  for (const [spot] of loader.parseSpots(
    name as MapName,
    loader.load(config.json),
  ))
    spots.set(spot, name as MapName);
}

describe("scheduled entities", () => {
  for (const [entity, rules] of Object.entries(schedules)) {
    const targets = new Set(
      (rules ?? [])
        .map((rule) => rule.target)
        .filter((target): target is SpotName =>
          Object.values(SpotName).includes(target as SpotName),
        ),
    );
    const states = Object.keys(animations[entity as EntityName] ?? {});

    for (const target of targets) {
      test(`${entity} has its sheets loaded at ${target}`, () => {
        const map = spots.get(target);
        assert.ok(map, `${target} is placed in a map`);

        const keys = new Set(maps[map].spritesheets?.map((s) => s.key));
        for (const state of states)
          assert.ok(keys.has(`${entity}-${state}`), `${map} loads ${entity}-${state}`);
      });
    }
  }
});
