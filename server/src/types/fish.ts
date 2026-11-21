import { EntityName, FishName, Rarity } from "./entities.js";

export interface FishTrophy {
  minWeight: number;
  item: EntityName;
}

export interface FishDifficulty {
  speed: number;
  erratic: number;
  bar: number;
  drain: number;
}

export interface FishSwim {
  row: number;
  frames: number;
  ms: number;
}

export interface FishConfig {
  rarity: Rarity;
  encounter: number;
  weight: { min: number; max: number; skew: number };
  difficulty: FishDifficulty;
  trophy: FishTrophy;
  meat?: number;
  swim: FishSwim;
}

export enum FishingPhase {
  CHARGING = "charging",
  CASTING = "casting",
  WAITING = "waiting",
  BITE = "bite",
  REELING = "reeling",
  CATCHING = "catching",
}

export enum FishingLine {
  HANGING = "hanging",
  FLYING = "flying",
  FLOATING = "floating",
  BITE = "bite",
  TAUT = "taut",
}

export interface LineShape {
  x: number;
  y: number;
  slack: number;
  sway: number;
}

export interface Hooked {
  name: FishName;
  weight: number;
  percentile: number;
}

export interface FishingSync {
  id: string;
  phase: FishingPhase;
  x?: number;
  y?: number;
  fish?: Hooked;
}

export interface Reel extends Hooked {
  difficulty: FishDifficulty;
  barPos: number;
  barVel: number;
  fishPos: number;
  fishDir: number;
  dartUntil: number;
  meter: number;
}

export enum ReelOutcome {
  FIGHTING = "fighting",
  LANDED = "landed",
  ESCAPED = "escaped",
}

export interface FishCatch {
  name: EntityName;
  x: number;
  y: number;
  originX: number;
  originY: number;
  weight?: number;
}
