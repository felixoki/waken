import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { AddressInfo } from "node:net";
import { Server } from "socket.io";
import { io as connect, Socket as Client } from "socket.io-client";
import type { EntityName, Item, PlayerConfig } from "../types";
import type { PlayerData } from "../db/save";

process.env.WORLD_ID = "reconnect-test";
process.env.SESSION_SECRET = "test-secret";

await import("./index");
const { World } = await import("../World");
const { registerHandlers } = await import("../socket/index");
const { save } = await import("../db/save");
const { load } = await import("../db/load");
const { redis } = await import("../db/redis");
const { pg } = await import("../db/postgres");
const { Event, MapName, SlotType, StoryFlag } = await import("../types");
const { session } = await import("../session");

const saves = new Map<string, string>();
let saveDelay = 0;

save.player = (async (_: string, data: PlayerData) => {
  await new Promise((resolve) => setTimeout(resolve, saveDelay));
  saves.set(
    data.playerId,
    JSON.stringify({ position: data.position, health: data.health, data: data.data }),
  );
}) as typeof save.player;

load.player = (async (_: string, id: string) => {
  const saved = saves.get(id);
  return saved ? JSON.parse(saved) : null;
}) as typeof load.player;

const wood = (quantity: number): Item => ({
  name: "wood" as EntityName,
  quantity,
  stackable: true,
});

const setup = async () => {
  const http = createServer();
  const io = new Server(http);
  const world = new World(io);
  world.load();
  io.use((socket, next) => {
    socket.data.playerId = session.verify(socket.handshake.auth.token)?.id;
    next();
  });
  io.on("connection", (socket) => registerHandlers(io, socket, world));
  await new Promise<void>((resolve) => http.listen(0, resolve));
  const url = `http://localhost:${(http.address() as AddressInfo).port}`;

  const clients: Client[] = [];
  const join = async (playerId: string) => {
    const client = connect(url, {
      transports: ["websocket"],
      reconnection: false,
      auth: { token: session.issue({ id: playerId, name: playerId }) },
    });
    clients.push(client);
    await new Promise<void>((resolve) => client.on("connect", () => resolve()));
    const local = new Promise<PlayerConfig>((resolve) =>
      client.once(Event.PLAYER_CREATE_LOCAL, resolve),
    );
    client.emit(Event.PLAYER_CREATE);
    return { client, player: await local };
  };

  const close = () => {
    for (const client of clients) client.close();
    io.close();
  };

  return { world, join, close };
};

const settle = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));

after(async () => {
  redis.disconnect();
  await pg.end();
});

describe("reconnect", () => {
  test("a player comes back with what they had", { timeout: 5000 }, async (t) => {
    const { world, join, close } = await setup();
    t.after(close);

    const first = await join("returning");
    assert.equal(first.player.isAuthority, true);

    const live = world.players.get("returning")!;
    live.x = 321;
    live.y = 654;
    live.inventory[0] = wood(9);
    live.hotbar[1] = { type: SlotType.ENTITY, item: wood(2) };
    live.story.flags.push(StoryFlag.BARREN_BUCKET);

    first.client.close();
    await settle();

    assert.equal(world.players.get("returning"), undefined);
    assert.equal(world.authority.get(MapName.VILLAGE), undefined);

    const second = await join("returning");

    assert.equal(second.player.x, 321);
    assert.equal(second.player.y, 654);
    assert.equal(second.player.map, MapName.VILLAGE);
    assert.deepEqual(second.player.inventory[0], wood(9));
    assert.deepEqual(second.player.hotbar[1], { type: SlotType.ENTITY, item: wood(2) });
    assert.ok(second.player.story.flags.includes(StoryFlag.BARREN_BUCKET));
    assert.equal(second.player.isAuthority, true);
    assert.equal(world.players.all.length, 1);
    assert.equal(world.authority.get(MapName.VILLAGE), "returning");
  });

  test("rejoining before the old socket drops takes over the live session", { timeout: 5000 }, async (t) => {
    const { world, join, close } = await setup();
    t.after(close);

    const first = await join("crashed");
    world.players.get("crashed")!.inventory[0] = wood(6);

    const disconnected = new Promise<void>((resolve) => first.client.on("disconnect", () => resolve()));
    const second = await join("crashed");
    await disconnected;
    await settle();

    assert.deepEqual(second.player.inventory[0], wood(6));
    assert.equal(world.players.all.length, 1);
    assert.equal(world.players.get("crashed")?.socketId, second.client.id);
    assert.equal(world.authority.get(MapName.VILLAGE), "crashed");

    world.players.get("crashed")!.inventory[1] = wood(1);
    second.client.close();
    await settle();

    assert.equal(world.players.all.length, 0);
    assert.deepEqual(JSON.parse(saves.get("crashed")!).data.inventory[1], wood(1));
  });

  test("rejoining while the disconnect is still saving waits for that save", { timeout: 5000 }, async (t) => {
    saveDelay = 200;
    t.after(() => {
      saveDelay = 0;
    });
    const { world, join, close } = await setup();
    t.after(close);

    const first = await join("hasty");
    world.players.get("hasty")!.inventory[0] = wood(4);

    first.client.close();
    await settle(20);
    const second = await join("hasty");
    await settle(300);

    assert.deepEqual(second.player.inventory[0], wood(4));
    assert.equal(world.players.all.length, 1);
    assert.equal(world.players.get("hasty")?.socketId, second.client.id);
  });
});
