import { Damage } from "./damage.js";
import { EffectName } from "./effects.js";
import { Icon } from "./entities.js";
import { SoundName } from "./sounds.js";
import { TemporaryZoneName } from "./zones.js";
import { AnimationConfig } from "./animations.js";

export enum SpellName {
  SHARD = "shard",
  SLASH = "slash",
  ILLUMINATE = "illuminate",
  HURT_SHADOWS = "hurt_shadows",
  METEOR_SHOWER = "meteor_shower",
  LIGHTNING_STRIKE = "lightning_strike",
  DRAGON_FORM = "dragon_form",
  FIRE_BREATH = "fire_breath",
  BITE = "bite",
  REVIVE = "revive",
  CATCH_SOUL = "catch_soul",
  GAIN_MOMENTUM = "gain_momentum",
  REFLECT_DAMAGE = "reflect_damage",
  HEAL_PARTY = "heal_party",
  SHIELD = "shield",
  GREASE = "grease",
  BLINK = "blink",
  HYPERBEAM = "hyperbeam",
  DARK_WAVE = "dark_wave",
  HYPNIC_JERK = "hypnic_jerk",
  SUNDER = "sunder",
  DELTA_WAVE = "delta_wave",
  FROG_FORM = "frog_form",
  SWIPE = "swipe",
  LEAP = "leap",
}

export enum Target {
  SELF = "self",
  PARTY = "party",
}

export interface Buff {
  target: Target;
  effects: [EffectName, number, number?][];
}

export interface ComboStep {
  damage: number;
  knockback: number;
  duration?: number;
  offset: number;
  hitbox: {
    width: number;
    height: number;
  };
}

export interface FlurryStep extends ComboStep {
  hits: number;
  interval: number;
}

export interface ChargeConfig {
  duration: number;
  min: number;
  max: number;
  sounds: { charge: SoundName; hold: SoundName };
}

export interface PoolConfig {
  life: number;
  fade: number;
  burn: number;
  tick: number;
  fire: { damage: Damage; effects: [EffectName, number, number?][] };
}

export interface SpellConfig {
  name: SpellName;
  damage: Damage;
  knockback: number;
  mana: number;
  lifesteal?: number;
  effects?: [EffectName, number, number?][];
  buff?: Buff;
  zone?: { type: TemporaryZoneName; radius: number; duration: number };
  pool?: PoolConfig;
  speed?: number;
  range?: number;
  duration?: number;
  radius?: number;
  hitbox?: {
    width: number;
    height: number;
  };
  combo?: ComboStep[];
  flurry?: FlurryStep;
  charge?: ChargeConfig;
  channel?: {
    tick: number;
    range: number;
    segments: number;
  };
  chain?: {
    range: number;
    limit: number;
    falloff: number;
  };
  chargePercent?: number;
  transform?: EffectName;
  animation?: AnimationConfig & { key: string };
  sounds: { cast?: SoundName; impact?: SoundName; loop?: SoundName };
  metadata?: SpellMetadata;
}

export interface SpellMetadata {
  displayName?: string;
  description?: string;
  icon?: Icon;
}
