import {
  AmbienceName,
  BossThemeConfig,
  BossThemeName,
  MusicName,
  SoundName,
} from "../types/sounds";

export const sounds = {
  sfx: {
    [SoundName.RUSTLE]: {
      volume: 0.1,
      folder: "misc",
      variants: [
        "rustle1",
        "rustle2",
        "rustle3",
        "rustle4",
        "rustle5",
        "rustle6",
        "rustle7",
        "rustle8",
        "rustle9",
        "rustle10",
        "rustle11",
        "rustle12",
        "rustle13",
        "rustle14",
        "rustle15",
        "rustle16",
        "rustle17",
        "rustle18",
        "rustle19",
        "rustle20",
      ],
    },
    [SoundName.SOW]: {
      volume: 0.15,
      folder: "misc",
    },
    [SoundName.WATER]: {
      volume: 0.15,
      folder: "misc",
      variants: ["watering"],
    },
    [SoundName.CHOP]: {
      volume: 1,
      folder: "misc",
      variants: [
        "chop1",
        "chop2",
        "chop3",
        "chop4",
        "chop5",
        "chop6",
        "chop7",
        "chop8",
        "chop9",
        "chop10",
      ],
    },
    [SoundName.TREE_FALL]: {
      volume: 0.6,
      folder: "misc",
      variants: ["tree_fall1", "tree_fall2", "tree_fall3"],
    },
    [SoundName.FISHING_CAST]: {
      volume: 0.5,
      folder: "misc",
      variants: ["cast"],
    },
    [SoundName.FISHING_BITE]: {
      volume: 0.5,
      folder: "misc",
      variants: ["bite1", "bite2", "bite3", "bite4"],
    },
    [SoundName.FISHING_REEL]: {
      volume: 0.4,
      folder: "misc",
      variants: ["reel1", "reel2"],
    },
    [SoundName.FISHING_SPLASH]: {
      volume: 0.5,
      folder: "misc",
      variants: ["splash"],
    },
    [SoundName.FISHING_ESCAPE]: {
      volume: 0.4,
      folder: "misc",
      variants: ["line_break"],
    },
    [SoundName.FISHING_MISS]: {
      volume: 0.5,
      folder: "misc",
      variants: ["plop"],
    },
    [SoundName.FALL]: {
      volume: 0.4,
      folder: "misc",
      variants: ["fall"],
    },
    [SoundName.PACIFY]: {
      volume: 0.5,
      folder: "misc",
      variants: ["pacify"],
    },
    [SoundName.BUTCHER]: {
      volume: 0.4,
      folder: "misc",
      variants: ["butcher"],
    },
    [SoundName.ERRAND]: {
      volume: 0.4,
      folder: "misc",
      variants: ["errand"],
    },
    [SoundName.BUILD_PLACE]: {
      volume: 0.4,
      folder: "misc",
      variants: ["build_place"],
    },
    [SoundName.THROW]: {
      volume: 0.4,
      folder: "misc",
      variants: ["throw"],
    },
    [SoundName.ROCK_IMPACT]: {
      volume: 0.5,
      folder: "misc",
      variants: ["rock_impact"],
    },
    [SoundName.DASH]: {
      volume: 0.4,
      folder: "misc",
      variants: ["dash"],
    },
    [SoundName.MINE]: {
      volume: 0.5,
      folder: "misc",
      variants: ["mine1", "mine2", "mine3", "mine4", "mine5", "mine6", "mine7"],
    },
    [SoundName.SWORD_SWING]: {
      volume: 0.5,
      folder: "misc",
      variants: ["sword_swing1", "sword_swing2", "sword_swing3"],
    },
    [SoundName.DAGGER_SWING]: {
      volume: 0.5,
      folder: "misc",
      variants: ["dagger_swing1", "dagger_swing2", "dagger_swing3"],
    },
    [SoundName.HIT]: {
      volume: 0.5,
      folder: "misc",
      variants: ["hit1", "hit2", "hit3", "hit4", "hit5", "hit6"],
    },
    [SoundName.DISSOLVE]: {
      volume: 0.3,
      folder: "misc",
      variants: ["dissolve1", "dissolve2", "dissolve3", "dissolve4"],
    },
    [SoundName.WOOD_BREAK]: {
      volume: 0.5,
      folder: "misc",
      variants: ["wood_break1", "wood_break2", "wood_break3"],
    },
    [SoundName.VASES_BREAK]: {
      volume: 0.5,
      folder: "misc",
      variants: ["vases_break1", "vases_break2", "vases_break3"],
    },
    [SoundName.RUIN_BREAK]: { volume: 0.35, folder: "misc" },
    [SoundName.FOOTSTEP]: {
      volume: 0.1,
      folder: "footsteps",
      variants: [
        "stepdirt1",
        "stepdirt2",
        "stepdirt3",
        "stepdirt4",
        "stepdirt5",
        "stepdirt6",
        "stepdirt7",
        "stepdirt8",
      ],
    },
    [SoundName.FOOTSTEP_GRASS]: {
      volume: 0.08,
      folder: "footsteps",
      variants: [
        "stepgrass1",
        "stepgrass2",
        "stepgrass3",
        "stepgrass4",
        "stepgrass5",
        "stepgrass6",
      ],
    },
    [SoundName.FOOTSTEP_STONE]: {
      volume: 0.07,
      folder: "footsteps",
      variants: [
        "stepstone1",
        "stepstone2",
        "stepstone3",
        "stepstone4",
        "stepstone5",
        "stepstone6",
      ],
    },
    [SoundName.FOOTSTEP_SNOW]: {
      volume: 0.07,
      folder: "footsteps",
      variants: ["stepsnow1", "stepsnow2", "stepsnow3", "stepsnow4"],
    },
    [SoundName.FOOTSTEP_WATER]: {
      volume: 0.06,
      folder: "footsteps",
      variants: [
        "stepwater1",
        "stepwater2",
        "stepwater3",
        "stepwater4",
        "stepwater5",
        "stepwater6",
        "stepwater7",
        "stepwater8",
      ],
    },
    [SoundName.JUMP]: {
      volume: 0.2,
      folder: "footsteps",
      variants: ["jump1", "jump2"],
    },
    [SoundName.LAND]: {
      volume: 0.2,
      folder: "footsteps",
    },
    [SoundName.GOBLIN_IDLE]: {
      volume: 0.7,
      folder: "creatures",
      variants: [
        "goblin_idle1",
        "goblin_idle2",
        "goblin_idle3",
        "goblin_idle4",
        "goblin_idle5",
        "goblin_idle6",
        "goblin_idle7",
        "goblin_idle8",
        "goblin_idle9",
        "goblin_idle10",
      ],
    },
    [SoundName.GOBLIN_SLASH]: {
      volume: 0.7,
      folder: "creatures",
      variants: [
        "goblin_slash1",
        "goblin_slash2",
        "goblin_slash3",
        "goblin_slash4",
        "goblin_slash5",
        "goblin_slash6",
        "goblin_slash7",
        "goblin_slash8",
      ],
    },
    [SoundName.SLASH]: {
      volume: 0.8,
      folder: "spells",
      variants: ["slash1", "slash2", "slash3"],
    },
    [SoundName.REVIVE]: {
      volume: 0.2,
      folder: "spells",
    },
    [SoundName.GAIN_MOMENTUM]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.REFLECT_DAMAGE]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.HEAL_PARTY]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.ILLUMINATE]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.GREASE]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.GRASP]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.ABSORB_LIFE]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.FIRE_WAVE]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.CATCH_SOUL]: {
      volume: 0.7,
      folder: "spells",
    },

    [SoundName.SHARD_CHARGE]: {
      volume: 0.6,
      folder: "spells",
    },
    [SoundName.SHARD_HOLD]: {
      volume: 0.4,
      folder: "spells",
    },
    [SoundName.SHARD_LAUNCH]: {
      volume: 0.7,
      folder: "spells",
      variants: ["shard_launch1", "shard_launch2", "shard_launch3"],
    },
    [SoundName.SHARD_HIT]: {
      volume: 0.7,
      folder: "spells",
      variants: ["shard_hit1", "shard_hit2", "shard_hit3"],
    },

    [SoundName.BLINK]: {
      volume: 0.6,
      folder: "spells",
    },
    [SoundName.FIRE_BREATH]: {
      volume: 0.6,
      folder: "spells",
      variants: ["breath_fire1", "breath_fire2", "breath_fire3"],
    },
    [SoundName.HURT_SHADOWS]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.FIZZLE]: {
      volume: 0.6,
      folder: "spells",
    },
    [SoundName.LIGHTNING_STRIKE]: {
      volume: 0.7,
      folder: "spells",
    },
    [SoundName.METEOR]: {
      volume: 0.4,
      folder: "spells",
    },
    [SoundName.SHIELD]: {
      volume: 0.7,
      folder: "spells",
    },

    [SoundName.ORC_IDLE]: {
      volume: 0.5,
      folder: "creatures",
      variants: ["orc_idle1"],
    },
    [SoundName.ORC_SLASH]: {
      volume: 0.5,
      folder: "creatures",
      variants: ["orc_slash1", "orc_slash2"],
    },
    [SoundName.TROLL_IDLE]: {
      volume: 0.5,
      folder: "creatures",
      variants: ["troll_idle1", "troll_idle2", "troll_idle3"],
    },
    [SoundName.TROLL_SLASH]: {
      volume: 0.5,
      folder: "creatures",
      variants: ["troll_slash1", "troll_slash2"],
    },
    [SoundName.SHADOW_WANDERER_IDLE]: {
      volume: 0.7,
      folder: "creatures",
      variants: ["shadow_wanderer_idle1"],
    },
    [SoundName.BLOODGEIST_HIT]: {
      volume: 0.6,
      folder: "creatures",
      variants: [
        "bloodgeist_hit1",
        "bloodgeist_hit2",
        "bloodgeist_hit3",
        "bloodgeist_hit4",
        "bloodgeist_hit5",
        "bloodgeist_hit6",
      ],
    },
    [SoundName.MAGE_HIT]: {
      volume: 0.6,
      folder: "creatures",
      variants: [
        "mage_hit1",
        "mage_hit2",
        "mage_hit3",
        "mage_hit4",
        "mage_hit5",
        "mage_hit6",
      ],
    },
    [SoundName.BEAR_IDLE]: {
      volume: 0.5,
      folder: "animals",
    },
    [SoundName.BEAR_SLASH]: {
      volume: 0.5,
      folder: "animals",
    },
    [SoundName.BOAR_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["boar_idle1", "boar_idle2"],
    },
    [SoundName.BOAR_SLASH]: {
      volume: 0.5,
      folder: "animals",
    },
    [SoundName.WOLF_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["wolf_idle1", "wolf_idle2"],
    },
    [SoundName.WOLF_SLASH]: {
      volume: 0.5,
      folder: "animals",
    },
    [SoundName.WOLF_WARNING]: {
      volume: 0.5,
      folder: "animals",
      variants: ["wolf_warning1", "wolf_warning2"],
    },
    [SoundName.CHICKEN_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: [
        "chicken_idle1",
        "chicken_idle2",
        "chicken_idle3",
        "chicken_idle4",
      ],
    },
    [SoundName.COW_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["cow_idle1", "cow_idle2", "cow_idle3", "cow_idle4"],
    },
    [SoundName.GOAT_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: [
        "goat_idle1",
        "goat_idle2",
        "goat_idle3",
        "goat_idle4",
        "goat_idle5",
      ],
    },
    [SoundName.DEER_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["deer_idle1", "deer_idle2"],
    },
    [SoundName.DUCK_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["duck_idle1", "duck_idle2", "duck_idle3", "duck_idle4"],
    },
    [SoundName.DOG_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["dog_idle1", "dog_idle2", "dog_idle3", "dog_idle4"],
    },
    [SoundName.GOOSE_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["goose_idle1", "goose_idle2", "goose_idle3"],
    },
    [SoundName.GROUSE_IDLE]: {
      volume: 0.5,
      folder: "animals",
      variants: ["grouse_idle1", "grouse_idle2"],
    },
    [SoundName.ACHIEVEMENT]: { volume: 0.6, folder: "misc" },
    [SoundName.COLLECT]: { volume: 0.6, folder: "misc" },
    [SoundName.LOSE]: { volume: 0.35, folder: "misc" },
    [SoundName.RIVER]: { volume: 0.8, folder: "water" },
    [SoundName.LAKE]: { volume: 0.8, folder: "water" },
    [SoundName.WATERFALL]: { volume: 0.8, folder: "water" },
    [SoundName.INVENTORY_OPEN]: {
      volume: 0.45,
      folder: "misc",
      exclusive: true,
    },
    [SoundName.INVENTORY_CLOSE]: {
      volume: 0.45,
      folder: "misc",
      exclusive: true,
      stops: [SoundName.INVENTORY_OPEN],
    },
    [SoundName.TRAP]: {
      volume: 0.15,
      folder: "misc",
      variants: ["trap1", "trap2", "trap3"],
    },
    [SoundName.CHEST_OPEN]: { volume: 0.65, folder: "misc", exclusive: true },
    [SoundName.CHEST_CLOSE]: {
      volume: 0.4,
      folder: "misc",
      exclusive: true,
      stops: [SoundName.CHEST_OPEN],
    },
    [SoundName.DOOR]: { volume: 0.6, folder: "misc" },
    [SoundName.DRINK]: { volume: 0.6, folder: "misc" },
    [SoundName.EQUIP]: { volume: 0.1, folder: "misc" },
    [SoundName.GRAB]: { volume: 0.05, folder: "misc" },
    [SoundName.PICKUP]: { volume: 0.5, folder: "misc", variants: ["pop"] },
    [SoundName.FIRE]: { volume: 0.05, folder: "misc" },
    [SoundName.PEOPLE]: {
      volume: 0.6,
      folder: "ambience",
      variants: ["people1"],
    },
  },

  music: {
    [MusicName.SWEET_VILLAGE]: { volume: 0.5 },
    [MusicName.BRAIDED_LIGHTS]: { volume: 0.5 },
    [MusicName.AFTER_RAIN]: { volume: 0.5 },
    [MusicName.INTO_THE_MIST]: { volume: 0.5 },
    [MusicName.AT_DAYBREAK]: { volume: 0.5 },
    [MusicName.THE_DEPTHS]: { volume: 0.5 },
    [MusicName.DRUMS_IN_THE_DEEP]: { volume: 0.5 },
  },

  ambience: {
    [AmbienceName.RAIN]: { volume: 0.75 },
    [AmbienceName.STORM]: {
      volume: 0.75,
      variants: ["storm1", "storm2"],
    },
    [AmbienceName.BIRDS]: {
      volume: 0.005,
      variants: ["birds1", "birds2", "birds3"],
    },
    [AmbienceName.CANALS]: { volume: 1.2 },
    [AmbienceName.FOG]: { volume: 1.2 },
    [AmbienceName.SWAMP]: { volume: 1 },
    [AmbienceName.MOUNTAIN_PEAK]: { volume: 1 },
  },

  boss: {
    [BossThemeName.WOODLAND]: {
      intro: "boss_woodland_intro",
      loop: "boss_woodland_loop",
      outro: "boss_woodland_outro",
      bpm: 155,
      volume: 0.3,
    },
  } satisfies Record<BossThemeName, BossThemeConfig>,
};
