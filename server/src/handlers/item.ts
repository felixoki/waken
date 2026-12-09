import { Server, Socket } from "socket.io";
import {
  ComponentName,
  ConsumableConfig,
  EntityName,
  Event,
  FactName,
  ImprovementName,
  Item,
  NoticeKind,
  Warning,
  PartyStatus,
  PlayerConfig,
  LooseKind,
  EntityConfig,
  SlotType,
  SlotZone,
} from "../types";
import { DROP_LIFETIME, INVENTORY_MAX_SIZE } from "../globals.js";
import { World } from "../World";
import { handlers } from ".";
import { configs } from "../configs/index.js";
import { wasted } from "../utils/consumable.js";

export const item = {
  ledgered: (slot: Item): { name: EntityName; per: number } => {
    const name = slot.soul ?? slot.name;
    const species = handlers.fishing.toFishName(name);
    const meat = species ? configs.fish[species].meat : undefined;

    return meat ? { name: EntityName.FISH_MEAT, per: meat } : { name, per: 1 };
  },

  collectable: (slot: Item | null): slot is Item =>
    !!slot &&
    slot.quantity > 0 &&
    configs.collectables.has(item.ledgered(slot).name),

  deposit: (
    player: PlayerConfig,
    indices: number[],
    socket: Socket,
    io: Server,
    world: World,
    cap = Infinity,
  ): number => {
    const inventory = handlers.storage.clone(player.inventory);
    let total = 0;

    for (const index of indices) {
      const slot = inventory[index];
      if (!item.collectable(slot)) continue;

      const { name, per } = item.ledgered(slot);
      const moved = Math.min(
        slot.quantity,
        cap,
        Math.floor(world.economy.room(name) / per),
      );
      if (moved <= 0) continue;

      world.items.add(name, moved * per);
      inventory[index] =
        moved < slot.quantity
          ? { ...slot, quantity: slot.quantity - moved }
          : null;
      total += moved * per;
    }

    if (!total) return 0;

    player.inventory = inventory;
    socket.emit(Event.INVENTORY_SYNC, player.inventory);
    handlers.broadcast.notice(socket, { kind: NoticeKind.LEDGER, total });
    handlers.broadcast.economy(io, world);
    handlers.broadcast.store(io, world);

    return total;
  },

  amount: (slot: Item, quantity?: number): number =>
    quantity !== undefined && Number.isInteger(quantity) && quantity > 0
      ? Math.min(quantity, slot.quantity)
      : slot.quantity,

  courier: (
    data: { index: number; quantity?: number },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player || !world.economy.has(ImprovementName.COURIER)) return;

    const slot = player.inventory[data.index];
    if (!slot || slot.quantity <= 0) return;

    if (!item.collectable(slot)) {
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.WARN,
        warning: Warning.NOT_NEEDED,
      });
      return;
    }

    if (
      item.deposit(
        player,
        [data.index],
        socket,
        io,
        world,
        item.amount(slot, data.quantity),
      )
    ) {
      socket.emit(Event.ITEM_COURIER);
      return;
    }

    handlers.broadcast.notice(socket, {
      kind: NoticeKind.WARN,
      warning: Warning.STORE_FULL,
    });
  },

  handOver: (
    data: { entityId: string },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player || player.locked !== data.entityId) return;

    const indices = player.inventory.flatMap((slot, index) =>
      item.collectable(slot) ? [index] : [],
    );

    if (!indices.length) {
      handlers.dialogue.respond(
        socket,
        data.entityId,
        "You carry nothing the village has use for.",
      );
      return;
    }

    const total = item.deposit(player, indices, socket, io, world);

    if (!total) {
      handlers.dialogue.respond(
        socket,
        data.entityId,
        "The store is full. There is no room for any of it.",
      );
      return;
    }

    player.story.facts[FactName.LAST_HAND_IN] = total;

    handlers.dialogue.respond(
      socket,
      data.entityId,
      `${total} ${total === 1 ? "item" : "items"} entered in the ledger. The village thanks you.`,
    );
  },

  decays: (entity: Pick<EntityConfig, "name" | "loose">): boolean =>
    !!entity.loose && !configs.relics.has(entity.name),

  droppable: (name: EntityName): boolean => {
    const pickable = configs.entities[name]?.components.find(
      (c) => c.name === ComponentName.PICKABLE,
    );
    if (!pickable || pickable.name !== ComponentName.PICKABLE) return false;

    return !pickable.config || pickable.config.item === name;
  },

  spill: (
    player: PlayerConfig,
    entry: Item,
    socket: Socket,
    world: World,
    jitter = 0,
  ) => {
    if (!item.droppable(entry.name)) return;

    const isInstanced = configs.maps[player.map].isInstanced;
    const party = world.parties.getByPlayerId(player.id);
    handlers.entity.create(
      {
        name: entry.name,
        map: player.map,
        x: player.x + (Math.random() * 2 - 1) * jitter,
        y: player.y + (Math.random() * 2 - 1) * jitter,
        health: 1,
        maxHealth: 1,
        isLocked: false,
        quantity: entry.quantity,
        soul: entry.soul,
        weight: entry.weight,
        loose: LooseKind.DROP,
      },
      socket,
      world.server,
      world,
      isInstanced ? party?.id : undefined,
    );
  },

  give: (
    player: PlayerConfig,
    entries: Item[],
    socket: Socket,
    world: World,
    from?: EntityName,
  ) => {
    let spilled = false;

    for (const entry of entries) {
      const fit = Math.min(
        entry.quantity,
        handlers.storage.room(player.inventory, entry),
      );

      if (fit > 0) {
        player.inventory = handlers.storage.add(player.inventory, {
          ...entry,
          quantity: fit,
        });
        handlers.broadcast.notice(socket, {
          kind: NoticeKind.ITEM,
          name: entry.name,
          quantity: fit,
          soul: entry.soul,
          from,
        });
      }

      if (entry.quantity > fit) {
        spilled = true;
        item.spill(
          player,
          { ...entry, quantity: entry.quantity - fit },
          socket,
          world,
          6,
        );
      }
    }

    if (spilled)
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.WARN,
        warning: Warning.INVENTORY_FULL,
      });

    socket.emit(Event.INVENTORY_SYNC, player.inventory);
  },

  decay: (world: World, now: number) => {
    for (const id of world.dropped) {
      const entity = world.entities.get(id);

      if (!entity) {
        world.dropped.delete(id);
        continue;
      }

      if (now - (entity.droppedAt ?? now) < DROP_LIFETIME) continue;

      world.dropped.delete(id);
      handlers.entity.remove(id, Event.ENTITY_DESPAWN, null, world.server, world);
    }
  },

  sort: (socket: Socket, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    player.inventory = handlers.storage.sort(player.inventory);
    socket.emit(Event.INVENTORY_SYNC, player.inventory);
  },

  drop: (
    data: { index: number; quantity?: number; zone?: SlotZone },
    socket: Socket,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const hotbar = data.zone === SlotZone.HOTBAR;
    const entry = hotbar ? player.hotbar[data.index] : null;
    const slot = hotbar
      ? entry?.type === SlotType.ENTITY
        ? entry.item
        : null
      : player.inventory[data.index];
    if (!slot || slot.quantity <= 0 || !item.droppable(slot.name)) return;

    if (configs.maps[player.map].isInstanced && configs.relics.has(slot.name))
      return;

    const quantity = item.amount(slot, data.quantity);
    item.spill(player, { ...slot, quantity }, socket, world);
    socket.emit(Event.ITEM_DROP);

    const rest =
      quantity < slot.quantity
        ? { ...slot, quantity: slot.quantity - quantity }
        : null;

    if (hotbar) {
      const slots = [...player.hotbar];
      slots[data.index] = rest && { type: SlotType.ENTITY, item: rest };
      player.hotbar = slots;
      socket.emit(Event.HOTBAR_SYNC, player.hotbar);
      return;
    }

    const inventory = handlers.storage.clone(player.inventory);
    inventory[data.index] = rest;
    player.inventory = inventory;

    socket.emit(Event.INVENTORY_SYNC, player.inventory);
  },

  consume: (
    data: { name: string },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const def = configs.entities[data.name as keyof typeof configs.entities];
    if (!def) return;

    const consumable = def.components.find(
      (c) => c.name === ComponentName.CONSUMABLE,
    );
    if (!consumable || consumable.name !== ComponentName.CONSUMABLE) return;

    const slot = player.inventory.find(
      (s) => s?.name === data.name && s.quantity > 0,
    );
    if (!slot) return;

    const config = consumable.config as ConsumableConfig;
    if (wasted(config, player)) return;

    if (config.unlock !== undefined || config.opens) {
      if (configs.maps[player.map].isInstanced) return;

      const party = world.parties.getByPlayerId(player.id);
      if (!party || party.status !== PartyStatus.LOBBY) return;

      party.unlocked = Math.max(party.unlocked, config.unlock ?? 0);
      if (config.opens && !party.opened.includes(config.opens))
        party.opened.push(config.opens);
      io.to(`party:${party.id}`).emit(Event.PARTY_UPDATE, party);
    }

    if (config.wake) {
      const party = world.parties.getByPlayerId(player.id);
      if (!configs.maps[player.map].isInstanced) return;
      if (!party || party.status !== PartyStatus.IN_GAME) return;
    }

    const room = INVENTORY_MAX_SIZE - player.inventory.length;
    if (config.slots && room <= 0) return;

    player.inventory = handlers.storage.remove(player.inventory, {
      name: data.name as EntityName,
      quantity: 1,
      stackable: true,
    });

    if (config.slots)
      player.inventory = [
        ...player.inventory,
        ...new Array(Math.min(config.slots, room)).fill(null),
      ];

    socket.emit(Event.INVENTORY_SYNC, player.inventory);
    socket.emit(Event.ITEM_CONSUME, { name: data.name });

    if (config.wake) handlers.party.leave(socket, io, world, true);

    const { restore } = config;

    if (restore?.health) {
      const health = Math.min(player.health + restore.health, player.maxHealth);
      world.players.update(player.id, { health });
      socket.emit(Event.PLAYER_HEALTH, health);
      socket
        .to(`map:${player.map}`)
        .emit(Event.PLAYER_HEALTH_SYNC, { id: player.id, health });
    }

    if (restore?.mana) {
      const mana = Math.min(player.mana + restore.mana, player.maxMana);
      world.players.update(player.id, { mana });
      socket.emit(Event.PLAYER_MANA, mana);
    }

    if (config.effect && config.duration) {
      const effect = {
        name: config.effect,
        expiresAt: Date.now() + config.duration,
        lastTickAt: Date.now(),
        ownerId: player.id,
      };

      const existing = player.effects ?? [];
      existing.push(effect);
      world.players.update(player.id, { effects: existing });
      world.affected.add(player.id);

      handlers.combat.effects.notify(world, io, player.id, Event.EFFECT_APPLY, {
        id: player.id,
        effect,
      });
    }
  },
};
