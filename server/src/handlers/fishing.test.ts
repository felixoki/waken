import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import { ChunkManager } from "../managers/Chunk";
import {
  Event,
  FishName,
  FishingPhase,
  FishingSync,
  MapName,
  Party,
  PlayerConfig,
} from "../types";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const relay = (player: PlayerConfig, party?: Party) => {
  const sent: { rooms: string | string[]; event: Event; data: FishingSync }[] =
    [];
  const world = {
    players: { getBySocketId: () => player },
    parties: { getByPlayerId: () => party },
    sublevels: { entranceOf: () => undefined },
    chunks: new ChunkManager(),
  } as unknown as World;
  const socket = {
    id: "s",
    emit: () => assert.fail("echoed to the sender"),
    to: (rooms: string | string[]) => ({
      emit: (event: Event, data: FishingSync) =>
        sent.push({ rooms, event, data }),
    }),
  } as unknown as Socket;

  return { world, socket, sent };
};

describe("fishing phase", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("goes to the fisher's chunk with their own id", () => {
    const player = {
      id: "p",
      map: MapName.VILLAGE,
      x: 10,
      y: 10,
    } as PlayerConfig;
    const ctx = relay(player);

    handlers.fishing.phase(
      {
        id: "someone-else",
        phase: FishingPhase.CATCHING,
        fish: { name: FishName.CARP, weight: 1.2, percentile: 0.5 },
      },
      ctx.socket,
      ctx.world,
    );

    assert.equal(ctx.sent.length, 1);
    assert.equal(ctx.sent[0].rooms, `chunk:${MapName.VILLAGE}:0:0`);
    assert.equal(ctx.sent[0].event, Event.FISHING_PHASE);
    assert.equal(ctx.sent[0].data.id, "p");
    assert.equal(ctx.sent[0].data.fish?.name, FishName.CARP);
  });

  test("reaches the party in an instanced map", () => {
    const player = {
      id: "p",
      map: MapName.ISLES,
      x: 10,
      y: 10,
    } as PlayerConfig;
    const ctx = relay(player, { id: "party1" } as Party);

    handlers.fishing.phase(
      { id: "p", phase: FishingPhase.BITE },
      ctx.socket,
      ctx.world,
    );

    assert.deepEqual(ctx.sent[0].rooms, [
      `chunk:${MapName.ISLES}:party1:0:0`,
      "party:party1",
    ]);
  });
});
