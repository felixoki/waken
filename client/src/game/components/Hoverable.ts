import { ComponentName, PipelineName } from "@server/types";
import { RANGE_PICKUP } from "@server/globals";
import { Component } from "./Component";
import { Entity } from "../Entity";
import { OutlinePipeline } from "../pipelines/Outline";

export class HoverableComponent extends Component {
  private static hovered?: HoverableComponent;
  private static outline?: OutlinePipeline;

  private entity: Entity;
  private outlined = false;

  public name = ComponentName.HOVERABLE;

  static tick(): void {
    HoverableComponent.hovered?._sync();
  }

  constructor(entity: Entity) {
    super();

    this.entity = entity;
  }

  attach(): void {
    this.entity.on("pointerover", this._hover, this);
    this.entity.on("pointerout", this._unhover, this);
  }

  update(): void {}

  detach(): void {
    this.entity.off("pointerover", this._hover, this);
    this.entity.off("pointerout", this._unhover, this);
    if (HoverableComponent.hovered === this) HoverableComponent.hovered = undefined;
    this._outline(false);
  }

  private _hover(): void {
    HoverableComponent.hovered = this;
    this._sync();
  }

  private _unhover(): void {
    if (HoverableComponent.hovered === this) HoverableComponent.hovered = undefined;
    this._outline(false);
  }

  private _sync(): void {
    this._outline(this._inReach());
  }

  private _inReach(): boolean {
    if (!this.entity.hasComponent(ComponentName.PICKABLE)) return true;

    const player = this.entity.scene.managers.players.player;
    if (!player) return false;

    const dx = this.entity.x - player.x;
    const dy = this.entity.y - player.y;
    return dx * dx + dy * dy <= RANGE_PICKUP * RANGE_PICKUP;
  }

  private _outline(on: boolean): void {
    if (on === this.outlined) return;
    this.outlined = on;

    const entity = this.entity;
    const outline = HoverableComponent._pipeline(entity);
    if (!outline) return;

    const index = entity.postPipelines.indexOf(outline);

    if (!on) {
      if (index !== -1) entity.postPipelines.splice(index, 1);
      entity.hasPostPipeline = entity.postPipelines.length > 0;
      return;
    }

    if (index === -1) entity.postPipelines.push(outline);
    outline.gameObject = entity;
    outline.thickness = 2;
    entity.hasPostPipeline = true;
  }

  private static _pipeline(entity: Entity): OutlinePipeline | undefined {
    if (HoverableComponent.outline) return HoverableComponent.outline;

    const renderer = entity.scene.game.renderer;
    if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;

    const outline = renderer.pipelines.getPostPipeline(PipelineName.OUTLINE);
    if (!(outline instanceof OutlinePipeline)) return;

    HoverableComponent.outline = outline;
    return outline;
  }
}
