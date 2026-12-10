import { CritterName } from "@server/types";
import type { Entity } from "../Entity";
import type { Critter, CritterContext } from ".";

export const fireflies = {
  create: (entity: Entity): Critter => {
    const base = entity.y + entity.displayHeight / 2;
    const emitter = entity.scene.add
      .particles(entity.x, base - 8, "firefly", {
        tint: 0xe2ff78,
        blendMode: Phaser.BlendModes.ADD,
        alpha: { values: [0, 0.9, 0.15, 1, 0], interpolation: "linear" },
        speed: { min: 2, max: 6 },
        angle: { min: 0, max: 360 },
        accelerationX: { min: -4, max: 4 },
        accelerationY: { min: -4, max: 3 },
        lifespan: { min: 3000, max: 5200 },
        frequency: 1100,
        quantity: 1,
        maxAliveParticles: 3,
        emitting: false,
        emitZone: {
          type: "random",
          source: new Phaser.Geom.Ellipse(0, 0, 40, 22),
          quantity: 1,
        },
      })
      .setDepth(Number.MAX_SAFE_INTEGER);

    return {
      kind: CritterName.FIREFLIES,
      tick: ({ visible, active }: CritterContext) => {
        if (visible && !emitter.active) emitter.resume().setVisible(true);
        else if (!visible && emitter.active) emitter.pause().setVisible(false);

        if (active && !emitter.emitting) emitter.start();
        else if (!active && emitter.emitting) emitter.stop();
      },
      frame: () => {},
      destroy: () => emitter.destroy(),
    };
  },
};
