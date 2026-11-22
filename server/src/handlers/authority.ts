import { Server, Socket } from "socket.io";
import { Event, MapName, PlayerConfig } from "../types";
import { World } from "../World";

export const authority = {
  assign: (
    io: Server,
    world: World,
    map: MapName,
    playerId: string,
    partyId?: string,
  ) => {
    const prevId = world.authority.get(map, partyId);
    if (prevId === playerId) return;

    const room = world.authority.room(map, partyId);

    if (prevId) {
      const prev = world.players.get(prevId);

      if (prev) {
        const socket = io.sockets.sockets.get(prev.socketId);
        socket?.leave(room);
        world.players.update(prevId, { isAuthority: false });
        if (prev.map === map) socket?.emit(Event.PLAYER_AUTHORITY, false);
      }
    }

    world.authority.set(map, playerId, partyId);

    const next = world.players.get(playerId);
    if (!next) return;

    world.players.update(playerId, { isAuthority: true });

    const socket = io.sockets.sockets.get(next.socketId);
    if (!socket) return;

    socket.join(room);
    socket.emit(Event.PLAYER_AUTHORITY, true);

    const entities = world.chunks
      .getActiveEntities(world.authority.key(map, partyId))
      .map((id) => world.entities.get(id))
      .filter(Boolean);

    if (entities.length) socket.emit(Event.ENTITY_CREATE_ALL, entities);
  },

  transfer: (
    io: Server,
    world: World,
    map: MapName,
    fromId: string,
    candidates: PlayerConfig[],
    partyId?: string,
  ): string | undefined => {
    if (world.authority.get(map, partyId) !== fromId) return undefined;

    const next = (
      candidates.find((p) => p.id !== fromId && !p.isHidden) ??
      candidates.find((p) => p.id !== fromId)
    )?.id;

    if (next) {
      authority.assign(io, world, map, next, partyId);
      return next;
    }

    authority.release(io, world, map, partyId);
    return undefined;
  },

  instance: (world: World, map: MapName, partyId?: string): PlayerConfig[] =>
    partyId
      ? (
          world.parties.get(partyId)?.members ??
          world.sublevels.occupants(partyId)
        )
          .map((id) => world.players.get(id))
          .filter((p): p is PlayerConfig => !!p && p.map === map)
      : world.players.getByMap(map),

  vacant: (world: World, map: MapName, partyId?: string): boolean => {
    const holderId = world.authority.get(map, partyId);
    return !holderId || !!world.players.get(holderId)?.isHidden;
  },

  visibility: (io: Server, socket: Socket, world: World, hidden: boolean) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const playerId = player.id;

    world.players.update(playerId, { isHidden: hidden });

    for (const hold of world.authority.all()) {
      if (hold.map !== player.map) continue;

      if (hidden && hold.playerId === playerId) {
        const next = authority
          .instance(world, hold.map, hold.partyId)
          .find((p) => p.id !== playerId && !p.isHidden);

        if (next) authority.assign(io, world, hold.map, next.id, hold.partyId);
        continue;
      }

      if (
        !hidden &&
        hold.playerId !== playerId &&
        world.players.get(hold.playerId)?.isHidden &&
        authority
          .instance(world, hold.map, hold.partyId)
          .some((p) => p.id === playerId)
      )
        authority.assign(io, world, hold.map, playerId, hold.partyId);
    }
  },

  release: (io: Server, world: World, map: MapName, partyId?: string) => {
    const holderId = world.authority.get(map, partyId);

    if (holderId) {
      const holder = world.players.get(holderId);

      if (holder)
        io.sockets.sockets
          .get(holder.socketId)
          ?.leave(world.authority.room(map, partyId));
    }

    world.authority.clear(map, partyId);
  },
};
