import { Server, Socket } from "socket.io";
import { MAX_STACK } from "../globals";
import {
  ComponentName,
  ConverterConfig,
  NoticeKind,
  Warning,
  EntityConfig,
  EntityName,
  Item,
  Event,
  Slot,
  SlotType,
  SlotZone,
  SlotReference,
  SpellName,
  ZoneHandler,
  PlayerConfig,
} from "../types";
import { configs } from "../configs/index.js";
import { World } from "../World";
import { handlers } from "./index.js";
import { converter } from "../story/converter.js";

const DRIVERS = new Map<EntityName, ConverterConfig>();

const ORDER = new Map(
  Object.keys(configs.entities).map((name, i) => [name as EntityName, i]),
);

for (const [name, definition] of Object.entries(configs.entities)) {
  const component = definition?.components.find(
    (c) => c.name === ComponentName.CONVERTER,
  );

  if (component?.name === ComponentName.CONVERTER && component.config.drives)
    DRIVERS.set(name as EntityName, component.config);
}

export const storage = {
  stacks: (a: Item, b: Item): boolean =>
    a.name === b.name && a.stackable && b.stackable && a.soul === b.soul,

  add(slots: (Item | null)[], item: Item): (Item | null)[] {
    const result = storage.clone(slots);
    let remaining = item.quantity;

    if (item.stackable)
      for (const s of result) {
        if (!s || !storage.stacks(s, item) || s.quantity >= MAX_STACK) continue;
        const add = Math.min(MAX_STACK - s.quantity, remaining);

        s.quantity += add;
        remaining -= add;
        if (remaining === 0) return result;
      }

    const empty = result.findIndex((s) => s === null);

    if (remaining > 0 && empty !== -1)
      result[empty] = { ...item, quantity: remaining };

    return result;
  },

  sort(slots: (Item | null)[]): (Item | null)[] {
    const items = slots
      .filter((s): s is Item => !!s)
      .sort(
        (a, b) =>
          (ORDER.get(a.name) ?? Infinity) - (ORDER.get(b.name) ?? Infinity) ||
          a.name.localeCompare(b.name) ||
          (a.soul ?? "").localeCompare(b.soul ?? "") ||
          b.quantity - a.quantity,
      );

    return items.reduce<(Item | null)[]>(
      (result, item) => storage.add(result, item),
      slots.map(() => null),
    );
  },

  remove(slots: (Item | null)[], item: Item): (Item | null)[] {
    const result = storage.clone(slots);
    let remaining = item.quantity;

    for (let i = 0; i < result.length && remaining > 0; i++) {
      if (result[i]?.name !== item.name || result[i]!.soul !== item.soul)
        continue;
      const remove = Math.min(result[i]!.quantity, remaining);

      result[i]!.quantity -= remove;
      remaining -= remove;
      if (result[i]!.quantity === 0) result[i] = null;
    }

    return result;
  },

  fits(slots: (Item | null)[], item: Item): boolean {
    if (
      item.stackable &&
      slots.some((s) => !!s && storage.stacks(s, item) && s.quantity < MAX_STACK)
    )
      return true;

    return slots.some((s) => s === null);
  },

  room(slots: (Item | null)[], item: Item): number {
    let room = 0;

    for (const s of slots) {
      if (!s) room += item.stackable ? MAX_STACK : 1;
      else if (storage.stacks(s, item)) room += MAX_STACK - s.quantity;
    }

    return room;
  },

  stash(player: PlayerConfig, item: Item): { taken: number; hotbar: boolean } {
    let remaining = item.quantity;
    let hotbar = false;

    if (item.stackable)
      player.hotbar = player.hotbar.map((slot) => {
        if (
          remaining === 0 ||
          slot?.type !== SlotType.ENTITY ||
          !storage.stacks(slot.item, item) ||
          slot.item.quantity >= MAX_STACK
        )
          return slot;

        const add = Math.min(MAX_STACK - slot.item.quantity, remaining);
        remaining -= add;
        hotbar = true;
        return {
          ...slot,
          item: { ...slot.item, quantity: slot.item.quantity + add },
        };
      });

    const fit = Math.min(remaining, storage.room(player.inventory, item));
    if (fit > 0)
      player.inventory = storage.add(player.inventory, {
        ...item,
        quantity: fit,
      });

    return { taken: item.quantity - remaining + fit, hotbar };
  },

  has(slots: (Item | null)[], item: Item): boolean {
    const total = slots
      .filter((s): s is Item => s?.name === item.name && s.soul === item.soul)
      .reduce((sum, s) => sum + s.quantity, 0);

    return total >= item.quantity;
  },

  clone(slots: (Item | null)[]) {
    return slots.map((s) => (s ? { ...s } : null));
  },

  pick<T extends { chance: number }>(entries: T[]): T {
    let total = 0;
    for (const e of entries) total += e.chance;

    let r = Math.random() * total;
    for (const e of entries) {
      r -= e.chance;
      if (r <= 0) return e;
    }

    return entries[entries.length - 1];
  },

  open: (data: { entityId: string }, socket: Socket, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    const entity = world.entities.get(data.entityId);

    if (!entity || !player) return;

    if (entity.isLocked) {
      if (entity.lockedBy && entity.lockedBy !== player.id)
        handlers.broadcast.notice(socket, {
          kind: NoticeKind.WARN,
          warning: Warning.IN_USE,
          entity: entity.name,
        });
      return;
    }

    const recipe = storage.converter(entity.name);
    if (recipe?.requires && !world.story.has(recipe.requires)) {
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.WARN,
        warning: Warning.CANNOT_USE,
        entity: entity.name,
      });
      return;
    }

    if (!entity.storing) {
      const def = configs.entities[entity.name];
      const comp = def?.components.find(
        (c) => c.name === ComponentName.STORAGE,
      );
      const slots =
        comp && comp.name === ComponentName.STORAGE ? comp.config.slots : 16;

      let storing: (Item | null)[] = new Array(slots).fill(null);

      const loot =
        entity.loot ??
        (comp && comp.name === ComponentName.STORAGE
          ? comp.config.loot
          : undefined);

      if (loot?.length) {
        let rolled = false;

        for (const entry of loot) {
          if (Math.random() > entry.chance) continue;
          const { chance, ...item } = entry;
          storing = storage.add(storing, item);
          rolled = true;
        }

        if (!rolled) {
          const { chance, ...item } = storage.pick(loot);
          storing = storage.add(storing, item);
        }
      }

      entity.storing = storing;
    }

    if (
      recipe &&
      entity.converting &&
      converter.ready(
        entity.converting.at,
        converter.clock(world.getTime()),
        recipe,
      )
    ) {
      entity.storing = converter.convert(entity.storing, recipe);
      entity.converting = undefined;
    }

    entity.isLocked = true;
    entity.lockedBy = player.id;

    socket.emit(Event.STORAGE_SYNC, {
      entityId: data.entityId,
      slots: entity.storing,
    });
  },

  close: (
    data: { entityId: string },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const entity = world.entities.get(data.entityId);
    const player = world.players.getBySocketId(socket.id);

    if (!entity || !player || entity.lockedBy !== player.id) return;

    entity.isLocked = false;
    entity.lockedBy = undefined;

    const recipe = storage.converter(entity.name);
    if (!recipe || !entity.storing) return;

    const amount = converter.amount(entity.storing, recipe);

    if (!amount) entity.converting = undefined;
    else if (!entity.converting || amount > entity.converting.amount)
      entity.converting = { at: converter.clock(world.getTime()), amount };
    else entity.converting.amount = amount;

    storage.drive(world, io);
  },

  drive: (world: World, io: Server) => {
    const now = converter.clock(world.getTime());

    for (const entity of world.entities.all) {
      const recipe = DRIVERS.get(entity.name);
      if (!recipe) continue;

      const running =
        !!entity.converting &&
        !converter.ready(entity.converting.at, now, recipe);

      if (!!entity.running !== running) {
        entity.running = running;
        handlers.broadcast.entity(
          io,
          world,
          Event.ENTITY_RUN,
          { id: entity.id, running },
          entity.map,
          world.chunks.getChunkByEntity(entity.id),
        );
      }

      for (const target of world.entities.all) {
        if (target.name !== recipe.drives || !!target.playing === running)
          continue;

        target.playing = running;
        handlers.broadcast.entity(
          io,
          world,
          Event.ENTITY_ANIMATE,
          { id: target.id, playing: running },
          target.map,
          world.chunks.getChunkByEntity(target.id),
        );
      }
    }
  },

  converter: (name: EntityName): ConverterConfig | undefined => {
    const component = configs.entities[name]?.components.find(
      (c) => c.name === ComponentName.CONVERTER,
    );

    return component?.name === ComponentName.CONVERTER
      ? component.config
      : undefined;
  },

  zone: {
    [SlotZone.INVENTORY]: {
      accepts: SlotType.ENTITY,
      readonly: false,

      resolve(player: PlayerConfig, ref: SlotReference) {
        if (ref.index < 0 || ref.index >= player.inventory.length) return null;
        return { slots: player.inventory, index: ref.index };
      },

      sync(socket: Socket, player: PlayerConfig) {
        socket.emit(Event.INVENTORY_SYNC, player.inventory);
      },
    },

    [SlotZone.HOTBAR]: {
      accepts: null,
      readonly: false,

      resolve(player: PlayerConfig, ref: SlotReference) {
        if (ref.index < 0 || ref.index >= player.hotbar.length) return null;
        return { slots: player.hotbar, index: ref.index };
      },

      sync(socket: Socket, player: PlayerConfig) {
        socket.emit(Event.HOTBAR_SYNC, player.hotbar);
      },
    },

    [SlotZone.ROBE]: {
      accepts: SlotType.ENTITY,
      readonly: false,

      allows: (item: Item) => handlers.player.robe.is(item.name),

      resolve(player: PlayerConfig, ref: SlotReference) {
        if (ref.index !== 0) return null;
        return { slots: player.robe, index: 0 };
      },

      sync(socket: Socket, player: PlayerConfig) {
        const robe = player.robe[0] ?? null;

        socket.emit(Event.ROBE_SYNC, robe);
        socket
          .to(`map:${player.map}`)
          .emit(Event.PLAYER_ROBE, { id: player.id, robe });
      },
    },

    [SlotZone.STORAGE]: {
      accepts: SlotType.ENTITY,
      readonly: false,

      resolve(player: PlayerConfig, ref: SlotReference, world: World) {
        const entity = ref.entityId ? world.entities.get(ref.entityId) : null;
        if (!entity || entity.lockedBy !== player.id || !entity.storing)
          return null;

        const slots = entity.storing;
        const index =
          ref.index === -1 ? slots.findIndex((s) => s === null) : ref.index;
        if (index < 0 || index >= slots.length) return null;

        return { slots, index };
      },

      sync(
        socket: Socket,
        _player: PlayerConfig,
        ref: SlotReference,
        world: World,
      ) {
        const entity = world.entities.get(ref.entityId!);

        if (entity)
          socket.emit(Event.STORAGE_SYNC, {
            entityId: ref.entityId,
            slots: entity.storing,
          });
      },
    },

    [SlotZone.SPELLBOOK]: {
      accepts: SlotType.SPELL,
      readonly: true,

      resolve(player: PlayerConfig, ref: SlotReference) {
        const index = ref.index === -1 ? 0 : ref.index;

        if (index < 0 || index >= player.spells.length) return null;
        return { slots: player.spells, index };
      },

      sync(socket: Socket, player: PlayerConfig) {
        socket.emit(Event.SPELLS_SYNC, player.spells);
      },
    },
  } as Record<SlotZone, ZoneHandler>,

  takeAll: (data: { entityId: string }, socket: Socket, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    const entity = world.entities.get(data.entityId);

    if (!player || !entity?.storing || entity.lockedBy !== player.id) return;

    let inventory = player.inventory;
    const storing = storage.clone(entity.storing);
    let moved = false;

    for (let i = 0; i < storing.length; i++) {
      const item = storing[i];
      if (!item) continue;

      const fit = Math.min(item.quantity, storage.room(inventory, item));
      if (fit <= 0) continue;

      inventory = storage.add(inventory, { ...item, quantity: fit });
      storing[i] =
        fit < item.quantity ? { ...item, quantity: item.quantity - fit } : null;
      moved = true;
    }

    if (!moved) return;

    player.inventory = inventory;
    entity.storing = storing;

    socket.emit(Event.INVENTORY_SYNC, player.inventory);
    socket.emit(Event.STORAGE_SYNC, {
      entityId: data.entityId,
      slots: entity.storing,
    });
  },

  deposit: (
    player: PlayerConfig,
    entity: EntityConfig,
    index: number,
  ): boolean => {
    const item = player.inventory[index];
    if (!item || !entity.storing) return false;

    const fit = Math.min(item.quantity, storage.room(entity.storing, item));
    if (fit <= 0) return false;

    const inventory = storage.clone(player.inventory);
    inventory[index] =
      fit < item.quantity ? { ...item, quantity: item.quantity - fit } : null;

    entity.storing = storage.add(entity.storing, { ...item, quantity: fit });
    player.inventory = inventory;

    return true;
  },

  withdraw: (
    player: PlayerConfig,
    entity: EntityConfig,
    index: number,
  ): boolean => {
    const item = entity.storing?.[index];
    if (!item || !entity.storing) return false;

    const fit = Math.min(item.quantity, storage.room(player.inventory, item));
    if (fit <= 0) return false;

    const storing = storage.clone(entity.storing);
    storing[index] =
      fit < item.quantity ? { ...item, quantity: item.quantity - fit } : null;

    player.inventory = storage.add(player.inventory, {
      ...item,
      quantity: fit,
    });
    entity.storing = storing;

    return true;
  },

  move: (
    data: {
      source: SlotReference;
      target: SlotReference;
      type: SlotType;
      quantity?: number;
    },
    socket: Socket,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const { source, target, type } = data;

    if (
      source.zone === target.zone &&
      source.index === target.index &&
      source.entityId === target.entityId
    )
      return;

    if (
      source.zone === SlotZone.INVENTORY &&
      target.zone === SlotZone.STORAGE &&
      target.index === -1
    ) {
      const entity = target.entityId
        ? world.entities.get(target.entityId)
        : undefined;
      if (!entity || entity.lockedBy !== player.id) return;

      if (storage.deposit(player, entity, source.index)) {
        storage.zone[source.zone].sync(socket, player, source, world);
        storage.zone[target.zone].sync(socket, player, target, world);
      }

      return;
    }

    if (
      source.zone === SlotZone.STORAGE &&
      target.zone === SlotZone.INVENTORY &&
      target.index === -1
    ) {
      const entity = source.entityId
        ? world.entities.get(source.entityId)
        : undefined;
      if (!entity || entity.lockedBy !== player.id) return;

      if (storage.withdraw(player, entity, source.index)) {
        storage.zone[source.zone].sync(socket, player, source, world);
        storage.zone[target.zone].sync(socket, player, target, world);
      }

      return;
    }

    const zone = {
      source: storage.zone[source.zone],
      target: storage.zone[target.zone],
    };

    const src = zone.source.resolve(player, source, world);
    const tgt = zone.target.resolve(player, target, world);

    if (!src || !tgt) return;

    const value = {
      source: src.slots[src.index],
      target: tgt.slots[tgt.index],
    };

    if (
      value.source === null ||
      (zone.target.accepts !== null && zone.target.accepts !== type)
    )
      return;

    if (
      zone.target.allows &&
      !zone.target.allows(storage.unwrap(source.zone, value.source).core as Item)
    )
      return;

    if (
      zone.source.allows &&
      value.target !== null &&
      !zone.source.allows(storage.unwrap(target.zone, value.target).core as Item)
    )
      return;

    if (zone.target.readonly) {
      if (!zone.source.readonly) {
        src.slots[src.index] = null;
        zone.source.sync(socket, player, source, world);
      }

      return;
    }

    const within =
      source.zone === target.zone && source.entityId === target.entityId;
    const split = storage.unwrap(source.zone, value.source);
    const amount = data.quantity;

    if (
      !zone.source.readonly &&
      split.type === SlotType.ENTITY &&
      amount !== undefined &&
      Number.isInteger(amount) &&
      amount > 0 &&
      amount < (split.core as Item).quantity
    ) {
      const fromItem = split.core as Item;
      let moved = amount;

      if (value.target === null) {
        const wrapped = storage.wrap(
          target.zone,
          { ...fromItem, quantity: amount },
          type,
        );
        if (wrapped === undefined) return;

        tgt.slots[tgt.index] = wrapped;
      } else {
        const into = storage.unwrap(target.zone, value.target);
        if (into.type !== SlotType.ENTITY) return;

        const intoItem = into.core as Item;
        if (!storage.stacks(fromItem, intoItem)) return;

        moved = Math.min(MAX_STACK - intoItem.quantity, amount);
        if (moved <= 0) return;

        intoItem.quantity += moved;
      }

      fromItem.quantity -= moved;

      zone.source.sync(socket, player, source, world);
      if (!within) zone.target.sync(socket, player, target, world);

      return;
    }

    if (!zone.source.readonly && value.target !== null) {
      const from = storage.unwrap(source.zone, value.source);
      const into = storage.unwrap(target.zone, value.target);

      if (from.type === SlotType.ENTITY && into.type === SlotType.ENTITY) {
        const fromItem = from.core as Item;
        const intoItem = into.core as Item;

        if (
          storage.stacks(fromItem, intoItem) &&
          intoItem.quantity < MAX_STACK
        ) {
          const moved = Math.min(MAX_STACK - intoItem.quantity, fromItem.quantity);

          intoItem.quantity += moved;
          fromItem.quantity -= moved;

          if (fromItem.quantity === 0) src.slots[src.index] = null;

          zone.source.sync(socket, player, source, world);

          const same =
            source.zone === target.zone && source.entityId === target.entityId;

          if (!zone.target.readonly && !same)
            zone.target.sync(socket, player, target, world);

          return;
        }
      }
    }

    const core = storage.unwrap(source.zone, value.source).core;
    const wrapped = storage.wrap(target.zone, core, type);
    if (wrapped === undefined) return;

    if (
      target.zone === SlotZone.HOTBAR &&
      source.zone !== SlotZone.HOTBAR &&
      type === SlotType.SPELL
    ) {
      const name = (wrapped as Slot & { type: SlotType.SPELL }).name;
      const existing = (tgt.slots as (Slot | null)[]).findIndex(
        (s, i) =>
          i !== tgt.index && s?.type === SlotType.SPELL && s.name === name,
      );

      if (existing !== -1) return;
    }

    let swapped: Item | Slot | SpellName | null | undefined = null;

    if (value.target !== null) {
      const displaced = storage.unwrap(target.zone, value.target);

      if (zone.source.readonly) {
        if (displaced.type === SlotType.ENTITY) return;

        const withinHotbar =
          source.zone === SlotZone.HOTBAR && target.zone === SlotZone.HOTBAR;

        if (!withinHotbar && displaced.type !== type) return;
      }

      swapped = storage.wrap(source.zone, displaced.core, displaced.type);
      if (swapped === undefined) return;
    }

    if (!zone.source.readonly) src.slots[src.index] = swapped;

    tgt.slots[tgt.index] = wrapped;

    if (!zone.source.readonly) zone.source.sync(socket, player, source, world);

    if (!zone.target.readonly) {
      const same =
        source.zone === target.zone && source.entityId === target.entityId;

      if (!same) zone.target.sync(socket, player, target, world);
    }
  },

  unwrap(
    zone: SlotZone,
    val: Item | Slot | SpellName,
  ): { core: Item | SpellName; type: SlotType } {
    if (zone !== SlotZone.HOTBAR)
      return {
        core: val as Item | SpellName,
        type: storage.zone[zone].accepts!,
      };

    const slot = val as Slot;

    return slot.type === SlotType.SPELL
      ? { core: slot.name, type: SlotType.SPELL }
      : { core: slot.item, type: SlotType.ENTITY };
  },

  wrap(
    zone: SlotZone,
    core: Item | SpellName,
    type: SlotType,
  ): Item | Slot | SpellName | undefined {
    if (
      storage.zone[zone].accepts !== null &&
      storage.zone[zone].accepts !== type
    )
      return undefined;

    if (zone !== SlotZone.HOTBAR) return core;

    return type === SlotType.SPELL
      ? { type: SlotType.SPELL, name: core as SpellName }
      : { type: SlotType.ENTITY, item: core as Item };
  },
};
