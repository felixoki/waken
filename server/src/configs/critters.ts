import { CritterConfig, CritterName } from "../types/critters.js";
import { BiomeName } from "../types/generation.js";

export const critters: CritterConfig = {
  biomes: {
    [BiomeName.FOREST]: {
      [CritterName.BIRDS]: 0.03,
      [CritterName.BUTTERFLIES]: 0.3,
      [CritterName.MOTHS]: 0.25,
      [CritterName.FIREFLIES]: 0.04,
    },
    [BiomeName.SWAMP]: {
      [CritterName.FLIES]: 0.12,
      [CritterName.FROG]: 0.1,
      [CritterName.FIREFLIES]: 0.04,
    },
  },
  outdoors: {
    [CritterName.BIRDS]: 0.15,
    [CritterName.BEES]: 0.02,
    [CritterName.GNATS]: 0.02,
  },
};
