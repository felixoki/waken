import { Server, Socket } from "socket.io";
import { randomUUID } from "crypto";
import {
  ComponentName,
  DamageType,
  Direction,
  Effect,
  EffectName,
  EntityName,
  Event,
  Item,
  Modifier,
  NoticeKind,
  Warning,
  Slot,
  SlotType,
  Input,
  MapName,
  PlayerConfig,
  RemotePlayer,
  PlayerStory,
  SavedEffect,
  SpellName,
  Transition,
  Wipe,
} from "../types/index.js";
import { configs } from "../configs/index.js";
import { World } from "../World.js";
import { handlers } from "./index.js";
import { WORLD_ID } from "../server.js";
import { PlayerData, save } from "../db/save.js";
import { load } from "../db/load.js";
import {
  MAX_HEALTH,
  MAX_MANA,
  CRIT_CHANCE,
  CRIT_MULTIPLIER,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  REGEN_HEALTH_PER_SECOND,
  REGEN_INTERVAL,
  REGEN_MANA_PER_SECOND,
} from "../globals.js";

export const player = {
  create: async (
    socket: Socket,
    io: Server,
    world: World,
    playerId?: string,
    name = "Player",
  ) => {
    let player = world.players.getBySocketId(socket.id);
    let wipe: Wipe | undefined;

    if (!player) {
      const map = configs.maps[MapName.VILLAGE];

      const id = playerId || randomUUID();
      let saved = null;

      const live = world.players.get(id);
      const stale = live?.socketId ? io.sockets.sockets.get(live.socketId) : undefined;

      if (stale && stale.id !== socket.id) {
        await handlers.player.delete(io, stale, world);
        stale.disconnect(true);
      }

      await world.players.leaving.get(id);

      if (WORLD_ID && playerId) saved = await load.player(WORLD_ID, playerId);

      const inventory: (Item | null)[] =
        saved?.data?.inventory ?? new Array(INVENTORY_SIZE).fill(null);
      const hotbar = (saved?.data?.hotbar as (Slot | null)[]) ?? [
        ...new Array(HOTBAR_SIZE).fill(null),
      ];

      for (const slot of hotbar.splice(HOTBAR_SIZE)) {
        const free = inventory.indexOf(null);

        if (slot?.type === SlotType.ENTITY && free !== -1)
          inventory[free] = slot.item;
      }

      const savedMap = saved?.data?.map as MapName | undefined;
      const respawn =
        !!savedMap && (!configs.maps[savedMap] || configs.maps[savedMap].isInstanced);
      const mapId = respawn || !savedMap ? map.id : savedMap;
      const isAuthority = handlers.authority.vacant(world, mapId);
      const restored = handlers.player.restore(saved, Date.now());

      player = {
        id,
        name,
        socketId: socket.id,
        map: mapId,
        x: respawn ? map.spawn.x : (saved?.position?.x ?? map.spawn.x),
        y: respawn ? map.spawn.y : (saved?.position?.y ?? map.spawn.y),
        facing: (saved?.data?.facing as Direction) || Direction.DOWN,
        health: restored.health,
        maxHealth: MAX_HEALTH,
        mana: restored.mana,
        maxMana: MAX_MANA,
        isAuthority,
        isDead: false,
        effects: restored.effects,
        spells: [
          ...new Set([
            SpellName.SHARD,
            SpellName.SLASH,
            SpellName.REVIVE,
            SpellName.LIGHTNING_STRIKE,
            SpellName.DELTA_WAVE,
            SpellName.CATCH_SOUL,
            SpellName.ILLUMINATE,
            ...((saved?.data?.spells as SpellName[]) ?? []),
          ]),
        ].filter((name) => configs.spells[name]),
        inventory,
        hotbar,
        robe: (saved?.data?.robe as (Item | null)[]) ?? [null],
        active: Math.min((saved?.data?.active as number) ?? 0, HOTBAR_SIZE - 1),
        records:
          (saved?.data?.records as PlayerConfig["records"]) ?? {},
        story: {
          flags: [],
          facts: {},
          bond: {},
          caps: {},
          talked: {},
          days: {},
          ...(saved?.data?.story as Partial<PlayerStory>),
        },
      };

      if (restored.isDown) {
        const outcome = handlers.party.forfeit(player, world);
        player.inventory = outcome.inventory;
        wipe = outcome.wipe;
      }

      world.players.add(player.id, player);
      if (player.effects?.length) world.affected.add(player.id);
      socket.join(`map:${player.map}`);
      io.emit(Event.PLAYER_NAMES, handlers.player.names(world));
      handlers.broadcast.notice(socket.broadcast, {
        kind: NoticeKind.PLAYER,
        id: player.id,
        joined: true,
      });

      if (isAuthority) handlers.authority.assign(io, world, player.map, player.id);
    }

    socket.emit(Event.PLAYER_CREATE_LOCAL, player);
    if (wipe) socket.emit(Event.PARTY_WIPE, wipe);
    for (const effect of player.effects ?? [])
      socket.emit(Event.EFFECT_APPLY, { id: player.id, effect });
    socket.emit(
      Event.PLAYER_CREATE_OTHERS,
      world.players
        .getOthersOnMap(player.id, player.map)
        .map(handlers.player.remote),
    );

    socket.emit(Event.WORLD_TIME, world.getTime());

    handlers.chunks.sync.player(
      socket,
      world,
      player.id,
      player.map,
      player.x,
      player.y,
    );

    socket
      .to(`map:${player.map}`)
      .emit(Event.PLAYER_CREATE, handlers.player.remote(player));
    socket.emit(Event.PARTY_LIST, world.parties.getLobbies());
    socket.emit(Event.WORLD_WEATHER, world.getWeather());
    socket.emit(Event.ECONOMY_UPDATE, world.economy.getSnapshot());
    socket.emit(Event.STORE_SYNC, world.items.snapshot());
    socket.emit(Event.SPELLS_SYNC, player.spells);
    handlers.story.tell(socket, world, player);
  },

  delete: async (io: Server, socket: Socket, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    if (player.sleep?.isAsleep) handlers.sleep.wake(player.id, io, world);

    handlers.taming.release(player.id, io, world);

    if (WORLD_ID && !configs.maps[player.map].isInstanced) {
      const saving = save.player(WORLD_ID, handlers.player.snapshot(player, Date.now()));
      world.players.leaving.set(player.id, saving);
      await saving;
      world.players.leaving.delete(player.id);

      if (world.players.getBySocketId(socket.id) !== player) return;
    }

    if (player.locked) {
      const entity = world.entities.get(player.locked);

      if (entity) {
        entity.isLocked = false;
        entity.facing = undefined;

        handlers.broadcast.toChunk(
          socket,
          world,
          Event.ENTITY_UNLOCK,
          player.locked,
          entity.map,
          entity.x,
          entity.y,
        );
      }
    }

    for (const entity of world.entities.all)
      if (entity.lockedBy === player.id) {
        entity.isLocked = false;
        entity.lockedBy = undefined;
      }

    handlers.party.leave(socket, io, world);
    handlers.sublevel.leave(io, socket, world, player);

    const keys = handlers.chunks.clear(socket, world, player.id);
    keys.forEach((key) => {
      socket.to(`chunk:${key}`).emit(Event.PLAYER_LEAVE, player.id);
    });

    const wasAuthority = world.authority.get(player.map) === player.id;
    world.players.remove(player.id);
    handlers.broadcast.notice(socket.broadcast, {
      kind: NoticeKind.PLAYER,
      id: player.id,
      joined: false,
    });

    if (wasAuthority) {
      const candidates = world.players.getByMap(player.map);
      handlers.authority.transfer(io, world, player.map, player.id, candidates);
    }
  },

  names: (world: World): Record<string, string> =>
    Object.fromEntries(world.players.all.map((player) => [player.id, player.name])),

  remote: (player: PlayerConfig): RemotePlayer => ({
    id: player.id,
    name: player.name,
    map: player.map,
    x: player.x,
    y: player.y,
    facing: player.facing,
    health: player.health,
    maxHealth: player.maxHealth,
    mana: player.mana,
    maxMana: player.maxMana,
    isAuthority: player.isAuthority,
    robe: player.robe,
    hotbar: player.hotbar,
    effects: player.effects,
    sleep: player.sleep,
  }),

  snapshot: (player: PlayerConfig, now: number): PlayerData => ({
    playerId: player.id,
    position: { x: player.x, y: player.y },
    health: player.health,
    data: {
      map: player.map,
      facing: player.facing,
      spells: player.spells,
      inventory: player.inventory,
      hotbar: player.hotbar,
      robe: player.robe,
      active: player.active,
      records: player.records,
      story: player.story,
      mana: player.mana,
      isDead: player.isDead,
      effects: (player.effects ?? [])
        .filter((effect) => !effect.held && effect.expiresAt > now)
        .map(
          ({ name, expiresAt, ownerId, absorb }): SavedEffect => ({
            name,
            remaining: expiresAt - now,
            ownerId,
            absorb,
          }),
        ),
    },
  }),

  restore: (
    saved: {
      health?: number;
      data?: { mana?: number; isDead?: boolean; effects?: SavedEffect[] };
    } | null,
    now: number,
  ) => {
    const health = saved?.health ?? MAX_HEALTH;
    const isDown = !!saved?.data?.isDead || health <= 0;

    return {
      isDown,
      health: isDown ? MAX_HEALTH : health,
      mana: saved?.data?.mana ?? MAX_MANA,
      effects: isDown
        ? []
        : (saved?.data?.effects ?? [])
            .filter((effect) => configs.effects[effect.name])
            .map(
              ({ name, remaining, ownerId, absorb }): Effect => ({
                name,
                expiresAt: now + remaining,
                lastTickAt: now,
                ownerId,
                absorb,
              }),
            ),
    };
  },

  input: (data: Input, socket: Socket, io: Server, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player || player.isDead) return;

    world.players.update(player.id, {
      ...player,
      ...{
        x: data.x,
        y: data.y,
        state: data.state,
        ...(data.facing && { facing: data.facing }),
        isRunning: data.isRunning,
        active: data.active,
      },
    });

    const party = world.parties.getByPlayerId(player.id);
    const partyId = configs.maps[player.map].isInstanced
      ? (world.sublevels.entranceOf(player.id) ?? party?.id)
      : undefined;

    const key = world.chunks.toChunkKey(player.map, data.x, data.y, partyId);
    socket
      .to(party ? [`chunk:${key}`, `party:${party.id}`] : `chunk:${key}`)
      .emit(Event.PLAYER_INPUT, data);

    handlers.chunks.sync.player(
      socket,
      world,
      player.id,
      player.map,
      data.x,
      data.y,
      io,
      partyId,
    );
  },

  fall: (socket: Socket, io: Server, world: World) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player || player.isDead) return;

    const map = configs.maps[player.map];
    if (!map.ground) return;

    const party = world.parties.getByPlayerId(player.id);
    const survivors = party?.members.some(
      (id) => id !== player.id && world.players.get(id)?.isDead === false,
    );

    if (survivors) {
      const partyId = map.isInstanced
        ? (world.sublevels.entranceOf(player.id) ?? party?.id)
        : undefined;

      world.players.update(player.id, { x: map.spawn.x, y: map.spawn.y });
      handlers.chunks.sync.player(
        socket,
        world,
        player.id,
        player.map,
        map.spawn.x,
        map.spawn.y,
        io,
        partyId,
      );
    }

    handlers.combat.kill.player(
      player,
      player.id,
      { x: 0, y: 0 },
      io,
      world,
      true,
    );
  },

  transfer: (
    socket: Socket,
    io: Server,
    world: World,
    playerId: string,
    to: MapName,
    x: number,
    y: number,
    updates?: Partial<PlayerConfig>,
    exclude?: string[],
    partyId?: string,
  ) => {
    const player = world.players.get(playerId);
    if (!player) return;

    const from = player.map;

    handlers.taming.release(playerId, io, world);
    handlers.chunks.clear(socket, world, playerId);

    const fromPartyId = configs.maps[from].isInstanced ? partyId : undefined;
    const candidates = fromPartyId
      ? (world.parties.get(fromPartyId)?.members ?? [])
          .map((id) => world.players.get(id))
          .filter(
            (p): p is PlayerConfig =>
              !!p &&
              configs.maps[p.map].isInstanced &&
              !(exclude ?? []).includes(p.id),
          )
      : world.players
          .getByMap(from)
          .filter((p) => !(exclude ?? []).includes(p.id));

    handlers.authority.transfer(
      io,
      world,
      from,
      playerId,
      candidates,
      fromPartyId,
    );

    const toPartyId = configs.maps[to].isInstanced
      ? world.parties.getByPlayerId(playerId)?.id
      : undefined;

    const isAuthority = handlers.authority.vacant(world, to, toPartyId);

    world.players.update(playerId, {
      map: to,
      x,
      y,
      isAuthority,
      ...updates,
    });

    if (isAuthority)
      handlers.authority.assign(io, world, to, playerId, toPartyId);

    socket.leave(`map:${from}`);
    socket.join(`map:${to}`);
    socket.to(`map:${from}`).emit(Event.PLAYER_LEAVE, playerId);

    const updated = world.players.get(playerId);
    const others = world.players.getOthersOnMap(playerId, to);

    socket.emit(Event.PLAYER_TRANSITION, updated);
    socket.emit(Event.PLAYER_CREATE_OTHERS, others.map(handlers.player.remote));
    if (updated) handlers.story.tell(socket, world, updated);

    handlers.chunks.sync.player(
      socket,
      world,
      playerId,
      to,
      x,
      y,
      io,
      toPartyId,
    );

    if (updated)
      socket
        .to(`map:${to}`)
        .emit(Event.PLAYER_CREATE, handlers.player.remote(updated));
  },

  transition: async (
    data: Transition,
    io: Server,
    socket: Socket,
    world: World,
  ) => {
    const p = world.players.getBySocketId(socket.id);
    if (!p) return;

    const party = world.parties.getByPlayerId(p.id);
    const from = configs.maps[p.map];
    const to = configs.maps[data.to];

    if (to.requires && !world.story.has(to.requires)) {
      socket.emit(Event.PLAYER_TRANSITION_DENIED);
      handlers.broadcast.notice(socket, {
        kind: NoticeKind.WARN,
        warning: Warning.CANNOT_ENTER,
        entity: data.from ? world.entities.get(data.from)?.name : undefined,
      });
      return;
    }

    if (from.isInstanced && !from.isPartyInstance) {
      await handlers.sublevel.exit(data, io, socket, world);
      return;
    }

    if (to.isInstanced && !to.isPartyInstance) {
      await handlers.sublevel.enter(data, io, socket, world);
      return;
    }

    if (party && to.isInstanced) {
      const ok = await handlers.party.descend(data, io, socket, world);
      if (!ok) socket.emit(Event.PLAYER_TRANSITION_DENIED);
      return;
    }

    const prev = p.map;
    const partyId = configs.maps[prev].isInstanced ? party?.id : undefined;
    const leaving = !!party && configs.maps[prev].isInstanced;
    const landing = leaving ? handlers.sleep.landing(p, world) : undefined;

    if (leaving) handlers.sleep.clear(p.id, world, io);

    player.transfer(
      socket,
      io,
      world,
      p.id,
      landing?.map ?? data.to,
      landing?.x ?? data.x,
      landing?.y ?? data.y,
      undefined,
      undefined,
      partyId,
    );

    if (party && leaving) {
      handlers.party.cleanup(socket, io, world, party.id);
      handlers.party.leave(socket, io, world);
    }
  },

  robe: {
    is: (name: EntityName): boolean =>
      !!configs.entities[name]?.components.some(
        (component) => component.name === ComponentName.ROBE,
      ),
  },

  carried: (player: PlayerConfig): Item[] => {
    const items: Item[] = [];
    const seen = new Set<EntityName>();

    const counts = (item: Item) => {
      if (!configs.entities[item.name]?.modifier?.unique) return true;
      if (seen.has(item.name)) return false;

      seen.add(item.name);
      return true;
    };

    for (const item of player.inventory)
      if (item && !handlers.player.robe.is(item.name) && counts(item))
        items.push(item);

    for (const item of player.robe) if (item && counts(item)) items.push(item);

    return items;
  },

  stats: (player: PlayerConfig) => {
    const stats = {
      multipliers: {
        damage: 1,
        crit: CRIT_MULTIPLIER,
        defense: 1,
        speed: 1,
        capture: 1,
      },
      regen: { health: REGEN_HEALTH_PER_SECOND, mana: REGEN_MANA_PER_SECOND },
      max: { health: MAX_HEALTH, mana: MAX_MANA },
      crit: CRIT_CHANCE,
      reflect: 0,
      taken: {} as Partial<Record<DamageType, number>>,
    };
    const scale = { health: 1, mana: 1 };
    const added = { health: 0, mana: 0 };

    const apply = (modifier: Modifier | null | undefined) => {
      if (!modifier) return;

      const { multipliers, regen, max, bonus, taken } = modifier;

      if (taken)
        for (const [type, value] of Object.entries(taken) as [
          DamageType,
          number,
        ][])
          stats.taken[type] = (stats.taken[type] ?? 1) * value;

      if (multipliers) {
        if (multipliers.damage) stats.multipliers.damage *= multipliers.damage;
        if (multipliers.crit) stats.multipliers.crit *= multipliers.crit;
        if (multipliers.defense)
          stats.multipliers.defense *= multipliers.defense;
        if (multipliers.speed) stats.multipliers.speed *= multipliers.speed;
        if (multipliers.capture)
          stats.multipliers.capture *= multipliers.capture;
        if (multipliers.healthRegen) scale.health *= multipliers.healthRegen;
        if (multipliers.manaRegen) scale.mana *= multipliers.manaRegen;
      }

      if (bonus) {
        added.health += bonus.health ?? 0;
        added.mana += bonus.mana ?? 0;
        stats.crit += bonus.crit ?? 0;
        stats.reflect += bonus.reflect ?? 0;
      }

      if (regen) {
        if (regen.health)
          stats.regen.health = Math.max(stats.regen.health, regen.health);
        if (regen.mana)
          stats.regen.mana = Math.max(stats.regen.mana, regen.mana);
      }

      if (max) {
        if (max.health)
          stats.max.health = Math.max(stats.max.health, max.health);
        if (max.mana) stats.max.mana = Math.max(stats.max.mana, max.mana);
      }
    };

    for (const item of handlers.player.carried(player))
      apply(configs.entities[item.name]?.modifier);

    if (player.effects) {
      const now = Date.now();

      for (const effect of player.effects)
        if (effect.expiresAt > now)
          apply(configs.effects[effect.name]?.modifier);
    }

    apply(player.sleep?.max && { max: player.sleep.max });

    stats.regen.health *= scale.health;
    stats.regen.mana *= scale.mana;
    stats.max.health += added.health;
    stats.max.mana += added.mana;

    return stats;
  },

  immune: (player: PlayerConfig, name: EffectName): boolean => {
    for (const item of handlers.player.carried(player))
      if (configs.entities[item.name]?.modifier?.immunities?.includes(name))
        return true;

    if (!player.effects) return false;

    const now = Date.now();

    for (const effect of player.effects)
      if (
        effect.expiresAt > now &&
        configs.effects[effect.name]?.modifier?.immunities?.includes(name)
      )
        return true;

    return false;
  },

  resist: (player: PlayerConfig, name: EffectName): number => {
    let taken = 1;

    for (const item of handlers.player.carried(player))
      taken *= 1 - (configs.entities[item.name]?.modifier?.resist?.[name] ?? 0);

    if (player.effects) {
      const now = Date.now();

      for (const effect of player.effects)
        if (effect.expiresAt > now)
          taken *=
            1 - (configs.effects[effect.name]?.modifier?.resist?.[name] ?? 0);
    }

    return 1 - taken;
  },

  regen: (delta: number, world: World) => {
    world.players.regen += delta;
    if (world.players.regen < REGEN_INTERVAL) return;
    world.players.regen -= REGEN_INTERVAL;

    for (const player of world.players.all) {
      if (player.isDead) continue;

      const stats = handlers.player.stats(player);

      if (stats.max.health !== player.maxHealth) {
        world.players.update(player.id, { maxHealth: stats.max.health });
        world.server
          .to(player.socketId)
          .emit(Event.PLAYER_MAX_HEALTH, stats.max.health);
      }

      if (stats.max.mana !== player.maxMana) {
        world.players.update(player.id, { maxMana: stats.max.mana });
        world.server
          .to(player.socketId)
          .emit(Event.PLAYER_MAX_MANA, stats.max.mana);
      }

      const health = Math.min(
        player.health + stats.regen.health,
        stats.max.health,
      );
      const mana = Math.min(player.mana + stats.regen.mana, stats.max.mana);

      if (health !== player.health) {
        world.players.update(player.id, { health });
        world.server.to(player.socketId).emit(Event.PLAYER_HEALTH, health);
        world.server
          .to(`map:${player.map}`)
          .except(player.socketId)
          .emit(Event.PLAYER_HEALTH_SYNC, { id: player.id, health });
      }

      if (mana !== player.mana) {
        world.players.update(player.id, { mana });
        world.server.to(player.socketId).emit(Event.PLAYER_MANA, mana);
      }
    }
  },
};
