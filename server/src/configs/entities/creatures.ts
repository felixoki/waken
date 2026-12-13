import {
  BehaviorName,
  ComponentName,
  Direction,
  EntityDefinition,
  EntityName,
  ProjectileName,
  Rarity,
  SpellName,
  StateName,
  WeaponName,
  SoundName,
} from "../../types";
import { DamageType } from "../../types/damage.js";

export const creatures: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.ORC1]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 150,
    speed: 1.1,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.QUARTZ1,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.IRON1,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
          ],
          weaknesses: [DamageType.BURNING],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 16,
          offsetX: 24,
          offsetY: 24,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.ORC_IDLE, interval: [5000, 12000] },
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
        damage: { type: DamageType.PIERCING, amount: 30 },
        range: 40,
        sound: SoundName.ORC_SLASH,
        swing: SoundName.SWORD_SWING,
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
  [EntityName.ORC2]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 280,
    speed: 1.05,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.QUARTZ1,
              quantity: 4,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.IRON1,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.SOULSTONE,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
          ],
          weaknesses: [DamageType.BURNING],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 16,
          offsetX: 24,
          offsetY: 24,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.ORC_IDLE, interval: [5000, 12000] },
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
        damage: { type: DamageType.PIERCING, amount: 50 },
        range: 40,
        sound: SoundName.ORC_SLASH,
        swing: SoundName.SWORD_SWING,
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
  [EntityName.ORC3]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 900,
    speed: 1.0,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.QUARTZ1,
              quantity: 10,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.IRON1,
              quantity: 6,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.SOULSTONE,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
          ],
          weaknesses: [DamageType.BURNING],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 14,
          height: 18,
          offsetX: 23,
          offsetY: 23,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.ORC_IDLE, interval: [5000, 12000] },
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
        damage: { type: DamageType.PIERCING, amount: 90 },
        range: 44,
        sound: SoundName.ORC_SLASH,
        swing: SoundName.SWORD_SWING,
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
  [EntityName.GOBLIN1]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 60,
    speed: 1.2,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.QUARTZ1,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
            {
              name: EntityName.BONE,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
          ],
          resistances: [DamageType.COLD],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 28,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.GOBLIN_IDLE, interval: [4000, 9000] },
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
        damage: { type: DamageType.PIERCING, amount: 12 },
        range: 40,
        sound: SoundName.GOBLIN_SLASH,
        swing: SoundName.DAGGER_SWING,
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
  [EntityName.GOBLIN2]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 120,
    speed: 1.1,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.QUARTZ1,
              quantity: 1,
              stackable: true,
              chance: 0.8,
            },
            {
              name: EntityName.BONE,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.MILK,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
            {
              name: EntityName.LUMP_OF_SUGAR,
              quantity: 1,
              stackable: false,
              chance: 0.05,
            },
          ],
          resistances: [DamageType.COLD],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 28,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.GOBLIN_IDLE, interval: [4000, 9000] },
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
        damage: { type: DamageType.PIERCING, amount: 24 },
        range: 40,
        sound: SoundName.GOBLIN_SLASH,
        swing: SoundName.DAGGER_SWING,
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
  [EntityName.TROLL]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 340,
    speed: 1.05,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.TROLL_SCALES,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.PERCH,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.AMULET1,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
            {
              name: EntityName.FISHING_HOOK,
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
          width: 16,
          height: 20,
          offsetX: 32,
          offsetY: 30,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.TROLL_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.SLASHING,
      StateName.THROWING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PHYSICAL, amount: 45 },
        range: 40,
        sound: SoundName.TROLL_SLASH,
      },
      {
        state: StateName.THROWING,
        range: 200,
        minRange: 50,
        cooldown: 4000,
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
  [EntityName.ANCIENT_TROLL]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 900,
    speed: 1.05,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.ANCIENT_TROLL_HEART,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.TROLL_SCALES,
              quantity: 3,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.IRON1,
              quantity: 4,
              stackable: true,
              chance: 0.5,
            },
            {
              name: EntityName.SOULSTONE,
              quantity: 1,
              stackable: true,
              chance: 0.5,
            },
            {
              name: EntityName.AMULET2,
              quantity: 1,
              stackable: false,
              chance: 0.05,
            },
            {
              name: EntityName.RING2,
              quantity: 1,
              stackable: false,
              chance: 0.05,
            },
            {
              name: EntityName.BOOTS1,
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
          width: 16,
          height: 20,
          offsetX: 32,
          offsetY: 30,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.TROLL_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.SLASHING,
      StateName.THROWING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PHYSICAL, amount: 80 },
        range: 40,
        sound: SoundName.TROLL_SLASH,
      },
      {
        state: StateName.THROWING,
        damage: { type: DamageType.PHYSICAL, amount: 110 },
        range: 200,
        minRange: 50,
        cooldown: 4000,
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
  [EntityName.SHADOW_WANDERER]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 250,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WANDERERS_CLOTH,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.SPELL_PAGE_HURT_SHADOWS,
              quantity: 1,
              stackable: false,
              chance: 0.75,
            },
            {
              name: EntityName.RING1,
              quantity: 1,
              stackable: true,
              chance: 0.75,
            },
            {
              name: EntityName.NECKLACE1,
              quantity: 1,
              stackable: false,
              chance: 0.05,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.CAPTURABLE,
        config: {
          soul: EntityName.SHADOW_WANDERER,
          threshold: 0.3,
          solidifiable: false,
        },
      },
      {
        name: ComponentName.AURA,
        config: {
          tints: [0x0a0f20, 0x0f1530, 0x151e45, 0x1a2555, 0x202e6a],
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 22,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.SHADOW_WANDERER_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.DASHING,
      StateName.CASTING,
    ],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.HURT_SHADOWS,
        range: 150,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 500 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      {
        name: BehaviorName.DEFEND,
        config: {
          vision: 300,
          fov: Math.PI * 2,
        },
      },
    ],
    metadata: {
      displayName: "Shadow wanderer",
    },
  },
  [EntityName.GRANDMOTHER]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 600,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.OLD_FRAME,
              quantity: 1,
              stackable: false,
              chance: 1,
            },
            {
              name: EntityName.WANDERERS_CLOTH,
              quantity: 4,
              stackable: true,
              chance: 1,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.AURA,
        config: {
          tints: [0x1c1826, 0x2a2438, 0x3a324c, 0x4a4060, 0x5c5274],
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 22,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.SHADOW_WANDERER_IDLE, interval: [5000, 12000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.DASHING,
      StateName.CASTING,
    ],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.HURT_SHADOWS,
        range: 150,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 500 },
          idle: { duration: 1000 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      {
        name: BehaviorName.DEFEND,
        config: {
          vision: 300,
          fov: Math.PI * 2,
        },
      },
    ],
    metadata: {
      displayName: "Faded wanderer",
      rarity: Rarity.LEGENDARY,
    },
  },
  [EntityName.BLOODGEIST1]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 100,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WANDERERS_CLOTH,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.SPELL_PAGE_GREASE,
              quantity: 1,
              stackable: false,
              chance: 0.75,
            },
            {
              name: EntityName.SPELL_PAGE_DARK_WAVE,
              quantity: 1,
              stackable: false,
              chance: 0.25,
            },
            {
              name: EntityName.WOOL_SOCK,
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
          width: 10,
          height: 10,
          offsetX: 11,
          offsetY: 17,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.CASTING],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.SHIELD,
        range: 200,
        cooldown: 14000,
        windup: 450,
        sound: SoundName.BLOODGEIST_HIT,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.DARK_WAVE,
        range: 55,
        cooldown: 3000,
        windup: 450,
        sound: SoundName.BLOODGEIST_HIT,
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
      { name: BehaviorName.ATTACK, config: { spacing: 50, recovery: 1500 } },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.APPRENTICE]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 45,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BREAD,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.WANDERERS_CLOTH,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
            {
              name: EntityName.SPELL_PAGE_HEAL_PARTY,
              quantity: 1,
              stackable: false,
              chance: 0.15,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 10,
          offsetX: 11,
          offsetY: 17,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.CASTING],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.SHIELD,
        range: 260,
        opener: true,
        windup: 300,
        sound: SoundName.BLOODGEIST_HIT,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.HEAL_PARTY,
        range: 220,
        cooldown: 9000,
        mend: true,
        windup: 450,
        sound: SoundName.BLOODGEIST_HIT,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 2000 },
          idle: { duration: 1500 },
          vision: 260,
          fov: Math.PI * 2,
        },
      },
      {
        name: BehaviorName.ATTACK,
        config: { spacing: 150, recovery: 2000, evasive: true },
      },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.MAGE]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 600,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WANDERERS_GIFT,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.AMULET2,
              quantity: 1,
              stackable: false,
              chance: 1,
            },
            {
              name: EntityName.SPELL_PAGE_HYPNIC_JERK,
              quantity: 1,
              stackable: false,
              chance: 1,
            },
            {
              name: EntityName.SPELL_PAGE_REFLECT_DAMAGE,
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
          width: 12,
          height: 16,
          offsetX: 24,
          offsetY: 24,
          pushable: false,
        },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.CASTING,
    ],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.REFLECT_DAMAGE,
        range: 320,
        opener: true,
        windup: 300,
        sound: SoundName.MAGE_HIT,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.DARK_WAVE,
        damage: { type: DamageType.COLD, amount: 40 },
        range: 70,
        cooldown: 2500,
        windup: 400,
        sound: SoundName.MAGE_HIT,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.HYPNIC_JERK,
        range: 110,
        cooldown: 7000,
        windup: 600,
        sound: SoundName.MAGE_HIT,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 2000 },
          idle: { duration: 1500 },
          vision: 320,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK, config: { spacing: 50, recovery: 1200 } },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.BLADE]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 600,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WANDERERS_CLOTH,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.WANDERERS_GIFT,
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
          width: 12,
          height: 16,
          offsetX: 24,
          offsetY: 24,
          pushable: false,
        },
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
        damage: { type: DamageType.PIERCING, amount: 35 },
        range: 40,
        windup: 250,
        sound: SoundName.MAGE_HIT,
        swing: SoundName.SWORD_SWING,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 1500 },
          idle: { duration: 1500 },
          vision: 320,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK, config: { recovery: 500 } },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.HEXGEIST]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 220,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.WANDERERS_CLOTH,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.SPELL_PAGE_LIGHTNING_STRIKE,
              quantity: 1,
              stackable: false,
              chance: 0.5,
            },
            {
              name: EntityName.SPELL_PAGE_SUNDER,
              quantity: 1,
              stackable: false,
              chance: 0.25,
            },
            {
              name: EntityName.WINTER_COAT,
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
          width: 10,
          height: 10,
          offsetX: 11,
          offsetY: 19,
          pushable: false,
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.CASTING],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.DARK_WAVE,
        damage: { type: DamageType.COLD, amount: 25 },
        range: 55,
        cooldown: 3500,
        windup: 450,
        sound: SoundName.BLOODGEIST_HIT,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.SUNDER,
        damage: { type: DamageType.PHYSICAL, amount: 40 },
        range: 100,
        cooldown: 9000,
        windup: 650,
        sound: SoundName.BLOODGEIST_HIT,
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
      { name: BehaviorName.ATTACK, config: { spacing: 130, recovery: 1800 } },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.GOLEM]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 260,
    speed: 0.95,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.QUARTZ1,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.AZURITE1,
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
          width: 20,
          height: 14,
          offsetX: 54,
          offsetY: 58,
          pushable: false,
        },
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
        damage: { type: DamageType.PHYSICAL, amount: 35 },
        range: 40,
        sound: SoundName.MINE,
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
  [EntityName.ZOMBIE1]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 70,
    speed: 0.8,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BONE,
              quantity: 1,
              stackable: true,
              chance: 0.6,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 28,
          pushable: false,
        },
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
        damage: { type: DamageType.PHYSICAL, amount: 14 },
        range: 36,
        swing: SoundName.DAGGER_SWING,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 2500 },
          idle: { duration: 1600 },
          vision: 220,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.ZOMBIE2]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 80,
    speed: 0.8,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BONE,
              quantity: 1,
              stackable: true,
              chance: 0.6,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 28,
          pushable: false,
        },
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
        damage: { type: DamageType.PHYSICAL, amount: 16 },
        range: 36,
        swing: SoundName.DAGGER_SWING,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 2500 },
          idle: { duration: 1600 },
          vision: 220,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.ZOMBIE3]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 90,
    speed: 0.9,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.BONE,
              quantity: 1,
              stackable: true,
              chance: 0.6,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 28,
          pushable: false,
        },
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
        damage: { type: DamageType.PHYSICAL, amount: 18 },
        range: 36,
        swing: SoundName.DAGGER_SWING,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 60,
          scan: { interval: 2500 },
          idle: { duration: 1600 },
          vision: 220,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.HOG_WITCH]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 180,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.SPELL_PAGE_LIGHTNING_STRIKE,
              quantity: 1,
              stackable: false,
              chance: 0.35,
            },
            {
              name: EntityName.SPELL_PAGE_GAIN_MOMENTUM,
              quantity: 1,
              stackable: false,
              chance: 0.35,
            },
          ],
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 12,
          offsetX: 26,
          offsetY: 28,
          pushable: false,
        },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.CASTING,
    ],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.GAIN_MOMENTUM,
        sound: SoundName.HOG_WITCH_CAST,
        range: 200,
        cooldown: 15000,
        windup: 500,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.LIGHTNING_STRIKE,
        sound: SoundName.HOG_WITCH_CAST,
        damage: { type: DamageType.PHYSICAL, amount: 35 },
        range: 110,
        cooldown: 5000,
        windup: 700,
      },
    ],
    behaviors: [
      {
        name: BehaviorName.PATROL,
        config: {
          radius: 80,
          scan: { interval: 2000 },
          idle: { duration: 1200 },
          vision: 300,
          fov: Math.PI * 2,
        },
      },
      { name: BehaviorName.ATTACK, config: { spacing: 100, recovery: 1600 } },
      { name: BehaviorName.SEARCH },
    ],
  },
  [EntityName.BOG_TROLL]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 340,
    speed: 1.05,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.TROLL_SCALES,
              quantity: 1,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.PERCH,
              quantity: 2,
              stackable: true,
              chance: 1,
            },
            {
              name: EntityName.AMULET1,
              quantity: 1,
              stackable: true,
              chance: 0.25,
            },
            {
              name: EntityName.FISHING_HOOK,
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
          width: 16,
          height: 20,
          offsetX: 32,
          offsetY: 30,
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.TROLL_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.RUNNING,
      StateName.SLASHING,
      StateName.THROWING,
    ],
    attacks: [
      {
        state: StateName.SLASHING,
        weapon: WeaponName.SLASH,
        damage: { type: DamageType.PHYSICAL, amount: 45 },
        range: 40,
        sound: SoundName.TROLL_SLASH,
      },
      {
        state: StateName.THROWING,
        range: 200,
        minRange: 50,
        cooldown: 4000,
        projectile: ProjectileName.MUD,
      },
    ],
    behaviors: [
      { name: BehaviorName.AMBUSH, config: { radius: 80 } },
      { name: BehaviorName.ATTACK },
      { name: BehaviorName.SEARCH },
    ],
  },
};
