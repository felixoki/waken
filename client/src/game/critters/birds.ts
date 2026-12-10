import { CritterName } from "@server/types";
import { CRITTER_FLOCK_FPS, CRITTER_FLOCK_SCARE, AIR_DEPTH } from "@server/globals";
import type { Entity } from "../Entity";
import { critter, type Critter, type CritterContext } from ".";

const TAKES = 3;
const FRAMES = 16;
const ORIGIN = { x: 15 / 72, y: 14 / 32 };

const animation = (scene: Phaser.Scene, take: number): string => {
  const key = `bird_flight_${take}`;
  if (scene.anims.exists(key)) return key;

  scene.anims.create({
    key,
    frames: scene.anims.generateFrameNumbers("bird", {
      frames: Array.from({ length: FRAMES }, (_, i) => take + i * TAKES),
    }),
    frameRate: CRITTER_FLOCK_FPS,
  });
  return key;
};

export const birds = {
  create: (entity: Entity): Critter => {
    const scene = entity.scene;
    const canopy = { x: entity.x, y: entity.y - entity.displayHeight * 0.15 };
    const trunk = { x: entity.x, y: entity.y + 12 };

    let perched = true;
    let ready = false;

    const flush = (left: boolean) => {
      if (!perched) return;
      perched = false;

      const take = Math.floor(critter.roll(entity.id, 10) * TAKES);
      const bird = scene.add
        .sprite(
          Math.round(canopy.x + (Math.random() - 0.5) * 16),
          Math.round(canopy.y + (Math.random() - 0.5) * 10),
          "bird",
        )
        .setOrigin(left ? 1 - ORIGIN.x : ORIGIN.x, ORIGIN.y)
        .setFlipX(left)
        .setDepth(AIR_DEPTH);
      bird.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => bird.destroy());
      bird.play(animation(scene, take));
    };

    return {
      kind: CritterName.BIRDS,
      tick: ({ visible, active, nearest }: CritterContext) => {
        if (!visible) {
          perched = true;
          ready = false;
          return;
        }

        ready = perched && active;
        if (!ready) return;

        const threat = nearest(trunk.x, trunk.y);
        if (threat.distance < CRITTER_FLOCK_SCARE) flush(threat.x > trunk.x);
      },
      frame: () => {},
      ready: () => ready,
      flush: (left?: boolean) => flush(left ?? Math.random() < 0.5),
      destroy: () => {},
    };
  },
};
