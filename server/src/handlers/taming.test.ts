import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import {
  EntityConfig,
  EntityName,
  Item,
  MapName,
  PlayerConfig,
  SlotType,
} from "../types";
import { DAY, INVENTORY_SIZE } from "../globals";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const filled = (free: number): (Item | null)[] =>
  Array.from({ length: INVENTORY_SIZE }, (_, i) =>
    i < INVENTORY_SIZE - free
      ? { name: EntityName.SOULSTONE, quantity: 1, stackable: false }
      : null,
  );

const NOW = 10 * DAY;
const time = { days: 10, current: 0 };

const setup = (options: {
  tool?: EntityName;
  tamed?: boolean;
  shornAt?: number;
  free?: number;
}) => {
  const sheep = {
    id: "s",
    name: EntityName.SHEEP,
    map: MapName.VILLAGE,
    x: 0,
    y: 0,
    tame: { isTamed: options.tamed ?? true, shornAt: options.shornAt },
  } as EntityConfig;
  const player = {
    inventory: filled(options.free ?? 5),
    active: 0,
    hotbar: [
      {
        type: SlotType.ENTITY,
        item: {
          name: options.tool ?? EntityName.SHEARS,
          quantity: 1,
          stackable: false,
        },
      },
    ],
  } as unknown as PlayerConfig;
  const world = {
    players: { getBySocketId: () => player },
    entities: {
      get: (id: string) => (id === sheep.id ? sheep : undefined),
      update: (_: string, patch: Partial<EntityConfig>) =>
        Object.assign(sheep, patch),
    },
    chunks: { getChunkByEntity: () => null },
    getTime: () => time,
  } as unknown as World;
  const socket = {
    emit: () => {},
    to: () => ({ emit: () => {} }),
  } as unknown as Socket;

  const shear = () =>
    handlers.taming.shear({ id: sheep.id }, socket, {} as Server, world);
  const wool = () =>
    player.inventory
      .filter((item) => item?.name === EntityName.WOOL)
      .reduce((sum, item) => sum + (item?.quantity ?? 0), 0);

  return { sheep, shear, wool };
};

describe("shearing", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("a tamed sheep gives 3 wool to shears", () => {
    const { sheep, shear, wool } = setup({});

    shear();

    assert.equal(wool(), 3);
    assert.ok(sheep.tame?.shornAt);
  });

  test("needs shears in hand", () => {
    const { shear, wool } = setup({ tool: EntityName.BUCKET });

    shear();

    assert.equal(wool(), 0);
  });

  test("needs a tamed sheep", () => {
    const { shear, wool } = setup({ tamed: false });

    shear();

    assert.equal(wool(), 0);
  });

  test("waits out the cooldown", () => {
    const { shear, wool } = setup({ shornAt: NOW - DAY });

    shear();

    assert.equal(wool(), 0);
  });

  test("grows back after the cooldown", () => {
    const { shear, wool } = setup({ shornAt: NOW - 3 * DAY });

    shear();

    assert.equal(wool(), 3);
  });

  test("needs room in the inventory", () => {
    const { sheep, shear, wool } = setup({ free: 0 });

    shear();

    assert.equal(wool(), 0);
    assert.equal(sheep.tame?.shornAt, undefined);
  });
});

describe("taming clock", () => {
  test("maturing counts game time, not wall-clock time", () => {
    const lamb = {
      id: "l",
      name: EntityName.LAMB,
      map: MapName.VILLAGE,
      x: 0,
      y: 0,
      createdAt: NOW - 10_000,
      tame: { isTamed: true },
    } as EntityConfig;
    let removed = false;
    const world = {
      entities: {
        get: () => lamb,
        remove: () => {
          removed = true;
        },
      },
      getTime: () => time,
    } as unknown as World;

    handlers.taming.mature(
      { id: lamb.id },
      {} as Socket,
      {} as Server,
      world,
    );

    assert.equal(removed, false);
  });

  test("rebase clamps wall-clock stamps from old saves to the game clock", () => {
    const wall = 1_800_000_000_000;
    const entity = {
      id: "c",
      name: EntityName.COW,
      map: MapName.VILLAGE,
      x: 0,
      y: 0,
      createdAt: wall,
      tame: { isTamed: true, fedAt: wall, bredAt: NOW - 5, milkedAt: wall },
    } as EntityConfig;

    handlers.taming.rebase(entity, NOW);

    assert.equal(entity.createdAt, NOW);
    assert.equal(entity.tame?.fedAt, NOW);
    assert.equal(entity.tame?.bredAt, NOW - 5);
    assert.equal(entity.tame?.milkedAt, NOW);
    assert.equal(entity.tame?.shornAt, undefined);
  });
});
