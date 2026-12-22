import { ComponentName, Event, NoticeKind } from "@server/types";
import { RANGE_INTERACTING } from "@server/globals";
import { Component } from "./Component";
import { Entity } from "../Entity";
import EventBus from "../EventBus";

export class ClockComponent extends Component {
  private entity: Entity;

  public name = ComponentName.CLOCK;

  constructor(entity: Entity) {
    super();

    this.entity = entity;
  }

  attach(): void {
    this.entity.on("pointed", this._tell, this);
  }

  update(): void {}

  detach(): void {
    this.entity.off("pointed", this._tell, this);
  }

  private _tell(): void {
    const { players, daycycle } = this.entity.scene.managers;
    const player = players.player;
    if (!player || !daycycle.phase) return;

    const distance = Phaser.Math.Distance.Between(
      this.entity.x,
      this.entity.y,
      player.x,
      player.y,
    );

    if (distance > RANGE_INTERACTING) return;

    EventBus.emit(Event.NOTIFY, {
      kind: NoticeKind.TIME,
      phase: daycycle.phase,
      minutes: daycycle.minutes,
    });
  }
}
