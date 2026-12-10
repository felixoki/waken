import { CritterName } from "@server/types";
import {
  CRITTER_HOP,
  CRITTER_HOP_DURATION,
  CRITTER_HOP_LIFT,
  CRITTER_HOP_PAUSE,
  CRITTER_SCARE,
} from "@server/globals";
import type { Entity } from "../Entity";
import { handlers } from "../handlers";
import { critter, type Critter, type CritterContext } from ".";

const SIT = 0;
const LEAP = 1;
const LAND = 2;

export const frog = {
  create: (entity: Entity): Critter => {
    const scene = entity.scene;
    const side = critter.roll(entity.id, 3) < 0.5 ? -1 : 1;
    const home = {
      x: Math.round(entity.x + side * (7 + critter.roll(entity.id, 4) * 5)),
      y: Math.round(entity.y + entity.displayHeight / 2 + 1),
    };
    const sprite = scene.add
      .sprite(home.x, home.y, "frog", SIT)
      .setOrigin(0.5, 1)
      .setFlipX(side < 0);

    let hopping = false;
    let hidden = false;
    let tween: Phaser.Tweens.Tween | null = null;
    let pause: Phaser.Time.TimerEvent | null = null;

    const depth = () => sprite.setDepth(1000 + sprite.y - 4);

    const reset = () => {
      if (!hidden && sprite.x === home.x && sprite.y === home.y) return;
      hidden = false;
      sprite.setPosition(home.x, home.y).setFrame(SIT).setVisible(true);
      depth();
    };

    const hide = () => {
      sprite.setVisible(false);
      hidden = true;
      hopping = false;
    };

    const plunge = (x: number, y: number): boolean => {
      if (!scene.water || handlers.water.at(scene.water, x, y - 2) <= 0) return false;
      handlers.water.splash(scene.water, scene, x, y - 2, 5, 3, 0.25, 1000 + y);
      hide();
      return true;
    };

    const hop = (heading: number) => {
      const angle = heading + (Math.random() - 0.5) * 0.8;
      const reach = CRITTER_HOP[0] + Math.random() * (CRITTER_HOP[1] - CRITTER_HOP[0]);
      const start = { x: sprite.x, y: sprite.y };
      const end = {
        x: Math.round(start.x + Math.cos(angle) * reach),
        y: Math.round(start.y + Math.sin(angle) * reach * 0.7),
      };
      const progress = { t: 0 };

      hopping = true;
      sprite.setFrame(LEAP).setFlipX(end.x < start.x);

      tween = scene.tweens.add({
        targets: progress,
        t: 1,
        duration: CRITTER_HOP_DURATION,
        onUpdate: () => {
          const { t } = progress;
          sprite.setPosition(
            Math.round(start.x + (end.x - start.x) * t),
            Math.round(
              start.y + (end.y - start.y) * t - Math.sin(Math.PI * t) * CRITTER_HOP_LIFT,
            ),
          );
          depth();
        },
        onComplete: () => {
          if (plunge(end.x, end.y)) return;
          sprite.setFrame(LAND);
          pause = scene.time.delayedCall(CRITTER_HOP_PAUSE, () => {
            if (critter.visible(scene.cameras.main.worldView, sprite.x, sprite.y))
              return hop(heading);
            hide();
          });
        },
      });
    };

    depth();

    return {
      kind: CritterName.FROG,
      tick: ({ view, visible, nearest }: CritterContext) => {
        if (hopping) return;
        if (!visible && !critter.visible(view, sprite.x, sprite.y)) return reset();
        if (hidden) return;

        const threat = nearest(sprite.x, sprite.y - 4);
        if (threat.distance < CRITTER_SCARE)
          hop(Math.atan2(sprite.y - 4 - threat.y, sprite.x - threat.x));
      },
      frame: () => {},
      destroy: () => {
        tween?.remove();
        pause?.remove();
        sprite.destroy();
      },
    };
  },
};
