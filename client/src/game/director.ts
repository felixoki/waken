import { configs } from "@server/configs";
import { AmbienceLayer, type AudioConfig, BehaviorName, ComponentName, CritterName, Direction, DirectionVectors, EntityName, Event, PipelineName, type SfxConfig } from "@server/types";
import type { TransitionComponent } from "./components/Transition";
import type { BehaviorQueue } from "./components/BehaviorQueue";
import type { WanderBehavior } from "./behavior/Wander";
import { CrittersComponent } from "./components/Critters";
import type { Entity } from "./Entity";
import { TERRAIN_ORDER, TerrainName } from "@server/types/generation";
import { CLOUD_STRENGTH, HEIGHT_JUMPING } from "@server/globals";
import { choreography, type Beat, type Filler, type Step } from "./choreography";
import { handlers } from "./handlers";
import { vfx } from "./vfx";
import { AmbiencePipeline } from "./pipelines/Ambience";
import type { AnimationComponent } from "./components/Animation";
import type { MainScene } from "./scenes/Main";
import type { Scene } from "./scenes/Scene";
import type { Villain } from "./Villain";

type Point = { x: number; y: number };

export type Sighting = { id: string; name: string; x: number; y: number };

export type Pool = { kind: string; x: number; y: number; cells: number };

type Route = { length: number; end: Point };

export type Survey = {
  map: string;
  width: number;
  height: number;
  spawn: Point;
  bands: { label: string; biome?: string; y: number; height: number }[];
  landmarks: Omit<Sighting, "id">[];
};

type Voice = { id: number; file: string; ambience: boolean; volume: number; pan: number; rate: number; loop: boolean; seek: number };
type Mix = { bus: number; dim: number; cutoff: number; master: number; playing: Voice[] };

const LEAP_FRAMES = 9;
const CLIMB_REACH = 160;
const CLIMB_GAP = 4;
const CLIMB_BEYOND = 28;
const CLIMB_THICK = 16;
const CLIMB_SETTLE = 200;
const CLIMB_ARRIVED = 20;

const wander = (entity: Entity) =>
  entity.getComponent<BehaviorQueue>(ComponentName.BEHAVIOR_QUEUE)?.get<WanderBehavior>(BehaviorName.WANDER) ?? null;
const LEAP_RATE = 12;
const FRAME = 1000 / 60;
const FOLLOW_EASE = 900;
const ACTOR_LERP = 0.08;
const FRAMING_EASE = 380;
const FRAMING_MARGIN = { x: 70, y: 60 };
const FRAMING_PLAYER = 2;

const encode = (blob: Blob): Promise<string> =>
  new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });

export const director = (game: Phaser.Game) => {
  let copy: OffscreenCanvas | null = null;
  const tweens = Phaser.Tweens.TweenManager.prototype;
  const wall = tweens.getDelta;
  let framing: (() => void) | null = null;
  let hushing: (() => void) | null = null;
  let files: Map<string, { file: string; ambience: boolean }> | null = null;
  const voices = new Map<Phaser.Sound.BaseSound, number>();

  const main = () => game.scene.getScene("main") as MainScene | null;
  let watching: { log: string[]; stop: () => void } | null = null;
  const player = () => main()?.managers?.players?.player;
  const scene = (): Scene | undefined => {
    const p = player();
    return p ? (game.scene.getScene(p.map) as Scene) : undefined;
  };

  const place = (to: Point, exact = false) => {
    const p = player();
    const s = scene();
    if (!p || !s) return;

    const camera = s.cameras.main;
    const { width, height } = s.physics.world.bounds;
    const w = camera.width / camera.zoom / 2;
    const h = camera.height / camera.zoom / 2;
    const at = {
      x: Phaser.Math.Clamp(to.x, w, Math.max(w, width - w)),
      y: Phaser.Math.Clamp(to.y, h, Math.max(h, height - h)),
    };

    handlers.cutscene.teleport(p, exact ? to : at);
    (p as unknown as { lastInput: null }).lastInput = null;
    camera.stopFollow();
    camera.centerOn(at.x, at.y);
  };

  const steer = (
    seconds: number,
    target: (t: number) => Point,
    ease: number,
  ): Promise<void> =>
    new Promise((done) => {
      const s = scene();
      if (!s) return done();

      const start = s.time.now;
      let last = start;
      const at = { ...target(0) };

      const step = () => {
        const now = s.time.now;
        const t = Math.min(1, (now - start) / (seconds * 1000));
        const goal = target(t);
        const k = ease ? 1 - Math.exp(-(now - last) / ease) : 1;
        last = now;
        at.x += (goal.x - at.x) * k;
        at.y += (goal.y - at.y) * k;
        place(at);
        if (t < 1) return;
        stop();
      };

      const stop = () => {
        s.events.off("update", step);
        s.events.off(Phaser.Scenes.Events.SHUTDOWN, stop);
        done();
      };

      s.events.on("update", step);
      s.events.once(Phaser.Scenes.Events.SHUTDOWN, stop);
    });

  return {
    ready: (): boolean => {
      const p = player();
      const s = scene();
      return !!p && !!s && s.sys.isActive() && !p.isTransitioning;
    },

    loaded: (): boolean => {
      const entities = main()?.managers?.entities;
      return !!entities && !entities.isPending;
    },

    survey: (): Survey | null => {
      const p = player();
      const s = scene();
      if (!p || !s) return null;

      const { width, height } = s.physics.world.bounds;
      return {
        map: p.map,
        width,
        height,
        spawn: { x: p.x, y: p.y },
        bands: s.bands.map(({ label, biome, y, height }) => ({
          label,
          biome,
          y,
          height,
        })),
        landmarks: s.landmarks.map(({ name, x, y }) => ({ name, x, y })),
      };
    },

    hide: (): void => {
      const p = player();
      if (!p) return;

      p.isGhost = true;
      p.isUnseen = true;
      p.isStaged = true;
      p.setVisible(false);
      if (p.body) (p.body as Phaser.Physics.Arcade.Body).checkCollision.none = true;
      p.removeComponent(ComponentName.TREAD);
      p.removeComponent(ComponentName.TRAIL);
    },

    overcast: (scale: number): void => {
      const camera = scene()?.cameras.main;
      if (!camera) return;
      const found = camera.getPostPipeline(PipelineName.AMBIENCE);
      const pipeline = (Array.isArray(found) ? found[0] : found) as AmbiencePipeline | undefined;
      if (!pipeline) return;
      const layer = pipeline.layer(AmbienceLayer.WEATHER);
      main()?.tweens.killTweensOf(layer);
      layer.clouds = CLOUD_STRENGTH * scale;
    },

    hush: (facing: Direction): Point | null => {
      const s = scene();
      if (!s) return null;
      if (hushing) s.events.off("update", hushing);
      const villains = () =>
        (main()?.managers?.entities?.all ?? []).filter((e) => e.name === EntityName.VILLAIN) as Villain[];
      hushing = () => {
        for (const villain of villains()) {
          villain.isEncountered = true;
          if (!villain.isEngaged && villain.facing !== facing) villain.setFacing(facing);
        }
      };
      s.events.on("update", hushing);
      hushing();
      const villain = villains()[0];
      return villain ? { x: Math.round(villain.x), y: Math.round(villain.y) } : null;
    },

    reveal: (): void => {
      const p = player();
      if (!p) return;

      p.isGhost = false;
      p.setVisible(true);
      if (p.body) (p.body as Phaser.Physics.Arcade.Body).checkCollision.none = false;
    },

    bound: (): void => {
      const s = scene();
      if (!s) return;
      const { x, y, width, height } = s.physics.world.bounds;
      s.cameras.main.setBounds(x, y, width, height);
    },

    actor: (): void => {
      const p = player();
      const s = scene();
      if (!p || !s) return;

      p.isStaged = true;
      s.cameras.main.startFollow(p, false, ACTOR_LERP, ACTOR_LERP);
    },

    dress: (sheet: string): Promise<number> =>
      new Promise((done) => {
        const s = scene();
        const p = player();
        if (!s || !p) return done(0);

        handlers.robe.load(s, sheet, () => {
          const others = (main()?.managers?.players?.all ?? []).filter((o) => o !== p);
          for (const other of others)
            other.getComponent<AnimationComponent>(ComponentName.ANIMATION)?.setRobe(sheet);
          done(others.length);
        });
      }),

    framing: (radius: number, ease = FRAMING_EASE): void => {
      const s = scene();
      const p = player();
      if (framing) {
        framing();
        framing = null;
      }
      if (!s || !p || !radius) return;

      const camera = s.cameras.main;
      camera.stopFollow();
      const at = { x: camera.midPoint.x, y: camera.midPoint.y };
      let last = s.time.now;

      const step = () => {
        const now = s.time.now;
        const cast = main()?.managers?.players?.all ?? [];
        const crowd = (main()?.managers?.entities?.all ?? []).filter(
          (e) =>
            e.scene === s &&
            e.active &&
            e.health > 0 &&
            (!!e.getComponent(ComponentName.BEHAVIOR_QUEUE) || e.name === EntityName.VILLAIN) &&
            Math.hypot(e.x - p.x, e.y - p.y) < radius,
        );

        let x = p.x * FRAMING_PLAYER;
        let y = p.y * FRAMING_PLAYER;
        let weight = FRAMING_PLAYER;
        for (const other of cast) {
          if (other === p || other.scene !== s) continue;
          x += other.x * FRAMING_PLAYER;
          y += other.y * FRAMING_PLAYER;
          weight += FRAMING_PLAYER;
        }
        for (const e of crowd) {
          x += e.x;
          y += e.y;
          weight++;
        }

        const reach = {
          x: camera.width / camera.zoom / 2 - FRAMING_MARGIN.x,
          y: camera.height / camera.zoom / 2 - FRAMING_MARGIN.y,
        };
        const { width, height } = s.physics.world.bounds;
        const w = camera.width / camera.zoom / 2;
        const h = camera.height / camera.zoom / 2;
        const goal = {
          x: Phaser.Math.Clamp(
            Phaser.Math.Clamp(x / weight, p.x - reach.x, p.x + reach.x),
            w,
            Math.max(w, width - w),
          ),
          y: Phaser.Math.Clamp(
            Phaser.Math.Clamp(y / weight, p.y - reach.y, p.y + reach.y),
            h,
            Math.max(h, height - h),
          ),
        };
        const k = 1 - Math.exp(-(now - last) / ease);
        last = now;
        at.x += (goal.x - at.x) * k;
        at.y += (goal.y - at.y) * k;
        camera.centerOn(at.x, at.y);
      };

      s.events.on("update", step);
      framing = () => s.events.off("update", step);
    },

    at: (): Point | null => {
      const p = player();
      return p ? { x: Math.round(p.x), y: Math.round(p.y) } : null;
    },

    fight: (beats: Beat[], filler?: Filler): Promise<Step[]> => {
      const p = player();
      return p ? choreography.run(p, beats, filler) : Promise.resolve([]);
    },

    unveil: (): void => {
      const pipeline = scene()?.cameras.main.getPostPipeline(AmbiencePipeline);
      const ambience = Array.isArray(pipeline) ? pipeline[0] : pipeline;
      if (ambience instanceof AmbiencePipeline)
        ambience.setBase({ eclipse: { radius: 1, softness: 0.5, strength: 0 } });
    },

    critters: (scale: number, fixed: Partial<Record<CritterName, number>> = {}): void => {
      const tables = [...Object.values(configs.critters.biomes), configs.critters.outdoors];
      for (const table of tables) {
        if (!table) continue;
        for (const kind of Object.keys(table) as CritterName[])
          table[kind] = Math.min(1, fixed[kind] ?? (table[kind] ?? 0) * scale);
      }
    },

    build: (name: string, points: Point[]): number => {
      const p = player();
      const entity = Object.values(EntityName).find((value) => value === name);
      if (!p || !entity) return 0;

      for (const at of points) choreography.place(p, entity, at);
      return points.length;
    },

    animate: (name: string, lift = 0): number => {
      const s = scene();
      const entities = main()?.managers?.entities;
      if (!s || !entities) return 0;

      const found = entities.all.filter((e) => e.scene === s && e.name === name);
      for (const e of found) {
        entities.animate(e.id, true);
        if (lift) e.setDepth(1000 + e.y + lift);
      }
      return found.length;
    },

    life: (spots: { kind: "butterflies" | "flies" | "bees"; at: Point }[]): string[] => {
      const s = scene();
      if (!s) return [];
      const crops = (main()?.managers?.entities?.all ?? []).filter((e) => e.scene === s && e.name.endsWith("_plant"));
      const placed: string[] = [];
      const taken = new Set<string>();
      for (const spot of spots) {
        const host = crops
          .filter((e) => !taken.has(e.id))
          .sort((a, b) => Math.hypot(a.x - spot.at.x, a.y - spot.at.y) - Math.hypot(b.x - spot.at.x, b.y - spot.at.y))[0];
        if (!host) continue;
        taken.add(host.id);
        if (spot.kind !== "butterflies") {
          const bee = spot.kind === "bees";
          const radius = 30;
          const speed = bee ? 12 : 16;
          const turn = bee ? 3 : 5;
          const anchor = { x: host.x, y: host.y - 4 };
          if (bee && !s.textures.exists("trailer_bee")) {
            const rows = [
              ["_WW_", "YKYK", "_YK_"],
              ["W__W", "YKYK", "_YK_"],
            ];
            const colors: Record<string, string> = { W: "rgba(226,236,240,0.9)", Y: "rgb(240,200,64)", K: "rgb(40,30,22)" };
            const canvas = s.textures.createCanvas("trailer_bee", 8, 3);
            if (canvas) {
              const ctx = canvas.getContext();
              rows.forEach((frame, f) =>
                frame.forEach((row, y) =>
                  [...row].forEach((c, x) => {
                    if (c === "_") return;
                    ctx.fillStyle = colors[c];
                    ctx.fillRect(f * 4 + x, y, 1, 1);
                  }),
                ),
              );
              canvas.refresh();
              canvas.add(0, 0, 0, 0, 4, 3);
              canvas.add(1, 0, 4, 0, 4, 3);
            }
          }
          const bugs = Array.from({ length: 2 }, () => ({
            x: anchor.x + (Math.random() - 0.5) * radius,
            y: anchor.y + (Math.random() - 0.5) * radius * 0.6,
            heading: Math.random() * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            sprite: (bee ? s.add.image(anchor.x, anchor.y, "trailer_bee", 0) : s.add.image(anchor.x, anchor.y, "fly")).setDepth(1000 + host.y + 20),
          }));
          const step = (_: number, delta: number) => {
            const dt = delta / 1000;
            const now = s.time.now;
            for (const bug of bugs) {
              bug.heading += (Math.random() - 0.5) * turn * dt * 2;
              const dx = anchor.x - bug.x;
              const dy = anchor.y - bug.y;
              if (Math.hypot(dx, dy) > radius) {
                const want = Math.atan2(dy, dx) - bug.heading;
                bug.heading += Math.atan2(Math.sin(want), Math.cos(want)) * Math.min(1, 1.2 * dt);
              }
              bug.x += Math.cos(bug.heading) * speed * dt;
              bug.y += Math.sin(bug.heading) * speed * dt * 0.8;
              bug.sprite.setPosition(Math.round(bug.x), Math.round(bug.y + Math.sin(now / 260 + bug.phase) * 1));
              if (bee) bug.sprite.setFrame(Math.floor(now / 110 + bug.phase * 3) % 2).setFlipX(Math.cos(bug.heading) < 0);
            }
          };
          s.events.on("update", step);
          s.events.once(Phaser.Scenes.Events.SHUTDOWN, () => s.events.off("update", step));
          placed.push(`${spot.kind} ${Math.round(host.x)},${Math.round(host.y)}`);
          continue;
        }
        const kind = CritterName.BUTTERFLIES;
        const tables = [configs.critters.outdoors, ...Object.values(configs.critters.biomes)].filter((t) => t !== undefined);
        const before = tables.map((t) => t[kind]);
        for (const t of tables) t[kind] = 1;
        host.addComponent(new CrittersComponent(host, { hosts: [kind] }));
        tables.forEach((t, i) => (t[kind] = before[i]));
        placed.push(`${spot.kind} ${Math.round(host.x)},${Math.round(host.y)}`);
      }
      return placed;
    },

    census: (at: Point, radius: number): { name: string; x: number; y: number; health: number; effects: string[] }[] => {
      const s = scene();
      if (!s) return [];

      return (main()?.managers?.entities?.all ?? [])
        .filter((e) => e.scene === s && Math.hypot(e.x - at.x, e.y - at.y) <= radius)
        .map((e) => ({ name: e.name, x: Math.round(e.x - at.x), y: Math.round(e.y - at.y), health: e.health, effects: [...e.effects.keys()] }));
    },

    watch: (at: Point, radius: number, pattern: string): void => {
      const s = scene();
      if (!s) return;
      const names = new RegExp(pattern);
      const log: string[] = [];
      let last = "";
      const note = () => {
        const line = (main()?.managers?.entities?.all ?? [])
          .filter((e) => e.scene === s && names.test(e.name) && Math.hypot(e.x - at.x, e.y - at.y) <= radius)
          .map((e) => `${e.name}@${Math.round(e.x - at.x)},${Math.round(e.y - at.y)}:${e.health}${e.effects.size ? `[${[...e.effects.keys()].join("+")}]` : ""}`)
          .join(" ");
        if (line !== last) log.push(`${Math.round(s.time.now)} ${line}`);
        last = line;
      };
      s.events.on(Phaser.Scenes.Events.POST_UPDATE, note);
      watching = { log, stop: () => s.events.off(Phaser.Scenes.Events.POST_UPDATE, note) };
    },

    watched: (): string[] => {
      watching?.stop();
      const log = watching?.log ?? [];
      watching = null;
      return log;
    },

    walk: (id: string, to: Point, after: number): void => {
      const entity = main()?.managers?.entities?.get(id);
      const s = scene();
      if (!entity || !s) return;
      s.time.delayedCall(after, () => wander(entity)?.aim(to));
    },

    face: (id: string, facing: Direction, hold: number): void => {
      const entity = main()?.managers?.entities?.get(id);
      if (!entity) return;
      entity.setFacing(facing);
      wander(entity)?.hold(hold);
    },

    ledges: (at: Point, radius: number, north = false): number => {
      const s = scene();
      if (!s) return 0;
      const box = north
        ? { x: at.x - radius / 2, y: at.y - radius * 2, w: radius, h: radius * 2 - CLIMB_GAP * 4 }
        : { x: at.x - radius, y: at.y - radius, w: radius * 2, h: radius * 2 };
      return s.physics
        .overlapRect(box.x, box.y, box.w, box.h, false, true)
        .filter((hit) => {
          const clearance = hit.gameObject.getData("clearance");
          return hit.gameObject instanceof Phaser.GameObjects.Rectangle && typeof clearance === "number" && clearance < HEIGHT_JUMPING;
        }).length;
    },

    brink: (at: Point, reach: number): Point | null => {
      const s = scene();
      if (!s) return null;
      const hits = s.physics
        .overlapRect(at.x - reach / 2, at.y - reach, reach, reach, false, true)
        .filter((hit) => {
          const clearance = hit.gameObject.getData("clearance");
          return hit.gameObject instanceof Phaser.GameObjects.Rectangle && typeof clearance === "number" && clearance < HEIGHT_JUMPING && hit.width >= hit.height;
        })
        .sort((a, b) => b.bottom - a.bottom);
      const edge = hits[0];
      if (!edge) return null;
      return { x: Math.round(Phaser.Math.Clamp(at.x, edge.left + 12, edge.right - 12)), y: Math.round(edge.bottom) };
    },

    climb: (id: string, after: number, only?: Direction, rest = 0): Point | null => {
      const entity = main()?.managers?.entities?.get(id);
      const s = scene();
      if (!entity?.body || !s) return null;

      const body = entity.body as Phaser.Physics.Arcade.Body;
      for (const facing of only ? [only] : [Direction.UP, Direction.LEFT, Direction.RIGHT, Direction.DOWN]) {
        const ledge = handlers.path.spans(entity, facing, CLIMB_REACH).find((span) => span.jumpable && span.near > CLIMB_GAP);
        if (!ledge) continue;

        const { x, y } = DirectionVectors[facing];
        const across = Math.min(ledge.far, ledge.near + CLIMB_THICK) + CLIMB_BEYOND;
        const target = { x: body.center.x + x * across, y: body.center.y + y * across };
        wander(entity)?.hold(after);
        s.time.delayedCall(after, () => wander(entity)?.aim(target));
        if (rest)
          s.time.delayedCall(after + CLIMB_SETTLE, () => {
            const settle = () => {
              if (Math.hypot(entity.x - target.x, entity.y - target.y) > CLIMB_ARRIVED) return;
              wander(entity)?.hold(rest);
              s.events.off(Phaser.Scenes.Events.POST_UPDATE, settle);
            };
            s.events.on(Phaser.Scenes.Events.POST_UPDATE, settle);
          });
        return target;
      }
      return null;
    },

    enter: (map: string): Point | null => {
      const s = scene();
      const p = player();
      if (!s || !p) return null;

      let best: { entity: Entity; transition: TransitionComponent; d: number } | null = null;
      for (const entity of main()?.managers?.entities?.all ?? []) {
        if (entity.scene !== s) continue;
        const transition = entity.getComponent<TransitionComponent>(ComponentName.TRANSITION);
        if (!transition || transition.destination.to !== map) continue;
        const d = Math.hypot(entity.x - p.x, entity.y - p.y);
        if (!best || d < best.d) best = { entity, transition, d };
      }
      if (!best) return null;

      const { to, x, y, sound } = best.transition.destination;
      s.game.events.emit(Event.PLAYER_TRANSITION, { to, x, y, from: best.entity.id, sound });
      return { x: Math.round(best.entity.x), y: Math.round(best.entity.y) };
    },

    probe: (id: string): { x: number; y: number; state: string; facing: string } | null => {
      const entity = id === "player" ? player() : main()?.managers?.entities?.get(id);
      return entity ? { x: Math.round(entity.x), y: Math.round(entity.y), state: String(entity.state), facing: entity.facing } : null;
    },

    leap: (sprite: string, at: Point, after: number): void => {
      const s = scene();
      if (!s) return;
      s.time.delayedCall(after, () => vfx.texture.spawn(s, at.x, at.y, sprite, LEAP_FRAMES, LEAP_RATE));
    },

    startle: (kind: CritterName, every: number, chance: number, seconds: number): void => {
      const s = scene();
      if (!s) return;
      s.time.addEvent({
        delay: every,
        repeat: Math.floor((seconds * 1000) / every),
        callback: () => CrittersComponent.startle(kind, chance),
      });
    },

    stroll: (scale: number): void => {
      for (const definition of Object.values(configs.entities))
        if (definition?.speed && definition.components?.some((c) => c.name === ComponentName.BEHAVIOR_QUEUE))
          definition.speed *= scale;
    },

    decor: (at: Point, radius: number): number => {
      const s = scene();
      if (!s) return 0;

      return (main()?.managers?.entities?.all ?? []).filter(
        (e) =>
          e.scene === s &&
          !e.getComponent(ComponentName.BEHAVIOR_QUEUE) &&
          Math.hypot(e.x - at.x, e.y - at.y) <= radius,
      ).length;
    },

    deep: (at: Point, min: number, max: number, depth: number): Point | null => {
      const water = scene()?.water;
      if (!water) return null;

      const { tile, columns, rows, distance } = water;
      let best: Point | null = null;
      let nearest = Infinity;
      for (let y = Math.floor((at.y - max) / tile); y <= Math.floor((at.y + max) / tile); y++)
        for (let x = Math.floor((at.x - max) / tile); x <= Math.floor((at.x + max) / tile); x++) {
          if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
          if (distance[y * columns + x] < depth) continue;
          const point = { x: x * tile + tile / 2, y: y * tile + tile / 2 };
          const d = Math.hypot(point.x - at.x, point.y - at.y);
          if (d < min || d > max || d >= nearest) continue;
          nearest = d;
          best = { x: Math.round(point.x), y: Math.round(point.y) };
        }
      return best;
    },

    wet: (at: Point, radius: number): number => {
      const water = scene()?.water;
      if (!water) return 0;

      const { tile, columns, rows, distance } = water;
      let cells = 0;
      for (let y = Math.floor((at.y - radius) / tile); y <= Math.floor((at.y + radius) / tile); y++)
        for (let x = Math.floor((at.x - radius) / tile); x <= Math.floor((at.x + radius) / tile); x++) {
          if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
          if (distance[y * columns + x] <= 0) continue;
          const dx = (x + 0.5) * tile - at.x;
          const dy = (y + 0.5) * tile - at.y;
          if (dx * dx + dy * dy <= radius * radius) cells++;
        }
      return cells;
    },

    features: (bucket: number): Pool[] => {
      const s = scene();
      if (!s) return [];

      const pools = new Map<string, Pool>();
      const add = (kind: string, x: number, y: number) => {
        const key = `${kind}:${Math.floor(x / bucket)}:${Math.floor(y / bucket)}`;
        const pool = pools.get(key) ?? { kind, x: 0, y: 0, cells: 0 };
        pool.x += x;
        pool.y += y;
        pool.cells++;
        pools.set(key, pool);
      };

      const sounds = s.waterSounds;
      if (sounds)
        for (const field of sounds.fields)
          for (let i = 0; i < field.near.length; i++)
            if (field.near[i] === i)
              add(
                field.name,
                ((i % sounds.width) + 0.5) * sounds.tileWidth,
                (Math.floor(i / sounds.width) + 0.5) * sounds.tileHeight,
              );

      const chart = s.chart;
      const snow = TERRAIN_ORDER.indexOf(TerrainName.SNOW);
      if (chart)
        for (let i = 0; i < chart.terrain.length; i++)
          if (chart.terrain[i] === snow)
            add(
              "snow",
              ((i % chart.width) + 0.5) * chart.tileWidth,
              (Math.floor(i / chart.width) + 0.5) * chart.tileHeight,
            );

      return [...pools.values()].map((p) => ({
        kind: p.kind,
        x: Math.round(p.x / p.cells),
        y: Math.round(p.y / p.cells),
        cells: p.cells,
      }));
    },

    reach: (to: Point): Route | null => {
      const p = player();
      const route = p && handlers.path.plan(p, to, true);
      if (!p || !route?.length) return null;

      let length = 0;
      let from: Point = p;
      for (const step of route) {
        length += Math.hypot(step.x - from.x, step.y - from.y);
        from = step;
      }
      return { length: Math.round(length), end: { x: from.x, y: from.y } };
    },

    smooth: (on: boolean): void => {
      const camera = scene()?.cameras.main;
      if (!camera) return;
      camera.setRoundPixels(false);
      if (!on) {
        camera.preRender = Phaser.Cameras.Scene2D.Camera.prototype.preRender;
        return;
      }
      camera.preRender = function (this: Phaser.Cameras.Scene2D.Camera) {
        Phaser.Cameras.Scene2D.Camera.prototype.preRender.call(this);
        this.scrollX = Math.round(this.scrollX * this.zoomX) / this.zoomX;
        this.scrollY = Math.round(this.scrollY * this.zoomY) / this.zoomY;
      };
    },

    closer: (steps: number): number => {
      const camera = scene()?.cameras.main;
      if (!camera) return 0;
      camera.setZoom(Math.round(camera.zoom) + steps);
      return camera.zoom;
    },

    sounds: (): Mix | null => {
      const manager = main()?.managers?.sound;
      if (!manager) return null;
      if (!files) {
        files = new Map();
        const sfx = configs.sounds.sfx as Record<string, SfxConfig>;
        for (const config of Object.values(sfx))
          for (const key of config.variants ?? []) files.set(key, { file: `${config.folder}/${key}.ogg`, ambience: false });
        for (const [name, config] of Object.entries(sfx))
          if (!config.variants) files.set(name, { file: `${config.folder}/${name}.ogg`, ambience: false });
        for (const [name, config] of Object.entries(configs.sounds.ambience as Record<string, AudioConfig>))
          for (const key of config.variants ?? [name]) files.set(key, { file: `ambience/${key}.ogg`, ambience: true });
      }
      const playing: Voice[] = [];
      for (const sound of game.sound.getAllPlaying() as Phaser.Sound.WebAudioSound[]) {
        const source = files.get(sound.key);
        if (!source) continue;
        let id = voices.get(sound);
        if (id === undefined) {
          id = voices.size + 1;
          voices.set(sound, id);
        }
        playing.push({
          id,
          ...source,
          volume: sound.volume,
          pan: sound.pan,
          rate: sound.rate * Math.pow(2, sound.detune / 1200),
          loop: sound.loop,
          seek: sound.loop ? sound.seek : ((sound as unknown as { currentConfig: Phaser.Types.Sound.SoundConfig }).currentConfig.seek ?? 0),
        });
      }
      return { ...manager.mix(), playing };
    },

    fired: (): string[] => choreography.fired(),

    hear: (names: string[]): void => choreography.hear(names),

    place,

    pause: (): void => {
      game.loop.sleep();
      tweens.getDelta = () => game.loop.delta;
      copy = new OffscreenCanvas(game.canvas.width, game.canvas.height);
    },

    frame: (): Promise<string> => {
      const now = scene()?.time.now ?? 0;
      game.loop.step(game.loop.lastTime + FRAME * choreography.pace(now));

      const context = copy?.getContext("2d");
      if (!copy || !context) return Promise.resolve("");

      context.drawImage(game.canvas, 0, 0);
      return copy.convertToBlob({ type: "image/png" }).then(encode);
    },

    clock: () => ({
      loop: game.loop.time,
      delta: game.loop.delta,
      raw: game.loop.rawDelta,
      scene: scene()?.time.now ?? 0,
      wall: performance.now(),
    }),

    tick: (pace: number): void => {
      game.loop.step(game.loop.lastTime + FRAME * pace);
    },

    pace: (): number => choreography.pace(scene()?.time.now ?? 0),

    tempo: (base: number): void => choreography.tempo(base),

    resume: (): void => {
      copy = null;
      tweens.getDelta = wall;
      game.loop.wake(true);
    },

    creatures: (): Sighting[] => {
      const s = scene();
      if (!s) return [];

      return (main()?.managers?.entities?.all ?? [])
        .filter(
          (e) =>
            e.scene === s && !!e.getComponent(ComponentName.BEHAVIOR_QUEUE),
        )
        .map((e) => ({
          id: e.id,
          name: e.name,
          x: Math.round(e.x),
          y: Math.round(e.y),
        }));
    },

    props: (name: string): Point[] => {
      const s = scene();
      if (!s) return [];

      return (main()?.managers?.entities?.all ?? [])
        .filter((e) => e.scene === s && e.name === name)
        .map((e) => ({ x: Math.round(e.x), y: Math.round(e.y) }));
    },

    track: (path: Point[], seconds: number): Promise<void> => {
      if (path.length < 2) return Promise.resolve();

      const curve = new Phaser.Curves.Spline(
        path.map((p) => new Phaser.Math.Vector2(p.x, p.y)),
      );
      const at = new Phaser.Math.Vector2();
      return steer(seconds, (t) => curve.getPointAt(t, at), 0);
    },

    follow: (id: string, drift: Point, seconds: number): Promise<void> => {
      const entity = main()?.managers?.entities?.get(id);
      if (!entity) return Promise.resolve();

      const last = { x: entity.x, y: entity.y };
      return steer(
        seconds,
        (t) => {
          if (entity.active) {
            last.x = entity.x;
            last.y = entity.y;
          }
          return {
            x: last.x + drift.x * (t * 2 - 1),
            y: last.y + drift.y * (t * 2 - 1),
          };
        },
        FOLLOW_EASE,
      );
    },
  };
};
