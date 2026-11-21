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
      this.sound = this.entity.scene.managers.sound.play.loop(
        this.config.name,
        {
          position: { x: this.entity.x, y: this.entity.y },
          persist: true,
          scatter: true,
        },
      );

      this.entity.scene.tweens.add({
        targets: this.gain,
        value: 1,
        duration: CROSSFADE_DURATION,
      });

      if (this.sound) AmbientSoundComponent.loops.add(this);

      return;
    }
    
    this._schedule();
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
    AmbientSoundComponent.loops.delete(this);
    this.timer?.destroy();
    this.timer = undefined;
    this.entity.scene?.tweens.killTweensOf(this.gain);
    this.sound?.stop();
    this.sound?.destroy();
    this.sound = null;
  }

  private _schedule(): void {
    if (!this.config.interval) return;

    const [min, max] = this.config.interval;
    const delay = min + Math.random() * (max - min);

    this.timer = this.entity.scene.time.delayedCall(delay, () => {
      if (!this.entity.scene) return;

      this.entity.scene.managers.sound.play.sfx(this.config.name, {
        position: { x: this.entity.x, y: this.entity.y },
      });

      this._schedule();
    });
  }
}
