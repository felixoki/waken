import {
  Direction,
  SpellConfig,
  SpellName,
  SoundName,
  EffectName,
  TriggerName,
} from "@server/types";
import { Entity } from "../Entity";
import type { Player } from "../Player";
import { Projectile } from "../Projectile";
import { Hitbox } from "../Hitbox";
import { vfx } from "../vfx";
import { EffectFactory } from "../factory/Effect";
import {
  DELAY_ATTACK,
  GREASE_DROPS,
  GREASE_GAP,
  GREASE_LAUNCH,
  GREASE_ROLL,
  GREASE_SPREAD,
  GREASE_THICK,
  GREASE_TRAVEL,
  GREASE_WAVES,
} from "@server/globals";
import { handlers } from ".";

const FIRE_BREATH_MOUTH: Record<Direction, { x: number; y: number }> = {
  [Direction.DOWN]: { x: 0, y: 20 },
  [Direction.UP]: { x: 0, y: -8 },
  [Direction.LEFT]: { x: -50, y: -12 },
  [Direction.RIGHT]: { x: 50, y: -12 },
};

const FIRE_BREATH_SPREAD = 0.3;

const STORM_LIFT = 320;
const STORM_GAP = 110;
const STORM_SCALES = [1, 0.55, 0.85, 0.5, 1.1, 0.65, 0.9];
const STORM_CHAIN_LIFT = 150;
const STORM_CHAIN_SCALE = 0.5;
const STORM_VOLUME = 0.4;
const STORM_CRACK = 0.2;

const visible = (scene: Phaser.Scene, x: number, y: number) =>
  scene.cameras.main.worldView.contains(x, y);

type SpellHandler = (
  entity: Entity,
  config: SpellConfig,
  target: { x: number; y: number },
  direction: { x: number; y: number },
  step?: number,
) => void;

const burst = (entity: Entity, config: SpellConfig, x: number, y: number) => {
  const scene = entity.scene;
  if (!scene.sys) return;

  const radius = config.radius!;
  const hitbox = new Hitbox(
    scene,
    x,
    y,
    radius * 2,
    radius * 2,
    entity.id,
    { ...config, duration: 150 },
  );
  hitbox.body.setCircle(radius);

  if ((entity as Player).isControllable) scene.managers.camera.shake(160, 0.0016);
};

export const spells: Record<SpellName, SpellHandler> = {
  [SpellName.SHARD]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const projectile = new Projectile(
      entity.scene,
      entity.x + direction.x * 16,
      entity.y + direction.y * 16,
      entity.id,
      direction,
      config,
    );

    entity.scene.managers.sound.play.sfx(SoundName.SHARD_LAUNCH, {
      position: { x: projectile.x, y: projectile.y },
    });

    const { main, embers } = vfx.emitters.shard(
      entity.scene,
      projectile.x,
      projectile.y,
      config.chargePercent,
    );
    projectile.setEmitter(main);
    projectile.setEmitter(embers);
  },

  [SpellName.CATCH_SOUL]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const projectile = new Projectile(
      entity.scene,
      entity.x + direction.x * 16,
      entity.y + direction.y * 16,
      entity.id,
      direction,
      config,
    );

    entity.scene.managers.sound.play.sfx(SoundName.SHARD_LAUNCH, {
      position: { x: projectile.x, y: projectile.y },
    });

    const { main, embers } = vfx.emitters.leaf(
      entity.scene,
      projectile.x,
      projectile.y,
    );
    projectile.setEmitter(main);
    projectile.setEmitter(embers);
  },

  [SpellName.SLASH]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
    step: number = 0,
  ) => {
    const flurry = config.flurry;

    if (step === 3 && flurry) {
      const scene = entity.scene;

      for (let i = 0; i < flurry.hits; i++)
        scene.time.delayedCall(i * flurry.interval, () => {
          if (!entity.scene) return;

          new Hitbox(
            scene,
            entity.x + direction.x * flurry.offset,
            entity.y + direction.y * flurry.offset,
            config.hitbox!.width,
            config.hitbox!.height,
            entity.id,
            config,
          );

          scene.managers.sound.play.sfx(SoundName.SLASH, {
            position: { x: entity.x, y: entity.y },
            rate: 1.5 + i * 0.06,
            volume: 0.5,
          });

          vfx.emitters.flurry(scene, entity, direction, i);
        });

      return;
    }

    const offset =
      step > 0 && config.combo ? config.combo[step - 1].offset : 20;

    new Hitbox(
      entity.scene,
      entity.x + direction.x * offset,
      entity.y + direction.y * offset,
      config.hitbox!.width,
      config.hitbox!.height,
      entity.id,
      config,
    );

    const emitters: Record<number, () => void> = {
      0: () => vfx.emitters.slash(entity.scene, entity, direction),
      1: () => vfx.emitters.backslash(entity.scene, entity, direction),
      2: () => vfx.emitters.stab(entity.scene, entity, direction),
    };

    emitters[step]?.();
  },

  [SpellName.REVIVE]: (
    entity: Entity,
    _config: SpellConfig,
    target: { x: number; y: number },
    _direction: { x: number; y: number },
  ) => {
    vfx.emitters.puff(entity.scene, target.x, target.y);
  },

  [SpellName.ILLUMINATE]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    _direction: { x: number; y: number },
  ) => {
    vfx.shaders.illuminate(entity.scene, config.duration!);
  },

  [SpellName.GAIN_MOMENTUM]: (entity: Entity) => {
    vfx.emitters.puff(entity.scene, entity.x, entity.y);
  },

  [SpellName.REFLECT_DAMAGE]: (entity: Entity) => {
    vfx.emitters.puff(entity.scene, entity.x, entity.y);
  },

  [SpellName.HEAL_PARTY]: (entity: Entity) => {
    vfx.emitters.hearts(entity.scene, entity.x, entity.y);
  },

  [SpellName.SHIELD]: (entity: Entity) => {
    const size = entity.displayHeight;
    vfx.quads.tide(
      entity.scene,
      entity.x,
      entity.y + Math.round(size * 0.44),
      size * 0.8,
      650,
      entity,
    );
  },

  [SpellName.HURT_SHADOWS]: (
    entity: Entity,
    config: SpellConfig,
    target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    new Hitbox(
      entity.scene,
      target.x,
      target.y,
      config.hitbox!.width,
      config.hitbox!.height,
      entity.id,
      config,
    );

    vfx.emitters.claw(
      entity.scene,
      target.x,
      target.y,
      { width: config.hitbox!.width, height: config.hitbox!.height },
      direction,
    );
  },

  [SpellName.GREASE]: (
    entity: Entity,
    config: SpellConfig,
    target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const scene = entity.scene;
    const length = Math.hypot(direction.x, direction.y) || 1;
    const dir = { x: direction.x / length, y: direction.y / length };
    const distance = Math.min(
      Math.hypot(target.x - entity.x, target.y - entity.y),
      config.range!,
    );
    const seed = handlers.grease.seed(target.x, target.y);

    const lobes = Array.from({ length: GREASE_WAVES }, (_, i) => {
      const reach = Math.max(
        12,
        distance - (GREASE_WAVES - 1 - i) * GREASE_GAP - GREASE_ROLL,
      );
      return {
        x: entity.x + dir.x * reach,
        y: entity.y + dir.y * reach,
        start: i * GREASE_LAUNCH,
      };
    });

    handlers.grease.lay(scene, entity.id, config, lobes, dir, seed);

    const hits = new Set<string>();

    for (const lobe of lobes)
      scene.time.delayedCall(lobe.start, () => {
        if (!scene.sys) return;

        let hitbox: Hitbox | null = null;
        const span = GREASE_ROLL * 2;

        vfx.quads.wave(
          scene,
          lobe,
          dir,
          GREASE_ROLL,
          (front, done) => {
            if (!scene.sys) return;

            if (!hitbox) {
              hitbox = new Hitbox(scene, lobe.x, lobe.y, span, span, entity.id, {
                ...config,
                duration: 0,
              });
              hitbox.hits = hits;
            }

            if (!hitbox.active) return;

            if (done) {
              hitbox.destroy();
              return;
            }

            const r = Math.max(8, front * 0.7);
            hitbox.setPosition(lobe.x + dir.x * front * 0.6, lobe.y + dir.y * front * 0.6);
            hitbox.body.setCircle(r, span / 2 - r, span / 2 - r);
          },
          {
            spread: GREASE_SPREAD,
            thick: GREASE_THICK,
            travel: GREASE_TRAVEL,
            oil: 1,
            tint: GREASE_DROPS,
          },
        );
      });
  },

  [SpellName.BLINK]: (
    entity: Entity,
    config: SpellConfig,
    target: { x: number; y: number },
    _direction: { x: number; y: number },
  ) => {
    const dx = target.x - entity.x;
    const dy = target.y - entity.y;

    const angle = Math.atan2(dy, dx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const center = handlers.path.position(entity);
    const ox = center.x - entity.x;
    const oy = center.y - entity.y;
    const step = (entity.scene.tileManager?.map?.tileWidth ?? 16) / 2;

    let dist = Math.min(Math.hypot(dx, dy), config.range!);
    while (
      dist > 0 &&
      !handlers.path.fits(
        entity,
        entity.x + ox + cos * dist,
        entity.y + oy + sin * dist,
      )
    )
      dist -= step;
    dist = Math.max(0, dist);

    const x = entity.x + cos * dist;
    const y = entity.y + sin * dist;

    vfx.emitters.puff(entity.scene, entity.x, entity.y);

    if (dist === 0) return;

    if ((entity as Player).isControllable) {
      const fromX = entity.x;
      const fromY = entity.y;

      entity.setPosition(x, y);
      entity.scene.managers.camera.dash();

      for (const trigger of handlers.trigger.resolve(entity, TriggerName.BLINK))
        handlers.trigger.fire(entity, trigger, fromX, fromY);
    }

    vfx.emitters.puff(entity.scene, x, y);
  },

  [SpellName.HYPERBEAM]: (entity: Entity) => {
    vfx.emitters.puff(entity.scene, entity.x, entity.y);
  },

  [SpellName.METEOR_SHOWER]: (
    entity: Entity,
    config: SpellConfig,
    target: { x: number; y: number },
    _direction: { x: number; y: number },
  ) => {
    let isShaking = false;

    vfx.quads.meteors(
      entity.scene,
      target,
      config.radius!,
      6,
      (impact) => {
        entity.scene?.managers.sound.play.sfx(SoundName.METEOR, {
          position: impact,
        });
      },
      (impact) => {
        if (!entity.scene) return;

        if (!isShaking && visible(entity.scene, impact.x, impact.y)) {
          isShaking = true;
          entity.scene.cameras.main.shake(2000, 0.0004);
        }

        new Hitbox(
          entity.scene,
          impact.x,
          impact.y,
          config.hitbox!.width,
          config.hitbox!.height,
          entity.id,
          config,
        );
      },
    );
  },

  [SpellName.LIGHTNING_STRIKE]: (
    entity: Entity,
    config: SpellConfig,
    target: { x: number; y: number },
    _direction: { x: number; y: number },
  ) => {
    const scene = entity.scene;
    const chain = config.chain!;
    const spread = config.range!;
    const struck = new Set<string>();
    let jumps = 0;
    let seed = (Math.floor(target.x) * 73856093) ^ (Math.floor(target.y) * 19349663);

    const random = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const strike = (
      x: number,
      y: number,
      scale: number,
      lift: number,
      hit: SpellConfig,
    ) => {
      if (!scene.sys) return;

      vfx.quads.storm(scene, x, y, config.radius! * scale, lift, () => {
        if (!scene.sys) return;

        scene.managers.sound.play.sfx(SoundName.LIGHTNING_STRIKE, {
          position: { x, y },
          volume: STORM_VOLUME * Math.min(scale, 1),
          seek: STORM_CRACK,
        });

        new Hitbox(
          scene,
          x,
          y,
          config.hitbox!.width * scale,
          config.hitbox!.height * scale,
          entity.id,
          hit,
        );

        const weaker: SpellConfig = {
          ...hit,
          damage: {
            ...hit.damage,
            amount: Math.round(hit.damage.amount * chain.falloff),
          },
          knockback: 0,
        };

        for (const other of scene.managers.entities.entities.values()) {
          if (jumps >= chain.limit) break;
          if (other.id === entity.id || struck.has(other.id)) continue;
          if (!other.active || !other.hasEffect(EffectName.WET)) continue;

          const dx = other.x - x;
          const dy = other.y - y;
          if (dx * dx + dy * dy > chain.range * chain.range) continue;

          struck.add(other.id);
          jumps++;

          vfx.quads.arc(scene, { x, y }, { x: other.x, y: other.y });
          strike(other.x, other.y, STORM_CHAIN_SCALE, STORM_CHAIN_LIFT, weaker);
        }
      });
    };

    vfx.quads.gale(
      scene,
      target.x,
      target.y,
      spread * 1.15,
      STORM_LIFT + STORM_SCALES.length * STORM_GAP,
    );

    for (let i = 0; i < STORM_SCALES.length; i++) {
      const angle = random() * Math.PI * 2;
      const reach = i === 0 ? 0 : spread * (0.35 + 0.65 * Math.sqrt(random()));
      const x = target.x + Math.cos(angle) * reach;
      const y = target.y + Math.sin(angle) * reach * 0.6;
      const delay = i * STORM_GAP + (i === 0 ? 0 : random() * STORM_GAP);

      scene.time.delayedCall(delay, () =>
        strike(x, y, STORM_SCALES[i], STORM_LIFT, config),
      );
    }

    scene.time.delayedCall(STORM_LIFT, () => {
      if (scene.sys && visible(scene, target.x, target.y))
        scene.cameras.main.shake(140, 0.002);
    });
  },

  [SpellName.DARK_WAVE]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const scene = entity.scene;
    const range = config.range!;
    const origin = {
      x: entity.x + direction.x * 10,
      y: entity.y + direction.y * 10,
    };

    let hitbox: Hitbox | null = null;

    vfx.quads.wave(scene, origin, direction, range, (front, done) => {
      if (!scene.sys) return;

      if (!hitbox) {
        hitbox = new Hitbox(
          scene,
          origin.x,
          origin.y,
          range,
          range,
          entity.id,
          config,
        );

        if ((entity as Player).isControllable)
          scene.managers.camera.shake(90, 0.0006);
      }

      if (!hitbox.active) return;

      if (done) {
        hitbox.destroy();
        return;
      }

      const r = Math.min(range / 2, Math.max(14, front * 0.55));

      hitbox.setPosition(
        origin.x + direction.x * front * 0.72,
        origin.y + direction.y * front * 0.72,
      );
      hitbox.body.setCircle(r, range / 2 - r, range / 2 - r);
    });
  },

  [SpellName.HYPNIC_JERK]: (entity: Entity, config: SpellConfig) => {
    const { x, y } = entity.body.center;

    vfx.quads.nova(entity.scene, x, y, config.radius!, () =>
      burst(entity, config, x, y),
    );
  },

  [SpellName.SUNDER]: (entity: Entity, config: SpellConfig) => {
    const { x, y } = entity.body.center;

    vfx.quads.sunder(entity.scene, x, y, config.radius!, () =>
      burst(entity, config, x, y),
    );
  },

  [SpellName.DELTA_WAVE]: (entity: Entity, config: SpellConfig) => {
    const scene = entity.scene;
    const radius = config.radius!;
    const { x, y } = entity.body.center;

    let hitbox: Hitbox | null = null;

    const splash = vfx.quads.swell(scene, x, y, radius, config.duration!, (front, inner, done) => {
      if (!scene.sys) return;

      if (!hitbox) {
        hitbox = new Hitbox(scene, x, y, radius * 2, radius * 2, entity.id, {
          ...config,
          duration: 0,
        });
        hitbox.onImpact = (target) =>
          splash(target.body.center.x, target.body.center.y);

        if ((entity as Player).isControllable)
          scene.managers.camera.shake(160, 0.0016);
      }

      if (!hitbox.active) return;

      if (done) {
        hitbox.destroy();
        return;
      }

      const r = Math.max(8, front);

      hitbox.inner = inner;
      hitbox.body.setCircle(r, radius - r, radius - r);
    });
  },

  [SpellName.DRAGON_FORM]: (entity: Entity, config: SpellConfig) => {
    entity.addEffect(EffectFactory.create(config.transform!, entity));
  },

  [SpellName.FROG_FORM]: (entity: Entity, config: SpellConfig) => {
    entity.addEffect(EffectFactory.create(config.transform!, entity));
  },

  [SpellName.SWIPE]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const reach = config.hitbox!.width;
    const girth = config.hitbox!.height;
    const horizontal = Math.abs(direction.x) >= Math.abs(direction.y);
    const x = entity.x + direction.x * (reach * 0.5 + 8);
    const y = entity.y + direction.y * (reach * 0.5 + 8);

    const impact = (config.animation?.impact as number) ?? 0;
    const frameRate = config.animation?.frameRate ?? 14;
    const delay = Math.max(0, (impact / frameRate) * 1000 - DELAY_ATTACK);

    entity.scene.time.delayedCall(delay, () => {
      if (!entity.scene) return;
      new Hitbox(
        entity.scene,
        x,
        y,
        horizontal ? reach : girth,
        horizontal ? girth : reach,
        entity.id,
        { ...config, duration: 120 },
      );
    });
  },

  [SpellName.LEAP]: (
    entity: Entity,
    config: SpellConfig,
    target: { x: number; y: number },
  ) => {
    const scene = entity.scene;
    const ground = handlers.combat.attack(entity, config.name)?.ground ?? {
      x: 0,
      y: 0,
    };
    const dx = target.x - entity.x - ground.x;
    const dy = target.y - entity.y - ground.y;
    const angle = Math.atan2(dy, dx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const center = handlers.path.position(entity);
    const ox = center.x - entity.x;
    const oy = center.y - entity.y;
    const step = (scene.tileManager?.map?.tileWidth ?? 16) / 2;

    let dist = Math.min(Math.hypot(dx, dy), config.range!);
    while (
      dist > 0 &&
      !handlers.path.fits(
        entity,
        entity.x + ox + cos * dist,
        entity.y + oy + sin * dist,
      )
    )
      dist -= step;
    dist = Math.max(0, dist);

    const [from, to] = config.animation?.airborne ?? [0, 0];
    const frameRate = config.animation?.frameRate ?? 12;
    const delay = Math.max(0, (from / frameRate) * 1000 - DELAY_ATTACK);
    const air = ((to - from) / frameRate) * 1000;
    const moves =
      (entity as Player).isControllable ||
      !scene.managers.players.get(entity.id);

    const x = entity.x + ground.x + cos * dist;
    const y = entity.y + ground.y + sin * dist;

    vfx.quads.quake(scene, x, y, config.radius!, delay + air, () => {
      if (!scene.sys) return;

      burst(entity, config, x, y);
      if (config.sounds.impact)
        scene.managers.sound.play.sfx(config.sounds.impact, {
          position: { x, y },
        });
    });

    if (!moves || dist === 0) return;

    scene.time.delayedCall(delay, () => {
      if (!entity.scene) return;

      scene.tweens.add({
        targets: entity,
        x: entity.x + cos * dist,
        y: entity.y + sin * dist,
        duration: air,
        ease: "Sine.easeInOut",
        onUpdate: () => entity.syncDepth(),
      });
    });
  },

  [SpellName.FIRE_BREATH]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const reach = config.hitbox!.width;

    const length = Math.hypot(direction.x, direction.y) || 1;
    const dx = direction.x / length;
    const dy = direction.y / length;

    const side = reach * FIRE_BREATH_SPREAD;
    const fx = dx * reach;
    const fy = dy * reach;
    const ax = fx - dy * side;
    const ay = fy + dx * side;
    const bx = fx + dy * side;
    const by = fy - dx * side;
    const left = Math.min(0, ax, bx);
    const top = Math.min(0, ay, by);
    const w = Math.max(0, ax, bx) - left;
    const h = Math.max(0, ay, by) - top;

    const startFrame = 10;
    const frameRate = config.animation?.frameRate ?? 12;
    const delay = Math.max(0, (startFrame / frameRate) * 1000 - DELAY_ATTACK);

    entity.scene.time.delayedCall(delay, () => {
      if (!entity.scene) return;

      const mouth = FIRE_BREATH_MOUTH[entity.facing];
      const x = entity.x + mouth.x;
      const y = entity.y + mouth.y;

      const hitbox = new Hitbox(
        entity.scene,
        x + left + w / 2,
        y + top + h / 2,
        w,
        h,
        entity.id,
        { ...config, duration: 0 },
      );

      hitbox.cone = { x, y, dx, dy, reach: 0, spread: FIRE_BREATH_SPREAD };

      const onReach = (front: number, done: boolean) => {
        if (!hitbox.active) return;

        if (done) {
          hitbox.destroy();
          return;
        }

        hitbox.cone!.reach = Math.min(front, reach);
        hitbox.drawCone();
      };

      const depth =
        entity.facing === Direction.DOWN ? entity.depth : entity.depth - 10;

      vfx.emitters.fireBreath(entity.scene, x, y, direction, reach, 600, depth);

      vfx.quads.breath(
        entity.scene,
        x,
        y,
        direction,
        reach,
        600,
        depth,
        onReach,
      );
    });
  },

  [SpellName.BITE]: (
    entity: Entity,
    config: SpellConfig,
    _target: { x: number; y: number },
    direction: { x: number; y: number },
  ) => {
    const reach = config.hitbox!.width;
    const girth = config.hitbox!.height;
    const horizontal = Math.abs(direction.x) >= Math.abs(direction.y);

    const bx = entity.x + direction.x * (reach * 0.5 + 12);
    const by = entity.y + direction.y * (reach * 0.5 + 12);

    const biteFrame = 8;
    const frameRate = config.animation?.frameRate ?? 14;
    const impactMs = (biteFrame / frameRate) * 1000;
    const hitDelay = Math.max(0, impactMs - DELAY_ATTACK);

    vfx.quads.spikes(entity.scene, bx, by, direction, reach * 0.55, hitDelay);

    entity.scene.time.delayedCall(hitDelay + 110, () => {
      if (!entity.scene) return;
      new Hitbox(
        entity.scene,
        bx,
        by,
        horizontal ? reach : girth,
        horizontal ? girth : reach,
        entity.id,
        config,
      );
    });
  },
};
