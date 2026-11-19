import { ComponentName, SoundName, StateName } from "@server/types";
import { State } from "./State";
import { Entity } from "../Entity";
import { AnimationComponent } from "../components/Animation";
import { DURATION_DASHING, SPEED_DASHING } from "@server/globals";
import { handlers } from "../handlers";

export class Dashing implements State {
  private timer: Phaser.Time.TimerEvent | null = null;
  public name = StateName.DASHING;

  enter(entity: Entity): void {
    entity.setState(this.name);
    entity.isLocked = true;

    const anim = entity.getComponent<AnimationComponent>(
      ComponentName.ANIMATION,
    );
    anim?.play(this.name, entity.facing);

    handlers.combat.recover(entity);
    handlers.move.getVelocity(entity, SPEED_DASHING * entity.speed);
    entity.scene.managers.sound.play.sfx(SoundName.DASH, {
      position: { x: entity.x, y: entity.y },
    });

    this.timer = entity.scene.time.delayedCall(DURATION_DASHING, () => {
      this.exit(entity);
    });
  }

  update(_entity: Entity): void {}

  exit(entity: Entity): void {
    if (this.timer) {
      this.timer.destroy();
      this.timer = null;
    }

    if (!entity.body) return;

    (entity.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    entity.isLocked = false;

    const reset = entity.states?.get(StateName.IDLE);
    if (reset) reset.enter(entity);
  }
}
