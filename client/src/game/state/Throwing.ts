import {
  ComponentName,
  Direction,
  ProjectileName,
  SoundName,
  StateName,
} from "@server/types";
import { DamageType } from "@server/types/damage";
import { State } from "./State";
import { Entity } from "../Entity";
import { AnimationComponent } from "../components/Animation";
import { configs } from "@server/configs";
import {
  DURATION_THROWING,
  SPEED_RUNNING,
  THROW_FRAME,
  THROW_FRAMES_TOTAL,
  ROCK_ARC_HEIGHT,
  ROCK_FLIGHT_DURATION,
  ROCK_HITBOX_SIZE,
  ROCK_HITBOX_DURATION,
  ROCK_MAX_THROW_RANGE,
  ROCK_INACCURACY_SCALE,
} from "@server/globals";
import { Hitbox } from "../Hitbox";
import { handlers } from "../handlers";
import { vfx } from "../vfx";
import { Scene } from "../scenes/Scene";

const ROCK_SPAWN_OFFSET: Record<Direction, { x: number; y: number }> = {
  [Direction.DOWN]: { x: 0, y: -16 },
  [Direction.UP]: { x: 0, y: 32 },
  [Direction.LEFT]: { x: 0, y: -16 },
  [Direction.RIGHT]: { x: 0, y: -16 },
};

const PROJECTILES: Record<
  ProjectileName,
  {
    texture: string;
    splash: (scene: Scene, x: number, y: number) => void;
    throw: SoundName;
    impact: SoundName;
  }
> = {
  [ProjectileName.ROCK]: {
    texture: "troll_throwing_rock",
    splash: vfx.emitters.dust,
    throw: SoundName.THROW,
    impact: SoundName.ROCK_IMPACT,
  },
  [ProjectileName.MUD]: {
    texture: "bog_troll_mud",
    splash: vfx.emitters.mud,
    throw: SoundName.THROW,
    impact: SoundName.ROCK_IMPACT,
  },
};

export class Throwing implements State {
  private timer: Phaser.Time.TimerEvent | null = null;
  private launchTimer: Phaser.Time.TimerEvent | null = null;
  public name: StateName = StateName.THROWING;

  enter(entity: Entity): void {
    entity.setState(this.name);
    entity.isLocked = true;

    const anim = entity.getComponent<AnimationComponent>(
      ComponentName.ANIMATION,
    );
    anim?.play(this.name, entity.facing);

    const delay = (THROW_FRAME / THROW_FRAMES_TOTAL) * DURATION_THROWING;

    this.launchTimer = entity.scene.time.delayedCall(delay, () => {
      this._launchRock(entity);
    });

    this.timer = entity.scene.time.delayedCall(DURATION_THROWING, () => {
      this.exit(entity);
    });
  }

  private _aim(
    entity: Entity,
  ): { player: { x: number; y: number; id: string }; distance: number } | null {
    const id = entity.target?.id;
    const target = id ? entity.scene.managers.players.get(id) : undefined;

    if (!target || target.map !== entity.map || target.state === StateName.DEAD)
      return handlers.player.nearest(entity);

    return {
      player: target,
      distance: Phaser.Math.Distance.Between(
        entity.x,
        entity.y,
        target.x,
        target.y,
      ),
    };
  }

  private _launchRock(entity: Entity): void {
    if (!entity.scene) return;

    const nearest = this._aim(entity);
    if (!nearest) return;

    const player = entity.scene.managers.players.get(nearest.player.id);
    const flightSeconds = ROCK_FLIGHT_DURATION / 1000;
    const distance = nearest.distance;

    let targetX = nearest.player.x;
    let targetY = nearest.player.y;

    if (player?.moving?.length) {
      const anticipation = 1 - distance / ROCK_MAX_THROW_RANGE;
      const vel = handlers.direction.getDiagonalDirectionVector(player.moving);

      targetX += vel.x * SPEED_RUNNING * flightSeconds * anticipation;
      targetY += vel.y * SPEED_RUNNING * flightSeconds * anticipation;
    }

    const scatter = distance * ROCK_INACCURACY_SCALE;
    const scatterAngle = Math.random() * Math.PI * 2;

    targetX += Math.cos(scatterAngle) * scatter * Math.random();
    targetY += Math.sin(scatterAngle) * scatter * Math.random();

    const offset = ROCK_SPAWN_OFFSET[entity.facing] ?? { x: 0, y: 0 };
    const startX = entity.x + offset.x;
    const startY = entity.y + offset.y;
    const attack = configs.entities[entity.name]?.attacks?.find(
      (attack) => attack.state === StateName.THROWING,
    );
    const throwDamage = attack?.damage;
    const projectile = PROJECTILES[attack?.projectile ?? ProjectileName.ROCK];

    const rock = entity.scene.add.image(startX, startY, projectile.texture);
    entity.scene.managers.sound.play.sfx(projectile.throw, {
      position: { x: startX, y: startY },
    });
    rock.setDepth(1000 + startY);

    entity.scene.tweens.add({
      targets: rock,
      x: targetX,
      duration: ROCK_FLIGHT_DURATION,
      ease: "Linear",

      onUpdate: (tween) => {
        const progress = tween.progress;
        const arc = Math.sin(progress * Math.PI) * ROCK_ARC_HEIGHT;

        rock.y = Phaser.Math.Linear(startY, targetY, progress) - arc;
        rock.setDepth(1000 + rock.y);
      },

      onComplete: () => {
        rock.destroy();
        if (!entity.scene) return;
        projectile.splash(entity.scene, targetX, targetY);
        entity.scene.managers.sound.play.sfx(projectile.impact, {
          position: { x: targetX, y: targetY },
        });

        new Hitbox(
          entity.scene,
          targetX,
          targetY,
          ROCK_HITBOX_SIZE,
          ROCK_HITBOX_SIZE,
          entity.id,
          {
            name: null as any,
            damage: throwDamage ?? { type: DamageType.PHYSICAL, amount: 60 },
            knockback: 80,
            range: 0,
            duration: ROCK_HITBOX_DURATION,
          },
        );
      },
    });
  }

  update(_entity: Entity): void {}

  exit(entity: Entity): void {
    if (this.timer) {
      this.timer.destroy();
      this.timer = null;
    }

    if (this.launchTimer) {
      this.launchTimer.destroy();
      this.launchTimer = null;
    }

    entity.isLocked = false;

    const reset = entity.states?.get(StateName.IDLE);
    if (reset) reset.enter(entity);
  }
}
