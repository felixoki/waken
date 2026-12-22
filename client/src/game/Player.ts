import {
  Direction,
  Event,
  Input,
  StateName,
  EntityName,
  ComponentName,
  SoundName,
  SurfaceName,
  Item,
  Cutscene,
} from "@server/types";
import { AnimationComponent } from "./components/Animation";
import { Entity } from "./Entity";
import { InputManager } from "./managers/Input";
import { configs } from "@server/configs";
import { handlers } from "./handlers";
import { State } from "./state/State";
import { Scene } from "./scenes/Scene";
import { BodyComponent } from "./components/Body";
import { InventoryComponent } from "./components/Inventory";
import { HotbarComponent } from "./components/Hotbar";
import { DamageableComponent } from "./components/Damageable";
import { TrailComponent } from "./components/Trail";
import { TreadComponent } from "./components/Tread";
import { FOOTSTEP_DISTANCE, HOTBAR_SIZE } from "@server/globals";
import EventBus from "./EventBus";

const FOOTSTEPS: Partial<Record<SurfaceName, SoundName>> = {
  [SurfaceName.SNOW]: SoundName.FOOTSTEP_SNOW,
  [SurfaceName.GRASS]: SoundName.FOOTSTEP_GRASS,
  [SurfaceName.STONE]: SoundName.FOOTSTEP_STONE,
};

const WADE_STEP_DEPTH = 0.5;

export class Player extends Entity {
  public socketId?: string;
  public isAuthority: boolean;
  public isControllable: boolean;
  public isTransitioning: boolean = false;
  public isFreecast: boolean = false;
  public isGhost: boolean = false;
  public isUnseen: boolean = false;
  public isStaged: boolean = false;
  public puppet: ((input: Input) => Partial<Input>) | null = null;
  public falling: Promise<void> | null = null;
  public inputManager?: InputManager;
  public robe: Item | null = null;
  public cutscene: Cutscene | null = null;

  private stepAccumulator: number = 0;

  constructor(
    scene: Scene,
    x: number,
    y: number,
    texture: string,
    id: string,
    name: EntityName,
    health: number,
    mana: number,
    facing: Direction,
    moving: Direction[],
    states: Map<StateName, State>,
    socketId: string | undefined,
    isAuthority: boolean,
    isControllable: boolean,
  ) {
    super(scene, x, y, texture, id, name, health, facing, moving, states);

    this.mana = mana;
    this.socketId = socketId;
    this.isAuthority = isAuthority;
    this.isControllable = isControllable;

    if (this.isControllable) this.inputManager = new InputManager(this.scene);

    this.init();
  }

  init(): void {
    this.addComponent(
      new AnimationComponent(this, configs.animations[EntityName.PLAYER]!),
    );
    this.addComponent(
      new BodyComponent(this, {
        width: 8,
        height: 12,
        offsetX: 12,
        offsetY: 12,
        pushable: false,
      }),
    );
    this.addComponent(new InventoryComponent());
    this.addComponent(
      new HotbarComponent(this, new Array(HOTBAR_SIZE).fill(null)),
    );
    this.addComponent(new DamageableComponent());
    this.addComponent(new TreadComponent(this));

    if (this.isControllable) this.addComponent(new TrailComponent(this));
  }

  setRobe(robe: Item | null): void {
    this.robe = robe;

    this.getComponent<AnimationComponent>(ComponentName.ANIMATION)?.setRobe(
      handlers.robe.sheet(robe),
    );

    if (!this.isControllable) return;

    this.speed = handlers.move.speed(
      this.getComponent<InventoryComponent>(ComponentName.INVENTORY)?.get() ??
        [],
      this.effects.keys(),
      robe,
    );

    EventBus.emit(Event.ROBE_SYNC, robe);
  }

  update(remoteInput?: Input): void {
    this.inputManager?.update();

    this._footsteps();
    if (this.isControllable) handlers.player.footing(this);

    const input = remoteInput || this._getInput();

    if (!input) return;

    if (remoteInput && remoteInput.speed !== undefined)
      this.speed = remoteInput.speed;

    if (this.isLocked) {
      if (remoteInput) this.bed = input.bed;
      if (input.moving) this.moving = input.moving;
      if (input.facing) this.setFacing(input.facing);

      this.pointerdown = input.pointerdown;

      if (
        remoteInput &&
        this.state === StateName.CASTING &&
        input.state !== StateName.CASTING
      )
        this.pointerdown = false;

      if (
        remoteInput &&
        this.state === StateName.FISHING &&
        input.state !== StateName.FISHING
      ) {
        this.transitionTo(input.state);
        return;
      }

      if (this.inputManager) {
        this.target = this.inputManager.getPointer();
        input.target = this.target;
      } else this.target = input.target;

      if (remoteInput) handlers.interpolation.drift(this, input.x, input.y);

      this.states?.get(this.state)?.update(this);

      if (this.isControllable && this._changed(input)) {
        this.lastInput = input;
        this.lastSentAt = this.scene.game.loop.time;
        this.scene.game.events.emit(Event.PLAYER_INPUT, input);
      }

      return;
    }

    if (remoteInput) this.bed = input.bed;

    this.target = input.target;
    this.setFacing(input.facing);
    this.moving = input.moving;
    this.pointerdown = input.pointerdown;

    input.isSwimming = handlers.water.swimming(this);
    const { state } = handlers.state.resolve(input);

    if (remoteInput) {
      const hotbar = this.getComponent<HotbarComponent>(ComponentName.HOTBAR);
      hotbar?.set(input.equipped);
    }

    if (state !== this.state) this.transitionTo(state);
    else this.states?.get(this.state)?.update(this);

    if (
      this.isControllable &&
      state === StateName.CASTING &&
      this.state !== StateName.CASTING
    )
      input.target = undefined;

    handlers.player.lantern.sync(this, input.equipped);
    handlers.player.compass.sync(this, input.equipped);

    if (remoteInput) handlers.interpolation.drift(this, input.x, input.y);

    if (this.isControllable && this._changed(input)) {
      this.lastInput = input;
      this.lastSentAt = this.scene.game.loop.time;
      this.scene.game.events.emit(Event.PLAYER_INPUT, input);
    }
  }

  syncDepth(): void {
    if (this.falling) return;

    super.syncDepth();
  }

  private _footsteps(): void {
    if (
      this.state !== StateName.WALKING &&
      this.state !== StateName.RUNNING
    ) {
      this.stepAccumulator = 0;
      return;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;

    const speed = body.velocity.length();
    if (speed < 1) return;

    this.stepAccumulator += speed * (this.scene.game.loop.delta / 1000);

    if (this.stepAccumulator >= FOOTSTEP_DISTANCE) {
      this.stepAccumulator -= FOOTSTEP_DISTANCE;

      const wading = this.scene.water?.sinks.get(this.id);
      const position = this.isControllable
        ? undefined
        : { x: this.x, y: this.y };

      if (wading?.swimming) {
        this.scene.managers.sound.play.sfx(SoundName.SWIM_STROKE, {
          position,
        });
        return;
      }

      if (wading && wading.depth > WADE_STEP_DEPTH) {
        this.scene.managers.sound.play.sfx(SoundName.FOOTSTEP_WATER, {
          position,
        });
        return;
      }

      const surface = this.scene.tileManager?.surfaceAt(
        body.center.x,
        body.bottom,
      );

      this.scene.managers.sound.play.sfx(
        (surface && FOOTSTEPS[surface]) ?? SoundName.FOOTSTEP,
        { position },
      );
    }
  }

  protected _getInput(): Input {
    const facing = this.inputManager?.getFacing(this.x, this.y);
    const moving = this.inputManager?.getMoving();
    const isRunning = this.inputManager?.isRunning();
    const isJumping = this.inputManager?.isJumping();
    const isRolling = this.inputManager?.isRolling();
    const pointerdown = this.inputManager?.isPointerDown();
    const target = this.inputManager?.getTarget();

    const hotbar = this.getComponent<HotbarComponent>(ComponentName.HOTBAR);
    const equipped = hotbar?.get();

    if (this.cutscene)
      return {
        id: this.id,
        x: this.x,
        y: this.y,
        isRunning: false,
        isFlying: false,
        isJumping: false,
        isRolling: false,
        pointerdown: false,
        bed: this.bed,
        state: this.state,
        equipped: equipped,
        active: hotbar?.getActive() ?? 0,
        speed: this.speed,
        ...handlers.cutscene.walk(this, this.cutscene),
      };

    const input: Input = {
      id: this.id,
      x: this.x,
      y: this.y,
      facing: facing,
      moving: moving || [],
      isRunning: isRunning || false,
      isFlying:
        !!isRunning &&
        !!configs.entities[handlers.combat.form(this)]?.states.includes(
          StateName.FLYING,
        ),
      isJumping: isJumping || false,
      isRolling: isRolling || false,
      pointerdown: pointerdown || false,
      target: target,
      bed: this.bed,
      state: this.state,
      equipped: equipped,
      active: hotbar?.getActive() ?? 0,
      speed: this.speed,
    };

    return this.puppet ? { ...input, ...this.puppet(input) } : input;
  }

  protected _changed(input: Input): boolean {
    const last = this.lastInput;
    if (!last) return true;

    if (
      input.facing !== last.facing ||
      input.bed !== last.bed ||
      input.state !== last.state ||
      input.isRunning !== last.isRunning ||
      input.isFlying !== last.isFlying ||
      input.isJumping !== last.isJumping ||
      input.isRolling !== last.isRolling ||
      input.pointerdown !== last.pointerdown ||
      input.equipped !== last.equipped ||
      input.active !== last.active ||
      input.moving.length !== (last.moving?.length ?? 0) ||
      input.moving.some((d, i) => d !== last.moving?.[i])
    )
      return true;

    if (
      input.x === last.x &&
      input.y === last.y &&
      input.target?.x === last.target?.x &&
      input.target?.y === last.target?.y
    )
      return false;

    return input.state === StateName.CASTING || this._due();
  }

  destroy(): void {
    handlers.player.lantern.unequip(this);
    this.inputManager?.destroy();
    super.destroy();
  }
}
