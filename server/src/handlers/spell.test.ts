import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import { EntityName, MapName, PlayerConfig, SpellName } from "../types";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

after(async () => {
  redis.disconnect();
  await pg.end();
});

const setupFn = () => {
  const player = {
    id: "a",
    socketId: "socket_a",
    map: MapName.NETHER,
    mana: 50,
  } as unknown as PlayerConfig;

  const socket = { id: player.socketId, emit: () => true } as unknown as Socket;

  const world = {
    freecast: new Set<string>(),
    players: {
      getBySocketId: (id: string) =>
        id === player.socketId ? player : undefined,
      update: (_id: string, changes: Partial<PlayerConfig>) =>
        Object.assign(player, changes),
    },
  } as unknown as World;

  return { world, io: {} as Server, socket, player };
};

describe("spell.cast", () => {
  test("a spell cast in a form that has it as an attack costs no mana", () => {
    const { world, io, socket, player } = setupFn();

    handlers.spell.cast(
      { name: SpellName.HYPERBEAM, form: EntityName.FROG_CREATURE },
      socket,
      io,
      world,
    );

    assert.equal(player.mana, 50);
  });

  test("the same spell costs mana outside the form", () => {
    const { world, io, socket, player } = setupFn();

    handlers.spell.cast({ name: SpellName.HYPERBEAM }, socket, io, world);

    assert.equal(player.mana, 46);
  });

  test("a form that lacks the spell does not make it free", () => {
    const { world, io, socket, player } = setupFn();

    handlers.spell.cast(
      { name: SpellName.HYPERBEAM, form: EntityName.DRAGON },
      socket,
      io,
      world,
    );

    assert.equal(player.mana, 46);
  });
});
