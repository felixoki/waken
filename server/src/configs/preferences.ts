import { EntityName } from "../types";

export const preferences: Partial<Record<EntityName, EntityName>> = {
  [EntityName.GREENGROCER]: EntityName.POTTAGE,
  [EntityName.BAKER]: EntityName.PANCAKES,
  [EntityName.FISHWIFE]: EntityName.ROAST_GAME,
  [EntityName.BEVERAGE_SALER]: EntityName.WINE,
};
