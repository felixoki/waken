import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import { configs } from "../configs";
import {
  ComponentName,
  EntityConfig,
  EntityName,
  Item,
  PlayerConfig,
  Recipe,
} from "../types";
import { ItemsStore } from "../stores/Items";
import { HOTBAR_SIZE, INVENTORY_SIZE } from "../globals";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const find = (): { crafter: EntityName; recipe: Recipe } => {
  for (const [name, def] of Object.entries(configs.entities)) {
    const comp = def?.components.find((c) => c.name === ComponentName.CRAFTER);
    if (comp?.name !== ComponentName.CRAFTER) continue;

    const recipe = comp.config.recipes.find(
      (r) =>
        r.tier === 1 &&
        configs.entities[r.output]?.metadata?.stackable &&
        r.ingredients.length > 0,
    );
    if (recipe) return { crafter: name as EntityName, recipe };
  }
  throw new Error("no tier 1 stackable recipe");
};

const recipes = (crafter: EntityName): Recipe[] => {
  const comp = configs.entities[crafter]?.components.find(
    (c) => c.name === ComponentName.CRAFTER,
  );
  return comp?.name === ComponentName.CRAFTER ? comp.config.recipes : [];
};

const setup = (crafts: number, { crafter, recipe } = find()) => {
  const items = new ItemsStore();
  for (const ing of recipe.ingredients)
    items.add(ing.item, ing.quantity * crafts);

  const player = {
    id: "p",
    map: "village",
    x: 0,
    y: 0,
    inventory: new Array<Item | null>(INVENTORY_SIZE).fill(null),
    hotbar: new Array<null>(HOTBAR_SIZE).fill(null),
  } as unknown as PlayerConfig;
  const entity = {
    id: "e",
    name: crafter,
    map: "village",
    x: 0,
    y: 0,
  } as unknown as EntityConfig;
  const world = {
    players: { getBySocketId: () => player },
    entities: { get: () => entity },
    economy: { getTier: () => 1, has: () => false, getSnapshot: () => ({}) },
    items,
  } as unknown as World;
  const socket = { id: "s", emit: () => true } as unknown as Socket;
  const io = { emit: () => true } as unknown as Server;

  const craft = (count?: number) =>
    handlers.crafter.craft(
      {
        crafter,
        output: recipe.output,
        recipe: recipes(crafter).indexOf(recipe),
        entityId: "e",
        count,
      },
      socket,
      io,
      world,
    );

  const made = () =>
    player.inventory
      .filter((s) => s?.name === recipe.output)
      .reduce((n, s) => n + (s?.quantity ?? 0), 0);

  return { recipe, items, craft, made };
};

describe("crafter.craft count", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("crafts one without a count", () => {
    const ctx = setup(3);
    ctx.craft();

    assert.equal(ctx.made(), ctx.recipe.quantity);
  });

  test("crafts only what the store affords", () => {
    const ctx = setup(3);
    ctx.craft(5);

    assert.equal(ctx.made(), ctx.recipe.quantity * 3);
    for (const ing of ctx.recipe.ingredients)
      assert.equal(ctx.items.get(ing.item), 0);
  });

  test("ignores a bad count", () => {
    const ctx = setup(3);
    ctx.craft(-4);

    assert.equal(ctx.made(), ctx.recipe.quantity);
  });
});

describe("crafter.craft variants", () => {
  test("the picked variant spends its own ingredients", () => {
    const variants = recipes(EntityName.COOK).filter(
      (r) => r.output === EntityName.ROAST_GAME,
    );
    assert.equal(variants.length, 2);

    const recipe = variants[1];
    const ctx = setup(1, { crafter: EntityName.COOK, recipe });
    for (const ing of variants[0].ingredients)
      ctx.items.add(ing.item, ing.quantity);
    ctx.craft();

    assert.equal(ctx.made(), 1);
    for (const ing of variants[0].ingredients)
      if (!recipe.ingredients.some((own) => own.item === ing.item))
        assert.equal(ctx.items.get(ing.item), ing.quantity);
    for (const ing of recipe.ingredients)
      assert.equal(
        ctx.items.get(ing.item),
        variants[0].ingredients.find((o) => o.item === ing.item)?.quantity ?? 0,
      );
  });
});
