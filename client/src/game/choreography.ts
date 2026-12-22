import {
  ComponentName,
  DevCommand,
  Direction,
  EntityName,
  Event,
  Input,
  SlotType,
  SoundName,
  SpellName,
  StateName,
} from "@server/types";
import type { HotbarComponent } from "./components/Hotbar";
import type { GrowableComponent } from "./components/Growable";
import type { Raking } from "./state/Raking";
import type { Entity } from "./Entity";
import EventBus from "./EventBus";
import { handlers } from "./handlers";
import type { Player } from "./Player";
import type { Villain } from "./Villain";
import type { MainScene } from "./scenes/Main";

type Point = { x: number; y: number };

export type Mark =
  | Point
  | { near: string; within?: number }
  | { through: string; by: number; within: number };

export type Beat =
  | { act: "wait"; ms: number; still?: boolean; face?: Point }
  | { act: "await"; near: string; within: number; ms: number; count?: number }
  | { act: "signal"; name: string }
  | { act: "slow"; scale: number; ms: number }
  | { act: "spawn"; name: string; at: Point; hp?: number }
  | { act: "health"; name: string; hp: number; near?: string }
  | { act: "punch"; zoom?: number; shake?: number }
  | { act: "cue"; name: string; ms: number; still?: boolean }
  | { act: "run"; to: Mark; within?: number; ms?: number; walk?: boolean }
  | { act: "roll"; toward: Mark }
  | { act: "jump"; toward: Mark }
  | { act: "engage" }
  | { act: "use"; item: EntityName; at: Mark; after?: number; hold?: number; still?: boolean; seed?: EntityName }
  | { act: "build"; item: EntityName; at: Point; aim?: number; after?: number }
  | {
      act: "cast";
      spell: SpellName;
      at: Mark;
      clicks?: number;
      gap?: number;
      taps?: number[];
      after?: number;
      hold?: number;
    };

export type Filler = { spell: SpellName; near: string };

export type Step = {
  act: Beat["act"];
  start: number;
  end: number;
  from: Point;
  to?: Point;
};

const ARRIVE = 14;
const DEAD_ZONE = 0.35;
const PRESS = 80;
const GAP = 260;
const AFTER = 450;
const ROLL_MAX = 900;
const JUMP_MAX = 1200;
const READY_MAX = 1200;
const PUNCH_IN = 90;
const PUNCH_OUT = 520;
const PUNCH_ZOOM = 1.12;
const PUNCH_SHAKE = 0.004;
const ORBIT = 48;
const REACH = 260;
const CLOSE = 34;
const RELEASE = 120;
const AIM = 450;

const steer = (from: Point, to: Point): Direction[] => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const moving: Direction[] = [];

  if (dy / length < -DEAD_ZONE) moving.push(Direction.UP);
  if (dy / length > DEAD_ZONE) moving.push(Direction.DOWN);
  if (dx / length < -DEAD_ZONE) moving.push(Direction.LEFT);
  if (dx / length > DEAD_ZONE) moving.push(Direction.RIGHT);
  return moving;
};

const orbit = (player: Player, around: Point): Direction[] => {
  const dx = player.x - around.x;
  const dy = player.y - around.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return [Direction.RIGHT];

  const pull = (ORBIT - distance) / ORBIT;
  return steer(player, {
    x: player.x - dy / distance + (dx / distance) * pull,
    y: player.y + dx / distance + (dy / distance) * pull,
  });
};

const fired: string[] = [];
const tempo = { base: 1, scale: 1, until: 0 };
const heard = new Set<string>();

const living = (player: Player, names: string): Entity[] => {
  const wanted = names.split("|");
  return player.scene.managers.entities.all.filter(
    (e) =>
      e.scene === player.scene && e.active && wanted.includes(e.name) && e.health > 0,
  );
};

const around = (player: Player, names: string, within: number): Entity[] =>
  living(player, names).filter(
    (e) => Math.hypot(e.x - player.x, e.y - player.y) <= within,
  );

const nearest = (player: Player, name: string): Entity | undefined =>
  living(player, name).sort(
    (a, b) =>
      Math.hypot(a.x - player.x, a.y - player.y) -
      Math.hypot(b.x - player.x, b.y - player.y),
  )[0];

const resolve = (player: Player, mark: Mark, last: Point): Point => {
  if ("x" in mark) return mark;

  if ("near" in mark) {
    const entity = nearest(player, mark.near);
    if (!entity || Math.hypot(entity.x - player.x, entity.y - player.y) > (mark.within ?? REACH)) return last;
    return { x: entity.x, y: entity.y };
  }

  const crowd = living(player, mark.through).filter(
    (e) => Math.hypot(e.x - player.x, e.y - player.y) < mark.within,
  );
  if (!crowd.length) return { x: player.x, y: player.y };

  const center = {
    x: crowd.reduce((sum, e) => sum + e.x, 0) / crowd.length,
    y: crowd.reduce((sum, e) => sum + e.y, 0) / crowd.length,
  };
  const dx = center.x - player.x;
  const dy = center.y - player.y;
  const length = Math.hypot(dx, dy) || 1;
  return {
    x: center.x + (dx / length) * mark.by,
    y: center.y + (dy / length) * mark.by,
  };
};

const aim = (player: Player, at: Point) => {
  const camera = player.scene.cameras.main;
  const pointer = player.scene.input.activePointer;
  pointer.x = (at.x - camera.worldView.x) * camera.zoom;
  pointer.y = (at.y - camera.worldView.y) * camera.zoom;
};

const equip = (player: Player, spell: SpellName) => {
  const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
  const held = hotbar?.get();
  if (held?.type === SlotType.SPELL && held.name === spell) return;
  hotbar?.set({ type: SlotType.SPELL, name: spell });
};

const hold = (player: Player, item: EntityName) => {
  const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
  const held = hotbar?.get();
  if (held?.type === SlotType.ENTITY && held.item.name === item) return;
  hotbar?.set({ type: SlotType.ENTITY, item: { name: item, quantity: 1, stackable: false } });
};

const engage = (player: Player) => {
  const main = player.scene.game.scene.getScene("main") as MainScene;
  for (const entity of main.managers.entities.all) {
    if (entity.name !== EntityName.VILLAIN) continue;
    const villain = entity as Villain;
    villain.isEncountered = true;
    villain.isEngaged = true;
    villain.engagements = 1;
  }
};

const place = (player: Player, name: EntityName, at: Point) => {
  const scene = player.scene;
  const main = scene.game.scene.getScene("main") as MainScene;
  const { x, y } = handlers.build.snap(name, at.x, at.y);
  scene.managers.socket.emit(Event.BUILD_PLACE, {
    name,
    map: player.map,
    x,
    y,
    clears: handlers.build.clears(name, x, y, player, main),
  });
  scene.managers.sound.play.sfx(SoundName.BUILD_PLACE, { position: { x, y } });
};

const water = (player: Player, at: Point) => {
  const crop = player.scene.managers.entities.all
    .filter(
      (e) =>
        e.scene === player.scene &&
        !!e.getComponent<GrowableComponent>(ComponentName.GROWABLE)?.needsWater(),
    )
    .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
  if (!crop) return;

  player.target = { x: crop.x, y: crop.y, id: crop.id };
  player.setFacing(handlers.direction.fromAngle(Math.atan2(crop.y - player.y, crop.x - player.x)));
  player.transitionTo(StateName.WATERING);
};

const plant = (player: Player, seed: EntityName, at: Point) => {
  const here = player.scene.managers.entities.all.filter((e) => e.scene === player.scene);
  const crops = here.filter((e) => !!e.getComponent<GrowableComponent>(ComponentName.GROWABLE));
  const plot = here
    .filter(
      (e) =>
        e.name === EntityName.FARMPLOT &&
        !crops.some((c) => Math.abs(c.x - e.x) < 1 && Math.abs(c.y - e.y) < 1),
    )
    .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
  if (!plot) return;

  const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
  if (hotbar) hotbar.seed = seed;
  player.target = { x: plot.x, y: plot.y, id: plot.id };
  player.setFacing(handlers.direction.fromAngle(Math.atan2(plot.y - player.y, plot.x - player.x)));
  (player.states?.get(StateName.RAKING) as Raking | undefined)?.setSeed(seed);
  player.transitionTo(StateName.RAKING);
};

const mine = (player: Player, at: Point) => {
  const rock = player.scene.managers.entities.all
    .filter((e) => e.scene === player.scene && e.active && !!e.getComponent(ComponentName.MINEABLE))
    .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
  rock?.emit("pointed");
};

const facing = (player: Player, at: Point) =>
  handlers.direction.fromAngle(Math.atan2(at.y - player.y, at.x - player.x));

export const choreography = {
  pace: (now: number): number => (now < tempo.until ? tempo.scale : tempo.base),

  tempo: (base: number): void => {
    tempo.base = base;
    tempo.until = 0;
  },

  fired: (): string[] => fired.splice(0),

  place,

  hear: (names: string[]): void => {
    for (const name of names) heard.add(name);
  },

  run: (player: Player, beats: Beat[], filler?: Filler): Promise<Step[]> =>
    new Promise((done) => {
      const origin = player.scene.time.now;
      const steps: Step[] = [];
      let index = -1;
      let start = 0;
      let target: Point = { x: player.x, y: player.y };
      let focus: Point = { x: player.x, y: player.y };
      let pressed = -1;
      let ready = false;

      const round = (p: Point): Point => ({ x: Math.round(p.x), y: Math.round(p.y) });

      const next = (now: number) => {
        const step = steps[index];
        if (step) {
          step.end = Math.round(now - origin);
          const act = beats[index]?.act;
          if (act === "run" || act === "roll" || act === "jump" || act === "cast" || act === "use") step.to = round(target);
        }

        index++;
        start = now;
        pressed = -1;
        ready = false;

        const beat = beats[index];
        if (beat?.act === "build") EventBus.emit(Event.BUILD_SELECT, beat.item);
        else if (beats[index - 1]?.act === "build") EventBus.emit(Event.BUILD_SELECT, null);
        if (!beat) return;

        steps.push({ act: beat.act, start: Math.round(now - origin), end: 0, from: round(player) });

        if (beat.act === "cast") equip(player, beat.spell);
      };

      const finish = () => {
        player.puppet = null;
        done(steps);
      };

      const idle = (): Partial<Input> => ({
        moving: [],
        isRunning: false,
        isRolling: false,
        isJumping: false,
        pointerdown: false,
        target: undefined,
      });

      const drift = (face?: Point): Partial<Input> => ({
        ...idle(),
        moving: orbit(player, focus),
        ...(face ? { facing: facing(player, face) } : {}),
      });

      const busy = (now: number, face?: Point): Partial<Input> => {
        const foe = filler && nearest(player, filler.near);
        if (!filler || !foe || Math.hypot(foe.x - player.x, foe.y - player.y) > REACH) return drift(face);

        focus = { x: foe.x, y: foe.y };
        aim(player, foe);
        equip(player, filler.spell);

        if (Math.hypot(foe.x - player.x, foe.y - player.y) > CLOSE)
          return { ...idle(), moving: steer(player, foe), facing: facing(player, foe), isRunning: true };

        const into = (now - start) % GAP;
        return {
          ...idle(),
          moving: orbit(player, focus),
          facing: facing(player, foe),
          pointerdown: into < PRESS,
          target: into < PRESS ? { x: foe.x, y: foe.y } : undefined,
        };
      };

      heard.clear();
      next(player.scene.time.now);

      player.puppet = () => {
        const now = player.scene.time.now;
        const elapsed = now - start;
        const beat = beats[index];
        if (!beat) {
          finish();
          return idle();
        }

        if (beat.act === "wait") {
          if (elapsed >= beat.ms) next(now);
          if (beat.still) return beat.face ? { ...idle(), facing: facing(player, beat.face) } : idle();
          return busy(now, beat.face);
        }

        if (beat.act === "signal") {
          fired.push(beat.name);
          heard.add(beat.name);
          next(now);
          return idle();
        }

        if (beat.act === "slow") {
          tempo.scale = beat.scale;
          tempo.until = now + beat.ms;
          next(now);
          return idle();
        }

        if (beat.act === "spawn") {
          EventBus.emit(Event.DEV_COMMAND, {
            name: DevCommand.SPAWN,
            args: [beat.name, Math.round(beat.at.x - player.x), Math.round(beat.at.y - player.y), ...(beat.hp ? [beat.hp] : [])],
          });
          next(now);
          return idle();
        }

        if (beat.act === "health") {
          EventBus.emit(Event.DEV_COMMAND, { name: DevCommand.HEALTH, args: [beat.name, beat.hp, ...(beat.near ? [beat.near] : [])] });
          next(now);
          return idle();
        }

        if (beat.act === "punch") {
          const camera = player.scene.cameras.main;
          const zoom = Math.round(camera.zoom);
          camera.zoomTo(zoom * (beat.zoom ?? PUNCH_ZOOM), PUNCH_IN, "Quad.easeOut");
          player.scene.time.delayedCall(PUNCH_IN, () =>
            camera.zoomTo(zoom, PUNCH_OUT, "Sine.easeInOut"),
          );
          camera.shake(PUNCH_IN + 160, beat.shake ?? PUNCH_SHAKE);
          next(now);
          return idle();
        }

        if (beat.act === "cue") {
          if (heard.has(beat.name) || elapsed >= beat.ms) next(now);
          return beat.still ? idle() : busy(now);
        }

        if (beat.act === "await") {
          const entity = nearest(player, beat.near);
          const close = around(player, beat.near, beat.within).length >= (beat.count ?? 1);
          if (close || elapsed >= beat.ms) next(now);
          if (!entity) return busy(now);
          if (filler) return busy(now, entity);
          focus = { x: entity.x, y: entity.y };
          aim(player, entity);
          return drift(entity);
        }

        if (beat.act === "run") {
          target = resolve(player, beat.to, target);
          focus = target;
          aim(player, target);
          const distance = Math.hypot(target.x - player.x, target.y - player.y);
          if (distance <= (beat.within ?? ARRIVE) || elapsed >= (beat.ms ?? Infinity)) {
            next(now);
            return idle();
          }
          return {
            ...idle(),
            moving: steer(player, target),
            facing: facing(player, target),
            isRunning: !beat.walk,
          };
        }

        if (beat.act === "roll") {
          if (pressed < 0) {
            target = resolve(player, beat.toward, target);
            aim(player, target);
            pressed = now;
            return {
              ...idle(),
              moving: steer(player, target),
              facing: facing(player, target),
              isRolling: true,
            };
          }
          if (
            (elapsed > 50 && player.state !== StateName.ROLLING) ||
            elapsed >= ROLL_MAX
          )
            next(now);
          return { ...idle(), moving: steer(player, target) };
        }

        if (beat.act === "jump") {
          if (pressed < 0) {
            target = resolve(player, beat.toward, target);
            aim(player, target);
            pressed = now;
            return {
              ...idle(),
              moving: steer(player, target),
              facing: facing(player, target),
              isJumping: true,
            };
          }
          if (
            (elapsed > 50 && player.state !== StateName.JUMPING) ||
            elapsed >= JUMP_MAX
          )
            next(now);
          return { ...idle(), moving: steer(player, target), facing: facing(player, target) };
        }

        if (beat.act === "engage") {
          engage(player);
          next(now);
          return idle();
        }

        if (beat.act === "build") {
          hold(player, EntityName.HAMMER);
          target = handlers.build.snap(beat.item, beat.at.x, beat.at.y);
          if (!ready) {
            aim(player, target);
            if (elapsed < (beat.aim ?? AIM)) return { ...idle(), facing: facing(player, target) };
            ready = true;
            start = now;
            place(player, beat.item, target);
            if (beats[index + 1]?.act !== "build") EventBus.emit(Event.BUILD_SELECT, null);
          }
          const following = beats[index + 1];
          if (following?.act === "build")
            aim(player, handlers.build.snap(following.item, following.at.x, following.at.y));
          if (now - start >= (beat.after ?? AFTER)) next(now);
          return { ...idle(), facing: facing(player, target) };
        }

        if (beat.act === "use") {
          hold(player, beat.item);
          target = resolve(player, beat.at, target);
          aim(player, target);
          if (!ready) {
            if ((player.isLocked && elapsed < READY_MAX) || elapsed < RELEASE)
              return beat.still ? { ...idle(), facing: facing(player, target) } : drift(target);
            ready = true;
            start = now;
            if (beat.item === EntityName.WATERING_CAN) water(player, target);
            if (beat.seed) plant(player, beat.seed, target);
            if (beat.item === EntityName.PICKAXE) mine(player, target);
          }

          const since = now - start;
          const press = beat.hold ?? PRESS;
          if (since >= press + (beat.after ?? AFTER)) next(now);
          const pressing =
            beat.item !== EntityName.WATERING_CAN &&
            beat.item !== EntityName.PICKAXE &&
            !beat.seed &&
            since < press;
          return {
            ...idle(),
            facing: facing(player, target),
            pointerdown: pressing,
            target: pressing ? { x: target.x, y: target.y } : undefined,
          };
        }

        equip(player, beat.spell);

        if (!ready) {
          target = resolve(player, beat.at, target);
          focus = target;
          aim(player, target);
          if ((player.isLocked && elapsed < READY_MAX) || elapsed < RELEASE) return drift(target);
          ready = true;
          start = now;
        }

        const press = beat.hold ?? PRESS;
        const gap = Math.max(beat.gap ?? GAP, press + PRESS);
        const taps = beat.taps ?? Array.from({ length: beat.clicks ?? 1 }, (_, i) => i * gap);
        const since = now - start;
        aim(player, target);

        const click = taps.reduce((last, at, i) => (at <= since ? i : last), 0);
        const into = since - taps[click];
        if (click === taps.length - 1 && into >= press) {
          if (into >= press + (beat.after ?? AFTER)) next(now);
          return drift();
        }

        if (click !== pressed) {
          pressed = click;
          target = resolve(player, beat.at, target);
          aim(player, target);
        }

        return {
          ...idle(),
          facing: facing(player, target),
          pointerdown: into < press,
          target: into < press || beat.hold ? { x: target.x, y: target.y } : undefined,
        };
      };
    }),
};
