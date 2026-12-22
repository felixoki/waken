import { Server, Socket } from "socket.io";
import { randomUUID } from "crypto";
import {
  ComponentName,
  DevCommand,
  DialogueNode,
  DialogueText,
  Effect,
  EffectName,
  EntityName,
  Event,
  ImprovementName,
  MapName,
  NoticeKind,
  Party,
  PartyStatus,
  StoryEffectName,
  StoryFlag,
  StoryScope,
  TimeState,
  VillageState,
  WeatherName,
  seeds,
} from "../types";
import {
  DAY,
  LEAN_TAKEN,
  MAX_HEALTH,
  PHASE_STARTS,
  WEATHER_MAX_DURATION,
} from "../globals.js";
import { DEV_COMMANDS } from "../server.js";
import { configs } from "../configs/index.js";
import { World } from "../World";
import { handlers } from ".";
import { conditions } from "../story/conditions.js";
import { MapLoader } from "../loaders/Map.js";
import { levels } from "../configs/levels.js";
import { converter } from "../story/converter.js";

type Command = (
  args: string[],
  socket: Socket,
  io: Server,
  world: World,
) => void;

const CLEAR_RADIUS = 600;
const REMOVE_REACH = 48;
const FIELD_GAP = 18;

export const dev = {
  run: (
    data: { name: DevCommand; args?: string[] },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    if (!DEV_COMMANDS) return;

    const command: Command | undefined = Object.prototype.hasOwnProperty.call(
      dev.commands,
      data.name,
    )
      ? dev.commands[data.name]
      : undefined;
    if (!command) return dev.fail(socket, `unknown command "${data.name}"`);

    command((data.args ?? []).map(String), socket, io, world);
  },

  reply: (socket: Socket, ...lines: string[]) => {
    socket.emit(Event.DEV_OUTPUT, { lines, error: false });
  },

  instance: (world: World, player: { id: string; map: MapName }): string | undefined =>
    configs.maps[player.map].isInstanced
      ? (world.sublevels.entranceOf(player.id) ?? world.parties.getByPlayerId(player.id)?.id)
      : undefined,

  fail: (socket: Socket, ...lines: string[]) => {
    socket.emit(Event.DEV_OUTPUT, { lines, error: true });
  },

  preview: (text: DialogueText): string => {
    const first =
      typeof text === "string"
        ? text
        : Array.isArray(text)
          ? text[0]
          : Object.values(text)[0];

    return String(Array.isArray(first) ? first[0] : (first ?? "")).slice(0, 50);
  },

  dream: async (
    map: MapName,
    socket: Socket,
    io: Server,
    world: World,
    everyone = false,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return dev.fail(socket, "no player");
    if (world.parties.getByPlayerId(player.id))
      return dev.fail(socket, "leave your party first");

    const depth = levels.findIndex((level) => level.map === map);
    if (depth === -1) return dev.fail(socket, `${map} is not a level`);

    const others = everyone
      ? world.players.all.filter(
          (p) => p.id !== player.id && !world.parties.getByPlayerId(p.id),
        )
      : [];
    const sockets = [
      socket,
      ...others.flatMap((p) => io.sockets.sockets.get(p.socketId) ?? []),
    ];

    const data: Party = {
      id: randomUUID(),
      leader: player.id,
      members: [player.id, ...others.map((p) => p.id)],
      ready: [],
      status: PartyStatus.IN_GAME,
      depth,
      unlocked: Math.max(...levels.map((level) => level.requires ?? 0)),
      opened: levels.filter((level) => level.sealed).map((level) => level.map),
    };
    const room = `party:${data.id}`;

    world.parties.add(data.id, data);
    for (const member of sockets) {
      member.join(room);
      member.emit(Event.PARTY_CREATE, data);
      member.emit(Event.PARTY_START_LOADING, map);
    }

    if (!(await handlers.party.enter(io, world, data))) {
      world.parties.remove(data.id);
      for (const member of sockets) {
        member.leave(room);
        member.emit(Event.PARTY_LEAVE);
        member.emit(Event.PLAYER_TRANSITION_DENIED);
      }
      return dev.fail(socket, `couldn't enter ${map}`);
    }

    handlers.party.announce(io, world);
    dev.reply(socket, `dreaming in ${map} with ${data.members.length}`);
  },


  time: (io: Server, world: World, update: Partial<TimeState>) => {
    world.setTime({ ...world.getTime(), ...update });
    io.emit(Event.WORLD_TIME, world.getTime());
  },

  commands: {
    [DevCommand.TIER]: ([tier], _socket, io, world) => {
      const value = Number(tier);
      const max = Math.max(1, ...configs.tiers.map((t) => t.tier));
      if (!Number.isInteger(value) || value < 1 || value > max)
        return dev.fail(_socket, `tier must be 1 to ${max}`);

      const raised = value > world.economy.getTier();

      world.economy.setTier(value);
      handlers.broadcast.store(io, world);
      if (raised)
        handlers.broadcast.notice(io, { kind: NoticeKind.TIER, tier: value });
      dev.reply(_socket, `tier ${value}`);
    },

    [DevCommand.IMPROVE]: ([name], socket, io, world) => {
      const names = Object.values(ImprovementName) as string[];
      if (!names.includes(name))
        return dev.fail(
          socket,
          `improvement must be one of ${names.join(", ")}`,
        );

      const improvement = name as ImprovementName;
      const fresh = !world.economy.has(improvement);

      world.economy.improve(improvement);
      if (fresh)
        handlers.broadcast.notice(io, {
          kind: NoticeKind.IMPROVEMENT,
          name: improvement,
        });
      dev.reply(socket, `improved ${name}`);
    },

    [DevCommand.PHASE]: ([phase], _socket, io, world) => {
      const entry = PHASE_STARTS.find((p) => p.phase === phase);
      if (!entry)
        return dev.fail(
          _socket,
          `phase must be one of ${PHASE_STARTS.map((p) => p.phase).join(", ")}`,
        );

      dev.time(io, world, { current: entry.start * DAY, phase: entry.phase });
      dev.reply(_socket, `phase ${entry.phase}`);
    },

    [DevCommand.WEATHER]: ([name], socket, io, world) => {
      const names = Object.values(WeatherName) as string[];
      if (!names.includes(name))
        return dev.fail(socket, `weather must be one of ${names.join(", ")}`);

      world.weather.current = name as WeatherName;
      world.weather.remaining = WEATHER_MAX_DURATION;
      io.emit(Event.WORLD_WEATHER, world.weather.current);
      dev.reply(socket, `weather ${name}`);
    },

    [DevCommand.DAY]: ([day], _socket, io, world) => {
      const days = Number(day);
      if (!Number.isInteger(days) || days < 0)
        return dev.fail(_socket, "day must be 0 or more");

      dev.time(io, world, { days });
      dev.reply(_socket, `day ${days}`);
    },

    [DevCommand.EFFECT]: ([name, duration], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const names = Object.values(EffectName) as string[];
      if (!names.includes(name))
        return dev.fail(socket, `effect must be one of ${names.join(", ")}`);

      const now = Date.now();
      const effect: Effect = {
        name: name as EffectName,
        expiresAt: now + Number(duration ?? 8000),
        lastTickAt: now,
        ownerId: player.id,
      };

      const effects = (player.effects ?? []).filter((e) => e.name !== name);
      effects.push(effect);
      world.players.update(player.id, { effects });

      handlers.weather.announce(player.id, effect, world, io);
      dev.reply(socket, `effect ${name}`);
    },

    [DevCommand.RESEED]: ([name], socket, _io, world) => {
      const map = Object.values(MapName).find((value) => value === name);
      if (!map)
        return dev.fail(
          socket,
          `map must be one of ${Object.values(MapName).join(", ")}`,
        );

      for (const entity of world.entities.getByMap(map)) {
        world.chunks.removeEntity(entity.id);
        world.entities.remove(entity.id);
      }

      const loader = new MapLoader();
      const entities = loader.parseEntities(
        map,
        loader.load(configs.maps[map].json),
      );

      for (const entity of entities) {
        entity.tame = handlers.taming.native(entity);
        world.entities.add(entity.id, entity);
        world.chunks.registerEntity(entity.id, entity.map, entity.x, entity.y);
      }

      dev.reply(
        socket,
        `reseeded ${map} with ${entities.length} entities, leave and re-enter to see them`,
      );
    },

    [DevCommand.FREECAST]: (_args, socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const on = !world.freecast.has(player.id);
      if (on) world.freecast.add(player.id);
      else world.freecast.delete(player.id);

      socket.emit(Event.DEV_FREECAST, on);
      dev.reply(socket, `freecast ${on ? "on" : "off"}`);
    },

    [DevCommand.STAGE]: (_args, socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const on = !world.staged.has(player.id);
      if (on) world.staged.add(player.id);
      else world.staged.delete(player.id);

      dev.reply(socket, `staged ${on ? "on" : "off"}`);
    },

    [DevCommand.SEED]: ([value], socket, _io, world) => {
      world.seed = value || undefined;
      dev.reply(socket, value ? `levels now generate from seed ${value}` : "levels generate from fresh seeds");
    },

    [DevCommand.REMOVE]: ([name, dx, dy], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const x = player.x + Number(dx ?? 0);
      const y = player.y + Number(dy ?? 0);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return dev.fail(socket, "x and y must be numbers");

      const party = dev.instance(world, player);
      const target = world.entities
        .getByMap(player.map)
        .filter(
          (e) =>
            e.name === name &&
            Math.hypot(e.x - x, e.y - y) <= REMOVE_REACH &&
            world.chunks.getPartyByEntity(e.id) === party,
        )
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!target) return dev.fail(socket, `no ${name} near ${Math.round(x)},${Math.round(y)}`);

      handlers.entity.remove(target.id, Event.ENTITY_DESPAWN, null, io, world);
      dev.reply(socket, `removed ${name} at ${Math.round(target.x)},${Math.round(target.y)}`);
    },

    [DevCommand.HEALTH]: ([name, hp, near], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const health = Number(hp);
      if (!(health > 0)) return dev.fail(socket, "health must be a positive number");

      const party = dev.instance(world, player);
      const living = (named: string) =>
        world.entities
          .getByMap(player.map)
          .filter((e) => e.name === named && e.health > 0 && world.chunks.getPartyByEntity(e.id) === party);
      const closest = <T extends { x: number; y: number }>(all: T[], from: { x: number; y: number }) =>
        all.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];

      const anchor = near ? closest(living(near), player) : player;
      if (!anchor) return dev.fail(socket, `no ${near} here`);
      const target = closest(living(name), anchor);
      if (!target) return dev.fail(socket, `no ${name} here`);

      const shields = (target.effects ?? []).filter((e) => e.absorb !== undefined);
      world.entities.update(target.id, {
        health,
        maxHealth: Math.max(target.maxHealth, health),
        effects: (target.effects ?? []).filter((e) => e.absorb === undefined),
      });
      for (const shield of shields)
        handlers.combat.effects.notify(world, io, target.id, Event.EFFECT_REMOVE, { id: target.id, name: shield.name });
      dev.reply(socket, `${name} at ${health} health`);
    },

    [DevCommand.FIELD]: ([radius, stage, names, dx, dy, tall], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const center = { x: player.x + Number(dx ?? 0), y: player.y + Number(dy ?? 0) };
      if (!Number.isFinite(center.x) || !Number.isFinite(center.y))
        return dev.fail(socket, "dx and dy must be numbers");

      const reach = Number(radius);
      if (!(reach > 0)) return dev.fail(socket, "radius must be a positive number");

      const plants = (names ?? "").split(",").filter(Boolean);
      const crops = plants.filter((name): name is EntityName =>
        Object.values(seeds).includes(name as EntityName),
      );
      if (!crops.length || crops.length !== plants.length)
        return dev.fail(socket, `crops must be some of ${Object.values(seeds).join(", ")}`);

      const growth = (crop: EntityName) => {
        const growable = configs.entities[crop]?.components.find((c) => c.name === ComponentName.GROWABLE);
        const last = growable?.name === ComponentName.GROWABLE ? growable.config.stages.length - 1 : 0;
        return stage === "ripe" ? last : Math.min(last, Math.max(0, Number(stage)));
      };

      const entities = world.entities.getByMap(player.map);
      const taken = new Set(
        entities
          .filter((e) => Object.values(seeds).includes(e.name))
          .map((e) => `${Math.round(e.x)},${Math.round(e.y)}`),
      );
      const all = entities.filter((e) => e.name === EntityName.FARMPLOT);
      const bed = new Map<string, number>();
      let beds = 0;
      for (const seed of [...all].sort((a, b) => a.y - b.y || a.x - b.x)) {
        if (bed.has(seed.id)) continue;
        const stack = [seed];
        bed.set(seed.id, beds);
        while (stack.length) {
          const at = stack.pop()!;
          for (const next of all)
            if (!bed.has(next.id) && Math.abs(next.x - at.x) <= FIELD_GAP && Math.abs(next.y - at.y) <= FIELD_GAP) {
              bed.set(next.id, beds);
              stack.push(next);
            }
        }
        beds++;
      }

      const free = (e: { x: number; y: number }) => !taken.has(`${Math.round(e.x)},${Math.round(e.y)}`);
      const box = Number(tall);
      const near = new Set(
        all.filter((e) => Math.hypot(e.x - center.x, e.y - center.y) <= reach).map((e) => bed.get(e.id)),
      );
      const plots = box > 0
        ? all.filter((e) => Math.abs(e.x - center.x) <= reach && Math.abs(e.y - center.y) <= box && free(e))
        : all.filter((e) => near.has(bed.get(e.id)) && free(e));

      const now = converter.clock(world.getTime());
      for (const plot of plots) {
        const crop = crops[bed.get(plot.id)! % crops.length];
        handlers.entity.create(
          {
            name: crop,
            map: player.map,
            x: plot.x,
            y: plot.y,
            health: 1,
            maxHealth: 1,
            isLocked: false,
            crop: { plantedAt: now, growth: growth(crop), watered: false, thirstyAt: now },
          },
          socket,
          io,
          world,
        );
      }

      dev.reply(socket, `planted ${plots.length}`);
    },

    [DevCommand.CLEAR]: ([radius], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const reach = radius === undefined ? CLEAR_RADIUS : Number(radius);
      if (!(reach > 0)) return dev.fail(socket, "radius must be a positive number");

      const party = dev.instance(world, player);
      const cleared = world.entities
        .getByMap(player.map)
        .filter(
          (e) =>
            !!configs.entities[e.name]?.behaviors?.length &&
            Math.hypot(e.x - player.x, e.y - player.y) <= reach &&
            world.chunks.getPartyByEntity(e.id) === party,
        );

      for (const e of cleared)
        handlers.entity.remove(e.id, Event.ENTITY_DESPAWN, null, io, world);

      dev.reply(socket, `cleared ${cleared.length}`);
    },

    [DevCommand.GIVE]: ([name, quantity], socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      const definition = configs.entities[name as EntityName];
      const amount = Number(quantity ?? 1);

      if (!player || !definition || !Number.isInteger(amount) || amount < 1)
        return dev.fail(socket, `can't give "${name}"`);

      handlers.item.give(
        player,
        [
          {
            name: name as EntityName,
            quantity: amount,
            stackable: definition.metadata?.stackable ?? false,
          },
        ],
        socket,
        world,
      );
      dev.reply(socket, `gave ${amount} ${name}`);
    },

    [DevCommand.FLAG]: ([name, action, scope], socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      const flag = Object.values(StoryFlag).find((value) => value === name);
      if (!player || !flag) return dev.fail(socket, `unknown flag "${name}"`);

      handlers.story.apply(
        [
          {
            name:
              action === "clear"
                ? StoryEffectName.FLAG_CLEAR
                : StoryEffectName.FLAG_SET,
            flag,
            scope:
              scope === StoryScope.WORLD ? StoryScope.WORLD : StoryScope.PLAYER,
          },
        ],
        { player, world, socket, io: _io },
      );
      dev.reply(socket, `${action === "clear" ? "cleared" : "set"} ${flag}`);
    },

    [DevCommand.WHY]: (_args, socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      const entity = player?.locked && world.entities.get(player.locked);
      if (!player || !entity) return dev.fail(socket, "talk to someone first");

      const dialogue = configs.entities[entity.name]?.dialogue;
      if (!dialogue) return dev.fail(socket, `${entity.name} has no dialogue`);

      const context = handlers.story.context(world, player, entity.name);
      const lines = [`why: ${entity.name} (bond ${context.bond(entity.name)})`];

      for (const [nodeId, def] of Object.entries(dialogue)) {
        if ("ref" in def) continue;

        const nodes: DialogueNode[] = (
          Array.isArray(def) ? def : [def]
        ).flatMap((entry) => {
          const resolved =
            "ref" in entry ? handlers.dialogue.resolve.ref(entry) : entry;
          return resolved ? [resolved] : [];
        });
        const served = conditions.pick(nodes, context);

        for (const node of nodes) {
          const failures = conditions.explain(node.when, context);
          const mark = node === served ? "→" : failures.length ? "✗" : "·";

          lines.push(
            `  ${mark} ${nodeId} [${node.salience ?? 0}] "${dev.preview(node.text)}"`,
            ...failures.map((failure) => `      ${failure}`),
          );
        }
      }

      dev.reply(socket, ...lines);
    },

    [DevCommand.BOND]: ([amount], socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      const entity = player?.locked && world.entities.get(player.locked);
      const value = Number(amount);
      if (!player || !entity) return dev.fail(socket, "talk to someone first");
      if (!Number.isInteger(value))
        return dev.fail(socket, "bond needs a number");

      player.story.bond[entity.name] = 0;
      handlers.story.bond(player, entity.name, value, world);
      dev.reply(
        socket,
        `bond ${player.story.bond[entity.name]} with ${entity.name}`,
      );
    },

    [DevCommand.LEAN]: ([amount], socket, _io, world) => {
      const player = world.players.getBySocketId(socket.id);
      const entity = player?.locked && world.entities.get(player.locked);
      const value = Number(amount);
      if (!entity) return dev.fail(socket, "talk to someone first");
      if (!Number.isInteger(value) || value < 0)
        return dev.fail(socket, "lean needs a number from 0");

      world.story.setLean(entity.name, value);
      dev.reply(socket, `lean ${value} for ${entity.name}`);
    },

    [DevCommand.GO]: ([name, tx, ty], socket, io, world) => {
      const map = Object.values(MapName).find((value) => value === name);
      if (!map)
        return dev.fail(
          socket,
          `map must be one of ${Object.values(MapName).join(", ")}`,
        );

      if (configs.maps[map].isInstanced)
        return void dev.dream(map, socket, io, world, tx === "all");

      const spawn = configs.maps[map].spawn;
      const x = tx === undefined ? spawn.x : Number(tx);
      const y = ty === undefined ? spawn.y : Number(ty);
      if (!Number.isFinite(x) || !Number.isFinite(y))
        return dev.fail(socket, "x and y must be numbers");

      handlers.player.transition({ to: map, x, y }, io, socket, world);
      dev.reply(socket, `going to ${map}`);
    },

    [DevCommand.HIVE]: ([tree], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      const name = (tree ?? EntityName.TREE1) as EntityName;
      const fellable = configs.entities[name]?.components.find(
        (c) => c.name === ComponentName.FELLABLE,
      );

      if (
        !player ||
        fellable?.name !== ComponentName.FELLABLE ||
        !fellable.config.hive
      )
        return dev.fail(socket, `"${name}" can't carry a hive`);

      const maxHealth = configs.entities[name]?.maxHealth ?? MAX_HEALTH;
      handlers.entity.create(
        {
          name,
          map: player.map,
          x: player.x + 56,
          y: player.y - 16,
          health: maxHealth,
          maxHealth,
          isLocked: false,
          hive: true,
        },
        socket,
        io,
        world,
        dev.instance(world, player),
      );
      dev.reply(socket, `hive on ${name}`);
    },

    [DevCommand.SPAWN]: ([name, dx, dy, hp], socket, io, world) => {
      const player = world.players.getBySocketId(socket.id);
      if (!player) return dev.fail(socket, "no player");

      const entity = Object.values(EntityName).find((value) => value === name);
      if (!entity || !configs.entities[entity])
        return dev.fail(socket, `unknown entity "${name}"`);

      const base = configs.entities[entity]?.maxHealth ?? MAX_HEALTH;
      const health = hp === undefined ? base : Number(hp);
      if (!(health > 0)) return dev.fail(socket, "health must be a positive number");
      const maxHealth = Math.max(base, health);
      const config = {
        name: entity,
        map: player.map,
        x: player.x + (dx === undefined ? 48 : Number(dx)),
        y: player.y + (dy === undefined ? 0 : Number(dy)),
        health,
        maxHealth,
        isLocked: false,
      };

      handlers.entity.create(
        {
          ...config,
          tame: handlers.taming.native({ ...config, id: "", createdAt: 0 }),
        },
        socket,
        io,
        world,
        dev.instance(world, player),
      );
      dev.reply(socket, `spawned ${entity}`);
    },

    [DevCommand.STOCK]: ([name, quantity], socket, io, world) => {
      const amount = Number(quantity ?? 1);
      if (!configs.entities[name as EntityName] || !Number.isInteger(amount) || amount < 1)
        return dev.fail(socket, `can't stock "${name}"`);

      world.items.add(name as EntityName, amount);
      handlers.broadcast.store(io, world);
      dev.reply(socket, `stocked ${amount} ${name}`);
    },

    [DevCommand.VILLAGE]: (_args, socket, _io, world) => {
      handlers.village.day(world);

      const leaning = handlers.village
        .villagers(world)
        .filter((name) => world.story.leanOf(name) >= LEAN_TAKEN);

      dev.reply(
        socket,
        `village ${VillageState[world.story.village].toLowerCase()} (tier ${world.economy.getTier()})`,
        `leaning: ${leaning.join(", ") || "nobody"}`,
      );
    },
  } satisfies Record<DevCommand, Command>,
};
