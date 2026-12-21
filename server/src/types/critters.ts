import { BiomeName } from "./generation";

export enum CritterName {
  FLIES = "flies",
  FROG = "frog",
  BIRDS = "birds",
  BUTTERFLIES = "butterflies",
  MOTHS = "moths",
  FIREFLIES = "fireflies",
  BEES = "bees",
  GNATS = "gnats",
}

export type CritterChances = Partial<Record<CritterName, number>>;

export interface CritterConfig {
  biomes: Partial<Record<BiomeName, CritterChances>>;
  outdoors: CritterChances;
}

export interface CrittersConfig {
  hosts: CritterName[];
}
