import { World } from "../World";
import {
  BehaviorName,
  EntityName,
  Mood,
  NeedName,
  StoryFlag,
} from "../types";
import { configs } from "../configs/index.js";
import { village as rules } from "../story/village.js";
import { timetable } from "../story/schedule.js";
import {
  CULT_KNOWN_DAYS,
  CULT_MAX,
  DAY,
  NIGHTMARE_CHANCE,
  NIGHTMARE_CHANCE_RESTED,
  NIGHTMARE_SHARE,
  NIGHTMARE_START,
} from "../globals.js";

const IMMUNE = new Set<EntityName>([EntityName.CITIZEN12, EntityName.CITIZEN11]);

const PACERS = (Object.keys(configs.schedules) as EntityName[]).filter((name) =>
  configs.entities[name]?.behaviors?.some(
    (behavior) => behavior.name === BehaviorName.PACE,
  ),
);

export const village = {
  villagers: (world: World): EntityName[] => [
    ...new Set(
      world.entities.all
        .map((entity) => entity.name)
        .filter(
          (name) => !!configs.entities[name]?.dialogue && !IMMUNE.has(name),
        ),
    ),
  ],

  nightmare: (world: World, name: EntityName): boolean =>
    timetable.roll(name, world.getTime().days, "nightmare") <
    (world.story.rested ? NIGHTMARE_CHANCE_RESTED : NIGHTMARE_CHANCE),

  dreamer: (world: World): EntityName | null => {
    const { current, days } = world.getTime();
    const progress = current / DAY;
    if (progress < NIGHTMARE_START || progress >= 1) return null;

    const turn =
      ((progress - NIGHTMARE_START) / (1 - NIGHTMARE_START)) * PACERS.length;
    if (turn % 1 >= NIGHTMARE_SHARE) return null;

    const name = [...PACERS].sort(
      (a, b) =>
        timetable.roll(a, days, "turn") - timetable.roll(b, days, "turn"),
    )[Math.floor(turn)];

    return village.nightmare(world, name) ? name : null;
  },

  mood: (world: World, name?: EntityName): Mood => {
    const dreamt =
      name && PACERS.includes(name)
        ? world.entities.all.find((entity) => entity.name === name)?.dreamt
        : undefined;
    const since =
      dreamt === undefined ? Infinity : world.getTime().days - dreamt;

    return since === 0 || since === 1
      ? Mood.SLEEPLESS
      : world.economy.getMood(name);
  },

  cult: (world: World): number =>
    Math.min(
      CULT_MAX,
      village
        .villagers(world)
        .filter((name) => rules.leaning(world.story.leanOf(name))).length,
    ),

  day: (world: World) => {
    const food = configs.needs.find((need) => need.name === NeedName.FOOD);
    const fed = !!food && world.economy.isMet(food);

    world.story.meatless =
      fed && !world.economy.meatEaten ? world.story.meatless + 1 : 0;
    world.economy.meatEaten = false;

    const rest = configs.needs.find((need) => need.name === NeedName.REST);
    world.story.rested = rules.streak(
      world.story.rested,
      !!rest && world.economy.isMet(rest),
    );

    if (world.economy.getTier() < 2) return;

    world.story.cultDays++;
    if (world.story.cultDays >= CULT_KNOWN_DAYS)
      world.story.set(StoryFlag.ED_TAR_KNOWN);

    const villagers = village.villagers(world);
    let leaning = 0;

    for (const name of villagers) {
      const lean = rules.next(
        world.story.leanOf(name),
        world.economy.getMood(name) === Mood.HAPPY,
        world.story.isFriend(name),
      );

      world.story.setLean(name, lean);
      if (rules.leaning(lean)) leaning++;
    }

    world.story.village = rules.state(leaning, villagers.length);
  },
};
