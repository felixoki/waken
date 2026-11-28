import { GAME_HEIGHT, GAME_WIDTH } from "@server/globals";
import { Event } from "@server/types";
import { Entity } from "../Entity";
import { Scene } from "../scenes/Scene";
import EventBus from "../EventBus";

export type CameraView = { x: number; y: number; zoom: number };

const view: CameraView = { x: NaN, y: NaN, zoom: NaN };

export class CameraManager {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private scene: Scene;
  private resize?: (size: Phaser.Structs.Size) => void;
  private base = 0;

  constructor(scene: Scene) {
    this.scene = scene;
    this.camera = scene.cameras.main;
    scene.game.events.on(Phaser.Core.Events.POST_RENDER, this._broadcast, this);
  }

  private _broadcast(): void {
    if (!this.scene.sys.isActive()) return;

    const player = this.scene.managers.players.player;
    if (!player || player.map !== this.scene.scene.key) return;

    const { worldView, zoom } = this.camera;
    if (view.x === worldView.x && view.y === worldView.y && view.zoom === zoom)
      return;

    view.x = worldView.x;
    view.y = worldView.y;
    view.zoom = zoom;
    EventBus.emit(Event.CAMERA_VIEW, view);
  }

  follow(target: Entity): void {
    this.camera.startFollow(target, false);
  }

  dash(lerp = 0.16, duration = 260): void {
    this.camera.setLerp(lerp, lerp);
    this.scene.time.delayedCall(duration, () => this.camera.setLerp(1, 1));
  }

  fade(out: boolean, duration: number, done: () => void): void {
    const callback = (_: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      if (progress === 1) done();
    };

    if (out) this.camera.fadeOut(duration, 0, 0, 0, callback);
    else this.camera.fadeIn(duration, 0, 0, 0, callback);
  }

  focus(x: number, y: number): void {
    this.camera.stopFollow();
    if (!this.base) this.base = this.camera.zoom;
    this.setZoom(this.base + 1);
    this.camera.centerOn(x, y);
  }

  release(target: Entity): void {
    if (this.base) this.setZoom(this.base);
    this.base = 0;
    this.follow(target);
    this.camera.centerOn(target.x, target.y);
  }

  shake(duration = 120, intensity = 0.005): void {
    this.camera.shake(duration, intensity, true);
  }

  setZoom(zoom: number): void {
    this.camera.setZoom(zoom);
  }

  fitZoom(): void {
    const calc = (w: number, h: number) =>
      Math.max(1, Math.round(Math.min(w / GAME_WIDTH, h / GAME_HEIGHT)));

    this.setZoom(calc(this.scene.scale.width, this.scene.scale.height));

    if (this.resize) this.scene.scale.off("resize", this.resize);

    this.resize = (size: Phaser.Structs.Size) => {
      this.setZoom(calc(size.width, size.height));
    };

    this.scene.scale.on("resize", this.resize);
  }

  toScreen(x: number, y: number, out: { x: number; y: number }): void {
    const { worldView, zoom } = this.camera;
    out.x = (x - worldView.x) * zoom;
    out.y = (y - worldView.y) * zoom;
  }

  getWorldPoint(
    x: number,
    y: number,
    out?: Phaser.Math.Vector2,
  ): Phaser.Math.Vector2 {
    return this.camera.getWorldPoint(x, y, out);
  }

  destroy(): void {
    this.scene.game.events.off(
      Phaser.Core.Events.POST_RENDER,
      this._broadcast,
      this,
    );
    if (this.resize) this.scene.scale.off("resize", this.resize);
    this.resize = undefined;
  }
}
