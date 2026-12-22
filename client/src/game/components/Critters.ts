import { ComponentName, CritterName, CrittersConfig } from "@server/types";
import { CRITTER_FLOCK_AMBIENT, CRITTER_TICK } from "@server/globals";
import { Component } from "./Component";
import { Entity } from "../Entity";
import { critter, type Critter, type CritterContext } from "../critters";
import { flies } from "../critters/flies";
import { frog } from "../critters/frog";
import { birds } from "../critters/birds";
import { flutter } from "../critters/flutter";
import { fireflies } from "../critters/fireflies";

const create = (entity: Entity, kind: CritterName): Critter => {
  if (kind === CritterName.FLIES) return flies.create(entity);
  if (kind === CritterName.FROG) return frog.create(entity);
  if (kind === CritterName.BIRDS) return birds.create(entity);
  if (kind === CritterName.FIREFLIES) return fireflies.create(entity);
  return flutter.create(entity, kind);
};

const threat = { x: 0, y: 0, distance: Infinity };

export class CrittersComponent extends Component {
  private static all = new Set<CrittersComponent>();
  private static elapsed = 0;
  private static ambient = 0;

  public name = ComponentName.CRITTERS;

  static tick(delta: number): void {
    for (const critters of CrittersComponent.all)
      if (critters.visible) critters._frame(delta);

    CrittersComponent.elapsed += delta;
    if (CrittersComponent.elapsed < CRITTER_TICK) return;
    CrittersComponent.elapsed = 0;

    for (const critters of CrittersComponent.all) critters._tick();

    CrittersComponent.ambient -= CRITTER_TICK;
    if (CrittersComponent.ambient > 0) return;
    CrittersComponent.ambient =
      CRITTER_FLOCK_AMBIENT[0] +
      Math.random() * (CRITTER_FLOCK_AMBIENT[1] - CRITTER_FLOCK_AMBIENT[0]);

    const ready: Critter[] = [];
    for (const critters of CrittersComponent.all)
      for (const c of critters.critters) if (c.ready?.()) ready.push(c);
    ready[Math.floor(Math.random() * ready.length)]?.flush?.();
  }

  private entity: Entity;
  private config: CrittersConfig;
  private critters: Critter[] = [];
  private visible = false;
  private reach = 0;

  constructor(entity: Entity, config: CrittersConfig) {
    super();
    this.entity = entity;
    this.config = config;
  }

  attach(): void {
    for (const kind of this.config.hosts)
      if (critter.hosted(this.entity, kind)) this.critters.push(create(this.entity, kind));

    for (const c of this.critters) this.reach = Math.max(this.reach, c.reach ?? 0);
    if (this.critters.length) CrittersComponent.all.add(this);
  }

  static startle(kind: CritterName, chance: number): void {
    for (const critters of CrittersComponent.all) {
      if (!critters.visible) continue;
      const view = critters.entity.scene.cameras.main.worldView;
      for (const c of critters.critters) {
        if (c.kind !== kind || Math.random() >= chance) continue;
        const angle = Math.random() * Math.PI * 2;
        const nearest = (x: number, y: number) => ({ x: x + Math.cos(angle), y: y + Math.sin(angle), distance: 0 });
        c.tick({ view, visible: true, active: true, nearest });
      }
    }
  }

  flush(): void {
    for (const c of this.critters) if (c.ready?.()) c.flush?.();
  }

  update(): void {}

  detach(): void {
    CrittersComponent.all.delete(this);
    for (const c of this.critters) c.destroy();
    this.critters = [];
  }

  private _frame(delta: number): void {
    for (const c of this.critters) c.frame(delta);
  }

  private _tick(): void {
    const { entity } = this;
    const view = entity.scene.cameras.main.worldView;
    this.visible = critter.visible(view, entity.x, entity.y, this.reach);

    for (const c of this.critters) {
      const context: CritterContext = {
        view,
        visible: this.visible,
        active: critter.active(entity, c.kind),
        nearest: this._nearest,
      };
      c.tick(context);
    }
  }

  private _nearest = (x: number, y: number) => {
    const players = this.entity.scene.managers.players;
    threat.distance = Infinity;

    const check = (player: Entity) => {
      const distance = Math.hypot(player.x - x, player.y - y);
      if (distance >= threat.distance) return;
      threat.x = player.x;
      threat.y = player.y;
      threat.distance = distance;
    };

    if (players.player) check(players.player);
    for (const other of players.others.values()) check(other);
    return threat;
  };
}
