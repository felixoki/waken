import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { handlers } from "./index";
import { configs } from "../configs";
import { World } from "../World";
import { redis } from "../db/redis";
import { pg } from "../db/postgres";
import {
  ChoiceId,
  DialogueNode,
  EntityName,
  NodeId,
  PlayerConfig,
  StoryFlag,
  VillageState,
} from "../types";

const world = (tier = 1) =>
  ({
  economy: { getTier: () => tier, getMood: () => undefined, craves: () => false },
  getTime: () => ({ days: 0 }),
  story: {
    village: VillageState.WHOLE,
    meatless: 0,
    rested: 0,
    has: () => false,
    leanOf: () => 0,
  },
  items: { get: () => 0 },
  isRaining: () => false,
  }) as unknown as World;

const player = (flags: StoryFlag[] = [], carrying: EntityName[] = []) =>
  ({
    inventory: carrying.map((name) => ({ name, quantity: 1 })),
    hotbar: [],
    robe: [],
    records: {},
    story: { flags, facts: {}, bond: {}, caps: {}, talked: {}, days: {} },
  }) as unknown as PlayerConfig;

after(async () => {
  redis.disconnect();
  await pg.end();
});

describe("cara's news", () => {
  test("a newcomer sees her marker and hears her call out", () => {
    const news = handlers.story.news(world(), player())[EntityName.CARA];

    assert.deepEqual(news, { marked: true, bark: "Oh, you're up!" });
  });

  test("once met, she has nothing new", () => {
    const news = handlers.story.news(world(), player([StoryFlag.CARA_MET]))[
      EntityName.CARA
    ];

    assert.deepEqual(news, { marked: false, bark: undefined });
  });

  test("only villagers with news or a bark are reported", () => {
    const names = Object.keys(handlers.story.news(world(), player()));

    for (const name of names) {
      const definition = configs.entities[name as EntityName];
      assert.ok(definition?.news || definition?.bark, name);
    }
  });
});

describe("cara's milestones", () => {
  const marked = (tier: number, flags: StoryFlag[], carrying: EntityName[] = []) =>
    handlers.story.news(world(tier), player([StoryFlag.CARA_MET, ...flags], carrying))[
      EntityName.CARA
    ]?.marked;

  test("tier 2 brings the marker back until the draught tip is heard", () => {
    assert.equal(marked(2, []), true);
    assert.equal(marked(2, [StoryFlag.CARA_DRAUGHTS]), false);
  });

  test("carrying a soulstone or the nightcap marks her", () => {
    assert.equal(marked(1, [], [EntityName.SOULSTONE]), true);
    assert.equal(marked(1, [], [EntityName.NIGHTCAP]), true);
    assert.equal(
      marked(1, [StoryFlag.CARA_SOULSTONE], [EntityName.SOULSTONE]),
      false,
    );
  });

  test("seeing the faded wanderer marks her until she's told", () => {
    assert.equal(marked(1, [StoryFlag.GRANDMOTHER_SEEN]), true);
    assert.equal(
      marked(1, [StoryFlag.GRANDMOTHER_SEEN, StoryFlag.CARA_FADED]),
      false,
    );
  });

  test("the intro greeting offers no topics", () => {
    const greeting = configs.entities[EntityName.CARA]!.dialogue![
      NodeId.GREETING
    ] as DialogueNode[];
    assert.equal(greeting[0].topics, false);
  });
});

describe("cara's first conversation", () => {
  const dialogue = configs.entities[EntityName.CARA]!.dialogue!;

  test("walking the forward choices ends by marking her as met", () => {
    const greeting = (dialogue[NodeId.GREETING] as DialogueNode[])[0];
    let node: DialogueNode = greeting;
    const seen: string[] = [];

    for (;;) {
      const next = node.choices?.find(
        (choice) => "next" in choice && choice.next,
      );
      if (!next || !("next" in next) || !next.next) break;

      seen.push(next.next);
      node = dialogue[next.next] as DialogueNode;
    }

    assert.equal(seen.length, 4);
    assert.deepEqual(node.story?.map((effect) => "flag" in effect && effect.flag), [
      StoryFlag.CARA_MET,
    ]);
  });

  test("every step can be left", () => {
    const steps = Object.values(dialogue).flatMap((entry) =>
      Array.isArray(entry) ? entry : [entry],
    ) as DialogueNode[];

    for (const step of steps)
      assert.ok(
        step.choices?.some(
          (choice) => "ref" in choice && choice.ref === ChoiceId.GOODBYE,
        ),
      );
  });
});
