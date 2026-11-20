import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { handlers } from "./index";
import { World } from "../World";
import {
  EffectName,
  EntityName,
  Item,
  MapName,
  PlayerConfig,
} from "../types";
import { MAX_HEALTH, MAX_MANA } from "../globals";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const wood: Item = { name: EntityName.WOOD, quantity: 7, stackable: true };

const player = (overrides: Partial<PlayerConfig>): PlayerConfig =>
  ({
    id: "player1",
    map: MapName.VILLAGE,
    x: 0,
    y: 0,
    health: 40,
    mana: 12,
    isDead: false,
    inventory: [wood, null],
    effects: [],
    ...overrides,
  }) as PlayerConfig;

const roundTrip = (config: PlayerConfig, saveAt: number, loadAt: number) =>
  handlers.player.restore(
    JSON.parse(JSON.stringify(handlers.player.snapshot(config, saveAt))),
    loadAt,
  );

after(async () => {
  redis.disconnect();
  await pg.end();
});

describe("player save", () => {
  test("keeps x=0, health and mana", () => {
    const saved = handlers.player.snapshot(player({}), 0);
    const restored = roundTrip(player({}), 0, 0);

    assert.deepEqual(saved.position, { x: 0, y: 0 });
    assert.equal(restored.health, 40);
    assert.equal(restored.mana, 12);
    assert.equal(restored.isDown, false);
  });

  test("old saves fall back to full", () => {
    const restored = handlers.player.restore({ health: 30, data: {} }, 0);

    assert.equal(restored.health, 30);
    assert.equal(restored.mana, MAX_MANA);
    assert.deepEqual(restored.effects, []);
  });

  test("effects keep their remaining time, ambient ones are dropped", () => {
    const restored = roundTrip(
      player({
        effects: [
          { name: EffectName.POISONED, expiresAt: 5000, ownerId: "wolf" },
          { name: EffectName.COLD, expiresAt: 0, ownerId: "", held: true },
          { name: EffectName.WET, expiresAt: 500, ownerId: "" },
        ],
      }),
      1000,
      90000,
    );

    assert.deepEqual(restored.effects, [
      {
        name: EffectName.POISONED,
        expiresAt: 94000,
        lastTickAt: 90000,
        ownerId: "wolf",
        absorb: undefined,
      },
    ]);
  });

  test("a down player loads woken at full health", () => {
    for (const down of [{ isDead: true, health: 0 }, { health: 0 }]) {
      const restored = roundTrip(player(down), 0, 0);

      assert.equal(restored.isDown, true);
      assert.equal(restored.health, MAX_HEALTH);
      assert.deepEqual(restored.effects, []);
    }
  });

  test("a down player forfeits the inventory unless something keeps it", () => {
    const forfeited: (Item | null)[][] = [];
    const world = {
      relics: {
        forfeit: (inventory: (Item | null)[]) => forfeited.push(inventory),
      },
    } as unknown as World;

    const lost = handlers.party.forfeit(player({ isDead: true }), world);

    assert.deepEqual(lost.wipe, { kept: false, lost: [wood] });
    assert.deepEqual(lost.inventory, [null, null]);
    assert.equal(forfeited.length, 1);

    const kept = handlers.party.forfeit(player({ isDead: true }), world, true);

    assert.deepEqual(kept.wipe, { kept: true, lost: [] });
    assert.deepEqual(kept.inventory, [wood, null]);
  });
});
