import { ComponentName, Direction, EyesConfig } from "@server/types";
import { Component } from "./Component";
import { Entity } from "../Entity";

const INTERVAL = 70;
const JITTER = 1.5;

export class EyesComponent extends Component {
  name = ComponentName.EYES;

  private embers: Phaser.GameObjects.Particles.ParticleEmitter;
  private timer = 0;
  private turn = 0;

  constructor(
    private entity: Entity,
    private config: EyesConfig,
  ) {
    super();

    this.embers = entity.scene.add.particles(0, 0, "particle_square", {
      tint: config.tints,
      alpha: { start: 0.9, end: 0 },
      scale: { start: 0.07, end: 0.01 },
      speedX: { min: -6, max: 6 },
      speedY: { min: -24, max: -8 },
      rotate: { min: 0, max: 360 },
      lifespan: { min: 500, max: 1100 },
      blendMode: "ADD",
      emitting: false,
    });
  }

  update(): void {
    const { entity, config } = this;

    this.timer += entity.scene.game.loop.delta;
    if (this.timer < INTERVAL) return;
    this.timer = 0;

    const points = config.points[entity.facing];
    const point = points[this.turn++ % points.length];
    if (!point) return;

    this.embers.setDepth(
      entity.depth + (entity.facing === Direction.UP ? -1 : 1),
    );
    this.embers.emitParticleAt(
      entity.x + point.x + (Math.random() * 2 - 1) * JITTER,
      entity.y + point.y + (Math.random() * 2 - 1) * JITTER,
      1,
    );
  }

  detach(): void {
    this.embers.stop();
    this.entity.scene.time.delayedCall(1200, () => this.embers.destroy());
  }
}
