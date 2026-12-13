export enum SoundName {
  FOOTSTEP = "footstep",
  FOOTSTEP_SNOW = "footstep_snow",
  FOOTSTEP_GRASS = "footstep_grass",
  FOOTSTEP_STONE = "footstep_stone",
  FOOTSTEP_WATER = "footstep_water",
  HIT = "hit",
  DISSOLVE = "dissolve",
  JUMP = "jump",
  LAND = "land",
  SPLASH_LAND = "splash_land",
  SWIM_STROKE = "swim_stroke",
  GOBLIN_IDLE = "goblin_idle",
  GOBLIN_SLASH = "goblin_slash",
  ORC_IDLE = "orc_idle",
  ORC_SLASH = "orc_slash",
  TROLL_IDLE = "troll_idle",
  TROLL_SLASH = "troll_slash",
  HOG_WITCH_CAST = "hog_witch_cast",
  SHADOW_WANDERER_IDLE = "shadow_wanderer_idle",
  BLOODGEIST_HIT = "bloodgeist_hit",
  MAGE_HIT = "mage_hit",
  SLASH = "slash",
  SWORD_SWING = "sword_swing",
  DAGGER_SWING = "dagger_swing",
  SHARD_CHARGE = "shard_charge",
  SHARD_HOLD = "shard_hold",
  SHARD_LAUNCH = "shard_launch",
  SHARD_HIT = "shard_hit",
  BLINK = "blink",
  FIRE_BREATH = "fire_breath",
  HURT_SHADOWS = "hurt_shadows",
  FIZZLE = "fizzle",
  LIGHTNING_STRIKE = "lightning_strike",
  THUNDER = "thunder",
  METEOR = "meteor",
  SHIELD = "shield",
  BEAR_IDLE = "bear_idle",
  BEAR_SLASH = "bear_slash",
  BOAR_IDLE = "boar_idle",
  BOAR_SLASH = "boar_slash",
  WOLF_IDLE = "wolf_idle",
  WOLF_SLASH = "wolf_slash",
  WOLF_WARNING = "wolf_warning",
  COW_IDLE = "cow_idle",
  GOAT_IDLE = "goat_idle",
  DEER_IDLE = "deer_idle",
  DUCK_IDLE = "duck_idle",
  DOG_IDLE = "dog_idle",
  GOOSE_IDLE = "goose_idle",
  GROUSE_IDLE = "grouse_idle",
  CHICKEN_IDLE = "chicken_idle",
  SHEEP_IDLE = "sheep_idle",
  HERON_IDLE = "heron_idle",
  HERON_SLASH = "heron_slash",
  RAT_IDLE = "rat_idle",
  RAT_SLASH = "rat_slash",
  ACHIEVEMENT = "achievement",
  COLLECT = "collect",
  LOSE = "lose",
  INVENTORY_OPEN = "inventory_open",
  INVENTORY_CLOSE = "inventory_close",
  TRAP = "trap",
  CHEST_OPEN = "chest_open",
  CHEST_CLOSE = "chest_close",
  RIVER = "river",
  LAKE = "lake",
  WATERFALL = "waterfall",
  DOOR = "door",
  PORTAL = "portal",
  STONE_STEPS = "stone_steps",
  CLIMB = "climb",
  LEVER_PULL = "lever_pull",
  LEVER_PUSH = "lever_push",
  PORTCULLIS = "portcullis",
  FORGE = "forge",
  MILLSTONE = "millstone",
  DRINK = "drink",
  EAT = "eat",
  EQUIP = "equip",
  GRAB = "grab",
  PICKUP = "pickup",
  FIRE = "fire",
  RUSTLE = "rustle",
  SOW = "sow",
  WATER = "water",
  CHOP = "chop",
  TREE_FALL = "tree_fall",
  BEE_SWARM = "bee_swarm",
  FISHING_CAST = "fishing_cast",
  FISHING_BITE = "fishing_bite",
  FISHING_HOOK = "fishing_hook",
  FISHING_REEL = "fishing_reel",
  FISHING_SPLASH = "fishing_splash",
  FISHING_ESCAPE = "fishing_escape",
  FISHING_MISS = "fishing_miss",
  FALL = "fall",
  PACIFY = "pacify",
  BUTCHER = "butcher",
  ERRAND = "errand",
  BUILD_PLACE = "build_place",
  THROW = "throw",
  ROCK_IMPACT = "rock_impact",
  DASH = "dash",
  ROLL = "roll",
  GROUSE_FLIGHT = "grouse_flight",
  DRAGON_FLIGHT = "dragon_flight",
  DRAGON_ROAR = "dragon_roar",
  DRAGON_IDLE = "dragon_idle",
  MINE = "mine",
  WOOD_BREAK = "wood_break",
  VASES_BREAK = "vases_break",
  RUIN_BREAK = "ruin_break",
  REVIVE = "revive",
  GAIN_MOMENTUM = "gain_momentum",
  REFLECT_DAMAGE = "reflect_damage",
  HEAL_PARTY = "heal_party",
  ILLUMINATE = "illuminate",
  GREASE = "grease",
  SUNDER = "sunder",
  DARK_WAVE = "dark_wave",
  HYPNIC_JERK = "hypnic_jerk",
  DELTA_WAVE = "delta_wave",
  HYPERBEAM = "hyperbeam",
  HYPERBEAM_ROAR = "hyperbeam_roar",
  FROG_SWIPE = "frog_swipe",
  FROG_LEAP = "frog_leap",
  FROG_LAND = "frog_land",
  BITE = "bite",
  CATCH_SOUL = "catch_soul",
  CATCH_SOUL_HIT = "catch_soul_hit",
  PEOPLE = "people",
}

export enum MusicName {
  SWEET_VILLAGE = "sweet_village",
  BRAIDED_LIGHTS = "braided_lights",
  AFTER_RAIN = "after_rain",
  INTO_THE_MIST = "into_the_mist",
  AT_DAYBREAK = "at_daybreak",
  THE_DEPTHS = "the_depths",
  DRUMS_IN_THE_DEEP = "drums_in_the_deep",
}

export enum AmbienceName {
  RAIN = "rain",
  STORM = "storm",
  BIRDS = "birds",
  CANALS = "canals",
  FOG = "fog",
  SWAMP = "swamp",
  MOUNTAIN_PEAK = "mountain_peak",
  NIGHT = "night",
  WIND = "wind",
  WINTER_WIND = "winter_wind",
  RAIN_INDOOR = "rain_indoor",
}

export enum BossThemeName {
  WOODLAND = "woodland",
}

export interface BossThemeConfig {
  intro: string;
  loop: string;
  outro: string;
  bpm: number;
  volume: number;
}

export enum AmbienceDomain {
  MAP = "map",
  WEATHER = "weather",
}

export enum ChannelName {
  MASTER = "master",
  SFX = "sfx",
  MUSIC = "music",
  AMBIENCE = "ambience",
}

export interface SoundConfig {
  music?: MusicName[];
  ambience?: AmbienceName[];
}

export interface SfxConfig {
  volume: number;
  folder: string;
  variants?: string[];
  exclusive?: boolean;
  stops?: SoundName[];
  voices?: number;
  cooldown?: number;
}

export interface AmbientSoundConfig {
  name: SoundName;
  interval?: [number, number];
  loop?: boolean;
  running?: boolean;
  rate?: number;
}

export interface AudioConfig {
  volume: number;
  variants?: string[];
  night?: AmbienceName;
}
