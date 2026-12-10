import { configs } from "../server/src/configs";
import { MapLoader } from "../server/src/loaders/Map";
import { cave, dungeon, forest, mountain, swamp, temple } from "../server/src/configs/biomes";
import { entrances } from "../server/src/configs/entrances";
import { levels } from "../server/src/configs/levels";
import { seeds } from "../server/src/types/farming";
import { BiomeConfig, BiomeName } from "../server/src/types/generation";
import {
  AWAY,
  BuildableConfig,
  ChoiceId,
  ComponentName,
  Condition,
  Dialogue,
  DialogueChoice,
  DialogueText,
  DialogueEffectName,
  DialogueNode,
  DialogueReference,
  EntityDefinition,
  EntityName,
  FishName,
  MapName,
  Mood,
  NodeId,
  SpotName,
  StoryEffectName,
  StoryFlag,
} from "../server/src/types";

const problems: string[] = [];
const read = new Set<StoryFlag>();
const written = new Set<StoryFlag>();

const reads = (when: Condition | undefined) => {
  for (const flag of [
    ...(when?.flags ?? []),
    ...(when?.unflags ?? []),
    ...(when?.fresh ?? []),
    ...(when?.within ? [when.within.flag] : []),
  ])
    read.add(flag);
};

const resolve = (entry: DialogueNode | DialogueReference): DialogueNode[] =>
  "ref" in entry ? (configs.dialogue.nodes[entry.ref] ?? []) : [entry];

const nodesOf = (dialogue: Dialogue): DialogueNode[] =>
  Object.values(dialogue).flatMap((entry) =>
    Array.isArray(entry) ? entry.flatMap(resolve) : resolve(entry),
  );

const own = (node: DialogueNode): DialogueChoice[] =>
  (node.choices ?? []).filter(
    (choice): choice is DialogueChoice => !("ref" in choice),
  );

const choicesOf = (definition: EntityDefinition): DialogueChoice[] => [
  ...nodesOf(definition.dialogue ?? {}).flatMap(own),
  ...(definition.topics ?? []),
];

const label = (text: DialogueChoice["text"]): string =>
  typeof text === "string" ? text : JSON.stringify(text);

const fields = (when: Condition | undefined) =>
  Object.keys(when ?? {}) as (keyof Condition)[];

const merge = (...whens: (Condition | undefined)[]): Condition => {
  const known: Condition = {};

  for (const when of whens)
    for (const key of fields(when)) {
      const value = when![key];
      const current = known[key];

      if (Array.isArray(value))
        (known as Record<string, unknown>)[key] = [
          ...((current as unknown[]) ?? []),
          ...value,
        ];
      else if (value && typeof value === "object" && !("flag" in value))
        (known as Record<string, unknown>)[key] = {
          ...((current as object) ?? {}),
          ...value,
        };
      else (known as Record<string, unknown>)[key] = value;
    }

  return known;
};

const atLeast = (
  need: Partial<Record<string, number>> | undefined,
  have: Partial<Record<string, number>> | undefined,
) =>
  Object.entries(need ?? {}).every(
    ([key, min]) => (have?.[key] ?? -Infinity) >= (min ?? 0),
  );

const within = (need: string[] | undefined, have: string[] | undefined) =>
  (need ?? []).every((entry) => have?.includes(entry));

const implied = (when: Condition | undefined, known: Condition): boolean =>
  fields(when).every((key) => {
    const need = when![key];

    switch (key) {
      case "tier":
        return (known.tier ?? -Infinity) >= (need as number);
      case "flags":
      case "unflags":
      case "fresh":
      case "followed":
        return within(need as string[], known[key] as string[]);
      case "carryingAny":
        return (
          Object.keys(known.carrying ?? {}).some((name) => (need as string[]).includes(name)) ||
          (!!known.carryingAny &&
            known.carryingAny.every((name) => (need as string[]).includes(name)))
        );
      case "carrying":
      case "facts":
      case "bond":
      case "record":
      case "stock":
      case "present":
        return atLeast(
          need as Record<string, number>,
          known[key] as Record<string, number>,
        );
      case "within":
        return (
          known.within?.flag === when!.within!.flag &&
          known.within.days <= when!.within!.days
        );
      case "at":
        return Object.entries(need as object).every(
          ([name, spot]) =>
            (known.at as Record<string, string> | undefined)?.[name] === spot,
        );
      default:
        return known[key] === need;
    }
  });

const lands = (
  target: Dialogue[string],
  known: Condition,
): boolean =>
  (Array.isArray(target) ? target : [target]).some(
    (entry) => "ref" in entry || implied(entry.when, known),
  );

const setBy = (node: DialogueNode | undefined): StoryFlag[] =>
  (node?.story ?? []).flatMap((effect) =>
    effect.name === StoryEffectName.FLAG_SET ? [effect.flag] : [],
  );

const after = (node: DialogueNode | undefined, choice: DialogueChoice) => {
  const set = setBy(node);
  const known = merge(node?.when, choice.when, { flags: set });
  known.unflags = known.unflags?.filter((flag) => !set.includes(flag));
  return known;
};

const SERVICES = new Set<DialogueEffectName>([
  DialogueEffectName.ITEM_HAND_OVER,
  DialogueEffectName.IMPROVEMENTS_OPEN,
  DialogueEffectName.FISH_WEIGH,
]);

const CLOSES = new Set<DialogueEffectName>([
  DialogueEffectName.CONVERSATION_END,
  DialogueEffectName.CRAFTER_OPEN,
  DialogueEffectName.IMPROVEMENTS_OPEN,
  DialogueEffectName.ITEM_HAND_OVER,
  DialogueEffectName.FISH_WEIGH,
]);

const stuck = (choice: DialogueChoice): boolean =>
  !choice.next && !choice.effects?.some((effect) => CLOSES.has(effect.name));

const ERRANDS = new Set<StoryEffectName>([
  StoryEffectName.ERRAND_START,
  StoryEffectName.ERRAND_FINISH,
]);

const serves = (definition: EntityDefinition): boolean =>
  definition.components.some(
    (component) => component.name === ComponentName.CRAFTER,
  ) ||
  choicesOf(definition).some((choice) =>
    choice.effects?.some((effect) => SERVICES.has(effect.name)),
  ) ||
  nodesOf(definition.dialogue ?? {}).some((node) =>
    node.story?.some((effect) => ERRANDS.has(effect.name)),
  );

const MOODS = Object.values(Mood);

const moods = (text: DialogueText): Mood[] =>
  typeof text === "string" || Array.isArray(text)
    ? MOODS
    : (Object.keys(text) as Mood[]);

const keyed = (text: DialogueText) =>
  typeof text !== "string" && !Array.isArray(text);

const parting = (node: DialogueNode): boolean =>
  (node.choices ?? []).some(
    (choice) => "ref" in choice && choice.ref === ChoiceId.GOODBYE,
  );

for (const [name, definition] of Object.entries(configs.entities)) {
  const dialogue = definition.dialogue;
  if (!dialogue) continue;

  const greeting = dialogue[NodeId.GREETING];

  if (!greeting) problems.push(`${name}: no greeting`);
  else if (
    (Array.isArray(greeting) ? greeting : [greeting]).every(
      (entry) => !("ref" in entry) && entry.when,
    )
  )
    problems.push(`${name}: every greeting has a condition, so it can fall silent`);

  for (const when of definition.news ?? []) reads(when);
  reads(definition.bark?.when);

  for (const choice of choicesOf(definition)) {
    reads(choice.when);

    if (choice.next && !dialogue[choice.next])
      problems.push(`${name}: choice points to missing node "${choice.next}"`);

    if (stuck(choice))
      problems.push(
        `${name}: reply "${label(choice.text)}" has no next and nothing that closes the dialogue`,
      );
  }

  const topics = definition.topics ?? [];
  const asked = new Set(topics.map((topic) => label(topic.text)));

  for (const topic of topics)
    if (topic.next && dialogue[topic.next] && !lands(dialogue[topic.next], merge(topic.when)))
      problems.push(
        `${name}: topic "${label(topic.text)}" can lead to "${topic.next}" when none of its lines apply`,
      );

  for (const [id, entry] of Object.entries(dialogue)) {
    const lines = (Array.isArray(entry) ? entry : [entry]).filter(
      (line): line is DialogueNode => !("ref" in line),
    );
    const owners = new Map<string, number>();

    for (const line of lines) {
      const silent = MOODS.filter((mood) => !moods(line.text).includes(mood));
      if (silent.length)
        problems.push(
          `${name}: line in [${id}] changes with mood but has no text for ${silent.join(", ")}`,
        );

      for (const choice of own(line)) {
        const text = label(choice.text);
        owners.set(text, (owners.get(text) ?? 0) + 1);

        if (asked.has(text))
          problems.push(`${name}: "${text}" is both a reply in [${id}] and a topic`);

        if (Array.isArray(line.text) && line.text.length > 1 && choice.next)
          problems.push(
            `${name}: reply "${text}" in [${id}] follows a line picked at random from ${line.text.length}; it can only answer one of them`,
          );

        if (choice.next && keyed(line.text) && !keyed(choice.text))
          problems.push(
            `${name}: reply "${text}" in [${id}] follows a line that changes with mood, so it needs a reply per mood`,
          );

        if (choice.next && dialogue[choice.next]) {
          const offered = moods(choice.text).filter((mood) =>
            moods(line.text).includes(mood),
          );
          const targets = (
            Array.isArray(dialogue[choice.next])
              ? dialogue[choice.next]
              : [dialogue[choice.next]]
          ) as (DialogueNode | DialogueReference)[];

          for (const target of targets) {
            if ("ref" in target) continue;
            const missing = offered.filter(
              (mood) => !moods(target.text).includes(mood),
            );
            if (missing.length)
              problems.push(
                `${name}: reply "${text}" in [${id}] is offered when ${missing.join(", ")} but "${choice.next}" has no text for it`,
              );
          }
        }

        if (choice.next && dialogue[choice.next] && !lands(dialogue[choice.next], after(line, choice)))
          problems.push(
            `${name}: reply "${text}" in [${id}] can lead to "${choice.next}" when none of its lines apply`,
          );
      }

      if (id === NodeId.GREETING && topics.length && line.topics !== false && !parting(line))
        problems.push(
          `${name}: a greeting without goodbye is a forced choice, but topics would be added to it`,
        );
    }

    for (const [text, count] of owners)
      if (count > 1)
        problems.push(
          `${name}: reply "${text}" is shared by ${count} lines in [${id}]; a reply answers one line, make it a topic`,
        );
  }

  if (serves(definition) && configs.schedules[name as keyof typeof configs.schedules]?.some((rule) => rule.target === AWAY))
    problems.push(`${name}: offers a service but its schedule sends it away`);

  for (const node of nodesOf(dialogue)) {
    reads(node.when);

    for (const effect of node.story ?? []) {
      if (effect.name === StoryEffectName.FLAG_SET) written.add(effect.flag);

      if (
        effect.name === StoryEffectName.ITEM_TAKE &&
        (node.when?.carrying?.[effect.item] ?? 0) < effect.quantity
      )
        problems.push(
          `${name}: a line takes ${effect.quantity} ${effect.item} but only requires carrying ${node.when?.carrying?.[effect.item] ?? 0}`,
        );
    }
  }
}

for (const [id, entry] of Object.entries(configs.dialogue.choices))
  for (const choice of Array.isArray(entry) ? entry : [entry])
    if (stuck(choice))
      problems.push(
        `shared reply ${id} "${label(choice.text)}" has no next and nothing that closes the dialogue`,
      );

for (const [id, lines] of Object.entries(configs.dialogue.nodes))
  for (const line of lines) {
    const silent = MOODS.filter((mood) => !moods(line.text).includes(mood));
    if (silent.length)
      problems.push(
        `shared line [${id}] changes with mood but has no text for ${silent.join(", ")}`,
      );
  }

const SET_BY_CODE = new Set<StoryFlag>([
  StoryFlag.ED_TAR_KNOWN,
  StoryFlag.GRANDMOTHER_FREED,
  StoryFlag.GRANDMOTHER_SEEN,
  StoryFlag.SOULS_CAUGHT,
]);

for (const flag of read)
  if (!written.has(flag) && !SET_BY_CODE.has(flag))
    problems.push(`flag "${flag}" is read but never set`);

for (const flag of written)
  if (!read.has(flag)) problems.push(`flag "${flag}" is set but never read`);

const loader = new MapLoader();
const placed = new Set<SpotName>(
  Object.entries(configs.maps)
    .filter(([, map]) => !map.isInstanced)
    .flatMap(([name, map]) =>
      loader.parseSpots(name as MapName, loader.load(map.json)),
    )
    .map(([spot]) => spot),
);

for (const [name, rules] of Object.entries(configs.schedules))
  for (const { target } of rules ?? [])
    if (Object.values(SpotName).includes(target as SpotName) && !placed.has(target as SpotName))
      problems.push(`${name}: spot "${target}" is not placed in any map`);

const firstTier = new Map<string, number>();
for (const need of configs.needs)
  for (const { item, tier } of need.items) {
    firstTier.set(item, Math.min(firstTier.get(item) ?? tier, tier));

    const fish = (configs.fish as Record<string, { meat?: number }>)[item];
    if (fish?.meat)
      problems.push(`needs.ts: ${item} is deposited as fish meat, so its slot can never be stocked`);
  }

for (const [name, definition] of Object.entries(configs.entities))
  for (const component of definition.components) {
    if (component.name !== ComponentName.CRAFTER) continue;
    for (const recipe of component.config.recipes)
      for (const { item } of recipe.ingredients) {
        const tier = firstTier.get(item);
        if (tier === undefined)
          problems.push(`${name}: ${recipe.output} needs ${item}, which has no tier in needs.ts`);
        else if (tier > recipe.tier)
          problems.push(
            `${name}: ${recipe.output} is tier ${recipe.tier} but ${item} is first available at tier ${tier}`,
          );
      }
  }

type Source = { tier: number; via: string };

const entityNames = new Set<string>(Object.values(EntityName));
const isEntity = (value: unknown): value is EntityName =>
  typeof value === "string" && entityNames.has(value);

const obtained = new Map<EntityName, Source>();
const present = new Map<EntityName, Source>();
const wild = new Map<EntityName, Source>();
const opened = new Map<MapName, Source>();
const brewed = new Map<EntityName, number>();
let changed = true;

const improve = <K>(map: Map<K, Source>, key: K, tier: number, via: string) => {
  if (!Number.isFinite(tier) || (map.get(key)?.tier ?? Infinity) <= tier) return;
  map.set(key, { tier, via });
  changed = true;
};

const tierOf = (item: EntityName) => obtained.get(item)?.tier ?? Infinity;
const obtain = (item: EntityName, tier: number, via: string) => improve(obtained, item, tier, via);
const place = (entity: EntityName, tier: number, via: string, sacred = true) => {
  improve(present, entity, tier, via);
  if (!sacred) improve(wild, entity, tier, via);
};
const open = (map: MapName, tier: number, via: string) => improve(opened, map, tier, via);
const gated = (tier: number, ...tools: EntityName[]) => Math.max(tier, ...tools.map(tierOf));
const tools = (...names: EntityName[]) => ` with ${names.join(" and ")}`;

const draughts = (Object.entries(configs.entities) as [EntityName, EntityDefinition][]).flatMap(
  ([name, definition]) =>
    definition.components.flatMap((component) =>
      component.name === ComponentName.CONSUMABLE && component.config.unlock !== undefined
        ? [{ name, unlock: component.config.unlock }]
        : [],
    ),
);

const unlockTier = (unlock: number) =>
  unlock <= 0
    ? 1
    : Math.min(
        ...draughts
          .filter((draught) => draught.unlock >= unlock)
          .map((draught) => brewed.get(draught.name) ?? Infinity),
      );

const fishItem = (fish: FishName) => fish as string as EntityName;

const catchFish = (fish: FishName, tier: number, via: string) =>
  obtain(fishItem(fish), gated(tier, EntityName.FISHING_ROD), `caught in ${via}${tools(EntityName.FISHING_ROD)}`);

const walk = (value: unknown, tier: number, via: string, sacred = false): void => {
  if (Array.isArray(value)) {
    for (const entry of value) walk(entry, tier, via, sacred);
    return;
  }
  if (isEntity(value)) {
    place(value, tier, via, sacred);
    return;
  }
  if (!value || typeof value !== "object") return;

  const record = value as Record<string, unknown>;
  const at = typeof record.requires === "number" ? Math.max(tier, unlockTier(record.requires)) : tier;
  const item = isEntity(record.name) && typeof record.quantity === "number";
  if (item) obtain(record.name as EntityName, at, `loot in ${via}`);

  for (const [key, entry] of Object.entries(record)) {
    if (key === "name" && item) continue;
    if (key === "fish" && Array.isArray(entry)) {
      for (const fish of entry as FishName[]) catchFish(fish, at, via);
      continue;
    }
    walk(entry, at, via, sacred);
  }
};

const biomes = new Map<BiomeName, BiomeConfig>(
  [forest, swamp, mountain, cave, dungeon, temple].map((biome) => [biome.id, biome]),
);

const visit = (id: BiomeName, tier: number) => {
  const biome = biomes.get(id);
  if (!biome) {
    problems.push(`levels: biome ${id} has no config in the verifier`);
    return;
  }
  walk(biome, tier, id);
  walk(entrances, tier, id);
  const { lake, river, marsh } = configs.waterFish;
  const waters = biome.water ? [...lake, ...river] : biome.marsh ? marsh : [];
  for (const fish of waters) catchFish(fish, tier, id);
  if (biome.marsh) walk(EntityName.HERON, tier, id);
  if (biome.walls) walk([EntityName.CANDLES1, EntityName.CANDLES2, EntityName.CANDLES3], tier, id);
};

const tmx = new Map<MapName, ReturnType<MapLoader["parseEntities"]>>();
const placedIn = (map: MapName) => {
  const json = configs.maps[map].json;
  if (!json) return [];
  if (!tmx.has(map)) tmx.set(map, loader.parseEntities(map, loader.load(json)));
  return tmx.get(map) ?? [];
};

open(MapName.VILLAGE, 1, "start");

for (let pass = 0; changed && pass < 50; pass++) {
  changed = false;

  for (const level of levels) {
    const tier = unlockTier(level.requires ?? 0);
    open(level.map, tier, `dream depth ${level.depth}`);
    for (const slot of level.biomes ?? [])
      visit(slot.biome, unlockTier(Math.max(level.requires ?? 0, slot.requires ?? 0)));
  }

  for (const [map, { tier }] of opened) {
    const biome = configs.maps[map].biome;
    if (biome) visit(biome, tier);
    for (const entity of placedIn(map)) walk(entity, tier, map, !!configs.maps[map].isSacred);
  }

  for (const [name, { tier, via }] of present) {
    const definition = configs.entities[name];
    if (!definition) continue;
    const at = `${name} in ${via}`;
    const butchered = definition.components.some((c) => c.name === ComponentName.BUTCHERABLE);

    for (const component of definition.components)
      switch (component.name) {
        case ComponentName.PICKABLE:
          obtain(component.config?.item ?? name, tier, `picked up: ${at}`);
          break;
        case ComponentName.DAMAGEABLE: {
          const hunted = wild.get(name);
          for (const loot of component.config?.loot ?? []) {
            if (hunted) obtain(loot.name, hunted.tier, `killed: ${name} in ${hunted.via}`);
            if (butchered)
              obtain(loot.name, gated(tier, EntityName.BUTCHERS_KNIFE), `butchered: ${at}${tools(EntityName.BUTCHERS_KNIFE)}`);
          }
          break;
        }
        case ComponentName.STORAGE:
          for (const loot of component.config.loot ?? []) obtain(loot.name, tier, `stored in ${at}`);
          break;
        case ComponentName.FELLABLE:
        case ComponentName.MINEABLE: {
          const tool = component.name === ComponentName.FELLABLE ? EntityName.AXE : EntityName.PICKAXE;
          const { drop, bonus, hive } = component.config;
          for (const item of [drop, bonus]) if (item) obtain(item.name, gated(tier, tool), `${component.name}: ${at}${tools(tool)}`);
          if (hive) obtain(EntityName.HONEY, gated(tier, tool, EntityName.SMOKER), `hive on ${at}${tools(tool, EntityName.SMOKER)}`);
          break;
        }
        case ComponentName.MILKABLE:
          obtain(component.config.milk, gated(tier, EntityName.BUCKET), `milked: ${at}${tools(EntityName.BUCKET)}`);
          break;
        case ComponentName.SHEARABLE:
          obtain(component.config.wool, gated(tier, EntityName.SHEARS), `sheared: ${at}${tools(EntityName.SHEARS)}`);
          break;
        case ComponentName.LAYABLE:
          obtain(component.config.egg, tier, `laid: ${at}`);
          break;
        case ComponentName.CAPTURABLE:
          obtain(component.config.soul, gated(tier, EntityName.SOULSTONE), `soul caught: ${at}${tools(EntityName.SOULSTONE)}`);
          break;
        case ComponentName.GROWABLE:
          for (const item of component.config.yield) obtain(item.name, tier, `harvested: ${at}`);
          break;
        case ComponentName.CRAFTER:
          for (const recipe of component.config.recipes) {
            const crafted = Math.max(tier, recipe.tier, ...recipe.ingredients.map(({ item }) => tierOf(item)));
            obtain(recipe.output, crafted, `${name} recipe, tier ${recipe.tier}`);
            if (Number.isFinite(crafted) && crafted < (brewed.get(recipe.output) ?? Infinity)) {
              brewed.set(recipe.output, crafted);
              changed = true;
            }
          }
          break;
        case ComponentName.CONVERTER: {
          const { inputs, output } = component.config;
          obtain(output.item, Math.max(tier, ...inputs.map(({ item }) => tierOf(item))), `converted: ${at}`);
          break;
        }
        case ComponentName.TRANSITION:
          open(component.config.to, tier, at);
          break;
      }

    for (const node of nodesOf(definition.dialogue ?? {}))
      for (const effect of node.story ?? [])
        if (effect.name === StoryEffectName.ITEM_GIVE)
          obtain(effect.item, Math.max(tier, node.when?.tier ?? 1), `given by ${name}`);
  }

  for (const [seed, plant] of Object.entries(seeds) as [EntityName, EntityName][]) {
    const watered = configs.entities[plant]?.components.some(
      (c) => c.name === ComponentName.GROWABLE && c.config.needsWater,
    );
    const needed = watered ? [EntityName.HOE, EntityName.WATERING_CAN] : [EntityName.HOE];
    place(plant, gated(tierOf(seed), ...needed), `planted from ${seed}${tools(...needed)}`);
  }

  for (const [name, config] of Object.entries(configs.buildable) as [EntityName, BuildableConfig][])
    place(name, gated(Math.max(1, ...config.cost.map(({ item }) => tierOf(item))), EntityName.HAMMER), "built");

  for (const reward of configs.errandRewards) obtain(reward.item, reward.tier, "errand reward");

  for (const [fish, config] of Object.entries(configs.fish) as [FishName, (typeof configs.fish)[FishName]][])
    if (config.meat) obtain(EntityName.FISH_MEAT, tierOf(fishItem(fish)), `${fish} handed in`);
}

for (const need of configs.needs)
  for (const { item, tier } of need.items) {
    const source = obtained.get(item);
    if (!source) problems.push(`needs.ts: ${item} is tier ${tier} but has no source`);
    else if (source.tier > tier)
      problems.push(`needs.ts: ${item} is tier ${tier} but first obtainable at tier ${source.tier} (${source.via})`);
  }

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}

console.log("✓ Story verified");
