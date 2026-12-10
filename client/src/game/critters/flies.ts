import { CritterName } from "@server/types";
import type { Entity } from "../Entity";
import type { Critter, CritterContext } from ".";

export const flies = {
  create: (entity: Entity): Critter => {
    const base = entity.y + entity.displayHeight / 2;
    const emitter = entity.scene.add
      .particles(entity.x, base - 10, "fly", {
        alpha: { values: [0, 1, 1, 0], interpolation: "linear" },
        speed: { min: 3, max: 9 },
        angle: { min: 0, max: 360 },
        accelerationX: { min: -14, max: 14 },
        accelerationY: { min: -10, max: 10 },
        lifespan: { min: 1400, max: 2600 },
        frequency: 380,
        quantity: 1,
        maxAliveParticles: 5,
        emitZone: {
          type: "random",
          source: new Phaser.Geom.Ellipse(0, 0, 40, 24),
          quantity: 1,
        },
      })
      .setDepth(entity.depth + 0.01);

    return {
      kind: CritterName.FLIES,
      tick: ({ visible }: CritterContext) => {
        if (visible && !emitter.active) emitter.resume().setVisible(true);
        else if (!visible && emitter.active) emitter.pause().setVisible(false);
      },
      frame: () => {},
      destroy: () => emitter.destroy(),
    };
  },
};
