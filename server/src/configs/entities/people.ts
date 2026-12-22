import {
  ANCHOR,
  BehaviorName,
  ChoiceId,
  ComponentName,
  DialogueChoice,
  DialogueEffectName,
  DialogueNode,
  DialogueReference,
  Direction,
  EntityDefinition,
  EntityName,
  FishName,
  MapName,
  FactName,
  Mood,
  NodeId,
  Recipe,
  SoundName,
  SpotName,
  StateName,
  StoryEffect,
  StoryEffectName,
  StoryFlag,
  StoryScope,
  VillageState,
  ErrandState,
  Condition,
} from "../../types";
import {
  BIG_HAND_IN,
  BOND_FRIEND,
  MEATS,
  VALEN_PERCH,
} from "../../globals";

const GLIMBLID = "glimblid";
const LISTEN = "listen";
const GIFT_WOOD = "gift:wood";
const GIFT_BREAD = "gift:bread";
const WINDMILL = "windmill";
const FORGE = "forge";
const ENNA_RELIEF = "enna:relief";
const ASSELME_CASE = "asselme:case";
const AUBREL_IVRO = "aubrel:ivro";
const ERRAND_OFFER = "errand:offer";
const CARA_NIGHTMARE = "cara:nightmare";
const CARA_WANDERER = "cara:wanderer";
const CARA_VILLAGE = "cara:village";
const CARA_SLEEP = "cara:sleep";
const CARA_FALL = "cara:fall";
const CARA_NEEDS = "cara:needs";
const CARA_SPELLS = "cara:spells";
const CARA_FIGURE = "cara:figure";
const CARA_DRAUGHT = "cara:draught";
const CARA_STONE = "cara:stone";
const CARA_CAP = "cara:cap";
const CARA_FADED = "cara:faded";

const met = (when: Condition = {}): Condition => ({
  ...when,
  flags: [StoryFlag.CARA_MET, ...(when.flags ?? [])],
});

const caraTopics: DialogueChoice[] = [
  { text: "How do I get into a dream?", next: CARA_SLEEP, when: met() },
  { text: "What if something goes wrong in there?", next: CARA_FALL, when: met() },
  { text: "What does the village need?", next: CARA_NEEDS, when: met() },
  { text: "Why can't I cast spells here?", next: CARA_SPELLS, when: met() },
  { text: "What is it they all dream of?", next: CARA_FIGURE, when: met() },
  { text: "What are draughts?", next: CARA_DRAUGHT, when: met({ tier: 2 }) },
  {
    text: "What's this stone?",
    next: CARA_STONE,
    when: met({ carrying: { [EntityName.SOULSTONE]: 1 } }),
  },
  {
    text: "What's this cap?",
    next: CARA_CAP,
    when: met({ carrying: { [EntityName.NIGHTCAP]: 1 } }),
  },
  {
    text: "I saw a faded woman in the forest.",
    next: CARA_FADED,
    when: met({ flags: [StoryFlag.GRANDMOTHER_SEEN] }),
  },
];

const caraNews: Condition[] = [
  { unflags: [StoryFlag.CARA_MET] },
  met({ tier: 2, unflags: [StoryFlag.CARA_DRAUGHTS] }),
  met({
    carrying: { [EntityName.SOULSTONE]: 1 },
    unflags: [StoryFlag.CARA_SOULSTONE],
  }),
  met({
    carrying: { [EntityName.NIGHTCAP]: 1 },
    unflags: [StoryFlag.CARA_NIGHTCAP],
  }),
  met({
    flags: [StoryFlag.GRANDMOTHER_SEEN],
    unflags: [StoryFlag.CARA_FADED],
  }),
];

const caraAnswer = (text: string, flag?: StoryFlag): DialogueNode => ({
  text,
  choices: [
    { text: "Something else.", next: NodeId.GREETING },
    { ref: ChoiceId.GOODBYE },
  ],
  ...(flag ? { story: [flagSet(flag)] } : {}),
});
const ERRAND_CHECK = "errand:check";
const ERRAND_DROP = "errand:drop";
const ERRAND_DONE = "errand:done";
const TELLIS_GIVE = "tellis:give";
const TELLIS_REFUSE = "tellis:refuse";
const MEVY_GIVE = "mevy:give";
const FENN_DOG = "fenn:dog";
const VALEN_DOG = "valen:dog";
const VALEN_HOOK = "valen:hook";
const EMY_FRAME = "emy:frame";
const EMY_PEACE = "emy:peace";
const EMY_TELL = "emy:tell";

const opens = (
  villager: EntityName,
  flag: StoryFlag,
  locked: string,
  opening: string,
  open: string,
): DialogueNode[] => [
  {
    text: opening,
    choices: [{ ref: ChoiceId.GOODBYE }],
    salience: 2,
    when: { bond: { [villager]: BOND_FRIEND }, unflags: [flag] },
    story: [{ name: StoryEffectName.FLAG_SET, flag, scope: StoryScope.WORLD }],
  },
  {
    text: open,
    choices: [{ ref: ChoiceId.GOODBYE }],
    salience: 1,
    when: { flags: [flag] },
  },
  { text: locked, choices: [{ ref: ChoiceId.GOODBYE }] },
];

const flagSet = (flag: StoryFlag): StoryEffect => ({
  name: StoryEffectName.FLAG_SET,
  flag,
  scope: StoryScope.PLAYER,
});

const MALIE_WHISTLING =
  "He was up before me today. Whistling. *shakes her head* I'd forgotten he whistles.";

const listen = (
  flag: StoryFlag,
  first: string,
  again: string,
): DialogueNode[] => [
  {
    text: first,
    choices: [{ ref: ChoiceId.GOODBYE }],
    salience: 1,
    when: { fresh: [flag] },
    story: [{ name: StoryEffectName.BOND_ADD, amount: 1 }, flagSet(flag)],
  },
  { text: again, choices: [{ ref: ChoiceId.GOODBYE }] },
];

const tip = (
  bond: number,
  flag: StoryFlag,
  text: string,
  page?: EntityName,
): DialogueNode[] => {
  const node: DialogueNode = {
    text,
    choices: [{ ref: ChoiceId.GOODBYE }],
    salience: 2,
    when: { bond: { [EntityName.STUDENT]: bond }, unflags: [flag] },
    story: [flagSet(flag)],
  };

  if (!page) return [node];

  return [
    node,
    { ...node, salience: 3, when: { ...node.when, carrying: { [page]: 1 } } },
  ];
};

const fishwifeTopics: DialogueChoice[] = [
  {
    text: "Weigh my catch",
    effects: [
      {
        name: DialogueEffectName.FISH_WEIGH,
        params: { action: "weigh" },
      },
    ],
  },
  {
    text: "How do my records stand?",
    effects: [
      {
        name: DialogueEffectName.FISH_WEIGH,
        params: { action: "records" },
      },
    ],
  },
  { text: "How long have you kept the scales?", next: NodeId.STORY },
];

const oddaTopics: DialogueChoice[] = [
  { text: "What do you brew here?", next: NodeId.STORY },
];

const emyTopics: DialogueChoice[] = [
  {
    text: "I found this.",
    next: EMY_FRAME,
    when: {
      carrying: { [EntityName.OLD_FRAME]: 1 },
      unflags: [StoryFlag.EMY_FRAME],
    },
  },
  {
    text: "I found her. In the forest.",
    next: EMY_TELL,
    when: {
      flags: [StoryFlag.GRANDMOTHER_SEEN],
      unflags: [StoryFlag.EMY_FRAME, StoryFlag.EMY_TOLD],
    },
  },
];

const ilaTopics: DialogueChoice[] = [
  {
    text: "Have you read anything about dream wandering?",
    next: NodeId.STORY,
  },
];

const named = (
  early: string,
  late: string,
  salience = 0,
  when: Condition = {},
): DialogueNode[] => [
  {
    text: early,
    choices: [{ ref: ChoiceId.GOODBYE }],
    salience,
    when: { ...when, tier: 2, unflags: [StoryFlag.ED_TAR_KNOWN] },
  },
  {
    text: late,
    choices: [{ ref: ChoiceId.GOODBYE }],
    salience,
    when: { ...when, tier: 2, flags: [StoryFlag.ED_TAR_KNOWN] },
  },
];

const bookkeeperTopics: DialogueChoice[] = [
  {
    text: "Hand over collectables",
    effects: [{ name: DialogueEffectName.ITEM_HAND_OVER }],
  },
  {
    text: "Improve the village",
    effects: [{ name: DialogueEffectName.IMPROVEMENTS_OPEN }],
  },
  { text: "What do you keep in all these books?", next: NodeId.STORY },
];

const malieChoices: Array<DialogueChoice | DialogueReference> = [
  { text: "What's wrong?", next: NodeId.STORY },
  { ref: ChoiceId.GOODBYE },
];

const lynhaTopics: DialogueChoice[] = [
  {
    text: "Brought you some wood.",
    next: GIFT_WOOD,
    when: { carrying: { [EntityName.WOOD]: 5 }, fresh: [StoryFlag.LYNHA_GIFT] },
  },
  {
    text: "Brought you some bread.",
    next: GIFT_BREAD,
    when: { carrying: { [EntityName.BREAD]: 1 }, fresh: [StoryFlag.LYNHA_GIFT] },
  },
];

const ASSELME_LINES: [StoryFlag, string][] = [
  [
    StoryFlag.ASSELME_CASE_1,
    "Out west, our friends settle quarrels nobody else will hear. They keep the roads safe and drive the bandits off.",
  ],
  [
    StoryFlag.ASSELME_CASE_2,
    "When the stores run low in a town, someone shares them out. Fairly. That someone is us.",
  ],
  [
    StoryFlag.ASSELME_CASE_3,
    "The wise in the east have rooms full of books. Ask who gets to read them.",
  ],
  [
    StoryFlag.ASSELME_CASE_4,
    "Look at the girl by the herbalist. Brightest head in the village. She should be studying in the city. There's only so much you can learn from books.",
  ],
  [
    StoryFlag.ASSELME_CASE_5,
    "Nobody forbids knowing. They just make sure it costs more than you have.",
  ],
];

const asselmeCase: DialogueNode[] = [
  ...ASSELME_LINES.map(
    ([flag, text], i): DialogueNode => ({
      text,
      choices: [{ ref: ChoiceId.GOODBYE }],
      salience: 1,
      when: {
        flags: ASSELME_LINES.slice(0, i).map(([told]) => told),
        unflags: [flag],
      },
      story: [flagSet(flag)],
    }),
  ),
  {
    text: ASSELME_LINES.map(([, text]) => text),
    choices: [{ ref: ChoiceId.GOODBYE }],
  },
];

const asselmeTopics: DialogueChoice[] = [
  {
    text: "Tell me about your friends",
    next: ASSELME_CASE,
    when: { bond: { [EntityName.CITIZEN12]: BOND_FRIEND } },
  },
];

const aubrelTopics: DialogueChoice[] = [
  { text: "Anything about Ivro?", next: AUBREL_IVRO, when: { tier: 2 } },
  {
    text: "Anything for me?",
    next: ERRAND_OFFER,
    when: { errand: ErrandState.NONE },
  },
  {
    text: "About that errand.",
    next: ERRAND_CHECK,
    when: { errand: ErrandState.ACTIVE },
  },
  {
    text: "I've got it.",
    next: ERRAND_DONE,
    when: { errand: ErrandState.READY },
  },
];

const aubrelNews = (
  text: string[],
  when: Condition,
  salience = 0,
): DialogueNode => ({ text, choices: [{ ref: ChoiceId.GOODBYE }], when, salience });

export const people: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.CARA]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: { name: "Cara", displayName: "Grandma" },
    news: caraNews,
    topics: caraTopics,
    bark: { text: "Oh, you're up!", when: { unflags: [StoryFlag.CARA_MET] } },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "Oh, you're up. I'm happy you're here. I just wish the times were better.",
          choices: [
            { text: "What's wrong?", next: CARA_NIGHTMARE },
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 5,
          topics: false,
          when: { unflags: [StoryFlag.CARA_MET] },
        },
        {
          text: "There you are. The house is too quiet without you.",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
      ],
      [CARA_NIGHTMARE]: {
        text: "Oh dear, we're barely getting by these days. We need resources to supply the village, but the wilds are simply too dangerous. And *shaking* we just can't find rest. We're haunted in our sleep by this thing, this figure. Every one of us. It's a nightmare, really.",
        choices: [
          { text: "Can't anyone do anything?", next: CARA_WANDERER },
          { ref: ChoiceId.GOODBYE },
        ],
      },
      [CARA_WANDERER]: {
        text: "I have tried for a long time. I was a dream wanderer once, back when my knees still listened to me. Maybe I would have stood a chance then, but I fear those days are over.",
        choices: [
          { text: "Then I'll go.", next: CARA_VILLAGE },
          { ref: ChoiceId.GOODBYE },
        ],
      },
      [CARA_VILLAGE]: {
        text: "Would you really do that for us? Oh, I hoped you'd say that. Look after the village for me, and find that fiend that's haunting us.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        story: [flagSet(StoryFlag.CARA_MET)],
      },
      [CARA_SLEEP]: caraAnswer(
        "Lie down in one of the beds inside. If your friends lie down too, you'll find each other before the dream takes you. Once everyone's asleep, off you go.",
      ),
      [CARA_FALL]: caraAnswer(
        "If you fall, your friends can bring you back. If you all fall, you wake up in your bed, safe and sound. But your pockets stay in the dream, dear. Whatever you carried is gone.",
      ),
      [CARA_NEEDS]: caraAnswer(
        "Food, drink, something warm, a good night's rest. Bring what you find to Alya in the market house. She writes it all down, and once the village has enough, she can help it grow. Nobody eats meat or berries raw, mind. The cook makes meals from what's in store, and the meals go back to Alya.",
      ),
      [CARA_SPELLS]: caraAnswer(
        "Out here you're just you. The powers belong to the dream.",
      ),
      [CARA_FIGURE]: caraAnswer(
        "Something old, standing with its back to them. It never turns round. Whatever it wants, it won't let them rest.",
      ),
      [CARA_DRAUGHT]: caraAnswer(
        "Odda brews draughts that carry a dream further than it would go by itself. Drink one while you're all lying down together, before the dream starts. It only lasts the one night.",
        StoryFlag.CARA_DRAUGHTS,
      ),
      [CARA_STONE]: caraAnswer(
        "A soulstone. Wear a creature down, calm it with a spell, and the stone will hold its soul. Animals you catch that way, you can bring home for good.",
        StoryFlag.CARA_SOULSTONE,
      ),
      [CARA_CAP]: caraAnswer(
        "Oh, I know that cap. Whoever wears it sleeps deeper than anyone, and takes the whole party down with them. And whatever happens in there, you wake with your pockets full.",
        StoryFlag.CARA_NIGHTCAP,
      ),
      [CARA_FADED]: caraAnswer(
        "*goes quiet* Then she's still in there. Emy's grandmother and I used to wander together. One night, only I came back.",
        StoryFlag.CARA_FADED,
      ),
    },
  },
  [EntityName.HERBALIST]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 1,
              output: EntityName.POTION1,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.BLUE_LOTUS, quantity: 2 },
                { item: EntityName.DAFFODIL, quantity: 2 },
                { item: EntityName.CLARY_SAGE, quantity: 2 },
              ],
            },
            {
              tier: 1,
              output: EntityName.POTION2,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.SUNFLOWER, quantity: 3 },
                { item: EntityName.BELLADONNA, quantity: 1 },
              ],
            },
            {
              tier: 4,
              output: EntityName.POTION3,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.TROLL_SCALES, quantity: 1 },
                { item: EntityName.RAT_CLAWS, quantity: 4 },
                { item: EntityName.BELLADONNA, quantity: 1 },
                { item: EntityName.CLARY_SAGE, quantity: 2 },
              ],
            },
            {
              tier: 2,
              output: EntityName.SMELLING_SALTS,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.BONE, quantity: 2 },
              ],
            },
            {
              tier: 2,
              output: EntityName.SOUP_OF_THE_HIKER,
              quantity: 1,
              ingredients: [
                { item: EntityName.TROLL_SCALES, quantity: 1 },
                { item: EntityName.GAME_MEAT, quantity: 1 },
                { item: EntityName.MILK, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.POTION4,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.HENBANE, quantity: 2 },
                { item: EntityName.OPIUM_POPPY, quantity: 2 },
                { item: EntityName.MILK, quantity: 1 },
                { item: EntityName.WATER_LILY1, quantity: 1 },
                { item: EntityName.BEARDED_TOOTH_FUNGUS, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.POTION5,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.VALERIAN, quantity: 2 },
                { item: EntityName.TROLL_SCALES, quantity: 1 },
                { item: EntityName.OPIUM_POPPY, quantity: 2 },
              ],
            },
            {
              tier: 5,
              output: EntityName.POTION6,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.SHADOW_WANDERER, quantity: 1 },
                { item: EntityName.ANCIENT_TROLL_HEART, quantity: 1 },
                { item: EntityName.ERGOT, quantity: 1 },
                { item: EntityName.HERON_BEAK, quantity: 1 },
              ],
            },
            {
              tier: 4,
              output: EntityName.POTION7,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.VALERIAN, quantity: 2 },
                { item: EntityName.OPIUM_POPPY, quantity: 1 },
                { item: EntityName.EDELWEISS, quantity: 1 },
                { item: EntityName.IBEX_HORN, quantity: 1 },
              ],
            },
            {
              tier: 5,
              output: EntityName.POTION8,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.ERGOT, quantity: 2 },
                { item: EntityName.RAT_CLAWS, quantity: 3 },
                { item: EntityName.HENBANE, quantity: 1 },
              ],
            },
            {
              tier: 5,
              output: EntityName.POTION9,
              quantity: 1,
              ingredients: [
                { item: EntityName.VIAL, quantity: 1 },
                { item: EntityName.SHADOW_WANDERER, quantity: 1 },
                { item: EntityName.WANDERERS_GIFT, quantity: 1 },
                { item: EntityName.ERGOT, quantity: 1 },
                { item: EntityName.BONE, quantity: 3 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Odda",
      displayName: "Herbalist",
      description: "A village healer who brews potions from gathered herbs.",
    },
    topics: oddaTopics,
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "Emy's grandmother. She bought her last bottle here. *pause* I sold it to her. I told her the price, too.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          topics: false,
          salience: 2,
          when: {
            bond: { [EntityName.HERBALIST]: BOND_FRIEND },
            unflags: [StoryFlag.ODDA_CONFESSED],
          },
          story: [flagSet(StoryFlag.ODDA_CONFESSED)],
        },
        {
          text: "*sits down* Then it's over. For her, at least.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          topics: false,
          salience: 4,
          when: {
            flags: [StoryFlag.GRANDMOTHER_FREED, StoryFlag.ODDA_CONFESSED],
            unflags: [StoryFlag.ODDA_RELIEF],
          },
          story: [
            flagSet(StoryFlag.ODDA_RELIEF),
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.ODDA_TOLD_EMY,
              scope: StoryScope.WORLD,
            },
          ],
        },
        {
          text: "I told Emy. About the bottle. I owed her that much.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          topics: false,
          salience: 2,
          when: {
            flags: [StoryFlag.ODDA_RELIEF],
            unflags: [StoryFlag.ODDA_LATER],
          },
          story: [flagSet(StoryFlag.ODDA_LATER)],
        },
        {
          text: "Those friends of Asselme's want twenty bottles of the deep stuff. Nobody needs twenty.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: { tier: 2, unflags: [StoryFlag.ODDA_ORDERS] },
          story: [flagSet(StoryFlag.ODDA_ORDERS)],
        },
        {
          text: "I sold it to them. The market house needed the coin. *looks away*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            flags: [StoryFlag.ODDA_ORDERS],
            facts: { [FactName.VILLAGE]: VillageState.STRAINED },
          },
        },
        {
          text: "I told them I'm out. I'm not out.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.ODDA_ORDERS] },
        },
      ],
      [NodeId.STORY]: {
        text: "Potions, mostly. A drop of the right brew and you'll sleep softly, or wake somewhere you've never been.",
        choices: [
          {
            text: "Any tips for a forager?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "Blue lotus grows where the water sits still. Belladonna is different: beautiful, deadly, and it only forgives a careful hand.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.BLACKSMITH]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 1,
              output: EntityName.HAMMER,
              quantity: 1,
              ingredients: [{ item: EntityName.WOOD, quantity: 2 }],
            },
            {
              tier: 1,
              output: EntityName.COMPASS,
              quantity: 1,
              ingredients: [
                { item: EntityName.IRON1, quantity: 1 },
                { item: EntityName.GLASS, quantity: 1 },
              ],
            },
            {
              tier: 1,
              output: EntityName.MAP,
              quantity: 1,
              ingredients: [{ item: EntityName.DEER_HIDE, quantity: 1 }],
            },
            {
              tier: 1,
              output: EntityName.AXE,
              quantity: 1,
              ingredients: [
                { item: EntityName.WOOD, quantity: 2 },
                { item: EntityName.IRON1, quantity: 1 },
              ],
            },
            {
              tier: 1,
              output: EntityName.TUNIC,
              quantity: 1,
              ingredients: [{ item: EntityName.DEER_HIDE, quantity: 2 }],
            },
            {
              tier: 2,
              output: EntityName.LANTERN,
              quantity: 1,
              ingredients: [
                { item: EntityName.IRON1, quantity: 2 },
                { item: EntityName.GLASS, quantity: 4 },
              ],
            },
            {
              tier: 2,
              output: EntityName.HOE,
              quantity: 1,
              ingredients: [
                { item: EntityName.WOOD, quantity: 2 },
                { item: EntityName.IRON1, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.PICKAXE,
              quantity: 1,
              ingredients: [
                { item: EntityName.WOOD, quantity: 2 },
                { item: EntityName.IRON1, quantity: 2 },
              ],
            },
            {
              tier: 2,
              output: EntityName.VEST,
              quantity: 1,
              ingredients: [
                { item: EntityName.FOX_PELT, quantity: 1 },
                { item: EntityName.BEAR_PELT, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.WATERING_CAN,
              quantity: 1,
              ingredients: [{ item: EntityName.IRON1, quantity: 2 }],
            },
            {
              tier: 2,
              output: EntityName.BUCKET,
              quantity: 1,
              ingredients: [{ item: EntityName.IRON1, quantity: 2 }],
            },
            {
              tier: 4,
              output: EntityName.SMOKER,
              quantity: 1,
              ingredients: [
                { item: EntityName.IRON1, quantity: 2 },
                { item: EntityName.DEER_HIDE, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.BUTCHERS_KNIFE,
              quantity: 1,
              ingredients: [
                { item: EntityName.WOOD, quantity: 1 },
                { item: EntityName.IRON1, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.SHEARS,
              quantity: 1,
              ingredients: [{ item: EntityName.IRON1, quantity: 2 }],
            },
            {
              tier: 2,
              output: EntityName.FISHING_ROD,
              quantity: 1,
              ingredients: [
                { item: EntityName.WOOD, quantity: 2 },
                { item: EntityName.FISHING_HOOK, quantity: 1 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 20,
          offsetY: 20,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Barren",
      displayName: "Blacksmith",
      description: "A sturdy smith who forges tools and weapons from raw ore.",
    },
    topics: [
      { text: "What do you make here?", next: NodeId.STORY },
      { text: "About the forge", next: FORGE },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "A bucket. *eyes you* Who are you milking?",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            carrying: { [EntityName.BUCKET]: 1 },
            unflags: [StoryFlag.BARREN_BUCKET],
          },
          story: [
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.BARREN_BUCKET,
              scope: StoryScope.PLAYER,
            },
          ],
        },
      ],
      [FORGE]: opens(
        EntityName.BLACKSMITH,
        StoryFlag.FORGE_OPEN,
        "Nobody works my forge. Not yet, anyway.",
        "*wipes his hands on his apron* Ore and wood in, iron out by morning. Don't touch my bellows.",
        "Forge is yours too now. Keep it fed.",
      ),
      [NodeId.STORY]: {
        text: "I bend iron, that's the short of it. Axes for the woodcutters, hoes for the farmers, a lantern for anyone fool enough to wander after dark.",
        choices: [
          {
            text: "Any advice for me?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "Don't bring me rusted scrap and expect a blade. Good iron and seasoned wood is all I ask. Two lengths of wood and a bar of iron, and you'll walk off with an axe that truly bites.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.TANNER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 2,
              output: EntityName.BACKPACK,
              quantity: 1,
              ingredients: [
                { item: EntityName.DEER_HIDE, quantity: 6 },
                { item: EntityName.WOOD, quantity: 4 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 20,
          offsetY: 20,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WORKING],
    behaviors: [
      {
        name: BehaviorName.STAY,
        config: { state: StateName.WORKING, map: MapName.BLACKSMITH_HOUSE },
      },
    ],
    metadata: {
      name: "Tarro",
      displayName: "Tanner",
      description:
        "The smith's helping hand, curing hides into leather by the forge.",
    },
    topics: [{ text: "You work for the smith?", next: NodeId.STORY }],
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "Nobody sits next to me. *sniffs his sleeve* Can't say I blame them.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { at: { [EntityName.TANNER]: SpotName.TAVERN_TARRO } },
        },
        {
          text: "*stops scraping* That's Bellan. *quietly* I never thought anyone would.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            carrying: { [EntityName.BELLAN_PELT]: 1 },
            unflags: [StoryFlag.TARRO_BELLAN],
          },
          story: [
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.TARRO_BELLAN,
              scope: StoryScope.PLAYER,
            },
          ],
        },
        {
          text: "*sets his cup down* That's Bellan. *quietly* I never thought anyone would.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: {
            carrying: { [EntityName.BELLAN_PELT]: 1 },
            unflags: [StoryFlag.TARRO_BELLAN],
            at: { [EntityName.TANNER]: SpotName.TAVERN_TARRO },
          },
          story: [
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.TARRO_BELLAN,
              scope: StoryScope.PLAYER,
            },
          ],
        },
      ],
      [NodeId.STORY]: {
        text: "I scrape and cure the hides he hasn't the patience for. Leather for grips, straps, bellows, all of it passes through my hands first.",
        choices: [
          {
            text: "Anything you're short of?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "Hides, always hides. Deer if you can manage it, though a fox pelt never goes to waste. Take them to the market house. The bookkeeper keeps the ledger.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.BOOKKEEPER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 54,
          height: 18,
          offsetX: 13,
          offsetY: 24,
          immovable: true,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Alya",
      displayName: "Bookkeeper",
      description:
        "Keeper of the market house ledgers, who knows what every stall owes and is owed.",
    },
    topics: bookkeeperTopics,
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "The camp boy said there was one of them among us. I wrote it down as gossip. I'll have to correct the ledger.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { tier: 2 },
        },
        {
          text: "I've started a page for you. *taps the ledger* Don't worry. It's mostly credit.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { bond: { [EntityName.BOOKKEEPER]: BOND_FRIEND } },
        },
      ],
      [NodeId.STORY]: {
        text: "Every sack, jar and barrel that crosses the market. Weights, prices, debts. If it was sold in this village, it is written down here.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.HELPER1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 8,
          offsetX: 15,
          offsetY: 26,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Enna",
      displayName: "Clerk",
      description:
        "One of the bookkeeper's clerks, copying the day's tallies into the ledger.",
    },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "Ugh, these numbers don't add up.",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "Wait... can that be? How would we even store this much of that?",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            facts: { [FactName.LAST_HAND_IN]: BIG_HAND_IN },
            unflags: [StoryFlag.ENNA_BIG_HAND_IN],
          },
          story: [
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.ENNA_BIG_HAND_IN,
              scope: StoryScope.PLAYER,
            },
          ],
        },
        {
          text: "There's flour in the ledger nobody delivered. Bread, too. I've counted three times.",
          choices: [
            {
              text: "It's the visitors. They're handing it out.",
              next: ENNA_RELIEF,
            },
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 1,
          when: { facts: { [FactName.VILLAGE]: VillageState.STRAINED } },
        },
      ],
      [ENNA_RELIEF]: {
        text: "*lets out a breath* So it's not me. Don't tell Alya I panicked.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { facts: { [FactName.VILLAGE]: VillageState.STRAINED } },
      },
    },
  },
  [EntityName.HELPER2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 8,
          offsetX: 7,
          offsetY: 26,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      displayName: "Clerk",
      description:
        "One of the bookkeeper's clerks, checking the market's weights and measures.",
    },
    topics: [{ text: "Busy day?", next: NodeId.STORY }],
    dialogue: {
      [NodeId.GREETING]: { ref: NodeId.GREETING },
      [NodeId.STORY]: {
        text: "Always. Someone has to check the stallholders' sums, and they are rarely in the village's favour.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.STUDENT]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 23,
          offsetY: 22,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Ila",
      displayName: "Student",
      description:
        "A young reader set on the city university, full of questions about books and wandering.",
    },
    topics: ilaTopics,
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: [
            "I wish I could go to the city one day and attend the university. They have a process to produce a hundred books at once. I wonder how that works.",
            "Ivro says there's one of them in the village already. People laugh at him. I don't.",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: [
            "I wish I could go to the city one day and attend the university. They have a process to produce a hundred books at once. I wonder how that works.",
            "Ivro says there's one of them in the village already. People laugh at him. I don't.",
            "They smile at everyone. They don't smile at me. I take that as a compliment.",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { tier: 2 },
        },
        ...tip(
          2,
          StoryFlag.ILA_TIP_GREASE,
          "Oil doesn't burn by itself. It waits for a spark. So does everything coated in it.",
          EntityName.SPELL_PAGE_GREASE,
        ),
        ...tip(
          3,
          StoryFlag.ILA_TIP_WATER,
          "Lightning looks for the shortest way down. Wet things are shorter.",
        ),
        ...tip(
          4,
          StoryFlag.ILA_TIP_LIGHT,
          "Shadows are only what's left where the light isn't. Make more light, and there are fewer of them to hide in.",
          EntityName.SPELL_PAGE_ILLUMINATE,
        ),
        ...tip(
          5,
          StoryFlag.ILA_TIP_CATCH,
          "You can't catch something that still has all its fight. That's true of fish, too.",
          EntityName.SPELL_PAGE_CATCH_SOUL,
        ),
        ...tip(
          6,
          StoryFlag.ILA_TIP_WEAKNESS,
          "Every creature has something it can't stand. Fire, cold. You just have to ask the right question.",
        ),
      ],
      [NodeId.STORY]: {
        text: "They say you can meet other wanderers if you manage to dream of the same location.",
        choices: [
          {
            text: "Do you think it really works?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "I think the hardest part must be remembering what you dreamt of afterwards.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.GLASSBLOWER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 1,
              output: EntityName.VIAL,
              quantity: 1,
              ingredients: [{ item: EntityName.GLASS, quantity: 1 }],
            },
            {
              tier: 1,
              output: EntityName.GLASS,
              quantity: 1,
              ingredients: [
                { item: EntityName.QUARTZ1, quantity: 4 },
                { item: EntityName.BONE, quantity: 2 },
              ],
            },
            {
              tier: 1,
              output: EntityName.BOTTLE,
              quantity: 1,
              ingredients: [{ item: EntityName.GLASS, quantity: 2 }],
            },
            {
              tier: 1,
              output: EntityName.JAR,
              quantity: 1,
              ingredients: [{ item: EntityName.GLASS, quantity: 2 }],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Lonna",
      displayName: "Glassblower",
      description: "A skilled artisan who crafts glass and vials from quartz.",
    },
    topics: [{ text: "What is it you craft?", next: NodeId.STORY }],
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "Only warm spot in the village is my furnace. Stay a while.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.COLD },
        },
        {
          text: "I dreamt of glass that wouldn't cool. Woke with my hands burning.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.SLEEPLESS },
        },
      ],
      [NodeId.STORY]: {
        text: "I coax glass out of quartz. There's a quiet magic in watching plain sand turn into something you can see clean through.",
        choices: [
          {
            text: "Where do I find good quartz?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "Caves have veins, but they're rarely uninhabited, and you'll need a pickaxe from Barren to break them. Until then, check what's lying in those caves, or try the goblins in the swamp. They hoard anything that glitters.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.GREENGROCER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 2,
              output: EntityName.CARROT_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.CARROT, quantity: 1 }],
            },
            {
              tier: 3,
              output: EntityName.TOMATO_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.TOMATO, quantity: 1 }],
            },
            {
              tier: 2,
              output: EntityName.CABBAGE_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.CABBAGE, quantity: 1 }],
            },
            {
              tier: 2,
              output: EntityName.BEAN_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.BEANS, quantity: 1 }],
            },
            {
              tier: 2,
              output: EntityName.POTATO_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.POTATO, quantity: 1 }],
            },
            {
              tier: 2,
              output: EntityName.ONION_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.ONION, quantity: 1 }],
            },
            {
              tier: 4,
              output: EntityName.CHEESE,
              quantity: 1,
              ingredients: [{ item: EntityName.MILK, quantity: 4 }],
            },
            {
              tier: 3,
              output: EntityName.RASPBERRY_JAM,
              quantity: 1,
              ingredients: [
                { item: EntityName.RASPBERRY, quantity: 5 },
                { item: EntityName.JAR, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.STRAWBERRY_JAM,
              quantity: 1,
              ingredients: [
                { item: EntityName.STRAWBERRY, quantity: 5 },
                { item: EntityName.JAR, quantity: 1 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Aurin",
      displayName: "Greengrocer",
      description: "A trader who supplies fresh produce to villagers.",
    },
    topics: [
      { text: "Where do you get your goods from?", next: NodeId.STORY },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "Not a bowl of pottage left in the village. And I'm not eating venison, before you ask.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { craving: true },
        },
        {
          text: "Three days now and nobody's asked me for a cut of anything. *smiles to herself*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            facts: { [FactName.MEATLESS]: 3 },
            unflags: [StoryFlag.AURIN_CHARM, StoryFlag.AURIN_STREAK],
          },
          story: [flagSet(StoryFlag.AURIN_STREAK)],
        },
        {
          text: "A whole week, and not one animal on a plate. *unties a cord from her neck* My grandmother carved this. She said animals can tell who means them no harm. I think they'll see it in you.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            facts: { [FactName.MEATLESS]: 7 },
            bond: { [EntityName.GREENGROCER]: BOND_FRIEND },
            unflags: [StoryFlag.AURIN_CHARM],
          },
          story: [
            {
              name: StoryEffectName.ITEM_GIVE,
              item: EntityName.CARVED_CHARM,
              quantity: 1,
            },
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.AURIN_CHARM,
              scope: StoryScope.WORLD,
            },
          ],
        },
        {
          text: "Keep it close. They'll know.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: {
            flags: [StoryFlag.AURIN_CHARM],
            carrying: { [EntityName.CARVED_CHARM]: 1 },
          },
        },
      ],
      [NodeId.STORY]: {
        text: "I've got a farm up north, but I haven't been up there much lately. Someone's got to mind the shop... You're welcome to use the plots yourself if you fancy growing something.",
        choices: [
          {
            text: "What sells best?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "Tomatoes, carrots, anything with a bit of soil still on it. People keep asking me for venison. *wrinkles her nose* They can ask the hunters.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.FISHWIFE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Ebetha",
      displayName: "Fishwife",
      description:
        "Keeper of the scales, who weighs every catch and remembers the best of them.",
    },
    topics: fishwifeTopics,
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: {
            [Mood.HUNGRY]: [
              "Anything in the creel? The village is going without.",
              "Fish, please. Folk are getting thin.",
            ],
            [Mood.COLD]: [
              "*blows on her hands* Water's like ice today. Caught much?",
              "Cold work, this. What have you got?",
            ],
            [Mood.THIRSTY]: [
              "Dry as old netting round here. What's in the creel?",
              "*swallows* Never mind me. Show me your catch.",
            ],
            [Mood.SLEEPLESS]:
              "Up all night. Even the fish looked tired this morning.",
            [Mood.HAPPY]: [
              "The village eats well. Let's see what you've landed.",
              "Ah, the angler! Anything worth weighing?",
              "Small ones feed the village. Big ones get you something.",
            ],
          },
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "Fish again. I gut them all day, I don't want to eat them too.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { craving: true, tier: 2 },
        },
      ],
      [NodeId.STORY]: {
        text: "Since my mother's hands got too stiff for gutting. She still checks my weights when she thinks I'm not looking.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.BAKER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 2,
              output: EntityName.WHEAT_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.WHEAT, quantity: 1 }],
            },
            {
              tier: 3,
              output: EntityName.BREAD,
              quantity: 1,
              ingredients: [{ item: EntityName.FLOUR, quantity: 3 }],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Aunne",
      displayName: "Baker",
      description: "A warm-hearted baker who turns grain into bread for all.",
    },
    topics: [{ text: "About the windmill", next: WINDMILL }],
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "Not a pancake left in the village. I bake all day and can't get anything sweet for myself.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { craving: true },
        },
        {
          text: "Every loaf's spoken for before it's out of the oven.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.HUNGRY },
        },
        {
          text: "Come back at dawn. First loaf's always the best.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { mood: Mood.HAPPY },
        },
        {
          text: "I don't want to know where they gathered their bread.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { tier: 2 },
        },
      ],
      [WINDMILL]: opens(
        EntityName.BAKER,
        StoryFlag.WINDMILL_OPEN,
        "The windmill's locked. I keep the key, and I'm particular about who turns it.",
        "You've been good to this village. *takes a key from her apron* The windmill. Grind what you need, and bring me some of the flour.",
        "Mind the hopper lid. It sticks.",
      ),
    },
  },
  [EntityName.COOK]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 1,
              output: EntityName.ROAST_GAME,
              quantity: 1,
              ingredients: [
                { item: EntityName.GAME_MEAT, quantity: 1 },
                { item: EntityName.RASPBERRY, quantity: 2 },
              ],
            },
            {
              tier: 1,
              output: EntityName.ROAST_GAME,
              quantity: 1,
              ingredients: [
                { item: EntityName.GAME_MEAT, quantity: 1 },
                { item: EntityName.STRAWBERRY, quantity: 2 },
              ],
            },
            {
              tier: 1,
              output: EntityName.MUSHROOM_ROAST,
              quantity: 1,
              ingredients: [
                { item: EntityName.BEARDED_TOOTH_FUNGUS, quantity: 1 },
                { item: EntityName.HAZELNUT, quantity: 2 },
              ],
            },
            {
              tier: 2,
              output: EntityName.BEEF_STEW,
              quantity: 1,
              ingredients: [
                { item: EntityName.BEEF, quantity: 1 },
                { item: EntityName.CARROT, quantity: 2 },
              ],
            },
            {
              tier: 2,
              output: EntityName.FRIED_FISH,
              quantity: 1,
              ingredients: [
                { item: EntityName.FISH_MEAT, quantity: 1 },
                { item: EntityName.FLOUR, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.POTTAGE,
              quantity: 1,
              ingredients: [
                { item: EntityName.BEANS, quantity: 2 },
                { item: EntityName.CABBAGE, quantity: 1 },
                { item: EntityName.CARROT, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.FISH_SOUP,
              quantity: 1,
              ingredients: [
                { item: EntityName.FISH_MEAT, quantity: 1 },
                { item: EntityName.POTATO, quantity: 1 },
                { item: EntityName.ONION, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.BERRY_PORRIDGE,
              quantity: 1,
              ingredients: [
                { item: EntityName.FLOUR, quantity: 1 },
                { item: EntityName.MILK, quantity: 1 },
                { item: EntityName.RASPBERRY, quantity: 1 },
                { item: EntityName.HAZELNUT, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.BERRY_PORRIDGE,
              quantity: 1,
              ingredients: [
                { item: EntityName.FLOUR, quantity: 1 },
                { item: EntityName.MILK, quantity: 1 },
                { item: EntityName.STRAWBERRY, quantity: 1 },
                { item: EntityName.HAZELNUT, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.ROAST_CHICKEN,
              quantity: 1,
              ingredients: [
                { item: EntityName.POULTRY, quantity: 1 },
                { item: EntityName.BREAD, quantity: 1 },
                { item: EntityName.CARROT, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.PANCAKES,
              quantity: 1,
              ingredients: [
                { item: EntityName.FLOUR, quantity: 1 },
                { item: EntityName.EGG, quantity: 2 },
                { item: EntityName.MILK, quantity: 1 },
                { item: EntityName.RASPBERRY_JAM, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.PANCAKES,
              quantity: 1,
              ingredients: [
                { item: EntityName.FLOUR, quantity: 1 },
                { item: EntityName.EGG, quantity: 2 },
                { item: EntityName.MILK, quantity: 1 },
                { item: EntityName.STRAWBERRY_JAM, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.FISH_AND_CHIPS,
              quantity: 1,
              ingredients: [
                { item: EntityName.FISH_MEAT, quantity: 1 },
                { item: EntityName.POTATO, quantity: 2 },
                { item: EntityName.FLOUR, quantity: 1 },
                { item: EntityName.BEER, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.BEER_BRAISED_BEEF,
              quantity: 1,
              ingredients: [
                { item: EntityName.BEEF, quantity: 1 },
                { item: EntityName.ONION, quantity: 2 },
                { item: EntityName.BEER, quantity: 1 },
              ],
            },
            {
              tier: 3,
              output: EntityName.VEGETABLE_HOTPOT,
              quantity: 1,
              ingredients: [
                { item: EntityName.POTATO, quantity: 1 },
                { item: EntityName.ONION, quantity: 1 },
                { item: EntityName.CARROT, quantity: 1 },
                { item: EntityName.TOMATO, quantity: 1 },
              ],
            },
            {
              tier: 4,
              output: EntityName.PORK_SAUERKRAUT,
              quantity: 1,
              ingredients: [
                { item: EntityName.PORK, quantity: 1 },
                { item: EntityName.CABBAGE, quantity: 2 },
              ],
            },
            {
              tier: 4,
              output: EntityName.CHEESE_TART,
              quantity: 1,
              ingredients: [
                { item: EntityName.FLOUR, quantity: 1 },
                { item: EntityName.EGG, quantity: 1 },
                { item: EntityName.CHEESE, quantity: 1 },
              ],
            },
            {
              tier: 4,
              output: EntityName.HONEY_HAM,
              quantity: 1,
              ingredients: [
                { item: EntityName.PORK, quantity: 1 },
                { item: EntityName.HONEY, quantity: 1 },
              ],
            },
            {
              tier: 4,
              output: EntityName.SMOKED_SAUSAGE,
              quantity: 1,
              ingredients: [
                { item: EntityName.PORK, quantity: 1 },
                { item: EntityName.ONION, quantity: 1 },
                { item: EntityName.WOOD, quantity: 1 },
              ],
            },
            {
              tier: 4,
              output: EntityName.POTATO_GRATIN,
              quantity: 1,
              ingredients: [
                { item: EntityName.POTATO, quantity: 2 },
                { item: EntityName.MILK, quantity: 1 },
                { item: EntityName.CHEESE, quantity: 1 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 16,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      displayName: "Cook",
      description: "Cooks whatever the village has in store, to order.",
    },
    dialogue: {
      [NodeId.GREETING]: [{ ref: NodeId.GREETING }],
    },
  },
  [EntityName.WEAVER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 3,
              output: EntityName.WOOL_CLOAK,
              quantity: 1,
              ingredients: [{ item: EntityName.WOOL, quantity: 8 }],
            },
            {
              tier: 4,
              output: EntityName.ROBE3,
              quantity: 1,
              ingredients: [
                { item: EntityName.DEER_HIDE, quantity: 5 },
                { item: EntityName.RAT_CLAWS, quantity: 10 },
                { item: EntityName.ERGOT, quantity: 4 },
              ],
            },
            {
              tier: 1,
              output: EntityName.ROBE4,
              quantity: 1,
              ingredients: [
                { item: EntityName.FOX_PELT, quantity: 5 },
                { item: EntityName.SUNFLOWER, quantity: 10 },
                { item: EntityName.DAFFODIL, quantity: 4 },
              ],
            },
            {
              tier: 2,
              output: EntityName.ROBE1,
              quantity: 1,
              ingredients: [
                { item: EntityName.BLUE_LOTUS, quantity: 20 },
                { item: EntityName.WOLF_PELT, quantity: 6 },
                { item: EntityName.WANDERERS_CLOTH, quantity: 4 },
              ],
            },
            {
              tier: 3,
              output: EntityName.ROBE2,
              quantity: 1,
              ingredients: [
                { item: EntityName.TROLL_SCALES, quantity: 10 },
                { item: EntityName.CAVEFISH, quantity: 6 },
                { item: EntityName.BEAR_PELT, quantity: 5 },
                { item: EntityName.PLUME, quantity: 4 },
              ],
            },
            {
              tier: 3,
              output: EntityName.ROBE5,
              quantity: 1,
              ingredients: [
                { item: EntityName.BELLAN_PELT, quantity: 1 },
                { item: EntityName.BEAR_PELT, quantity: 4 },
                { item: EntityName.WOOL, quantity: 10 },
                { item: EntityName.AZURITE1, quantity: 5 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 20,
          offsetY: 20,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Irelle",
      displayName: "Weaver",
      description: "A quiet weaver who works dreams into cloth.",
    },
    dialogue: {
      [NodeId.GREETING]: [
        {
          ref: NodeId.GREETING,
        },
        {
          text: "Most folk see a blanket. You look at the knots. *almost smiles*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            unflags: [StoryFlag.IRELLE_WEAVE],
            bond: { [EntityName.WEAVER]: BOND_FRIEND },
          },
        },
        {
          text: "Those visitors' coats. *fingers the cloth you brought* Same weave. Same knots.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: {
            tier: 2,
            stock: { [EntityName.WANDERERS_CLOTH]: 1 },
            unflags: [StoryFlag.IRELLE_WEAVE],
          },
          story: [flagSet(StoryFlag.IRELLE_WEAVE)],
        },
        {
          text: "I've seen that weave somewhere else. In a dream. *pulls her shawl closer*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            flags: [StoryFlag.IRELLE_WEAVE],
            bond: { [EntityName.WEAVER]: BOND_FRIEND },
          },
        },
        {
          text: "Don't tell them I said anything. Please.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.IRELLE_WEAVE] },
        },
      ],
    },
  },
  [EntityName.BEVERAGE_SALER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      {
        name: ComponentName.CRAFTER,
        config: {
          recipes: [
            {
              tier: 2,
              output: EntityName.GRAPE_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.GRAPE, quantity: 1 }],
            },
            {
              tier: 3,
              output: EntityName.WINE,
              quantity: 1,
              ingredients: [
                { item: EntityName.GRAPE, quantity: 5 },
                { item: EntityName.BOTTLE, quantity: 1 },
              ],
            },
            {
              tier: 2,
              output: EntityName.HOPS_SEED,
              quantity: 5,
              ingredients: [{ item: EntityName.HOPS, quantity: 1 }],
            },
            {
              tier: 3,
              output: EntityName.BEER,
              quantity: 1,
              ingredients: [
                { item: EntityName.HOPS, quantity: 5 },
                { item: EntityName.WHEAT, quantity: 3 },
                { item: EntityName.BOTTLE, quantity: 1 },
              ],
            },
            {
              tier: 5,
              output: EntityName.MEAD,
              quantity: 1,
              ingredients: [
                { item: EntityName.HONEY, quantity: 3 },
                { item: EntityName.BOTTLE, quantity: 1 },
              ],
            },
            {
              tier: 5,
              output: EntityName.BRANDY,
              quantity: 1,
              ingredients: [
                { item: EntityName.WINE, quantity: 2 },
                { item: EntityName.BOTTLE, quantity: 1 },
              ],
            },
          ] satisfies Recipe[],
        },
      },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    metadata: {
      name: "Garleas",
      displayName: "Beverage seller",
      description:
        "A vendor who mixes and sells refreshing drinks for villagers.",
    },
    topics: [
      {
        text: "Are you drinking all of this on your own?",
        next: NodeId.STORY,
        when: { craving: false },
      },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        {
          text: "Slept? I closed my eyes. Different thing.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.SLEEPLESS },
        },
        {
          text: "They know the voice. They call it the Daeowol. *quietly* I thought that was a tale for children.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: { leaning: true },
        },
        ...named(
          "Poured one for the Almsfolk. Nice enough. Didn't stay.",
          "Poured one for the Ed Tar. *shrugs* Blood ghosts, the old ones call them. They tip well.",
          1,
          { mood: Mood.HAPPY },
        ),
        {
          text: "*looks into his empty cup* Out of wine. That's a first.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: { craving: true },
        },
        {
          text: "Slept through. First time since the ford. *frowns at his cup* Strange taste, waking clear.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: { facts: { [FactName.RESTED]: 3 } },
        },
      ],
      [NodeId.STORY]: {
        text: "*takes a long sip from his cup* ... *quiet burp*",
        choices: [
          {
            text: "Your daughter worries about you.",
            next: NodeId.QUEST,
            when: { bond: { [EntityName.CITIZEN11]: 1 } },
          },
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "*waves a hand* She worries too much, that one.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
            effects: [{ name: DialogueEffectName.CONVERSATION_END }],
          },
        ],
      },
    },
  },
  [EntityName.HOST]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Aubrel", displayName: "Innkeeper" },
    topics: aubrelTopics,
    dialogue: {
      [NodeId.GREETING]: [
        { ref: NodeId.GREETING },
        aubrelNews(
          [
            "Cart came up the coast road yesterday. Salt, nails, and a driver who wouldn't stop talking about the weather.",
            "The ford's up again. Anything heavier than a mule waits on the far side.",
            "Someone in the city printed a hundred copies of the same book. A hundred. Who's going to read them all?",
          ],
          {},
        ),
        aubrelNews(
          [
            "Word is the ford-keeper hasn't slept a full night since spring. Says something stands on the far bank and watches.",
            "Traveller swore three villages east of here have emptied out. Not burned, not robbed. Just nobody there.",
            "They say whole towns out west share their stores now. Fairly, they say. *wipes the cup* Fair to whom?",
          ],
          { tier: 2 },
        ),
        aubrelNews(
          [
            "Man in the corner said a name in his sleep last night. The whole room went quiet. Nobody would tell me what it was.",
            "Heard there's a dreamer in the city who never woke. They keep her in a glass room and write down what she says.",
            "Folk say if you dream the same place three nights running, you've been invited.",
          ],
          { tier: 3 },
        ),
        aubrelNews(
          [
            "Fewer travellers this week. The ones who come pay in bread, not coin.",
          ],
          { facts: { [FactName.VILLAGE]: VillageState.STRAINED } },
          1,
        ),
        ...named(
          "The Almsfolk asked for the back room. I told them it's taken. *glances at the closed door* It isn't.",
          "The Ed Tar asked for the back room again. Blood ghosts in my tavern. *wipes the same cup again*",
        ),
        {
          text: "Took their coin for the back room. Coin's coin. *wipes the same cup again*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { facts: { [FactName.VILLAGE]: VillageState.STRAINED } },
        },
      ],
      [ERRAND_OFFER]: {
        text: "{for} is after {items}. Bring {them} here and I'll see you right.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { errand: ErrandState.NONE },
        story: [{ name: StoryEffectName.ERRAND_START }],
      },
      [ERRAND_CHECK]: {
        text: "{for} still wants {items}. No rush. *glances at the door*",
        choices: [
          { text: "I can't do it.", next: ERRAND_DROP },
          { ref: ChoiceId.GOODBYE },
        ],
        when: { errand: ErrandState.ACTIVE },
      },
      [ERRAND_DROP]: {
        text: "*shrugs* Someone else will. There's always someone else.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { errand: ErrandState.ACTIVE },
        story: [{ name: StoryEffectName.ERRAND_DROP }],
      },
      [ERRAND_DONE]: {
        text: "*counts them twice* That'll do. Here, {reward}. Don't tell the others.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { errand: ErrandState.READY },
        story: [{ name: StoryEffectName.ERRAND_FINISH }],
      },
      [AUBREL_IVRO]: {
        text: "Ivro was right, then. Don't tell him I said so.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { tier: 2 },
      },
    },
  },
  [EntityName.CITIZEN1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 20, idle: { range: [6000, 12000] } },
      },
      { name: BehaviorName.PACE },
    ],
    metadata: { name: "Emy" },
    topics: emyTopics,
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "You've got that look about you. You're one of them, aren't you ... a dream wanderer?",
          choices: [
            {
              text: "How could you tell?",
              next: NodeId.STORY,
            },
            { ref: ChoiceId.GOODBYE },
          ],
        },
        {
          text: "Don't tell me to lie down. It's all still there when I close my eyes.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 0.7,
          when: { mood: Mood.SLEEPLESS },
        },
        {
          text: "I was walking behind Grandmother. I kept calling, but she only walked faster.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 0.8,
          when: {
            mood: Mood.SLEEPLESS,
            bond: { [EntityName.CITIZEN1]: BOND_FRIEND },
            unflags: [StoryFlag.SOULS_CAUGHT],
          },
        },
        {
          text: "I put her frame on the sill. She always liked the morning light.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 0.5,
          when: { flags: [StoryFlag.EMY_FRAME] },
        },
        {
          text: "Does she... no. I won't ask again.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 0.5,
          when: {
            flags: [StoryFlag.EMY_TOLD],
            unflags: [StoryFlag.EMY_FRAME],
          },
        },
        {
          text: "There are stones in the market house with people in them. *swallows* It makes me sick.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            stock: { [EntityName.SHADOW_WANDERER]: 1 },
            fresh: [StoryFlag.EMY_SOULS],
          },
          story: [flagSet(StoryFlag.EMY_SOULS)],
        },
        {
          text: "You put them there. Didn't you.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            stock: { [EntityName.SHADOW_WANDERER]: 1 },
            flags: [StoryFlag.SOULS_CAUGHT],
            fresh: [StoryFlag.EMY_SOULS],
          },
          story: [flagSet(StoryFlag.EMY_SOULS)],
        },
        {
          text: "After all that you've seen, I thought you might change.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: {
            flags: [StoryFlag.GRANDMOTHER_FREED],
            within: { flag: StoryFlag.SOULS_CAUGHT, days: 3 },
            fresh: [StoryFlag.EMY_AFTER],
          },
          story: [flagSet(StoryFlag.EMY_AFTER)],
        },
        {
          text: "Odda told me where Grandmother got her last bottle. *pause* I haven't decided what I think yet.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            flags: [StoryFlag.ODDA_TOLD_EMY],
            unflags: [StoryFlag.EMY_ODDA],
          },
          story: [flagSet(StoryFlag.EMY_ODDA)],
        },
      ],
      [EMY_FRAME]: {
        text: "*holds the frame for a long time* She kept this by her bed. I thought it was lost. Was she... was she frightened?",
        choices: [{ text: "No. She's at peace now.", next: EMY_PEACE }],
        when: {
          carrying: { [EntityName.OLD_FRAME]: 1 },
          unflags: [StoryFlag.EMY_FRAME],
        },
        story: [
          {
            name: StoryEffectName.ITEM_TAKE,
            item: EntityName.OLD_FRAME,
            quantity: 1,
          },
          {
            name: StoryEffectName.FLAG_SET,
            flag: StoryFlag.EMY_FRAME,
            scope: StoryScope.WORLD,
          },
          { name: StoryEffectName.BOND_ADD, amount: 3 },
        ],
      },
      [EMY_PEACE]: {
        text: "*holds it to her chest* Thank you. I mean it.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { flags: [StoryFlag.EMY_FRAME] },
      },
      [EMY_TELL]: [
        {
          text: "*frowns* I don't know you well enough to tell if that's true.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          story: [flagSet(StoryFlag.EMY_TOLD)],
        },
        {
          text: "You saw her. *nods slowly* I believe you. I don't know why, but I do.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            bond: { [EntityName.CITIZEN1]: 3 },
            unflags: [StoryFlag.SOULS_CAUGHT],
          },
          story: [
            flagSet(StoryFlag.EMY_TOLD),
            { name: StoryEffectName.BOND_ADD, amount: 2 },
          ],
        },
        {
          text: "There's no excuse for what you're doing. And now you make things up. Ugh, go away.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: { flags: [StoryFlag.SOULS_CAUGHT] },
          story: [flagSet(StoryFlag.EMY_TOLD)],
        },
      ],
      [NodeId.STORY]: {
        text: "My grandmother had the same stare. But she wandered too deep one time and never quite came back. Like she was never the same after. They say her mind still drifts somewhere out there.",
        choices: [
          {
            text: "You think she's still wandering the realm?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "I mean, I don't know, of course. I like to think so. Keep an eye out for her, would you? Maybe she's just forgotten her way home.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 20, idle: { range: [6000, 12000] } },
      },
      { name: BehaviorName.PACE },
    ],
    metadata: { name: "Faire" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: {
            [Mood.HAPPY]: [
              "I slept like a stone last night. Bliss.",
              "Morning. For once my head feels quiet.",
            ],
            [Mood.HUNGRY]: [
              "*presses a hand to her stomach* I can't sit still today. I haven't eaten.",
              "Don't mind me pacing. I haven't eaten.",
            ],
            [Mood.COLD]: [
              "*teeth chattering* There's a chill in me no fire seems to reach.",
              "I can't remember the last time I felt warm.",
            ],
            [Mood.THIRSTY]: [
              "My mouth's gone dry as chalk. Is there nothing left to drink in this village?",
              "*swallows hard* I keep dreaming of a cool cup of spring water.",
            ],
            [Mood.SLEEPLESS]:
              "I didn't dream last night. I didn't sleep long enough to.",
          },
          choices: [
            {
              text: {
                [Mood.HAPPY]: "Long may it last.",
                [Mood.COLD]: "You should sit by a fire for a while.",
                [Mood.THIRSTY]: "I'll see what I can find.",
              },
              next: NodeId.STORY,
            },
            {
              text: {
                [Mood.HUNGRY]: "Is it just the hunger, or something more?",
                [Mood.SLEEPLESS]: "What kept you up?",
              },
              next: NodeId.STORY,
              when: { bond: { [EntityName.CITIZEN2]: BOND_FRIEND } },
            },
            {
              ref: ChoiceId.GOODBYE,
            },
          ],
        },
        {
          text: "Strange. I dreamt about those goats, and here they are.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { tamed: { [EntityName.GOAT]: 1 } },
        },
      ],
      [NodeId.STORY]: {
        text: {
          [Mood.HAPPY]: "That would be almost too much to ask for.",
          [Mood.HUNGRY]:
            "There's something lurking in the darkness. Last night a hand reached up through the floor and grabbed for my ankle. I woke with my heart in my throat. *shivers* I really should eat something.",
          [Mood.COLD]:
            "*holds her hands out* It's not the kind of cold a fire fixes. It comes from inside, at night.",
          [Mood.THIRSTY]:
            "The well tastes of iron lately. I'd rather go without.",
          [Mood.SLEEPLESS]:
            "No dreams at all. Just lying there, waiting for something to reach up again.",
        },
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN3]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Duneas" },
    topics: [{ text: "Tell me about your adventures.", next: NodeId.STORY }],
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "*breathes in* Ah, nothing better than the sea breeze.",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "We ate better on ship's biscuit than this.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.HUNGRY },
        },
        {
          text: "Cold as the northern crossing. Ice on the rigging, every morning.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.COLD },
        },
        {
          text: "Water all around at sea, and not a drop to drink. Feels like that again.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.THIRSTY },
        },
        {
          text: "Can't sleep. Feels like the floor's rolling under me.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { mood: Mood.SLEEPLESS },
        },
      ],
      [NodeId.STORY]: {
        text: "I remember the first time I set foot on a ship. I was feverish with excitement, the air crackling... I could already picture us sailing to distant shores in the months to come...",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN4]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Ennor" },
    topics: [
      {
        text: "Listen",
        next: LISTEN,
        when: { at: { [EntityName.CITIZEN4]: ANCHOR } },
      },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "*grumbles, annoyed* ...I've work to do here. Can't you see that?",
          choices: [
            {
              ref: ChoiceId.GOODBYE,
            },
          ],
        },
        {
          text: "Sit. Don't talk. This one's new.",
          choices: [
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 1,
          when: { bond: { [EntityName.CITIZEN4]: BOND_FRIEND } },
        },
      ],
      [LISTEN]: listen(
        StoryFlag.ENNOR_LISTENED,
        "*plays on without looking up* ... You're still here. Good.",
        "*nods once and keeps playing*",
      ),
    },
  },
  [EntityName.CITIZEN5]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Mevy" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: [
            "If you find a left boot out in the woods, it's mine. Long story.",
            "I'd offer you a chair, but ... oh, no reason. I just don't want to.",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "The dog's gone, I hear. *almost smiles* My cat can come down off the roof.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.FENN_DOG], unflags: [StoryFlag.MEVY_CAT] },
          story: [flagSet(StoryFlag.MEVY_CAT)],
        },
        {
          text: "Wait, did YOU steal my boot?",
          choices: [
            { text: "Found it in the woods. It's yours.", next: MEVY_GIVE },
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 2,
          when: {
            carrying: { [EntityName.LEFT_BOOT]: 1 },
            unflags: [StoryFlag.MEVY_BOOT],
          },
        },
        {
          text: "Two boots. Like a normal person. Don't make it weird.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.MEVY_BOOT] },
        },
      ],
      [MEVY_GIVE]: {
        text: "*snatches it, turns it over, sniffs it* ...It's been in a fox den. Of course it has. Thanks, I suppose.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: {
          carrying: { [EntityName.LEFT_BOOT]: 1 },
          unflags: [StoryFlag.MEVY_BOOT],
        },
        story: [
          {
            name: StoryEffectName.ITEM_TAKE,
            item: EntityName.LEFT_BOOT,
            quantity: 1,
          },
          { name: StoryEffectName.BOND_ADD, amount: 1 },
          flagSet(StoryFlag.MEVY_BOOT),
        ],
      },
    },
  },
  [EntityName.CITIZEN6]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Chronwen" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: {
            [Mood.HAPPY]:
              "I saw a bear in the woods once. I think I'd prefer it to a stranger. It didn't see me though, of course.",
            [Mood.HUNGRY]:
              "*stomach growls loudly* ...let's both pretend you didn't hear that.",
            [Mood.SLEEPLESS]:
              "Forgive my state. Sleep and I are not on speaking terms.",
            [Mood.COLD]:
              "*pulls the shawl tighter* Where I come from, the winters were worse. I tell myself that every morning. It helps a little less each time.",
            [Mood.THIRSTY]:
              "*clears throat* Forgive me. My mouth is dry as chalk, and talking to strangers does not help.",
          },
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "Daeowol? Where I come from, that is what you tell children who will not go to bed.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { tier: 2 },
        },
      ],
    },
  },
  [EntityName.CITIZEN7]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 20, idle: { range: [6000, 12000] } },
      },
      { name: BehaviorName.PACE },
    ],
    metadata: { name: "Esken" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "I'm counting my steps today. I was up to four thousand and... *frowns* ...you made me lose count.",
          choices: [
            {
              text: "Sorry. Why count steps?",
              next: NodeId.STORY,
            },
            {
              ref: ChoiceId.GOODBYE,
            },
          ],
        },
        {
          text: "Blank? *takes out a stub of chalk* I could fill that in for you. In paces.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            carrying: { [EntityName.MAP]: 1 },
            unflags: [StoryFlag.ESKEN_MAP],
          },
          story: [
            {
              name: StoryEffectName.FLAG_SET,
              flag: StoryFlag.ESKEN_MAP,
              scope: StoryScope.PLAYER,
            },
          ],
        },
        {
          text: "A hundred and thirty-one. *taps the chalk* Glimblid says I walk short. We're doing it again at dawn.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.ESKEN_GLIMBLID] },
        },
      ],
      [NodeId.STORY]: {
        text: "A wandering fellow swore the village is exactly a hundred and thirty-four paces wide. I mean to prove him wrong before supper.",
        choices: [
          {
            text: "It was Glimblid.",
            next: GLIMBLID,
            when: {
              flags: [StoryFlag.GLIMBLID_PACES],
              unflags: [StoryFlag.ESKEN_GLIMBLID],
            },
          },
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
      [GLIMBLID]: {
        text: "*stops counting* Glimblid? The duck man? *storms off* I'll show him paces.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        story: [
          {
            name: StoryEffectName.FLAG_SET,
            flag: StoryFlag.ESKEN_GLIMBLID,
            scope: StoryScope.PLAYER,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN8]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Ellin" },
    topics: [
      {
        text: "Listen",
        next: LISTEN,
        when: { at: { [EntityName.CITIZEN8]: ANCHOR } },
      },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "Shh, listen. *pause* I practised all week for this.",
          choices: [
            {
              ref: ChoiceId.GOODBYE,
            },
          ],
        },
        {
          text: "I wrote the middle part for you. Don't tell Ennor.",
          choices: [
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 1,
          when: { bond: { [EntityName.CITIZEN8]: BOND_FRIEND } },
        },
      ],
      [LISTEN]: listen(
        StoryFlag.ELLIN_LISTENED,
        "*plays with her eyes closed* ... *smiles* You stayed till the end.",
        "*plays the tune again, a little slower*",
      ),
    },
  },
  [EntityName.CITIZEN9]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Valen" },
    topics: [
      {
        text: "Here, I've got a spare hook.",
        next: VALEN_HOOK,
        when: {
          carrying: { [EntityName.FISHING_HOOK]: 1 },
          unflags: [StoryFlag.VALEN_HOOK],
        },
      },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "*sighs* How am I going to get another fishing hook...",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: [
            "Caught three perch today. Small ones. Grandma says they still count.",
            "Nothing bit today. I think the fish are scared of me now.",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 0.5,
          when: { flags: [StoryFlag.VALEN_HOOK] },
        },
        {
          text: "*grins* That's your biggest? I throw those back.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            flags: [StoryFlag.VALEN_HOOK],
            record: { [FishName.PERCH]: 0.01 },
            fresh: [StoryFlag.VALEN_RECORD],
          },
          story: [flagSet(StoryFlag.VALEN_RECORD)],
        },
        {
          text: "Well, my perch isn't that heavy. But I'm just a kid so it doesn't really count.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: {
            flags: [StoryFlag.VALEN_HOOK],
            record: { [FishName.PERCH]: VALEN_PERCH },
            fresh: [StoryFlag.VALEN_RECORD],
          },
          story: [flagSet(StoryFlag.VALEN_RECORD)],
        },
        {
          text: "The dog's gone. He used to follow me to the lake and steal the small ones.",
          choices: [
            {
              text: "He's at the camp, with Fenn.",
              next: VALEN_DOG,
              when: { flags: [StoryFlag.FENN_DOG_SEEN] },
            },
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 1,
          when: {
            flags: [StoryFlag.FENN_DOG],
            unflags: [StoryFlag.VALEN_DOG],
          },
        },
      ],
      [VALEN_HOOK]: {
        text: "*grabs it* A real one! *turns it over in his hands* I'm going to catch the biggest perch this lake has ever seen.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: {
          carrying: { [EntityName.FISHING_HOOK]: 1 },
          unflags: [StoryFlag.VALEN_HOOK],
        },
        story: [
          {
            name: StoryEffectName.ITEM_TAKE,
            item: EntityName.FISHING_HOOK,
            quantity: 1,
          },
          { name: StoryEffectName.BOND_ADD, amount: 2 },
          flagSet(StoryFlag.VALEN_HOOK),
        ],
      },
      [VALEN_DOG]: {
        text: "Really? *grins* So he's got someone. Do you think Fenn would let me visit?",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: {
          flags: [StoryFlag.FENN_DOG_SEEN],
          unflags: [StoryFlag.VALEN_DOG],
        },
        story: [flagSet(StoryFlag.VALEN_DOG)],
      },
    },
  },
  [EntityName.CITIZEN10]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Glimblid" },
    topics: [{ text: "You used to wander?", next: NodeId.STORY }],
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: [
            "Ah... the smell of cut grass and stacked wood on the cusp of summer. You must be a city dweller if you're unfamiliar with that.",
            "I once owned a ring that made me feel invincible. But I lost it in the river. *shakes head*",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "*tears off a corner of bread* Slowly now. There's enough.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            at: { [EntityName.CITIZEN10]: SpotName.LAKE_GLIMBLID },
            present: { [EntityName.DUCK]: 1 },
          },
        },
        {
          text: "*holds the bread out over the water* They were here every year. Every year.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            at: { [EntityName.CITIZEN10]: SpotName.LAKE_GLIMBLID },
            absent: [EntityName.DUCK],
          },
        },
      ],
      [NodeId.STORY]: {
        text: "I used to walk the whole coast. Measured this village once, too. A hundred and thirty-four paces, near enough.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        story: [
          {
            name: StoryEffectName.FLAG_SET,
            flag: StoryFlag.GLIMBLID_PACES,
            scope: StoryScope.PLAYER,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN11]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Malie" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "You've met my father, the one who runs the drink stall? *lowers her voice* I'm worried about him.",
          choices: malieChoices,
        },
        ...named(
          "Two of the Open Hand waited by the stall this morning. Not for Father. For me.",
          "The Ed Tar were at the stall again. *swallows* They knew my name.",
        ),
        {
          text: "They brought ribbon and honey. I didn't take it. *quietly* They said next time they wouldn't ask.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { facts: { [FactName.VILLAGE]: VillageState.STRAINED } },
        },
        {
          text: "I don't sleep at home any more. I stay where there are people.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: { facts: { [FactName.VILLAGE]: VillageState.SPLIT } },
        },
        {
          text: "They think I hear what he hears. That it runs in the family. *hugs herself* I don't even dream. Don't let them take me.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { tier: 2, bond: { [EntityName.CITIZEN11]: BOND_FRIEND } },
        },
        {
          text: MALIE_WHISTLING,
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: {
            facts: { [FactName.RESTED]: 3 },
            unflags: [StoryFlag.MALIE_THANKS],
          },
          story: [
            { name: StoryEffectName.BOND_ADD, amount: 1 },
            flagSet(StoryFlag.MALIE_THANKS),
          ],
        },
        {
          text: MALIE_WHISTLING,
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: {
            facts: { [FactName.RESTED]: 3 },
            flags: [StoryFlag.MALIE_THANKS],
          },
        },
      ],
      [NodeId.STORY]: {
        text: "He tastes more than he sells these days. Says the dreams go down easier when the world's a little blurry. But every morning he looks a year older. *sighs* I just want my old papa back.",
        choices: [
          {
            text: "Have you talked to him yet?",
            next: NodeId.QUEST,
          },
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
      [NodeId.QUEST]: {
        text: "I've tried. He just smiles and pours another. Maybe... maybe he'd listen to someone who isn't his daughter. Would you say something? Gently?",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN12]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 20, idle: { range: [6000, 12000] } },
      },
    ],
    metadata: { name: "Asselme" },
    topics: asselmeTopics,
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "You ever notice how the village looks different at dusk?",
          choices: [
            { text: "I've never thought about it. Why is that?", next: NodeId.STORY },
            { ref: ChoiceId.GOODBYE },
          ],
        },
        {
          text: "These are friends of mine. They brought bread. That's all, for now.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            tier: 2,
            at: { [EntityName.VISITOR1]: SpotName.ED_TAR_SQUARE },
          },
        },
        {
          text: "The camp boy? He watches me. *smiles* He's not wrong to.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { tier: 2 },
        },
      ],
      [ASSELME_CASE]: asselmeCase,
      [NodeId.STORY]: {
        text: "It's nightfall. That's when the real day begins, for some of us anyway. *winks* Sleep well, wanderer.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN13]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 20, idle: { range: [6000, 12000] } },
      },
      { name: BehaviorName.PACE },
    ],
    metadata: { name: "Tellis" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "I'm looking for a rare silver sword. It's hidden somewhere deep in the forest. But they say there are wolves lurking in the woods, so I'm unsure if it's worth the risk.",
          choices: [
            {
              text: "Maybe I can find it for you.",
              next: NodeId.QUEST,
            },
            {
              ref: ChoiceId.GOODBYE,
            },
          ],
        },
        {
          text: "I'm not tired. I'm keeping watch. *rubs his eyes*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1.5,
          when: { mood: Mood.SLEEPLESS },
        },
        {
          text: "I had the sword in my hand. I swung at him, and he never even turned around.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1.6,
          when: {
            mood: Mood.SLEEPLESS,
            bond: { [EntityName.CITIZEN13]: BOND_FRIEND },
          },
        },
        {
          text: "*stares* Is that... the Silver Sword of Inrah?",
          choices: [
            { text: "It's yours.", next: TELLIS_GIVE },
            { text: "I'm keeping it.", next: TELLIS_REFUSE },
          ],
          salience: 2,
          when: {
            carrying: { [EntityName.SILVER_SWORD]: 1 },
            unflags: [StoryFlag.TELLIS_GIVEN, StoryFlag.TELLIS_REFUSED],
          },
        },
        {
          text: "*turns his back on you*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 3,
          when: { within: { flag: StoryFlag.TELLIS_REFUSED, days: 7 } },
        },
        {
          text: "Hm. You again.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.TELLIS_REFUSED] },
        },
        {
          text: "Still carrying it, I see.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: {
            flags: [StoryFlag.TELLIS_REFUSED],
            carrying: { [EntityName.SILVER_SWORD]: 1 },
          },
        },
        {
          text: "I polish it every morning. Every single morning.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.TELLIS_GIVEN] },
        },
      ],
      [TELLIS_GIVE]: {
        text: "*takes it with both hands* I'll not forget this. Here, take this. Don't laugh. Wear it to bed and you'll sleep deeper than you ever have.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: {
          carrying: { [EntityName.SILVER_SWORD]: 1 },
          unflags: [StoryFlag.TELLIS_GIVEN, StoryFlag.TELLIS_REFUSED],
        },
        story: [
          {
            name: StoryEffectName.ITEM_TAKE,
            item: EntityName.SILVER_SWORD,
            quantity: 1,
          },
          {
            name: StoryEffectName.ITEM_GIVE,
            item: EntityName.NIGHTCAP,
            quantity: 1,
          },
          { name: StoryEffectName.BOND_ADD, amount: 3 },
          flagSet(StoryFlag.TELLIS_GIVEN),
        ],
      },
      [TELLIS_REFUSE]: {
        text: "*his jaw tightens* Then we have nothing to talk about.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: {
          unflags: [StoryFlag.TELLIS_GIVEN, StoryFlag.TELLIS_REFUSED],
        },
        story: [
          flagSet(StoryFlag.TELLIS_REFUSED),
          { name: StoryEffectName.BOND_CAP, max: BOND_FRIEND - 1 },
        ],
      },
      [NodeId.QUEST]: {
        text: "Hmm, I don't know if you're up for the task.",
        choices: [
          {
            ref: ChoiceId.GOODBYE,
          },
        ],
      },
    },
  },
  [EntityName.CITIZEN14]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Ivro" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "I can't stand village life. All the rules and regulations. And I don't trust anyone there. I'm sure there are cultists among them.",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "Now you listen.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: { tier: 2, unflags: [StoryFlag.IVRO_TOLD] },
          story: [flagSet(StoryFlag.IVRO_TOLD)],
        },
        {
          text: "Told you. Nobody listens to the camp.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          when: { tier: 2, flags: [StoryFlag.IVRO_TOLD] },
        },
      ],
    },
  },
  [EntityName.CITIZEN15]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 20,
          offsetY: 20,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Fenn" },
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: [
            "I ran from wolves once, barely escaped. Then I hid in a bush all day. I remember it was almost winter. I watched as the thin layer of snow from the previous evening melted in the day's warmth, and settled again when it snowed that night.",
            "Had a dog, once. He ran the same day I did. I like to think he found somewhere warmer.",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "*stares past you* Brin? *the dog sniffs the air, then sits at your feet* He's yours now, it seems. Can't blame him.",
          choices: [
            {
              text: "Give him something to stay for.",
              next: FENN_DOG,
              when: { carryingAny: MEATS },
            },
            { ref: ChoiceId.GOODBYE },
          ],
          salience: 2,
          when: {
            followed: [EntityName.DOG],
            unflags: [StoryFlag.FENN_DOG],
          },
        },
        {
          text: [
            "He sleeps across the tent door. Nothing gets in without him knowing.",
            "*scratches the dog's ears* He remembers me. Took him a while, but he does.",
          ],
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { flags: [StoryFlag.FENN_DOG] },
          story: [flagSet(StoryFlag.FENN_DOG_SEEN)],
        },
      ],
      [FENN_DOG]: {
        text: "*the dog eats from his hand* There. You stay now. *quietly* I didn't think I'd see him again.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: {
          followed: [EntityName.DOG],
          carryingAny: MEATS,
          unflags: [StoryFlag.FENN_DOG],
        },
        story: [
          { name: StoryEffectName.ITEM_TAKE_ANY, items: MEATS },
          { name: StoryEffectName.ANIMAL_SETTLE, animal: EntityName.DOG },
          flagSet(StoryFlag.FENN_DOG_SEEN),
          {
            name: StoryEffectName.FLAG_SET,
            flag: StoryFlag.FENN_DOG,
            scope: StoryScope.WORLD,
          },
          { name: StoryEffectName.BOND_ADD, amount: 2 },
        ],
      },
    },
  },
  [EntityName.CITIZEN16]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [
      {
        name: BehaviorName.STAY,
      },
    ],
    metadata: { name: "Lynha" },
    topics: lynhaTopics,
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "The rainy nights are tough, I won't lie. I hope we have enough firewood.",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "Ila talks about you. A lot. *looks away*",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { bond: { [EntityName.STUDENT]: BOND_FRIEND } },
        },
        {
          text: "If it rains tonight, there's room by the fire. Just so you know.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 2,
          when: { bond: { [EntityName.CITIZEN16]: BOND_FRIEND } },
        },
      ],
      [GIFT_WOOD]: {
        text: "*stacks it by the tent* That's tonight sorted. Thank you.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { carrying: { [EntityName.WOOD]: 5 }, fresh: [StoryFlag.LYNHA_GIFT] },
        story: [
          {
            name: StoryEffectName.ITEM_TAKE,
            item: EntityName.WOOD,
            quantity: 5,
          },
          { name: StoryEffectName.BOND_ADD, amount: 2 },
          flagSet(StoryFlag.LYNHA_GIFT),
        ],
      },
      [GIFT_BREAD]: {
        text: "Still warm. *breaks it in half* You'll have some too.",
        choices: [{ ref: ChoiceId.GOODBYE }],
        when: { carrying: { [EntityName.BREAD]: 1 }, fresh: [StoryFlag.LYNHA_GIFT] },
        story: [
          {
            name: StoryEffectName.ITEM_TAKE,
            item: EntityName.BREAD,
            quantity: 1,
          },
          { name: StoryEffectName.BOND_ADD, amount: 2 },
          flagSet(StoryFlag.LYNHA_GIFT),
        ],
      },
    },
  },
  [EntityName.VISITOR1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE],
    behaviors: [{ name: BehaviorName.STAY }],
    dialogue: {
      [NodeId.GREETING]: {
        text: [
          "Bread? There's plenty. Take some for the camp.",
          "We don't ask for anything. Not yet, and not much.",
        ],
        choices: [{ ref: ChoiceId.GOODBYE }],
      },
    },
    metadata: {
      displayName: "Visitor",
      description: "A friendly stranger in a long robe, here with bread.",
    },
  },
  [EntityName.VISITOR2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      { name: ComponentName.INTERACTABLE },
      { name: ComponentName.ANIMATION },
      {
        name: ComponentName.BODY,
        config: {
          width: 8,
          height: 12,
          offsetX: 12,
          offsetY: 12,
          pushable: false,
        },
      },
      { name: ComponentName.BEHAVIOR_QUEUE },
    ],
    states: [StateName.IDLE, StateName.WALKING],
    behaviors: [
      {
        name: BehaviorName.AMBLE,
        config: { radius: 24, idle: { range: [6000, 12000] } },
      },
    ],
    dialogue: {
      [NodeId.GREETING]: [
        {
          text: "Lovely village. Hard to keep it all fed, isn't it?",
          choices: [{ ref: ChoiceId.GOODBYE }],
        },
        {
          text: "We've been helping where we can. Someone has to.",
          choices: [{ ref: ChoiceId.GOODBYE }],
          salience: 1,
          when: { facts: { [FactName.VILLAGE]: VillageState.STRAINED } },
        },
      ],
    },
    metadata: {
      displayName: "Visitor",
      description: "A friendly stranger who walks the camp road.",
    },
  },
  [EntityName.PEOPLE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.AMBIENT_SOUND,
        config: {
          name: SoundName.PEOPLE,
          loop: true,
          running: true,
        },
      },
    ],
    states: [StateName.IDLE],
  },
};
