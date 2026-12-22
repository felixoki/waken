import { BiomeName } from "./generation";
import { SoundConfig } from "./sounds";
import { MapAmbienceConfig } from "./ambience";
import type { StoryFlag } from "./story";

export enum MapName {
  VILLAGE = "village",
  HERBALIST_HOUSE = "herbalist_house",
  BLACKSMITH_HOUSE = "blacksmith_house",
  MARKET_HOUSE = "market_house",
  GLASSBLOWER_HOUSE = "glassblower_house",
  FARM_HOUSE = "farm_house",
  WINDMILL = "windmill",
  BATHHOUSE = "bathhouse",
  FISHING_HUT = "fishing_hut",
  KITCHEN = "kitchen",
  TAVERN = "tavern",
  HOME = "home",
  FOREST = "forest",
  DUNGEON = "dungeon",
  TEMPLE = "temple",
  CAVE = "cave",
  ISLES = "isles",
  NETHER = "nether",
}

export enum SurfaceName {
  SNOW = "snow",
  GRASS = "grass",
  STONE = "stone",
  DIRT = "dirt",
  WATER = "water",
}

export interface MapConfig {
  id: MapName;
  label?: string;
  biome?: BiomeName;
  spawn: { x: number; y: number };
  json: string;
  isIndoor: boolean;
  isInstanced: boolean;
  isSacred?: boolean;
  isPersistent?: boolean;
  isPartyInstance?: boolean;
  ground?: string[];
  spritesheets: Spritesheet[];
  sound?: SoundConfig;
  ambience?: MapAmbienceConfig;
  ambient?: number;
  requires?: StoryFlag;
}

export interface Spritesheet {
  key: string;
  file: string;
  frameWidth?: number;
  frameHeight?: number;
  asTileset?: boolean;
  image?: boolean;
}
