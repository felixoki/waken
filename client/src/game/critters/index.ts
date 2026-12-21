import { ComponentName, CritterName, MapName, TimePhase } from "@server/types";
import { configs } from "@server/configs";
import type { Entity } from "../Entity";
import type { GrowableComponent } from "../components/Growable";
import { location } from "../handlers/location";

export interface Critter {
  kind: CritterName;
  reach?: number;
  tick(context: CritterContext): void;
  frame(delta: number): void;
  ready?(): boolean;
  flush?(left?: boolean): void;
  destroy(): void;
}

export interface CritterContext {
  view: Phaser.Geom.Rectangle;
  visible: boolean;
  active: boolean;
  nearest: (x: number, y: number) => { x: number; y: number; distance: number };
}

const MARGIN = 32;

const DIURNAL = new Set([
  CritterName.BIRDS,
  CritterName.BUTTERFLIES,
  CritterName.BEES,
  CritterName.GNATS,
]);
const NOCTURNAL = new Set([CritterName.MOTHS, CritterName.FIREFLIES]);

const SALTS: Record<CritterName, number> = {
  [CritterName.FLIES]: 1,
  [CritterName.FROG]: 2,
  [CritterName.BIRDS]: 5,
  [CritterName.BUTTERFLIES]: 6,
  [CritterName.MOTHS]: 7,
  [CritterName.FIREFLIES]: 8,
  [CritterName.BEES]: 9,
  [CritterName.GNATS]: 10,
};

export const critter = {
  roll: (id: string, salt: number): number => {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    return ((h >>> 0) % 10000) / 10000;
  },

  hosted: (entity: Entity, kind: CritterName): boolean => {
    const scene = entity.scene;
    const map = configs.maps[scene.scene.key as MapName];
    const biome = location.band(scene.bands, Math.floor(entity.y / 16))?.biome;
    const outdoors = !scene.bands.length && map && !map.isIndoor && !map.isInstanced;
    const chances = biome
      ? configs.critters.biomes[biome]
      : outdoors
        ? configs.critters.outdoors
        : undefined;

    const chance = chances?.[kind] ?? 0;
    return chance > 0 && critter.roll(entity.id, SALTS[kind]) < chance;
  },

  active: (entity: Entity, kind: CritterName): boolean => {
    const crop = entity.getComponent<GrowableComponent>(ComponentName.GROWABLE);
    if (crop && !crop.isBlooming()) return false;

    const { daycycle, weather } = entity.scene.managers;
    const diurnal = DIURNAL.has(kind);
    if (!diurnal && !NOCTURNAL.has(kind)) return true;
    if (weather.raining) return false;

    const phase = daycycle.phase;
    const day = phase === TimePhase.DAWN || phase === TimePhase.DAY || phase === null;
    return diurnal === day;
  },

  visible: (view: Phaser.Geom.Rectangle, x: number, y: number, reach = 0): boolean =>
    x > view.x - MARGIN - reach &&
    x < view.right + MARGIN + reach &&
    y > view.y - MARGIN - reach &&
    y < view.bottom + MARGIN + reach,
};
