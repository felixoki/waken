import { EntityManager } from "../managers/Entity";
import { PlayerManager } from "../managers/Player";
import SocketManager from "../managers/Socket";
import {
  Direction,
  EncounterStart,
  EconomySnapshot,
  EntityConfig,
  EntityName,
  PlayerConfig,
  RemotePlayer,
  Input,
  Hit,
  Hurt,
  MapName,
  ComponentName,
  Item,
  Notice,
  NoticeKind,
  Transition,
  Spot,
  Party,
  TimePhase,
  TimeState,
  StateName,
  Death,
  Wipe,
  Effect as ActiveEffect,
  EffectName,
  Event,
  ChannelName,
  SpellName,
  Slot,
  SlotType,
  SlotReference,
  SlotZone,
  SoundName,
  WeatherName,
  TameState,
  FishingSync,
  FishCatch,
  HarvestData,
  News,
  PlantData,
  TiledMap,
} from "@server/types";
import EventBus from "../EventBus";
import { handlers } from "../handlers";
import { configs } from "@server/configs";
import {
  DURATION_EXTRACTION_BOUNCE,
  VOICE_RESIST_RATE,
} from "@server/globals";
import { InventoryComponent } from "../components/Inventory";
import { HotbarComponent } from "../components/Hotbar";
import { PickableComponent } from "../components/Pickable";
import { DialogueResponse, NodeId } from "@server/types/dialogue";
import { Landmark } from "@server/types/generation";
import type { Chart } from "../handlers/chart";
import { DamageableComponent } from "../components/Damageable";
import { DestructibleComponent } from "../components/Destructible";
import { HiveComponent } from "../components/Hive";
import { CrittersComponent } from "../components/Critters";
import { GrowableComponent } from "../components/Growable";
import { CapturableComponent } from "../components/Capturable";
import { StorageComponent } from "../components/Storage";
import { Fishing } from "../state/Fishing";
import { vfx } from "../vfx";
import { DaycycleManager } from "../managers/Daycycle";
import { WeatherManager } from "../managers/Weather";
import { ChunkManager, ChunkPosition } from "../managers/Chunk";
import { BuildManager } from "../managers/Build";
import type { Entity } from "../Entity";
import { SoundManager } from "../managers/Sound";
import { Sound } from "../loaders/Sound";
import { Texture } from "../loaders/Texture";
import SublevelScene from "./Sublevel";
import { Scene } from "./Scene";
import { disconnect } from "../../ui/disconnect";

const JOIN_TIMEOUT = 20_000;

const STARTUP_MAPS = [
  MapName.VILLAGE,
  MapName.HERBALIST_HOUSE,
  MapName.HOME,
  MapName.BLACKSMITH_HOUSE,
  MapName.MARKET_HOUSE,
  MapName.TAVERN,
  MapName.GLASSBLOWER_HOUSE,
  MapName.FISHING_HUT,
  MapName.KITCHEN,
  MapName.FARM_HOUSE,
  MapName.WINDMILL,
  MapName.BATHHOUSE,
  MapName.ISLES,
  MapName.NETHER,
];

const GENERATED_MAPS = [
  MapName.FOREST,
  MapName.DUNGEON,
  MapName.TEMPLE,
  MapName.CAVE,
];

type MainManagers = {
  players: PlayerManager;
  entities: EntityManager;
  daycycle: DaycycleManager;
  socket: typeof SocketManager;
  chunks: ChunkManager;
  sound: SoundManager;
  weather: WeatherManager;
  build: BuildManager;
};

export class MainScene extends Phaser.Scene {
  public playerManager!: PlayerManager;
  public entityManager!: EntityManager;
  public daycycleManager!: DaycycleManager;
  public weatherManager!: WeatherManager;
  public chunkManager!: ChunkManager;
  private positions: ChunkPosition[] = [];
  public soundManager!: SoundManager;
  public buildManager!: BuildManager;
  public socketManager = SocketManager;
  public location?: string;
  public chart?: Chart;
  private joining?: ReturnType<typeof setTimeout>;
  private dropped = { removed: [] as string[], deactivated: [] as string[] };
  public transitionSound?: SoundName;

  constructor() {
    super("main");
  }

  private bundle?: MainManagers;

  get managers(): MainManagers {
    return (this.bundle ??= {
      players: this.playerManager,
      entities: this.entityManager,
      daycycle: this.daycycleManager,
      socket: this.socketManager,
      chunks: this.chunkManager,
      sound: this.soundManager,
      weather: this.weatherManager,
      build: this.buildManager,
    });
  }

  preload(): void {
    Sound.load(this);
    Texture.preload(this, [...STARTUP_MAPS, ...GENERATED_MAPS]);
  }

  create(): void {
    this.cameras.main.setVisible(false);

    this.playerManager = new PlayerManager(this);
    this.entityManager = new EntityManager(this);
    this.daycycleManager = new DaycycleManager(this);
    this.weatherManager = new WeatherManager(this);
    this.chunkManager = new ChunkManager();
    this.soundManager = new SoundManager(this);
    this.buildManager = new BuildManager(this);
    this.bundle = undefined;

    const scenes = STARTUP_MAPS;
    const ready = new Set<string>();

    scenes.forEach((key) => {
      const scene = this.scene.get(key);

      scene.events.once(Phaser.Scenes.Events.CREATE, () => {
        scene.scene.sleep();
        scene.input.enabled = false;
        ready.add(key);

        if (ready.size === scenes.length) {
          this._registerEvents();
          this._watchConnection();
          this.managers.socket.emit(Event.PLAYER_CREATE);
        }
      });
    });

    scenes.forEach((key) => {
      this.scene.launch(key);
    });

    if (scenes.length) this.scene.bringToTop(MapName.VILLAGE);
  }

  update(_time: number, delta: number): void {
    const player = this.managers.players.player;

    if (player) {
      let count = this._position(0, player);

      if (player.isAuthority)
        for (const other of this.managers.players.others.values())
          if (other.map === player.map) count = this._position(count, other);

      this.managers.chunks.updateFromPositions(this.positions, count);
    }

    this.managers.players.update();
    this.managers.entities.update();
    this.managers.build.update();
    this.managers.daycycle.update(delta);
    this.managers.weather.update(delta);
  }

  private _position(index: number, source: ChunkPosition): number {
    const slot = this.positions[index];

    if (slot) {
      slot.map = source.map;
      slot.x = source.x;
      slot.y = source.y;
    } else
      this.positions[index] = { map: source.map, x: source.x, y: source.y };

    return index + 1;
  }

  private _registerEvents(): void {
    /**
     * Dev
     */
    if (import.meta.env.DEV) {
      window.dev = (name, ...args) =>
        this.managers.socket.emit(Event.DEV_COMMAND, {
          name,
          args: args.map(String),
        });

      EventBus.on(Event.DEV_COMMAND, (data: { name: string; args: string[] }) =>
        this.managers.socket.emit(Event.DEV_COMMAND, data),
      );

      this.managers.socket.on(
        Event.DEV_OUTPUT,
        (data: { lines: string[]; error: boolean }) =>
          EventBus.emit(Event.DEV_OUTPUT, data),
      );

      this.managers.socket.on(Event.DEV_FREECAST, (on: boolean) => {
        const player = this.managers.players.player;
        if (player) player.isFreecast = on;
      });
    }

    /**
     * World
     */
    this.managers.socket.on(Event.WORLD_SAVED, () => {
      EventBus.emit(Event.WORLD_SAVED);
    });

    this.managers.socket.on(Event.WORLD_TIME, (data: TimeState) => {
      const before = this.managers.daycycle.phase;
      this.managers.daycycle.setClock(data.current, data.days);
      this.managers.daycycle.setPhase(data.phase, false);
      if (before !== data.phase) this._ambience();
    });

    this.managers.socket.on(Event.WORLD_WEATHER, (data: WeatherName) => {
      this.managers.weather.setWeather(data, true);
    });

    this.managers.socket.on(Event.WORLD_LIGHTNING, (data: number) => {
      this.managers.weather.strike(data);
    });

    this.managers.socket.on(Event.WORLD_PHASE, (data: TimePhase) => {
      const before = this.managers.daycycle.phase;
      this.managers.daycycle.setPhase(data, true);
      if (before !== data) this._ambience();
    });

    /**
     * Players
     */
    this.managers.socket.on(Event.PLAYER_CREATE_LOCAL, (data: PlayerConfig) => {
      clearTimeout(this.joining);
      this.managers.players.add(data, true);

      const map = this.scene.get(data.map);
      map.scene.wake();
      map.input.enabled = true;

      const player = this.managers.players.player!;

      this.game.events.emit(Event.CAMERA_FOLLOW, { key: data.map, player });

      EventBus.emit(Event.PLAYER_CREATE_LOCAL, data.id);
      EventBus.emit(Event.PLAYER_HEALTH, player.health);
      EventBus.emit(Event.PLAYER_MAX_HEALTH, player.maxHealth);
      EventBus.emit(Event.PLAYER_MANA, player.mana);
      EventBus.emit(Event.PLAYER_MAX_MANA, player.maxMana);
      EventBus.emit(Event.PLAYER_MAP, data.map);

      const inventory = player.getComponent<InventoryComponent>(
        ComponentName.INVENTORY,
      );
      if (inventory && data.inventory?.length) inventory.set(data.inventory);
      if (data.inventory)
        player.speed = handlers.move.speed(
          data.inventory,
          data.effects?.map((effect) => effect.name),
          player.robe,
        );

      const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
      if (hotbar && data.hotbar?.length) hotbar.setSlots(data.hotbar);
      if (hotbar) hotbar.setActive(data.active ?? 0);

      handlers.ui.backdrop.hide(this, data.map);
      handlers.sound.sync(this, data.map);
      handlers.location.reset(this.scene.get(data.map) as Scene | null);
    });

    this.managers.socket.on(
      Event.PLAYER_CREATE_OTHERS,
      (data: RemotePlayer[]) => {
        data.forEach((config) => {
          this.managers.players.add(config, false);
        });
      },
    );

    this.managers.socket.on(Event.PLAYER_CREATE, (data: RemotePlayer) => {
      this.managers.players.add(data, false);
    });

    this.managers.socket.on(
      Event.PLAYER_NAMES,
      (data: Record<string, string>) => EventBus.emit(Event.PLAYER_NAMES, data),
    );

    this.managers.socket.on(Event.PLAYER_LEAVE, (data: string) => {
      this.managers.players.remove(data);
    });

    this.managers.socket.on(Event.PLAYER_INPUT, (data: Input) => {
      this.managers.players.updateOther(data);
    });

    this.managers.socket.on(Event.PLAYER_HURT, (data: Hurt) => {
      const local = this.managers.players.player;
      const player =
        this.managers.players.others.get(data.id) ||
        (local?.id === data.id ? local : null);

      if (!player) return;

      if (!data.isMiss && data.health < player.health)
        this.managers.sound.play.sfx(SoundName.HIT, {
          position: { x: player.x, y: player.y },
        });

      handlers.combat.hurt(player, data.health);
      handlers.combat.knockback(player, data.knockback);

      if (data.reflected) handlers.combat.reflect(player, data.attackerId);

      if (player === local) EventBus.emit(Event.PLAYER_HEALTH, player.health);
    });

    this.managers.socket.on(
      Event.PLAYER_HEALTH_SYNC,
      (data: { id: string; health: number }) => {
        const player = this.managers.players.others.get(data.id);
        if (!player) return;
        player.health = data.health;
      },
    );

    this.managers.socket.on(Event.PLAYER_TRANSITION, (data: PlayerConfig) => {
      this.dropped.removed.length = 0;
      this.dropped.deactivated.length = 0;
      handlers.player.transition(data, this);
    });

    this.managers.socket.on(Event.PLAYER_TRANSITION_DENIED, () => {
      const player = this.managers.players.player;
      if (!player) return;

      for (const id of this.dropped.removed) this.managers.entities.remove(id);
      if (this.dropped.deactivated.length)
        this.managers.entities.deactivate(this.dropped.deactivated);

      this.dropped.removed.length = 0;
      this.dropped.deactivated.length = 0;

      player.isLocked = false;
      player.isTransitioning = false;
      this.transitionSound = undefined;
      EventBus.emit(Event.FADE_IN);
    });

    this.managers.socket.on(Event.PLAYER_AUTHORITY, (data: boolean) => {
      const player = this.managers.players.player;
      if (!player) return;

      player.isAuthority = data;
    });

    this.game.events.on(Phaser.Core.Events.HIDDEN, () =>
      this.managers.socket.emit(Event.PLAYER_VISIBILITY, true),
    );

    this.game.events.on(Phaser.Core.Events.VISIBLE, () =>
      this.managers.socket.emit(Event.PLAYER_VISIBILITY, false),
    );

    this.game.events.on(Event.PLAYER_INPUT, (data: Input) => {
      const player = this.managers.players.player;
      if (!player?.isTransitioning)
        this.managers.socket.emit(Event.PLAYER_INPUT, data);
    });

    this.game.events.on(
      Event.PLAYER_TRANSITION,
      ({ sound, ...data }: Transition & { sound?: SoundName }) => {
        const player = this.managers.players.player;
        if (!player) return;

        this.transitionSound = sound;

        if (player.state !== StateName.IDLE) player.transitionTo(StateName.IDLE);
        player.isLocked = true;
        player.isTransitioning = true;

        this.managers.socket.emit(Event.PLAYER_TRANSITION, data);
      },
    );

    /**
     * Entities
     */
    this.managers.socket.on(Event.ENTITY_CREATE, (data: EntityConfig) => {
      this.managers.entities.add(data);
    });

    this.managers.socket.on(Event.ENTITY_CREATE_ALL, (data: EntityConfig[]) => {
      this.managers.entities.batch(data);
    });

    this.managers.socket.on(Event.MAP_READY, () => {
      this.managers.entities.snapshotReady = true;
    });

    EventBus.on(Event.FADE_OUT, () => {
      this.managers.entities.snapshotReady = false;
      this.managers.sound.fade.out();
    });

    EventBus.on(Event.SOUND_PLAY, (name: SoundName) => {
      this.managers.sound.play.sfx(name);
    });

    EventBus.on(Event.FADE_IN, () => {
      this.managers.sound.fade.in();
    });

    this.managers.socket.on(Event.ENTITY_DESTROY, (data: string) => {
      if (this.managers.players.player?.isTransitioning) {
        this.dropped.removed.push(data);
        return;
      }

      const entity = this.managers.entities.entities.get(data);

      if (entity) {
        entity.health = 0;

        if (
          entity.name === EntityName.VILLAIN &&
          entity.map === this.managers.players.player?.map
        )
          entity.scene.managers.interface.defeat(entity.maxHealth);

        const damageable = entity.getComponent<DamageableComponent>(
          ComponentName.DAMAGEABLE,
        );
        const destructible = entity.getComponent<DestructibleComponent>(
          ComponentName.DESTRUCTIBLE,
        );
        const extractable =
          entity.getComponent(ComponentName.FELLABLE) ??
          entity.getComponent(ComponentName.MINEABLE);

        if (configs.entities[entity.name]?.theme) {
          if (entity.health <= 0) this.managers.sound.boss.end();
          else this.managers.sound.boss.stop();
        }

        if (destructible) {
          vfx.emitters.break(entity);
          this.managers.sound.play.sfx(
            destructible.config?.sound ?? SoundName.WOOD_BREAK,
            { position: { x: entity.x, y: entity.y } },
          );
        } else if (damageable) {
          vfx.emitters.dissolve(entity);
          this.managers.sound.play.sfx(SoundName.HIT, {
            position: { x: entity.x, y: entity.y },
          });
          this.managers.sound.play.sfx(SoundName.DISSOLVE, {
            position: { x: entity.x, y: entity.y },
          });
        }
        else if (extractable)
          vfx.emitters.puff(entity.scene, entity.x, entity.y);
        else if (configs.buildable[entity.name])
          this.managers.sound.play.sfx(SoundName.WOOD_BREAK, {
            position: { x: entity.x, y: entity.y },
          });
      }

      this.managers.entities.remove(data);
    });

    this.managers.socket.on(
      Event.ENTITY_PICKED,
      (data: { id: string; taken: number; left: number }) => {
        const pickable = this.managers.entities.entities
          .get(data.id)
          ?.getComponent<PickableComponent>(ComponentName.PICKABLE);

        if (data.taken > 0 && !pickable?.isPulling)
          this.managers.sound.play.sfx(SoundName.PICKUP);

        pickable?.release(data.left > 0);
      },
    );

    this.managers.socket.on(Event.ENTITY_PICKUP, (data: string) => {
      if (this.managers.players.player?.isTransitioning) {
        this.dropped.removed.push(data);
        return;
      }

      const entity = this.managers.entities.entities.get(data);
      if (!entity) return;

      const done = () => this.managers.entities.remove(data);
      const pickable = entity.getComponent<PickableComponent>(
        ComponentName.PICKABLE,
      );
      if (pickable?.absorb(done)) return;

      entity.removeComponent(ComponentName.BOUNCE);
      vfx.shaders.stretch(entity, done);
    });

    this.managers.socket.on(Event.ENTITY_ARRIVE, (data: EntityConfig) => {
      this.managers.entities.arrive(data);
    });

    this.managers.socket.on(
      Event.ENTITY_ANIMATE,
      (data: { id: string; playing: boolean }) => {
        this.managers.entities.animate(data.id, data.playing);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_RUN,
      (data: { id: string; running: boolean }) => {
        this.managers.entities.run(data.id, data.running);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_RESTLESS,
      (data: { id: string; restless: boolean }) => {
        this.managers.entities.unsettle(data.id, data.restless);
      },
    );

    this.managers.socket.on(Event.ENTITY_LEAVE, (data: string) => {
      this.managers.entities.leave(data);
    });

    this.managers.socket.on(Event.ENTITY_DESPAWN, (data: string) => {
      if (this.managers.players.player?.isTransitioning) {
        this.dropped.removed.push(data);
        return;
      }

      this.managers.entities.remove(data);
    });

    this.managers.socket.on(
      Event.TEXTURE_SPAWN,
      (data: {
        map: MapName;
        x: number;
        y: number;
        sprite: string;
        frames: number;
        frameRate: number;
      }) => {
        const scene = this.scene.get(data.map) as Scene;
        if (!scene) return;

        vfx.texture.spawn(
          scene,
          data.x,
          data.y,
          data.sprite,
          data.frames,
          data.frameRate,
        );
      },
    );

    this.managers.socket.on(
      Event.EXTRACT_MATERIAL,
      (data: { id: string; felled?: boolean; swarm?: boolean }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        if (data.felled) {
          const { scene, x, y } = entity;
          const hive = data.swarm
            ? entity.getComponent<HiveComponent>(ComponentName.HIVE)
            : undefined;
          if (hive) {
            hive.swarm();
            this.managers.sound.play.sfx(SoundName.BEE_SWARM, {
              position: hive.position,
            });
          }
          entity.getComponent<CrittersComponent>(ComponentName.CRITTERS)?.flush();
          if (entity.getComponent(ComponentName.FELLABLE))
            this.managers.sound.play.sfx(SoundName.TREE_FALL, {
              position: { x, y },
            });
          else if (entity.getComponent(ComponentName.MINEABLE))
            this.managers.sound.play.sfx(SoundName.RUIN_BREAK, {
              position: { x, y },
            });
          vfx.shaders.bounce(entity);
          scene.time.delayedCall(DURATION_EXTRACTION_BOUNCE, () => {
            vfx.emitters.puff(scene, x, y);
            this.managers.entities.remove(data.id);
          });
        } else if (!vfx.shaders.bouncing(entity)) vfx.shaders.bounce(entity);
      },
    );

    this.managers.socket.on(Event.ENTITY_WATER, (data: { id: string }) => {
      const entity = this.managers.entities.entities.get(data.id);
      if (!entity) return;

      const growable = entity.getComponent<GrowableComponent>(
        ComponentName.GROWABLE,
      );
      growable?.water();
    });

    this.managers.socket.on(
      Event.ENTITY_FEED,
      (data: { id: string; fedAt: number }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        entity.tame.fedAt = data.fedAt;
        vfx.emitters.hearts(entity.scene, entity.x, entity.y);
        this.managers.sound.play.sfx(SoundName.EAT, {
          position: { x: entity.x, y: entity.y },
        });
        handlers.sound.voice(entity);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_FOLLOW,
      (data: { id: string; tame: TameState }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        entity.tame = { ...data.tame };
        if (entity.tame.follows) handlers.behavior.follow(entity);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_MATURE,
      (data: { map: MapName; x: number; y: number }) => {
        const scene = this.scene.get(data.map) as Scene;
        vfx.emitters.puff(scene, data.x, data.y);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_LAY,
      (data: { id: string; bredAt: number }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        entity.tame.bredAt = data.bredAt;
        handlers.sound.voice(entity);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_MILK,
      (data: { id: string; milkedAt: number }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        entity.tame.milkedAt = data.milkedAt;
      },
    );

    this.managers.socket.on(
      Event.ENTITY_SHEAR,
      (data: { id: string; shornAt: number }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        entity.tame.shornAt = data.shornAt;
      },
    );

    this.managers.socket.on(
      Event.ENTITY_CAPTURE,
      (data: { id: string; x: number; y: number }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (!entity) return;

        this.managers.sound.play.sfx(SoundName.CATCH_SOUL, {
          position: { x: entity.x, y: entity.y },
        });

        this.tweens.add({
          targets: entity,
          x: data.x,
          y: data.y,
          scale: 0,
          alpha: 0,
          duration: 350,
          ease: "Cubic.easeIn",
          onComplete: () => this.managers.entities.remove(data.id),
        });
      },
    );

    this.managers.socket.on(Event.ENTITY_PACIFIED, (data: { id: string }) => {
      const entity = this.managers.entities.entities.get(data.id);
      if (!entity) return;

      this.managers.sound.play.sfx(SoundName.PACIFY, {
        position: { x: entity.x, y: entity.y },
      });

      const capturable = entity.getComponent<CapturableComponent>(
        ComponentName.CAPTURABLE,
      );
      capturable?.pacify();
    });

    this.managers.socket.on(Event.ENTITY_RESISTED, (data: { id: string }) => {
      const entity = this.managers.entities.entities.get(data.id);
      if (!entity) return;
      handlers.combat.resist(entity);
      handlers.sound.voice(entity, VOICE_RESIST_RATE);
    });

    this.managers.socket.on(Event.ENTITY_INPUT, (data: Partial<Input>) => {
      const entity = this.managers.entities.get(data.id!);
      entity?.update(data);
    });

    this.managers.socket.on(Event.ENTITY_HURT, (data: Hurt) => {
      const entity = this.managers.entities.entities.get(data.id);
      if (!entity) return;

      if (!data.isMiss && data.health < entity.health)
        this.managers.sound.play.sfx(SoundName.HIT, {
          position: { x: entity.x, y: entity.y },
        });

      handlers.combat.damage(entity, data.health, data.isCritical);
      handlers.behavior.react(entity, data.attackerId, true);
      handlers.combat.hurt(entity, data.health);
      handlers.combat.knockback(entity, data.knockback);

      if (data.reflected) handlers.combat.reflect(entity, data.attackerId);
      if (data.trigger)
        handlers.trigger.echo(entity, data.trigger, data.attackerId);
    });

    this.managers.socket.on(
      Event.ENTITY_HEAL,
      (data: { id: string; health: number }) => {
        const entity = this.managers.entities.entities.get(data.id);
        if (entity) entity.health = data.health;
      },
    );

    this.managers.socket.on(
      Event.EFFECT_APPLY,
      (data: { id: string; effect: ActiveEffect }) => {
        const target = this._affected(data.id);
        if (target) handlers.effects.apply(target, data.effect);
      },
    );

    this.managers.socket.on(
      Event.EFFECT_REMOVE,
      (data: { id: string; name: EffectName }) => {
        const target = this._affected(data.id);
        if (target) handlers.effects.remove(target, data.name);
      },
    );

    this.managers.socket.on(
      Event.ENTITY_DIALOGUE_RESPONSE,
      (data: DialogueResponse) => {
        handlers.dialogue.start(data);
      },
    );

    this.managers.socket.on(Event.ENTITY_SPOTTED_PLAYER, (data: Spot) => {
      const entity = this.managers.entities.get(data.entityId);
      if (!entity) return;

      handlers.behavior.react(entity, data.playerId, false);
    });

    this.managers.socket.on(
      Event.ENTITY_LOCK,
      (data: { entityId: string; facing?: Direction; by?: string }) => {
        this.managers.entities.lock(data.entityId, true, data.by);
        this.game.events.emit(Event.ENTITY_LOCK, data);

        const entity = this.managers.entities.get(data.entityId);
        if (!entity) return;

        if (data.facing) entity.setFacing(data.facing);

        entity.isLocked = true;
        entity.moving = [];
        entity.resync();

        if (entity.state !== StateName.IDLE)
          entity.transitionTo(StateName.IDLE);
        else entity.states?.get(StateName.IDLE)?.update(entity);
      },
    );

    this.managers.socket.on(Event.CUTSCENE_START, (data: EncounterStart) => {
      handlers.cutscene.start(this, data);

      const entity = this.managers.entities.entities.get(data.entityId);
      const theme = entity && configs.entities[entity.name]?.theme;
      if (entity && theme) this.managers.sound.boss.start(theme, entity.map);
    });

    this.managers.socket.on(Event.CUTSCENE_END, (data: string) => {
      handlers.cutscene.end(this, data);

      const entity = this.managers.entities.entities.get(data);
      const theme = entity && configs.entities[entity.name]?.theme;
      if (entity && theme) this.managers.sound.boss.fight(theme, entity.map);
    });

    this.game.events.on(Event.VILLAIN_ENCOUNTER, (data: string) => {
      this.managers.socket.emit(Event.VILLAIN_ENCOUNTER, data);
    });

    this.game.events.on(Event.CUTSCENE_READY, () => {
      this.managers.socket.emit(Event.CUTSCENE_READY);
    });

    this.managers.socket.on(Event.ENTITY_UNLOCK, (data: string) => {
      this.managers.entities.lock(data, false);
      this.game.events.emit(Event.ENTITY_UNLOCK, data);
    });

    this.managers.socket.on(
      Event.ENTITY_TOGGLE,
      (data: { id: string; isOpen: boolean }) => {
        this.managers.entities.toggle(data.id, data.isOpen);
      },
    );

    this.game.events.on(Event.ENTITY_TOGGLE, (data: string) => {
      this.managers.socket.emit(Event.ENTITY_TOGGLE, data);
    });

    this.game.events.on(Event.ENTITY_INPUT, (data: Partial<Input>) => {
      this.managers.socket.emit(Event.ENTITY_INPUT, data);
    });

    this.game.events.on(Event.ENTITY_PICKUP, (data: string) => {
      this.managers.socket.emit(Event.ENTITY_PICKUP, data);
    });

    this.game.events.on(Event.ENTITY_PLANT, (data: PlantData) => {
      this.managers.socket.emit(Event.ENTITY_PLANT, data);
      this.managers.sound.play.sfx(SoundName.PICKUP, {
        rate: 0.6 * (0.95 + Math.random() * 0.1),
      });
    });

    this.game.events.on(Event.ENTITY_HARVEST, (data: HarvestData) => {
      this.managers.socket.emit(Event.ENTITY_HARVEST, data);
    });

    this.managers.socket.on(Event.ENTITY_HARVEST, () => {
      this.managers.sound.play.sfx(SoundName.PICKUP);
    });

    this.managers.socket.on(Event.ITEM_DROP, () => {
      this.managers.sound.play.sfx(SoundName.PICKUP, {
        rate: 0.6 * (0.95 + Math.random() * 0.1),
      });
    });

    this.game.events.on(Event.ENTITY_FISH, (data: FishCatch) => {
      this.managers.socket.emit(Event.ENTITY_FISH, data);
    });

    this.game.events.on(Event.FISHING_PHASE, (data: FishingSync) => {
      this.managers.socket.emit(Event.FISHING_PHASE, data);
    });

    this.managers.socket.on(Event.FISHING_PHASE, (data: FishingSync) => {
      const player = this.managers.players.others.get(data.id);
      if (player?.state !== StateName.FISHING) return;

      const state = player.states?.get(StateName.FISHING);
      if (state instanceof Fishing) state.sync(player, data);
    });

    this.game.events.on(Event.EXTRACT_MATERIAL, (data: { id: string }) => {
      this.managers.socket.emit(Event.EXTRACT_MATERIAL, data);
    });

    this.game.events.on(Event.ENTITY_WATER, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_WATER, data);
    });

    this.game.events.on(Event.ENTITY_CAPTURE, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_CAPTURE, data);
    });

    this.game.events.on(
      Event.ENTITY_FEED,
      (data: { id: string; food: string }) => {
        this.managers.socket.emit(Event.ENTITY_FEED, data);
      },
    );

    this.game.events.on(
      Event.ENTITY_GROW,
      (data: { id: string; stage: number }) => {
        this.managers.socket.emit(Event.ENTITY_GROW, data);
      },
    );

    this.game.events.on(Event.ENTITY_MATURE, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_MATURE, data);
    });

    this.game.events.on(Event.ENTITY_LAY, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_LAY, data);
    });

    this.game.events.on(Event.ENTITY_MILK, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_MILK, data);
    });

    this.game.events.on(Event.ENTITY_SHEAR, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_SHEAR, data);
    });

    this.game.events.on(Event.ENTITY_BUTCHER, (data: { id: string }) => {
      const entity = this.managers.entities.entities.get(data.id);
      if (entity)
        this.managers.sound.play.sfx(SoundName.BUTCHER, {
          position: { x: entity.x, y: entity.y },
        });
      this.managers.socket.emit(Event.ENTITY_BUTCHER, data);
    });

    this.game.events.on(Event.ENTITY_WITHER, (data: { id: string }) => {
      this.managers.socket.emit(Event.ENTITY_WITHER, data);
    });

    this.game.events.on(
      Event.ENTITY_DIALOGUE_START,
      (data: { entityId: string; facing: Direction }) => {
        this.managers.socket.emit(Event.ENTITY_DIALOGUE_ITERATE, {
          entityId: data.entityId,
          nodeId: NodeId.GREETING,
          facing: data.facing,
        });
      },
    );

    this.game.events.on(Event.ENTITY_SPOTTED_PLAYER, (data: Spot) => {
      this.managers.socket.emit(Event.ENTITY_SPOTTED_PLAYER, data);
    });

    this.game.events.on(Event.ENTITY_FLEE, (data: string) => {
      this.managers.socket.emit(Event.ENTITY_FLEE, data);
    });

    EventBus.on(
      Event.ENTITY_DIALOGUE_CHOICE,
      (data: { entityId: string; nodeId: NodeId }) => {
        this.managers.socket.emit(Event.ENTITY_DIALOGUE_ITERATE, data);
      },
    );

    EventBus.on(Event.ENTITY_DIALOGUE_END, (data: string) => {
      this.managers.socket.emit(Event.ENTITY_DIALOGUE_END, data);
    });

    /**
     * Chunks
     */
    this.managers.socket.on(Event.CHUNK_DEACTIVATE, (data: string[]) => {
      if (this.managers.players.player?.isTransitioning) {
        this.dropped.deactivated.push(...data);
        return;
      }

      this.managers.entities.deactivate(data);
    });

    /**
     * Items
     */
    this.managers.socket.on(Event.INVENTORY_SYNC, (data: (Item | null)[]) => {
      const player = this.managers.players.player;
      if (!player) return;

      const inventory = player.getComponent<InventoryComponent>(
        ComponentName.INVENTORY,
      );
      inventory?.set(data);
      player.speed = handlers.move.speed(
        data,
        player.effects.keys(),
        player.robe,
      );
    });

    this.managers.socket.on(Event.ROBE_SYNC, (data: Item | null) => {
      this.managers.players.player?.setRobe(data);
    });

    this.managers.socket.on(
      Event.PLAYER_ROBE,
      (data: { id: string; robe: Item | null }) => {
        this.managers.players.others.get(data.id)?.setRobe(data.robe);
      },
    );

    this.managers.socket.on(Event.HOTBAR_SYNC, (data: (Slot | null)[]) => {
      const player = this.managers.players.player;
      if (!player) return;

      const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
      hotbar?.setSlots(data);
    });

    this.managers.socket.on(Event.SPELLBOOK_SYNC, (spells: SpellName[]) => {
      EventBus.emit(Event.SPELLBOOK_SYNC, spells);
    });

    EventBus.on(Event.ITEM_HAND_OVER, (data: { entityId: string }) => {
      this.managers.socket.emit(Event.ITEM_HAND_OVER, data);
    });

    EventBus.on(
      Event.FISHING_WEIGH,
      (data: { entityId: string; action?: string }) => {
        this.managers.socket.emit(Event.FISHING_WEIGH, data);
      },
    );

    EventBus.on(
      Event.VOLUME_SET,
      (data: { channel: ChannelName; value: number }) => {
        this.managers.sound.setVolume(data.channel, data.value);
      },
    );

    EventBus.on(Event.ITEM_CONSUME, (data: { name: string }) => {
      this.managers.socket.emit(Event.ITEM_CONSUME, data);
    });

    this.managers.socket.on(
      Event.ITEM_CONSUME,
      (data: { name: EntityName }) => {
        const consumable = configs.entities[data.name]?.components.find(
          (c) => c.name === ComponentName.CONSUMABLE,
        );
        if (
          consumable?.name === ComponentName.CONSUMABLE &&
          consumable.config.slots
        )
          return;

        this.managers.sound.play.sfx(SoundName.DRINK);
      },
    );

    EventBus.on(Event.ITEM_SOLIDIFY, (data: { index: number }) => {
      this.managers.socket.emit(Event.ITEM_SOLIDIFY, data);
    });

    EventBus.on(Event.INVENTORY_SORT, () => {
      this.managers.socket.emit(Event.INVENTORY_SORT);
    });

    EventBus.on(
      Event.ITEM_DROP,
      (data: { index: number; quantity?: number; zone?: SlotZone }) => {
        this.managers.socket.emit(Event.ITEM_DROP, data);
      },
    );

    EventBus.on(
      Event.ITEM_COURIER,
      (data: { index: number; quantity?: number }) => {
        this.managers.socket.emit(Event.ITEM_COURIER, data);
      },
    );

    EventBus.on(
      Event.SLOT_MOVE,
      (data: {
        source: SlotReference;
        target: SlotReference;
        type: SlotType;
        quantity?: number;
      }) => {
        this.managers.socket.emit(Event.SLOT_MOVE, data);

        if (
          (data.source.zone === SlotZone.INVENTORY &&
            data.target.zone === SlotZone.INVENTORY) ||
          (data.source.zone !== SlotZone.INVENTORY &&
            data.target.zone === SlotZone.INVENTORY)
        )
          this.managers.sound.play.sfx(SoundName.GRAB);

        if (
          data.target.zone === SlotZone.HOTBAR &&
          data.source.zone !== SlotZone.HOTBAR
        )
          this.managers.sound.play.sfx(SoundName.EQUIP);
      },
    );

    /**
     * Spells
     */
    EventBus.on(
      Event.SPELL_LEARN,
      (data: { entityName: EntityName; spell: SpellName }) => {
        this.managers.socket.emit(Event.SPELL_LEARN, {
          spell: data.spell,
          entity: data.entityName,
        });

        const player = this.managers.players.player;

        if (player) {
          const inventory = player.getComponent<InventoryComponent>(
            ComponentName.INVENTORY,
          );
          inventory?.remove(data.entityName);

          EventBus.emit(Event.SPELL_LEARN_CONFIRM, data.spell);
        }
      },
    );

    this.managers.socket.on(Event.SPELLS_SYNC, (spells: SpellName[]) => {
      EventBus.emit(Event.SPELLS_SYNC, spells);
    });

    this.managers.socket.on(Event.STORY_NEWS, (news: News) => {
      this.registry.set(Event.STORY_NEWS, news);
    });

    /**
     * Storage
     */
    this.game.events.on(Event.STORAGE_OPEN, (data: { entityId: string }) => {
      this.managers.socket.emit(Event.STORAGE_OPEN, {
        entityId: data.entityId,
      });
    });

    EventBus.on(Event.STORAGE_TAKE_ALL, (data: { entityId: string }) => {
      this.managers.socket.emit(Event.STORAGE_TAKE_ALL, data);
      this.managers.sound.play.sfx(SoundName.GRAB);
    });

    EventBus.on(Event.STORAGE_CLOSE, (data: string) => {
      this.managers.socket.emit(Event.STORAGE_CLOSE, { entityId: data });
      this.game.events.emit(Event.STORAGE_CLOSE, data);
    });

    /**
     * Crafter
     */
    EventBus.on(
      Event.CRAFTER_CRAFT,
      (data: {
        crafter: string;
        output: string;
        recipe?: number;
        entityId?: string;
        count?: number;
      }) => {
        this.managers.socket.emit(Event.CRAFTER_CRAFT, data);
      },
    );

    EventBus.on(Event.ECONOMY_UPGRADE, () => {
      this.managers.socket.emit(Event.ECONOMY_UPGRADE);
    });

    EventBus.on(Event.ECONOMY_IMPROVE, (data: { name: string }) => {
      this.managers.socket.emit(Event.ECONOMY_IMPROVE, data);
    });

    this.managers.socket.on(
      Event.STORAGE_SYNC,
      (data: { entityId: string; slots: (Item | null)[] }) => {
        this.game.events.emit(Event.STORAGE_CONFIRM, data.entityId);
        const storage = this.managers.entities.entities
          .get(data.entityId)
          ?.getComponent<StorageComponent>(ComponentName.STORAGE);
        EventBus.emit(Event.STORAGE_OPEN, {
          entityId: data.entityId,
          slots: data.slots.length,
          quiet: !!storage?.sound,
        });
        EventBus.emit(Event.STORAGE_SYNC, data);
      },
    );

    /**
     * Economy
     */
    this.managers.socket.on(Event.ECONOMY_UPDATE, (data: EconomySnapshot) => {
      EventBus.emit(Event.ECONOMY_UPDATE, data);
    });

    this.managers.socket.on(Event.CRAFTER_CRAFT, () => {
      this.managers.sound.play.sfx(SoundName.COLLECT);
    });

    this.managers.socket.on(Event.ITEM_COURIER, () => {
      this.managers.sound.play.sfx(SoundName.COLLECT);
    });

    this.managers.socket.on(Event.ERRAND_FINISH, () => {
      this.managers.sound.play.sfx(SoundName.ERRAND, { rate: 1 });
    });

    this.managers.socket.on(Event.NOTIFY, (notice: Notice) => {
      EventBus.emit(Event.NOTIFY, notice);

      if (
        notice.kind === NoticeKind.TIER ||
        notice.kind === NoticeKind.IMPROVEMENT ||
        notice.kind === NoticeKind.SPELL
      )
        this.managers.sound.play.sfx(SoundName.ACHIEVEMENT, { rate: 1 });
    });

    this.managers.socket.on(
      Event.STORE_SYNC,
      (data: Record<string, number>) => {
        EventBus.emit(Event.STORE_SYNC, data);
      },
    );

    /**
     * Shared
     */
    this.game.events.on(Event.HIT, (data: Hit) => {
      this.managers.socket.emit(Event.HIT, data);
    });

    this.game.events.on(Event.PLAYER_FALL, () => {
      this.managers.socket.emit(Event.PLAYER_FALL);
    });

    this.game.events.on(
      Event.ENTITY_CAST,
      (data: { id: string; name: SpellName }) => {
        this.managers.socket.emit(Event.ENTITY_CAST, data);
      },
    );

    this.game.events.on(
      Event.PLAYER_CAST,
      (data: { name: SpellName; targetId?: string }) => {
        this.managers.socket.emit(Event.PLAYER_CAST, data);

        const sound = configs.spells[data.name]?.sounds?.cast;
        if (sound) this.managers.sound.play.sfx(sound);
      },
    );

    /**
     * Party
     */
    this.managers.socket.on(Event.PARTY_START_LOADING, (map: MapName) => {
      handlers.ui.backdrop.show({ tips: true, map });
    });

    this.managers.socket.on(
      Event.PARTY_START,
      (data: {
        map: MapName;
        tilemap: TiledMap | null;
        spawn: { x: number; y: number };
        players: PlayerConfig[];
        landmarks: Landmark[];
      }) => {
        const scene = this.scene.get(data.map) as SublevelScene;

        scene.landmarks = data.landmarks ?? [];

        const onReady = () => {
          if (this.managers.daycycle.phase)
            this.managers.daycycle.setPhase(
              this.managers.daycycle.phase,
              false,
            );

          this.managers.weather.setWeather(this.managers.weather.weather, false);

          const localId = this.managers.players.player?.id;
          const config = data.players.find((p) => p.id === localId);

          if (config) {
            this.scene.bringToTop(data.map);
            handlers.player.swap(config, this);
          } else scene.scene.sleep();

          data.players
            .filter((p) => p.id !== localId)
            .forEach((config) => this.managers.players.add(config, false));

          EventBus.emit(Event.PARTY_START_READY);
          handlers.ui.backdrop.hide(this, data.map);
        };

        if (!data.tilemap) {
          onReady();
          return;
        }

        if (scene.scene.isActive() || scene.scene.isSleeping()) {
          scene.rebuild(data.tilemap);
          onReady();
          return;
        }

        this.cache.tilemap.add(data.map, {
          format: Phaser.Tilemaps.Formats.TILED_JSON,
          data: data.tilemap,
        });

        this.scene.launch(data.map);
        scene.events.once(Phaser.Scenes.Events.CREATE, onReady);
      },
    );

    this.managers.socket.on(Event.PARTY_LIST, (data: Party[]) => {
      EventBus.emit(Event.PARTY_LIST, data);
    });

    this.managers.socket.on(Event.PARTY_CREATE, (data: Party) => {
      EventBus.emit(Event.PARTY_CREATE, data);
    });

    this.managers.socket.on(Event.PARTY_UPDATE, (data: Party) => {
      EventBus.emit(Event.PARTY_UPDATE, data);
    });

    this.managers.socket.on(Event.PARTY_LEAVE, () => {
      EventBus.emit(Event.PARTY_LEAVE);
    });

    EventBus.on(Event.PARTY_CREATE_REQUEST, () => {
      this.managers.socket.emit(Event.PARTY_CREATE);
    });

    EventBus.on(Event.PARTY_JOIN_REQUEST, (id: string) => {
      this.managers.socket.emit(Event.PARTY_JOIN, id);
    });

    EventBus.on(Event.PARTY_LEAVE_REQUEST, () => {
      this.managers.socket.emit(Event.PARTY_LEAVE);
    });

    EventBus.on(Event.PARTY_START_REQUEST, () => {
      this.managers.socket.emit(Event.PARTY_START);
    });

    /**
     * Sleep
     */
    this.game.events.on(
      Event.PLAYER_SLEEP_REQUEST,
      (data: { entityId: string }) => {
        this.managers.socket.emit(Event.PLAYER_SLEEP, data);
      },
    );

    this.game.events.on(
      Event.PLAYER_WAKE_REQUEST,
      (data: { direction?: Direction }) => {
        this.managers.socket.emit(Event.PLAYER_WAKE, data);
      },
    );

    EventBus.on(Event.PLAYER_WAKE_REQUEST, () => {
      this.managers.socket.emit(Event.PLAYER_WAKE, {});
    });

    this.managers.socket.on(
      Event.PLAYER_SLEEP,
      (data: { id: string; entityId: string; x: number; y: number }) => {
        const player = this.managers.players.get(data.id);
        if (!player) return;

        player.bed = data.entityId;
        player.setPosition(data.x, data.y);

        if (player.state !== StateName.SLEEPING)
          player.transitionTo(StateName.SLEEPING);

        if (player === this.managers.players.player)
          EventBus.emit(Event.PLAYER_SLEEP);
      },
    );

    this.managers.socket.on(
      Event.PLAYER_SLEEP_DENIED,
      (data: { entityId: string }) => {
        const player = this.managers.players.player;
        if (!player || player.bed !== data.entityId) return;

        player.bed = undefined;
      },
    );

    this.managers.socket.on(
      Event.PLAYER_WAKE,
      (data: { id: string; x: number; y: number }) => {
        const player = this.managers.players.get(data.id);
        if (!player) return;

        player.bed = undefined;
        player.setPosition(data.x, data.y);

        if (player.state === StateName.SLEEPING)
          player.transitionTo(StateName.IDLE);

        if (player === this.managers.players.player)
          EventBus.emit(Event.PLAYER_WAKE);
      },
    );

    /**
     * Sublevels
     */
    this.managers.socket.on(Event.SUBLEVEL_START_LOADING, (map: MapName) => {
      handlers.ui.backdrop.show({ tips: true, map });
    });

    this.managers.socket.on(
      Event.SUBLEVEL_START,
      (data: {
        map: MapName;
        tilemap: TiledMap;
        spawn: { x: number; y: number };
        players: (PlayerConfig | RemotePlayer)[];
        landmarks: Landmark[];
      }) => {
        const scene = this.scene.get(data.map) as SublevelScene;

        scene.landmarks = data.landmarks ?? [];

        const onReady = () => {
          const localId = this.managers.players.player?.id;
          const config = data.players.find(
            (p): p is PlayerConfig => p.id === localId,
          );

          if (config) {
            this.scene.bringToTop(data.map);
            handlers.player.swap(config, this);
          } else scene.scene.sleep();

          data.players
            .filter((p) => p.id !== localId)
            .forEach((config) => this.managers.players.add(config, false));

          handlers.ui.backdrop.hide(this, data.map);
        };

        if (scene.scene.isActive() || scene.scene.isSleeping()) {
          scene.rebuild(data.tilemap);
          onReady();
          return;
        }

        this.cache.tilemap.add(data.map, {
          format: Phaser.Tilemaps.Formats.TILED_JSON,
          data: data.tilemap,
        });

        this.scene.launch(data.map);
        scene.events.once(Phaser.Scenes.Events.CREATE, onReady);
      },
    );

    /**
     * Death
     */
    this.managers.socket.on(Event.PLAYER_DEATH, (data: Death) => {
      const isLocal = this.managers.players.player?.id === data.id;
      const player = isLocal
        ? this.managers.players.player
        : this.managers.players.others.get(data.id);

      if (player && data.fell) handlers.player.land(player, data.x, data.y);
      else if (player) player.transitionTo(StateName.DEAD);

      if (isLocal) EventBus.emit(Event.PLAYER_HEALTH, 0);

      EventBus.emit(Event.PLAYER_DEATH, data);
    });

    this.managers.socket.on(
      Event.PLAYER_REVIVE,
      (data: { id: string; x: number; y: number; health: number }) => {
        const isLocal = this.managers.players.player?.id === data.id;
        const player = isLocal
          ? this.managers.players.player
          : this.managers.players.others.get(data.id);

        if (player) {
          player.setPosition(data.x, data.y);
          player.health = data.health;
          player.transitionTo(StateName.IDLE);
        }

        if (isLocal) {
          EventBus.emit(Event.PLAYER_HEALTH, data.health);

          this.game.events.emit(Event.CAMERA_FOLLOW, {
            key: this.managers.players.player!.map,
            player: this.managers.players.player!,
          });
        }

        EventBus.emit(Event.PLAYER_REVIVE, data);
      },
    );

    this.managers.socket.on(Event.PLAYER_HEALTH, (health: number) => {
      const player = this.managers.players.player;
      if (!player) return;

      player.health = health;
      EventBus.emit(Event.PLAYER_HEALTH, health);
    });

    this.managers.socket.on(Event.PLAYER_MAX_HEALTH, (maxHealth: number) => {
      const player = this.managers.players.player;
      if (!player) return;

      player.maxHealth = maxHealth;
      EventBus.emit(Event.PLAYER_MAX_HEALTH, maxHealth);
    });

    this.managers.socket.on(Event.PLAYER_MANA, (mana: number) => {
      const player = this.managers.players.player;
      if (!player) return;

      player.mana = mana;
      EventBus.emit(Event.PLAYER_MANA, mana);
    });

    this.managers.socket.on(
      Event.PLAYER_REAP,
      (data: { x: number; y: number }) => {
        const player = this.managers.players.player;
        if (player) handlers.trigger.reap(player, data.x, data.y);
      },
    );

    this.managers.socket.on(Event.PLAYER_MAX_MANA, (maxMana: number) => {
      const player = this.managers.players.player;
      if (!player) return;

      player.maxMana = maxMana;
      EventBus.emit(Event.PLAYER_MAX_MANA, maxMana);
    });

    this.managers.socket.on(Event.PLAYER_INVENTORY_WIPE, () => {
      const player = this.managers.players.player;
      if (!player) return;

      const inventory = player.getComponent<InventoryComponent>(
        ComponentName.INVENTORY,
      );
      inventory?.clear();
    });

    this.managers.socket.on(Event.PARTY_WIPE, (data: Wipe) => {
      const player = this.managers.players.player;
      if (!player) return;

      if (data.lost.length)
        player
          .getComponent<InventoryComponent>(ComponentName.INVENTORY)
          ?.clear();

      this.managers.sound.boss.stop();
      this.managers.sound.play.sfx(SoundName.LOSE, { rate: 1, direct: true });
      EventBus.emit(Event.PARTY_WIPE, {
        ...data,
        duration: this.managers.sound.getDuration(SoundName.LOSE),
      });
    });
  }

  shutdown(): void {
    clearTimeout(this.joining);
    this.managers.socket.disconnect();
  }

  private _watchConnection(): void {
    this.joining = setTimeout(
      () => disconnect.leave("The world didn't respond"),
      JOIN_TIMEOUT,
    );

    this.managers.socket.on("disconnect", (reason: string) => {
      if (reason === "io client disconnect") return;
      disconnect.leave("Disconnected from the world");
    });
  }

  private _ambience(): void {
    const player = this.managers.players.player;
    if (!player || player.isTransitioning) return;

    const scene = this.scene.get(player.map) as Scene;
    handlers.sound.sync(this, player.map, scene.band);
  }

  private _affected(id: string): Entity | undefined {
    return this.managers.entities.entities.get(id) ?? this.managers.players.get(id);
  }
}
