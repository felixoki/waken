import { MapName } from "./maps";
import { StateName } from "./states";

export enum BehaviorName {
  PATROL = "patrol",
  ATTACK = "attack",
  DEFEND = "defend",
  STAY = "stay",
  AMBLE = "amble",
  WANDER = "wander",
  FLEE = "flee",
  SEARCH = "search",
  FOLLOW = "follow",
  AMBUSH = "ambush",
  PACE = "pace",
}

export interface AmbushBehaviorConfig {
  radius?: number;
  scan?: { interval: number };
}

export interface PatrolBehaviorConfig {
  radius?: number;
  scan?: { interval: number };
  idle?: { duration: number };
  vision?: number;
  fov?: number;
  repeat?: boolean;
}

export interface AmbleBehaviorConfig {
  radius?: number;
  idle?: { range: [number, number] };
  repeat?: boolean;
}

export interface PaceBehaviorConfig {
  radius?: number;
  pause?: [number, number];
}

export interface WanderBehaviorConfig {
  radius?: number;
  scan?: { interval: number };
  idle?: { range: [number, number] };
  vision?: number;
  fov?: number;
  repeat?: boolean;
}

export interface FleeBehaviorConfig {
  chance?: number;
  flying?: boolean;
  repeat?: boolean;
}

export interface DefendBehaviorConfig {
  vision?: number;
  fov?: number;
  repeat?: boolean;
}

export interface StandoffConfig {
  warn: number;
  charge: number;
  patience: number;
  leave: number;
}

export interface StayBehaviorConfig {
  state: StateName;
  map: MapName;
}

export interface AttackBehaviorConfig {
  spacing?: number;
  recovery?: number;
  evasive?: boolean;
  standoff?: StandoffConfig;
}

export type BehaviorConfig =
  | { name: BehaviorName.PATROL; config?: PatrolBehaviorConfig }
  | { name: BehaviorName.AMBUSH; config?: AmbushBehaviorConfig }
  | { name: BehaviorName.ATTACK; config?: AttackBehaviorConfig }
  | { name: BehaviorName.DEFEND; config?: DefendBehaviorConfig }
  | { name: BehaviorName.STAY; config?: StayBehaviorConfig }
  | { name: BehaviorName.AMBLE; config?: AmbleBehaviorConfig }
  | { name: BehaviorName.PACE; config?: PaceBehaviorConfig }
  | { name: BehaviorName.WANDER; config?: WanderBehaviorConfig }
  | { name: BehaviorName.FLEE; config?: FleeBehaviorConfig }
  | { name: BehaviorName.SEARCH }
  | { name: BehaviorName.FOLLOW };

export interface BehaviorInput {
  targetX: number;
  targetY: number;
}
