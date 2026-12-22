import { Direction } from "./directions";
import { EntityName } from "./entities";
import { MapName } from "./maps";
import { CrafterConfig, Ingredient } from "./crafter";
import { CrittersConfig } from "./critters";
import type { StoryFlag } from "./story";
import { LightConfig } from "./ambience";
import { GrowthStageConfig } from "./farming";
import { DamageType } from "./damage.js";
import { EffectName } from "./effects.js";
import { SpellName } from "./spells";
import { TrapConfig } from "./traps";
import { AmbientSoundConfig, SoundName } from "./sounds";

export enum ComponentName {
  ANIMATION = "animation",
  AMBIENT_SOUND = "ambientSound",
  AURA = "aura",
  BLAZE = "blaze",
  BEHAVIOR_QUEUE = "behaviorQueue",
  BODY = "body",
  BOUNCE = "bounce",
  CONNECTABLE = "connectable",
  CONVERTER = "converter",
  CRAFTER = "crafter",
  CONSUMABLE = "consumable",
  DAMAGEABLE = "damageable",
  DESTRUCTIBLE = "destructible",
  EYES = "eyes",
  FARMABLE = "farmable",
  FEEDABLE = "feedable",
  BREEDABLE = "breedable",
  MATURABLE = "maturable",
  LAYABLE = "layable",
  MILKABLE = "milkable",
  SHEARABLE = "shearable",
  BUTCHERABLE = "butcherable",
  FELLABLE = "fellable",
  HIVE = "hive",
  CRITTERS = "critters",
  MINEABLE = "mineable",
  GROWABLE = "growable",
  HOTBAR = "hotbar",
  HOVERABLE = "hoverable",
  FOLLOW = "follow",
  INTERACTABLE = "interactable",
  CLOCK = "clock",
  INVENTORY = "inventory",
  JUMPABLE = "jumpable",
  LEARNABLE = "learnable",
  GLIMMER = "glimmer",
  LIGHT = "light",
  PICKABLE = "pickable",
  POINTABLE = "pointable",
  REVIVEABLE = "reviveable",
  ROBE = "robe",
  STORAGE = "storage",
  SWITCH = "switch",
  TEXTURE = "texture",
  TEXTURE_ANIMATION = "textureAnimation",
  TRANSITION = "transition",
  TRAP = "trap",
  TRACKABLE = "trackable",
  TRAIL = "trail",
  TREAD = "tread",
  CAPTURABLE = "capturable",
  SLEEPABLE = "sleepable",
  SKIN = "skin",
  STATUS = "status",
  WETSHEEN = "wetsheen",
  WINDSWAY = "windsway",
  ZONE = "zone",
}

export type ComponentConfig =
  | { name: ComponentName.ANIMATION }
  | { name: ComponentName.AMBIENT_SOUND; config: AmbientSoundConfig }
  | { name: ComponentName.AURA; config: AuraConfig }
  | { name: ComponentName.EYES; config: EyesConfig }
  | { name: ComponentName.BEHAVIOR_QUEUE }
  | { name: ComponentName.BODY; config: BodyConfig }
  | { name: ComponentName.BOUNCE; config?: BounceConfig }
  | { name: ComponentName.CRAFTER; config: CrafterConfig }
  | { name: ComponentName.CONSUMABLE; config: ConsumableConfig }
  | { name: ComponentName.DAMAGEABLE; config?: DamageableConfig }
  | { name: ComponentName.DESTRUCTIBLE; config?: DestructibleConfig }
  | { name: ComponentName.FARMABLE }
  | { name: ComponentName.FEEDABLE; config: FeedableConfig }
  | { name: ComponentName.BREEDABLE; config: BreedableConfig }
  | { name: ComponentName.MATURABLE; config: MaturableConfig }
  | { name: ComponentName.LAYABLE; config: LayableConfig }
  | { name: ComponentName.MILKABLE; config: MilkableConfig }
  | { name: ComponentName.SHEARABLE; config: ShearableConfig }
  | { name: ComponentName.BUTCHERABLE }
  | { name: ComponentName.FELLABLE; config: ExtractableConfig }
  | { name: ComponentName.MINEABLE; config: ExtractableConfig }
  | { name: ComponentName.GROWABLE; config: GrowableConfig }
  | { name: ComponentName.HOTBAR }
  | { name: ComponentName.HOVERABLE }
  | { name: ComponentName.FOLLOW; config: FollowConfig }
  | { name: ComponentName.INTERACTABLE }
  | { name: ComponentName.CLOCK }
  | { name: ComponentName.INVENTORY }
  | { name: ComponentName.JUMPABLE; config: JumpableConfig }
  | { name: ComponentName.LEARNABLE; config: LearnableConfig }
  | { name: ComponentName.GLIMMER; config: GlimmerConfig }
  | { name: ComponentName.LIGHT; config: LightConfig }
  | { name: ComponentName.PICKABLE; config?: PickableConfig }
  | { name: ComponentName.POINTABLE }
  | { name: ComponentName.REVIVEABLE }
  | { name: ComponentName.ROBE; config: RobeConfig }
  | { name: ComponentName.SLEEPABLE; config: SleepableConfig }
  | { name: ComponentName.STORAGE; config: StorageConfig }
  | { name: ComponentName.CONVERTER; config: ConverterConfig }
  | { name: ComponentName.SWITCH; config: SwitchConfig }
  | { name: ComponentName.TEXTURE; config: TextureConfig; key: string }
  | { name: ComponentName.TEXTURE_ANIMATION; config: TextureAnimationConfig }
  | { name: ComponentName.TRANSITION; config: TransitionConfig }
  | { name: ComponentName.TRAP; config: TrapConfig }
  | { name: ComponentName.TRACKABLE }
  | { name: ComponentName.CAPTURABLE; config: CapturableConfig }
  | { name: ComponentName.WINDSWAY }
  | { name: ComponentName.CONNECTABLE; config: ConnectableConfig }
  | { name: ComponentName.CRITTERS; config: CrittersConfig }
  | { name: ComponentName.ZONE };

export interface BounceConfig {
  quiet?: boolean;
}

export interface ConnectableConfig {
  spritesheet: string;
  tileSize: number;
  row: number;
  col: number;
}

export interface ExtractableConfig {
  drop: { name: EntityName; quantity: number };
  bonus?: { name: EntityName; quantity: number; chance: number };
  hive?: { x: number; y: number };
}

export interface CapturableConfig {
  soul: EntityName;
  threshold?: number;
  solidifiable?: boolean;
}

export interface FeedableConfig {
  foods: EntityName[];
  duration: number;
  follows?: boolean;
}

export interface BreedableConfig {
  child: EntityName;
  cooldown: number;
  range: number;
  sire?: EntityName;
}

export interface MaturableConfig {
  adult: EntityName;
  duration: number;
}

export interface LayableConfig {
  egg: EntityName;
  cooldown: number;
  range: number;
}

export interface MilkableConfig {
  milk: EntityName;
  cooldown: number;
}

export interface ShearableConfig {
  wool: EntityName;
  quantity: number;
  cooldown: number;
}

export interface GlimmerConfig {
  radius: number;
  intensity: number;
  color: number;
}

export interface AuraConfig {
  tints: number[];
  radius?: number;
  quantity?: number;
  frequency?: number;
  lifespan?: number;
}

export interface EyesConfig {
  points: Record<Direction, { x: number; y: number }[]>;
  tints: number[];
}

export interface FollowConfig {
  offsets: Partial<Record<string, { x: number; y: number }>>;
}

export interface LearnableConfig {
  spell: SpellName;
}

export interface SleepableConfig {
  anchor: { x: number; y: number };
  exits: Partial<Record<Direction, { x: number; y: number }>>;
  facing: Direction;
  depth: number;
  max: { health: number; mana: number };
}

export interface DestructibleConfig {
  sound: SoundName;
}

export interface SwitchConfig {
  trigger: boolean;
  sound?: { open: SoundName; close: SoundName; rate?: number };
}

export interface PickableConfig {
  item: EntityName;
  quantity: number;
}

export interface JumpableConfig {
  clearance: number;
}

export interface BodyShape {
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

export interface BodyConfig extends BodyShape {
  facing?: Record<Direction, BodyShape>;
  pushable?: boolean;
  immovable?: boolean;
  collides?: boolean;
  static?: boolean;
}

export interface TextureConfig {
  spritesheet: string;
  tileSize: number;
  tiles: { row: number; start: number; end: number }[];
}

export interface Item {
  name: EntityName;
  quantity: number;
  stackable: boolean;
  soul?: EntityName;
  weight?: number;
}

export interface Transition {
  to: MapName;
  x: number;
  y: number;
  from?: string;
}

export interface TransitionConfig {
  to: MapName;
  x: number;
  y: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  sound?: SoundName;
}

export interface TextureAnimationConfig {
  spritesheet: string;
  tileSize: number;
  offset?: { x: number; y: number };
  tiles: { row: number; start: number; end: number }[];
  stride?: number;
  wrap?: number;
  frames: number;
  direction: "horizontal" | "vertical";
  frameRate: number;
  repeat: number;
  autoplay?: boolean;
}

export interface RobeConfig {
  sheet: string;
}

export interface DamageableConfig {
  loot: (Item & { chance: number; map?: MapName })[];
  resistances?: DamageType[];
  weaknesses?: DamageType[];
}

export interface GrowableConfig {
  spritesheet: string;
  tileSize: number;
  stages: GrowthStageConfig[];
  duration: number;
  yield: Item[];
  regrows?: boolean;
  needsWater?: boolean;
}

export interface ConsumableConfig {
  effect?: EffectName;
  duration?: number;
  restore?: { health?: number; mana?: number };
  unlock?: number;
  opens?: MapName;
  wake?: boolean;
  slots?: number;
}

export interface ConverterConfig {
  inputs: Ingredient[];
  output: Ingredient;
  days: number;
  requires?: StoryFlag;
  drives?: EntityName;
}

export interface StorageConfig {
  slots: number;
  loot?: (Item & { chance: number })[];
  sound?: { open: SoundName; close: SoundName };
}

export enum Action {
  CONSUME = "consume",
  LEARN = "learn",
  DEPOSIT = "deposit",
  SOLIDIFY = "solidify",
  DROP = "drop",
}