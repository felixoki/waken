import { Item } from './components';
import { Direction } from './directions';
import { FishName } from './entities';
import { Slot } from './hotbar';
import { MapName } from './maps';
import { SpellName } from './spells';
import { Effect } from './effects.js';
import { PlayerStory } from './story';

export interface SleepState {
  bed: string;
  isAsleep: boolean;
  max?: { health: number; mana: number };
}

export type SavedEffect = Pick<Effect, "name" | "ownerId" | "absorb"> & {
  remaining: number;
};

export type SavedPlayer = Pick<
  PlayerConfig,
  | "map"
  | "facing"
  | "spells"
  | "inventory"
  | "hotbar"
  | "robe"
  | "active"
  | "records"
  | "story"
  | "mana"
  | "isDead"
> & { effects: SavedEffect[] };

export interface PlayerConfig {
  id: string;
  name: string;
  socketId: string;
  map: MapName;
  x: number;
  y: number;
  facing: Direction;
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  isAuthority: boolean;
  isHidden?: boolean;
  isDead: boolean;
  locked?: string;
  sleep?: SleepState;
  spells: SpellName[];
  inventory: (Item | null)[];
  hotbar: (Slot | null)[];
  robe: (Item | null)[];
  active: number;
  effects?: Effect[];
  records?: Partial<Record<FishName, number>>;
  story: PlayerStory;
}

export type RemotePlayer = Pick<
  PlayerConfig,
  | "id"
  | "name"
  | "map"
  | "x"
  | "y"
  | "facing"
  | "health"
  | "maxHealth"
  | "mana"
  | "maxMana"
  | "isAuthority"
  | "robe"
  | "hotbar"
  | "effects"
  | "sleep"
>;
