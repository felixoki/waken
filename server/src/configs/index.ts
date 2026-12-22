import { animations } from "./animations.js";
import { buildable } from "./buildable.js";
import { critters } from "./critters.js";
import { COMMON_CHOICES, COMMON_NODES } from "./dialogue.js";
import { cancels, effects, interactions } from "./effects.js";
import { entities } from "./entities/index.js";
import { errandRewards, errands } from "./errands.js";
import { fish, waterFish } from "./fish.js";
import { improvements } from "./improvements.js";
import { maps } from "./maps.js";
import { needs } from "./needs.js";
import { outfits } from "./outfits.js";
import { preferences } from "./preferences.js";
import { schedules } from "./schedules.js";
import { sounds } from "./sounds.js";
import { spells } from "./spells.js";
import { tiers } from "./tiers.js";
import { time } from "./time.js";
import { weapons } from "./weapons.js";
import { zones } from "./zones.js";
import { ComponentName } from "../types/components.js";
import { EntityDefinition, EntityName } from "../types/entities.js";
import { MEATS } from "../globals.js";

const landmarks = new Set(
  (Object.entries(entities) as [EntityName, EntityDefinition][])
    .filter(([, definition]) =>
      definition.components.some(
        (component) => component.name === ComponentName.TRACKABLE,
      ),
    )
    .map(([name]) => name),
);

const relics = new Set<EntityName>([
  EntityName.SILVER_SWORD,
  EntityName.LEFT_BOOT,
  EntityName.GRANDMOTHER,
]);

const collectables = new Set<EntityName>([
  ...needs.flatMap((need) => need.items.map((entry) => entry.item)),
  ...tiers.flatMap((tier) => tier.requirements.map((entry) => entry.item)),
  ...Object.values(entities).flatMap((definition) =>
    definition.components.flatMap((component) =>
      component.name === ComponentName.CRAFTER
        ? component.config.recipes.flatMap((recipe) =>
            recipe.ingredients.map((ingredient) => ingredient.item),
          )
        : [],
    ),
  ),
]);

const meaty = new Set<EntityName>([
  ...MEATS,
  ...Object.values(entities).flatMap((definition) =>
    definition.components.flatMap((component) =>
      component.name === ComponentName.CRAFTER
        ? component.config.recipes
            .filter((recipe) =>
              recipe.ingredients.some((ingredient) =>
                MEATS.includes(ingredient.item),
              ),
            )
            .map((recipe) => recipe.output)
        : [],
    ),
  ),
]);

export const configs = {
  animations,
  buildable,
  collectables,
  critters,
  relics,
  dialogue: { choices: COMMON_CHOICES, nodes: COMMON_NODES },
  effects,
  entities,
  errands,
  errandRewards,
  fish,
  waterFish,
  improvements,
  interactions,
  cancels,
  landmarks,
  maps,
  meaty,
  needs,
  preferences,
  outfits,
  schedules,
  sounds,
  spells,
  tiers,
  time,
  weapons,
  zones,
};
