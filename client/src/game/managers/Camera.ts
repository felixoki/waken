import { GAME_HEIGHT, GAME_WIDTH } from "@server/globals";
import { Entity } from "../Entity";
import { Scene } from "../scenes/Scene";

export class CameraManager {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private scene: Scene;
  private resize?: (size: Phaser.Structs.Size) => void;
  private base = 0;

  constructor(scene: Scene) {
    this.scene = scene;
    this.camera = scene.cameras.main;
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

  getWorldPoint(x: number, y: number): Phaser.Math.Vector2 {
    return this.camera.getWorldPoint(x, y);
  }

  getScreenPosition(
    x: number,
    y: number,
    entity: Entity,
  ): { x: number; y: number } {
    return {
      x: this.camera.centerX + (x - entity.x) * this.camera.zoom,
      y: this.camera.centerY + (y - entity.y) * this.camera.zoom,
    };
  }

  destroy(): void {
    if (this.resize) this.scene.scale.off("resize", this.resize);
    this.resize = undefined;
  }
}
