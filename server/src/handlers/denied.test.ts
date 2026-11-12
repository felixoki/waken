import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import {
  EntityConfig,
  EntityName,
  Event,
  MapName,
  Notice,
  NoticeKind,
  Party,
  PartyStatus,
  PlayerConfig,
  Warning,
} from "../types";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";

const setup = (entity?: EntityConfig, party?: Party) => {
  const events: Event[] = [];
  const notices: Notice[] = [];
  const player = { id: "p", map: MapName.VILLAGE } as PlayerConfig;
  const world = {
    players: { getBySocketId: () => player },
    parties: { getByPlayerId: () => party },
    entities: { get: () => entity },
    story: { has: () => false },
  } as unknown as World;
  const room = { emit: () => true };
  const socket = {
    id: "s",
    emit: (event: Event, data: unknown) => {
      events.push(event);
      if (event === Event.NOTIFY) notices.push(data as Notice);
      return true;
    },
    to: () => room,
  } as unknown as Socket;
  const io = { to: () => room } as unknown as Server;

  return { world, socket, io, events, notices };
};

describe("denied actions warn", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("locked map names the door", async () => {
    const mill = { id: "m", name: EntityName.WINDMILL } as EntityConfig;
    const ctx = setup(mill);

    await handlers.player.transition(
      { to: MapName.WINDMILL, x: 0, y: 0, from: "m" },
      ctx.io,
      ctx.socket,
      ctx.world,
    );

    assert.ok(ctx.events.includes(Event.PLAYER_TRANSITION_DENIED));
    assert.deepEqual(ctx.notices, [
      {
        kind: NoticeKind.WARN,
        warning: Warning.CANNOT_ENTER,
        entity: EntityName.WINDMILL,
      },
    ]);
  });

  test("locked converter names the entity", () => {
    const forge = { id: "f", name: EntityName.FORGE } as EntityConfig;
    const ctx = setup(forge);

    handlers.storage.open({ entityId: "f" }, ctx.socket, ctx.world);

    assert.ok(!ctx.events.includes(Event.STORAGE_OPEN));
    assert.deepEqual(ctx.notices, [
      {
        kind: NoticeKind.WARN,
        warning: Warning.CANNOT_USE,
        entity: EntityName.FORGE,
      },
    ]);
  });

  test("descending too deep says the dream is too shallow", async () => {
    const party = {
      id: "x",
      status: PartyStatus.IN_GAME,
      depth: 0,
      unlocked: 0,
      members: ["p"],
    } as unknown as Party;
    const ctx = setup(undefined, party);

    const ok = await handlers.party.descend(
      { to: MapName.DUNGEON, x: 0, y: 0 },
      ctx.io,
      ctx.socket,
      ctx.world,
    );

    assert.equal(ok, false);
    assert.equal(party.depth, 0);
    assert.deepEqual(ctx.notices, [
      { kind: NoticeKind.WARN, warning: Warning.TOO_SHALLOW },
    ]);
  });
});
