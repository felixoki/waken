import {
  ComponentName,
  DamageType,
  EffectName,
  Event,
  SoundName,
  SpellConfig,
} from "@server/types";
import {
  EFFECT_DEPTH_BIAS,
  GREASE_CELL,
  GREASE_CLEARANCE,
  GREASE_EMBER,
  GREASE_FLAME_FRAME,
  GREASE_FRAME,
  GREASE_HEADROOM,
  GREASE_LIGHT,
  GREASE_OIL,
  GREASE_ROLL,
  GREASE_SEEP,
  GREASE_SHIMMER,
  GREASE_SHORE,
  GREASE_SOOT,
  GREASE_SOOT_COLORS,
  GREASE_STEP,
  GREASE_TRAVEL,
  GREASE_VOLUME,
} from "@server/globals";
import type { Scene } from "../scenes/Scene";
import type { Entity } from "../Entity";
import type { Hitbox } from "../Hitbox";
import { depth } from "../vfx/depth";
import { light } from "./light";
import { water } from "./water";

export interface Lobe {
  x: number;
  y: number;
  start: number;
}

export interface Pool {
  ownerId: string;
  config: SpellConfig;
  seed: number;
  born: number;
  x: number;
  y: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  amount: Float32Array;
  stamp: Float32Array;
  lit: Float32Array;
  drift: Float32Array;
  current: Float32Array;
  grain: Float32Array;
  tone: Uint8Array;
  mask: Uint8Array;
  clean: Uint8Array;
  settled: number;
  first: number;
  last: number;
  cells: number;
  step: number;
  shimmer: number;
  check: number;
  ground: Phaser.Textures.CanvasTexture;
  flames: Phaser.Textures.CanvasTexture;
  pixels: ImageData;
  words: Uint32Array;
  images: Phaser.GameObjects.Image[];
  hits: Map<string, number>;
  light?: Phaser.GameObjects.Light;
  sound?: Phaser.Sound.BaseSound;
}

const FLAMES = "grease_flames";
const FLAME_SMALL = { y: 0, w: 16, h: 24 };
const FLAME_BIG = { y: 24, w: 16, h: 20 };
const SCAN = 100;
const CROSS = [1, 0, -1, 0, 0, 1, 0, -1];

let serial = 0;

const hash = (x: number, y: number): number => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const vnoise = (x: number, y: number): number => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};

const clamp = (v: number): number => Math.max(0, Math.min(1, v));

const abgr = (rgb: number): number =>
  (0xff000000 |
    ((rgb & 0xff) << 16) |
    (rgb & 0xff00) |
    ((rgb >> 16) & 0xff)) >>>
  0;

const OIL = GREASE_OIL.map(abgr);
const SOOT = GREASE_SOOT_COLORS.map(abgr);
const EMBER = GREASE_EMBER.map(abgr);

const reach = (r: number): number => {
  const f = clamp((r - 8) / (GREASE_ROLL - 8));
  return (1 - Math.cbrt(1 - f)) * GREASE_TRAVEL;
};

export const grease = {
  seed: (x: number, y: number): number =>
    Math.floor(hash(Math.round(x), Math.round(y)) * 1000),

  lay: (
    scene: Scene,
    ownerId: string,
    config: SpellConfig,
    lobes: Lobe[],
    direction: { x: number; y: number },
    seed: number,
  ): Pool | null => {
    if (!config.pool) return null;

    const margin = GREASE_ROLL * 1.6;
    const left = Math.min(...lobes.map((l) => l.x)) - margin;
    const top = Math.min(...lobes.map((l) => l.y)) - margin;
    const right = Math.max(...lobes.map((l) => l.x)) + margin;
    const bottom = Math.max(...lobes.map((l) => l.y)) + margin;

    const x = Math.floor(left / GREASE_CELL) * GREASE_CELL;
    const y = Math.floor(top / GREASE_CELL) * GREASE_CELL;
    const cols = Math.ceil((right - x) / GREASE_CELL);
    const rows = Math.ceil((bottom - y) / GREASE_CELL);
    const width = cols * GREASE_CELL;
    const height = rows * GREASE_CELL;
    const count = cols * rows;

    const amount = new Float32Array(count);
    const stamp = new Float32Array(count).fill(Infinity);
    const drift = new Float32Array(count);
    let settled = 0;
    let cells = 0;

    for (let gy = 0; gy < rows; gy++)
      for (let gx = 0; gx < cols; gx++) {
        const k = gy * cols + gx;
        const cx = x + gx * GREASE_CELL + GREASE_CELL / 2;
        const cy = y + gy * GREASE_CELL + GREASE_CELL / 2;
        drift[k] = vnoise(cx * 0.08 + seed, cy * 0.08);
        if (scene.water && water.smooth(scene.water, cx, cy) > GREASE_SHORE) continue;

        lobes.forEach((lobe, i) => {
          const dx = cx - lobe.x;
          const dy = cy - lobe.y;
          const along = dx * direction.x + dy * direction.y;
          const across = -dx * direction.y + dy * direction.x;
          const lean = along - GREASE_ROLL * 0.55 + 0.012 * across * across;
          const e = Math.hypot(
            lean / (GREASE_ROLL * 0.62),
            across / (GREASE_ROLL * 0.78),
          );
          const a =
            1.35 - e + (vnoise(cx * 0.1 + seed + i * 2.9, cy * 0.1) - 0.5) * 0.7;
          if (a <= 0.35) return;

          stamp[k] = Math.min(stamp[k], lobe.start + reach(Math.max(0, along)));
          amount[k] = Math.max(amount[k], Math.min(1, a));
        });

        if (amount[k] <= 0) continue;
        cells++;
        settled = Math.max(settled, stamp[k] + GREASE_SEEP);
      }

    const grain = new Float32Array((width + 2) * (height + 2));
    const tone = new Uint8Array(width * height);

    for (let py = -1; py <= height; py++)
      for (let px = -1; px <= width; px++) {
        const wx = x + px;
        const wy = y + py;
        grain[(py + 1) * (width + 2) + px + 1] =
          (vnoise(wx * 0.18 + seed, wy * 0.18) - 0.5) * 0.2 +
          (vnoise(wx * 0.45 + 5, wy * 0.45 + seed) - 0.5) * 0.12;

        if (px < 0 || py < 0 || px >= width || py >= height) continue;

        tone[py * width + px] =
          (vnoise(wx * 0.09 + 3, wy * 0.09 + seed) > 0.62 ? 1 : 0) |
          (vnoise(wx * 0.2 + 7, wy * 0.2 + seed) > 0.58 ? 2 : 0);
      }

    const id = serial++;
    const ground = scene.textures.createCanvas(`grease_${id}`, width, height);
    const flames = scene.textures.createCanvas(
      `grease_flames_${id}`,
      width,
      height + GREASE_HEADROOM,
    );
    if (!ground || !flames) return null;

    ground.setFilter(Phaser.Textures.FilterMode.NEAREST);
    flames.setFilter(Phaser.Textures.FilterMode.NEAREST);

    const below = scene.add.image(x, y, ground).setOrigin(0, 0).setDepth(999);
    const above = scene.add
      .image(x, y - GREASE_HEADROOM, flames)
      .setOrigin(0, 0)
      .setDepth(depth.at(y + height / 2, EFFECT_DEPTH_BIAS));

    const pixels = ground.getContext().createImageData(width, height);

    const pool: Pool = {
      ownerId,
      config,
      seed,
      born: scene.time.now,
      x,
      y,
      cols,
      rows,
      width,
      height,
      amount,
      stamp,
      lit: new Float32Array(count).fill(Infinity),
      drift,
      current: new Float32Array(count),
      grain,
      tone,
      mask: new Uint8Array((width + 2) * (height + 2)),
      clean: new Uint8Array((width + 2) * (height + 2)),
      settled,
      first: Infinity,
      last: -Infinity,
      cells,
      step: -1,
      shimmer: -1,
      check: 0,
      ground,
      flames,
      pixels,
      words: new Uint32Array(pixels.data.buffer),
      images: [below, above],
      hits: new Map(),
    };

    scene.pools.push(pool);
    return pool;
  },

  cell: (pool: Pool, wx: number, wy: number): number => {
    const gx = Math.floor((wx - pool.x) / GREASE_CELL);
    const gy = Math.floor((wy - pool.y) / GREASE_CELL);
    if (gx < 0 || gy < 0 || gx >= pool.cols || gy >= pool.rows) return -1;
    return gy * pool.cols + gx;
  },

  wet: (pool: Pool, k: number, t: number): boolean =>
    pool.amount[k] > 0 &&
    t >= pool.stamp[k] &&
    (pool.lit[k] <= t ? t < pool.lit[k] + pool.config.pool!.burn : t < pool.config.pool!.life),

  ignite: (scene: Scene, pool: Pool, seeds: number[], t: number) => {
    const { lit, stamp, amount, cols, rows } = pool;
    const { life } = pool.config.pool!;
    const heap: number[] = [];

    const push = (k: number) => {
      heap.push(k);
      let i = heap.length - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (lit[heap[parent]] <= lit[heap[i]]) break;
        [heap[parent], heap[i]] = [heap[i], heap[parent]];
        i = parent;
      }
    };

    const pop = (): number => {
      const top = heap[0];
      const end = heap.pop()!;
      if (!heap.length) return top;
      heap[0] = end;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && lit[heap[l]] < lit[heap[m]]) m = l;
        if (r < heap.length && lit[heap[r]] < lit[heap[m]]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
      return top;
    };

    for (const k of seeds) {
      if (amount[k] <= 0 || lit[k] <= t || t >= life) continue;
      const at = Math.max(t, stamp[k]);
      if (at >= lit[k]) continue;
      lit[k] = at;
      push(k);
    }

    if (!heap.length) return;

    const done = new Uint8Array(cols * rows);

    while (heap.length) {
      const k = pop();
      if (done[k]) continue;
      done[k] = 1;

      pool.first = Math.min(pool.first, lit[k]);
      pool.last = Math.max(pool.last, lit[k]);

      const gx = k % cols;
      const gy = (k / cols) | 0;

      for (let d = 0; d < 8; d += 2) {
        const nx = gx + CROSS[d];
        const ny = gy + CROSS[d + 1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;

        const n = ny * cols + nx;
        if (amount[n] <= 0 || done[n]) continue;

        const step =
          GREASE_STEP[0] +
          hash(nx * 7 + pool.seed, ny * 3) * (GREASE_STEP[1] - GREASE_STEP[0]);
        const at = Math.max(lit[k] + step, stamp[n]);
        if (at >= lit[n] || at >= life) continue;

        lit[n] = at;
        push(n);
      }
    }

    if (pool.sound) return;

    const cx = pool.x + pool.width / 2;
    const cy = pool.y + pool.height / 2;
    pool.sound =
      scene.managers.sound.play.loop(SoundName.FIRE, {
        volume: GREASE_VOLUME,
        position: { x: cx, y: cy },
      }) ?? undefined;
    pool.light = scene.lights.addLight(
      cx,
      cy,
      light.radius(scene, GREASE_LIGHT.radius),
      GREASE_LIGHT.color,
      0,
    );
  },

  scorch: (scene: Scene, pool: Pool, t: number) => {
    const seeds: number[] = [];
    const left = pool.x;
    const top = pool.y;
    const right = pool.x + pool.width;
    const bottom = pool.y + pool.height;

    for (const child of scene.physicsManager.groups.hits.getChildren()) {
      const hitbox = child as Hitbox;
      const config = hitbox.config;
      if (!hitbox.active || !hitbox.body || !("damage" in config)) continue;
      if (config.damage?.type !== DamageType.BURNING) continue;

      const body = hitbox.body;
      if (
        body.right < left ||
        body.x > right ||
        body.bottom < top ||
        body.y > bottom
      )
        continue;

      const cone = hitbox.cone;

      for (
        let wy = Math.max(top, body.y);
        wy < Math.min(bottom, body.bottom);
        wy += GREASE_CELL
      )
        for (
          let wx = Math.max(left, body.x);
          wx < Math.min(right, body.right);
          wx += GREASE_CELL
        ) {
          if (body.isCircle) {
            const dx = wx - body.center.x;
            const dy = wy - body.center.y;
            if (dx * dx + dy * dy > body.halfWidth * body.halfWidth) continue;
          }

          if (cone) {
            const px = wx - cone.x;
            const py = wy - cone.y;
            const along = px * cone.dx + py * cone.dy;
            const across = Math.abs(px * cone.dy - py * cone.dx);
            if (along < 0 || along > cone.reach) continue;
            if (across > along * cone.spread) continue;
          }

          const k = grease.cell(pool, wx, wy);
          if (k >= 0 && grease.wet(pool, k, t) && pool.lit[k] > t) seeds.push(k);
        }
    }

    if (seeds.length) grease.ignite(scene, pool, seeds, t);
  },

  tread: (scene: Scene, pool: Pool, t: number) => {
    const players = scene.managers.players;
    const authority = !!players.player?.isAuthority;
    const { tick, burn, fire } = pool.config.pool!;
    const seeds: number[] = [];

    const visit = (entity: Entity) => {
      if (entity.scene !== scene || !entity.body || !entity.active) return;
      if (entity.z > GREASE_CLEARANCE) return;

      const { x, y } = entity.body.center;
      const k = grease.cell(pool, x, y);
      if (k < 0 || !grease.wet(pool, k, t)) return;

      const burning = pool.lit[k] <= t && t < pool.lit[k] + burn;

      if (!burning && entity.hasEffect(EffectName.BURNING)) seeds.push(k);
      if (!authority || !entity.hasComponent(ComponentName.DAMAGEABLE)) return;
      if (!burning && entity.hasEffect(EffectName.GREASE)) return;

      const key = burning ? entity.id : `~${entity.id}`;
      if (t - (pool.hits.get(key) ?? -Infinity) < tick) return;
      pool.hits.set(key, t);

      const config: SpellConfig = burning
        ? { ...pool.config, damage: fire.damage, effects: fire.effects }
        : { ...pool.config, damage: { ...pool.config.damage, amount: 0 } };

      scene.game.events.emit(Event.HIT, {
        config,
        attackerId: pool.ownerId,
        targetId: entity.id,
      });
    };

    if (players.player) visit(players.player);
    for (const other of players.others.values()) visit(other);
    for (const entity of scene.managers.entities.entities.values()) visit(entity);

    if (seeds.length) grease.ignite(scene, pool, seeds, t);
  },

  level: (pool: Pool, k: number, t: number): number => {
    const { amount, stamp, lit } = pool;
    if (amount[k] <= 0 || t < stamp[k]) return 0;

    const { life, fade, burn } = pool.config.pool!;
    const a = amount[k] * (0.6 + 0.4 * clamp((t - stamp[k]) / GREASE_SEEP));

    if (lit[k] <= t) return a * Math.max(0, 1 - clamp((t - lit[k] - burn) / GREASE_SOOT) * 1.2);

    return a * (1 - clamp((t - (life - fade)) / fade) * (0.6 + 0.8 * pool.drift[k]));
  },

  paint: (pool: Pool, t: number) => {
    const { cols, rows, width, height, mask, clean, grain, tone, words, lit, current } = pool;
    const { burn } = pool.config.pool!;
    const stride = width + 2;

    for (let k = 0; k < cols * rows; k++) current[k] = grease.level(pool, k, t);

    for (let py = -1; py <= height; py++)
      for (let px = -1; px <= width; px++) {
        const fx = px / GREASE_CELL - 0.5;
        const fy = py / GREASE_CELL - 0.5;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const ax = fx - ix;
        const ay = fy - iy;

        let v = 0;
        for (let oy = 0; oy <= 1; oy++)
          for (let ox = 0; ox <= 1; ox++) {
            const gx = ix + ox;
            const gy = iy + oy;
            if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
            v += current[gy * cols + gx] * (ox ? ax : 1 - ax) * (oy ? ay : 1 - ay);
          }

        const i = (py + 1) * stride + px + 1;
        mask[i] = v + grain[i] > 0.5 ? 1 : 0;
      }

    clean.set(mask);
    for (let py = 0; py < height; py++)
      for (let px = 0; px < width; px++) {
        const i = (py + 1) * stride + px + 1;
        const n = mask[i - 1] + mask[i + 1] + mask[i - stride] + mask[i + stride];
        if (mask[i] && n < 2) clean[i] = 0;
        else if (!mask[i] && n >= 3) clean[i] = 1;
      }

    const shim = Math.floor(t / GREASE_SHIMMER);
    const flick = Math.floor(t / 160);

    for (let py = 0; py < height; py++)
      for (let px = 0; px < width; px++) {
        const i = (py + 1) * stride + px + 1;
        const o = py * width + px;

        if (!clean[i]) {
          words[o] = 0;
          continue;
        }

        const k = ((py / GREASE_CELL) | 0) * cols + ((px / GREASE_CELL) | 0);
        const since = t - lit[k];
        const burning = since >= 0 && since < burn;
        const burnt = since >= burn * 0.85;
        const wx = pool.x + px;
        const wy = pool.y + py;
        const lip = !clean[i + stride];

        let c = lip ? OIL[0] : !clean[i - stride] ? OIL[3] : tone[o] & 1 ? OIL[2] : OIL[1];

        if (!lip && !burning && clean[i - 3 * stride] && clean[i + 3 * stride]) {
          const sx = px >> 1;
          if (hash(wx >> 1, wy + pool.seed) < 0.006 && (shim + sx) % 4 !== 0) c = OIL[3];
        }

        if (burnt) {
          c = lip ? SOOT[0] : tone[o] & 2 ? SOOT[2] : SOOT[1];
          const cool = since - burn;
          if (
            cool > -600 &&
            cool < 1400 &&
            hash(wx * 11, wy * 7) < 0.035 * (1 - clamp(cool / 1400))
          )
            c = hash(wx, wy * 3) < 0.4 ? EMBER[0] : EMBER[3];
        }

        if (burning) {
          const age = clamp(since / 400) * (1 - clamp((since - burn + 900) / 900));
          const glow =
            (vnoise(wx * 0.42 + 9, wy * 0.42 - t * 0.002) * 0.7 +
              vnoise(wx * 0.12, wy * 0.12) * 0.3) *
            age;
          const h = hash(wx * 3 + Math.floor(flick + hash(wx, wy) * 6), wy * 5);
          if (glow > 0.74) c = h < 0.6 ? EMBER[0] : EMBER[1];
          else if (glow > 0.62) c = h < 0.2 ? EMBER[0] : EMBER[3];
          else if (glow > 0.5 && h < 0.06) c = EMBER[3];
        }

        words[o] = c;
      }

    const context = pool.ground.getContext();
    context.putImageData(pool.pixels, 0, 0);
    pool.ground.refresh();
  },

  blaze: (scene: Scene, pool: Pool, t: number): number => {
    const context = pool.flames.getContext();
    context.clearRect(0, 0, pool.width, pool.height + GREASE_HEADROOM);

    const { cols, rows, lit, amount, seed } = pool;
    const { burn } = pool.config.pool!;
    if (t < pool.first || t > pool.last + burn + 2600) {
      if (pool.first < Infinity) pool.flames.refresh();
      return 0;
    }

    const source = scene.textures.get(FLAMES).getSourceImage() as HTMLImageElement;
    const spots: { x: number; y: number; big: boolean; phase: number }[] = [];
    let burning = 0;

    for (let gy = 0; gy < rows; gy++)
      for (let gx = 0; gx < cols; gx++) {
        const k = gy * cols + gx;
        const age = t - lit[k];
        if (age < 0 || age >= burn) continue;
        burning++;

        if (gy % 2 || (gx + (gy >> 1)) % 2) continue;
        if (hash(gx * 13 + seed, gy * 7) > 0.27 + 0.08 * amount[k]) continue;
        if (age > burn - 300 && hash(gx, gy * 11) < 0.6) continue;
        if (age > burn - 700 && hash(gx * 5, gy) < 0.35) continue;
        if (age < 250 && hash(gx, gy * 5) < 0.5) continue;

        spots.push({
          x: gx * GREASE_CELL + 1 + Math.floor(hash(gx, gy * 3 + seed) * 3),
          y: gy * GREASE_CELL + 3 + GREASE_HEADROOM,
          big:
            hash(gx * 3, gy * 17 + seed) < 0.55 * amount[k] - 0.15 &&
            age > 350 &&
            age < burn - 900,
          phase: Math.floor(hash(gx * 9, gy) * 6),
        });
      }

    context.globalCompositeOperation = "lighter";
    for (const s of spots) {
      const g = context.createRadialGradient(s.x + 5, s.y - 3, 0, s.x + 5, s.y - 3, 11);
      g.addColorStop(0, "rgba(130,70,15,0.16)");
      g.addColorStop(1, "rgba(130,70,15,0)");
      context.fillStyle = g;
      context.fillRect(s.x - 8, s.y - 16, 26, 26);
    }
    context.globalCompositeOperation = "source-over";

    for (let gy = 0; gy < rows; gy += 3)
      for (let gx = gy % 2; gx < cols; gx += 3) {
        const k = gy * cols + gx;
        if (amount[k] <= 0 || hash(gx * 19 + seed, gy * 23) > 0.32) continue;

        const since = t - lit[k] - burn + 1000;
        if (since < 0 || since > 2600) continue;

        for (let j = 0; j < 3; j++) {
          if (since + j * 700 > 2600) continue;
          const life = (since + j * 700) % 1400;
          const rise = Math.floor(life / 70);
          const a = 0.6 * (1 - life / 1400) * (1 - clamp((since - 1800) / 800));
          context.fillStyle = `rgba(96,90,84,${a.toFixed(3)})`;
          context.fillRect(
            gx * GREASE_CELL + 2 + Math.round(Math.sin((life + gx * 40) / 300) * 1.5),
            gy * GREASE_CELL - 4 - rise + GREASE_HEADROOM,
            rise > 8 ? 2 : 1,
            1,
          );
        }
      }

    const frame = Math.floor(t / GREASE_FLAME_FRAME);
    for (const s of spots) {
      const f = (frame + s.phase) % 6;
      const art = s.big ? FLAME_BIG : FLAME_SMALL;
      context.drawImage(source, f * art.w, art.y, art.w, art.h, s.x - 3, s.y - art.h, art.w, art.h);
    }

    pool.flames.refresh();
    return burning;
  },

  update: (scene: Scene) => {
    for (let i = scene.pools.length - 1; i >= 0; i--) {
      const pool = scene.pools[i];
      const t = scene.time.now - pool.born;
      const { life, fade, burn } = pool.config.pool!;

      if (t >= pool.check) {
        pool.check = t + SCAN;
        grease.scorch(scene, pool, t);
        grease.tread(scene, pool, t);
      }

      const end = Math.max(life, pool.last + burn + GREASE_SOOT + 2600);
      if (t > end) {
        grease.destroy(scene, pool);
        scene.pools.splice(i, 1);
        continue;
      }

      const step = Math.floor(t / GREASE_FRAME);
      const shimmer = Math.floor(t / GREASE_SHIMMER);
      const active =
        t < pool.settled ||
        t > life - fade ||
        (t >= pool.first && t <= pool.last + burn + 2600);

      if (step === pool.step || (!active && shimmer === pool.shimmer)) continue;

      pool.step = step;
      pool.shimmer = shimmer;
      grease.paint(pool, t);

      const burning = grease.blaze(scene, pool, t);
      const share = pool.cells ? Math.min(1, (burning / pool.cells) * 2.5) : 0;

      if (pool.light)
        pool.light.intensity =
          GREASE_LIGHT.intensity * light.gain(scene, GREASE_LIGHT.radius) * share;

      if (pool.sound && t > pool.last + burn) {
        pool.sound.destroy();
        pool.sound = undefined;
      }
    }
  },

  destroy: (scene: Scene, pool: Pool) => {
    for (const image of pool.images) image.destroy();
    pool.ground.destroy();
    pool.flames.destroy();
    pool.sound?.destroy();
    if (pool.light) scene.lights.removeLight(pool.light);
  },
};
