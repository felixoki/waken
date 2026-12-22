import { Server, Socket } from "socket.io";
import {
  Transition,
  Event,
  EntityConfig,
  EntityName,
  NoticeKind,
  PlayerConfig,
  TiledMap,
  Warning,
} from "../types";
import { Landmark } from "../types/generation.js";
import { World } from "../World";
import { configs } from "../configs";
import { handlers } from ".";
import { MAX_HEALTH } from "../globals";
import { randomUUID } from "crypto";
import { tryCatch } from "../utils/tryCatch.js";
import { converter } from "../story/converter.js";

export const sublevel = {
  enter: async (
    transition: Transition,
    io: Server,
    socket: Socket,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const entranceId = transition.from;
    if (!entranceId) return;

    const map = transition.to;
    const config = configs.maps[map];

    if (!config.biome) return;

    socket.emit(Event.SUBLEVEL_START_LOADING, map);

    let pending = world.sublevels.getInstance(entranceId);
    const isNew = !pending;

    if (!pending) {
      const entrance = world.entities.get(entranceId);
      const seed = world.seed && entrance ? `${world.seed}-${Math.round(entrance.x)}-${Math.round(entrance.y)}` : entranceId;
      pending = handlers.generation.start(
        [
          {
            biome: config.biome,
            spawn: true,
            origin: entrance?.origin,
          },
        ],
        seed,
      );
      world.sublevels.setInstance(entranceId, pending, map);
    }

    const { data: biome, error } = await tryCatch(pending);

    if (error || !biome) {
      console.error("Sublevel generation failed:", error);

      if (world.sublevels.getInstance(entranceId) === pending)
        world.sublevels.removeInstance(entranceId);

      socket.emit(Event.PLAYER_TRANSITION_DENIED);
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.WARN,
        warning: Warning.ENTER_FAILED,
      });
      return;
    }

    if (isNew) world.surfaces.register(map, biome.tilemap as TiledMap, entranceId);

    const landmarks: Landmark[] = biome.entities
      .filter((e) => configs.landmarks.has(e.name))
      .map(({ name, x, y }) => ({ name, x, y }));

    if (isNew) {
      biome.entities.forEach((e) => {
        if (e.name === EntityName.BELLAN) {
          if (world.relics.has(e.name)) return;
          world.relics.reserve(e.name);
        }

        const id = randomUUID();
        const health = configs.entities[e.name]?.maxHealth ?? MAX_HEALTH;

        const entity: EntityConfig = {
          id,
          map,
          name: e.name,
          x: e.x,
          y: e.y,
          health,
          maxHealth: health,
          createdAt: converter.clock(world.getTime()),
          isLocked: false,
          loot: e.loot,
          zone: e.zone,
          textureSpawner: e.textureSpawner,
          link: e.link,
        };

        world.entities.add(id, entity);
        world.chunks.registerEntity(id, map, entity.x, entity.y, entranceId);
      });
    }

    const prev = {
      map: player.map,
      party: world.parties.getByPlayerId(player.id)?.id,
    };

    handlers.chunks.clear(socket, world, player.id);

    const candidates = world.players
      .getByMap(prev.map)
      .filter((p) => p.id !== player.id);

    handlers.authority.transfer(
      io,
      world,
      prev.map,
      player.id,
      candidates,
      prev.party,
    );

    world.sublevels.setReturn(player.id, {
      entranceId,
      map: prev.map,
      x: player.x,
      y: player.y,
    });

    world.players.update(player.id, {
      map,
      x: biome.spawn.x,
      y: biome.spawn.y,
      isAuthority: false,
    });

    socket.leave(`map:${prev.map}`);
    socket.join(`map:${map}`);
    socket.to(`map:${prev.map}`).emit(Event.PLAYER_LEAVE, player.id);

    handlers.chunks.sync.player(
      socket,
      world,
      player.id,
      map,
      biome.spawn.x,
      biome.spawn.y,
      io,
      entranceId,
    );

    const size = world.sublevels.join(entranceId, player.id);

    if (size === 1)
      handlers.authority.assign(io, world, map, player.id, entranceId);

    const updated = world.players.get(player.id);
    const remote = updated && handlers.player.remote(updated);
    const occupants = world.sublevels.occupants(entranceId);

    for (const id of occupants) {
      if (id === player.id) continue;

      const other = world.players.get(id);
      const otherSocket = other && io.sockets.sockets.get(other.socketId);

      otherSocket?.emit(Event.PLAYER_CREATE, remote);
    }

    const players = occupants
      .map((id) => world.players.get(id))
      .filter((occupant) => occupant !== undefined)
      .map((occupant) =>
        occupant.id === player.id ? occupant : handlers.player.remote(occupant),
      );

    socket.emit(Event.SUBLEVEL_START, {
      map,
      tilemap: biome.tilemap,
      spawn: biome.spawn,
      players,
      landmarks,
    });
  },

  exit: (_transition: Transition, io: Server, socket: Socket, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const session = handlers.sublevel.leave(io, socket, world, player);
    if (!session) return;

    handlers.player.transfer(
      socket,
      io,
      world,
      player.id,
      session.map,
      session.x,
      session.y,
      undefined,
      undefined,
      session.entranceId,
    );
  },

  leave: (io: Server, socket: Socket, world: World, player: PlayerConfig) => {
    const session = world.sublevels.takeReturn(player.id);
    if (!session) return undefined;

    const from = player.map;
    const { entranceId } = session;

    const remaining = world.sublevels.leave(entranceId, player.id);

    const candidates = world.sublevels
      .occupants(entranceId)
      .map((id) => world.players.get(id))
      .filter((p): p is PlayerConfig => !!p);

    handlers.authority.transfer(
      io,
      world,
      from,
      player.id,
      candidates,
      entranceId,
    );

    const isPersistent = configs.maps[from]?.isPersistent ?? false;

    if (remaining === 0 && !isPersistent) {
      const ids = world.chunks.getEntitiesByPrefix(`${from}:${entranceId}`);

      for (const id of ids)
        handlers.entity.remove(id, Event.ENTITY_DESTROY, socket, io, world);

      world.sublevels.removeInstance(entranceId);
      world.surfaces.release(entranceId);
    }

    return session;
  },

  teardown: (
    entityIds: string[],
    socket: Socket | null,
    io: Server,
    world: World,
  ) => {
    for (const entityId of entityIds) {
      const subMap = world.sublevels.getInstanceMap(entityId);
      if (!subMap) continue;

      const subIds = world.chunks.getEntitiesByPrefix(`${subMap}:${entityId}`);

      for (const subId of subIds)
        handlers.entity.remove(subId, Event.ENTITY_DESTROY, socket, io, world);

      world.sublevels.removeInstance(entityId);
      world.surfaces.release(entityId);
    }
  },
};
