import { AmbienceName, EntityName, FishName, Item, SurfaceName } from "../types";
import {
  BiomeConfig,
  BiomeName,
  GeneratorName,
  RoomDifficulty,
  RoomInteriorOrigin,
  RoomName,
  RoomType,
  TerrainName,
} from "../types/generation";
import {
  groundStamps,
  grassStamps,
  flowerStamps,
  snowStamps,
  cavePitStamps,
  cavePebbleStamps,
  caveSpikeStamps,
  caveStoneStamps,
} from "./details";
import { altar } from "./setpieces";
import {
  TEMPLE_ARCH_CHANCE,
  TEMPLE_ARCH_GAP,
  TEMPLE_FLOOR_DETAIL_DENSITY,
  TEMPLE_ROOM_FURNISH_CHANCE,
} from "../globals";

export const CHEST_LOOT: (Item & { chance: number })[] = [
  { name: EntityName.WOOD, quantity: 5, stackable: true, chance: 0.75 },
  { name: EntityName.IRON1, quantity: 3, stackable: true, chance: 0.25 },
  { name: EntityName.QUARTZ1, quantity: 5, stackable: true, chance: 0.5 },
  { name: EntityName.POTION1, quantity: 1, stackable: true, chance: 0.1 },
  { name: EntityName.POTION2, quantity: 1, stackable: true, chance: 0.1 },

  { name: EntityName.AMULET1, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.RING1, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.RING2, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.RING3, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.BOOTS1, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.BELL, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.HAT1, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.JAR_OF_PICKLES, quantity: 1, stackable: false, chance: 0.005 },
  { name: EntityName.TRUMPET_SNAIL, quantity: 1, stackable: false, chance: 0.01 },
  { name: EntityName.SOULSTONE, quantity: 1, stackable: true, chance: 0.05 },

  { name: EntityName.SPELL_PAGE_BLINK, quantity: 1, stackable: false, chance: 0.02 },
  { name: EntityName.SPELL_PAGE_CATCH_SOUL, quantity: 1, stackable: false, chance: 0.05 },
  { name: EntityName.SPELL_PAGE_SHIELD, quantity: 1, stackable: false, chance: 0.25 },
  { name: EntityName.SPELL_PAGE_HEAL_PARTY, quantity: 1, stackable: false, chance: 0.25 },
  { name: EntityName.SPELL_PAGE_ILLUMINATE, quantity: 1, stackable: false, chance: 0.02 },
  { name: EntityName.SPELL_PAGE_GAIN_MOMENTUM, quantity: 1, stackable: false, chance: 0.02 },

  { name: EntityName.CARROT_SEED, quantity: 3, stackable: true, chance: 0.2 },
  { name: EntityName.CABBAGE_SEED, quantity: 3, stackable: true, chance: 0.2 },
  { name: EntityName.POTATO_SEED, quantity: 3, stackable: true, chance: 0.2 },
  { name: EntityName.ONION_SEED, quantity: 3, stackable: true, chance: 0.2 },
  { name: EntityName.TOMATO_SEED, quantity: 2, stackable: true, chance: 0.12 },
  { name: EntityName.WHEAT_SEED, quantity: 4, stackable: true, chance: 0.2 },
  { name: EntityName.BEAN_SEED, quantity: 3, stackable: true, chance: 0.12 },
  { name: EntityName.GRAPE_SEED, quantity: 2, stackable: true, chance: 0.12 },
  { name: EntityName.HOPS_SEED, quantity: 2, stackable: true, chance: 0.12 },
];

const VAULT_LOOT = CHEST_LOOT.map((item) => ({
  ...item,
  chance: Math.min(1, item.chance * 3),
}));

export const forest: BiomeConfig = {
  id: BiomeName.FOREST,
  label: "Forest",
  width: 256,
  height: 256,
  tileWidth: 16,
  tileHeight: 16,

  tilesets: [
    "dungeon_walls_floor",
    "dungeon_floor_cracks",
    "cave_walls_floor",
  ],

  noise: {
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    scale: 0.05,
  },

  layers: [
    {
      terrain: TerrainName.WATER,
      tileset: "water_coasts",
      threshold: -0.5,
    },
    { terrain: TerrainName.GROUND, tileset: "grass_ground", threshold: -0.3 },
    {
      terrain: TerrainName.GRASS,
      tileset: "grass_ground",
      threshold: null,
      surface: SurfaceName.GRASS,
    },
  ],

  borders: [
    {
      from: TerrainName.GRASS,
      to: TerrainName.GROUND,
      tileset: "grass_ground",
    },
  ],

  water: true,

  terrain: [TerrainName.GROUND, TerrainName.GRASS],

  cult: [TerrainName.GRASS, TerrainName.GROUND],
  objects: [
    {
      entities: [
        EntityName.TREE1,
        EntityName.TREE2,
        EntityName.TREE4,
        EntityName.TREE5,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.5,
      hive: 0.005,
      spacing: 2,
      margin: 2,
      cluster: true,
    },
    {
      entities: [
        EntityName.REED1,
        EntityName.REED2,
        EntityName.REED3,
        EntityName.REED7,
        EntityName.REED8,
        EntityName.REED9,
        EntityName.REED13,
        EntityName.REED14,
        EntityName.REED15,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.053,
      spacing: 0,
      group: { min: 3, max: 4, radius: 1 },
    },
    {
      entities: [
        EntityName.ROCK1,
        EntityName.ROCK2,
        EntityName.ROCK3,
        EntityName.ROCK8,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.012,
      spacing: 3,
      margin: 2,
    },
    {
      entities: [EntityName.STUMP1, EntityName.STUMP2],
      terrain: [TerrainName.GRASS],
      count: { min: 18, max: 26 },
      spacing: 4,
      margin: 1,
    },
    {
      entities: [
        EntityName.BUSH1,
        EntityName.BUSH2,
        EntityName.BUSH3,
        EntityName.BUSH4,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.3,
      spacing: 2,
      cluster: true,
    },
    {
      entities: [
        EntityName.SUNFLOWER,
        EntityName.DAFFODIL,
        EntityName.CLARY_SAGE,
        EntityName.BELLADONNA,
        EntityName.BEARDED_TOOTH_FUNGUS,
        EntityName.RASPBERRY,
        EntityName.STRAWBERRY_BUSH,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.035,
      spacing: 2,
    },
    {
      entities: [EntityName.BLUE_LOTUS],
      terrain: [TerrainName.GRASS],
      density: 0.0036,
      spacing: 3,
      near: { terrain: TerrainName.WATER, within: 7 },
    },
    {
      entities: [EntityName.HENBANE, EntityName.OPIUM_POPPY],
      terrain: [TerrainName.GRASS],
      count: { min: 6, max: 10 },
      spacing: 20,
      margin: 1,
    },
    {
      entities: [EntityName.DEER],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 15, max: 25 },
      spacing: 5,
      group: { min: 0, max: 2, radius: 2 },
    },
    {
      entities: [EntityName.STAG],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 3 },
      spacing: 20,
    },
    {
      entities: [EntityName.FOX, EntityName.HARE],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 5, max: 10 },
      spacing: 5,
    },
    {
      entities: [EntityName.GROUSE],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 2, max: 6 },
      spacing: 4,
      group: { min: 0, max: 1, radius: 2 },
    },
    {
      entities: [EntityName.BOAR],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 10, max: 18 },
      spacing: 5,
      group: { min: 0, max: 2, radius: 3 },
    },
    {
      entities: [EntityName.PIG],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 1 },
      spacing: 10,
      chance: 0.1,
      requires: 3,
      group: { min: 1, max: 1, radius: 2 },
    },
    {
      entities: [EntityName.BEAR],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 1 },
      chance: 0.25,
      spacing: 8,
      near: { terrain: TerrainName.WATER, within: 12 },
    },
    {
      entities: [EntityName.WOLF1, EntityName.WOLF2],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 5, max: 10 },
      spacing: 8,
      group: { min: 0, max: 2, radius: 3 },
    },
    {
      entities: [EntityName.TROLL],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 1 },
      chance: 0.2,
      spacing: 8,
    },
    {
      entities: [EntityName.SHADOW_WANDERER],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 3 },
      spacing: 10,
    },
    {
      entities: [EntityName.SILVER_SWORD],
      terrain: [TerrainName.GRASS],
      count: { min: 1, max: 1 },
      spacing: 4,
      margin: 2,
    },
    {
      entities: [EntityName.LEFT_BOOT],
      terrain: [TerrainName.GRASS],
      count: { min: 1, max: 1 },
      spacing: 4,
      margin: 2,
    },
    {
      entities: [EntityName.GRANDMOTHER],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 1 },
      spacing: 10,
      chance: 0.15,
    },
  ],

  generator: GeneratorName.TERRAIN,
  exclusion: 0,
  smoothing: { iterations: 2, threshold: 4 },

  details: [
    {
      tileset: "grass_ground_details",
      terrains: [TerrainName.GROUND],
      density: 0.4,
      stamps: groundStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "grass_ground_details",
      terrains: [TerrainName.GRASS],
      density: 0.03,
      stamps: flowerStamps,
      gap: 1,
    },
    {
      tileset: "grass_ground_details",
      terrains: [TerrainName.GRASS],
      density: 0.45,
      stamps: grassStamps,
      gap: 0,
      cluster: true,
    },
  ],
};

export const swamp: BiomeConfig = {
  id: BiomeName.SWAMP,
  label: "Swamp",
  ambience: [AmbienceName.SWAMP],
  quiet: true,
  width: 256,
  height: 128,
  tileWidth: 16,
  tileHeight: 16,

  noise: {
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    scale: 0.05,
  },

  layers: [
    { terrain: TerrainName.GROUND, tileset: "grass_ground", threshold: -0.6 },
    {
      terrain: TerrainName.GRASS,
      tileset: "grass_ground",
      threshold: null,
      surface: SurfaceName.GRASS,
    },
  ],

  borders: [
    {
      from: TerrainName.GRASS,
      to: TerrainName.GROUND,
      tileset: "grass_ground",
    },
  ],

  marsh: true,
  grade: "swamp",

  terrain: [TerrainName.GROUND, TerrainName.GRASS],

  objects: [
    {
      entities: [
        EntityName.TREE1,
        EntityName.TREE2,
        EntityName.TREE4,
        EntityName.TREE5,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.5,
      spacing: 2,
      margin: 2,
      cluster: true,
      rows: { min: 0, max: 16 },
      fade: true,
    },
    {
      entities: [
        EntityName.TREE15,
        EntityName.TREE16,
        EntityName.TREE17,
        EntityName.TREE18,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.45,
      spacing: 2,
      margin: 1,
      cluster: true,
      rows: { min: 6, max: 30 },
      fade: true,
    },
    {
      entities: [
        EntityName.BUSH1,
        EntityName.BUSH2,
        EntityName.BUSH3,
        EntityName.BUSH4,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.3,
      spacing: 2,
      cluster: true,
      rows: { min: 0, max: 14 },
      fade: true,
    },
    {
      entities: [EntityName.DEAD_TREE1, EntityName.DEAD_TREE2],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      density: 0.0015,
      spacing: 3,
      margin: 1,
    },
    {
      entities: [EntityName.MOSSY_ROCK6, EntityName.MOSSY_ROCK7],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      density: 0.0025,
      spacing: 3,
    },
    {
      entities: [
        EntityName.TREE15,
        EntityName.TREE16,
        EntityName.TREE17,
        EntityName.TREE18,
        EntityName.TREE15,
        EntityName.TREE16,
        EntityName.TREE12,
        EntityName.TREE13,
        EntityName.TREE14,
      ],
      terrain: [TerrainName.GRASS],
      count: { min: 220, max: 280 },
      spacing: 2,
    },
    {
      entities: [EntityName.BUSH8, EntityName.BUSH9, EntityName.BUSH10, EntityName.BUSH11],
      terrain: [TerrainName.GRASS],
      count: { min: 120, max: 160 },
      spacing: 2,
    },
    {
      entities: [
        EntityName.REED4,
        EntityName.REED5,
        EntityName.REED6,
        EntityName.REED10,
        EntityName.REED11,
        EntityName.REED12,
        EntityName.REED16,
        EntityName.REED17,
        EntityName.REED18,
      ],
      terrain: [TerrainName.GRASS],
      count: { min: 200, max: 260 },
      spacing: 0,
      group: { min: 3, max: 4, radius: 1 },
    },
    {
      entities: [EntityName.STUMP3, EntityName.STUMP4, EntityName.STUMP5],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      density: 0.0029,
      spacing: 4,
    },
    {
      entities: [EntityName.MOSSY_ROCK8, EntityName.MOSSY_ROCK9, EntityName.MOSSY_ROCK9],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 50, max: 70 },
      spacing: 3,
    },
    {
      entities: [EntityName.BOG_IRON],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 6, max: 10 },
      spacing: 10,
      near: { terrain: TerrainName.WATER, within: 3 },
    },
    {
      entities: [EntityName.VALERIAN],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 12, max: 18 },
      spacing: 4,
      near: { terrain: TerrainName.WATER, within: 5 },
    },
    {
      entities: [EntityName.BOG_MYRTLE],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      density: 0.015,
      spacing: 3,
      near: { terrain: TerrainName.WATER, within: 2 },
    },
    {
      entities: [EntityName.BLUE_LOTUS],
      terrain: [TerrainName.GRASS],
      density: 0.0095,
      spacing: 4,
      near: { terrain: TerrainName.WATER, within: 3 },
    },
    {
      entities: [EntityName.OTTER],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 4, max: 8 },
      spacing: 8,
      near: { terrain: TerrainName.WATER, within: 2 },
    },
    {
      entities: [EntityName.GOBLIN1, EntityName.GOBLIN1, EntityName.GOBLIN2],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 7, max: 12 },
      spacing: 5,
      group: { min: 1, max: 2, radius: 3 },
    },
    {
      entities: [EntityName.HEXGEIST],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 2 },
      spacing: 20,
    },
    {
      entities: [EntityName.HOG_WITCH],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 1, max: 2 },
      spacing: 30,
    },
    {
      entities: [EntityName.BOG_TROLL],
      terrain: [TerrainName.GRASS, TerrainName.GROUND],
      count: { min: 3, max: 5 },
      spacing: 16,
      near: { terrain: TerrainName.WATER, within: 2 },
    },
  ],

  sites: [
    {
      entity: EntityName.DUNGEON_ENTRANCE,
      requires: 3,
      width: 8,
      height: 7,
      terrain: [TerrainName.GRASS],
      guards: EntityName.ORC1,
      rows: { min: 64, max: 128 },
    },
  ],

  generator: GeneratorName.TERRAIN,
  exclusion: 0,
  smoothing: { iterations: 2, threshold: 4 },

  details: [
    {
      tileset: "swamp_details",
      terrains: [TerrainName.GROUND],
      density: 0.4,
      stamps: groundStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "swamp_details",
      terrains: [TerrainName.GRASS],
      density: 0.45,
      stamps: grassStamps,
      gap: 0,
      cluster: true,
    },
  ],
};

export const dungeon: BiomeConfig = {
  id: BiomeName.DUNGEON,
  label: "Dungeon",
  width: 128,
  height: 128,
  tileWidth: 16,
  tileHeight: 16,

  noise: {
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    scale: 0.05,
  },

  layers: [
    {
      terrain: TerrainName.VOID,
      tileset: "dungeon_walls_floor",
      threshold: null,
    },
    {
      terrain: TerrainName.RECESSED,
      tileset: "dungeon_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
    {
      terrain: TerrainName.FLOOR,
      tileset: "dungeon_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
    {
      terrain: TerrainName.ELEVATED,
      tileset: "dungeon_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
  ],

  borders: [],
  ledge: "dungeon_walls_floor",
  walls: "dungeon_walls_floor",
  variants: [
    { tileset: "dungeon_walls_cracks", of: "dungeon_walls_floor", chance: 0.1 },
    { tileset: "dungeon_floor_cracks", of: "dungeon_walls_floor", chance: 0.1 },
  ],
  terrain: [TerrainName.FLOOR, TerrainName.ELEVATED, TerrainName.RECESSED],
  cult: [TerrainName.FLOOR],
  objects: [],
  generator: GeneratorName.ROOM,
  exclusion: 0,
  smoothing: null,

  rooms: {
    assignment: {
      easyDepth: 2,
      chance: { hidden: 0.1, puzzle: 0.12 },
    },
    hasRecesses: true,
    boss: EntityName.ORC3,
    exit: { entity: EntityName.NETHERSTAIRS, requires: 5 },
    separators: {
      chance: 0.35,
      large: { min: 3, max: 4 },
      gates: { min: 3, max: 4 },
      treasure: VAULT_LOOT,
    },
    traps: { entities: [EntityName.SPIKE_TRAP1], count: { min: 4, max: 7 } },
    distribution: {
      large: {
        count: { min: 1, max: 2 },
        size: { width: { min: 80, max: 100 }, height: { min: 16, max: 20 } },
      },
      small: {
        count: { min: 8, max: 15 },
        size: { width: { min: 14, max: 16 }, height: { min: 14, max: 16 } },
      },
    },
    templates: [
      {
        id: RoomName.SEWER1,
        type: RoomType.SEWER,
        difficulty: RoomDifficulty.EASY,
        weight: 10,
        depth: { min: 0, max: 4 },
        water: { coverage: 0.15 },
        enemies: [
          {
            entities: [EntityName.RAT, EntityName.RAT, EntityName.GOBLIN1, EntityName.ORC1],
            count: { min: 4, max: 6 },
          },
        ],
      },
      {
        id: RoomName.FEAST1,
        type: RoomType.FEAST,
        difficulty: RoomDifficulty.HARD,
        weight: 6,
        depth: { min: 1, max: undefined },
        enemies: [
          {
            entities: [EntityName.ORC1, EntityName.ORC1, EntityName.GOBLIN2, EntityName.ORC2],
            count: { min: 3, max: 5 },
          },
        ],
      },
      {
        id: RoomName.FEAST3,
        type: RoomType.FEAST,
        difficulty: RoomDifficulty.HARD,
        weight: 6,
        depth: { min: 3, max: undefined },
        enemies: [
          {
            entities: [EntityName.ORC2, EntityName.ORC2, EntityName.GOBLIN2, EntityName.ORC1],
            count: { min: 3, max: 4 },
          },
        ],
      },
    ],
    interior: [
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        entities: [
          { name: EntityName.BOXES2, x: -128, y: -4 },
          { name: EntityName.CUPBOARD1, x: -88, y: -14 },
          { name: EntityName.WEAPONRACK1, x: -24, y: -6 },
          { name: EntityName.TABLE1, x: -136, y: 42 },
          { name: EntityName.TABLE2, x: -48, y: 100 },
          { name: EntityName.BOXES3, x: -16, y: 46 },
          { name: EntityName.FIREBOWL1, x: -74, y: 56 },
          { name: EntityName.CHEST1, x: -20, y: 100, loot: CHEST_LOOT },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        entities: [
          { name: EntityName.BARREL1, x: -106, y: 12 },
          { name: EntityName.BARREL2, x: -56, y: -2 },
          { name: EntityName.VASES1, x: -136, y: 12 },
          { name: EntityName.VASES2, x: -80, y: 12 },
          { name: EntityName.BOXES4, x: -24, y: -2 },
          { name: EntityName.BOXES5, x: -52, y: 28 },
          { name: EntityName.CHEST1, x: -16, y: 52, loot: CHEST_LOOT },
          { name: EntityName.BANQUET_TABLE, x: -93, y: 82 },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_LEFT,
        entities: [
          { name: EntityName.WEAPONRACK1, x: 25, y: -4 },
          { name: EntityName.VASES2, x: 64, y: 8 },
          { name: EntityName.BARREL2, x: 88, y: 8 },
          { name: EntityName.TABLE1, x: 104, y: 34 },
          { name: EntityName.FIREBOWL1, x: 54, y: 56 },
          { name: EntityName.TABLE3, x: 87, y: 82 },
          { name: EntityName.CHICKEN, x: 64, y: 100 },
          { name: EntityName.CHEST1, x: 24, y: 46, loot: CHEST_LOOT },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_LEFT,
        entities: [
          { name: EntityName.BARREL3, x: 17, y: 12 },
          { name: EntityName.BARRELS1, x: 55, y: 12 },
          { name: EntityName.BARREL3, x: 113, y: 12 },
          { name: EntityName.BARREL2, x: 136, y: 14 },
          { name: EntityName.TABLE2, x: 39, y: 56 },
          { name: EntityName.TABLE3, x: 104, y: 66 },
          { name: EntityName.CHICKEN, x: 64, y: 100 },
          { name: EntityName.CHEST1, x: 20, y: 100, loot: CHEST_LOOT },
        ],
      },
      {
        origin: RoomInteriorOrigin.BOTTOM_LEFT,
        entities: [
          { name: EntityName.BOXES6, x: 15, y: -24 },
          { name: EntityName.BARRELS2, x: 51, y: -24 },
          { name: EntityName.ROOSTER, x: 64, y: -8 },
          { name: EntityName.CHEST1, x: 96, y: -24, loot: CHEST_LOOT },
        ],
      },
      {
        origin: RoomInteriorOrigin.BOTTOM_RIGHT,
        entities: [
          { name: EntityName.BOXES7, x: -16, y: -16 },
          { name: EntityName.CHEST1, x: -56, y: -16, loot: CHEST_LOOT },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        entities: [
          { name: EntityName.BOXES6, x: -96, y: 8 },
          { name: EntityName.CUPBOARD2, x: -64, y: -14 },
          { name: EntityName.BOWL1, x: -40, y: 12 },
          { name: EntityName.BOXES8, x: -18, y: 12 },
          { name: EntityName.GOAT, x: -64, y: 32 },
          { name: EntityName.GOAT, x: -32, y: 48 },
          { name: EntityName.CHEST1, x: -16, y: 48, loot: CHEST_LOOT },
        ],
      },
    ],
  },
};

export const cave: BiomeConfig = {
  id: BiomeName.CAVE,
  label: "Cave",
  width: 96,
  height: 96,
  tileWidth: 16,
  tileHeight: 16,

  noise: {
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    scale: 0.05,
  },

  layers: [
    { terrain: TerrainName.VOID, tileset: "cave_walls_floor", threshold: null },
    {
      terrain: TerrainName.WATER,
      tileset: "cave_water",
      threshold: null,
    },
    {
      terrain: TerrainName.RECESSED,
      tileset: "cave_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
    {
      terrain: TerrainName.FLOOR,
      tileset: "cave_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
    {
      terrain: TerrainName.ELEVATED,
      tileset: "cave_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
  ],

  borders: [
    {
      from: TerrainName.FLOOR,
      to: TerrainName.WATER,
      tileset: "cave_water",
      collides: true,
    },
  ],
  ledge: "cave_walls_floor",
  walls: "cave_walls_floor",
  details: [
    {
      tileset: "cave_details1",
      terrains: [TerrainName.FLOOR],
      density: 0.14,
      stamps: cavePitStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "cave_details1",
      terrains: [TerrainName.FLOOR],
      density: 0.14,
      stamps: cavePebbleStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "cave_details2",
      terrains: [TerrainName.FLOOR],
      density: 0.1,
      stamps: caveStoneStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "cave_details2",
      terrains: [TerrainName.FLOOR],
      density: 0.03,
      stamps: caveSpikeStamps,
      gap: 1,
    },
  ],
  terrain: [TerrainName.FLOOR, TerrainName.ELEVATED, TerrainName.RECESSED],
  cult: [TerrainName.FLOOR],
  objects: [
    {
      entities: [EntityName.QUARTZ_ORE],
      terrain: [TerrainName.FLOOR],
      count: { min: 2, max: 5 },
      spacing: 3,
      margin: 1,
      wallAdjacent: true,
    },
    {
      entities: [EntityName.IRON_VEIN],
      terrain: [TerrainName.FLOOR],
      count: { min: 1, max: 4 },
      spacing: 3,
      margin: 1,
      wallAdjacent: true,
    },
    {
      entities: [EntityName.AZURITE_ORE],
      terrain: [TerrainName.FLOOR],
      count: { min: 0, max: 2 },
      spacing: 3,
      margin: 1,
      wallAdjacent: true,
    },
    {
      entities: [EntityName.CHEST1],
      terrain: [TerrainName.FLOOR],
      count: { min: 1, max: 2 },
      spacing: 3,
      margin: 1,
      corner: true,
      loot: CHEST_LOOT,
    },
    {
      entities: [EntityName.REMAINS],
      terrain: [TerrainName.FLOOR],
      count: { min: 1, max: 2 },
      spacing: 6,
      margin: 1,
    },
    {
      entities: [
        EntityName.GLOWSHROOM1,
        EntityName.GLOWSHROOM2,
        EntityName.GLOWSHROOM3,
      ],
      terrain: [TerrainName.FLOOR],
      count: { min: 10, max: 18 },
      spacing: 2,
      margin: 1,
    },
    {
      entities: [
        EntityName.CAVE_ROCK1,
        EntityName.CAVE_ROCK2,
        EntityName.CAVE_ROCK3,
        EntityName.CAVE_ROCK4,
      ],
      terrain: [TerrainName.FLOOR],
      count: { min: 3, max: 7 },
      spacing: 3,
      margin: 1,
      wallAdjacent: true,
    },
    {
      entities: [
        EntityName.CAVE_ROCK4,
        EntityName.CAVE_ROCK5,
        EntityName.CAVE_ROCK6,
      ],
      terrain: [TerrainName.FLOOR],
      count: { min: 2, max: 5 },
      spacing: 4,
      margin: 2,
    },
  ],
  generator: GeneratorName.ROOM,
  exclusion: 3,
  smoothing: null,

  rooms: {
    assignment: {
      easyDepth: 1,
      chance: { hidden: 0, puzzle: 0 },
      uniform: true,
    },
    erosion: {
      band: 0.45,
      scale: 0.07,
      threshold: 0.8,
      smoothing: 0,
      clearance: 1,
      quantize: 3,
      north: 4,
      step: 6,
    },
    water: {
      chance: 0.85,
      scale: 0.09,
      radius: { min: 5, max: 10 },
      threshold: 0.8,
      edge: 0.5,
      island: 0.5,
      treasure: { entity: EntityName.CHEST1, loot: CHEST_LOOT },
      fish: [FishName.CAVEFISH],
    },
    distribution: {
      large: {
        count: { min: 1, max: 6 },
        size: { width: { min: 26, max: 42 }, height: { min: 20, max: 30 } },
      },
      small: {
        count: { min: 0, max: 0 },
        size: { width: { min: 999, max: 999 }, height: { min: 999, max: 999 } },
      },
      limit: { min: 1, max: 3 },
    },
    templates: [
      {
        id: RoomName.CAVE1,
        type: RoomType.CAVE,
        difficulty: RoomDifficulty.EASY,
        weight: 4,
        depth: { min: 0, max: undefined },
        enemies: [
          {
            entities: [EntityName.BEAR],
            count: { min: 1, max: 1 },
          },
        ],
      },
      {
        id: RoomName.CAVE2,
        type: RoomType.CAVE,
        difficulty: RoomDifficulty.EASY,
        weight: 3,
        depth: { min: 0, max: undefined },
        excludes: BiomeName.MOUNTAIN,
        enemies: [
          {
            entities: [EntityName.TROLL],
            count: { min: 1, max: 1 },
          },
        ],
      },
      {
        id: RoomName.CAVE3,
        type: RoomType.CAVE,
        difficulty: RoomDifficulty.EASY,
        weight: 3,
        depth: { min: 0, max: undefined },
        enemies: [
          {
            entities: [EntityName.ANCIENT_TROLL],
            count: { min: 1, max: 1 },
          },
        ],
        solitary: true,
        origin: BiomeName.MOUNTAIN,
      },
      {
        id: RoomName.CAVE4,
        type: RoomType.CAVE,
        difficulty: RoomDifficulty.EASY,
        weight: 3,
        depth: { min: 0, max: undefined },
      },
      {
        id: RoomName.CAVE5,
        type: RoomType.CAVE,
        difficulty: RoomDifficulty.EASY,
        weight: 1.1,
        depth: { min: 0, max: undefined },
        enemies: [
          {
            entities: [EntityName.BELLAN],
            count: { min: 1, max: 1 },
          },
        ],
        solitary: true,
        origin: BiomeName.MOUNTAIN,
      },
    ],
    interior: [],
  },
};

export const mountain: BiomeConfig = {
  id: BiomeName.MOUNTAIN,
  label: "Mountain",
  ambience: [AmbienceName.MOUNTAIN_PEAK],
  width: 256,
  height: 160,
  tileWidth: 16,
  tileHeight: 16,

  noise: {
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    scale: 0.02,
  },

  layers: [
    {
      terrain: TerrainName.GRASS,
      tileset: "grass_ground",
      threshold: null,
      surface: SurfaceName.GRASS,
    },
    {
      terrain: TerrainName.EARTH,
      tileset: "grass_ground",
      threshold: null,
      surface: SurfaceName.DIRT,
    },
    {
      terrain: TerrainName.SNOW,
      tileset: "snow",
      threshold: null,
      surface: SurfaceName.SNOW,
    },
  ],

  terraces: {
    earth: 6,
    snow: 4,
    foot: 12,
    gap: 6,
    summit: 16,
    dome: 1.25,
    rough: 0.45,
    scarps: 2,
    ridge: 5,
    tread: 3,
    stairs: { every: 40, tilesets: ["grass_ground", "snow"] },
    patches: 6,
  },

  tilesets: ["grass_ground"],

  borders: [],

  terrain: [TerrainName.GRASS],

  cult: [TerrainName.GRASS, TerrainName.EARTH, TerrainName.SNOW],
  objects: [
    {
      entities: [
        EntityName.TREE1,
        EntityName.TREE2,
        EntityName.TREE4,
        EntityName.TREE5,
      ],
      terrain: [TerrainName.GRASS],
      elevation: { min: 0, max: 0 },
      density: 0.5,
      spacing: 2,
      margin: 2,
      cluster: true,
    },
    {
      entities: [
        EntityName.TREE1,
        EntityName.TREE2,
        EntityName.TREE4,
        EntityName.TREE5,
      ],
      terrain: [TerrainName.GRASS],
      elevation: { min: 1, max: 6 },
      density: 0.45,
      spacing: 2,
      margin: 1,
      cluster: true,
    },
    {
      entities: [
        EntityName.REED1,
        EntityName.REED2,
        EntityName.REED3,
        EntityName.REED7,
        EntityName.REED8,
        EntityName.REED9,
        EntityName.REED13,
        EntityName.REED14,
        EntityName.REED15,
      ],
      terrain: [TerrainName.GRASS],
      density: 0.061,
      spacing: 0,
      group: { min: 3, max: 4, radius: 1 },
    },
    {
      entities: [EntityName.TREE6, EntityName.TREE7, EntityName.TREE8],
      terrain: [TerrainName.SNOW],
      density: 0.35,
      spacing: 2,
      margin: 2,
      cluster: true,
    },
    {
      entities: [EntityName.WOLF3],
      terrain: [TerrainName.EARTH, TerrainName.SNOW],
      elevation: { min: 3, max: 10 },
      count: { min: 4, max: 7 },
      spacing: 10,
      group: { min: 1, max: 2, radius: 3 },
    },
    {
      entities: [EntityName.IBEX],
      terrain: [TerrainName.EARTH, TerrainName.SNOW],
      elevation: { min: 2, max: 10 },
      count: { min: 4, max: 8 },
      spacing: 10,
      group: { min: 1, max: 2, radius: 3 },
    },
    {
      entities: [EntityName.SHEEP],
      terrain: [TerrainName.GRASS, TerrainName.EARTH],
      count: { min: 1, max: 3 },
      spacing: 20,
    },
    {
      entities: [EntityName.CHICKEN],
      terrain: [TerrainName.GRASS, TerrainName.EARTH],
      count: { min: 1, max: 1 },
      chance: 0.08,
      spacing: 20,
    },
    {
      entities: [EntityName.EDELWEISS],
      terrain: [TerrainName.SNOW],
      count: { min: 2, max: 4 },
      spacing: 25,
      margin: 1,
    },
    {
      entities: [EntityName.ANCIENT_TROLL],
      terrain: [TerrainName.EARTH, TerrainName.SNOW],
      count: { min: 1, max: 2 },
      spacing: 20,
    },
    {
      entities: [EntityName.HEXGEIST],
      terrain: [TerrainName.EARTH, TerrainName.SNOW],
      count: { min: 3, max: 5 },
      spacing: 12,
    },
    {
      entities: [EntityName.BLOODGEIST1],
      terrain: [TerrainName.EARTH, TerrainName.SNOW],
      count: { min: 3, max: 5 },
      spacing: 12,
    },
  ],

  details: [
    {
      tileset: "grass_ground_details",
      terrains: [TerrainName.EARTH],
      density: 0.5,
      stamps: groundStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "grass_ground_details",
      terrains: [TerrainName.GRASS],
      density: 0.03,
      stamps: flowerStamps,
      gap: 1,
    },
    {
      tileset: "grass_ground_details",
      terrains: [TerrainName.GRASS],
      density: 0.45,
      stamps: grassStamps,
      gap: 0,
      cluster: true,
    },
    {
      tileset: "snow_details",
      terrains: [TerrainName.SNOW],
      density: 0.5,
      stamps: snowStamps,
      gap: 0,
      cluster: true,
    },
  ],

  sites: [
    {
      entity: EntityName.TEMPLE_ENTRANCE,
      requires: 4,
      width: 11,
      height: 9,
      base: 5,
      terrain: [TerrainName.SNOW],
    },
    {
      entity: EntityName.CAVE_ENTRANCE,
      requires: 0,
      width: 8,
      height: 7,
      terrain: [TerrainName.EARTH],
    },
  ],

  generator: GeneratorName.TERRACE,
  exclusion: 0,
  smoothing: null,
};

const APSE_LOOT: (Item & { chance: number })[] = [
  { name: EntityName.POTION2, quantity: 2, stackable: true, chance: 0.6 },
  { name: EntityName.POTION4, quantity: 1, stackable: true, chance: 0.12 },
  { name: EntityName.POTION5, quantity: 1, stackable: true, chance: 0.1 },
  { name: EntityName.POTION7, quantity: 1, stackable: true, chance: 0.1 },
  { name: EntityName.POTION8, quantity: 1, stackable: true, chance: 0.08 },
  { name: EntityName.POTION6, quantity: 1, stackable: true, chance: 0.05 },
  { name: EntityName.POTION9, quantity: 1, stackable: true, chance: 0.05 },
  { name: EntityName.QUARTZ1, quantity: 4, stackable: true, chance: 0.6 },
  { name: EntityName.IRON1, quantity: 3, stackable: true, chance: 0.4 },
  { name: EntityName.SPELL_PAGE_SHIELD, quantity: 1, stackable: false, chance: 0.2 },
  { name: EntityName.SPELL_PAGE_BLINK, quantity: 1, stackable: false, chance: 0.1 },
  { name: EntityName.SPELL_PAGE_DARK_WAVE, quantity: 1, stackable: false, chance: 0.1 },
  { name: EntityName.AMULET3, quantity: 1, stackable: false, chance: 0.05 },
];

const TEMPLE_FLOOR_DETAILS = [401, 402, 403, 404, 418, 419, 420, 421, 422];

export const temple: BiomeConfig = {
  id: BiomeName.TEMPLE,
  label: "Temple",
  width: 128,
  height: 128,
  tileWidth: 16,
  tileHeight: 16,

  noise: {
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    scale: 0.05,
  },

  layers: [
    {
      terrain: TerrainName.VOID,
      tileset: "temple_walls_floor",
      threshold: null,
    },
    {
      terrain: TerrainName.RECESSED,
      tileset: "temple_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
    {
      terrain: TerrainName.FLOOR,
      tileset: "temple_walls_floor",
      threshold: null,
      surface: SurfaceName.STONE,
    },
  ],

  borders: [],
  ledge: "dungeon_walls_floor",
  walls: "dungeon_walls_floor",
  skins: [
    { tileset: "temple_walls_floor", of: "dungeon_walls_floor" },
    { tileset: "temple_arches_doors", of: "dungeon_walls_floor" },
  ],
  stair: {
    tileset: "temple_stairs",
    tiles: [
      [26, 27, 24],
      [43, 44, 41],
      [60, 61, 58],
    ],
  },
  arches: {
    tileset: "temple_arches_doors",
    tiles: [
      [109, 110, 111],
      [129, 130, 131],
      [149, 150, 151],
    ],
    entity: EntityName.REMAINS,
    chance: TEMPLE_ARCH_CHANCE,
    gap: TEMPLE_ARCH_GAP,
  },
  details: [
    {
      tileset: "temple_walls_floor",
      terrains: [TerrainName.FLOOR],
      density: TEMPLE_FLOOR_DETAIL_DENSITY,
      stamps: TEMPLE_FLOOR_DETAILS.map((tileId) => ({
        width: 1,
        height: 1,
        tiles: [{ dx: 0, dy: 0, tileId }],
      })),
      gap: 1,
    },
  ],
  terrain: [TerrainName.FLOOR, TerrainName.RECESSED],
  cult: [TerrainName.FLOOR],
  objects: [],
  generator: GeneratorName.ROOM,
  exclusion: 0,
  smoothing: null,

  rooms: {
    assignment: {
      easyDepth: 2,
      chance: { hidden: 0.1, puzzle: 0.12 },
    },
    hasRecesses: true,
    separators: {
      chance: 0.35,
      large: { min: 3, max: 4 },
      gates: { min: 3, max: 4 },
      treasure: [],
      door: EntityName.TEMPLE_DOOR,
    },
    distribution: {
      large: {
        count: { min: 0, max: 0 },
        size: { width: { min: 80, max: 100 }, height: { min: 16, max: 20 } },
      },
      small: {
        count: { min: 8, max: 15 },
        size: { width: { min: 14, max: 16 }, height: { min: 14, max: 16 } },
      },
    },
    furnish: TEMPLE_ROOM_FURNISH_CHANCE,
    intact: true,
    alcoves: true,
    altars: {
      count: { min: 2, max: 3 },
      setpiece: altar,
      skirt: {
        tileset: "temple_walls_floor",
        layer: "stone",
        wall: 87,
        tiles: [393, 410],
      },
      enemies: [
        { entities: [EntityName.HEXGEIST], count: { min: 1, max: 1 } },
        { entities: [EntityName.BLOODGEIST1], count: { min: 1, max: 2 } },
        { entities: [EntityName.APPRENTICE], count: { min: 1, max: 1 } },
        { entities: [EntityName.GOLEM], count: { min: 0, max: 1 } },
      ],
      boss: EntityName.MAGE,
      exit: { entity: EntityName.CLOUDLADDER, requires: 5 },
      loot: APSE_LOOT,
    },
    templates: [
      {
        id: RoomName.QUARTERS1,
        type: RoomType.QUARTERS,
        difficulty: RoomDifficulty.EASY,
        weight: 10,
        enemies: [
          { entities: [EntityName.APPRENTICE], count: { min: 1, max: 2 } },
          { entities: [EntityName.BLOODGEIST1], count: { min: 0, max: 1 } },
        ],
      },
      {
        id: RoomName.WARD1,
        type: RoomType.WARD,
        difficulty: RoomDifficulty.HARD,
        weight: 6,
        depth: { min: 2, max: undefined },
        enemies: [
          { entities: [EntityName.BLOODGEIST1], count: { min: 1, max: 2 } },
          { entities: [EntityName.HEXGEIST], count: { min: 0, max: 1 } },
          { entities: [EntityName.APPRENTICE], count: { min: 1, max: 1 } },
          { entities: [EntityName.GOLEM], count: { min: 0, max: 1 } },
        ],
      },
    ],
    interior: [
      {
        origin: RoomInteriorOrigin.TOP_LEFT,
        major: true,
        entities: [
          { name: EntityName.BOXES9, x: 16, y: 48 },
          { name: EntityName.POTIONS1, x: 32, y: 16 },
          { name: EntityName.SLEEPING_BAG1, x: 40, y: 32 },
          { name: EntityName.BAG1, x: 64, y: 32 },
          { name: EntityName.FIREBOWL1, x: 88, y: 8 },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_LEFT,
        major: true,
        entities: [
          { name: EntityName.CARPET2, x: 32, y: 32 },
          { name: EntityName.BAG3, x: 8, y: 40 },
          { name: EntityName.VASES2, x: 16, y: 0 },
          { name: EntityName.SPELLPAGES, x: 64, y: 16 },
          { name: EntityName.ALCHEMIST_TABLE, x: 80, y: 32 },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        major: true,
        entities: [
          { name: EntityName.CARPET1, x: -56, y: 32 },
          { name: EntityName.BAG2, x: -96, y: 24 },
          { name: EntityName.MORTAR_AND_PESTLE, x: -88, y: 8 },
          { name: EntityName.CHAIR1, x: -72, y: 32 },
          { name: EntityName.CHAIR1, x: -56, y: 16 },
          { name: EntityName.PILLOWS1, x: -48, y: 48 },
          { name: EntityName.VASES2, x: -16, y: 16 },
          { name: EntityName.BARREL4, x: -8, y: 0 },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        entities: [
          { name: EntityName.VASES2, x: -16, y: 16 },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        entities: [
          { name: EntityName.REMAINS3, x: -16, y: -16 },
        ],
      },
      {
        origin: RoomInteriorOrigin.TOP_RIGHT,
        entities: [
          { name: EntityName.REMAINS2, x: -64, y: -16 },
        ],
      },
      {
        origin: RoomInteriorOrigin.BOTTOM_RIGHT,
        entities: [
          { name: EntityName.VASES3, x: -24, y: -32 },
          { name: EntityName.VASES2, x: -16, y: -16 },
        ],
      },
      {
        origin: RoomInteriorOrigin.BOTTOM_RIGHT,
        entities: [
          { name: EntityName.CANDELABRA, x: -16, y: -16 },
        ],
      },
      {
        origin: RoomInteriorOrigin.BOTTOM_LEFT,
        entities: [
          { name: EntityName.BARRELS3, x: 16, y: -16 },
        ],
      },
    ],
  },
};
