import {
  ComponentName,
  EntityName,
  Event,
  NoticeKind,
  SlotType,
  SoundName,
  Warning,
} from "@server/types";
import { BUILD_MAPS } from "@server/globals";
import { handlers } from "../handlers";
import EventBus from "../EventBus";
import type { MainScene } from "../scenes/Main";
import type { Scene } from "../scenes/Scene";
import type { Entity } from "../Entity";
import type { HotbarComponent } from "../components/Hotbar";

const VALID_TINT = 0x66ff66;
const INVALID_TINT = 0xff6666;
const RECHECK = 200;

export class BuildManager {
  private main: MainScene;

  private active: EntityName | null = null;
  private scene: Scene | null = null;
  private ghost: Phaser.GameObjects.Sprite | null = null;
  private highlight: Phaser.GameObjects.Graphics | null = null;
  private pulse: Phaser.Tweens.Tween | null = null;
  private valid = false;
  private store: Record<string, number> = {};
  private checked = {
    x: NaN,
    y: NaN,
    name: null as EntityName | null,
    store: this.store,
    count: 0,
    at: 0,
  };

  constructor(main: MainScene) {
    this.main = main;

    EventBus.on(Event.BUILD_SELECT, (name: EntityName | null) => {
      this.active = name;
      this._destroyGhost();
      if (name) this._hint();
    });

    EventBus.on(Event.STORE_SYNC, (store: Record<string, number>) => {
      this.store = store;
    });
  }

  update(): void {
    const player = this.main.managers.players.player;
    const input = player?.inputManager;

    if (
      !this.active ||
      !player ||
      !BUILD_MAPS.has(player.map) ||
      !this._hammerEquipped(player)
    ) {
      input?.useLeftClick();
      input?.useRightClick();
      this._hide();
      return;
    }

    const scene = player.scene as Scene;
    const world = input?.getPointer() ?? { x: player.x, y: player.y };

    const { x, y } = handlers.build.snap(this.active, world.x, world.y);
    const key = handlers.build.ghostTexture(
      scene,
      this.active,
      x,
      y,
      player,
      this.main,
    );
    if (!key) return;

    this._ensureVisuals(scene, key);
    if (!this.ghost || !this.highlight) return;
    if (this.ghost.texture.key !== key) this.ghost.setTexture(key);

    const now = this.main.time.now;
    const count = this.main.managers.entities.entities.size;
    const checked = this.checked;

    if (
      x !== checked.x ||
      y !== checked.y ||
      this.active !== checked.name ||
      this.store !== checked.store ||
      count !== checked.count ||
      now - checked.at >= RECHECK
    ) {
      this.valid = handlers.build.placeable(
        this.active,
        x,
        y,
        player,
        this.main,
        this.store,
      );
      checked.x = x;
      checked.y = y;
      checked.name = this.active;
      checked.store = this.store;
      checked.count = count;
      checked.at = now;
    }

    this.ghost.setTint(this.valid ? VALID_TINT : INVALID_TINT);

    this.ghost
      .setPosition(x, y)
      .setDepth(2000 + y)
      .setVisible(true);
    this.highlight
      .setPosition(x, y)
      .setDepth(2001 + y)
      .setVisible(true);

    if (input?.useRightClick()) {
      const id = handlers.build.target(world.x, world.y, player, this.main);

      if (id)
        this.main.managers.socket.emit(Event.BUILD_DESTROY, {
          map: player.map,
          id,
        });
        
      return;
    }

    if (input?.useLeftClick() && this.valid) {
      this.main.managers.socket.emit(Event.BUILD_PLACE, {
        name: this.active,
        map: player.map,
        x,
        y,
        clears: handlers.build.clears(this.active, x, y, player, this.main),
      });
      this.main.managers.sound.play.sfx(SoundName.BUILD_PLACE, {
        position: { x, y },
      });
      this.checked.at = -Infinity;
    }
  }

  private _hint(): void {
    const player = this.main.managers.players.player;
    if (!player) return;

    if (!BUILD_MAPS.has(player.map))
      EventBus.emit(Event.NOTIFY, {
        kind: NoticeKind.WARN,
        warning: Warning.NO_BUILD,
      });
    else if (!this._hammerEquipped(player))
      EventBus.emit(Event.NOTIFY, {
        kind: NoticeKind.WARN,
        warning: Warning.NEEDS_TOOL,
        entity: EntityName.HAMMER,
      });
  }

  private _hammerEquipped(player: Entity): boolean {
    const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
    const slot = hotbar?.get();
    return (
      !!slot &&
      slot.type === SlotType.ENTITY &&
      slot.item.name === EntityName.HAMMER
    );
  }

  private _ensureVisuals(scene: Scene, key: string): void {
    if (this.scene !== scene) {
      this._destroyAll();
      this.scene = scene;
    }

    if (!this.highlight) this._buildHighlight(scene);
    if (!this.ghost) this._buildGhost(scene, key);
  }

  private _buildHighlight(scene: Scene): void {
    const S = 7;
    const L = 4;

    const g = scene.add.graphics();
    g.lineStyle(1.5, 0xffffff, 0.9);
    g.lineBetween(-S, -S, -S + L, -S);
    g.lineBetween(-S, -S, -S, -S + L);
    g.lineBetween(S, -S, S - L, -S);
    g.lineBetween(S, -S, S, -S + L);
    g.lineBetween(-S, S, -S + L, S);
    g.lineBetween(-S, S, -S, S - L);
    g.lineBetween(S, S, S - L, S);
    g.lineBetween(S, S, S, S - L);

    this.pulse = scene.tweens.add({
      targets: g,
      scale: { from: 0.96, to: 1.04 },
      duration: 600,
      ease: "Sine.InOut",
      yoyo: true,
      repeat: -1,
    });

    this.highlight = g;
  }

  private _buildGhost(scene: Scene, key: string): void {
    this.ghost = scene.add
      .sprite(0, 0, key)
      .setOrigin(0.5, 0.5)
      .setAlpha(0.5)
      .setVisible(false);
  }

  private _hide(): void {
    this.ghost?.setVisible(false);
    this.highlight?.setVisible(false);
    this.valid = false;
    this.checked.at = -Infinity;
  }

  private _destroyGhost(): void {
    this.ghost?.destroy();
    this.ghost = null;
  }

  private _destroyAll(): void {
    this._destroyGhost();
    this.pulse?.remove();
    this.pulse = null;
    this.highlight?.destroy();
    this.highlight = null;
  }
}
