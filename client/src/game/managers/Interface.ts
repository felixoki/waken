import { Entity } from "../Entity";
import { Villain } from "../Villain";
import { Scene } from "../scenes/Scene";
import EventBus from "../EventBus";
import { ComponentName, EntityName, Event } from "@server/types";
import { configs } from "@server/configs";

export type Bar = { id: string; health: number; maxHealth: number };
export type BarPosition = { id: string; x: number; y: number };

export class InterfaceManager {
  private scene: Scene;
  private shown = new Map<string, Bar>();
  private damaged: Entity[] = [];
  private positions: BarPosition[] = [];
  private boss = { visible: false, health: -1, maxHealth: -1 };

  constructor(scene: Scene) {
    this.scene = scene;
    scene.events.on(Phaser.Scenes.Events.SLEEP, this._hide, this);
    scene.game.events.on(Phaser.Core.Events.POST_RENDER, this._place, this);
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.SLEEP, this._hide, this);
    this.scene.game.events.off(
      Phaser.Core.Events.POST_RENDER,
      this._place,
      this,
    );
  }

  private _hide(): void {
    this._boss(null);
    this._clear();
  }

  private _clear(): void {
    this.damaged.length = 0;
    if (!this.shown.size) return;
    this.shown.clear();
    EventBus.emit(Event.ENTITIES_UPDATE, []);
  }

  update(): void {
    const player = this.scene.managers.players.player;
    const key = this.scene.scene.key;

    if (!player || player.map !== key) {
      this._clear();
      this._boss(null);
      return;
    }

    const damaged = this.damaged;
    damaged.length = 0;
    let villain: Villain | null = null;

    this.scene.managers.entities.entities.forEach((entity) => {
      if (entity.map !== key || !entity.hasComponent(ComponentName.DAMAGEABLE))
        return;

      if (entity.name === EntityName.VILLAIN && entity instanceof Villain)
        villain = entity;
      else if (entity.active && entity.health < entity.maxHealth)
        damaged.push(entity);
    });

    this.scene.managers.players.others.forEach((entity) => {
      if (
        entity.map === key &&
        entity.active &&
        entity.health < entity.maxHealth &&
        entity.hasComponent(ComponentName.DAMAGEABLE)
      )
        damaged.push(entity);
    });

    this._boss(villain);

    if (!this._changed()) return;

    const shown = this.shown;
    shown.clear();
    for (const e of damaged)
      shown.set(e.id, { id: e.id, health: e.health, maxHealth: e.maxHealth });

    EventBus.emit(Event.ENTITIES_UPDATE, [...shown.values()]);
  }

  private _changed(): boolean {
    if (this.damaged.length !== this.shown.size) return true;

    for (const e of this.damaged) {
      const bar = this.shown.get(e.id);
      if (!bar || bar.health !== e.health || bar.maxHealth !== e.maxHealth)
        return true;
    }

    return false;
  }

  private _place(): void {
    const damaged = this.damaged;
    if (!damaged.length || !this.scene.sys.isActive()) return;

    const positions = this.positions;
    const camera = this.scene.cameraManager;

    while (positions.length < damaged.length)
      positions.push({ id: "", x: 0, y: 0 });
    positions.length = damaged.length;

    for (let i = 0; i < damaged.length; i++) {
      const e = damaged[i];
      const p = positions[i];
      p.id = e.id;
      camera.toScreen(e.x, e.y, p);
    }

    EventBus.emit(Event.ENTITIES_MOVE, positions);
  }

  defeat(maxHealth: number): void {
    const boss = this.boss;
    boss.visible = false;
    boss.health = -1;
    boss.maxHealth = -1;

    EventBus.emit(Event.BOSS_UPDATE, {
      name: configs.entities[EntityName.VILLAIN]?.metadata?.name ?? "",
      health: 0,
      maxHealth,
    });
  }

  private _boss(villain: Villain | null): void {
    const visible =
      !!villain &&
      villain.active &&
      villain.health > 0 &&
      (villain.isEngaged || villain.health < villain.maxHealth);

    const health = visible ? villain!.health : -1;
    const maxHealth = visible ? villain!.maxHealth : -1;
    const boss = this.boss;

    if (
      boss.visible === visible &&
      boss.health === health &&
      boss.maxHealth === maxHealth
    )
      return;

    boss.visible = visible;
    boss.health = health;
    boss.maxHealth = maxHealth;

    EventBus.emit(
      Event.BOSS_UPDATE,
      visible
        ? {
            name: configs.entities[EntityName.VILLAIN]?.metadata?.name ?? "",
            health,
            maxHealth,
          }
        : null,
    );
  }
}
