import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { configs } from ".";
import { EntityName, NeedName } from "../types";

const meals = configs.needs.find((need) => need.name === NeedName.FOOD)!.items;

describe("meals", () => {
  test("a meal cooked with meat or fish counts as meat", () => {
    assert.ok(configs.meaty.has(EntityName.ROAST_GAME));
    assert.ok(configs.meaty.has(EntityName.FRIED_FISH));
    assert.ok(!configs.meaty.has(EntityName.POTTAGE));
    assert.ok(!configs.meaty.has(EntityName.CHEESE_TART));
  });

  test("every tier has a meat and a vegetarian meal", () => {
    for (const tier of new Set(meals.map((meal) => meal.tier))) {
      const own = meals.filter((meal) => meal.tier === tier);
      assert.ok(
        own.some((meal) => configs.meaty.has(meal.item)),
        `tier ${tier} meat`,
      );
      assert.ok(
        own.some((meal) => !configs.meaty.has(meal.item)),
        `tier ${tier} vegetarian`,
      );
    }
  });
});
