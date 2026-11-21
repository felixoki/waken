import {
  BehaviorName,
  Event,
  FleeBehaviorConfig,
  Input,
  Stuck,
  Waypoint,
} from "@server/types";
import { Behavior } from "./Behavior";
import { Entity } from "../Entity";
import { handlers } from "../handlers";
import { PATH_ARRIVAL } from "@server/globals";

export class FleeBehavior extends Behavior {
  private targetId: string = "";
  private path: Waypoint[] = [];
  private exit: Waypoint | null = null;
  private stuck: Stuck = {
    lastPosition: { x: 0, y: 0 },
    lastCheck: 0,
    interval: 200,
  };
  private attempts: number = 0;
  private origin: Waypoint = { x: 0, y: 0 };
  private resume: number = 0;
  private flying: boolean = false;
  private threat: Waypoint | null = null;

  public name = BehaviorName.FLEE;
  public chance: number;

  constructor(config?: FleeBehaviorConfig) {
    super();
    this.chance = config?.chance ?? 1;
    this.repeat = config?.repeat ?? false;
    this.flying = config?.flying ?? false;
  }

  private _move(): Partial<Input> {
    return this.flying ? { isFlying: true } : { isRunning: true };
  }

  start(targetId: string): void {
    this.targetId = targetId;
    this.threat = null;
    this.completed = false;
    this.path = [];
    this.exit = null;
    this.attempts = 0;
    this.resume = 0;
  }

  update(entity: Entity): Partial<Input> {
    if (!entity.scene.tileManager) return {};

    const map = entity.scene.tileManager.map;
    const mapW = map.widthInPixels;
    const mapH = map.heightInPixels;
    const now = entity.scene.time.now;

    if (now < this.resume) return { facing: entity.facing, moving: [] };

    if (!this.exit) {
      const exit = this._getExitPoint(entity, mapW, mapH);

      if (!exit) {
        this._despawn(entity);
        return {};
      }

      this.exit = exit;
      this.path = [];
      this.origin = { x: entity.x, y: entity.y };
      this.stuck.lastPosition = { x: entity.x, y: entity.y };
      this.stuck.lastCheck = now;
    }

    if (this.flying) return this._flyToExit(entity, mapW, mapH);

    if (this.exit && !this.path.length) {
      this.path = handlers.path.plan(entity, this.exit, false) ?? [];

      if (!this.path.length) return this._retry(entity, now);
    }

    if (this.path.length && handlers.path.stuck(entity, this.stuck, now, 4))
      return this._retry(entity, now);

    if (this.path.length) {
      if (
        Math.hypot(entity.x - this.origin.x, entity.y - this.origin.y) >
        map.tileWidth
      )
        this.attempts = 0;

      const input = handlers.path.follow(entity, this.path, PATH_ARRIVAL, true);

      if (!input) {
        this._despawn(entity);
        return {};
      }

      return { ...input, ...this._move() };
    }

    return { facing: entity.facing, moving: [], ...this._move() };
  }

  reset(): void {
    this.path = [];
    this.exit = null;
    this.targetId = "";
    this.threat = null;
    this.attempts = 0;
    this.resume = 0;
  }

  private _retry(entity: Entity, now: number): Partial<Input> {
    this.attempts++;
    this.path = [];
    this.exit = null;

    if (this.attempts > 3) {
      if (!entity.scene.cameras.main.worldView.contains(entity.x, entity.y)) {
        this._despawn(entity);
        return {};
      }

      this.attempts = 1;
      this.resume = now + 1000;
    }

    return { facing: entity.facing, moving: [], ...this._move() };
  }

  private _flyToExit(
    entity: Entity,
    width: number,
    height: number,
  ): Partial<Input> {
    const exit = this.exit!;

    const distance = Phaser.Math.Distance.Between(
      entity.x,
      entity.y,
      exit.x,
      exit.y,
    );

    const margin = 16;
    const offMap =
      entity.x <= margin ||
      entity.y <= margin ||
      entity.x >= width - margin ||
      entity.y >= height - margin;

    if (distance < 8 || offMap) {
      this._despawn(entity);
      return {};
    }

    const angle = Phaser.Math.Angle.Between(
      entity.x,
      entity.y,
      exit.x,
      exit.y,
    );
    const facing = handlers.direction.fromAngle(angle, entity.facing);

    return { facing, moving: [facing], ...this._move() };
  }

  private _getExitPoint(
    entity: Entity,
    width: number,
    height: number,
  ): Waypoint | null {
    const player = entity.scene.managers.players.get(this.targetId);
    if (player && player.map === entity.map)
      this.threat = { x: player.x, y: player.y };
    if (!this.threat) return null;

    let dx = entity.x - this.threat.x;
    let dy = entity.y - this.threat.y;

    if (this.attempts > 0) {
      const jitter = (Math.random() - 0.5) * Math.PI * 0.5;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const angle = Math.atan2(dy, dx) + jitter;

      dx = Math.cos(angle) * len;
      dy = Math.sin(angle) * len;
    }

    const margin = 8;

    if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0
        ? { x: width - margin, y: entity.y }
        : { x: margin, y: entity.y };
    }

    return dy > 0
      ? { x: entity.x, y: height - margin }
      : { x: entity.x, y: margin };
  }

  private _despawn(entity: Entity): void {
    this.completed = true;

    entity.scene.game.events.emit(Event.ENTITY_FLEE, entity.id);
  }
}
