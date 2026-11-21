import { Server, Socket } from "socket.io";
import {
  ComponentName,
  CropState,
  EntityConfig,
  EntityName,
  Event,
  Item,
  seeds,
} from "../types";
import { World } from "../World";
import { handlers } from ".";
import { configs } from "../configs";
import { converter } from "../story/converter.js";

export const farming = {
  plant: (
    data: { seed: EntityName; x: number; y: number },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const crop = seeds[data.seed];
    if (!crop) return;

    const seed: Item = { name: data.seed, quantity: 1, stackable: true };
    if (!handlers.storage.has(player.inventory, seed)) return;

    player.inventory = handlers.storage.remove(player.inventory, seed);
    socket.emit(Event.INVENTORY_SYNC, player.inventory);

    const party = world.parties.getByPlayerId(player.id);
    const partyId = configs.maps[player.map].isInstanced ? party?.id : undefined;

    handlers.entity.create(
      {
        name: crop,
        map: player.map,
        x: data.x,
        y: data.y,
        health: 1,
        maxHealth: 1,
        isLocked: false,
        crop: { plantedAt: converter.clock(world.getTime()) },
      },
      socket,
      io,
      world,
      partyId,
    );
  },

  harvest: (
    data: { entityId: string },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    const target = world.entities.get(data.entityId);
    if (!player || !target) return;

    const growable = configs.entities[target.name]?.components.find(
      (c) => c.name === ComponentName.GROWABLE,
    );
    if (!growable || growable.name !== ComponentName.GROWABLE) return;

    handlers.entity.remove(
      data.entityId,
      Event.ENTITY_DESPAWN,
      socket,
      io,
      world,
      false,
    );

    handlers.item.give(player, growable.config.yield, socket, world);
  },

  water: (data: { id: string }, socket: Socket, _io: Server, world: World) => {
    const target = world.entities.get(data.id);
    if (!target) return;

    world.entities.update(data.id, {
      crop: {
        ...target.crop,
        watered: true,
        wateredAt: converter.clock(world.getTime()),
      },
    });

    handlers.broadcast.toChunk(
      socket,
      world,
      Event.ENTITY_WATER,
      data,
      target.map,
      target.x,
      target.y,
    );
  },

  grow: (
    data: { id: string; stage: number },
    _socket: Socket,
    _io: Server,
    world: World,
  ) => {
    const target = world.entities.get(data.id);
    if (!target) return;

    world.entities.update(data.id, {
      crop: {
        ...target.crop,
        growth: data.stage,
        watered: false,
        thirstyAt: converter.clock(world.getTime()),
      },
    });
  },

  rebase: (entity: EntityConfig, now: number): CropState | undefined => {
    const growable = configs.entities[entity.name]?.components.some(
      (c) => c.name === ComponentName.GROWABLE,
    );
    if (!growable) return entity.crop;

    const { wateredAt, plantedAt, thirstyAt, growth, watered } =
      entity.crop ?? {};
    const clamp = (at?: number) => (at !== undefined && at > now ? now : at);

    return {
      ...entity.crop,
      plantedAt: plantedAt ?? now,
      wateredAt: clamp(wateredAt),
      thirstyAt:
        thirstyAt === undefined && (growth ?? 0) > 0 && !watered
          ? now
          : clamp(thirstyAt),
    };
  },

  wither: (data: { id: string }, socket: Socket, io: Server, world: World) => {
    handlers.entity.remove(
      data.id,
      Event.ENTITY_DESPAWN,
      socket,
      io,
      world,
      true,
    );
  },
};
