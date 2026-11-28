import { Server, Socket } from "socket.io";
import {
  BehaviorName,
  ComponentName,
  EntityConfig,
  EntityName,
  Event,
  Input,
  Item,
  NoticeKind,
  Warning,
  PickableConfig,
  PlayerConfig,
  SlotType,
  Spot,
  TrapConfig,
  LooseKind,
} from "../types";
import { DamageType } from "../types/damage";
import { randomUUID } from "crypto";
import { World } from "../World";
import { handlers } from ".";
import { configs } from "../configs";
import { converter } from "../story/converter.js";
import {
  DURATION_EXTRACTION_BOUNCE,
  EXTRACTION_DAMAGE,
  HIVE_HONEY,
  HIVE_STING,
  HIVE_SWARM_SIZE,
} from "../globals";

export const entity = {
  create: (
    data: Omit<EntityConfig, "id" | "createdAt">,
    _socket: Socket | null,
    io: Server,
    world: World,
    partyId?: string,
  ) => {
    const config: EntityConfig = {
      ...data,
      id: randomUUID(),
      createdAt: converter.clock(world.getTime()),
      isLocked: false,
    };

    world.entities.add(config.id, config);
    if (handlers.item.decays(config)) {
      config.droppedAt = converter.clock(world.getTime());
      world.dropped.add(config.id);
    }
    world.chunks.registerEntity(
      config.id,
      config.map,
      config.x,
      config.y,
      partyId,
    );

    const key = world.chunks.toChunkKey(config.map, config.x, config.y);
    handlers.broadcast.entity(
      io,
      world,
      Event.ENTITY_CREATE,
      config,
      config.map,
      key,
      partyId,
    );

    return config;
  },

  remove: (
    id: string,
    event: Event.ENTITY_DESTROY | Event.ENTITY_DESPAWN,
    socket: Socket | null,
    io: Server,
    world: World,
    includeSender = true,
  ) => {
    const target = world.entities.get(id);
    if (!target) return;

    world.relics.release(target.name);

    const partyId = world.chunks.getPartyByEntity(id);
    const chunk = world.chunks.getChunkByEntity(id);

    world.chunks.removeEntity(id);
    world.entities.remove(id);

    handlers.broadcast.entity(
      io,
      world,
      event,
      id,
      target.map,
      chunk,
      partyId,
      socket,
      includeSender,
    );
  },

  input: (data: Partial<Input>, socket: Socket, world: World) => {
    const entity = world.entities.get(data.id!);
    if (!entity) return;

    entity.x = data.x ?? entity.x;
    entity.y = data.y ?? entity.y;

    world.chunks.moveEntity(data.id!, entity.map, entity.x, entity.y);

    const key = world.chunks.getChunkByEntity(data.id!);
    if (!key || !world.chunks.isChunkActive(key)) return;

    socket.to(`chunk:${key}`).emit(Event.ENTITY_INPUT, data);
  },

  pickup: (data: string, socket: Socket, io: Server, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    const entity = world.entities.get(data);

    if (!player || !entity) return;

    const pickable = configs.entities[entity.name]?.components.find(
      (c) => c.name === ComponentName.PICKABLE,
    ) as { config?: PickableConfig } | undefined;
    const name = pickable?.config?.item ?? entity.name;
    const metadata = configs.entities[name]?.metadata;
    const item: Item = {
      name,
      quantity: entity.quantity ?? pickable?.config?.quantity ?? 1,
      stackable: metadata?.stackable ?? false,
      soul: entity.soul,
      weight: entity.weight ?? metadata?.weight,
    };

    const taken = Math.min(
      item.quantity,
      handlers.storage.room(player.inventory, item),
    );
    const left = item.quantity - taken;

    socket.emit(Event.ENTITY_PICKED, { id: data, taken, left });

    if (taken > 0) {
      player.inventory = handlers.storage.add(player.inventory, {
        ...item,
        quantity: taken,
      });
      socket.emit(Event.INVENTORY_SYNC, player.inventory);
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.ITEM,
        name: item.name,
        quantity: taken,
        soul: item.soul,
      });
    }

    if (left > 0) {
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.WARN,
        warning: Warning.INVENTORY_FULL,
      });
      if (taken > 0) entity.quantity = left;
      return;
    }

    if (world.relics.has(entity.name))
      world.relics.claim(entity.name, player.id);

    const chunk = world.chunks.getChunkByEntity(data);
    const partyId = world.chunks.getPartyByEntity(data);

    world.chunks.removeEntity(data);
    world.entities.remove(data);

    handlers.broadcast.entity(
      io,
      world,
      Event.ENTITY_PICKUP,
      data,
      entity.map,
      chunk,
      partyId,
    );
  },

  calms: (entity: EntityConfig, player: PlayerConfig): boolean => {
    const behaviors = configs.entities[entity.name]?.behaviors ?? [];
    const flees = behaviors.some((b) => b.name === BehaviorName.FLEE);
    const attacks = behaviors.some((b) => b.name === BehaviorName.ATTACK);

    return (
      flees &&
      !attacks &&
      handlers.player
        .carried(player)
        .some((item) => configs.entities[item.name]?.modifier?.calm)
    );
  },

  spot: (data: Spot, socket: Socket, world: World) => {
    const entity = world.entities.get(data.entityId);
    if (!entity) return;

    const key = world.chunks.getChunkByEntity(data.entityId);
    if (!key || !world.chunks.isChunkActive(key)) return;

    const player = world.players.get(data.playerId);
    if (player && handlers.entity.calms(entity, player)) return;

    socket.to(`chunk:${key}`).emit(Event.ENTITY_SPOTTED_PLAYER, data);
    socket.emit(Event.ENTITY_SPOTTED_PLAYER, data);
  },

  toggle: (data: string, socket: Socket, io: Server, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    const trigger = world.entities.get(data);

    if (!player || !trigger?.link) return;

    const isTrigger = configs.entities[trigger.name]?.components.some(
      (c) => c.name === ComponentName.SWITCH && c.config.trigger,
    );
    if (!isTrigger) return;

    const partyId = world.chunks.getPartyByEntity(data);
    const isOpen = !trigger.isOpen;

    for (const entity of world.entities.getByMap(trigger.map)) {
      if (entity.link !== trigger.link) continue;
      if (world.chunks.getPartyByEntity(entity.id) !== partyId) continue;

      world.entities.update(entity.id, { isOpen });

      handlers.broadcast.entity(
        io,
        world,
        Event.ENTITY_TOGGLE,
        { id: entity.id, isOpen },
        entity.map,
        world.chunks.getChunkByEntity(entity.id),
        partyId,
      );
    }
  },

  flee: (data: string, socket: Socket, io: Server, world: World) => {
    entity.remove(data, Event.ENTITY_DESPAWN, socket, io, world);
  },

  sting: (
    hive: EntityConfig,
    partyId: string | undefined,
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const config: TrapConfig = {
      name: hive.name,
      damage: { type: DamageType.PIERCING, amount: HIVE_STING },
      knockback: 0,
      hitbox: { width: HIVE_SWARM_SIZE, height: HIVE_SWARM_SIZE },
      delay: 0,
      duration: 0,
      cooldown: 0,
    };

    for (const target of world.players.getByMap(hive.map)) {
      if (target.isDead) continue;
      if (partyId && world.parties.getByPlayerId(target.id)?.id !== partyId)
        continue;
      if (Math.hypot(target.x - hive.x, target.y - hive.y) > HIVE_SWARM_SIZE)
        continue;

      handlers.combat.hit(
        { config, attackerId: hive.id, targetId: target.id },
        socket,
        io,
        world,
      );
    }
  },

  extract: (data: { id: string }, socket: Socket, io: Server, world: World) => {
    const target = world.entities.get(data.id);
    if (!target) return;

    const definition = configs.entities[target.name];
    const extractable = definition?.components.find(
      (component) =>
        component.name === ComponentName.FELLABLE ||
        component.name === ComponentName.MINEABLE,
    );
    if (!extractable) return;

    const health = target.health - EXTRACTION_DAMAGE;

    if (health > 0) {
      world.entities.update(data.id, { health });

      handlers.broadcast.toChunk(
        socket,
        world,
        Event.EXTRACT_MATERIAL,
        data,
        target.map,
        target.x,
        target.y,
        false,
      );

      return;
    }

    const room = world.chunks.getChunkByEntity(data.id);
    const partyId = world.chunks.getPartyByEntity(data.id);

    const player = world.players.getBySocketId(socket.id);
    const calm =
      !!target.hive &&
      !!player?.hotbar.some(
        (slot) =>
          slot?.type === SlotType.ENTITY && slot.item.name === EntityName.SMOKER,
      );

    if (target.hive && !calm) entity.sting(target, partyId, socket, io, world);

    world.chunks.removeEntity(data.id);
    world.entities.remove(data.id);

    const felled = {
      id: data.id,
      felled: true,
      ...(target.hive && { swarm: !calm }),
    };
    if (room)
      handlers.broadcast.room(
        socket,
        io,
        `chunk:${room}`,
        Event.EXTRACT_MATERIAL,
        felled,
      );
    else socket.emit(Event.EXTRACT_MATERIAL, felled);

    const { drop, bonus } = extractable.config;
    const drops = [drop];
    if (bonus && Math.random() < bonus.chance) drops.push(bonus);
    if (calm)
      drops.push({
        name: EntityName.HONEY,
        quantity: HIVE_HONEY[0] + Math.floor(Math.random() * (HIVE_HONEY[1] - HIVE_HONEY[0] + 1)),
      });

    const count = drops.reduce((sum, d) => sum + d.quantity, 0);
    const jitter = count > 1 ? 10 : 0;

    const spawn = () => {
      for (const d of drops)
        for (let i = 0; i < d.quantity; i++)
          entity.create(
            {
              name: d.name,
              map: target.map,
              x: target.x + (Math.random() * 2 - 1) * jitter,
              y: target.y + (Math.random() * 2 - 1) * jitter,
              health: 1,
              maxHealth: 1,
              isLocked: false,
              loose: LooseKind.LOOT,
            },
            socket,
            io,
            world,
            partyId,
          );
    };

    setTimeout(spawn, DURATION_EXTRACTION_BOUNCE);
  },
};
