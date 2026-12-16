import { SpellConfig, SpellName, SoundName, Target } from "../types";
import { DamageType } from "../types/damage.js";
import { EffectName } from "../types/effects.js";
import { TemporaryZoneName } from "../types/zones.js";

export const spells: Record<SpellName, SpellConfig> = {
  [SpellName.SHARD]: {
    name: SpellName.SHARD,
    damage: { type: DamageType.PHYSICAL, amount: 35 },
    knockback: 50,
    mana: 10,
    speed: 300,
    range: 300,
    sounds: { impact: SoundName.SHARD_HIT },
    hitbox: {
      width: 10,
      height: 10,
    },
    charge: {
      duration: 1000,
      min: 0.25,
      max: 1,
      sounds: {
        charge: SoundName.SHARD_CHARGE,
        hold: SoundName.SHARD_HOLD,
      },
    },
    metadata: {
      description:
        "A chargeable projectile that grows stronger the longer you hold.",
      displayName: "Shard",
      icon: { spritesheet: "items", row: 39, col: 11 },
    },
  },
  [SpellName.SLASH]: {
    name: SpellName.SLASH,
    sounds: { cast: SoundName.SLASH },
    damage: { type: DamageType.PHYSICAL, amount: 30 },
    knockback: 100,
    mana: 15,
    duration: 300,
    hitbox: {
      width: 40,
      height: 40,
    },
    combo: [
      {
        damage: 40,
        knockback: 100,
        duration: 300,
        offset: 20,
        hitbox: { width: 40, height: 40 },
      },
      {
        damage: 60,
        knockback: 160,
        duration: 300,
        offset: 28,
        hitbox: { width: 40, height: 60 },
      },
    ],
    flurry: {
      damage: 15,
      knockback: 20,
      duration: 60,
      offset: 28,
      hitbox: { width: 48, height: 34 },
      hits: 5,
      interval: 70,
    },
    metadata: {
      description:
        "A melee combo that deals escalating damage. Double-tap the third strike for a flurry of quick hits.",
      displayName: "Slash",
      icon: { spritesheet: "items", row: 39, col: 5 },
    },
  },
  [SpellName.REVIVE]: {
    name: SpellName.REVIVE,
    sounds: { cast: SoundName.REVIVE },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 30,
    range: 80,
    duration: 600,
    metadata: {
      description:
        "Channel life into a fallen ally, reviving them where they fell.",
      displayName: "Revive",
      icon: { spritesheet: "items", row: 39, col: 7 },
    },
  },
  [SpellName.GAIN_MOMENTUM]: {
    name: SpellName.GAIN_MOMENTUM,
    sounds: { cast: SoundName.GAIN_MOMENTUM },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 25,
    buff: {
      target: Target.PARTY,
      effects: [[EffectName.MOMENTUM, 8000]],
    },
    metadata: {
      description:
        "Rallies your party, everyone hits harder and moves faster for a time.",
      displayName: "Gain momentum",
      icon: { spritesheet: "items", row: 39, col: 3 },
    },
  },
  [SpellName.REFLECT_DAMAGE]: {
    name: SpellName.REFLECT_DAMAGE,
    sounds: { cast: SoundName.REFLECT_DAMAGE },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 20,
    buff: {
      target: Target.SELF,
      effects: [[EffectName.REFLECT, 15000]],
    },
    metadata: {
      description:
        "Wraps you in a shard ward, halving incoming damage and flinging part of it back.",
      displayName: "Reflect damage",
      icon: { spritesheet: "items", row: 39, col: 2 },
    },
  },
  [SpellName.HEAL_PARTY]: {
    name: SpellName.HEAL_PARTY,
    sounds: { cast: SoundName.HEAL_PARTY },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 30,
    buff: {
      target: Target.PARTY,
      effects: [[EffectName.REGAIN, 8000]],
    },
    metadata: {
      description:
        "Mends your party over time, weaving dream light that closes wounds.",
      displayName: "Heal party",
      icon: { spritesheet: "items", row: 39, col: 20 },
    },
  },
  [SpellName.SHIELD]: {
    name: SpellName.SHIELD,
    sounds: { cast: SoundName.SHIELD },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 25,
    buff: {
      target: Target.SELF,
      effects: [[EffectName.SHIELD, 12000]],
    },
    metadata: {
      description:
        "Conjures a ward that absorbs a burst of damage before it shatters.",
      displayName: "Shield",
      icon: { spritesheet: "items", row: 39, col: 1 },
    },
  },
  [SpellName.ILLUMINATE]: {
    name: SpellName.ILLUMINATE,
    sounds: { cast: SoundName.ILLUMINATE },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 5,
    duration: 5000,
    zone: { type: TemporaryZoneName.LIGHT, radius: 300, duration: 6000 },
    metadata: {
      description: "Casts a bright light that illuminates the surroundings.",
      displayName: "Illuminate",
      icon: { spritesheet: "items", row: 39, col: 15 },
    },
  },
  [SpellName.HURT_SHADOWS]: {
    name: SpellName.HURT_SHADOWS,
    sounds: { cast: SoundName.HURT_SHADOWS },
    damage: { type: DamageType.ILLUMINATED, amount: 90 },
    knockback: 0,
    mana: 30,
    duration: 300,
    hitbox: {
      width: 100,
      height: 100,
    },
    metadata: {
      description: "Damages all shadow enemies in a wide area around you.",
      displayName: "Hurt shadows",
      icon: { spritesheet: "items", row: 39, col: 16 },
    },
  },
  [SpellName.METEOR_SHOWER]: {
    name: SpellName.METEOR_SHOWER,
    sounds: {},
    damage: { type: DamageType.BURNING, amount: 45 },
    knockback: 80,
    mana: 25,
    duration: 1500,
    radius: 40,
    effects: [[EffectName.BURNING, 5000]],
    animation: {
      key: "growling",
      frameCount: 19,
      frameRate: 14,
      repeat: 0,
    },
    hitbox: {
      width: 40,
      height: 40,
    },
    metadata: {
      description: "Rains burning meteors down onto enemies in an area.",
      displayName: "Meteor shower",
      icon: { spritesheet: "items", row: 39, col: 8 },
    },
  },
  [SpellName.GREASE]: {
    name: SpellName.GREASE,
    sounds: { cast: SoundName.GREASE },
    damage: { type: DamageType.PHYSICAL, amount: 5 },
    knockback: 0,
    mana: 15,
    range: 150,
    effects: [[EffectName.GREASE, 8000]],
    pool: {
      life: 20000,
      fade: 2500,
      burn: 5000,
      tick: 1000,
      fire: {
        damage: { type: DamageType.BURNING, amount: 10 },
        effects: [[EffectName.BURNING, 3000]],
      },
    },
    metadata: {
      description:
        "Rolls waves of grease that stick to the ground. Fire sets them alight.",
      displayName: "Grease",
      icon: { spritesheet: "items", row: 39, col: 14 },
    },
  },
  [SpellName.BLINK]: {
    name: SpellName.BLINK,
    sounds: { cast: SoundName.BLINK },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 15,
    range: 200,
    duration: 200,
    metadata: {
      description: "Blink a short distance toward your cursor.",
      displayName: "Blink",
      icon: { spritesheet: "items", row: 39, col: 10 },
    },
  },
  [SpellName.HYPERBEAM]: {
    name: SpellName.HYPERBEAM,
    sounds: { cast: SoundName.HYPERBEAM_ROAR, loop: SoundName.HYPERBEAM },
    damage: { type: DamageType.PHYSICAL, amount: 12 },
    knockback: 0,
    mana: 4,
    channel: { tick: 150, range: 320, segments: 10 },
    animation: {
      key: "roaring",
      frameCount: 11,
      frameRate: 16,
      repeat: 0,
      hold: [5, 7],
    },
    hitbox: {
      width: 34,
      height: 34,
    },
    metadata: {
      description: "Channels a searing beam that scorches everything in its path.",
      displayName: "Hyperbeam",
      icon: { spritesheet: "items", row: 39, col: 18 },
    },
  },
  [SpellName.DARK_WAVE]: {
    name: SpellName.DARK_WAVE,
    sounds: { cast: SoundName.DARK_WAVE },
    damage: { type: DamageType.COLD, amount: 55 },
    knockback: 140,
    mana: 25,
    duration: 600,
    range: 60,
    metadata: {
      description:
        "Sweeps a crescent of dark matter outward. It bites deeper into anything already cold.",
      displayName: "Dark wave",
      icon: { spritesheet: "items", row: 39, col: 19 },
    },
  },
  [SpellName.HYPNIC_JERK]: {
    name: SpellName.HYPNIC_JERK,
    sounds: { cast: SoundName.HYPNIC_JERK },
    damage: { type: DamageType.PHYSICAL, amount: 60 },
    knockback: 160,
    mana: 30,
    duration: 700,
    radius: 120,
    metadata: {
      description:
        "The jolt that tears you out of sleep, loosed on everything around you in a violet shockwave.",
      displayName: "Hypnic jerk",
      icon: { spritesheet: "items", row: 39, col: 4 },
    },
  },
  [SpellName.SUNDER]: {
    name: SpellName.SUNDER,
    sounds: { cast: SoundName.SUNDER },
    damage: { type: DamageType.PHYSICAL, amount: 120 },
    knockback: 60,
    mana: 70,
    duration: 2200,
    radius: 130,
    metadata: {
      description:
        "A shockwave bursts from where you stand and splits the earth around you into glowing fissures.",
      displayName: "Sunder",
      icon: { spritesheet: "items", row: 39, col: 13 },
    },
  },
  [SpellName.DELTA_WAVE]: {
    name: SpellName.DELTA_WAVE,
    sounds: { cast: SoundName.DELTA_WAVE },
    damage: { type: DamageType.COLD, amount: 30 },
    knockback: 240,
    mana: 40,
    duration: 950,
    radius: 118,
    effects: [[EffectName.WET, 8000]],
    metadata: {
      description:
        "Water bursts up under you and rolls outward as a ring of waves, shoving back and soaking whatever it reaches.",
      displayName: "Delta wave",
      icon: { spritesheet: "items", row: 39, col: 9 },
    },
  },
  [SpellName.LIGHTNING_STRIKE]: {
    name: SpellName.LIGHTNING_STRIKE,
    sounds: { cast: SoundName.LIGHTNING_STRIKE },
    damage: { type: DamageType.PHYSICAL, amount: 150 },
    knockback: 120,
    mana: 90,
    duration: 300,
    radius: 34,
    range: 110,
    hitbox: {
      width: 40,
      height: 40,
    },
    chain: {
      range: 120,
      limit: 5,
      falloff: 0.6,
    },
    metadata: {
      description:
        "Calls a storm of lightning down around a point. Each bolt leaps to anything wet nearby.",
      displayName: "Lightning strike",
      icon: { spritesheet: "items", row: 39, col: 12 },
    },
  },
  [SpellName.DRAGON_FORM]: {
    name: SpellName.DRAGON_FORM,
    sounds: { cast: SoundName.DRAGON_ROAR },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 0,
    duration: 1500,
    transform: EffectName.DRAGON,
    animation: {
      key: "transforming",
      frameCount: 18,
      frameRate: 12,
      repeat: 0,
    },
    metadata: {
      description:
        "Transform into a sinuous river dragon, coiling weightless through the air.",
      displayName: "Dragon form",
      icon: { spritesheet: "items", row: 39, col: 21 },
    },
  },
  [SpellName.FROG_FORM]: {
    name: SpellName.FROG_FORM,
    sounds: { cast: SoundName.PORTAL },
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 0,
    duration: 1500,
    transform: EffectName.FROG,
    metadata: {
      description:
        "Swell into a hollow frog creature that swipes, leaps and roars a searing beam.",
      displayName: "Frog form",
      icon: { spritesheet: "items", row: 40, col: 15 },
    },
  },
  [SpellName.SWIPE]: {
    name: SpellName.SWIPE,
    sounds: { cast: SoundName.FROG_SWIPE },
    damage: { type: DamageType.PHYSICAL, amount: 40 },
    knockback: 110,
    mana: 0,
    duration: 720,
    animation: {
      key: "swiping",
      frameCount: 10,
      frameRate: 14,
      repeat: 0,
      impact: 4,
    },
    hitbox: {
      width: 96,
      height: 64,
    },
    metadata: {
      description: "Rake the ground before you with a heavy arm.",
      displayName: "Swipe",
      icon: { spritesheet: "items", row: 40, col: 13 },
    },
  },
  [SpellName.LEAP]: {
    name: SpellName.LEAP,
    sounds: { cast: SoundName.FROG_LEAP, impact: SoundName.FROG_LAND },
    damage: { type: DamageType.PHYSICAL, amount: 55 },
    knockback: 160,
    mana: 0,
    range: 260,
    radius: 72,
    duration: 1250,
    animation: {
      key: "leaping",
      frameCount: 10,
      frameRate: 8,
      repeat: 0,
      airborne: [3, 7],
    },
    metadata: {
      description: "Leap toward a point and crash down on everything around it.",
      displayName: "Leap",
      icon: { spritesheet: "items", row: 40, col: 14 },
    },
  },
  [SpellName.FIRE_BREATH]: {
    name: SpellName.FIRE_BREATH,
    sounds: { cast: SoundName.FIRE_BREATH },
    damage: { type: DamageType.BURNING, amount: 25 },
    knockback: 40,
    mana: 0,
    duration: 2000,
    effects: [[EffectName.BURNING, 3000]],
    animation: {
      key: "breathing_fire",
      frameCount: 24,
      frameRate: 12,
      repeat: 0,
    },
    hitbox: {
      width: 130,
      height: 130,
    },
    metadata: {
      description: "Exhale a torrent of flame, scorching all before it.",
      displayName: "Fire breath",
      icon: { spritesheet: "items", row: 39, col: 22 },
    },
  },
  [SpellName.BITE]: {
    name: SpellName.BITE,
    sounds: { cast: SoundName.BITE },
    damage: { type: DamageType.PHYSICAL, amount: 45 },
    knockback: 120,
    mana: 0,
    duration: 1300,
    animation: {
      key: "biting",
      frameCount: 17,
      frameRate: 14,
      repeat: 0,
    },
    hitbox: {
      width: 110,
      height: 64,
    },
    metadata: {
      description: "Clamp down with crushing jaws.",
      displayName: "Bite",
      icon: { spritesheet: "items", row: 39, col: 17 },
    },
  },
  [SpellName.CATCH_SOUL]: {
    name: SpellName.CATCH_SOUL,
    damage: { type: DamageType.PHYSICAL, amount: 0 },
    knockback: 0,
    mana: 15,
    speed: 250,
    range: 300,
    sounds: { cast: SoundName.CATCH_SOUL, impact: SoundName.CATCH_SOUL_HIT },
    hitbox: {
      width: 10,
      height: 10,
    },
    metadata: {
      description:
        "A soothing bolt that pacifies a weakened creature so its soul can be caught.",
      displayName: "Catch soul",
      icon: { spritesheet: "items", row: 39, col: 6 },
    },
  },
};
