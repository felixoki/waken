export enum Event {
  /** World */
  WORLD_TIME = "world_time",
  WORLD_PHASE = "world_phase",
  WORLD_WEATHER = "world_weather",
  WORLD_LIGHTNING = "world_lightning",
  WORLD_SAVED = "world_saved",
  PING = "ping",
  ERRAND_FINISH = "errand_finish",

  /** Player */
  PLAYER_CREATE = "player_create",
  PLAYER_CREATE_LOCAL = "player_create_local",
  PLAYER_CREATE_OTHERS = "player_create_others",
  PLAYER_INPUT = "player_input",
  PLAYER_LEAVE = "player_leave",
  PLAYER_NAMES = "player_names",
  PLAYER_TRANSITION = "player_transition",
  PLAYER_TRANSITION_DENIED = "player_transition_denied",
  PLAYER_AUTHORITY = "player_authority",
  PLAYER_VISIBILITY = "player_visibility",
  PLAYER_HURT = "player_hurt",
  PLAYER_DEATH = "player_death",
  PLAYER_REVIVE = "player_revive",
  PLAYER_FALL = "player_fall",
  PLAYER_HEALTH = "player_health",
  PLAYER_HEALTH_SYNC = "player_health_sync",
  PLAYER_MAX_HEALTH = "player_max_health",
  PLAYER_MANA = "player_mana",
  PLAYER_REAP = "player_reap",
  PLAYER_MAX_MANA = "player_max_mana",
  PLAYER_MAP = "player_map",
  PLAYER_INVENTORY_WIPE = "player_inventory_wipe",

  /** Entity */
  ENTITY_CREATE = "entity_create",
  ENTITY_CREATE_ALL = "entity_create_all",
  ENTITY_DESTROY = "entity_destroy",
  ENTITY_DESPAWN = "entity_despawn",
  ENTITY_INPUT = "entity_input",
  ENTITY_PICKUP = "entity_pickup",
  ENTITY_PICKED = "entity_picked",
  ENTITY_HURT = "entity_hurt",
  ENTITY_HEAL = "entity_heal",
  ENTITY_CAST = "entity_cast",
  ENTITY_SPOTTED_PLAYER = "entity_spotted_player",
  ENTITY_FLEE = "entity_flee",
  EXTRACT_MATERIAL = "extract_material",
  ENTITY_DIALOGUE_ITERATE = "entity_dialogue_iterate",
  ENTITY_DIALOGUE_RESPONSE = "entity_dialogue_response",
  ENTITY_DIALOGUE_START = "entity_dialogue_start",
  ENTITY_DIALOGUE_END = "entity_dialogue_end",
  ENTITY_DIALOGUE_CHOICE = "entity_dialogue_choice",
  ENTITY_LOCK = "entity_lock",
  VILLAIN_ENCOUNTER = "villain_encounter",
  CUTSCENE_START = "cutscene_start",
  CUTSCENE_READY = "cutscene_ready",
  CUTSCENE_END = "cutscene_end",
  ENTITY_UNLOCK = "entity_unlock",
  ENTITY_TOGGLE = "entity_toggle",
  ENTITY_PLANT = "entity_plant",
  ENTITY_HARVEST = "entity_harvest",
  ENTITY_WATER = "entity_water",
  ENTITY_GROW = "entity_grow",
  ENTITY_WITHER = "entity_wither",
  ENTITY_PACIFIED = "entity_pacified",
  ENTITY_RESISTED = "entity_resisted",
  ENTITY_CAPTURE = "entity_capture",
  ENTITY_FEED = "entity_feed",
  ENTITY_FOLLOW = "entity_follow",
  ENTITY_MATURE = "entity_mature",
  ENTITY_LAY = "entity_lay",
  ENTITY_MILK = "entity_milk",
  ENTITY_SHEAR = "entity_shear",
  ENTITY_BUTCHER = "entity_butcher",
  ENTITY_FISH = "entity:fish",
  FISHING_WEIGH = "fishing:weigh",
  FISHING_PHASE = "fishing:phase",
  FISHING_MINIGAME_START = "fishing:minigame_start",
  FISHING_MINIGAME_UPDATE = "fishing:minigame_update",
  FISHING_MINIGAME_END = "fishing:minigame_end",
  ENTITY_OVERLAP = "entity_overlap",
  TEXTURE_SPAWN = "texture_spawn",

  /** Item */
  ITEM_HAND_OVER = "item_hand_over",
  ITEM_CONSUME = "item_consume",
  ITEM_SOLIDIFY = "item_solidify",
  ITEM_DROP = "item_drop",
  ITEM_COURIER = "item_courier",

  /** Inventory & Hotbar */
  INVENTORY_UPDATE = "inventory_update",
  HOTBAR_UPDATE = "hotbar_update",
  HOTBAR_SELECT = "hotbar_select",
  SLOT_MOVE = "slot:move",
  INVENTORY_SYNC = "inventory:sync",
  INVENTORY_SORT = "inventory:sort",
  HOTBAR_SYNC = "hotbar:sync",
  ROBE_SYNC = "robe:sync",
  PLAYER_ROBE = "player_robe",
  SPELLBOOK_SYNC = "spellbook:sync",
  SEEDS_SELECT = "seeds_select",

  /** Building */
  BUILD_SELECT = "build_select",
  BUILD_PLACE = "build_place",
  BUILD_DESTROY = "build_destroy",

  /** Economy */
  ECONOMY_UPDATE = "economy_update",
  ECONOMY_UPGRADE = "economy_upgrade",
  ECONOMY_IMPROVE = "economy_improve",
  IMPROVEMENTS_OPEN = "improvements_open",

  /** Crafter */
  CRAFTER_OPEN = "crafter_open",
  CRAFTER_CRAFT = "crafter_craft",
  STORE_SYNC = "store_sync",

  /** Entities (UI) */
  ENTITIES_UPDATE = "entities_update",
  ENTITIES_MOVE = "entities_move",
  NOTES_UPDATE = "notes_update",
  NOTES_MOVE = "notes_move",
  BOSS_UPDATE = "boss_update",
  DAMAGE_NUMBER = "damage_number",
  CAMERA_VIEW = "camera_view",

  /** Sleep */
  PLAYER_SLEEP = "player_sleep",
  PLAYER_SLEEP_REQUEST = "player_sleep_request",
  PLAYER_SLEEP_DENIED = "player_sleep_denied",
  PLAYER_WAKE = "player_wake",
  PLAYER_WAKE_REQUEST = "player_wake_request",

  /** Chunk */
  CHUNK_DEACTIVATE = "chunk_deactivate",

  /** Party */
  PARTY_CREATE = "party_create",
  PARTY_CREATE_REQUEST = "party_create_request",
  PARTY_JOIN = "party_join",
  PARTY_JOIN_REQUEST = "party_join_request",
  PARTY_LEAVE = "party_leave",
  PARTY_LEAVE_REQUEST = "party_leave_request",
  PARTY_UPDATE = "party_update",
  PARTY_START = "party_start",
  PARTY_START_REQUEST = "party_start_request",
  PARTY_START_LOADING = "party_start_loading",
  PARTY_START_READY = "party_start_ready",
  PARTY_LIST = "party_list",
  PARTY_WIPE = "party_wipe",

  /** Sublevel */
  SUBLEVEL_START_LOADING = "sublevel_start_loading",
  SUBLEVEL_START = "sublevel_start",

  /** Combat */
  HIT = "hit",

  /** Effects */
  EFFECT_APPLY = "effect_apply",
  EFFECT_REMOVE = "effect_remove",

  /** Camera */
  CAMERA_FOLLOW = "camera_follow",

  /** Spells */
  PLAYER_CAST = "player_cast",
  SPELL_LEARN = "spell_learn",
  SPELL_LEARN_CONFIRM = "spell_learn_confirm",
  SPELLS_SYNC = "spells_sync",
  STORY_NEWS = "story_news",
  SPELL_EQUIP = "spell_equip",

  /** Storage */
  STORAGE_OPEN = "storage:open",
  STORAGE_CLOSE = "storage:close",
  STORAGE_TAKE_ALL = "storage:take_all",
  STORAGE_SYNC = "storage:sync",
  STORAGE_CONFIRM = "storage:confirm",
  STORAGE_UPDATE = "storage:update",

  /** UI */
  UI_TOGGLE = "ui_toggle",
  MENU_TOGGLE = "menu_toggle",
  TOOLTIP_TOGGLE = "tooltip_toggle",
  TRANSFORM_TOGGLE = "transform_toggle",
  VOLUME_SET = "volume_set",
  BINDINGS_SET = "bindings_set",
  SOUND_PLAY = "sound_play",
  INPUT_MUTE = "input_mute",

  /** Transitions */
  FADE_OUT = "fade_out",
  FADE_OUT_DONE = "fade_out_done",
  FADE_IN = "fade_in",
  LOCATION = "location",
  NOTIFY = "notify",
  CHART = "chart",
  MAP_READY = "map_ready",

  /** Schedules */
  ENTITY_ARRIVE = "entity_arrive",
  ENTITY_LEAVE = "entity_leave",
  ENTITY_ANIMATE = "entity_animate",
  ENTITY_RUN = "entity_run",
  ENTITY_RESTLESS = "entity_restless",

  /** Dev */
  DEV_COMMAND = "dev_command",
  DEV_OUTPUT = "dev_output",
  DEV_FREECAST = "dev_freecast",
  DEV_CONSOLE = "dev_console",
}
