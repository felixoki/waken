import { PhysicsManager } from "../managers/Physics";
import { TileManager } from "../managers/Tile";
import { CameraManager } from "../managers/Camera";
import { InterfaceManager } from "../managers/Interface";
import { ClimateManager } from "../managers/Climate";
import { AmbienceLayer, Event, MapName, PipelineName } from "@server/types";
import { Landmark, LocationBand } from "@server/types/generation";
import { configs } from "@server/configs";
import { AmbiencePipeline } from "../pipelines/Ambience";
import type { MainScene } from "./Main";
import { Player } from "../Player";
import { snow, type SnowTracks } from "../handlers/snow";
import { location } from "../handlers/location";
import { chart, type Chart } from "../handlers/chart";
import { shadows, type Shadows } from "../handlers/shadows";
import { light } from "../handlers/light";
import { water, type Water } from "../handlers/water";
import { meadow, type Meadow } from "../handlers/meadow";
import { waterSound, type WaterSounds } from "../handlers/waterSound";
import { grease, type Pool } from "../handlers/grease";

type MainManagers = MainScene["managers"];

type SceneManagers = Pick<
  MainManagers,
  "players" | "entities" | "socket" | "chunks" | "sound" | "weather" | "daycycle"
> & {
  physics: PhysicsManager;
  tile: TileManager;
  camera: CameraManager;
  interface: InterfaceManager;
};

export class Scene extends Phaser.Scene {
  public physicsManager!: PhysicsManager;
  public tileManager!: TileManager;
  public snow?: SnowTracks;
  public shadows?: Shadows;
  public water?: Water;
  public waterSounds?: WaterSounds;
  public meadows: Meadow[] = [];
  public pools: Pool[] = [];
  public cameraManager!: CameraManager;
  public interfaceManager!: InterfaceManager;
  public light!: Phaser.GameObjects.Rectangle;
  public lightMask: Phaser.Textures.Texture | null = null;
  public illumination = { boost: 1 };
  public landmarks: Landmark[] = [];
  public bands: LocationBand[] = [];
  public band?: LocationBand;
  public row = -1;
  public chart?: Chart;

  private ambience?: AmbiencePipeline;
  private bundle?: SceneManagers;
  private climate?: ClimateManager;
  private indoor = false;

  get frost(): number {
    return this.climate?.frost ?? 0;
  }

  get managers(): SceneManagers {
    if (this.bundle) return this.bundle;

    const main = this.scene.get("main") as MainScene;

    return (this.bundle = {
      players: main.managers.players,
      entities: main.managers.entities,
      socket: main.managers.socket,
      chunks: main.managers.chunks,
      sound: main.managers.sound,
      weather: main.managers.weather,
      daycycle: main.managers.daycycle,
      physics: this.physicsManager,
      tile: this.tileManager,
      camera: this.cameraManager,
      interface: this.interfaceManager,
    });
  }

  create(): void {
    const config = configs.maps[this.scene.key as MapName];
    this.indoor = !!config?.isIndoor;

    this.physicsManager = new PhysicsManager(this);
    this.cameraManager = new CameraManager(this);
    this.interfaceManager = new InterfaceManager(this);
    this.bundle = undefined;

    this.lights.enable();
    this.lights.setAmbientColor(config?.ambient ?? 0xffffff);

    this.light = this.add.rectangle(0, 0, 1, 1, 0xffffff);
    this.light.setOrigin(0, 0);
    this.light.setDepth(Number.MAX_SAFE_INTEGER - 1);
    this.light.setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.light.setPipeline(PipelineName.LIGHT);
    this.light.setScrollFactor(0);

    if (!this.cameras.main.hasPostPipeline)
      this.cameras.main.setPostPipeline(PipelineName.AMBIENCE);

    this.ambience = this.cameras.main.getPostPipeline(
      AmbiencePipeline,
    ) as AmbiencePipeline;

    const ambience = config?.ambience;
    if (this.ambience && ambience) this.ambience.setBase(ambience);
    if (this.ambience) this.climate = new ClimateManager(this, this.ambience);

    this.game.events.off(Event.CAMERA_FOLLOW, this._follow, this);
    this.game.events.on(Event.CAMERA_FOLLOW, this._follow, this);

    this.events.on(Phaser.Scenes.Events.SLEEP, this._hush, this);
    this.events.on(Phaser.Scenes.Events.SLEEP, this._release, this);
    this.events.on(Phaser.Scenes.Events.WAKE, this._restore, this);
  }

  private _hush(): void {
    if (this.waterSounds) waterSound.stop(this.waterSounds);
  }

  private _release(): void {
    this._target(1, 1, false);
  }

  private _restore(): void {
    this._target(this.renderer.width, this.renderer.height, true);
  }

  private _target(width: number, height: number, follow: boolean): void {
    for (const target of this.ambience?.renderTargets ?? []) {
      target.setAutoResize(true);
      target.resize(width, height);
      target.setAutoResize(follow);
    }
  }

  private _follow(data: { key: string; player: Player }): void {
    if (data.key === this.scene.key) this.cameraManager.follow(data.player);
  }

  setTiles(tiles: TileManager): void {
    if (this.snow) snow.destroy(this.snow);
    if (this.shadows) shadows.destroy(this.shadows);

    this.tileManager = tiles;
    this.bundle = undefined;
    this.lightMask = light.texture(this);
    this.snow = snow.create(this, tiles) ?? undefined;
    this.shadows = shadows.create(this, tiles.map);
    this.bands = location.bands(tiles.map);
    this.band = undefined;
    this._hush();
    this.waterSounds = waterSound.create(tiles.map);
    this.row = -1;
    this.chart = chart.create(tiles.map);
  }

  teardown(): void {
    if (this.snow) snow.destroy(this.snow);
    this.snow = undefined;
    this.shadows = undefined;
    if (this.water) water.destroy(this, this.water);
    this.water = undefined;
    this._hush();
    this.waterSounds = undefined;
    for (const state of this.meadows) meadow.destroy(this, state);
    this.meadows = [];
    for (const pool of this.pools) grease.destroy(this, pool);
    this.pools = [];

    [...this.children.list].forEach((child) => child.destroy());

    this.landmarks = [];
    this.chart = undefined;
    if (this.lightMask) this.textures.remove(this.lightMask);
    this.lightMask = null;
    this.tileManager?.destroy();
    this.tileManager = undefined!;
    this.bundle = undefined;

    this.physicsManager.destroy();
    this.cameraManager.destroy();
    this.interfaceManager.destroy();
    this.events.off(Phaser.Scenes.Events.SLEEP, this._hush, this);
    this.events.off(Phaser.Scenes.Events.SLEEP, this._release, this);
    this.events.off(Phaser.Scenes.Events.WAKE, this._restore, this);
  }

  update(_time: number, delta: number): void {
    if (!this.tileManager) return;

    const player = this.managers.players.player;
    this.tileManager.update(delta, player);

    if (player?.scene === this) {
      const main = this.scene.get("main") as MainScene;

      location.update(this, main, player.y);
      chart.update(this, main, player);

      if (this.waterSounds)
        waterSound.update(this, this.waterSounds, player, !!this.band?.quiet, delta);
    }

    if (this.snow) {
      snow.flush(this.snow);
      snow.fade(this.snow, delta);
    }
    if (this.shadows) shadows.update(this.shadows, this, delta);
    if (this.water) water.update(this.water, this, delta);
    for (const state of this.meadows) meadow.update(state, this, delta);
    if (this.pools.length) grease.update(this);
    this.interfaceManager.update();

    const { width, height } = this.cameras.main;
    if (this.light.width !== width || this.light.height !== height)
      this.light.setSize(width, height);

    if (this.indoor || !this.ambience) return;

    this.climate?.update(delta);

    this.ambience.layer(AmbienceLayer.WEATHER).wetness =
      this.managers.weather.wetness * (1 - this.frost);
  }

  shutdown(): void {
    this.game.events.off(Event.CAMERA_FOLLOW, this._follow, this);
    this.physicsManager.destroy();
    this.cameraManager.destroy();
    this.tileManager?.destroy();
  }
}
