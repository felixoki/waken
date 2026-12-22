import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import {
  DevCommand,
  Event,
  Hit,
  MapName,
  Party,
  PartyStatus,
  WeatherName,
} from "../types";
import { World } from "../World";

process.env.DEV_COMMANDS = "1";

const { handlers } = await import("./index");
const { redis } = await import("../db/redis");
const { pg } = await import("../db/postgres");

type Sent = { event: string; data: unknown };

const stage = () => {
  const sent: Sent[] = [];
  const rooms = new Set<string>();
  const parties = new Map<string, Party>();
  const player = { id: "p1", map: MapName.VILLAGE, x: 100, y: 200 };

  const socket = {
    id: "s1",
    emit: (event: string, data: unknown) => sent.push({ event, data }),
    join: (room: string) => rooms.add(room),
    leave: (room: string) => rooms.delete(room),
  } as unknown as Socket;

  const io = {
    emit: (event: string, data: unknown) => sent.push({ event, data }),
    to: () => ({ emit: () => true }),
  } as unknown as Server;

  const world = {
    weather: { current: WeatherName.RAIN, remaining: 0, lightning: 0 },
    players: { getBySocketId: () => player, get: () => undefined },
    parties: {
      getByPlayerId: (id: string) =>
        [...parties.values()].find((p) => p.members.includes(id)),
      add: (id: string, data: Party) => parties.set(id, data),
      remove: (id: string) => parties.delete(id),
      getLobbies: () => [],
    },
  } as unknown as World;

  const replies = () =>
    sent
      .filter((s) => s.event === Event.DEV_OUTPUT)
      .map((s) => s.data as { lines: string[]; error: boolean });

  return { sent, rooms, parties, socket, io, world, replies };
};

const settled = () => new Promise((done) => setImmediate(done));

describe("dev commands", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("prototype keys are unknown commands", () => {
    for (const name of [
      "valueOf",
      "hasOwnProperty",
      "__proto__",
      "constructor",
      "toString",
    ]) {
      const replies: { lines: string[]; error: boolean }[] = [];
      const socket = {
        emit: (event: Event, data: { lines: string[]; error: boolean }) => {
          if (event === Event.DEV_OUTPUT) replies.push(data);
          return true;
        },
      } as unknown as Socket;

      assert.doesNotThrow(() =>
        handlers.dev.run(
          { name: name as DevCommand },
          socket,
          {} as Server,
          {} as World,
        ),
      );
      assert.equal(replies.length, 1, name);
      assert.equal(replies[0].error, true);
      assert.match(replies[0].lines[0], /unknown command/);
    }
  });

  test("weather sets and broadcasts the weather", () => {
    const { sent, socket, io, world, replies } = stage();

    handlers.dev.run(
      { name: DevCommand.WEATHER, args: ["clear"] },
      socket,
      io,
      world,
    );

    assert.equal(world.weather.current, WeatherName.CLEAR);
    assert.ok(world.weather.remaining > 0);
    assert.ok(
      sent.some(
        (s) => s.event === Event.WORLD_WEATHER && s.data === WeatherName.CLEAR,
      ),
    );
    assert.equal(replies()[0].error, false);
  });

  test("seed fixes level generation until cleared", () => {
    const { socket, io, world } = stage();

    handlers.dev.run({ name: DevCommand.SEED, args: ["deer-1"] }, socket, io, world);
    assert.equal(world.seed, "deer-1");

    handlers.dev.run({ name: DevCommand.SEED, args: [] }, socket, io, world);
    assert.equal(world.seed, undefined);
  });

  test("spawn places the entity at an offset from the player", () => {
    const { socket, io, world } = stage();
    const create = handlers.entity.create;
    const spawned: { x: number; y: number; health?: number }[] = [];
    handlers.entity.create = ((config: { x: number; y: number; health: number }) => {
      spawned.push(
        spawned.length === 2
          ? { x: config.x, y: config.y, health: config.health }
          : { x: config.x, y: config.y },
      );
      return null;
    }) as unknown as typeof create;

    try {
      handlers.dev.run({ name: DevCommand.SPAWN, args: ["goblin1"] }, socket, io, world);
      handlers.dev.run(
        { name: DevCommand.SPAWN, args: ["goblin1", "-60", "40"] },
        socket,
        io,
        world,
      );
      handlers.dev.run(
        { name: DevCommand.SPAWN, args: ["goblin1", "0", "0", "10"] },
        socket,
        io,
        world,
      );
    } finally {
      handlers.entity.create = create;
    }

    assert.deepEqual(spawned, [
      { x: 148, y: 200 },
      { x: 40, y: 240 },
      { x: 100, y: 200, health: 10 },
    ]);
  });

  test("stage makes the player immune to hits until toggled off", () => {
    const { socket, io, world } = stage();
    const updates: unknown[] = [];
    const goblin = { id: "g1", name: "goblin1", map: MapName.FOREST, health: 100 };
    const player = { id: "p1", map: MapName.FOREST, health: 100, isDead: false, x: 0, y: 0 };
    Object.assign(world, {
      staged: new Set<string>(),
      players: {
        getBySocketId: () => player,
        get: (id: string) => (id === "p1" ? player : undefined),
        update: (...args: unknown[]) => updates.push(args),
      },
      entities: { get: (id: string) => (id === "g1" ? goblin : undefined) },
    });
    const hit = {
      attackerId: "g1",
      targetId: "p1",
      config: { name: "bite", damage: { type: "physical", amount: 10 }, knockback: 0 },
    } as unknown as Hit;

    handlers.dev.run({ name: DevCommand.STAGE }, socket, io, world);
    handlers.combat.hit(hit, socket, io, world);
    assert.equal(updates.length, 0);

    handlers.dev.run({ name: DevCommand.STAGE }, socket, io, world);
    assert.equal(world.staged.size, 0);
  });

  test("clear despawns nearby creatures and leaves the rest", () => {
    const { socket, io, world, replies } = stage();
    Object.assign(world, {
      entities: {
        getByMap: () => [
          { id: "near", name: "goblin1", x: 150, y: 200 },
          { id: "far", name: "goblin1", x: 2000, y: 200 },
          { id: "tree", name: "tree1", x: 110, y: 200 },
        ],
      },
      chunks: { getPartyByEntity: () => undefined },
    });
    const remove = handlers.entity.remove;
    const removed: string[] = [];
    handlers.entity.remove = ((id: string) => {
      removed.push(id);
    }) as typeof remove;

    try {
      handlers.dev.run({ name: DevCommand.CLEAR, args: ["400"] }, socket, io, world);
    } finally {
      handlers.entity.remove = remove;
    }

    assert.deepEqual(removed, ["near"]);
    assert.equal(replies()[0].error, false);
  });

  test("remove despawns the nearest named entity at the offset", () => {
    const { socket, io, world, replies } = stage();
    const player = world.players.getBySocketId(socket.id)!;
    Object.assign(world, {
      entities: {
        getByMap: () => [
          { id: "close", name: "raspberry", x: player.x + 42, y: player.y + 10 },
          { id: "other", name: "raspberry", x: player.x + 80, y: player.y + 10 },
          { id: "sage", name: "clary_sage", x: player.x + 40, y: player.y + 8 },
        ],
      },
      chunks: { getPartyByEntity: () => undefined },
    });
    const remove = handlers.entity.remove;
    const removed: string[] = [];
    handlers.entity.remove = ((id: string) => {
      removed.push(id);
    }) as typeof remove;

    try {
      handlers.dev.run({ name: DevCommand.REMOVE, args: ["raspberry", "40", "8"] }, socket, io, world);
      handlers.dev.run({ name: DevCommand.REMOVE, args: ["raspberry", "400", "8"] }, socket, io, world);
    } finally {
      handlers.entity.remove = remove;
    }

    assert.deepEqual(removed, ["close"]);
    assert.equal(replies()[0].error, false);
    assert.equal(replies()[1].error, true);
  });

  test("health sets the nearest living named entity", () => {
    const { socket, io, world, replies } = stage();
    const player = world.players.getBySocketId(socket.id)!;
    const updates: [string, unknown][] = [];
    Object.assign(world, {
      entities: {
        getByMap: () => [
          { id: "far", name: "golem", x: player.x + 200, y: player.y, health: 260, maxHealth: 260 },
          {
            id: "near",
            name: "golem",
            x: player.x + 40,
            y: player.y,
            health: 260,
            maxHealth: 260,
            effects: [{ name: "shield", absorb: 50 }, { name: "slow" }],
          },
          { id: "dead", name: "golem", x: player.x + 10, y: player.y, health: 0, maxHealth: 260 },
        ],
        update: (id: string, patch: unknown) => updates.push([id, patch]),
      },
      chunks: { getPartyByEntity: () => undefined, getChunkByEntity: () => undefined },
    });

    handlers.dev.run({ name: DevCommand.HEALTH, args: ["golem", "40"] }, socket, io, world);
    handlers.dev.run({ name: DevCommand.HEALTH, args: ["golem", "900"] }, socket, io, world);
    handlers.dev.run({ name: DevCommand.HEALTH, args: ["goblin1", "40"] }, socket, io, world);
    handlers.dev.run({ name: DevCommand.HEALTH, args: ["golem", "30", "golem"] }, socket, io, world);

    assert.deepEqual(updates, [
      ["near", { health: 40, maxHealth: 260, effects: [{ name: "slow" }] }],
      ["near", { health: 900, maxHealth: 900, effects: [{ name: "slow" }] }],
      ["near", { health: 30, maxHealth: 260, effects: [{ name: "slow" }] }],
    ]);
    assert.equal(replies()[2].error, true);
  });

  test("weather refuses unknown weather", () => {
    const { socket, io, world, replies } = stage();

    handlers.dev.run(
      { name: DevCommand.WEATHER, args: ["hail"] },
      socket,
      io,
      world,
    );

    assert.equal(world.weather.current, WeatherName.RAIN);
    assert.equal(replies()[0].error, true);
  });

  test("go to an instanced map starts a solo run at its depth", async () => {
    const { sent, rooms, parties, socket, io, world, replies } = stage();
    const enter = handlers.party.enter;
    const entered: Party[] = [];
    handlers.party.enter = async (_io, _world, data) => {
      entered.push({ ...data });
      return true;
    };

    try {
      handlers.dev.run(
        { name: DevCommand.GO, args: [MapName.TEMPLE] },
        socket,
        io,
        world,
      );
      await settled();
    } finally {
      handlers.party.enter = enter;
    }

    const [party] = parties.values();
    assert.equal(entered.length, 1);
    assert.equal(party.status, PartyStatus.IN_GAME);
    assert.equal(party.depth, 2);
    assert.deepEqual(party.members, ["p1"]);
    assert.ok(party.opened.includes(MapName.ISLES));
    assert.ok(rooms.has(`party:${party.id}`));
    assert.ok(
      sent.some(
        (s) =>
          s.event === Event.PARTY_START_LOADING && s.data === MapName.TEMPLE,
      ),
    );
    assert.equal(replies()[0].error, false);
  });

  test("go to an instanced map with all brings every free player", async () => {
    const { sent, parties, socket, io, world } = stage();
    const friend: Sent[] = [];
    const rooms = new Set<string>();
    const other = {
      id: "s2",
      emit: (event: string, data: unknown) => friend.push({ event, data }),
      join: (room: string) => rooms.add(room),
      leave: (room: string) => rooms.delete(room),
    };
    Object.assign(world.players, {
      all: [
        { id: "p1", socketId: "s1" },
        { id: "p2", socketId: "s2" },
      ],
    });
    Object.assign(io, { sockets: { sockets: new Map([["s2", other]]) } });

    const enter = handlers.party.enter;
    handlers.party.enter = async () => true;
    try {
      handlers.dev.run(
        { name: DevCommand.GO, args: [MapName.FOREST, "all"] },
        socket,
        io,
        world,
      );
      await settled();
    } finally {
      handlers.party.enter = enter;
    }

    const [party] = parties.values();
    assert.deepEqual(party.members, ["p1", "p2"]);
    assert.ok(rooms.has(`party:${party.id}`));
    assert.ok(friend.some((s) => s.event === Event.PARTY_START_LOADING));
    assert.ok(sent.some((s) => s.event === Event.PARTY_START_LOADING));
  });

  test("go to an instanced map cleans up when entering fails", async () => {
    const { sent, rooms, parties, socket, io, world, replies } = stage();
    const enter = handlers.party.enter;
    handlers.party.enter = async () => false;

    try {
      handlers.dev.run(
        { name: DevCommand.GO, args: [MapName.FOREST] },
        socket,
        io,
        world,
      );
      await settled();
    } finally {
      handlers.party.enter = enter;
    }

    assert.equal(parties.size, 0);
    assert.equal(rooms.size, 0);
    assert.ok(sent.some((s) => s.event === Event.PLAYER_TRANSITION_DENIED));
    assert.equal(replies()[0].error, true);
  });

  test("go to an instanced map refuses while in a party", async () => {
    const { parties, socket, io, world, replies } = stage();
    parties.set("old", {
      id: "old",
      leader: "p1",
      members: ["p1"],
      ready: [],
      status: PartyStatus.LOBBY,
      depth: 0,
      unlocked: 0,
      opened: [],
    });

    handlers.dev.run(
      { name: DevCommand.GO, args: [MapName.FOREST] },
      socket,
      io,
      world,
    );
    await settled();

    assert.equal(parties.size, 1);
    assert.equal(replies()[0].error, true);
  });
});
