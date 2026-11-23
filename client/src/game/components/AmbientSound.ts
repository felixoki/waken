import { AmbientSoundConfig, ComponentName } from "@server/types";
import { CROSSFADE_DURATION } from "@server/globals";
import { Component } from "./Component";
import { Entity } from "../Entity";

export class AmbientSoundComponent extends Component {
  private static loops = new Set<AmbientSoundComponent>();

  name = ComponentName.AMBIENT_SOUND;

  static tick(): void {
    for (const loop of AmbientSoundComponent.loops) loop._spatial();
  }

  private entity: Entity;
  private config: AmbientSoundConfig;
  private timer?: Phaser.Time.TimerEvent;
  private sound: Phaser.Sound.WebAudioSound | null = null;
  private gain = { value: 0 };

  constructor(entity: Entity, config: AmbientSoundConfig) {
    super();
    this.entity = entity;
    this.config = config;
  }

  attach(): void {
    if (this.config.loop) {
      if (!this.config.running) this._start();
      return;
    }

    this._schedule();
  }

  setRunning(running: boolean): void {
    if (!this.config.loop || !this.config.running) return;
    if (running) this._start();
    else this._stop();
  }

  private _start(): void {
    const scene = this.entity.scene;
    scene.tweens.killTweensOf(this.gain);

    if (!this.sound) {
      this.sound = scene.managers.sound.play.loop(this.config.name, {
        position: { x: this.entity.x, y: this.entity.y },
        persist: true,
        scatter: true,
        rate: this.config.rate,
      });

      if (!this.sound) return;
      AmbientSoundComponent.loops.add(this);
    }

    scene.tweens.add({
      targets: this.gain,
      value: 1,
      duration: CROSSFADE_DURATION,
    });
  }

  private _stop(): void {
    if (!this.sound) return;

    const scene = this.entity.scene;
    scene.tweens.killTweensOf(this.gain);
    scene.tweens.add({
      targets: this.gain,
      value: 0,
      duration: CROSSFADE_DURATION,
      onComplete: () => this._release(),
    });
  }

  private _release(): void {
    AmbientSoundComponent.loops.delete(this);
    this.sound?.stop();
    this.sound?.destroy();
    this.sound = null;
  }

  update(): void {}

  private _spatial(): void {
    if (!this.sound) return;

    const { volume, pan } = this.entity.scene.managers.sound.spatial(
      this.config.name,
      { x: this.entity.x, y: this.entity.y },
    );

    this.sound.setVolume(volume * this.gain.value);
    this.sound.setPan(pan);
  }

  detach(): void {
    this.timer?.destroy();
    this.timer = undefined;
    this.entity.scene?.tweens.killTweensOf(this.gain);
    this._release();
  }

  private _schedule(): void {
    if (!this.config.interval) return;

    const [min, max] = this.config.interval;
    const delay = min + Math.random() * (max - min);

    this.timer = this.entity.scene.time.delayedCall(delay, () => {
      if (!this.entity.scene) return;

      this.entity.scene.managers.sound.play.sfx(this.config.name, {
        position: { x: this.entity.x, y: this.entity.y },
        rate: this.config.rate
          ? this.config.rate * (0.95 + Math.random() * 0.1)
          : undefined,
      });

      this._schedule();
    });
  }
}
