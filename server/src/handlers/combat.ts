import { Server, Socket } from "socket.io";
import {
  ComponentConfig,
  ComponentName,
  CombatConfig,
  EntityConfig,
  EntityName,
  Event,
  Hit,
  PlayerConfig,
  SpellName,
  StoryFlag,
  LooseKind,
} from "../types";
import { Effect, EffectName } from "../types/effects.js";
import { DamageType } from "../types/damage.js";
import { World } from "../World";
import { configs } from "../configs";
import {
  MISS_CHANCE,
  CRIT_CHANCE,
  CRIT_MULTIPLIER,
  RESISTANCE_MULTIPLIER,
  WEAKNESS_MULTIPLIER,
  MAX_HEALTH,
} from "../globals";
import { handlers } from ".";

const TICK_DAMAGE_TYPES: Partial<Record<EffectName, DamageType>> = {
  [EffectName.BURNING]: DamageType.BURNING,
  [EffectName.COLD]: DamageType.COLD,
};

export const combat = {
  getKnockback: (
    target: PlayerConfig | EntityConfig,
    attacker: PlayerConfig | EntityConfig,
    config: CombatConfig,
  ) => {
    const dx = target.x - attacker.x;
    const dy = target.y - attacker.y;

    const distance = Math.sqrt(dx * dx + dy * dy) || 1;

    const x = (dx / distance) * config.knockback;
    const y = (dy / distance) * config.knockback;

    return { x, y };
  },

  reflect: (
    target: PlayerConfig | EntityConfig,
    attacker: PlayerConfig | EntityConfig,
    damage: number,
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const now = Date.now();

    const ward = (target.effects ?? []).find(
      (e) =>
        e.expiresAt > now && configs.effects[e.name]?.reflect !== undefined,
    );

    const worn =
      "inventory" in target ? handlers.player.stats(target).reflect : 0;
    const fraction = (ward ? configs.effects[ward.name]!.reflect! : 0) + worn;

    const amount = Math.floor(damage * fraction);

    if (amount <= 0 || attacker.id === target.id) return;

    const isEntity = !!world.entities.get(attacker.id);
    const store = isEntity ? world.entities : world.players;
    const health = attacker.health - amount;

    const key = isEntity
      ? world.chunks.getChunkByEntity(attacker.id)
      : (() => {
          const map = (attacker as PlayerConfig).map;
          const party = world.parties.getByPlayerId(attacker.id);
          const partyId = configs.maps[map].isInstanced ? party?.id : undefined;
          return world.chunks.toChunkKey(map, attacker.x, attacker.y, partyId);
        })();

    if (health <= 0) {
      if (isEntity)
        combat.kill.entity(attacker as EntityConfig, socket, io, world);
      else
        combat.kill.player(
          attacker as PlayerConfig,
          target.id,
          { x: 0, y: 0 },
          io,
          world,
        );

      return;
    }

    store.update(attacker.id, { health });

    const event = {
      id: attacker.id,
      health,
      knockback: { x: 0, y: 0 },
      attackerId: target.id,
      isMiss: false,
      isCritical: false,
      reflected: true,
    };

    const emit = isEntity ? Event.ENTITY_HURT : Event.PLAYER_HURT;

    if (key) socket.to(`chunk:${key}`).emit(emit, event);
    socket.emit(emit, event);
  },

  absorb: (
    target: PlayerConfig | EntityConfig,
    damage: number,
    _socket: Socket,
    io: Server,
    world: World,
  ): number => {
    if (damage <= 0) return damage;

    const now = Date.now();
    const shield = (target.effects ?? []).find(
      (e) => e.expiresAt > now && e.absorb !== undefined && e.absorb > 0,
    );

    if (!shield || shield.absorb === undefined) return damage;

    const soaked = Math.min(damage, shield.absorb);
    shield.absorb -= soaked;

    const isEntity = !!world.entities.get(target.id);
    const store = isEntity ? world.entities : world.players;

    if (shield.absorb <= 0) {
      const remaining = (target.effects ?? []).filter((e) => e !== shield);
      store.update(target.id, { effects: remaining });

      combat.effects.notify(world, io, target.id, Event.EFFECT_REMOVE, {
        id: target.id,
        name: shield.name,
      });
    } else store.update(target.id, { effects: target.effects });

    return damage - soaked;
  },

  calculateDamage: (
    target: PlayerConfig | EntityConfig,
    config: CombatConfig,
    isEntity: boolean,
    mods?: {
      damage?: number;
      crit?: number;
      chance?: number;
      defense?: number;
    },
  ): { damage: number; isMiss: boolean; isCritical: boolean } => {
    if (Math.random() < MISS_CHANCE)
      return { damage: 0, isMiss: true, isCritical: false };

    let damage = config.damage.amount;
    const damageType: DamageType = config.damage.type;

    damage *= mods?.damage ?? 1;

    if (isEntity) {
      const definition = configs.entities[(target as EntityConfig).name];
      const damageable = definition?.components.find(
        (c: ComponentConfig) => c.name === ComponentName.DAMAGEABLE,
      );

      if (damageable && damageable.config) {
        const { resistances, weaknesses } = damageable.config;
        if (resistances?.includes(damageType)) damage *= RESISTANCE_MULTIPLIER;
        if (weaknesses?.includes(damageType)) damage *= WEAKNESS_MULTIPLIER;
      }
    }

    const activeEffects: Effect[] = target.effects ?? [];

    for (const effect of activeEffects) {
      const multiplier = configs.interactions[effect.name]?.[damageType];
      if (multiplier !== undefined) damage *= multiplier;
    }

    const isCritical = Math.random() < (mods?.chance ?? CRIT_CHANCE);
    if (isCritical) damage *= mods?.crit ?? CRIT_MULTIPLIER;

    damage *= mods?.defense ?? 1;

    return { damage: Math.floor(damage), isMiss: false, isCritical };
  },

  reap: (id: string, x: number, y: number, io: Server, world: World) => {
    const player = world.players.get(id);

    if (!player || player.isDead) return;

    let health = 0;
    let mana = 0;

    for (const item of handlers.player.carried(player)) {
      const kill = configs.entities[item.name]?.modifier?.kill;

      if (!kill) continue;

      health += kill.health ?? 0;
      mana += kill.mana ?? 0;
    }

    if (health || mana)
      io.to(player.socketId).emit(Event.PLAYER_REAP, { x, y });

    if (mana) {
      const restored = Math.min(player.mana + mana, player.maxMana);

      if (restored !== player.mana) {
        world.players.update(player.id, { mana: restored });
        io.to(player.socketId).emit(Event.PLAYER_MANA, restored);
      }
    }

    if (health) {
      const restored = Math.min(
        player.health + health,
        player.maxHealth || MAX_HEALTH,
      );

      if (restored !== player.health) {
        world.players.update(player.id, { health: restored });
        io.to(player.socketId).emit(Event.PLAYER_HEALTH, restored);
        io.to(`map:${player.map}`)
          .except(player.socketId)
          .emit(Event.PLAYER_HEALTH_SYNC, {
            id: player.id,
            health: restored,
          });
      }
    }
  },

  kill: {
    player: (
      player: PlayerConfig,
      attackerId: string,
      knockback: { x: number; y: number },
      io: Server,
      world: World,
      fell = false,
    ) => {
      if (player.sleep?.isAsleep) handlers.sleep.wake(player.id, io, world);

      world.players.update(player.id, { health: 0, isDead: true });
      combat.effects.clear(player, false, world, io);

      const event = {
        id: player.id,
        health: 0,
        knockback,
        attackerId,
      };

      const party = world.parties.getByPlayerId(player.id);
      const partyId = configs.maps[player.map].isInstanced
        ? party?.id
        : undefined;

      const key = world.chunks.toChunkKey(
        player.map,
        player.x,
        player.y,
        partyId,
      );

      const room = key ? `chunk:${key}` : player.socketId;
      handlers.broadcast.room(null, io, room, Event.PLAYER_HURT, event);

      if (party) {
        const event = {
          id: player.id,
          x: player.x,
          y: player.y,
          ...(fell && { fell }),
        };
        handlers.broadcast.room(
          null,
          io,
          `party:${party.id}`,
          Event.PLAYER_DEATH,
          event,
        );
        handlers.party.wipe(party.id, io, world);
      }
    },

    entity: (
      target: EntityConfig,
      socket: Socket | null,
      io: Server,
      world: World,
    ) => {
      const partyId = world.chunks.getPartyByEntity(target.id);

      if (target.name === EntityName.BELLAN) world.relics.spend(target.name);

      if (target.name === EntityName.GRANDMOTHER) {
        world.relics.spend(target.name);
        world.story.set(StoryFlag.GRANDMOTHER_FREED);

        for (const id of world.parties.get(partyId ?? "")?.members ?? []) {
          const member = world.players.get(id);
          if (member)
            handlers.story.remember(member, StoryFlag.GRANDMOTHER_SEEN, world);
        }
      }

      handlers.entity.remove(
        target.id,
        Event.ENTITY_DESTROY,
        socket,
        io,
        world,
      );

      const definition = configs.entities[target.name];
      const damagable = definition?.components.find(
        (c: ComponentConfig) => c.name === ComponentName.DAMAGEABLE,
      );

      if (damagable && damagable.config) {
        const items = damagable.config.loot;

        items.forEach((entry) => {
          if (entry.map && entry.map !== target.map) return;
          if (Math.random() > entry.chance) return;

          for (let i = 0; i < entry.quantity; i++) {
            handlers.entity.create(
              {
                name: entry.name,
                map: target.map,
                x: target.x + (Math.random() - 0.5) * 32,
                y: target.y + (Math.random() - 0.5) * 32,
                health: MAX_HEALTH,
                maxHealth: MAX_HEALTH,
                isLocked: false,
                loose: LooseKind.LOOT,
              },
              socket,
              io,
              world,
              partyId,
            );
          }
        });
      }
    },
  },

  hit: (data: Hit, socket: Socket, io: Server, world: World) => {
    const players = world.players;
    const entities = world.entities;

    const attacker =
      players.get(data.attackerId) || entities.get(data.attackerId);
    const entity = entities.get(data.targetId);
    const player = players.get(data.targetId);
    const target = entity || player;

    const config = data.config;

    if (
      !attacker ||
      !target ||
      !config ||
      (player && player.isDead) ||
      (player && world.staged.has(player.id)) ||
      attacker.health <= 0 ||
      configs.maps[target.map]?.isSacred
    )
      return;

    if (
      entity &&
      entities.get(data.attackerId)?.name === EntityName.VILLAIN &&
      configs.entities[entity.name]?.components.some(
        (c: ComponentConfig) => c.name === ComponentName.DESTRUCTIBLE,
      )
    ) {
      combat.kill.entity(entity, socket, io, world);
      return;
    }

    if ("mana" in config && config.name === SpellName.CATCH_SOUL) {
      if (entity) {
        const capturable = handlers.taming.capturable(entity.name);
        const caster = players.get(data.attackerId);
        const threshold =
          (capturable?.threshold ?? 1) *
          (caster ? handlers.player.stats(caster).multipliers.capture : 1);

        if (capturable && entity.health / entity.maxHealth <= threshold)
          handlers.taming.pacify(entity, socket, io, world);
        else if (capturable && !entity.tame?.isPacified)
          socket.emit(Event.ENTITY_RESISTED, { id: entity.id });
      }

      return;
    }

    if (config.damage.amount <= 0) {
      combat.effects.apply(
        target.id,
        !!entity,
        config,
        world,
        Date.now(),
        io,
        attacker.id,
      );
      return;
    }

    const attackerStats = players.get(data.attackerId)
      ? handlers.player.stats(players.get(data.attackerId)!)
      : undefined;
    const targetStats = player ? handlers.player.stats(player) : undefined;

    const { damage, isMiss, isCritical } = combat.calculateDamage(
      target,
      config,
      !!entity,
      {
        damage: attackerStats?.multipliers.damage,
        crit: attackerStats?.multipliers.crit,
        chance: attackerStats?.crit,
        defense: targetStats
          ? targetStats.multipliers.defense *
            (targetStats.taken[config.damage.type] ?? 1)
          : undefined,
      },
    );

    const zoneMultiplier = world.zones
      .at(target.map, target.x, target.y, Date.now())
      .reduce((m, zone) => {
        const mult =
          configs.zones[zone.type].interactions?.[config.damage.type];
        return mult !== undefined ? m * mult : m;
      }, 1);

    const amplified =
      zoneMultiplier === 1 ? damage : Math.floor(damage * zoneMultiplier);

    const net = isMiss
      ? amplified
      : combat.absorb(target, amplified, socket, io, world);

    const health = target.health - net;

    if (!isMiss && "lifesteal" in config && config.lifesteal) {
      const caster = players.get(data.attackerId);

      if (caster && !caster.isDead) {
        const drained = Math.min(net, target.health) * config.lifesteal;
        const healed = Math.min(
          caster.health + drained,
          caster.maxHealth || MAX_HEALTH,
        );

        if (healed !== caster.health) {
          players.update(caster.id, { health: healed });
          io.to(caster.socketId).emit(Event.PLAYER_HEALTH, healed);
          io.to(`map:${caster.map}`)
            .except(caster.socketId)
            .emit(Event.PLAYER_HEALTH_SYNC, { id: caster.id, health: healed });
        }
      }
    }

    if (!isMiss && net > 0)
      combat.reflect(target, attacker, net, socket, io, world);

    if (player && health <= 0) {
      combat.kill.player(
        player,
        attacker.id,
        combat.getKnockback(player, attacker, config),
        io,
        world,
      );
      return;
    }

    if (entity && health <= 0) {
      combat.reap(attacker.id, entity.x, entity.y, io, world);
      combat.kill.entity(entity, socket, io, world);
      return;
    }

    const knockback = combat.getKnockback(target, attacker, config);

    if (player) players.update(target.id, { health });
    if (entity) entities.update(target.id, { health });

    const key = entity
      ? world.chunks.getChunkByEntity(target.id)
      : (() => {
          const map = player?.map;

          if (!map) return undefined;

          const party = world.parties.getByPlayerId(player!.id);
          const partyId = configs.maps[map].isInstanced ? party?.id : undefined;

          return world.chunks.toChunkKey(map, target.x, target.y, partyId);
        })();

    const event = {
      id: target.id,
      health,
      knockback,
      attackerId: attacker.id,
      isMiss,
      isCritical,
      trigger: "on" in config ? config.name : undefined,
    };

    const emit = entity ? Event.ENTITY_HURT : Event.PLAYER_HURT;

    if (key) socket.to(`chunk:${key}`).emit(emit, event);
    socket.emit(emit, event);

    if (!isMiss)
      combat.effects.apply(
        target.id,
        !!entity,
        config,
        world,
        Date.now(),
        io,
        attacker.id,
      );
  },

  effects: {
    apply: (
      targetId: string,
      isEntity: boolean,
      config: CombatConfig,
      world: World,
      now: number,
      io: Server,
      attackerId?: string,
    ) => {
      const store = isEntity ? world.entities : world.players;
      const target = store.get(targetId);

      if (!target) return;

      const effects: [EffectName, number, number?][] = [
        ...(config.effects ?? []),
      ];

      if (attackerId) {
        const attacker = world.players.get(attackerId);
        const isSpell = "mana" in config;

        for (const slot of attacker ? handlers.player.carried(attacker) : []) {
          for (const bonus of configs.entities[slot.name]?.bonuses ?? []) {
            const isWild =
              isSpell &&
              !bonus.spell &&
              !bonus.weapon &&
              config.damage.amount > 0;

            if (
              isWild ||
              (isSpell && bonus.spell === config.name) ||
              (!isSpell && bonus.weapon === config.name)
            )
              effects.push(...bonus.effects);
          }
        }
      }

      if (!effects.length) return;

      const existing: Effect[] = target.effects ?? [];

      for (const [name, duration, chance] of effects) {
        if (chance !== undefined && Math.random() > chance) continue;
        if (combat.effects.cancelled(existing, name, now)) continue;
        if (!isEntity && handlers.player.immune(target as PlayerConfig, name))
          continue;

        const effect: Effect = {
          name,
          expiresAt: now + duration,
          lastTickAt: now,
          ownerId: attackerId || "",
          absorb: configs.effects[name].absorb,
        };
        existing.push(effect);

        combat.effects.notify(world, io, targetId, Event.EFFECT_APPLY, {
          id: targetId,
          effect,
        });
      }

      store.update(targetId, { effects: existing });
      world.affected.add(targetId);
    },

    notify: (
      world: World,
      io: Server,
      id: string,
      event: Event.EFFECT_APPLY | Event.EFFECT_REMOVE,
      data: { id: string; effect: Effect } | { id: string; name: EffectName },
    ): void => {
      const player = world.players.get(id);

      if (player) {
        io.to([`map:${player.map}`, player.socketId]).emit(event, data);
        return;
      }

      const key = world.chunks.getChunkByEntity(id);
      if (key) io.to(`chunk:${key}`).emit(event, data);
    },

    clear: (
      target: PlayerConfig | EntityConfig,
      isEntity: boolean,
      world: World,
      io: Server,
    ): void => {
      const effects = target.effects ?? [];
      if (!effects.length) return;

      const store = isEntity ? world.entities : world.players;
      store.update(target.id, { effects: [] });
      world.affected.delete(target.id);

      for (const effect of effects)
        combat.effects.notify(world, io, target.id, Event.EFFECT_REMOVE, {
          id: target.id,
          name: effect.name,
        });
    },

    cancelled: (effects: Effect[], name: EffectName, now: number): boolean =>
      effects.some(
        (e) =>
          (e.held || e.expiresAt > now) &&
          !!configs.cancels[e.name]?.includes(name),
      ),

    tick: (world: World, io: Server, now: number) => {
      for (const id of world.affected) {
        const isEntity = !!world.entities.get(id);
        const store = isEntity ? world.entities : world.players;
        const target = store.get(id);

        if (!target?.effects?.length) {
          world.affected.delete(id);
          continue;
        }

        const chunkKey = isEntity
          ? world.chunks.getChunkByEntity(id)
          : undefined;
        const playerSocketId = !isEntity
          ? (target as ReturnType<typeof world.players.get>)?.socketId
          : undefined;

        const emit = (event: Event, data: object) => {
          if (chunkKey)
            handlers.broadcast.room(null, io, `chunk:${chunkKey}`, event, data);
          if (playerSocketId)
            handlers.broadcast.room(null, io, playerSocketId, event, data);
        };

        const remaining: Effect[] = [];
        let killed = false;

        for (const effect of target.effects) {
          if (
            (!effect.held && now >= effect.expiresAt) ||
            combat.effects.cancelled(target.effects, effect.name, now)
          ) {
            combat.effects.notify(world, io, id, Event.EFFECT_REMOVE, {
              id,
              name: effect.name,
            });
            continue;
          }

          const definition = configs.effects[effect.name];

          if (
            definition.interval &&
            definition.damage &&
            !configs.maps[target.map]?.isSacred &&
            effect.lastTickAt !== undefined &&
            now - effect.lastTickAt >= definition.interval
          ) {
            const type = TICK_DAMAGE_TYPES[effect.name];
            const damage = isEntity
              ? definition.damage
              : definition.damage *
                (1 - handlers.player.resist(target as PlayerConfig, effect.name)) *
                (type
                  ? (handlers.player.stats(target as PlayerConfig).taken[type] ?? 1)
                  : 1);
            const newHealth = Math.max(0, target.health - damage);
            effect.lastTickAt = now;

            if (newHealth <= 0) {
              if (isEntity) {
                combat.reap(effect.ownerId, target.x, target.y, io, world);
                combat.kill.entity(target as EntityConfig, null, io, world);
              } else
                combat.kill.player(
                  target as PlayerConfig,
                  effect.ownerId || id,
                  { x: 0, y: 0 },
                  io,
                  world,
                );

              killed = true;
              break;
            }

            store.update(id, { health: newHealth });

            const hurtEvent = isEntity ? Event.ENTITY_HURT : Event.PLAYER_HURT;

            emit(hurtEvent, {
              id,
              health: newHealth,
              knockback: { x: 0, y: 0 },
              attackerId: effect.ownerId || id,
            });
          }

          if (
            isEntity &&
            definition.interval &&
            definition.restore?.health &&
            effect.lastTickAt !== undefined &&
            now - effect.lastTickAt >= definition.interval
          ) {
            const max = target.maxHealth ?? MAX_HEALTH;
            const newHealth = Math.min(
              max,
              target.health + definition.restore.health,
            );
            effect.lastTickAt = now;

            if (newHealth !== target.health) {
              store.update(id, { health: newHealth });
              emit(Event.ENTITY_HEAL, { id, health: newHealth });
            }
          }

          if (
            !isEntity &&
            definition.interval &&
            definition.restore?.health &&
            effect.lastTickAt !== undefined &&
            now - effect.lastTickAt >= definition.interval
          ) {
            const player = target as PlayerConfig;
            const max = player.maxHealth || MAX_HEALTH;
            const newHealth = Math.min(
              max,
              player.health + definition.restore.health,
            );
            effect.lastTickAt = now;

            if (newHealth !== player.health) {
              store.update(id, { health: newHealth });

              handlers.broadcast.room(
                null,
                io,
                player.socketId,
                Event.PLAYER_HEALTH,
                newHealth,
              );
              io.to(`map:${player.map}`)
                .except(player.socketId)
                .emit(Event.PLAYER_HEALTH_SYNC, { id, health: newHealth });
            }
          }

          remaining.push(effect);
        }

        if (killed) {
          world.affected.delete(id);
          continue;
        }

        store.update(id, { effects: remaining });

        if (!remaining.length) world.affected.delete(id);
      }
    },
  },
};
