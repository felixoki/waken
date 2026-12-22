import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { conditions, StoryContext } from "./conditions";
import { configs } from "../configs";
import { topics } from "./topics";
import { BOND_FRIEND } from "../globals";
import {
  ANCHOR,
  DialogueChoice,
  DialogueNode,
  EntityName,
  FactName,
  Mood,
  NodeId,
  StoryFlag,
  VillageState,
  ErrandState,
  SpotName,
} from "../types";

const greeting = (name: EntityName): DialogueNode[] => {
  const def = configs.entities[name]?.dialogue?.[NodeId.GREETING];
  return (Array.isArray(def) ? def : [def]).filter(
    (entry): entry is DialogueNode => !!entry && !("ref" in entry),
  );
};

const context = (options: {
  bond?: Partial<Record<EntityName, number>>;
  flags?: StoryFlag[];
  carrying?: EntityName[];
  followed?: EntityName[];
  mood?: Mood;
  craving?: boolean;
  tier?: number;
  village?: VillageState;
  stock?: Partial<Record<EntityName, number>>;
  at?: Partial<Record<EntityName, SpotName>>;
  rested?: number;
  present?: Partial<Record<EntityName, number>>;
  tamed?: Partial<Record<EntityName, number>>;
}): StoryContext => ({
  facts: {
    [FactName.TIER]: options.tier ?? 1,
    [FactName.DAY]: 0,
    [FactName.LAST_HAND_IN]: 0,
    [FactName.VILLAGE]: options.village ?? VillageState.WHOLE,
    [FactName.MEATLESS]: 0,
    [FactName.RESTED]: options.rested ?? 0,
  },
  mood: options.mood ?? Mood.HAPPY,
  flagged: (flag) => options.flags?.includes(flag) ?? false,
  carrying: (name) => (options.carrying?.includes(name) ? 1 : 0),
  followed: (name) => options.followed?.includes(name) ?? false,
  errand: ErrandState.NONE,
  record: () => 0,
  bond: (name) => options.bond?.[name] ?? 0,
  since: () => undefined,
  craving: options.craving ?? false,
  leaning: false,
  stock: (name) => options.stock?.[name] ?? 0,
  present: (name) => options.present?.[name] ?? 0,
  tamed: (name) => options.tamed?.[name] ?? 0,
  raining: false,
  at: (name, spot) => (options.at?.[name] ?? ANCHOR) === spot,
});

describe("ila's tips", () => {
  const nodes = greeting(EntityName.STUDENT);

  test("a stranger hears her usual line", () => {
    assert.equal(conditions.pick(nodes, context({}))?.when, undefined);
  });

  test("the first tip comes at bond 2", () => {
    const node = conditions.pick(nodes, context({ bond: { [EntityName.STUDENT]: 2 } }));
    assert.deepEqual(node?.story?.[0], {
      name: "flag:set",
      flag: StoryFlag.ILA_TIP_GREASE,
      scope: "player",
    });
  });

  test("a carried page jumps the queue", () => {
    const node = conditions.pick(
      nodes,
      context({
        bond: { [EntityName.STUDENT]: 6 },
        carrying: [EntityName.SPELL_PAGE_CATCH_SOUL],
      }),
    );
    assert.equal(node?.when?.carrying?.[EntityName.SPELL_PAGE_CATCH_SOUL], 1);
  });

  test("each tip is told once", () => {
    const told = [
      StoryFlag.ILA_TIP_GREASE,
      StoryFlag.ILA_TIP_WATER,
      StoryFlag.ILA_TIP_LIGHT,
      StoryFlag.ILA_TIP_CATCH,
      StoryFlag.ILA_TIP_WEAKNESS,
    ];
    const node = conditions.pick(
      nodes,
      context({ bond: { [EntityName.STUDENT]: 10 }, flags: told }),
    );
    assert.equal(node?.when, undefined);
  });
});

describe("lynha", () => {
  const nodes = greeting(EntityName.CITIZEN16);

  test("is cool when the player is close to ila", () => {
    const node = conditions.pick(nodes, context({ bond: { [EntityName.STUDENT]: 5 } }));
    assert.match(String(node?.text), /Ila talks about you/);
  });

  test("her own friendship outweighs it", () => {
    const node = conditions.pick(
      nodes,
      context({ bond: { [EntityName.STUDENT]: 5, [EntityName.CITIZEN16]: 5 } }),
    );
    assert.match(String(node?.text), /room by the fire/);
  });
});

describe("cravings", () => {
  test("aurin complains when her pottage runs out", () => {
    const node = conditions.pick(
      greeting(EntityName.GREENGROCER),
      context({ craving: true, mood: Mood.HUNGRY }),
    );
    assert.match(String(node?.text), /pottage/);
  });

  test("aunne complains when the pancakes run out", () => {
    const node = conditions.pick(
      greeting(EntityName.BAKER),
      context({ craving: true, mood: Mood.HUNGRY }),
    );
    assert.match(String(node?.text), /pancake/);
  });

  test("garleas never says he slept well", () => {
    const node = conditions.pick(
      greeting(EntityName.BEVERAGE_SALER),
      context({ mood: Mood.SLEEPLESS }),
    );
    assert.match(String(node?.text), /closed my eyes/);
  });

  test("garleas minds his wine more than his sleep", () => {
    const node = conditions.pick(
      greeting(EntityName.BEVERAGE_SALER),
      context({ mood: Mood.HAPPY, craving: true }),
    );
    assert.match(String(node?.text), /Out of wine/);
  });
});

describe("opening the windmill and the forge", () => {
  const nodes = (name: EntityName, id: string): DialogueNode[] => {
    const def = configs.entities[name]?.dialogue?.[id];
    return (Array.isArray(def) ? def : [def]).filter(
      (entry): entry is DialogueNode => !!entry && !("ref" in entry),
    );
  };

  test("aunne keeps the windmill locked for strangers", () => {
    const node = conditions.pick(nodes(EntityName.BAKER, "windmill"), context({}));
    assert.match(String(node?.text), /locked/);
  });

  test("a friend gets the key, for the whole world", () => {
    const node = conditions.pick(
      nodes(EntityName.BAKER, "windmill"),
      context({ bond: { [EntityName.BAKER]: 5 } }),
    );
    assert.equal(node?.story?.[0]?.name, "flag:set");
    assert.equal((node?.story?.[0] as { scope: string }).scope, "world");
  });

  test("once open, everyone hears the after line", () => {
    const node = conditions.pick(
      nodes(EntityName.BLACKSMITH, "forge"),
      context({ flags: [StoryFlag.FORGE_OPEN] }),
    );
    assert.match(String(node?.text), /yours too/);
  });
});

describe("the ed tar arrive", () => {
  test("odda gets the order once, then says what she did with it", () => {
    const nodes = greeting(EntityName.HERBALIST);

    assert.match(String(conditions.pick(nodes, context({ tier: 2 }))?.text), /twenty bottles/);
    assert.match(
      String(conditions.pick(nodes, context({ tier: 2, flags: [StoryFlag.ODDA_ORDERS] }))?.text),
      /I'm not out/,
    );
    assert.match(
      String(
        conditions.pick(
          nodes,
          context({ tier: 2, flags: [StoryFlag.ODDA_ORDERS], village: VillageState.STRAINED }),
        )?.text,
      ),
      /sold it/,
    );
  });

  test("irelle only notices once the cloth is in the village", () => {
    const nodes = greeting(EntityName.WEAVER);

    assert.equal(conditions.pick(nodes, context({ tier: 2 })), null);
    assert.match(
      String(
        conditions.pick(nodes, context({ tier: 2, stock: { [EntityName.WANDERERS_CLOTH]: 1 } }))
          ?.text,
      ),
      /Same weave/,
    );
  });

  test("enna's numbers stop adding up when the village is strained", () => {
    const nodes = greeting(EntityName.HELPER1);

    assert.match(
      String(conditions.pick(nodes, context({ village: VillageState.STRAINED }))?.text),
      /nobody delivered/,
    );
  });
});

describe("the village learns their name", () => {
  const malie = greeting(EntityName.CITIZEN11).filter((node) => node.when);

  test("early on they are the open hand", () => {
    const node = conditions.pick(malie, context({ tier: 2 }));
    assert.match(String(node?.text), /Open Hand/);
  });

  test("once known they are the ed tar", () => {
    const node = conditions.pick(
      malie,
      context({ tier: 2, flags: [StoryFlag.ED_TAR_KNOWN] }),
    );
    assert.match(String(node?.text), /Ed Tar/);
  });
});

describe("asselme makes his case in order", () => {
  const nodes = (configs.entities[EntityName.CITIZEN12]?.dialogue?.["asselme:case"] ?? []) as DialogueNode[];

  test("he starts with the roads", () => {
    assert.match(String(conditions.pick(nodes, context({}))?.text), /roads safe/);
  });

  test("then the stores", () => {
    const node = conditions.pick(
      nodes,
      context({ flags: [StoryFlag.ASSELME_CASE_1] }),
    );
    assert.match(String(node?.text), /stores run low/);
  });

  test("once he has said it all, any of it again", () => {
    const told = [
      StoryFlag.ASSELME_CASE_1,
      StoryFlag.ASSELME_CASE_2,
      StoryFlag.ASSELME_CASE_3,
      StoryFlag.ASSELME_CASE_4,
      StoryFlag.ASSELME_CASE_5,
    ];
    const node = conditions.pick(nodes, context({ flags: told }));
    assert.equal(Array.isArray(node?.text), true);
  });
});

describe("replies belong to the line, topics to the villager", () => {
  const offered = (name: EntityName, story: StoryContext) => {
    const node = conditions.pick(greeting(name), story)!;
    const choices = topics
      .offer(node, NodeId.GREETING, configs.entities[name]?.topics)
      .filter(
        (choice): choice is DialogueChoice =>
          !("ref" in choice) && conditions.passes(choice.when, story),
      )
      .map((choice) => String(choice.text));

    return { text: String(node.text), choices };
  };

  test("the band can't be asked to play in the bath", () => {
    const baths = {
      [EntityName.CITIZEN4]: SpotName.BATHHOUSE_ENNOR,
      [EntityName.CITIZEN8]: SpotName.BATHHOUSE_ELLIN,
    };
    for (const name of [EntityName.CITIZEN4, EntityName.CITIZEN8] as const) {
      assert.ok(offered(name, context({})).choices.includes("Listen"));
      assert.ok(
        !offered(name, context({ at: { [name]: baths[name] } })).choices.includes(
          "Listen",
        ),
      );
    }
  });

  test("malie only asks after her father when she talks about him", () => {
    const base = offered(EntityName.CITIZEN11, context({}));
    assert.match(base.text, /worried about him/);
    assert.deepEqual(base.choices, ["What's wrong?"]);

    const watched = offered(EntityName.CITIZEN11, context({ tier: 2, flags: [StoryFlag.ED_TAR_KNOWN], village: VillageState.SPLIT }));
    assert.match(watched.text, /don't sleep at home/);
    assert.deepEqual(watched.choices, []);
  });

  test("asselme's camp boy line keeps his friends but not the dusk question", () => {
    const story = context({ tier: 2, bond: { [EntityName.CITIZEN12]: 5 } });
    for (let i = 0; i < 20; i++) {
      const line = offered(EntityName.CITIZEN12, story);
      if (/dusk/.test(line.text)) continue;
      assert.match(line.text, /camp boy/);
      assert.deepEqual(line.choices, ["Tell me about your friends"]);
    }
  });

  test("asselme only calls them friends when they stand beside him", () => {
    const away = context({ tier: 2 });
    for (let i = 0; i < 20; i++)
      assert.doesNotMatch(offered(EntityName.CITIZEN12, away).text, /friends of mine/);

    const here = context({ tier: 2, at: { [EntityName.VISITOR1]: SpotName.ED_TAR_SQUARE } });
    assert.match(offered(EntityName.CITIZEN12, here).text, /friends of mine/);
  });

  test("alya takes collectables whatever she is saying", () => {
    const line = offered(EntityName.BOOKKEEPER, context({ tier: 2 }));
    assert.ok(line.choices.includes("Hand over collectables"));
    assert.ok(line.choices.includes("Improve the village"));
  });

  test("valen takes the hook even while he misses the dog", () => {
    const line = offered(
      EntityName.CITIZEN9,
      context({ flags: [StoryFlag.FENN_DOG], carrying: [EntityName.FISHING_HOOK] }),
    );
    assert.match(line.text, /dog's gone/);
    assert.ok(line.choices.includes("Here, I've got a spare hook."));
  });

  test("mevy's boot is not drowned out by the cat", () => {
    const story = context({ flags: [StoryFlag.FENN_DOG], carrying: [EntityName.LEFT_BOOT] });
    for (let i = 0; i < 20; i++)
      assert.match(offered(EntityName.CITIZEN5, story).text, /steal my boot/);
  });

  test("topics never reach a node past the greeting", () => {
    const node = configs.entities[EntityName.BOOKKEEPER]!.dialogue![NodeId.STORY] as DialogueNode;
    assert.equal(
      topics.offer(node, NodeId.STORY, configs.entities[EntityName.BOOKKEEPER]!.topics).length,
      node.choices!.length,
    );
  });
});

describe("planned stories", () => {
  const texts = (name: EntityName, story: StoryContext) =>
    new Set(
      Array.from({ length: 40 }, () => {
        const text = conditions.pick(greeting(name), story)?.text;
        return typeof text === "string" ? text : "";
      }),
    );

  test("garleas sleeps through after three rested days", () => {
    assert.match(
      conditions.pick(greeting(EntityName.BEVERAGE_SALER), context({ rested: 3, mood: Mood.SLEEPLESS }))?.text as string,
      /Slept through/,
    );
    assert.doesNotMatch(
      conditions.pick(greeting(EntityName.BEVERAGE_SALER), context({ rested: 2, mood: Mood.SLEEPLESS }))?.text as string,
      /Slept through/,
    );
  });

  test("malie thanks once, then keeps telling it", () => {
    const first = conditions.pick(greeting(EntityName.CITIZEN11), context({ rested: 3 }));
    assert.match(first?.text as string, /Whistling/);
    assert.ok(first?.story?.some((effect) => effect.name === "bond:add"));

    const again = conditions.pick(
      greeting(EntityName.CITIZEN11),
      context({ rested: 3, flags: [StoryFlag.MALIE_THANKS] }),
    );
    assert.match(again?.text as string, /Whistling/);
    assert.equal(again?.story, undefined);
  });

  test("glimblid feeds the ducks, or misses them", () => {
    const lake = { [EntityName.CITIZEN10]: SpotName.LAKE_GLIMBLID };
    assert.match(
      conditions.pick(greeting(EntityName.CITIZEN10), context({ at: lake, present: { [EntityName.DUCK]: 2 } }))?.text as string,
      /Slowly now/,
    );
    assert.match(
      conditions.pick(greeting(EntityName.CITIZEN10), context({ at: lake }))?.text as string,
      /every year/,
    );
    assert.equal(conditions.pick(greeting(EntityName.CITIZEN10), context({}))?.when, undefined);
  });

  test("faire notices tamed goats in the village", () => {
    const line = "Strange. I dreamt about those goats, and here they are.";
    assert.ok(texts(EntityName.CITIZEN2, context({ tamed: { [EntityName.GOAT]: 1 } })).has(line));
    assert.ok(!texts(EntityName.CITIZEN2, context({})).has(line));
  });

  test("aunne distrusts the cult's bread from tier 2", () => {
    const line = "I don't want to know where they gathered their bread.";
    assert.ok(texts(EntityName.BAKER, context({ tier: 2, mood: Mood.COLD })).has(line));
    assert.ok(!texts(EntityName.BAKER, context({ tier: 1, mood: Mood.COLD })).has(line));
  });
});

describe("nightmares are told to friends", () => {
  const text = (
    name: EntityName,
    bond: number,
    options: Parameters<typeof context>[0] = {},
  ) =>
    String(
      conditions.pick(
        greeting(name),
        context({ mood: Mood.SLEEPLESS, bond: { [name]: bond }, ...options }),
      )?.text,
    );

  test("emy tells a friend her dream and keeps it from others", () => {
    const name = EntityName.CITIZEN1;
    const flags = [StoryFlag.SOULS_CAUGHT];

    assert.match(text(name, BOND_FRIEND), /behind Grandmother/);
    assert.match(text(name, BOND_FRIEND - 1), /lie down/);
    assert.match(text(name, BOND_FRIEND, { flags }), /lie down/);
    assert.doesNotMatch(
      text(name, BOND_FRIEND, { mood: Mood.HAPPY }),
      /behind Grandmother|lie down/,
    );
  });

  test("faire can only be asked about her nights by a friend", () => {
    const name = EntityName.CITIZEN2;
    const asks = (mood: Mood, bond: number) =>
      (greeting(name)[0].choices ?? []).some(
        (choice) =>
          "next" in choice &&
          choice.next === NodeId.STORY &&
          typeof choice.text === "object" &&
          mood in choice.text &&
          conditions.passes(choice.when, context({ mood, bond: { [name]: bond } })),
      );

    for (const mood of [Mood.SLEEPLESS, Mood.HUNGRY]) {
      assert.ok(asks(mood, BOND_FRIEND));
      assert.ok(!asks(mood, BOND_FRIEND - 1));
    }
    for (const mood of [Mood.HAPPY, Mood.COLD, Mood.THIRSTY])
      assert.ok(asks(mood, 0));
  });

  test("tellis tells a friend his dream and keeps it from others", () => {
    const name = EntityName.CITIZEN13;
    const flags = [StoryFlag.TELLIS_GIVEN];

    assert.match(text(name, BOND_FRIEND, { flags }), /swung at him/);
    assert.match(text(name, BOND_FRIEND - 1, { flags }), /keeping watch/);
    assert.match(
      text(name, BOND_FRIEND, { carrying: [EntityName.SILVER_SWORD] }),
      /Silver Sword of Inrah/,
    );
  });
});
