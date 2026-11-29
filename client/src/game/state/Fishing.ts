import {
  ComponentName,
  Direction,
  Event,
  FishName,
  FishingPhase,
  FishingSync,
  Hooked,
  NoticeKind,
  Reel,
  ReelOutcome,
  SoundName,
  StateName,
  Warning,
} from "@server/types";
import {
  DURATION_FISHING_WAIT_MIN,
  DURATION_FISHING_WAIT_MAX,
  DURATION_FISHING_WINDOW,
  FISHING_ARC_HEIGHT,
  FISHING_ARC_DURATION,
  FISHING_CAST_MIN_TILES,
  FISHING_CAST_MAX_TILES,
  DURATION_FISHING_CHARGE,
  DURATION_FISHING_FLIGHT,
  DURATION_FISHING_FLIGHT_PER_TILE,
  FISHING_FLIGHT_ARC_PER_TILE,
  FISHING_SPLASH_FORCE,
  FISHING_DEPTH_LIFT,
  FISHING_THROW_FRAMES,
  FISHING_WINDUP_FRAME,
  FISHING_WINDUP_FRAMERATE,
  FISHING_RELEASE_FRAME,
  FISHING_THROW_FRAMERATE,
  TILE_SIZE,
} from "@server/globals";
import { configs } from "@server/configs";
import { State } from "./State";
import { Entity } from "../Entity";
import { AnimationComponent } from "../components/Animation";
import { Player } from "../Player";
import type { Scene } from "../scenes/Scene";
import { handlers } from "../handlers";
import EventBus from "../EventBus";

export class Fishing implements State {
  public name = StateName.FISHING;

  private phase: FishingPhase = FishingPhase.CASTING;
  private facing: Direction = Direction.DOWN;
  private prevPointerdown = false;
  private bobberX = 0;
  private bobberY = 0;
  private bobber = { x: 0, y: 0 };
  private chargeStart = 0;
  private line: Phaser.GameObjects.Graphics | null = null;
  private flight: Phaser.Tweens.Tween | null = null;
  private onThrowUpdate:
    | ((
        anim: Phaser.Animations.Animation,
        frame: Phaser.Animations.AnimationFrame,
      ) => void)
    | null = null;
  private waitTimer: Phaser.Time.TimerEvent | null = null;
  private biteTimer: Phaser.Time.TimerEvent | null = null;
  private stepTimer: Phaser.Time.TimerEvent | null = null;
  private onCatchComplete:
    | ((anim: Phaser.Animations.Animation) => void)
    | null = null;
  private zoneFish: FishName[] | null = null;
  private reel: Reel | null = null;
  private reelSound: Phaser.Sound.WebAudioSound | null = null;
  private anchor: { depth: number; x: number; y: number } | null = null;
  private pending: FishingSync | null = null;
  private landing: Hooked | null = null;

  enter(entity: Entity): void {
    this.pending = null;

    if (
      this._owns(entity) &&
      (!handlers.fishing.grounded(entity) ||
        !handlers.fishing.findWater(
          entity,
          entity.target ?? entity,
          FISHING_CAST_MAX_TILES * TILE_SIZE,
        ))
    ) {
      this._returnToIdle(entity);
      return;
    }

    entity.setState(this.name);
    entity.isLocked = true;

    this.phase = FishingPhase.CHARGING;
    this.facing = entity.facing;
    this.prevPointerdown = true;
    this.chargeStart = entity.scene.time.now;
    this.line = entity.scene.add.graphics();

    const width = entity.frame.realWidth;
    const height = entity.frame.realHeight;

    this._playVariant(
      entity,
      "throw",
      FISHING_THROW_FRAMES,
      FISHING_WINDUP_FRAMERATE,
      0,
      0,
      FISHING_WINDUP_FRAME,
    );
    this._anchor(entity, width, height);
  }

  private _anchor(entity: Entity, width: number, height: number): void {
    const body = entity.body as Phaser.Physics.Arcade.Body | null;

    this.anchor = {
      depth: entity.depthOffset,
      x: body?.offset.x ?? 0,
      y: body?.offset.y ?? 0,
    };

    entity.depthOffset += FISHING_DEPTH_LIFT;
    entity.setDepth(1000 + entity.y + entity.depthOffset);

    body?.setOffset(
      this.anchor.x + (entity.frame.realWidth - width) * entity.originX,
      this.anchor.y + (entity.frame.realHeight - height) * entity.originY,
    );
  }

  private _release(entity: Entity): void {
    if (!this.anchor) return;

    (entity.body as Phaser.Physics.Arcade.Body | null)?.setOffset(
      this.anchor.x,
      this.anchor.y,
    );
    entity.depthOffset = this.anchor.depth;
    entity.setDepth(1000 + entity.y + entity.depthOffset);
    this.anchor = null;
  }

  update(entity: Entity): void {
    this._drawLine(entity);

    if (this.phase === FishingPhase.CHARGING) {
      if (!entity.pointerdown && this._owns(entity)) {
        this._cast(entity);
        return;
      }

      if (entity.facing !== this.facing) {
        this.facing = entity.facing;
        this._holdVariant(
          entity,
          "throw",
          FISHING_THROW_FRAMES,
          FISHING_WINDUP_FRAME,
        );
      }
      return;
    }

    if (this.phase === FishingPhase.REELING) {
      this._updateReel(entity);
      return;
    }

    if (!this._owns(entity)) return;

    const justClicked = entity.pointerdown && !this.prevPointerdown;
    this.prevPointerdown = entity.pointerdown;

    if (!justClicked) return;

    if (this.phase === FishingPhase.WAITING) this._miss(entity);
    else if (this.phase === FishingPhase.BITE) this._hook(entity);
  }

  exit(entity: Entity): void {
    if (this.onCatchComplete && this.landing && !this._owns(entity))
      this._spawnFishArc(entity, this.landing);
    this.landing = null;

    if (this.onThrowUpdate)
      entity.off(
        Phaser.Animations.Events.ANIMATION_UPDATE,
        this.onThrowUpdate,
      );
    if (this.onCatchComplete)
      entity.off(
        Phaser.Animations.Events.ANIMATION_COMPLETE,
        this.onCatchComplete,
      );
    this._endReel(entity);
    this._clearTimers();
    this._clearLine();
    this._release(entity);
    this.pending = null;
    entity.isLocked = false;
  }

  sync(entity: Entity, data: FishingSync): void {
    if (this._owns(entity)) return;

    if (data.phase === FishingPhase.CASTING) {
      if (
        this.phase === FishingPhase.CHARGING &&
        data.x !== undefined &&
        data.y !== undefined
      )
        this._throw(entity, { x: data.x, y: data.y });
      return;
    }

    if (
      this.phase === FishingPhase.CHARGING ||
      this.phase === FishingPhase.CASTING
    ) {
      this.pending = data;
      return;
    }

    this._apply(entity, data);
  }

  private _apply(entity: Entity, data: FishingSync): void {
    if (data.phase === FishingPhase.BITE && this.phase === FishingPhase.WAITING)
      this._startBite(entity);
    else if (data.phase === FishingPhase.REELING) {
      this.phase = FishingPhase.REELING;
      this._playHook(entity);
    } else if (data.phase === FishingPhase.CATCHING)
      this._catch(entity, data.fish ?? null);
  }

  private _owns(entity: Entity): boolean {
    return entity === entity.scene.managers.players.player;
  }

  private _send(entity: Entity, data: Omit<FishingSync, "id">): void {
    entity.scene.game.events.emit(Event.FISHING_PHASE, {
      ...data,
      id: entity.id,
    });
  }

  private _castReach(entity: Entity): number {
    const t = Math.min(
      (entity.scene.time.now - this.chargeStart) / DURATION_FISHING_CHARGE,
      1,
    );
    const eased = 1 - (1 - t) * (1 - t);

    return (
      Phaser.Math.Linear(FISHING_CAST_MIN_TILES, FISHING_CAST_MAX_TILES, eased) *
      TILE_SIZE
    );
  }

  private _cast(entity: Entity): void {
    const water = handlers.fishing.findWater(
      entity,
      entity.target ?? entity,
      this._castReach(entity),
    );

    if (!water) {
      this._returnToIdle(entity);
      return;
    }

    this._send(entity, { phase: FishingPhase.CASTING, x: water.x, y: water.y });
    this._throw(entity, water);
  }

  private _throw(entity: Entity, water: { x: number; y: number }): void {
    this.phase = FishingPhase.CASTING;
    this.bobberX = water.x;
    this.bobberY = water.y;

    this._playVariant(
      entity,
      "throw",
      FISHING_THROW_FRAMES,
      FISHING_THROW_FRAMERATE,
      0,
      FISHING_WINDUP_FRAME + 1,
    );
    entity.scene.managers.sound.play.sfx(SoundName.FISHING_CAST, {
      position: { x: entity.x, y: entity.y },
    });

    const release = () => {
      entity.off(Phaser.Animations.Events.ANIMATION_UPDATE, onThrowUpdate);
      this.onThrowUpdate = null;
      this.stepTimer?.destroy();
      this.stepTimer = null;
      this._launch(entity);
    };
    const onThrowUpdate = (
      _anim: Phaser.Animations.Animation,
      frame: Phaser.Animations.AnimationFrame,
    ) => {
      if (Number(frame.frame.name) % FISHING_THROW_FRAMES < FISHING_RELEASE_FRAME)
        return;
      release();
    };

    this.onThrowUpdate = onThrowUpdate;
    entity.on(Phaser.Animations.Events.ANIMATION_UPDATE, onThrowUpdate);
    this.stepTimer = entity.scene.time.delayedCall(
      ((FISHING_THROW_FRAMES - FISHING_WINDUP_FRAME - 1) /
        FISHING_THROW_FRAMERATE) *
        1000,
      release,
    );
  }

  private _launch(entity: Entity): void {
    const from = handlers.fishing.rodTip(entity);
    const tiles =
      Phaser.Math.Distance.Between(from.x, from.y, this.bobberX, this.bobberY) /
      TILE_SIZE;

    this.bobber.x = from.x;
    this.bobber.y = from.y;

    this.flight = entity.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: DURATION_FISHING_FLIGHT + tiles * DURATION_FISHING_FLIGHT_PER_TILE,
      onUpdate: (tween: Phaser.Tweens.Tween) => {
        const p = tween.getValue() ?? 1;
        this.bobber.x = Phaser.Math.Linear(from.x, this.bobberX, p);
        this.bobber.y =
          Phaser.Math.Linear(from.y, this.bobberY, p) -
          Math.sin(p * Math.PI) * tiles * FISHING_FLIGHT_ARC_PER_TILE;
      },
      onComplete: () => {
        this.flight = null;
        this.bobber.x = this.bobberX;
        this.bobber.y = this.bobberY;
        entity.scene.managers.sound.play.sfx(SoundName.FISHING_SPLASH, {
          position: { x: this.bobberX, y: this.bobberY },
        });

        const water = (entity.scene as Scene).water;
        if (water)
          handlers.water.splash(
            water,
            entity.scene as Scene,
            this.bobberX,
            this.bobberY,
            3,
            1.5,
            FISHING_SPLASH_FORCE,
            1000 + this.bobberY,
          );

        this._startWaiting(entity);
      },
    });
  }

  private _drawLine(entity: Entity): void {
    if (!this.line) return;

    this.line.setDepth(
      entity.depth + (this.facing === Direction.UP ? -1 : 1),
    );
    handlers.fishing.draw(
      this.line,
      handlers.fishing.line(this.phase, !!this.flight),
      entity.scene.time.now,
      handlers.fishing.rodTip(entity),
      this.bobber,
    );

    if (
      this.phase !== FishingPhase.CHARGING ||
      entity !== entity.scene.managers.players.player
    )
      return;

    const target = handlers.fishing.findWater(
      entity,
      entity.target ?? entity,
      this._castReach(entity),
    );
    if (target) handlers.fishing.drawAim(this.line, target);
  }

  private _clearLine(): void {
    this.flight?.remove();
    this.flight = null;
    this.line?.destroy();
    this.line = null;
  }

  private _startWaiting(entity: Entity): void {
    this.phase = FishingPhase.WAITING;
    entity
      .getComponent<AnimationComponent>(ComponentName.ANIMATION)
      ?.play(StateName.FISHING, this.facing);

    if (!this._owns(entity)) {
      const pending = this.pending;
      this.pending = null;
      if (pending) this._apply(entity, pending);
      return;
    }

    this.zoneFish = handlers.fishing.findZone(
      entity,
      this.bobberX,
      this.bobberY,
    );
    const delay =
      DURATION_FISHING_WAIT_MIN +
      Math.random() * (DURATION_FISHING_WAIT_MAX - DURATION_FISHING_WAIT_MIN);

    this.waitTimer = entity.scene.time.delayedCall(delay, () => {
      if (this.zoneFish) {
        this._startBite(entity);
        return;
      }

      EventBus.emit(Event.NOTIFY, {
        kind: NoticeKind.WARN,
        warning: Warning.NO_FISH,
      });
      this._returnToIdle(entity);
    });
  }

  private _startBite(entity: Entity): void {
    this.phase = FishingPhase.BITE;
    this._playVariant(entity, "bite", 4, 8, -1);
    entity.scene.managers.sound.play.sfx(SoundName.FISHING_BITE, {
      position: { x: this.bobberX, y: this.bobberY },
    });

    if (!this._owns(entity)) return;

    this._send(entity, { phase: FishingPhase.BITE });

    this.biteTimer = entity.scene.time.delayedCall(
      DURATION_FISHING_WINDOW,
      () => {
        entity.scene.managers.sound.play.sfx(SoundName.FISHING_MISS, {
          position: { x: this.bobberX, y: this.bobberY },
        });
        this._miss(entity);
      },
    );
  }

  private _playHook(entity: Entity): void {
    entity.scene.managers.sound.play.sfx(SoundName.FISHING_HOOK, {
      position: { x: this.bobberX, y: this.bobberY },
    });
  }

  private _hook(entity: Entity): void {
    this._clearTimers();

    const hooked = handlers.fishing.roll(this.zoneFish);

    if (!hooked) {
      this._catch(entity, null);
      return;
    }

    this._send(entity, { phase: FishingPhase.REELING });
    this.phase = FishingPhase.REELING;
    this.reel = handlers.fishing.start(hooked);

    (entity as Player).inputManager?.setCapture(true);

    this._playHook(entity);

    EventBus.emit(Event.FISHING_MINIGAME_START, {
      bar: this.reel.difficulty.bar,
      name: hooked.name,
    });
  }

  private _updateReel(entity: Entity): void {
    const reel = this.reel;
    if (!reel) return;

    const dt = Math.min(entity.scene.game.loop.delta / 1000, 0.05);
    const direction = (entity as Player).inputManager?.getReel() ?? 0;
    this._updateReelSound(entity, direction);

    const { on, outcome } = handlers.fishing.step(
      reel,
      direction,
      dt,
      entity.scene.time.now,
    );

    EventBus.emit(Event.FISHING_MINIGAME_UPDATE, {
      bar: reel.barPos,
      fish: reel.fishPos,
      meter: reel.meter,
      on,
    });

    if (outcome === ReelOutcome.FIGHTING) return;

    const hooked: Hooked = {
      name: reel.name,
      weight: reel.weight,
      percentile: reel.percentile,
    };

    this._endReel(entity);

    if (outcome === ReelOutcome.ESCAPED) {
      entity.scene.managers.sound.play.sfx(SoundName.FISHING_ESCAPE, {
        position: { x: entity.x, y: entity.y },
      });
      this._miss(entity);
      return;
    }

    this._catch(entity, hooked);
  }

  private _updateReelSound(entity: Entity, direction: number): void {
    if (direction === 0) {
      if (this.reelSound?.isPlaying) this.reelSound.pause();
      return;
    }

    if (!this.reelSound) {
      this.reelSound = entity.scene.managers.sound.play.loop(
        SoundName.FISHING_REEL,
      );
      return;
    }

    if (this.reelSound.isPaused) this.reelSound.resume();
  }

  private _endReel(entity: Entity): void {
    this.reelSound?.destroy();
    this.reelSound = null;

    if (!this.reel) return;

    this.reel = null;
    (entity as Player).inputManager?.setCapture(false);
    EventBus.emit(Event.FISHING_MINIGAME_END);
  }

  private _catch(entity: Entity, hooked: Hooked | null): void {
    this.phase = FishingPhase.CATCHING;
    this._clearTimers();
    if (this._owns(entity))
      this._send(entity, {
        phase: FishingPhase.CATCHING,
        fish: hooked ?? undefined,
      });
    const frames = 6;
    const rate = 10;
    this._playVariant(entity, "catch", frames, rate, 0);

    this.landing = hooked;
    const done = () => {
      entity.off(Phaser.Animations.Events.ANIMATION_COMPLETE, done);
      this.onCatchComplete = null;
      this.stepTimer?.destroy();
      this.stepTimer = null;
      this.landing = null;
      if (hooked) this._spawnFishArc(entity, hooked);
      this._returnToIdle(entity);
    };

    this.onCatchComplete = done;
    entity.once(Phaser.Animations.Events.ANIMATION_COMPLETE, done);
    this.stepTimer = entity.scene.time.delayedCall(
      ((frames + 1) / rate) * 1000,
      done,
    );
  }

  private _miss(entity: Entity): void {
    this._returnToIdle(entity);
  }

  private _returnToIdle(entity: Entity): void {
    if (this.onThrowUpdate)
      entity.off(Phaser.Animations.Events.ANIMATION_UPDATE, this.onThrowUpdate);
    this._endReel(entity);
    this._clearTimers();
    this._clearLine();
    this._release(entity);
    this.pending = null;
    entity.isLocked = false;

    entity.states?.get(StateName.IDLE)?.enter(entity);
  }

  private _spawnFishArc(entity: Entity, hooked: Hooked): void {
    entity.scene.managers.sound.play.sfx(SoundName.FISHING_SPLASH, {
      position: { x: this.bobberX, y: this.bobberY },
    });

    const entityName = handlers.fishing.toEntityName(hooked.name);
    const icon = configs.entities[entityName]?.metadata?.icon;
    if (!icon) return;

    const texture = entity.scene.textures.get(icon.spritesheet);
    const columns = Math.floor(texture.source[0].width / 16);
    const frameIndex = (icon.row - 1) * columns + (icon.col - 1);

    const originX = this.bobberX;
    const originY = this.bobberY;

    const fish = entity.scene.add.image(
      originX,
      originY,
      icon.spritesheet,
      frameIndex,
    );
    fish.setDepth(1000 + originY);

    const endX = entity.x;
    const endY = entity.y;
    const isOwner = entity === entity.scene.managers.players.player;

    entity.scene.tweens.add({
      targets: fish,
      x: endX,
      duration: FISHING_ARC_DURATION,
      ease: "Linear",
      onUpdate: (tween: Phaser.Tweens.Tween) => {
        const p = tween.progress;
        const arc = Math.sin(p * Math.PI) * FISHING_ARC_HEIGHT;
        fish.y = Phaser.Math.Linear(originY, endY, p) - arc;
        fish.setDepth(1000 + fish.y);
      },
      onComplete: () => {
        fish.destroy();

        if (!isOwner || !entity.active) return;

        entity.scene.game.events.emit(Event.ENTITY_FISH, {
          name: hooked.name,
          weight: hooked.weight,
          x: endX,
          y: endY + 8,
          originX,
          originY,
        });
      },
    });
  }

  private _playVariant(
    entity: Entity,
    variant: string,
    frameCount: number,
    frameRate: number,
    repeat: number,
    from = 0,
    to = frameCount - 1,
  ): void {
    const textureKey = this._variantKey(entity, variant);
    if (!entity.scene.textures.exists(textureKey)) return;

    const dirIndex = Object.values(Direction).indexOf(this.facing);
    const animKey =
      from === 0 && to === frameCount - 1
        ? `${textureKey}-${this.facing}`
        : `${textureKey}-${this.facing}-${from}-${to}`;

    if (!entity.scene.anims.exists(animKey)) {
      const frames = entity.scene.anims.generateFrameNumbers(textureKey, {
        start: dirIndex * frameCount + from,
        end: dirIndex * frameCount + to,
      });

      if (!frames.length) return;

      entity.scene.anims.create({ key: animKey, frames, frameRate, repeat });
    }

    if (entity.scene.anims.exists(animKey)) {
      entity.setTexture(textureKey);
      entity.play(animKey);
    }
  }

  private _holdVariant(
    entity: Entity,
    variant: string,
    frameCount: number,
    frame: number,
  ): void {
    const textureKey = this._variantKey(entity, variant);
    if (!entity.scene.textures.exists(textureKey)) return;

    const dirIndex = Object.values(Direction).indexOf(this.facing);

    entity.anims.stop();
    entity.setTexture(textureKey, dirIndex * frameCount + frame);
  }

  private _variantKey(entity: Entity, variant: string): string {
    const base =
      entity.getComponent<AnimationComponent>(ComponentName.ANIMATION)?.base ??
      entity.name;

    return `${base}-fishing-${variant}`;
  }

  private _clearTimers(): void {
    this.onThrowUpdate = null;
    this.waitTimer?.destroy();
    this.biteTimer?.destroy();
    this.stepTimer?.destroy();
    this.waitTimer = null;
    this.biteTimer = null;
    this.stepTimer = null;
  }
}
