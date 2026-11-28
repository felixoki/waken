import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { entities } from "./entities";
import { spells } from "./spells";
import { EntityDefinition, Icon, SpellConfig } from "../types";

const icons: [string, Icon | undefined][] = [
  ...(Object.entries(entities) as [string, EntityDefinition][]).map(
    ([name, definition]): [string, Icon | undefined] => [
      name,
      definition.metadata?.icon,
    ],
  ),
  ...(Object.entries(spells) as [string, SpellConfig][]).map(
    ([name, spell]): [string, Icon | undefined] => [
      `spell ${name}`,
      spell.metadata?.icon,
    ],
  ),
];

describe("icons", () => {
  test("no two things share an icon", () => {
    const owners = new Map<string, string>();
    const shared: string[] = [];

    for (const [name, icon] of icons) {
      if (!icon) continue;

      const cell = `${icon.spritesheet} ${icon.row},${icon.col}`;
      const owner = owners.get(cell);

      if (owner) shared.push(`${cell}: ${owner} and ${name}`);
      else owners.set(cell, name);
    }

    assert.deepEqual(shared, []);
  });
});
