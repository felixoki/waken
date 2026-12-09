export enum EffectName {
  BURNING = "burning",
  WET = "wet",
  COLD = "cold",
  POISONED = "poisoned",
  ILLUMINATED = "illuminated",
  REGAIN = "regain",
  DRAGON = "dragon",
  FROG = "frog",
  MOMENTUM = "momentum",
  REFLECT = "reflect",
  SHIELD = "shield",
  GREASE = "grease",
  SEARING = "searing",
  WARM = "warm",
}

export interface Effect {
  name: EffectName;
  expiresAt: number;
  lastTickAt?: number;
  ownerId: string;
  absorb?: number;
  held?: boolean;
}
