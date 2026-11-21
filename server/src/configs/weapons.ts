import {
  DURATION_SLASHING,
  RANGE_SLASHING,
  ROCK_HITBOX_DURATION,
  ROCK_HITBOX_SIZE,
} from "../globals";
import { WeaponConfig, WeaponName } from "../types";
import { DamageType } from "../types/damage.js";

export const weapons: Record<WeaponName, WeaponConfig> = {
  [WeaponName.SLASH]: {
    name: WeaponName.SLASH,
    damage: { type: DamageType.PIERCING, amount: 20 },
    knockback: 80,
    range: RANGE_SLASHING,
    duration: DURATION_SLASHING,
    hitbox: {
      width: 30,
      height: 30,
    },
  },
  [WeaponName.THROW]: {
    name: WeaponName.THROW,
    damage: { type: DamageType.PHYSICAL, amount: 60 },
    knockback: 80,
    range: 0,
    duration: ROCK_HITBOX_DURATION,
    hitbox: {
      width: ROCK_HITBOX_SIZE,
      height: ROCK_HITBOX_SIZE,
    },
  },
};
