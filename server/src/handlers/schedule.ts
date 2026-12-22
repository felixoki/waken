import { Server } from "socket.io";
import { World } from "../World";
import {
  ANCHOR,
  Condition,
  EntityConfig,
  EntityName,
  Event,
  Mood,
  Placement,
  Position,
} from "../types";
import { conditions } from "../story/conditions.js";
import { configs } from "../configs/index.js";
import { timetable } from "../story/schedule.js";
import { handlers } from ".";
import { CROWD_MIN, DAY } from "../globals.js";

export const schedule = {
  apply: (world: World, io: Server): boolean => {
    const time = world.getTime();
    const clock = {
      phase: time.phase,
      progress: time.current / DAY,
      day: time.days,
    };
    const context = handlers.story.world(world);
    const passes = (when: Condition | undefined) =>
      conditions.passes(when, context);
    const dreamer = schedule.dreamer(world);
    let pending = false;

    for (const entity of world.entities.all) {
      const entry = configs.schedules[entity.name];
      if (!entry || !entity.anchor) continue;

      const sleepless = world.economy.getMood(entity.name) === Mood.SLEEPLESS;
      const placement = timetable.place(
        entry,
        clock,
        entity.name,
        sleepless || entity.name === dreamer,
        passes,
      );
      const key = schedule.key(placement);

      if (entity.placement === key) continue;

      if (entity.isLocked) {
        pending = true;
        continue;
      }

      entity.placement = key;
      schedule.move(entity, schedule.target(placement, entity, world), io, world);
    }

    schedule.dreams(world, io, dreamer);
    schedule.crowd(world, io);

    return pending;
  },

  dreamer: (world: World): EntityName | null => {
    const dreamer = handlers.village.dreamer(world);
    const busy = world.entities.all.some(
      (entity) =>
        entity.restless && entity.isLocked && entity.name !== dreamer,
    );

    return busy ? null : dreamer;
  },

  dreams: (world: World, io: Server, dreamer: EntityName | null) => {
    for (const entity of world.entities.all) {
      if (!configs.schedules[entity.name] || !entity.anchor) continue;
      if (entity.isLocked) continue;

      const restless = entity.name === dreamer && entity.placement === ANCHOR;
      if (!!entity.restless === restless) continue;

      entity.restless = restless;
      if (restless) entity.dreamt = world.getTime().days;
      handlers.broadcast.entity(
        io,
        world,
        Event.ENTITY_RESTLESS,
        { id: entity.id, restless },
        entity.map,
        world.chunks.getChunkByEntity(entity.id),
      );
    }
  },

  crowd: (world: World, io: Server) => {
    const all = world.entities.all;

    for (const entity of all) {
      if (entity.name !== EntityName.PEOPLE) continue;

      let out = 0;
      for (const other of all)
        if (
          configs.schedules[other.name] &&
          other.anchor &&
          !other.away &&
          other.map === entity.map
        )
          out++;

      const running = out >= CROWD_MIN;
      if (!!entity.running === running) continue;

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
  },

  key: (placement: Placement): string =>
    "spot" in placement ? placement.spot : "away" in placement ? "away" : ANCHOR,

  target: (
    placement: Placement,
    entity: EntityConfig,
    world: World,
  ): Position | null => {
    if ("away" in placement) return null;
    if ("spot" in placement)
      return world.spots.get(placement.spot) ?? entity.anchor ?? null;

    return entity.anchor ?? null;
  },

  move: (
    entity: EntityConfig,
    target: Position | null,
    io: Server,
    world: World,
  ) => {
    if (!entity.away) {
      const chunk = world.chunks.getChunkByEntity(entity.id);

      world.chunks.removeEntity(entity.id);
      handlers.broadcast.entity(
        io,
        world,
        Event.ENTITY_LEAVE,
        entity.id,
        entity.map,
        chunk,
      );
    }

    entity.away = !target;
    if (!target) return;

    entity.map = target.map;
    entity.x = target.x;
    entity.y = target.y;

    world.chunks.registerEntity(entity.id, entity.map, entity.x, entity.y);
    handlers.broadcast.entity(
      io,
      world,
      Event.ENTITY_ARRIVE,
      entity,
      entity.map,
      world.chunks.toChunkKey(entity.map, entity.x, entity.y),
    );
  },
};
