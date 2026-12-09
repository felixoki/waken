import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import {
  ComponentName,
  EntityName,
  Event,
  EntityConfig,
  Item,
  LooseKind,
  MapName,
  Notice,
  NoticeKind,
  PlayerConfig,
  SlotType,
  SlotZone,
  SpellName,
  Warning,
} from "../types";
import { DAY, DROP_LIFETIME, INVENTORY_SIZE } from "../globals";
import { configs } from "../configs";
import { wasted } from "../utils/consumable";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const capture = () => {
  const notices: Notice[] = [];
  const socket = {
    emit: (event: Event, data: unknown) => {
      if (event === Event.NOTIFY) notices.push(data as Notice);
    },
  } as unknown as Socket;

  return { notices, socket };
};

const filled = (free: number): (Item | null)[] =>
  Array.from({ length: INVENTORY_SIZE }, (_, i) =>
    i < INVENTORY_SIZE - free
      ? { name: EntityName.SOULSTONE, quantity: 1, stackable: false }
      : null,
  );

describe("item notices", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("give warns once when entries spilled", () => {
    const { notices, socket } = capture();
    const player = { inventory: filled(1) } as PlayerConfig;
    const spill = handlers.item.spill;
    handlers.item.spill = () => {};

    handlers.item.give(
      player,
      [{ name: EntityName.SOULSTONE, quantity: 3, stackable: false }],
      socket,
      {} as World,
      EntityName.CITIZEN11,
    );

    handlers.item.spill = spill;

    assert.deepEqual(notices, [
      {
        kind: NoticeKind.ITEM,
        name: EntityName.SOULSTONE,
        quantity: 1,
        soul: undefined,
        from: EntityName.CITIZEN11,
      },
      { kind: NoticeKind.WARN, warning: Warning.INVENTORY_FULL },
    ]);
  });

  test("give does not warn when everything fit", () => {
    const { notices, socket } = capture();
    const player = { inventory: filled(2) } as PlayerConfig;
    const spill = handlers.item.spill;
    let spills = 0;
    handlers.item.spill = () => {
      spills++;
    };

    handlers.item.give(
      player,
      [{ name: EntityName.SOULSTONE, quantity: 2, stackable: false }],
      socket,
      {} as World,
    );

    handlers.item.spill = spill;

    assert.equal(spills, 0);
    assert.deepEqual(
      notices.map((n) => n.kind),
      [NoticeKind.ITEM],
    );
  });

  test("give only warns when nothing fit", () => {
    const { notices, socket } = capture();
    const player = { inventory: filled(0) } as PlayerConfig;
    const spill = handlers.item.spill;
    handlers.item.spill = () => {};

    handlers.item.give(
      player,
      [
        { name: EntityName.SOULSTONE, quantity: 1, stackable: false },
        { name: EntityName.SOULSTONE, quantity: 1, stackable: false },
      ],
      socket,
      {} as World,
    );

    handlers.item.spill = spill;

    assert.deepEqual(notices, [
      { kind: NoticeKind.WARN, warning: Warning.INVENTORY_FULL },
    ]);
  });

  test("deposit notices the ledger total", () => {
    const { notices, socket } = capture();
    const name = EntityName.WOOD;
    assert.ok(configs.collectables.has(name));
    const player = {
      inventory: [{ name, quantity: 4, stackable: true }, null],
    } as PlayerConfig;
    const world = {
      economy: { room: () => 3 },
      items: { add: () => {} },
    } as unknown as World;
    const { economy, store } = handlers.broadcast;
    handlers.broadcast.economy = () => {};
    handlers.broadcast.store = () => {};

    const total = handlers.item.deposit(player, [0], socket, {} as Server, world);

    handlers.broadcast.economy = economy;
    handlers.broadcast.store = store;

    assert.equal(total, 3);
    assert.deepEqual(notices, [{ kind: NoticeKind.LEDGER, total: 3 }]);
  });

  const courier = (slot: Item, room: number, quantity?: number) => {
    const events: Event[] = [];
    const notices: Notice[] = [];
    const socket = {
      id: "s1",
      emit: (event: Event, data: unknown) => {
        events.push(event);
        if (event === Event.NOTIFY) notices.push(data as Notice);
      },
    } as unknown as Socket;
    const player = { inventory: [slot, null] } as PlayerConfig;
    const world = {
      players: { getBySocketId: () => player },
      economy: { has: () => true, room: () => room },
      items: { add: () => {} },
    } as unknown as World;
    const { economy, store } = handlers.broadcast;
    handlers.broadcast.economy = () => {};
    handlers.broadcast.store = () => {};

    handlers.item.courier({ index: 0, quantity }, socket, {} as Server, world);

    handlers.broadcast.economy = economy;
    handlers.broadcast.store = store;

    return { events, notices, player };
  };

  test("courier confirms a deposit", () => {
    const { events, notices, player } = courier(
      { name: EntityName.WOOD, quantity: 4, stackable: true },
      10,
    );

    assert.ok(events.includes(Event.ITEM_COURIER));
    assert.deepEqual(notices, [{ kind: NoticeKind.LEDGER, total: 4 }]);
    assert.equal(player.inventory[0], null);
  });

  test("courier warns when the store is full", () => {
    const { events, notices, player } = courier(
      { name: EntityName.WOOD, quantity: 4, stackable: true },
      0,
    );

    assert.ok(!events.includes(Event.ITEM_COURIER));
    assert.deepEqual(notices, [
      { kind: NoticeKind.WARN, warning: Warning.STORE_FULL },
    ]);
    assert.equal(player.inventory[0]?.quantity, 4);
  });

  test("courier sends only the chosen quantity", () => {
    const { notices, player } = courier(
      { name: EntityName.WOOD, quantity: 10, stackable: true },
      10,
      3,
    );

    assert.deepEqual(notices, [{ kind: NoticeKind.LEDGER, total: 3 }]);
    assert.equal(player.inventory[0]?.quantity, 7);
  });

  const drop = (quantity?: number) => {
    const spilled: Item[] = [];
    const player = {
      map: MapName.VILLAGE,
      inventory: [
        { name: EntityName.WOOD, quantity: 10, stackable: true },
        null,
      ],
    } as PlayerConfig;
    const world = {
      players: { getBySocketId: () => player },
    } as unknown as World;
    const socket = { id: "s1", emit: () => {} } as unknown as Socket;
    const spill = handlers.item.spill;
    handlers.item.spill = (_player, entry) => {
      spilled.push(entry);
    };

    handlers.item.drop({ index: 0, quantity }, socket, world);

    handlers.item.spill = spill;

    return { spilled, player };
  };

  test("drop spills only the chosen quantity", () => {
    const { spilled, player } = drop(4);

    assert.deepEqual(
      spilled.map((s) => s.quantity),
      [4],
    );
    assert.equal(player.inventory[0]?.quantity, 6);
  });

  test("drop takes the whole stack without a valid quantity", () => {
    for (const quantity of [undefined, 0, -2, 2.5, 99]) {
      const { spilled, player } = drop(quantity);

      assert.deepEqual(
        spilled.map((s) => s.quantity),
        [10],
      );
      assert.equal(player.inventory[0], null);
    }
  });

  const hotbarDrop = (
    slot: PlayerConfig["hotbar"][number],
    quantity?: number,
  ) => {
    const spilled: Item[] = [];
    const player = {
      map: MapName.VILLAGE,
      inventory: [],
      hotbar: [slot, null],
    } as unknown as PlayerConfig;
    const world = {
      players: { getBySocketId: () => player },
    } as unknown as World;
    const socket = { id: "s1", emit: () => {} } as unknown as Socket;
    const spill = handlers.item.spill;
    handlers.item.spill = (_player, entry) => {
      spilled.push(entry);
    };

    handlers.item.drop(
      { index: 0, quantity, zone: SlotZone.HOTBAR },
      socket,
      world,
    );

    handlers.item.spill = spill;

    return { spilled, player };
  };

  test("drop takes part of a hotbar stack", () => {
    const { spilled, player } = hotbarDrop(
      {
        type: SlotType.ENTITY,
        item: { name: EntityName.WOOD, quantity: 5, stackable: true },
      },
      2,
    );

    assert.deepEqual(
      spilled.map((s) => s.quantity),
      [2],
    );
    assert.deepEqual(player.hotbar[0], {
      type: SlotType.ENTITY,
      item: { name: EntityName.WOOD, quantity: 3, stackable: true },
    });
  });

  test("drop empties the hotbar slot for the whole stack", () => {
    const { player } = hotbarDrop({
      type: SlotType.ENTITY,
      item: { name: EntityName.WOOD, quantity: 5, stackable: true },
    });

    assert.equal(player.hotbar[0], null);
  });

  test("drop ignores spells on the hotbar", () => {
    const slot = {
      type: SlotType.SPELL as const,
      name: Object.values(SpellName)[0],
    };
    const { spilled, player } = hotbarDrop(slot);

    assert.equal(spilled.length, 0);
    assert.deepEqual(player.hotbar[0], slot);
  });

  test("courier warns when the village has no use for the item", () => {
    assert.ok(!configs.collectables.has(EntityName.SOULSTONE));
    const { events, notices } = courier(
      { name: EntityName.SOULSTONE, quantity: 1, stackable: false },
      10,
    );

    assert.ok(!events.includes(Event.ITEM_COURIER));
    assert.deepEqual(notices, [
      { kind: NoticeKind.WARN, warning: Warning.NOT_NEEDED },
    ]);
  });

  test("spill marks the item as a loose drop", () => {
    const created: Omit<EntityConfig, "id" | "createdAt">[] = [];
    const create = handlers.entity.create;
    handlers.entity.create = (config) => {
      created.push(config);
      return { ...config, id: "0-0-0-0-drop1", createdAt: 0 };
    };

    const world = {
      parties: { getByPlayerId: () => undefined },
      dropped: new Set<string>(),
    } as unknown as World;

    handlers.item.spill(
      { id: "player1", map: MapName.HOME, x: 0, y: 0 } as PlayerConfig,
      { name: EntityName.WOOD, quantity: 2, stackable: true },
      {} as Socket,
      world,
    );

    handlers.entity.create = create;

    assert.equal(created.length, 1);
    assert.equal(created[0].loose, LooseKind.DROP);
  });

  const create = (name: EntityName, loose?: LooseKind) => {
    const world = {
      entities: { add: () => {} },
      chunks: { registerEntity: () => {}, toChunkKey: () => "" },
      dropped: new Set<string>(),
      getTime: () => ({ days: 2, current: 500 }),
    } as unknown as World;

    const broadcast = handlers.broadcast.entity;
    handlers.broadcast.entity = () => {};
    const config = handlers.entity.create(
      { name, map: MapName.FOREST, x: 0, y: 0, health: 1, maxHealth: 1, isLocked: false, loose },
      null,
      {} as Server,
      world,
    );
    handlers.broadcast.entity = broadcast;

    return { config, decays: world.dropped.has(config.id) };
  };

  const created = (name: EntityName, loose?: LooseKind) =>
    create(name, loose).decays;

  test("loot, extraction and fish decay like drops", () => {
    assert.ok(created(EntityName.WOOD, LooseKind.LOOT));
    assert.ok(created(EntityName.WOOD, LooseKind.DROP));
  });

  test("relics and placed entities never decay", () => {
    assert.ok(!created(EntityName.SILVER_SWORD, LooseKind.DROP));
    assert.ok(!created(EntityName.WOOD));
  });

  test("loose items are stamped with the game clock, not the wall clock", () => {
    assert.equal(
      create(EntityName.WOOD, LooseKind.LOOT).config.droppedAt,
      2 * DAY + 500,
    );
    assert.equal(create(EntityName.WOOD).config.droppedAt, undefined);
  });

  test("decay removes loose items after DROP_LIFETIME", () => {
    const entities = new Map<string, Pick<EntityConfig, "droppedAt">>([
      ["old", { droppedAt: 0 }],
      ["new", { droppedAt: DROP_LIFETIME }],
    ]);
    const world = {
      entities,
      dropped: new Set(["old", "new", "gone"]),
    } as unknown as World;

    const removed: string[] = [];
    const remove = handlers.entity.remove;
    handlers.entity.remove = ((id: string) => {
      removed.push(id);
    }) as typeof handlers.entity.remove;
    handlers.item.decay(world, DROP_LIFETIME);
    handlers.entity.remove = remove;

    assert.deepEqual(removed, ["old"]);
    assert.deepEqual([...world.dropped], ["new"]);
  });
});

describe("wasted consumables", () => {
  const full = { health: 100, maxHealth: 100, mana: 100, maxMana: 100 };
  const hurt = { ...full, health: 50 };
  const drained = { ...full, mana: 50 };

  const of = (name: EntityName) => {
    const component = configs.entities[name]?.components.find(
      (c) => c.name === ComponentName.CONSUMABLE,
    );
    assert.ok(component?.name === ComponentName.CONSUMABLE);
    return component.config;
  };

  test("health potions need missing health", () => {
    for (const name of [EntityName.POTION2, EntityName.POTION3]) {
      assert.equal(wasted(of(name), full), true);
      assert.equal(wasted(of(name), drained), true);
      assert.equal(wasted(of(name), hurt), false);
    }
  });

  test("the mana potion also counts its regain", () => {
    assert.equal(wasted(of(EntityName.POTION1), full), true);
    assert.equal(wasted(of(EntityName.POTION1), drained), false);
    assert.equal(wasted(of(EntityName.POTION1), hurt), false);
  });

  const consume = (health: number) => {
    const events: Event[] = [];
    const player = {
      id: "p",
      map: MapName.VILLAGE,
      ...full,
      health,
      inventory: [{ name: EntityName.POTION2, quantity: 1, stackable: true }],
    } as PlayerConfig;
    const socket = {
      emit: (event: Event) => events.push(event),
      to: () => ({ emit: () => {} }),
    } as unknown as Socket;
    const world = {
      players: {
        get: () => player,
        getBySocketId: () => player,
        update: (_: string, patch: Partial<PlayerConfig>) =>
          Object.assign(player, patch),
      },
      affected: new Set<string>(),
    } as unknown as World;
    const io = { to: () => ({ emit: () => {} }) } as unknown as Server;

    handlers.item.consume({ name: EntityName.POTION2 }, socket, io, world);
    return events;
  };

  test("consuming confirms to the drinker only when it went through", () => {
    assert.ok(!consume(100).includes(Event.ITEM_CONSUME));
    assert.ok(consume(50).includes(Event.ITEM_CONSUME));
  });

  test("consumables without a restore are never wasted", () => {
    for (const name of [
      EntityName.SOUP_OF_THE_HIKER,
      EntityName.POTION4,
      EntityName.SMELLING_SALTS,
      EntityName.BACKPACK,
    ])
      assert.equal(wasted(of(name), full), false);
  });
});

describe("run draughts", () => {
  const drink = (potion: EntityName) => {
    const player = {
      id: "a",
      socketId: "socket_a",
      map: MapName.VILLAGE,
      health: 100,
      maxHealth: 100,
      mana: 100,
      maxMana: 100,
      inventory: [{ name: potion, quantity: 1, stackable: true }],
    } as unknown as PlayerConfig;
    const party = {
      id: "p",
      leader: "a",
      members: ["a"],
      ready: [],
      status: "lobby",
      depth: 0,
      unlocked: 0,
      opened: [] as MapName[],
    };
    const socket = { id: "socket_a", emit: () => true } as unknown as Socket;
    const io = { to: () => ({ emit: () => true }) } as unknown as Server;
    const world = {
      players: { getBySocketId: () => player },
      parties: { getByPlayerId: () => party },
    } as unknown as World;

    handlers.item.consume({ name: potion }, socket, io, world);

    return party;
  };

  test("Giant's Stalk opens only the Isles", () => {
    const party = drink(EntityName.POTION6);

    assert.equal(party.unlocked, 5);
    assert.deepEqual(party.opened, [MapName.ISLES]);
  });

  test("To the Marrow opens only the Nether", () => {
    const party = drink(EntityName.POTION9);

    assert.equal(party.unlocked, 5);
    assert.deepEqual(party.opened, [MapName.NETHER]);
  });
});
