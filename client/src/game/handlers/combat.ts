import {
  AttackConfig,
  ComponentName,
  Direction,
  DirectionVectors,
  EffectName,
  EntityName,
  Event,
  NoticeKind,
  SlotType,
  SoundName,
  SpellConfig,
  SpellName,
  StateName,
  Warning,
} from "@server/types";
import { Entity } from "../Entity";
import { Hitbox } from "../Hitbox";
import { HotbarComponent } from "../components/Hotbar";
import { configs } from "@server/configs";
import {
  DURATION_COMBO_LOCK,
  DURATION_FINISHER_LOCK,
  ENTITY_PARTY_RANGE,
  MAX_HEALTH,
  DURATION_HURT_FLASH,
} from "@server/globals";
import { handlers } from ".";
import EventBus from "../EventBus";
import { vfx } from "../vfx";
import type { Scene } from "../scenes/Scene";

export const combat = {
  blocked: (entity: Entity): Warning.SACRED | undefined => {
    const player = entity.scene.managers.players.get(entity.id);
    if (!player?.isControllable || player.isFreecast) return;
    if (!configs.maps[player.map]?.isSacred) return;

    const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
    return hotbar?.get()?.type === SlotType.SPELL ? Warning.SACRED : undefined;
  },

  fizzle: (entity: Entity, warning: Warning.NO_MANA | Warning.SACRED) => {
    EventBus.emit(Event.NOTIFY, { kind: NoticeKind.WARN, warning });
    entity.scene.managers.sound.play.sfx(SoundName.FIZZLE);
  },

  resolve: (entity: Entity): SpellConfig | null => {
    const player = entity.scene.managers.players.get(entity.id);

    if (player) {
      const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
      const equipped = hotbar?.get();

      if (!equipped) return null;
      if (configs.maps[player.map]?.isSacred && !player.isFreecast) return null;

      if (equipped.type === SlotType.SPELL)
        return configs.spells[equipped.name] ?? null;

      return null;
    }

    const name = entity.hasEffect(EffectName.DRAGON)
      ? EntityName.DRAGON
      : entity.name;

    const pending = entity.spell;

    if (pending) {
      const spell = configs.spells[pending];
      if (!spell) return null;

      const attack = handlers.combat.attack(entity, pending);
      return attack?.damage ? { ...spell, damage: attack.damage } : spell;
    }

    const definition = configs.entities[name];
    const attack = definition?.attacks?.find(
      (a) => a.state === StateName.CASTING && a.spell,
    );

    if (!attack?.spell) return null;
    return configs.spells[attack.spell] ?? null;
  },

  wounded: (entity: Entity): boolean => {
    for (const ally of entity.scene.managers.entities.entities.values()) {
      const definition = configs.entities[ally.name];

      if (!definition?.attacks?.length || ally.health <= 0) continue;
      if (ally.health >= (definition.maxHealth ?? MAX_HEALTH)) continue;

      const distance = Phaser.Math.Distance.Between(
        entity.x,
        entity.y,
        ally.x,
        ally.y,
      );

      if (distance <= ENTITY_PARTY_RANGE) return true;
    }

    return false;
  },

  attack: (entity: Entity, spell: SpellName): AttackConfig | undefined =>
    configs.entities[entity.name]?.attacks?.find((a) => a.spell === spell),

  consume: (entity: Entity, config: SpellConfig): boolean => {
    const player = entity.scene.managers.players.get(entity.id);

    if (!player) {
      if (config.buff && entity.scene.managers.players.player?.isAuthority)
        entity.scene.game.events.emit(Event.ENTITY_CAST, {
          id: entity.id,
          name: config.name,
        });

      return true;
    }

    if (!player.isControllable) return true;
    if (!player.isFreecast && player.mana < config.mana) return false;

    entity.scene.game.events.emit(Event.PLAYER_CAST, {
      name: config.name,
      targetId: entity.target?.id,
    });

    return true;
  },

  combo: (
    config: SpellConfig,
    step: number,
  ): { stepConfig: SpellConfig; isFinisher: boolean; duration: number } => {
    if (!config.combo)
      return {
        stepConfig: config,
        isFinisher: false,
        duration: config.animation
          ? (config.duration ?? DURATION_COMBO_LOCK)
          : DURATION_COMBO_LOCK,
      };

    const isFinisher = step >= config.combo.length;

    let stepConfig: SpellConfig = config;

    if (step > 0 && step <= config.combo.length) {
      const comboStep = config.combo[step - 1];

      stepConfig = {
        ...config,
        damage: { ...config.damage, amount: comboStep.damage },
        knockback: comboStep.knockback,
        duration: comboStep.duration ?? config.duration,
        hitbox: comboStep.hitbox,
      };
    }

    const duration = isFinisher ? DURATION_FINISHER_LOCK : DURATION_COMBO_LOCK;

    return { stepConfig, isFinisher, duration };
  },

  hit: (obj1: any, obj2: any) => {
    const entity = obj1 as Entity;
    const hitbox = obj2 as Hitbox;

    if (hitbox.clearance !== undefined && entity.z > hitbox.clearance) return;

    if (hitbox.inner) {
      const dx = entity.body.center.x - hitbox.x;
      const dy = entity.body.center.y - hitbox.y;
      if (dx * dx + dy * dy < hitbox.inner * hitbox.inner) return;
    }

    if (hitbox.cone) {
      const c = hitbox.cone;
      const px = entity.body.center.x - c.x;
      const py = entity.body.center.y - c.y;
      const along = px * c.dx + py * c.dy;
      const across = Math.abs(px * c.dy - py * c.dx);
      const hw = entity.body.halfWidth;
      const hh = entity.body.halfHeight;
      const ra = Math.abs(c.dx) * hw + Math.abs(c.dy) * hh;
      const rc = Math.abs(c.dy) * hw + Math.abs(c.dx) * hh;
      if (along < -ra || along > c.reach + ra) return;
      if (across - rc > (along + ra) * c.spread) return;
    }

    const isAuthority = entity.scene.managers.players?.player?.isAuthority;

    const player = {
      target: entity.scene.managers.players?.get(entity.id),
      attacker: entity.scene.managers.players?.get(hitbox.ownerId),
    };

    const wreck =
      entity.hasComponent(ComponentName.DESTRUCTIBLE) &&
      entity.scene.managers.entities.entities.get(hitbox.ownerId)?.name ===
        EntityName.VILLAIN;

    const valid =
      hitbox.ownerId !== entity.id &&
      !(player.target && player.attacker) &&
      (wreck ||
        ((hitbox.hazard || !!player.target || !!player.attacker) &&
          entity.hasComponent(ComponentName.DAMAGEABLE)));

    if (!valid) return;

    const sound = (hitbox.config as SpellConfig).sounds?.impact;

    if (!hitbox.impacts.has(entity.id)) {
      hitbox.impacts.add(entity.id);

      if (sound)
        entity.scene.managers.sound.play.sfx(sound, {
          position: { x: hitbox.x, y: hitbox.y },
        });

      hitbox.onImpact?.(entity);
    }

    if (!isAuthority || hitbox.hits.has(entity.id)) return;

    hitbox.hits.add(entity.id);

    entity.scene.game.events.emit(Event.HIT, {
      config: hitbox.config,
      attackerId: hitbox.ownerId,
      targetId: entity.id,
    });
  },

  damage: (entity: Entity, health: number, isCritical?: boolean) => {
    const damage = entity.health - health;
    const player = entity.scene.managers.players.player;

    if (player && damage > 0) {
      const camera = (entity.scene as Scene).cameraManager;

      if (camera) {
        const pos = camera.getScreenPosition(entity.x, entity.y, player);

        EventBus.emit(Event.DAMAGE_NUMBER, {
          x: pos.x,
          y: pos.y - 40,
          damage,
          isCritical,
        });
      }
    }
  },

  resist: (entity: Entity) => {
    const player = entity.scene.managers.players.player;
    const camera = (entity.scene as Scene).cameraManager;
    if (!player || !camera) return;

    const pos = camera.getScreenPosition(entity.x, entity.y, player);

    EventBus.emit(Event.DAMAGE_NUMBER, {
      x: pos.x,
      y: pos.y - 40,
      label: "Resisted",
    });
  },

  hurt: (entity: Entity, health: number) => {
    entity.health = health;

    if (entity.alpha === 0) return;

    entity.flash?.stop();

    const tint = entity.isTinted && !entity.tintFill ? entity.tintTopLeft : null;
    const restore = () => {
      if (tint === null) entity.clearTint();
      else entity.setTint(tint);
      entity.flash = undefined;
    };

    entity.setTintFill(0xffffff);
    entity.flash = entity.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: DURATION_HURT_FLASH,
      onComplete: restore,
      onStop: restore,
    });
  },

  knockback: (entity: Entity, knockback: { x: number; y: number }) => {
    if (!entity.body || entity.body.immovable) return;

    const body = entity.body as Phaser.Physics.Arcade.Body;

    body.setVelocity(
      body.velocity.x + knockback.x,
      body.velocity.y + knockback.y,
    );
    body.setDrag(800);

    if (entity.knockback) entity.knockback.remove();

    entity.knockback = entity.scene.time.delayedCall(300, () => {
      body.setDrag(0);
      body.setVelocity(0, 0);

      entity.states?.get(entity.state)?.update(entity);
      entity.knockback = undefined;
    });
  },

  recover: (entity: Entity) => {
    if (!entity.knockback) return;

    entity.knockback.remove();
    entity.knockback = undefined;
    (entity.body as Phaser.Physics.Arcade.Body | null)?.setDrag(0);
  },

  reflect: (entity: Entity, sourceId: string) => {
    const managers = entity.scene.managers;
    const local = managers.players.player;
    const source =
      managers.entities.entities.get(sourceId) ||
      managers.players.others.get(sourceId) ||
      (local?.id === sourceId ? local : null);

    if (!source) return;

    vfx.emitters.reflect(entity.scene, source.x, source.y, entity.x, entity.y);
  },

  dodge: (
    entity: Entity,
    threatX: number,
    threatY: number,
    velocityX: number,
    velocityY: number,
    dashDistance: number,
  ): { moving: Direction[]; facing: Direction } => {
    const isProjectile = Math.abs(velocityX) > 10 || Math.abs(velocityY) > 10;

    if (isProjectile) {
      const isHorizontal = Math.abs(velocityX) > Math.abs(velocityY);

      const options: { moving: Direction[]; facing: Direction }[] = isHorizontal
        ? [
            { moving: [Direction.UP], facing: Direction.UP },
            { moving: [Direction.DOWN], facing: Direction.DOWN },
          ]
        : [
            { moving: [Direction.LEFT], facing: Direction.LEFT },
            { moving: [Direction.RIGHT], facing: Direction.RIGHT },
          ];

      for (const opt of options) {
        const { x: dx, y: dy } = DirectionVectors[opt.facing];
        if (handlers.path.isClear(entity, dx, dy, dashDistance)) return opt;
      }

      return { moving: [], facing: entity.facing };
    }

    const awayAngle = Phaser.Math.Angle.Between(
      threatX,
      threatY,
      entity.x,
      entity.y,
    );
    const offsets = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2];

    for (const offset of offsets) {
      const angle = awayAngle + offset;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);

      if (handlers.path.isClear(entity, dx, dy, dashDistance)) {
        const moving = handlers.direction.fromVector(dx, dy);

        if (!moving.length) moving.push(handlers.direction.fromAngle(angle));

        return { moving, facing: handlers.direction.fromAngle(angle) };
      }
    }

    return { moving: [], facing: handlers.direction.fromAngle(awayAngle) };
  },
};
