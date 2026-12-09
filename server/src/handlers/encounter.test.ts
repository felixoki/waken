import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { handlers } from "./index";
import { World } from "../World";
import {
  Encounter,
  EncounterPhase,
  EntityConfig,
  EntityName,
  Event,
  MapName,
  Mood,
  NodeId,
  PlayerConfig,
  StoryFlag,
} from "../types";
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
    x: 740,
    y: 640,
    inventory: [],
    hotbar: [],
    robe: [],
    story: { flags: [], days: {}, facts: {}, bond: {} },
  } as unknown as PlayerConfig;
  const villain = {
    id: "villain",
    name: EntityName.VILLAIN,
    map: MapName.NETHER,
    x: 740,
    y: 470,
    isLocked: false,
  } as EntityConfig;

  const emitted: Event[] = [];
  const said: string[] = [];
  const socket = {
    id: player.socketId,
    emit: (event: Event, data?: { text?: string }) => {
      emitted.push(event);
      if (event === Event.ENTITY_DIALOGUE_RESPONSE && data?.text)
        said.push(data.text);
    },
  } as unknown as Socket;
  const entities = new Map([[villain.id, villain]]);

  const world = {
    spots: new Map(),
    encounters: new Map<string, Encounter>(),
    entities: { get: (id: string) => entities.get(id) },
    economy: {
      getTier: () => 1,
      getMood: () => Mood.HAPPY,
      craves: () => false,
    },
    story: {
      village: 0,
      meatless: 0,
      rested: 0,
      leanOf: () => 0,
      has: () => false,
    },
    items: { get: () => 0 },
    getTime: () => ({ days: 1 }),
    isRaining: () => false,
    parties: { get: () => undefined, getByPlayerId: () => undefined },
    players: {
      get: (id: string) => (id === player.id ? player : undefined),
      getBySocketId: (id: string) =>
        id === player.socketId ? player : undefined,
    },
  } as unknown as World;

  const io = {
    sockets: { sockets: new Map([[player.socketId, socket]]) },
  } as unknown as Server;

  return { world, io, socket, player, villain, emitted, said };
};

describe("encounter.start", () => {
  test("a player outside a party still meets the villain", () => {
    const { world, io, socket, villain, emitted } = setupFn();

    handlers.encounter.start(villain.id, socket, io, world);

    assert.equal(world.encounters.get("a")?.entityId, villain.id);
    assert.equal(villain.isLocked, true);
    assert.ok(emitted.includes(Event.CUTSCENE_START));

    handlers.encounter.clear("a", world);
  });

  test("an encounter whose villain is gone does not block the next one", () => {
    const { world, io, socket, villain, emitted } = setupFn();
    world.encounters.set("a", {
      entityId: "dead",
      partyId: "a",
      phase: EncounterPhase.FIGHT,
      nodeId: NodeId.GREETING,
    } as Encounter);

    handlers.encounter.start(villain.id, socket, io, world);

    assert.equal(world.encounters.get("a")?.entityId, villain.id);
    assert.ok(!emitted.includes(Event.CUTSCENE_END));
    assert.ok(emitted.includes(Event.CUTSCENE_START));

    handlers.encounter.clear("a", world);
  });
});

describe("encounter.say", () => {
  const meet = (setup: ReturnType<typeof setupFn>) => {
    const { world, io, socket, villain } = setup;
    handlers.encounter.start(villain.id, socket, io, world);
    const data = world.encounters.get("a")!;
    data.phase = EncounterPhase.DIALOGUE;
    return data;
  };

  test("the first meeting opens the first conversation and ends with the flag set", () => {
    const setup = setupFn();
    const data = meet(setup);

    handlers.encounter.say(data, NodeId.GREETING, setup.io, setup.world);
    assert.equal(setup.said[0], "I'm glad you came.");
    assert.ok(!setup.player.story.flags.includes(StoryFlag.VILLAIN_MET));

    handlers.encounter.say(data, "threshold", setup.io, setup.world);
    assert.ok(setup.player.story.flags.includes(StoryFlag.VILLAIN_MET));

    handlers.encounter.clear("a", setup.world);
  });

  test("a player who has met the villain hears the second conversation", () => {
    const setup = setupFn();
    setup.player.story.flags.push(StoryFlag.VILLAIN_MET);
    const data = meet(setup);

    handlers.encounter.say(data, NodeId.GREETING, setup.io, setup.world);
    assert.equal(setup.said[0], "You again.");

    handlers.encounter.clear("a", setup.world);
  });
});
