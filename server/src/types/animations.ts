import { Direction } from "./directions";
import { StateName } from "./states";

export interface AnimationConfig {
  frameCount: number;
  frameRate: number;
  repeat: number;
  from?: number;
  airborne?: [number, number];
  impact?: number | Record<Direction, number>;
  hold?: [number, number];
}

export interface Outfit {
  skin: string;
  animations: Partial<Record<StateName, AnimationConfig>>;
}
