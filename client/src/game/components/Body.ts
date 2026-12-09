import { BodyConfig, ComponentName, Direction } from "@server/types";
import { Entity } from "../Entity";
import { Component } from "./Component";

export class BodyComponent extends Component {
  private entity: Entity;
  private config: BodyConfig;
  private base: { config: BodyConfig; frame: { width: number; height: number } } | null = null;
  private frame = { width: 0, height: 0 };
  private applied: { width: number; height: number; facing: Direction | null } = {
    width: 0,
    height: 0,
    facing: null,
  };

  public name: ComponentName = ComponentName.BODY;

  constructor(entity: Entity, config: BodyConfig) {
    super();

    this.entity = entity;
    this.config = config;
  }

  attach(): void {
    const collides = this.config.collides ?? true;
    const useStaticBody = this.config.static && collides;

    this.entity.scene.physics.add.existing(this.entity, useStaticBody);

    if (useStaticBody) {
      const body = this.entity.body as Phaser.Physics.Arcade.StaticBody;

      body.setSize(this.config.width, this.config.height);
      body.setOffset(this.config.offsetX, this.config.offsetY);

      this.entity.isStatic = true;

      return;
    }

    const body = this.entity.body as Phaser.Physics.Arcade.Body;
    this.frame = { width: this.entity.frame.width, height: this.entity.frame.height };

    body.setSize(this.config.width, this.config.height);
    body.setOffset(this.config.offsetX, this.config.offsetY);
    body.setImmovable(this.config.immovable || false);
    body.pushable = this.config.pushable || false;

    const group = collides
      ? this.entity.scene.physicsManager.groups.entities
      : this.entity.scene.physicsManager.groups.overlaps;

    group.add(this.entity);

    if (this.config.static) this.entity.isStatic = true;
  }

  update(): void {
    if (this.entity.isStatic || !this.frame.width) return;

    const body = this.entity.body as Phaser.Physics.Arcade.Body | null;
    const { width, height } = this.entity.frame;
    const { facing } = this.entity;
    const { applied } = this;
    if (
      !body ||
      (width === applied.width &&
        height === applied.height &&
        facing === applied.facing)
    )
      return;

    const shape = this.config.facing?.[facing] ?? this.config;
    if (this.config.facing) body.setSize(shape.width, shape.height, false);

    this.applied = { width, height, facing };
    body.setOffset(
      shape.offsetX + (width - this.frame.width) / 2,
      shape.offsetY + (height - this.frame.height) / 2,
    );
  }

  reshape(
    config: BodyConfig | null,
    frame?: { width: number; height: number },
  ): void {
    const body = this.entity.body as Phaser.Physics.Arcade.Body | null;
    if (!body || this.entity.isStatic) return;

    this.base ??= { config: this.config, frame: this.frame };
    const next = config && frame ? { config, frame } : this.base;

    this.config = next.config;
    this.frame = next.frame;
    this.applied = { width: 0, height: 0, facing: null };
    body.setSize(this.config.width, this.config.height, false);
    this.update();
  }

  detach(): void {}
}
