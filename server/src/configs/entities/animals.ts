import {
  BehaviorName,
  ComponentName,
  DamageType,
  Direction,
  EffectName,
  EntityDefinition,
  EntityName,
  Rarity,
  StateName,
  WeaponName,
  SoundName,
} from "../../types";
import { DAY, MEATS } from "../../globals";

export const animals: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.BEAR]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 300,
    speed: 1.1,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BEAR_PELT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.BEAR_FAT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 18,
          offsetX: 20,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.BEAR_IDLE, interval: [4000, 9000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.WARNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 40 },
        range: 45,
        sound: SoundName.BEAR_SLASH,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      {
        name: BehaviorName.ATTACK,
        config: {
          standoff: { warn: 140, charge: 70, patience: 2000, leave: 300 },
        },
      },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.BELLAN]: {
    facing: Direction.DOWN,
    metadata: { displayName: "Bellan", rarity: Rarity.LEGENDARY },
    moving: [],
    maxHealth: 600,
    speed: 1.1,
    scale: 1.15,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BELLAN_PELT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.BEAR_FAT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 18,
          offsetX: 20,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.BEAR_IDLE, interval: [4000, 9000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.WARNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 60 },
        range: 45,
        sound: SoundName.BEAR_SLASH,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      {
        name: BehaviorName.ATTACK,
        config: {
          standoff: { warn: 140, charge: 70, patience: 2000, leave: 300 },
        },
      },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.WOLF1]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 75,
    speed: 1.3,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WOLF_PELT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.WOLF_FANG,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 18,
          offsetX: 20,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.WOLF_IDLE, interval: [4000, 9000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.WARNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 16 },
        range: 35,
        sound: SoundName.WOLF_SLASH,
      },
      {
        state: StateName.WARNING,
        sound: SoundName.WOLF_WARNING,
        range: 200,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.WOLF2]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 135,
    speed: 1.25,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WOLF_PELT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.WOLF_FANG,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 18,
          offsetX: 20,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.WOLF_IDLE, interval: [4000, 9000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.WARNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 27 },
        range: 40,
        sound: SoundName.WOLF_SLASH,
      },
      {
        state: StateName.WARNING,
        sound: SoundName.WOLF_WARNING,
        range: 200,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.WOLF3]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 270,
    speed: 1.2,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WOLF_PELT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.WOLF_FANG,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 18,
          offsetX: 20,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.WOLF_IDLE, interval: [4000, 9000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.WARNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 43 },
        range: 45,
        sound: SoundName.WOLF_SLASH,
      },
      {
        state: StateName.WARNING,
        sound: SoundName.WOLF_WARNING,
        range: 200,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.BOAR]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 80,
    speed: 1.15,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.GAME_MEAT,
              quantity: 1,
              stackable: true,
              chance: 0.9,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 10,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.BOAR_IDLE, interval: [4000, 9000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 15 },
        range: 40,
        sound: SoundName.BOAR_SLASH,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.IBEX]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 70,
    speed: 1.3,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.IBEX_HORN,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 20,
          height: 12,
          offsetX: 30,
          offsetY: 50,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.GOAT_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.SLASHING,
      StateName.JUMPING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PHYSICAL, amount: 15 },
        range: 40,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: {
          radius: 120,
          scan: { interval: 2000 },
          idle: { range: [3000, 8000] },
          vision: 200,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.FLEE, config: { chance: 0.6 } },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.DRAKE]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 20,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 6,
          offsetX: 12,
          offsetY: 14,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.DUCK_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
    ],
  },
  [EntityName.DUCK]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 20,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 6,
          offsetX: 12,
          offsetY: 14,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.DUCK_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
    ],
  },
  [EntityName.FOX]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 40,
    speed: 1.45,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.FOX_PELT,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.RUNNING],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
      {
        name: BehaviorName.FLEE,
      },
    ],
  },
  [EntityName.OTTER]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 40,
    speed: 1.45,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.OTTER_PELT,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
            {
              name: EntityName.TENCH,
              quantity: 1,
              stackable: false,
              chance: 0.25,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 20,
          height: 10,
          offsetX: 22,
          offsetY: 36,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.RUNNING],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
      {
        name: BehaviorName.FLEE,
      },
    ],
  },
  [EntityName.HARE]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 30,
    speed: 1.45,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.HARE_FOOT,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.RUNNING],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
      {
        name: BehaviorName.FLEE,
      },
    ],
  },
  [EntityName.GROUSE]: {
    facing: Direction.DOWN,
    flight: SoundName.GROUSE_FLIGHT,
    moving: [],
    maxHealth: 25,
    speed: 1.15,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.FEATHER,
              quantity: 1,
              stackable: false,
              chance: 0.05,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.GROUSE_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.FLYING],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
      {
        name: BehaviorName.FLEE,
        config: { flying: true },
      },
    ],
  },
  [EntityName.DEER]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 35,
    speed: 1.4,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.GAME_MEAT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.DEER_HIDE,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.DEER_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.RUNNING],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
      {
        name: BehaviorName.FLEE,
      },
    ],
  },
  [EntityName.STAG]: {
    facing: Direction.DOWN,
    metadata: { displayName: "Stag", rarity: Rarity.RARE },
    moving: [],
    maxHealth: 70,
    speed: 1.4,
    scale: 1.15,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.GAME_MEAT,
              quantity: 3,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.DEER_HIDE,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 20,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.DEER_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.RUNNING],
    behaviors: [
      {
        name: BehaviorName.WANDER,
        config: { radius: 80, idle: { range: [6000, 12000] } },
      },
      {
        name: BehaviorName.FLEE,
      },
    ],
  },
  [EntityName.DOG]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 30,
    speed: 1.2,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.DOG_IDLE, interval: [8000, 18000] },
      },
      {
        name: ComponentName.FEEDABLE,
        config: { foods: MEATS, duration: 60000, follows: true },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      { name: BehaviorName.FOLLOW },
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.GOOSE]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 20,
    speed: 0.85,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.POULTRY,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.GOOSE_DOWN,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.GOOSE_IDLE, interval: [5000, 12000] },
      },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.GOOSE },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.WHEAT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BREEDABLE,
        config: {
          child: EntityName.GOSLING,
          cooldown: 300000,
          range: 96,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.GOSLING]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 10,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.GOOSE, duration: 120000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 6,
          offsetX: 11,
          offsetY: 20,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.GOOSE_IDLE,
          interval: [5000, 12000],
          rate: 1.4,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 48, idle: { range: [8000, 16000] } },
      },
    ],
  },
  [EntityName.PIG]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 40,
    speed: 0.7,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.PORK,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.PIG },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.HAZELNUT, EntityName.CARROT],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BREEDABLE,
        config: {
          child: EntityName.PIGLET,
          cooldown: 300000,
          range: 96,
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 20,
          height: 8,
          offsetX: 6,
          offsetY: 18,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.BOAR_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.PIGLET]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 15,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.PIG, duration: 120000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 6,
          offsetX: 10,
          offsetY: 20,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.BOAR_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 48, idle: { range: [8000, 16000] } },
      },
    ],
  },
  [EntityName.COW]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 60,
    speed: 0.6,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BEEF,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.BALE,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.COW },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.CARROT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BREEDABLE,
        config: {
          child: EntityName.CALF,
          cooldown: 300000,
          range: 96,
          sire: EntityName.BULL,
        },
      },
      {
        name: ComponentName.MILKABLE,
        config: { milk: EntityName.MILK, cooldown: 2 * DAY },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 28,
          height: 12,
          offsetX: 18,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.COW_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.CALF]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 30,
    speed: 0.6,
    scale: 0.7,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.COW, duration: 30000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 20,
          height: 10,
          offsetX: 22,
          offsetY: 34,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.COW_IDLE,
          interval: [5000, 12000],
          rate: 1.25,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.BULL]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 60,
    speed: 0.6,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BEEF,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.BALE,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.BULL },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.CARROT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 28,
          height: 12,
          offsetX: 18,
          offsetY: 32,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.COW_IDLE,
          interval: [5000, 12000],
          rate: 0.85,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.GOAT]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 30,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.GOAT },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.CARROT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BREEDABLE,
        config: {
          child: EntityName.GOATLING,
          cooldown: 300000,
          range: 96,
        },
      },
      {
        name: ComponentName.MILKABLE,
        config: { milk: EntityName.MILK, cooldown: 2 * DAY },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.GOAT_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.GOATLING]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 15,
    speed: 0.75,
    scale: 0.7,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.GOAT, duration: 30000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 8,
          offsetX: 10,
          offsetY: 14,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.GOAT_IDLE,
          interval: [5000, 12000],
          rate: 1.25,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.SHEEP]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 30,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WOOL,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.SHEEP },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.CARROT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BREEDABLE,
        config: {
          child: EntityName.LAMB,
          cooldown: 300000,
          range: 96,
        },
      },
      {
        name: ComponentName.MILKABLE,
        config: { milk: EntityName.MILK, cooldown: 2 * DAY },
      },
      {
        name: ComponentName.SHEARABLE,
        config: { wool: EntityName.WOOL, quantity: 3, cooldown: 3 * DAY },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 10,
          offsetX: 10,
          offsetY: 12,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.SHEEP_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.LAMB]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 15,
    speed: 0.75,
    scale: 0.7,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.SHEEP, duration: 30000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 8,
          offsetX: 10,
          offsetY: 14,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.SHEEP_IDLE,
          interval: [5000, 12000],
          rate: 1.3,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 60, idle: { range: [10000, 20000] } },
      },
    ],
  },
  [EntityName.HERON]: {
    wades: true,
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 240,
    speed: 0.85,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.HERON_BEAK,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.PLUME,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
            {
              name: EntityName.PIKE,
              quantity: 1,
              stackable: false,
              chance: 0.25,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 18,
          offsetX: 28,
          offsetY: 26,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.HERON_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 90 },
        range: 45,
        sound: SoundName.HERON_SLASH,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.CHICKEN]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 20,
    speed: 0.85,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.POULTRY,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.CHICKEN_IDLE, interval: [5000, 12000] },
      },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.CHICKEN },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.CARROT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.LAYABLE,
        config: { egg: EntityName.EGG, cooldown: 30000, range: 128 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 8,
          offsetX: 10,
          offsetY: 16,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 48, idle: { range: [8000, 16000] } },
      },
    ],
  },
  [EntityName.ROOSTER]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 25,
    speed: 0.85,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.POULTRY,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      { name: ComponentName.BUTCHERABLE },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.CHICKEN_IDLE, interval: [5000, 12000] },
      },
      {
        name: ComponentName.CAPTURABLE,
        config: { soul: EntityName.ROOSTER },
      },
      {
        name: ComponentName.FEEDABLE,
        config: {
          foods: [EntityName.CARROT, EntityName.CABBAGE],
          duration: 60000,
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 8,
          offsetX: 10,
          offsetY: 16,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 48, idle: { range: [8000, 16000] } },
      },
    ],
  },
  [EntityName.CHICK]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 8,
    speed: 0.75,
    components: [
      { name: ComponentName.ANIMATION },
      { name: ComponentName.DAMAGEABLE },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.CHICKEN, duration: 120000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 6,
          height: 5,
          offsetX: 5,
          offsetY: 9,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.CHICKEN_IDLE,
          interval: [5000, 12000],
          rate: 1.6,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 32, idle: { range: [6000, 12000] } },
      },
    ],
  },
  [EntityName.EGG]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 1,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.MATURABLE,
        config: { adult: EntityName.CHICK, duration: 60000 },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 6,
          height: 5,
          offsetX: 5,
          offsetY: 9,
          pushable: false,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [StateName.IDLE],
    behaviors: [],
    metadata: {
      displayName: "Egg",
      description: "A fresh hen's egg, collected before it could hatch.",
      stackable: true,
      icon: { spritesheet: "items", row: 39, col: 23 },
      weight: 0.06,
    },
  },
  [EntityName.RAT]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 40,
    speed: 1.1,
    scale: 0.50,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.RAT_CLAWS,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 10,
          offsetX: 58,
          offsetY: 60,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.RAT_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.SLASHING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PIERCING, amount: 8 },
        effects: [[EffectName.POISONED, 6000, 0.25]],
        range: 30,
        sound: SoundName.RAT_SLASH,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 2500 },
          idle: { duration: 1500 },
          vision: 200,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
};
