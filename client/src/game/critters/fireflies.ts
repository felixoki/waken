import { CritterName } from "@server/types";
import {
  CRITTER_FADE,
  CRITTER_FIREFLY_FLASH,
  CRITTER_FIREFLY_GLOW,
  CRITTER_FIREFLY_HOVER,
  CRITTER_FIREFLY_RADIUS,
  CRITTER_FIREFLY_SPEED,
} from "@server/globals";
import type { Entity } from "../Entity";
import { critter, type Critter, type CritterContext } from ".";

interface Fly {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  heading: number;
  turn: number;
  pace: number;
  hover: number;
  flash: number;
  next: number;
  phase: number;
}

const between = ([min, max]: [number, number]): number => min + Math.random() * (max - min);

const glow = (t: number): number => {
  if (t < 300) return CRITTER_FIREFLY_GLOW + (1 - CRITTER_FIREFLY_GLOW) * (t / 300);
  if (t < 450) return 1;
  if (t < 1150) return 1 - (1 - CRITTER_FIREFLY_GLOW) * ((t - 450) / 700);
  return CRITTER_FIREFLY_GLOW;
};

export const fireflies = {
  create: (entity: Entity): Critter => {
    const scene = entity.scene;
    const home = { x: entity.x, y: entity.y + entity.displayHeight / 2 - 18 };
    const count = critter.roll(entity.id, 40) < 0.35 ? 2 : 1;

    let level = 0;
    let target = 0;
    let visible = false;

    const flies: Fly[] = Array.from({ length: count }, () => ({
      sprite: scene.add
        .image(home.x, home.y, "firefly")
        .setTint(0xe2ff78)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(Number.MAX_SAFE_INTEGER)
        .setAlpha(0)
        .setVisible(false),
      x: home.x + (Math.random() - 0.5) * 20,
      y: home.y + (Math.random() - 0.5) * 10,
      heading: Math.random() * Math.PI * 2,
      turn: 0,
      pace: 0.7 + Math.random() * 0.6,
      hover: 0,
      flash: -Math.random() * CRITTER_FIREFLY_FLASH[1],
      next: between(CRITTER_FIREFLY_FLASH),
      phase: Math.random() * Math.PI * 2,
    }));

    const show = () => {
      for (const fly of flies) fly.sprite.setVisible(visible && level > 0);
    };

    const step = (fly: Fly, delta: number, now: number) => {
      const dt = delta / 1000;

      fly.turn += (Math.random() - 0.5) * 6 * dt;
      fly.turn *= Math.pow(0.25, dt);
      fly.heading += fly.turn * dt;

      const dx = home.x - fly.x;
      const dy = home.y - fly.y;
      if (Math.hypot(dx, dy) > CRITTER_FIREFLY_RADIUS) {
        const error = Math.atan2(dy, dx) - fly.heading;
        fly.heading += Math.atan2(Math.sin(error), Math.cos(error)) * Math.min(1, 1.2 * dt);
      }

      if (fly.hover > 0) fly.hover -= delta;
      else if (Math.random() < 0.08 * dt) fly.hover = between(CRITTER_FIREFLY_HOVER);

      const speed = CRITTER_FIREFLY_SPEED * fly.pace * (fly.hover > 0 ? 0.2 : 1);
      fly.x += Math.cos(fly.heading) * speed * dt;
      fly.y += Math.sin(fly.heading) * speed * dt * 0.6;

      fly.flash += delta;
      if (fly.flash > fly.next) {
        fly.flash = 0;
        fly.next = between(CRITTER_FIREFLY_FLASH);
      }

      fly.sprite
        .setPosition(Math.round(fly.x), Math.round(fly.y + Math.sin(now / 900 + fly.phase) * 1.5))
        .setAlpha(glow(fly.flash) * level);
    };

    return {
      kind: CritterName.FIREFLIES,
      reach: CRITTER_FIREFLY_RADIUS,
      tick: (context: CritterContext) => {
        target = context.active ? 1 : 0;
        if (context.visible === visible) return;
        visible = context.visible;
        if (!visible) level = target;
        show();
      },
      frame: (delta: number) => {
        if (!visible) return;
        if (level !== target) {
          const change = delta / CRITTER_FADE;
          level = target > level ? Math.min(target, level + change) : Math.max(target, level - change);
          show();
        }
        if (level <= 0) return;
        const now = scene.time.now;
        for (const fly of flies) step(fly, delta, now);
      },
      destroy: () => {
        for (const fly of flies) fly.sprite.destroy();
      },
    };
  },
};
