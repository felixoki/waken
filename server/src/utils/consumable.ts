import { configs } from "../configs/index.js";
import { ConsumableConfig, PlayerConfig } from "../types";

export const wasted = (
  config: ConsumableConfig,
  vitals: Pick<PlayerConfig, "health" | "maxHealth" | "mana" | "maxMana">,
) => {
  if (!config.restore) return false;

  const heals =
    config.restore.health ??
    (config.effect && configs.effects[config.effect]?.restore?.health);
  if (heals && vitals.health < vitals.maxHealth) return false;

  return !config.restore.mana || vitals.mana >= vitals.maxMana;
};
