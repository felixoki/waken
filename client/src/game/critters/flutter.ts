import { CritterName } from "@server/types";
import {
  CRITTER_CROP_RADIUS,
  CRITTER_FADE,
  CRITTER_FLUTTER_FLEE,
  CRITTER_FLUTTER_RADIUS,
  CRITTER_FLUTTER_REST,
  CRITTER_FLUTTER_SCARE,
} from "@server/globals";
import type { Entity } from "../Entity";
import { critter, type Critter, type CritterContext } from ".";

interface Kind {
  texture: string;
  species: number;
  speed: number;
  turn: number;
  flap: number;
  rest: number;
  bob: number;
  sway: number;
  radius: number;
  steer: number;
  salt: number;
  count?: number;
  lift?: number;
  front?: number;
  tame?: boolean;
  faces?: boolean;
}

const KINDS: Partial<Record<CritterName, Kind>> = {
  [CritterName.BUTTERFLIES]: {
    texture: "butterfly",
    species: 3,
    speed: 14,
    turn: 5,
    flap: 110,
    rest: 0.25,
    bob: 1.5,
    sway: 180,
    radius: CRITTER_FLUTTER_RADIUS,
    steer: 2.5,
    salt: 30,
  },
  [CritterName.MOTHS]: {
    texture: "moth",
    species: 1,
    speed: 22,
    turn: 9,
    flap: 50,
    rest: 0,
    bob: 0.8,
    sway: 180,
    radius: CRITTER_FLUTTER_RADIUS,
    steer: 2.5,
    salt: 20,
  },
  [CritterName.BEES]: {
    texture: "honeybee",
    species: 1,
    speed: 12,
    turn: 3,
    flap: 110,
    rest: 0,
    bob: 1,
    sway: 260,
    radius: CRITTER_CROP_RADIUS,
    steer: 1.2,
    salt: 40,
    count: 2,
    lift: 4,
    front: 20,
    tame: true,
    faces: true,
  },
  [CritterName.GNATS]: {
    texture: "fly",
    species: 1,
    speed: 16,
    turn: 5,
    flap: 0,
    rest: 0,
    bob: 1,
    sway: 260,
    radius: CRITTER_CROP_RADIUS,
    steer: 1.2,
    salt: 50,
    count: 2,
    lift: 4,
    front: 20,
    tame: true,
  },
};

const enum Mode {
  FLY,
  REST,
  FLEE,
}

interface Bug {
  sprite: Phaser.GameObjects.Sprite;
  frame: number;
  x: number;
  y: number;
  heading: number;
  mode: Mode;
  until: number;
  flap: number;
  open: boolean;
  phase: number;
}

const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export const flutter = {
  create: (entity: Entity, name: CritterName): Critter => {
    const kind = KINDS[name]!;
    const scene = entity.scene;
    const anchor = { x: entity.x, y: entity.y - (kind.lift ?? entity.displayHeight * 0.1) };
    const ground = entity.y + (kind.front ?? entity.displayHeight / 2 + 1);
    const { salt, radius } = kind;
    const count = kind.count ?? 1 + Math.floor(critter.roll(entity.id, salt) * 2);

    let shown = false;
    let visible = false;

    const bugs: Bug[] = Array.from({ length: count }, (_, i) => {
      const species = Math.floor(critter.roll(entity.id, salt + 1 + i) * kind.species);
      const x = anchor.x + (Math.random() - 0.5) * radius;
      const y = anchor.y + (Math.random() - 0.5) * radius * 0.6;
      return {
        sprite: scene.add
          .sprite(Math.round(x), Math.round(y), kind.texture, species * 2)
          .setDepth(1000 + ground)
          .setAlpha(0)
          .setVisible(false),
        frame: species * 2,
        x,
        y,
        heading: Math.random() * Math.PI * 2,
        mode: Mode.FLY,
        until: 0,
        flap: Math.random() * kind.flap,
        open: false,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const fade = (on: boolean) => {
      shown = on;
      for (const bug of bugs) {
        scene.tweens.killTweensOf(bug.sprite);
        if (on) {
          bug.x = anchor.x + (Math.random() - 0.5) * radius;
          bug.y = anchor.y + (Math.random() - 0.5) * radius * 0.6;
          bug.mode = Mode.FLY;
          bug.sprite.setVisible(visible);
        }
        scene.tweens.add({
          targets: bug.sprite,
          alpha: on ? 1 : 0,
          duration: CRITTER_FADE,
          onComplete: () => {
            if (!on) bug.sprite.setVisible(false);
          },
        });
      }
    };

    const step = (bug: Bug, delta: number, now: number) => {
      const dt = delta / 1000;

      if (bug.mode === Mode.REST) {
        if (now < bug.until) return;
        bug.mode = Mode.FLY;
      }

      if (bug.mode === Mode.FLEE && now > bug.until) bug.mode = Mode.FLY;

      bug.heading += (Math.random() - 0.5) * kind.turn * dt * 2;

      const dx = anchor.x - bug.x;
      const dy = anchor.y - bug.y;
      const distance = Math.hypot(dx, dy);

      if (bug.mode === Mode.FLY && distance > radius)
        bug.heading += wrap(Math.atan2(dy, dx) - bug.heading) * Math.min(1, kind.steer * dt);

      if (kind.faces) bug.sprite.setFlipX(Math.cos(bug.heading) < 0);

      const speed = bug.mode === Mode.FLEE ? kind.speed * 2.2 : kind.speed;
      bug.x += Math.cos(bug.heading) * speed * dt;
      bug.y += Math.sin(bug.heading) * speed * dt * 0.8;

      if (kind.flap) bug.flap -= delta;
      if (kind.flap && bug.flap <= 0) {
        bug.flap = kind.flap * (0.7 + Math.random() * 0.6);
        bug.open = !bug.open;
        bug.sprite.setFrame(bug.frame + (bug.open ? 1 : 0));
      }

      if (bug.mode === Mode.FLY && distance < 6 && Math.random() < kind.rest * dt) {
        bug.mode = Mode.REST;
        bug.until =
          now +
          CRITTER_FLUTTER_REST[0] +
          Math.random() * (CRITTER_FLUTTER_REST[1] - CRITTER_FLUTTER_REST[0]);
        bug.x = anchor.x + (Math.random() - 0.5) * 6;
        bug.y = anchor.y + (Math.random() - 0.5) * 4;
        bug.sprite.setFrame(bug.frame).setPosition(Math.round(bug.x), Math.round(bug.y));
        return;
      }

      bug.sprite.setPosition(
        Math.round(bug.x),
        Math.round(bug.y + Math.sin(now / kind.sway + bug.phase) * kind.bob),
      );
    };

    return {
      kind: name,
      tick: (context: CritterContext) => {
        if (context.active !== shown) fade(context.active);

        if (context.visible !== visible) {
          visible = context.visible;
          for (const bug of bugs) bug.sprite.setVisible(visible && shown);
        }

        if (!visible || !shown || kind.tame) return;

        const now = scene.time.now;
        for (const bug of bugs) {
          if (bug.mode === Mode.FLEE) continue;
          const threat = context.nearest(bug.x, bug.y);
          if (threat.distance > CRITTER_FLUTTER_SCARE) continue;
          bug.mode = Mode.FLEE;
          bug.until = now + CRITTER_FLUTTER_FLEE;
          bug.heading = Math.atan2(bug.y - threat.y, bug.x - threat.x);
        }
      },
      frame: (delta: number) => {
        if (!visible || !shown) return;
        const now = scene.time.now;
        for (const bug of bugs) step(bug, delta, now);
      },
      destroy: () => {
        for (const bug of bugs) {
          scene.tweens.killTweensOf(bug.sprite);
          bug.sprite.destroy();
        }
      },
    };
  },
};
