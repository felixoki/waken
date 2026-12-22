import {
  BehaviorName,
  Input,
  PaceBehaviorConfig,
  Stuck,
  Waypoint,
} from "@server/types";
import { Behavior } from "./Behavior";
import { Entity } from "../Entity";
import { handlers } from "../handlers";
import { PATH_ARRIVAL } from "@server/globals";

export class PaceBehavior extends Behavior {
  private center: Waypoint | null = null;
  private radius: number;
  private pause: [number, number];
  private path: Waypoint[] = [];
  private side = 1;
  private wait = 0;
  private stuck: Stuck = {
    lastPosition: { x: 0, y: 0 },
    lastCheck: 0,
    interval: 200,
  };

  public name = BehaviorName.PACE;

  constructor(config?: PaceBehaviorConfig) {
    super();

    this.radius = config?.radius ?? 32;
    this.pause = config?.pause ?? [80, 450];
    this.repeat = true;
  }

  update(entity: Entity): Partial<Input> {
    if (!this.center) this.center = entity.anchor ?? { x: entity.x, y: entity.y };

    if (this.wait > 0) {
      this.wait -= entity.scene.game.loop.delta;
      return this._stand(entity);
    }

    const now = entity.scene.time.now;

    if (!this.path.length) {
      if (!entity.scene.tileManager) return this._stand(entity);

      this.path = handlers.path.plan(entity, this._end(entity), false) ?? [];
      this.stuck.lastPosition = { x: Infinity, y: Infinity };
      this.stuck.lastCheck = now;
    }

    const input = handlers.path.stuck(entity, this.stuck, now, 4)
      ? null
      : handlers.path.follow(entity, this.path, PATH_ARRIVAL, false);
    if (input) return input;

    this._turn();
    return this._stand(entity);
  }

  reset(): void {
    this.path = [];
    this.wait = 0;
  }

  private _turn(): void {
    const [min, max] = this.pause;

    this.path = [];
    this.side = -this.side;
    this.wait = min + Math.random() * (max - min);
  }

  private _stand(entity: Entity): Partial<Input> {
    return { facing: entity.facing, moving: [], isRunning: false };
  }

  private _end(entity: Entity): Waypoint {
    const { x, y } = this.center!;
    const reach = (dx: number, dy: number) =>
      handlers.path.straight(entity, this.center!, dx, dy, this.radius);

    const left = reach(-1, 0);
    const right = reach(1, 0);
    const up = reach(0, -1);
    const down = reach(0, 1);

    if (left + right >= up + down)
      return { x: x + (this.side > 0 ? right : -left), y };

    return { x, y: y + (this.side > 0 ? down : -up) };
  }
}
