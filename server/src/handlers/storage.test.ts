import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import {
  EntityConfig,
  EntityName,
  Event,
  Item,
  MapName,
  PlayerConfig,
  SlotReference,
  SlotType,
  SlotZone,
  SpellName,
} from "../types";
import { MAX_STACK } from "../globals";
import { configs } from "../configs";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const wood = (quantity: number): Item => ({
  name: EntityName.WOOD,
  quantity,
  stackable: true,
});

const stone = (quantity: number): Item => ({
  name: EntityName.SOULSTONE,
  quantity,
  stackable: false,
});

const setup = (inventory: (Item | null)[], storing?: (Item | null)[]) => {
  const player = { id: "p", inventory } as PlayerConfig;
  const chest = { id: "c", lockedBy: "p", storing } as EntityConfig;
  const world = {
    players: { getBySocketId: () => player },
    entities: { get: () => chest },
  } as unknown as World;
  const socket = { id: "s", emit: () => true, to: () => socket } as unknown as Socket;

  return { player, chest, world, socket };
};

const move = (
  from: number,
  to: number,
  quantity: number | undefined,
  ctx: ReturnType<typeof setup>,
) =>
  handlers.storage.move(
    {
      source: { zone: SlotZone.INVENTORY, index: from },
      target: { zone: SlotZone.INVENTORY, index: to },
      type: SlotType.ENTITY,
      quantity,
    },
    ctx.socket,
    ctx.world,
  );

describe("storage split", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("splits onto an empty slot", () => {
    const ctx = setup([wood(10), null]);
    move(0, 1, 4, ctx);

    assert.equal(ctx.player.inventory[0]?.quantity, 6);
    assert.equal(ctx.player.inventory[1]?.quantity, 4);
  });

  test("merges only what fits", () => {
    const ctx = setup([wood(10), wood(MAX_STACK - 2)]);
    move(0, 1, 5, ctx);

    assert.equal(ctx.player.inventory[0]?.quantity, 8);
    assert.equal(ctx.player.inventory[1]?.quantity, MAX_STACK);
  });

  test("does nothing onto a different item", () => {
    const ctx = setup([wood(10), stone(1)]);
    move(0, 1, 5, ctx);

    assert.equal(ctx.player.inventory[0]?.quantity, 10);
    assert.equal(ctx.player.inventory[1]?.name, EntityName.SOULSTONE);
  });

  test("without a quantity moves the whole stack", () => {
    const ctx = setup([wood(10), null]);
    move(0, 1, undefined, ctx);

    assert.equal(ctx.player.inventory[0], null);
    assert.equal(ctx.player.inventory[1]?.quantity, 10);
  });

  test("take all fills stacks first and leaves what doesn't fit", () => {
    const ctx = setup(
      [wood(MAX_STACK - 5), stone(1), null],
      [wood(20), stone(1), stone(1)],
    );
    handlers.storage.takeAll({ entityId: "c" }, ctx.socket, ctx.world);

    assert.deepEqual(
      ctx.player.inventory.map((s) => s?.quantity ?? 0),
      [MAX_STACK, 1, 15],
    );
    assert.deepEqual(ctx.chest.storing, [null, stone(1), stone(1)]);
  });

  test("take all needs the chest to be open by the player", () => {
    const ctx = setup([null], [wood(5)]);
    ctx.chest.lockedBy = "other";
    handlers.storage.takeAll({ entityId: "c" }, ctx.socket, ctx.world);

    assert.deepEqual(ctx.player.inventory, [null]);
  });
});

describe("storage drive", () => {
  test("the hopper runs and turns the sails while milling, and stops both when done", () => {
    const hopper = {
      id: "hopper",
      name: EntityName.MILL_HOPPER,
      converting: { at: 0, amount: 1 },
    } as EntityConfig;
    const sails = { id: "sails", name: EntityName.WINDMILL_SAILS } as EntityConfig;

    let days = 0;
    const world = {
      getTime: () => ({ days, current: 1000 }),
      entities: { all: [hopper, sails] },
      chunks: { getChunkByEntity: () => "" },
    } as unknown as World;

    const { entity } = handlers.broadcast;
    const sent: [Event, string, boolean][] = [];
    handlers.broadcast.entity = ((...args: unknown[]) => {
      const data = args[3] as { id: string; playing?: boolean; running?: boolean };
      sent.push([args[2] as Event, data.id, !!(data.playing ?? data.running)]);
    }) as typeof handlers.broadcast.entity;

    handlers.storage.drive(world, {} as never);
    assert.equal(sails.playing, true);
    assert.equal(hopper.running, true);

    days = 2;
    handlers.storage.drive(world, {} as never);
    assert.equal(sails.playing, false);
    assert.equal(hopper.running, false);

    handlers.storage.drive(world, {} as never);
    handlers.broadcast.entity = entity;

    assert.deepEqual(sent, [
      [Event.ENTITY_RUN, "hopper", true],
      [Event.ENTITY_ANIMATE, "sails", true],
      [Event.ENTITY_RUN, "hopper", false],
      [Event.ENTITY_ANIMATE, "sails", false],
    ]);
  });
});

const deposit = (ctx: ReturnType<typeof setup>) =>
  handlers.storage.move(
    {
      source: { zone: SlotZone.INVENTORY, index: 0 },
      target: { zone: SlotZone.STORAGE, index: -1, entityId: "c" },
      type: undefined as unknown as SlotType,
    },
    ctx.socket,
    ctx.world,
  );

describe("storage deposit", () => {
  test("merges into a partial stack when no slot is empty", () => {
    const ctx = setup([wood(10)], [stone(1), wood(20)]);
    deposit(ctx);

    assert.deepEqual(ctx.chest.storing, [stone(1), wood(30)]);
    assert.deepEqual(ctx.player.inventory, [null]);
  });

  test("tops up a stack and puts the rest in an empty slot", () => {
    const ctx = setup([wood(30)], [wood(MAX_STACK - 10), null]);
    deposit(ctx);

    assert.deepEqual(ctx.chest.storing, [wood(MAX_STACK), wood(20)]);
    assert.deepEqual(ctx.player.inventory, [null]);
  });

  test("leaves what does not fit in the inventory", () => {
    const ctx = setup([wood(30)], [wood(MAX_STACK - 10), stone(1)]);
    deposit(ctx);

    assert.deepEqual(ctx.chest.storing, [wood(MAX_STACK), stone(1)]);
    assert.deepEqual(ctx.player.inventory, [wood(20)]);
  });

  test("moves nothing into a full chest", () => {
    const ctx = setup([wood(5)], [wood(MAX_STACK), stone(1)]);
    deposit(ctx);

    assert.deepEqual(ctx.chest.storing, [wood(MAX_STACK), stone(1)]);
    assert.deepEqual(ctx.player.inventory, [wood(5)]);
  });

  test("refuses a chest the player has not opened", () => {
    const ctx = setup([wood(5)], [null]);
    ctx.chest.lockedBy = "other";
    deposit(ctx);

    assert.deepEqual(ctx.chest.storing, [null]);
    assert.deepEqual(ctx.player.inventory, [wood(5)]);
  });
});

const withdraw = (ctx: ReturnType<typeof setup>) =>
  handlers.storage.move(
    {
      source: { zone: SlotZone.STORAGE, index: 0, entityId: "c" },
      target: { zone: SlotZone.INVENTORY, index: -1 },
      type: SlotType.ENTITY,
    },
    ctx.socket,
    ctx.world,
  );

describe("storage withdraw", () => {
  test("merges into a partial stack before an empty slot", () => {
    const ctx = setup([null, wood(20)], [wood(10), null]);
    withdraw(ctx);

    assert.deepEqual(ctx.player.inventory, [null, wood(30)]);
    assert.deepEqual(ctx.chest.storing, [null, null]);
  });

  test("leaves what does not fit in the chest", () => {
    const ctx = setup([stone(1), wood(MAX_STACK - 10)], [wood(30)]);
    withdraw(ctx);

    assert.deepEqual(ctx.player.inventory, [stone(1), wood(MAX_STACK)]);
    assert.deepEqual(ctx.chest.storing, [wood(20)]);
  });

  test("moves nothing into a full inventory", () => {
    const ctx = setup([stone(1)], [wood(5)]);
    withdraw(ctx);

    assert.deepEqual(ctx.player.inventory, [stone(1)]);
    assert.deepEqual(ctx.chest.storing, [wood(5)]);
  });

  test("refuses a chest the player has not opened", () => {
    const ctx = setup([null], [wood(5)]);
    ctx.chest.lockedBy = "other";
    withdraw(ctx);

    assert.deepEqual(ctx.player.inventory, [null]);
    assert.deepEqual(ctx.chest.storing, [wood(5)]);
  });
});

describe("storage move across zones", () => {
  const robe = (): Item => ({ name: EntityName.ROBE1, quantity: 1, stackable: false });

  const ctx = (overrides: Partial<PlayerConfig> = {}, storing: (Item | null)[] = [null, null]) => {
    const player = {
      id: "p",
      map: MapName.VILLAGE,
      inventory: [null, null],
      hotbar: [null, null],
      robe: [null],
      spells: [SpellName.SHARD, SpellName.SLASH],
      ...overrides,
    } as PlayerConfig;
    const chest = { id: "c", lockedBy: "p", storing } as EntityConfig;
    const world = {
      players: { getBySocketId: () => player },
      entities: { get: () => chest },
    } as unknown as World;
    const socket = { id: "s", emit: () => true, to: () => socket } as unknown as Socket;

    const move = (
      source: SlotReference,
      target: SlotReference,
      type = SlotType.ENTITY,
    ) => handlers.storage.move({ source, target, type }, socket, world);

    return { player, chest, move };
  };

  const inv = (index: number): SlotReference => ({ zone: SlotZone.INVENTORY, index });
  const hot = (index: number): SlotReference => ({ zone: SlotZone.HOTBAR, index });
  const box = (index: number): SlotReference => ({ zone: SlotZone.STORAGE, index, entityId: "c" });
  const book = (index: number): SlotReference => ({ zone: SlotZone.SPELLBOOK, index });
  const worn: SlotReference = { zone: SlotZone.ROBE, index: 0 };

  test("inventory into a chest slot, swapping with what is there", () => {
    const { player, chest, move } = ctx({ inventory: [wood(5), null] }, [stone(1), null]);
    move(inv(0), box(0));

    assert.deepEqual(player.inventory, [stone(1), null]);
    assert.deepEqual(chest.storing, [wood(5), null]);
  });

  test("chest slot into the inventory", () => {
    const { player, chest, move } = ctx({}, [null, wood(3)]);
    move(box(1), inv(1));

    assert.deepEqual(player.inventory, [null, wood(3)]);
    assert.deepEqual(chest.storing, [null, null]);
  });

  test("a chest the player has not opened is refused", () => {
    const { player, chest, move } = ctx({ inventory: [wood(5), null] });
    chest.lockedBy = "other";
    move(inv(0), box(0));

    assert.deepEqual(player.inventory, [wood(5), null]);
    assert.deepEqual(chest.storing, [null, null]);
  });

  test("an item goes onto the hotbar and hotbar slots swap", () => {
    const { player, move } = ctx({ inventory: [wood(5), null] });
    move(inv(0), hot(1));

    assert.deepEqual(player.inventory, [null, null]);
    assert.deepEqual(player.hotbar, [null, { type: SlotType.ENTITY, item: wood(5) }]);

    move(hot(1), hot(0));
    assert.deepEqual(player.hotbar, [{ type: SlotType.ENTITY, item: wood(5) }, null]);
  });

  test("a spell is copied from the spellbook once", () => {
    const { player, move } = ctx();
    move(book(0), hot(0), SlotType.SPELL);
    move(book(0), hot(1), SlotType.SPELL);

    assert.deepEqual(player.spells, [SpellName.SHARD, SpellName.SLASH]);
    assert.deepEqual(player.hotbar, [{ type: SlotType.SPELL, name: SpellName.SHARD }, null]);
  });

  test("the robe slot takes only robes", () => {
    const { player, move } = ctx({ inventory: [wood(5), robe()] });
    move(inv(0), worn);
    assert.deepEqual(player.robe, [null]);

    move(inv(1), worn);
    assert.deepEqual(player.robe, [robe()]);
    assert.deepEqual(player.inventory, [wood(5), null]);
  });

  test("a spell cannot be dropped into the inventory", () => {
    const { player, move } = ctx({ hotbar: [{ type: SlotType.SPELL, name: SpellName.SHARD }, null] });
    move(hot(0), inv(0), SlotType.SPELL);

    assert.deepEqual(player.inventory, [null, null]);
    assert.deepEqual(player.hotbar[0], { type: SlotType.SPELL, name: SpellName.SHARD });
  });

  test("dropping a slot onto itself changes nothing", () => {
    const { player, move } = ctx({ inventory: [wood(5), null] });
    move(inv(0), inv(0));

    assert.deepEqual(player.inventory, [wood(5), null]);
  });
});

describe("storage.sort", () => {
  const order = Object.keys(configs.entities);
  const potion: Item = {
    name: EntityName.POTION6,
    quantity: 1,
    stackable: true,
  };

  test("merges stacks and keeps the slot count", () => {
    const sorted = handlers.storage.sort([
      wood(30),
      null,
      stone(1),
      wood(40),
      null,
    ]);

    assert.equal(sorted.length, 5);
    assert.equal(
      sorted
        .filter((s) => s?.name === EntityName.WOOD)
        .reduce((n, s) => n + s!.quantity, 0),
      70,
    );
    assert.ok(
      sorted
        .filter((s) => s?.name === EntityName.WOOD)
        .every((s) => s!.quantity <= MAX_STACK),
    );
    assert.deepEqual(sorted.slice(-2), [null, null]);
  });

  test("orders by config position and puts empties last", () => {
    const sorted = handlers.storage.sort([null, potion, wood(3), stone(1)]);
    const names = sorted.filter((s): s is Item => !!s).map((s) => s.name);

    assert.deepEqual(
      names,
      [...names].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
    );
    assert.equal(sorted[3], null);
  });

  test("keeps souls apart", () => {
    const sorted = handlers.storage.sort([
      { ...stone(1), stackable: true, soul: EntityName.WOOD },
      { ...stone(1), stackable: true, soul: EntityName.POTION6 },
      null,
    ]);

    assert.equal(sorted.filter(Boolean).length, 2);
  });
});
