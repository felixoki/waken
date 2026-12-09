import { EffectName, EntityName, Modifier } from "../types/index.js";
import { DamageType } from "../types/damage.js";
import { DRAGON_FORM_DURATION, FROG_FORM_DURATION } from "../globals.js";

export interface EffectDefinition {
  interval?: number;
  damage?: number;
  restore?: { health?: number; mana?: number };
  modifier?: Modifier;
  reflect?: number;
  absorb?: number;
  form?: EntityName;
  metadata: { displayName: string; description: string };
}

export const effects: Record<EffectName, EffectDefinition> = {
  [EffectName.BURNING]: {
    interval: 1000,
    damage: 5,
    metadata: { displayName: "Burning", description: "Burning." },
  },
  [EffectName.WET]: {
    metadata: {
      displayName: "Wet",
      description: "Fire does half damage, and burning is put out.",
    },
  },
  [EffectName.COLD]: {
    interval: 1000,
    damage: 4,
    modifier: { multipliers: { defense: 1.1 } },
    metadata: {
      displayName: "Cold",
      description: "Freezing; cold hits harder.",
    },
  },
  [EffectName.POISONED]: {
    interval: 2000,
    damage: 3,
    metadata: {
      displayName: "Poisoned",
      description: "Poison is wearing you down.",
    },
  },
  [EffectName.ILLUMINATED]: {
    metadata: {
      displayName: "Illuminated",
      description: "Lit up by dream light.",
    },
  },
  [EffectName.REGAIN]: {
    interval: 1000,
    restore: { health: 5 },
    metadata: { displayName: "Regain", description: "Recovering over time." },
  },
  [EffectName.DRAGON]: {
    interval: DRAGON_FORM_DURATION,
    form: EntityName.DRAGON,
    metadata: { displayName: "Dragon", description: "In dragon form." },
  },
  [EffectName.FROG]: {
    interval: FROG_FORM_DURATION,
    form: EntityName.FROG_CREATURE,
    metadata: { displayName: "Frog creature", description: "In frog form." },
  },
  [EffectName.MOMENTUM]: {
    modifier: { multipliers: { damage: 1.25, speed: 1.3 } },
    metadata: {
      displayName: "Momentum",
      description: "Hitting harder and moving faster.",
    },
  },
  [EffectName.REFLECT]: {
    modifier: { multipliers: { defense: 0.5 } },
    reflect: 0.5,
    metadata: {
      displayName: "Reflect",
      description: "Taking half damage and flinging some back.",
    },
  },
  [EffectName.SHIELD]: {
    absorb: 50,
    metadata: {
      displayName: "Shield",
      description: "A ward absorbs incoming damage.",
    },
  },
  [EffectName.GREASE]: {
    metadata: { displayName: "Greased", description: "Fire does triple damage." },
  },
  [EffectName.SEARING]: {
    interval: 1000,
    damage: 20,
    metadata: {
      displayName: "Searing",
      description: "Seared by intense heat.",
    },
  },
  [EffectName.WARM]: {
    modifier: { immunities: [EffectName.COLD] },
    metadata: { displayName: "Warm", description: "Immune to the cold." },
  },
};

export const cancels: Partial<Record<EffectName, EffectName[]>> = {
  [EffectName.WET]: [EffectName.BURNING],
};

export const interactions: Partial<
  Record<EffectName, Partial<Record<DamageType, number>>>
> = {
  [EffectName.WET]: {
    [DamageType.BURNING]: 0.5,
  },
  [EffectName.GREASE]: {
    [DamageType.BURNING]: 3,
  },
  [EffectName.COLD]: {
    [DamageType.COLD]: 1.5,
  },
};
