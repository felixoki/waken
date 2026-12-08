import { ComponentName, EntityName, StateName } from "@server/types";
import { configs } from "@server/configs";
import { State } from "./State";
import { AnimationComponent } from "../components/Animation";
import { handlers } from "../handlers";
import { DURATION_LIFT, HEIGHT_FLYING, SPEED_FLYING } from "@server/globals";
import { Entity } from "../Entity";
import { SkinComponent } from "../components/Skin";

export class Flying implements State {
  private tween: Phaser.Tweens.Tween | null = null;
  private baseOriginY: number = 0;
  private baseOffsetY: number = 0;

  public name = StateName.FLYING;

  enter(entity: Entity): void {
    entity.setState(this.name);

    const anim = entity.getComponent<AnimationComponent>(
      ComponentName.ANIMATION,
    );
    anim?.play(this.name, entity.facing);

    const skin = entity.getComponent<SkinComponent>(ComponentName.SKIN)?.skin;
    const flight = configs.entities[(skin ?? entity.name) as EntityName]?.flight;
    if (flight)
      entity.scene.managers.sound.play.sfx(flight, {
        position: { x: entity.x, y: entity.y },
      });

    if (this.tween) this.tween.stop();
    entity.landing?.stop();

    this.baseOriginY = entity.displayOriginY;
    this.baseOffsetY = entity.body
      ? (entity.body as Phaser.Physics.Arcade.Body).offset.y
      : 0;

    if (entity.body)
      (entity.body as Phaser.Physics.Arcade.Body).checkCollision.none = true;

    this.tween = entity.scene.tweens.add({
      targets: entity,
      z: HEIGHT_FLYING,
      duration: DURATION_LIFT,
      ease: "Sine.easeOut",

      onUpdate: () => {
        entity.displayOriginY = this.baseOriginY + entity.z;

        if (entity.body)
          (entity.body as Phaser.Physics.Arcade.Body).offset.y =
            this.baseOffsetY + entity.z;
      },
    });

    this.update(entity);
  }

  update(entity: Entity): void {
    const anim = entity.getComponent<AnimationComponent>(
      ComponentName.ANIMATION,
    );
    anim?.play(this.name, entity.facing);

    handlers.move.getVelocity(entity, SPEED_FLYING * entity.speed);
  }

  exit(entity: Entity): void {
    if (this.tween) {
      this.tween.stop();
      this.tween = null;
    }

    if (entity.body) {
      const body = entity.body as Phaser.Physics.Arcade.Body;
      body.checkCollision.none = false;
      if (!entity.knockback) body.setVelocity(0, 0);
    }

    const baseOriginY = this.baseOriginY;
    const baseOffsetY = this.baseOffsetY;

    const place = () => {
      entity.displayOriginY = baseOriginY + entity.z;
      if (entity.body)
        (entity.body as Phaser.Physics.Arcade.Body).offset.y =
          baseOffsetY + entity.z;
    };

    const settle = () => {
      entity.z = 0;
      place();
      entity.landing = undefined;
    };

    if (entity.z <= 0) {
      settle();
      return;
    }

    entity.landing = entity.scene.tweens.add({
      targets: entity,
      z: 0,
      duration: DURATION_LIFT,
      ease: "Sine.easeIn",
      onUpdate: place,
      onComplete: settle,
      onStop: settle,
    });
  }
}
