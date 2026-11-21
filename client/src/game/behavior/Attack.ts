import {
  AttackBehaviorConfig,
  BehaviorName,
  Input,
  SpellName,
  StandoffConfig,
  StateName,
  Stuck,
  Waypoint,
} from "@server/types";
import { Behavior } from "./Behavior";
import { Entity } from "../Entity";
import { handlers } from "../handlers";
import { configs } from "@server/configs";
import { LINE_INTERVAL, PATH_ARRIVAL } from "@server/globals";

export class AttackBehavior extends Behavior {
  public target: { id: string; lastPosition: Waypoint | null } = {
    id: "",
    lastPosition: null,
  };
  private path: Waypoint[] = [];
  private recalculation = { last: 0, interval: 300 };
  private lostSightTime: number = 0;
  private lostSightThreshold: number = 3000;
  private lastAttackTime: number = 0;
  private frustrationThreshold: number = 3000;
  private cooldowns = new Map<StateName | SpellName, number>();
  private spacing: number;
  private recovery: number;
  private evasive: boolean;
  private standoff: StandoffConfig | null;
  private wary = { active: false, warned: false, patience: 0 };
  public alert = { active: false, time: 0, duration: 800 };
  private line = { at: 0, clear: true };
  private mend = { at: 0, needed: false };
  private stuck: Stuck = {
    lastPosition: { x: 0, y: 0 },
    lastCheck: 0,
    interval: 200,
  };

  public name = BehaviorName.ATTACK;

  constructor(config?: AttackBehaviorConfig) {
    super();
    this.repeat = true;
    this.spacing = config?.spacing ?? 0;
    this.recovery = config?.recovery ?? 0;
    this.evasive = config?.evasive ?? false;
    this.standoff = config?.standoff ?? null;
  }

  start(targetId: string, provoked: boolean): void {
    this.target.id = targetId;
    this.line = { at: 0, clear: true };
    this.completed = false;
    this.path = [];
    this.target.lastPosition = null;
    this.lostSightTime = 0;
    this.recalculation.last = 0;
    this.lastAttackTime = 0;
    this.cooldowns.clear();
    this.alert.active = false;
    this.wary = {
      active: !!this.standoff && !provoked,
      warned: false,
      patience: 0,
    };
  }

  provoke(): void {
    this.wary.active = false;
  }

  update(entity: Entity): Partial<Input> {
    if (entity.isLocked) return {};

    const canRun = !!entity.states?.has(StateName.RUNNING);

    const target = entity.scene.managers.players.get(this.target.id);

    if (!target || target.state === StateName.DEAD)
      return handlers.behavior.lookAround(entity, this);

    if (!this.target.lastPosition)
      this.target.lastPosition = { x: target.x, y: target.y };

    const now = entity.scene.time.now;

    const canSee = handlers.vision.canSee(
      entity.scene,
      entity,
      target,
      600,
      Math.PI / 2,
    );

    if (this.wary.active && this.standoff) {
      const input = this.hold(entity, target, canSee, this.standoff);
      if (input) return input;
    }

    if (canSee) {
      this.target.lastPosition = { x: target.x, y: target.y };
      this.lostSightTime = 0;

      const canWarn = entity.states?.has(StateName.WARNING);

      if (canWarn && !this.standoff) {
        const hasWarned = this.cooldowns.has(StateName.WARNING);

        if (!hasWarned) {
          this.cooldowns.set(StateName.WARNING, now + 1800);
          const angle = Phaser.Math.Angle.Between(
            entity.x,
            entity.y,
            target.x,
            target.y,
          );
          return {
            facing: handlers.direction.fromAngle(angle),
            moving: [],
            isRunning: false,
            state: StateName.WARNING,
          };
        }

        if (now < (this.cooldowns.get(StateName.WARNING) ?? 0))
          return { moving: [], isRunning: false };
      }

      const distance = Phaser.Math.Distance.Between(
        entity.x,
        entity.y,
        target.x,
        target.y,
      );

      const definition = configs.entities[entity.name];
      const attacks = definition?.attacks;

      if (!attacks?.length) {
        this.completed = true;
        return {};
      }

      const frustrated = now - this.lastAttackTime > this.frustrationThreshold;

      const angle = Phaser.Math.Angle.Between(
        entity.x,
        entity.y,
        target.x,
        target.y,
      );
      const facing = handlers.direction.fromAngle(angle);

      const recovering = now - this.lastAttackTime < this.recovery;
      let spell: SpellName | null = null;
      let cooldown = 0;
      let ready = 0;

      for (const config of attacks) {
        if (config.state === StateName.WARNING) continue;

        const range = config.range ?? 40;
        const minRange = frustrated ? 0 : (config.minRange ?? 0);
        const key = config.spell ?? config.state;

        if (distance < minRange || distance > range) continue;
        if (now < (this.cooldowns.get(key) ?? 0)) continue;

        if (config.mend) {
          if (now - this.mend.at > LINE_INTERVAL) {
            this.mend.at = now;
            this.mend.needed = handlers.combat.wounded(entity);
          }

          if (!this.mend.needed) continue;
        }

        if (config.spell) {
          if (config.opener) {
            if (this.cooldowns.has(key)) continue;

            spell = config.spell;
            cooldown = config.cooldown ?? 1000;
            break;
          }

          if (recovering) continue;

          ready++;
          if (Math.random() * ready < 1) {
            spell = config.spell;
            cooldown = config.cooldown ?? 1000;
          }
          continue;
        }

        if (config.weapon) {
          const weapon = configs.weapons[config.weapon];
          const offset = handlers.direction.getDirectionalOffset(facing, 24);

          const hitboxX = entity.x + offset.x;
          const hitboxY = entity.y + offset.y;
          const halfW = (weapon.hitbox?.width || 16) / 2;
          const halfH = (weapon.hitbox?.height || 16) / 2;

          const body = target.body as Phaser.Physics.Arcade.Body;
          const padX = body ? body.halfWidth : 8;
          const padY = body ? body.halfHeight : 8;

          const within =
            target.x >= hitboxX - halfW - padX &&
            target.x <= hitboxX + halfW + padX &&
            target.y >= hitboxY - halfH - padY &&
            target.y <= hitboxY + halfH + padY;

          if (!within) continue;
        }

        this.lastAttackTime = now;
        this.cooldowns.set(key, now + (config.cooldown ?? 1000));

        return {
          facing,
          moving: [],
          isRunning: false,
          state: config.state,
          target: { x: target.x, y: target.y, id: target.id },
        };
      }

      if (spell) {
        this.lastAttackTime = now;
        this.cooldowns.set(spell, now + cooldown);

        return {
          facing,
          moving: [],
          isRunning: false,
          state: StateName.CASTING,
          spell,
          target: { x: target.x, y: target.y },
        };
      }

      if (this.evasive) {
        if (!recovering) return { facing, moving: [], isRunning: false };

        const away = handlers.direction.fromAngle(angle + Math.PI);

        return { facing: away, moving: [away], isRunning: canRun };
      }

      const reach = Math.max(
        0,
        ...attacks
          .filter((config) => config.state !== StateName.WARNING)
          .map((config) => config.range ?? 40),
      );

      if (this.spacing && distance <= Math.min(this.spacing, reach))
        return { facing, moving: [], isRunning: false };

      if (now - this.line.at > LINE_INTERVAL) {
        this.line.at = now;
        this.line.clear = handlers.path.direct(entity, target);
      }

      const stuck = handlers.path.stuck(entity, this.stuck, now, 2);
      const blocked =
        !this.line.clear &&
        !this.path.length &&
        now - this.recalculation.last > this.recalculation.interval;

      if (stuck || blocked) {
        this.recalculation.last = now;
        this.path =
          handlers.path.plan(entity, handlers.path.position(target), true) ??
          [];
      }

      if (this.path.length) {
        const input = handlers.path.follow(entity, this.path, PATH_ARRIVAL, canRun);
        if (input) return input;
      }

      if (!this.line.clear) return { facing, moving: [], isRunning: false };

      const chaseAngle = Phaser.Math.Angle.Between(
        entity.x,
        entity.y,
        target.x,
        target.y,
      );
      const direction = handlers.direction.fromAngle(
        chaseAngle,
        entity.facing,
      );

      return {
        facing: direction,
        moving: [direction],
        isRunning: canRun,
      };
    }

    this.lostSightTime += entity.scene.game.loop.delta;

    if (this.evasive) {
      if (this.lostSightTime > this.lostSightThreshold) this.completed = true;

      return { facing: entity.facing, moving: [], isRunning: false };
    }

    if (this.lostSightTime > this.lostSightThreshold) {
      this.completed = true;

      handlers.behavior.search(entity, this.target.lastPosition);

      return {
        facing: entity.facing,
        moving: [],
        isRunning: false,
      };
    }

    if (this.target.lastPosition) {
      if (
        !this.path.length &&
        now - this.recalculation.last > this.recalculation.interval
      ) {
        this.recalculation.last = now;

        this.path =
          handlers.path.plan(entity, this.target.lastPosition, true) ?? [];
      }

      if (this.path.length && handlers.path.stuck(entity, this.stuck, now, 2))
        this.path = [];

      if (this.path.length) {
        const input = handlers.path.follow(entity, this.path, PATH_ARRIVAL, canRun);

        if (!input) {
          this.completed = true;
          handlers.behavior.search(entity, this.target.lastPosition);
          return { facing: entity.facing, moving: [], isRunning: false };
        }

        return input;
      }
    }

    return { facing: entity.facing, moving: [], isRunning: false };
  }

  reset(): void {
    this.target.id = "";
    this.path = [];
    this.target.lastPosition = null;
    this.lostSightTime = 0;
    this.recalculation.last = 0;
    this.lastAttackTime = 0;
    this.cooldowns.clear();
    this.alert.active = false;
    this.wary.active = false;
  }

  private hold(
    entity: Entity,
    target: Entity,
    canSee: boolean,
    standoff: StandoffConfig,
  ): Partial<Input> | null {
    const distance = Phaser.Math.Distance.Between(
      entity.x,
      entity.y,
      target.x,
      target.y,
    );

    const angle = Phaser.Math.Angle.Between(
      entity.x,
      entity.y,
      target.x,
      target.y,
    );
    const facing = handlers.direction.fromAngle(angle);

    if (canSee) this.lostSightTime = 0;
    else this.lostSightTime += entity.scene.game.loop.delta;

    if (
      distance > standoff.leave ||
      this.lostSightTime > this.lostSightThreshold
    ) {
      this.wary.active = false;
      this.completed = true;
      return { facing: entity.facing, moving: [], isRunning: false };
    }

    if (!canSee) return { facing, moving: [], isRunning: false };

    if (distance < standoff.charge || this.wary.patience > standoff.patience) {
      this.wary.active = false;
      return null;
    }

    if (distance < standoff.warn) {
      if (!this.wary.warned) {
        this.wary.warned = true;
        return {
          facing,
          moving: [],
          isRunning: false,
          state: StateName.WARNING,
        };
      }

      this.wary.patience += entity.scene.game.loop.delta;
    }

    return { facing, moving: [], isRunning: false };
  }
}
