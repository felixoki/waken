import { ComponentName, Event, StorageConfig } from "@server/types";
import { Component } from "./Component";
import { Entity } from "../Entity";
import { RANGE_INTERACTING } from "@server/globals";
import EventBus from "../EventBus";

export class StorageComponent extends Component {
  private entity: Entity;
  private slots: number;
  public readonly sound: StorageConfig["sound"];
  private range = RANGE_INTERACTING;

  public name = ComponentName.STORAGE;

  close(): void {
    EventBus.emit(Event.STORAGE_CLOSE, this.entity.id);
  }

  constructor(entity: Entity, config: StorageConfig) {
    super();
    this.entity = entity;
    this.slots = config.slots;
    this.sound = config.sound;
  }

  attach(): void {
    this.entity.on("pointed", this._open, this);
    this.entity.scene.game.events.on(Event.STORAGE_CLOSE, this._close, this);
    this.entity.scene.game.events.on(
      Event.STORAGE_CONFIRM,
      this._confirm,
      this,
    );
  }

  update(): void {}

  check(): void {
    const player = this.entity.scene.managers.players.player;
    if (!player) return;

    const distance = Phaser.Math.Distance.Between(
      this.entity.x,
      this.entity.y,
      player.x,
      player.y,
    );

    if (distance > this.range)
      EventBus.emit(Event.STORAGE_CLOSE, this.entity.id);
  }

  detach(): void {
    const manager = this.entity.scene.managers.entities;
    if (manager.storage === this) manager.storage = null;

    this.entity.off("pointed", this._open, this);
    this.entity.scene.game.events.off(Event.STORAGE_CLOSE, this._close, this);
    this.entity.scene.game.events.off(
      Event.STORAGE_CONFIRM,
      this._confirm,
      this,
    );
  }

  private _open(): void {
    if (this.entity.scene.managers.entities.storage || this.entity.isLocked)
      return;

    const player = this.entity.scene.managers.players.player;
    if (!player) return;

    const distance = Phaser.Math.Distance.Between(
      this.entity.x,
      this.entity.y,
      player.x,
      player.y,
    );

    if (distance > this.range) return;

    this.entity.scene.game.events.emit(Event.STORAGE_OPEN, {
      entityId: this.entity.id,
      slots: this.slots,
    });
  }

  private _confirm(entityId: string): void {
    const manager = this.entity.scene.managers.entities;
    if (entityId !== this.entity.id || manager.storage === this) return;
    manager.storage = this;

    if (this.sound)
      this.entity.scene.managers.sound.play.sfx(this.sound.open, {
        position: { x: this.entity.x, y: this.entity.y },
      });

    const animKey = `${this.entity.name}_tex_anim`;
    if (this.entity.scene.anims.exists(animKey)) this.entity.play(animKey);
  }

  private _close(entityId: string): void {
    if (entityId !== this.entity.id) return;

    const manager = this.entity.scene.managers.entities;
    const wasActive = manager.storage === this;
    if (wasActive) manager.storage = null;

    if (wasActive && this.sound)
      this.entity.scene.managers.sound.play.sfx(this.sound.close, {
        position: { x: this.entity.x, y: this.entity.y },
      });

    const animKey = `${this.entity.name}_tex_anim`;

    if (this.entity.scene.anims.exists(animKey))
      this.entity.playReverse(animKey);
  }
}
