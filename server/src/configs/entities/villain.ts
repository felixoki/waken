import { TRANSFORM_RANGE } from "../../globals";
import {
  BossThemeName,
  ComponentName,
  DialogueEffectName,
  Direction,
  EntityDefinition,
  EntityName,
  MapName,
  NodeId,
  SoundName,
  SpellName,
  StateName,
  StoryEffectName,
  StoryFlag,
  StoryScope,
} from "../../types";

const KEEPING = "keeping";
const KNOWLEDGE = "knowledge";
const CULT = "cult";
const REMNANTS = "remnants";
const THRESHOLD = "threshold";
const AFRAID = "afraid";
const WATCH = "watch";

export const villain: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.VILLAIN]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 2500,
    theme: BossThemeName.WOODLAND,
    components: [
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.DAMAGEABLE,
        config: {
          loot: [
            {
              name: EntityName.SPELL_PAGE_DRAGON_FORM,
              quantity: 1,
              stackable: false,
              chance: 1,
              map: MapName.ISLES,
            },
            {
              name: EntityName.SPELL_PAGE_FROG_FORM,
              quantity: 1,
              stackable: false,
              chance: 1,
              map: MapName.NETHER,
            },
            {
              name: EntityName.VILLAGE_PORTAL,
              quantity: 1,
              stackable: false,
              chance: 1,
              map: MapName.ISLES,
            },
            {
              name: EntityName.NETHER_PORTAL,
              quantity: 1,
              stackable: false,
              chance: 1,
              map: MapName.NETHER,
            },
          ],
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 22,
          height: 32,
          offsetX: 6,
          offsetY: 4,
          facing: {
            [Direction.DOWN]: {
              width: 22,
              height: 32,
              offsetX: 6,
              offsetY: 4,
            },
            [Direction.UP]: {
              width: 21,
              height: 32,
              offsetX: 6,
              offsetY: 4,
            },
            [Direction.LEFT]: {
              width: 20,
              height: 32,
              offsetX: 7,
              offsetY: 5,
            },
            [Direction.RIGHT]: {
              width: 20,
              height: 32,
              offsetX: 5,
              offsetY: 5,
            },
          },
          pushable: false,
        },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.CASTING,
      StateName.FLYING,
    ],
    attacks: [
      {
        state: StateName.CASTING,
        spell: SpellName.DRAGON_FORM,
        range: TRANSFORM_RANGE,
      },
      {
        state: StateName.CASTING,
        spell: SpellName.FROG_FORM,
        range: TRANSFORM_RANGE,
        map: MapName.NETHER,
      },
    ],
    metadata: { name: "Mir Rof" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "I'm glad you came.",
          choices: [
            {
              text: "Why? You scare everyone we care about. We won't allow it any longer.",
              next: KEEPING,
            },
          ],
        },
        {
          text: "You again.",
          when: { flags: [StoryFlag.VILLAIN_MET] },
          salience: 1,
          choices: [
            {
              text: "You're still in their dreams. Every night the villagers wake up afraid of you.",
              next: AFRAID,
            },
          ],
        },
      ],
      [AFRAID]: {
        text: "Afraid. *almost smiles* Better me than what I stand in front of.",
        choices: [{ text: "And what is that?", next: WATCH }],
      },
      [WATCH]: {
        text: "*is quiet for a long time* Something that has waited longer than any of us has been awake. *pause* Go home. Let me keep my watch.",
        choices: [
          {
            text: "Fight.",
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [KEEPING]: {
        text: "*looks past you, at the stones* Others were here long before you and me. With knowledge far beyond ours, and it ended them. *pause* Their secrets are still in this world, though, and I am the only one who keeps them. *pause* I tried to protect you from it.",
        choices: [
          {
            text: "Maybe they're not your secrets to keep to begin with. Knowledge is for everyone.",
            next: KNOWLEDGE,
          },
        ],
      },
      [KNOWLEDGE]: {
        text: "Everyone. *almost smiles* Tell me, who holds power in a world of knowledge, other than those who know?",
        choices: [
          { text: "Don't you seek power yourself, through your cult?", next: CULT },
        ],
      },
      [CULT]: {
        text: "My cult? I'm but a memory. The Ed Tar are a mere means to an end. *pause* It's a dangerous path, obedience and faith. There's a true power in belief. But by itself it doesn't grant you the weapons knowing something gives you.",
        choices: [
          {
            text: "And what is it you know, that you think you're protecting us from?",
            next: REMNANTS,
          },
        ],
      },
      [REMNANTS]: {
        text: "*is quiet for a long time* Not all of them are gone. Remnants, if you will, of a different age. I shield this world from them. *pause* You should go now.",
        choices: [
          {
            text: "We are not leaving until you leave our friends alone.",
            next: THRESHOLD,
          },
        ],
      },
      [THRESHOLD]: {
        text: "You have become quite good at wandering the realms, I'll give you that. *pause* But you've not yet crossed the threshold of the possible. *closes his eyes* I have.",
        story: [
          {
            name: StoryEffectName.FLAG_SET,
            flag: StoryFlag.VILLAIN_MET,
            scope: StoryScope.PLAYER,
          },
        ],
        choices: [
          {
            text: "Fight.",
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.DRAGON]: {
    facing: Direction.DOWN,
    flight: SoundName.DRAGON_FLIGHT,
    moving: [],
    maxHealth: 2500,
    components: [
      {
        name: ComponentName.BODY,
        config: {
          width: 23,
          height: 78,
          offsetX: 44,
          offsetY: 15,
          facing: {
            [Direction.DOWN]: {
              width: 23,
              height: 78,
              offsetX: 44,
              offsetY: 15,
            },
            [Direction.UP]: {
              width: 19,
              height: 83,
              offsetX: 47,
              offsetY: 14,
            },
            [Direction.LEFT]: {
              width: 90,
              height: 48,
              offsetX: 8,
              offsetY: 30,
            },
            [Direction.RIGHT]: {
              width: 90,
              height: 48,
              offsetX: 14,
              offsetY: 30,
            },
          },
          pushable: false,
        },
      },
      {
        name: ComponentName.AMBIENT_SOUND,
        config: { name: SoundName.DRAGON_IDLE, interval: [6000, 14000] },
      },
    ],
    states: [
      StateName.IDLE,
      StateName.WALKING,
      StateName.FLYING,
      StateName.CASTING,
    ],
    attacks: [
      { state: StateName.CASTING, spell: SpellName.BITE, range: 200 },
      { state: StateName.CASTING, spell: SpellName.FIRE_BREATH, range: 200 },
      { state: StateName.CASTING, spell: SpellName.METEOR_SHOWER, range: 320 },
    ],
  },
  [EntityName.FROG_CREATURE]: {
    facing: Direction.DOWN,
    moving: [],
    maxHealth: 2500,
    components: [
      {
        name: ComponentName.BODY,
        config: {
          width: 58,
          height: 55,
          offsetX: 33,
          offsetY: 32,
          facing: {
            [Direction.DOWN]: {
              width: 58,
              height: 55,
              offsetX: 33,
              offsetY: 32,
            },
            [Direction.UP]: {
              width: 54,
              height: 49,
              offsetX: 35,
              offsetY: 29,
            },
            [Direction.LEFT]: {
              width: 60,
              height: 48,
              offsetX: 32,
              offsetY: 33,
            },
            [Direction.RIGHT]: {
              width: 60,
              height: 48,
              offsetX: 35,
              offsetY: 33,
            },
          },
          pushable: false,
        },
      },
      {
        name: ComponentName.EYES,
        config: {
          points: {
            [Direction.DOWN]: [
              { x: -8, y: -10 },
              { x: 6, y: -10 },
            ],
            [Direction.UP]: [
              { x: -12, y: -16 },
              { x: 10, y: -16 },
            ],
            [Direction.LEFT]: [
              { x: -4, y: -12 },
              { x: -15, y: -13 },
            ],
            [Direction.RIGHT]: [
              { x: 3, y: -12 },
              { x: 14, y: -13 },
            ],
          },
          tints: [0xffffff, 0xeef4ff, 0xd8e6ff],
        },
      },
    ],
    states: [StateName.IDLE, StateName.WALKING, StateName.CASTING],
    attacks: [
      { state: StateName.CASTING, spell: SpellName.SWIPE, range: 100 },
      {
        state: StateName.CASTING,
        spell: SpellName.LEAP,
        range: 260,
        ground: { x: -1, y: 20 },
      },
      {
        state: StateName.CASTING,
        spell: SpellName.HYPERBEAM,
        range: 320,
        hold: 1800,
        mouth: {
          [Direction.DOWN]: { x: 0, y: -5 },
          [Direction.UP]: { x: 0, y: -20 },
          [Direction.LEFT]: { x: -8, y: -8 },
          [Direction.RIGHT]: { x: 7, y: -8 },
        },
      },
    ],
  },
};
