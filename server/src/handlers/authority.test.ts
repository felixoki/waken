import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import { Event, MapName, PlayerConfig } from "../types";
import { SublevelStore } from "../stores/Sublevel";
import { AuthorityManager } from "../managers/Authority";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

after(async () => {
  redis.disconnect();
  await pg.end();
});

const ENTRANCE = "entrance1";

const setup = (ids: string[], map: MapName = MapName.VILLAGE) => {
  const players = new Map<string, PlayerConfig>();
  const emitted = new Map<string, [Event, unknown][]>();
  const sockets = new Map<string, Socket>();

  for (const id of ids) {
    const socketId = `socket_${id}`;
    players.set(id, { id, socketId, map, isAuthority: false } as PlayerConfig);
    emitted.set(id, []);
    sockets.set(socketId, {
      id: socketId,
      join: () => {},
      leave: () => {},
      emit: (event: Event, data: unknown) =>
        emitted.get(id)!.push([event, data]),
    } as unknown as Socket);
  }

  const world = {
    sublevels: new SublevelStore(),
    authority: new AuthorityManager(),
    parties: { get: () => undefined },
    chunks: { getActiveEntities: () => [] },
    entities: { get: () => undefined },
    players: {
      get: (id: string) => players.get(id),
      getByMap: (m: MapName) =>
        [...players.values()].filter((p) => p.map === m),
      getBySocketId: (socketId: string) =>
        [...players.values()].find((p) => p.socketId === socketId),
      update: (id: string, data: Partial<PlayerConfig>) => {
        const player = players.get(id);
        if (player) players.set(id, { ...player, ...data });
      },
    },
  } as unknown as World;

  const io = { sockets: { sockets } } as unknown as Server;
  const socket = (id: string) => sockets.get(`socket_${id}`)!;
  const told = (id: string) =>
    emitted
      .get(id)!
      .filter(([event]) => event === Event.PLAYER_AUTHORITY)
      .map(([, data]) => data);

  return { world, io, socket, told };
};

describe("authority.visibility", () => {
  test("a hidden holder hands authority to a visible player on the map", () => {
    const { world, io, socket, told } = setup(["a", "b"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");

    handlers.authority.visibility(io, socket("a"), world, true);

    assert.equal(world.authority.get(MapName.VILLAGE), "b");
    assert.deepEqual(told("a"), [true, false]);
    assert.deepEqual(told("b"), [true]);
    assert.equal(world.players.get("a")?.isAuthority, false);
  });

  test("a hidden holder alone on the map keeps authority", () => {
    const { world, io, socket } = setup(["a"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");

    handlers.authority.visibility(io, socket("a"), world, true);

    assert.equal(world.authority.get(MapName.VILLAGE), "a");
  });

  test("a hidden holder skips other hidden players", () => {
    const { world, io, socket } = setup(["a", "b", "c"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");
    handlers.authority.visibility(io, socket("b"), world, true);

    handlers.authority.visibility(io, socket("a"), world, true);

    assert.equal(world.authority.get(MapName.VILLAGE), "c");
  });

  test("a player coming back takes authority from a hidden holder", () => {
    const { world, io, socket } = setup(["a", "b"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");
    handlers.authority.visibility(io, socket("b"), world, true);
    handlers.authority.visibility(io, socket("a"), world, true);

    handlers.authority.visibility(io, socket("b"), world, false);

    assert.equal(world.authority.get(MapName.VILLAGE), "b");
  });

  test("a player coming back leaves a visible holder alone", () => {
    const { world, io, socket } = setup(["a", "b"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");
    handlers.authority.visibility(io, socket("b"), world, true);

    handlers.authority.visibility(io, socket("b"), world, false);

    assert.equal(world.authority.get(MapName.VILLAGE), "a");
  });

  test("hands over inside a sublevel instance", () => {
    const { world, io, socket } = setup(["a", "b"], MapName.CAVE);
    world.sublevels.setInstance(ENTRANCE, Promise.resolve(null), MapName.CAVE);
    world.sublevels.join(ENTRANCE, "a");
    world.sublevels.join(ENTRANCE, "b");
    handlers.authority.assign(io, world, MapName.CAVE, "a", ENTRANCE);

    handlers.authority.visibility(io, socket("a"), world, true);

    assert.equal(world.authority.get(MapName.CAVE, ENTRANCE), "b");
  });
});

describe("authority.vacant and transfer", () => {
  test("a hidden holder counts as vacant for players entering", () => {
    const { world, io, socket } = setup(["a"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");

    assert.equal(handlers.authority.vacant(world, MapName.VILLAGE), false);
    handlers.authority.visibility(io, socket("a"), world, true);
    assert.equal(handlers.authority.vacant(world, MapName.VILLAGE), true);
  });

  test("transfer prefers a visible candidate", () => {
    const { world, io, socket } = setup(["a", "b", "c"]);
    handlers.authority.assign(io, world, MapName.VILLAGE, "a");
    handlers.authority.visibility(io, socket("b"), world, true);

    const next = handlers.authority.transfer(
      io,
      world,
      MapName.VILLAGE,
      "a",
      world.players.getByMap(MapName.VILLAGE),
    );

    assert.equal(next, "c");
  });
});
