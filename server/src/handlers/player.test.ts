import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { AddressInfo } from "node:net";
import { Server, Socket } from "socket.io";
import { io as connect } from "socket.io-client";
import { handlers } from "./index";
import { World } from "../World";
import { ChunkManager } from "../managers/Chunk";
import {
  Direction,
  EffectName,
  EntityName,
  Event,
  Input,
  Item,
  MapName,
  PlayerConfig,
  StateName,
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

describe("player input", () => {
  test("a party member in the same chunk gets each input once", async () => {
    const http = createServer();
    const io = new Server(http);
    await new Promise<void>((resolve) => http.listen(0, resolve));
    const url = `http://localhost:${(http.address() as AddressInfo).port}`;

    const sockets: Socket[] = [];
    io.on("connection", (socket) => sockets.push(socket));

    const sender = connect(url, { transports: ["websocket"] });
    const receiver = connect(url, { transports: ["websocket"] });
    await Promise.all(
      [sender, receiver].map(
        (client) =>
          new Promise<void>((resolve) => client.on("connect", () => resolve())),
      ),
    );
    await new Promise((resolve) => setImmediate(resolve));

    const senderSocket = sockets.find((socket) => socket.id === sender.id)!;
    const receiverSocket = sockets.find((socket) => socket.id === receiver.id)!;

    const players = new Map<string, PlayerConfig>([
      [
        senderSocket.id,
        player({ id: "player1", socketId: senderSocket.id, isDead: false }),
      ],
    ]);
    const chunks = new ChunkManager();
    const world = {
      players: {
        getBySocketId: (id: string) => players.get(id),
        update: () => {},
      },
      parties: { getByPlayerId: () => ({ id: "party1" }) },
      sublevels: { entranceOf: () => undefined },
      chunks,
      entities: { get: () => undefined },
    } as unknown as World;

    const key = chunks.toChunkKey(MapName.VILLAGE, 0, 0);
    receiverSocket.join([`chunk:${key}`, "party:party1"]);

    let received = 0;
    receiver.on(Event.PLAYER_INPUT, () => received++);

    const input: Input = {
      id: "player1",
      x: 0,
      y: 0,
      facing: Direction.DOWN,
      moving: [],
      isRunning: false,
      isJumping: false,
      isRolling: false,
      pointerdown: false,
      state: StateName.IDLE,
      equipped: null,
      active: 0,
    };
    handlers.player.input(input, senderSocket, io, world);

    await new Promise((resolve) => setTimeout(resolve, 100));

    sender.close();
    receiver.close();
    io.close();

    assert.equal(received, 1);
  });
});

describe("remote player", () => {
  test("others get what they draw, not inventory, story or socket", () => {
    const config = player({
      socketId: "socket1",
      inventory: [wood],
      robe: [null],
      hotbar: [],
    });
    const remote = handlers.player.remote(config);

    assert.equal(remote.id, config.id);
    assert.equal(remote.health, config.health);
    assert.deepEqual(remote.robe, config.robe);
    for (const key of ["inventory", "story", "socketId", "records", "spells"])
      assert.equal(key in remote, false);
  });
});
