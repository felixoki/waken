import { Direction } from "./directions";

export interface AnimationConfig {
  frameCount: number;
  frameRate: number;
  repeat: number;
  from?: number;
  airborne?: [number, number];
  impact?: number | Record<Direction, number>;
  hold?: [number, number];
}
