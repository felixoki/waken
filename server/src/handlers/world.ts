import { save } from "../db/save.js";
import { load } from "../db/load.js";
import { World } from "../World.js";
import {
  EntityConfig,
  EntityName,
  MapName,
  WeatherName,
} from "../types/index.js";
import { MapLoader } from "../loaders/Map.js";
import { configs } from "../configs/index.js";
import { handlers } from "./index.js";
import { converter } from "../story/converter.js";

const REREAD = new Set<EntityName>([EntityName.ZONE, EntityName.LIGHT]);

export const world = {
  restore: async (id: string, world: World): Promise<boolean> => {
    const state = await load.world(id);

    if (state?.entities?.length) {
      state.entities = state.entities.filter(
        (entity: EntityConfig) =>
          !!configs.maps[entity.map] &&
          !configs.maps[entity.map].isInstanced &&
          !REREAD.has(entity.name),
      );

      const loader = new MapLoader();
      const now = state.time ? converter.clock(state.time) : 0;

      for (const [name, config] of Object.entries(configs.maps)) {
        if (config.isInstanced || !config.json) continue;

        const tilemap = loader.load(config.json);
        state.entities.push(
          ...loader
            .parseEntities(name as MapName, tilemap)
            .filter((entity) => REREAD.has(entity.name)),
        );
      }

      state.entities.forEach((entity: EntityConfig) => {
        if (
          configs.entities[entity.name]?.dialogue ||
          configs.schedules[entity.name]
        )
          entity.anchor ??= { map: entity.map, x: entity.x, y: entity.y };

        entity.tame = handlers.taming.native(entity);
        handlers.taming.rebase(entity, now);
        entity.crop = handlers.farming.rebase(entity, now);
        entity.isLocked = false;
        entity.lockedBy = undefined;

        world.entities.add(entity.id, entity);
        if (!entity.away)
          world.chunks.registerEntity(entity.id, entity.map, entity.x, entity.y);
        if (handlers.item.decays(entity)) {
          entity.droppedAt = Math.min(entity.droppedAt ?? now, now);
          world.dropped.add(entity.id);
        }
      });

      state.entities.forEach((entity: EntityConfig) => {
        if (entity.parent)
          world.entities.spawners.get(entity.parent)?.children.add(entity.id);
      });
    }

    if (state?.time) world.setTime(state.time);

    if (state?.relics) world.relics.hydrate(state.relics);

    if (state?.story) world.story.hydrate(state.story);

    if (state?.economy) world.economy.hydrate(state.economy);

    if (Object.values(WeatherName).includes(state?.weather?.current)) {
      world.weather.current = state.weather.current;
      world.weather.remaining = state.weather.remaining ?? 0;
      world.weather.lightning = state.weather.lightning ?? 0;
    }

    return !!state?.entities?.length;
  },

  save: async (id: string, world: World): Promise<void> => {
    await save.world(id, {
      entities: world.entities.all.filter(
        (entity) => !configs.maps[entity.map]?.isInstanced,
      ),
      chunks: {},
      time: world.getTime(),
      relics: world.relics.snapshot((playerId) => {
        const holder = world.players.get(playerId);
        return !holder || !configs.maps[holder.map].isInstanced;
      }),
      story: world.story.snapshot(),
      economy: world.economy.state(),
      weather: {
        current: world.weather.current,
        remaining: world.weather.remaining,
        lightning: world.weather.lightning,
      },
    });

    await Promise.all(
      world.players.all
        .filter((player) => !configs.maps[player.map].isInstanced)
        .map((player) =>
          save.player(id, handlers.player.snapshot(player, Date.now())),
        ),
    );
  },
};
