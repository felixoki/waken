import { Page } from "playwright-core";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { Beat, director, Point, Survey } from "./director";
import { overview } from "./overview";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;
const RUN = `runs/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}/`;
if (existsSync(new URL(`../../previews/trailer/${RUN}`, import.meta.url))) throw new Error(`${RUN} already exists, refusing to overwrite`);
const TILE = 16;
const POOL = 160;
const SNOW_POOL = 320;
const SNOWY = 0.6;
const GRID = 240;
const EDGE = 320;
const APART = 700;
const CANDIDATES = 10;
const DECOR = 220;
const FOOTING = 20;
const BARE = 22;
const NUDGE = 16;
const NUDGE_RINGS = 3;
const DRY = 28;
const NEAR_WATER = 140;
const SHORE_RINGS = [56, 88, 120, 152];
const SHORE_SPOKES = 12;
const CLEAR = 500;
const CRITTERS = 2.5;
const SWARM = 8;
const FEW_FROGS = 0.1;
const STARTLE = 900;
const STARTLE_CHANCE = 0.3;
const STROLL = 0.6;
const VISITS = 3;
const HOLD = 4000;
const LEDGE_NEAR = 90;
const BRINK_REACH = 200;
const BRINK_BELOW = 22;
const LEAP_MIN = 40;
const LEAP_MAX = 220;
const LEAP_DEPTH = 3;
const CAVE_WATER_MIN = 24;
const CAVE_WATER_MAX = 140;
const SETTLE = 2500;
const ACT_FRAMING = 1;
const ACT_EASE = 140;
const TAKES = Number(process.env.WAKEN_TAKES ?? 2);

type Find =
  | { water: "waterfall" | "river" | "lake" }
  | { swamp: true }
  | { snow: true; ledge?: boolean; north?: boolean }
  | { woods: true }
  | { prop: string; offset: Point }
  | { cave: string; offset: Point; water?: boolean }
  | { start: true };

type Camera =
  | { move: "drift"; from: Point; to: Point }
  | { move: "follow"; subject: string; drift: Point }
  | { move: "act"; beats: Beat[]; stand?: { near: string; offset: Point } };

type Cast = { name: string; at: Point; wet?: boolean; facing?: "left" | "right" | "up" | "down"; hold?: number; climb?: number; up?: boolean; rest?: number; walk?: { at: number; to: Point }[] };

type Edit = { remove: string; at: Point; put?: string };

type Leap = { sprite: string; after: number };

type Vignette = {
  map: string;
  biome?: string;
  phase: string;
  weather: string;
  indoor?: boolean;
  find: Find;
  world?: string;
  seed?: string;
  spots?: Point[];
  edits?: Edit[];
  leaps?: Leap[];
  lush?: number;
  visits?: number;
  critters?: number;
  frogs?: number;
  flies?: number;
  startle?: number;
  cast: Cast[];
  camera: Camera;
  seconds: number;
};

const VIGNETTES: Record<string, Vignette> = {
  "forest-waterfall": {
    map: "forest",
    phase: "day",
    weather: "cloudy",
    find: { water: "waterfall" },
    lush: 14,
    seed: "forest-waterfall-1797415303957",
    spots: [{ x: 2676, y: 1753 }],
    cast: [{ name: "bear", at: { x: 60, y: 110 } }],
    camera: { move: "drift", from: { x: -110, y: 130 }, to: { x: 110, y: 100 } },
    seconds: 12,
  },
  "forest-deer": {
    map: "forest",
    biome: "forest",
    phase: "day",
    weather: "cloudy",
    find: { woods: true },
    seed: "lookalike-1797406065843",
    spots: [{ x: 3680, y: 4800 }],
    edits: [
      { remove: "raspberry", at: { x: 40, y: 8 }, put: "clary_sage" },
      { remove: "bearded_tooth_fungus", at: { x: 120, y: -72 } },
    ],
    cast: [
      { name: "deer", at: { x: -50, y: 0 }, facing: "right" },
      { name: "fox", at: { x: 240, y: 150 } },
    ],
    camera: { move: "follow", subject: "deer", drift: { x: 90, y: 10 } },
    seconds: 12,
  },
  "mountain-snowfield": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    find: { snow: true, ledge: true, north: true },
    seed: "mountain-snowfield-1797415093909",
    spots: [{ x: 1120, y: 480 }],
    cast: [
      { name: "ibex", at: { x: 230, y: 50 }, facing: "left", hold: 12000 },
      { name: "ibex", at: { x: 0, y: 0 }, climb: 2500, up: true, rest: 12000 },
    ],
    camera: { move: "drift", from: { x: -20, y: 10 }, to: { x: 150, y: 20 } },
    seconds: 12,
  },
  "mountain-wolves": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    find: { snow: true },
    cast: [
      { name: "wolf1", at: { x: 60, y: 10 } },
      { name: "wolf2", at: { x: 110, y: -30 } },
    ],
    camera: { move: "follow", subject: "wolf1", drift: { x: -70, y: 0 } },
    seconds: 12,
  },
  "swamp-pond": {
    map: "forest",
    biome: "swamp",
    phase: "day",
    weather: "cloudy",
    find: { swamp: true },
    cast: [],
    camera: { move: "drift", from: { x: -110, y: 20 }, to: { x: 110, y: -20 } },
    seconds: 12,
  },
  "swamp-otter": {
    map: "forest",
    biome: "swamp",
    phase: "day",
    weather: "cloudy",
    find: { swamp: true },
    seed: "swamp-otter-1797409631742",
    spots: [{ x: 2480, y: 7216 }],
    critters: SWARM,
    frogs: FEW_FROGS,
    startle: STARTLE,
    flies: 0.25,
    cast: [
      {
        name: "otter",
        at: { x: 20, y: 0 },
        facing: "right",
        hold: 700,
        walk: [
          { at: 700, to: { x: 110, y: 15 } },
          { at: 3600, to: { x: 60, y: 70 } },
          { at: 6800, to: { x: -40, y: 40 } },
          { at: 9600, to: { x: -60, y: -30 } },
        ],
      },
    ],
    camera: { move: "follow", subject: "otter", drift: { x: -60, y: 10 } },
    seconds: 12,
  },
  "swamp-witch": {
    map: "forest",
    biome: "swamp",
    phase: "day",
    weather: "cloudy",
    find: { swamp: true },
    seed: "swamp-witch-1797410251381",
    spots: [{ x: 2000, y: 7936 }],
    critters: SWARM,
    frogs: FEW_FROGS,
    startle: STARTLE,
    cast: [{ name: "hog_witch", at: { x: 30, y: 0 } }],
    camera: { move: "follow", subject: "hog_witch", drift: { x: -80, y: 10 } },
    seconds: 12,
  },
  "temple-altar": {
    map: "temple",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    find: { prop: "altar", offset: { x: 0, y: 40 } },
    seed: "temple-altar-1797411496902",
    spots: [{ x: 1095, y: 465 }],
    cast: [
      { name: "apprentice", at: { x: 40, y: 70 } },
      { name: "mage", at: { x: -120, y: 110 } },
      { name: "apprentice", at: { x: 150, y: 150 } },
    ],
    camera: { move: "drift", from: { x: 0, y: 200 }, to: { x: 0, y: 70 } },
    seconds: 10,
  },
  "temple-study": {
    map: "temple",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    find: { prop: "alchemist_table", offset: { x: 0, y: 50 } },
    visits: 8,
    seed: "temple-study-1797416828911",
    spots: [{ x: 448, y: 514 }],
    cast: [
      { name: "mage", at: { x: -40, y: 20 } },
      { name: "apprentice", at: { x: 120, y: 60 } },
      { name: "apprentice", at: { x: -160, y: -30 } },
    ],
    camera: { move: "drift", from: { x: -90, y: 40 }, to: { x: 60, y: 0 } },
    seconds: 10,
  },
  "dungeon-loot": {
    map: "dungeon",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    find: { prop: "chest1", offset: { x: 0, y: 40 } },
    seed: "dungeon-loot-1797418623685",
    spots: [{ x: 304, y: 1036 }, { x: 984, y: 326 }, { x: 688, y: 232 }],
    cast: [
      { name: "orc1", at: { x: 80, y: 20 } },
      { name: "goblin1", at: { x: 130, y: -20 } },
    ],
    camera: { move: "drift", from: { x: -140, y: 60 }, to: { x: 0, y: 0 } },
    seconds: 10,
  },
  "mountain-cave": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    seed: "mountain-cave-1797418766723",
    spots: [{ x: 544, y: 760 }],
    find: { cave: "glowshroom1|glowshroom2|glowshroom3", offset: { x: 0, y: 30 }, water: true },
    leaps: [{ sprite: "cavefish", after: 3500 }],
    cast: [],
    camera: { move: "drift", from: { x: -100, y: 30 }, to: { x: 100, y: 0 } },
    seconds: 12,
  },
  "mountain-cave-bear": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    seed: "mountain-cave-1797418766723",
    spots: [{ x: 544, y: 760 }],
    find: { cave: "glowshroom1|glowshroom2|glowshroom3", offset: { x: 0, y: 30 }, water: true },
    leaps: [{ sprite: "cavefish", after: 3500 }],
    cast: [{ name: "bear", at: { x: -5, y: -10 }, facing: "right", hold: 6000 }],
    camera: { move: "drift", from: { x: -100, y: 30 }, to: { x: 100, y: 0 } },
    seconds: 12,
  },
  "mountain-cave-chest": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    seed: "mountain-cave-1797418825588",
    spots: [{ x: 1184, y: 520 }],
    find: { cave: "glowshroom1|glowshroom2|glowshroom3", offset: { x: 0, y: 30 }, water: true },
    leaps: [{ sprite: "cavefish", after: 3500 }],
    cast: [],
    camera: { move: "drift", from: { x: -100, y: 30 }, to: { x: 100, y: 0 } },
    seconds: 12,
  },
  "mountain-cave-troll": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    seed: "mountain-cave-1797418825588",
    spots: [{ x: 1184, y: 520 }],
    find: { cave: "glowshroom1|glowshroom2|glowshroom3", offset: { x: 0, y: 30 }, water: true },
    leaps: [{ sprite: "cavefish", after: 3500 }],
    cast: [{ name: "ancient_troll", at: { x: -10, y: 2 }, facing: "up", hold: 3000 }],
    camera: { move: "drift", from: { x: -100, y: 30 }, to: { x: 100, y: 0 } },
    seconds: 12,
  },
  "cave-mining": {
    map: "forest",
    biome: "mountain",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    seed: "mountain-cave-1797418766723",
    spots: [{ x: 936, y: 714 }],
    find: { cave: "glowshroom1|glowshroom2|glowshroom3", offset: { x: 0, y: 30 }, water: true },
    cast: [],
    camera: {
      move: "act",
      stand: { near: "iron_vein", offset: { x: 0, y: -30 } },
      beats: [
        { act: "wait", ms: 600, still: true },
        { act: "use", item: "pickaxe", at: { near: "iron_vein", within: 60 }, after: 250, still: true },
        { act: "use", item: "pickaxe", at: { near: "iron_vein", within: 60 }, after: 250, still: true },
        { act: "use", item: "pickaxe", at: { near: "iron_vein", within: 60 }, after: 1600, still: true },
      ],
    },
    seconds: 6,
  },
  "dungeon-corridor": {
    map: "dungeon",
    phase: "day",
    weather: "cloudy",
    indoor: true,
    find: { start: true },
    seed: "dungeon-corridor-1797409936582",
    spots: [{ x: 1088, y: 528 }],
    cast: [
      { name: "rat", at: { x: 90, y: 10 } },
      { name: "rat", at: { x: 150, y: -10 } },
      { name: "goblin1", at: { x: 460, y: 0 } },
    ],
    camera: { move: "drift", from: { x: -40, y: 0 }, to: { x: 300, y: 0 } },
    seconds: 10,
  },
};

const pinned = process.env.WAKEN_SPOT ? [Object.fromEntries(["x", "y"].map((k, i) => [k, Number(process.env.WAKEN_SPOT!.split(",")[i])])) as Point] : undefined;
const names = process.argv[2]?.split(",") ?? Object.keys(VIGNETTES);

const offset = (a: Point, b: Point): Point => ({ x: Math.round(a.x + b.x), y: Math.round(a.y + b.y) });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const bounds = (survey: Survey, biome?: string) => {
  const band = survey.bands.find((b) => b.biome === biome);
  return {
    top: band ? band.y * TILE : 0,
    bottom: band ? (band.y + band.height) * TILE : survey.height,
  };
};

const inside = (survey: Survey, p: Point, biome?: string) => {
  const { top, bottom } = bounds(survey, biome);
  return p.x > EDGE && p.x < survey.width - EDGE && p.y > top + EDGE && p.y < bottom - EDGE;
};

const shore = async (page: Page, center: Point): Promise<Point | null> => {
  for (const radius of SHORE_RINGS)
    for (let i = 0; i < SHORE_SPOKES; i++) {
      const angle = (i / SHORE_SPOKES) * Math.PI * 2;
      const p = offset(center, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.7 });
      if (await director.wet(page, p, DRY)) continue;
      if (!(await director.wet(page, p, NEAR_WATER))) continue;
      return p;
    }
  return null;
};

const spread = (points: Point[], count: number) => {
  const picked: Point[] = [];
  for (const p of points) {
    if (picked.length >= count) break;
    if (!picked.some((o) => distance(o, p) < APART)) picked.push(p);
  }
  return picked;
};

const candidates = async (page: Page, survey: Survey, v: Vignette, reseed: (visit: number) => Promise<void>): Promise<Point[]> => {
  const find = v.find;

  if ("start" in find) return [survey.spawn];

  if ("cave" in find) {
    const out: Point[] = [];
    for (const name of find.cave.split("|"))
      for (const prop of await director.props(page, name)) {
        if (!find.water) {
          out.push(offset(prop, find.offset));
          continue;
        }
        const water = await director.deep(page, prop, CAVE_WATER_MIN, CAVE_WATER_MAX, 2);
        const p = water && (await shore(page, water));
        if (p) out.push(p);
      }
    return spread(out, CANDIDATES);
  }

  if ("prop" in find)
    for (let visit = 0; visit < (v.visits ?? VISITS); visit++) {
      if (visit) {
        await reseed(visit);
        await director.go(page, v.map);
        if (v.indoor) await director.unveil(page);
      }
      await director.loaded(page, 2000, 15_000);
      const props = await director.props(page, find.prop);
      if (props.length) return props.map((p) => offset(p, find.offset));
    }

  if ("water" in find) {
    const pools = (await director.features(page, POOL))
      .filter((p) => p.kind === find.water && inside(survey, p, v.biome))
      .sort((a, b) => b.cells - a.cells);
    const out: Point[] = [];
    for (const pool of spread(pools, CANDIDATES * 2)) {
      const p = await shore(page, pool);
      if (p) out.push(p);
      if (out.length >= CANDIDATES) break;
    }
    return out;
  }

  if ("snow" in find) {
    const full = (SNOW_POOL / TILE) ** 2;
    const pools = (await director.features(page, SNOW_POOL))
      .filter((p) => p.kind === "snow" && p.cells / full >= SNOWY && inside(survey, p, v.biome))
      .sort((a, b) => b.cells - a.cells);
    const out: Point[] = [];
    for (const pool of spread(pools, CANDIDATES * 2)) {
      if (await director.wet(page, pool, NEAR_WATER)) continue;
      if (find.ledge) {
        await director.place(page, pool);
        await director.loaded(page, 400, 6000);
        if (!(await director.ledges(page, pool, LEDGE_NEAR, !!find.north))) continue;
      }
      out.push({ x: pool.x, y: pool.y });
    }
    return out.slice(0, CANDIDATES);
  }

  const { top, bottom } = bounds(survey, v.biome);
  const out: Point[] = [];
  for (let y = top + EDGE; y < bottom - EDGE; y += GRID)
    for (let x = EDGE; x < survey.width - EDGE; x += GRID) {
      const p = { x, y };
      if ("woods" in find) {
        if (!(await director.wet(page, p, NEAR_WATER))) out.push(p);
        continue;
      }
      if (await director.wet(page, p, DRY)) continue;
      if (!(await director.deep(page, p, 40, NEAR_WATER, 1))) continue;
      out.push(p);
    }
  const shuffled = out.sort((a, b) => ((a.x * 7919 + a.y * 104729) % 97) - ((b.x * 7919 + b.y * 104729) % 97));
  return spread(shuffled, CANDIDATES);
};

const score = async (page: Page, spots: Point[], count: number, lush?: number) => {
  const scored: { at: Point; decor: number }[] = [];
  for (const at of spots) {
    await director.place(page, at);
    await director.loaded(page, 400, 6000);
    const stood = await director.at(page);
    if (!stood) continue;
    const decor = await director.decor(page, at, DECOR);
    if (decor < (lush ?? 0)) continue;
    scored.push({ at, decor });
  }
  return scored.sort((a, b) => b.decor - a.decor).slice(0, count);
};

const nudges = [{ x: 0, y: 0 }, ...Array.from({ length: NUDGE_RINGS * 8 }, (_, i) => {
  const ring = Math.floor(i / 8) + 1;
  const angle = ((i % 8) / 8) * Math.PI * 2;
  return { x: Math.round(Math.cos(angle) * ring * NUDGE), y: Math.round(Math.sin(angle) * ring * NUDGE) };
})];

const footing = async (page: Page, at: Point, cast: Cast): Promise<Point> => {
  const mirrors = [cast.at, { x: -cast.at.x, y: cast.at.y }, { x: cast.at.x, y: -cast.at.y }, { x: -cast.at.x, y: -cast.at.y }];
  for (const m of mirrors)
    for (const n of nudges) {
      const t = offset(m, n);
      const p = offset(at, t);
      if ((await director.wet(page, p, FOOTING)) > 0 !== !!cast.wet) continue;
      if (!cast.wet && (await director.decor(page, p, BARE)) > 0) continue;
      return t;
    }
  return cast.at;
};

const cue = async (page: Page, v: Vignette, at: Point) => {
  for (const leap of v.leaps ?? []) {
    const water = await director.deep(page, at, LEAP_MIN, LEAP_MAX, LEAP_DEPTH);
    if (water) await director.leap(page, leap.sprite, water, leap.after);
  }
};

const film = async (page: Page, v: Vignette, at: Point, out: string) => {
  await director.place(page, at);
  await director.loaded(page, SETTLE, 10_000);
  await director.dev(page, "clear", CLEAR);
  for (const edit of v.edits ?? []) {
    await director.dev(page, "remove", edit.remove, edit.at.x, edit.at.y);
    if (edit.put) await director.spawn(page, edit.put, edit.at);
  }
  await page.waitForTimeout(400);

  const brink = v.cast.some((m) => m.up) ? await director.brink(page, at, BRINK_REACH) : null;
  if (v.cast.some((m) => m.up) && !brink) console.log("  no ledge north");
  for (const member of v.cast) {
    const base = member.up && brink ? { x: brink.x, y: brink.y + BRINK_BELOW } : at;
    const spot = offset(base, await footing(page, base, { ...member, at: member.up && brink ? { x: member.at.x, y: 0 } : member.at }));
    await director.spawn(page, member.name, { x: spot.x - at.x, y: spot.y - at.y });
    if (!member.facing && member.climb === undefined && !member.walk) continue;
    const spawned = (await director.creatures(page))
      .filter((c) => c.name === member.name)
      .sort((a, b) => distance(a, spot) - distance(b, spot))[0];
    if (!spawned) continue;
    if (member.facing) await director.face(page, spawned.id, member.facing, member.hold ?? HOLD);
    if (member.climb !== undefined && !(await director.climb(page, spawned.id, member.climb, member.up ? "up" : undefined, member.rest)))
      console.log(`  ${member.name} has no ledge to climb`);
    if (member.climb !== undefined) console.log(`  ${member.name} climbs from ${spot.x - at.x},${spot.y - at.y}`);
    for (const step of member.walk ?? []) await director.walk(page, spawned.id, offset(spot, step.to), step.at);
  }
  await page.waitForTimeout(600);

  const camera = v.camera;
  if (camera.move === "act") {
    await director.place(page, at, true);
    await page.waitForTimeout(300);
    if (camera.stand && process.env.WAKEN_SURVEY) {
      const lights = (await Promise.all(["glowshroom1", "glowshroom2", "glowshroom3"].map((n) => director.props(page, n)))).flat();
      for (const vein of await director.props(page, camera.stand.near)) {
        const light = Math.min(...lights.map((l) => distance(l, vein)));
        const wet = await director.wet(page, vein, 80);
        console.log(`  ${camera.stand.near} ${vein.x},${vein.y} light ${Math.round(light)} wet ${wet}`);
      }
    }
    if (camera.stand) {
      const stand = camera.stand;
      const prop = (await director.props(page, stand.near)).sort((a, b) => distance(a, at) - distance(b, at))[0];
      if (prop) {
        console.log(`  ${stand.near} at ${prop.x},${prop.y}`);
        await director.place(page, offset(prop, stand.offset), true);
        await page.waitForTimeout(300);
      }
    }
    await director.reveal(page);
    await director.dev(page, "clear", CLEAR);
    await page.waitForTimeout(300);
    const here = await director.at(page);
    const around = (await director.creatures(page)).filter((c) => distance(c, here) < 200);
    for (const c of around) await director.dev(page, "remove", c.name, Math.round(c.x - here.x), Math.round(c.y - here.y));
    await page.waitForTimeout(300);
    console.log(`  removed: ${around.map((c) => c.name).join(", ") || "none"}`);
    await page.waitForTimeout(300);
    await director.actor(page);
    await director.framing(page, ACT_FRAMING, ACT_EASE);
    await director.shoot(page, out, () => director.fight(page, camera.beats));
    return;
  }

  if (camera.move === "drift") {
    const focus = brink ?? at;
    const from = offset(focus, camera.from);
    const to = offset(focus, camera.to);
    const middle = { x: Math.round((from.x + to.x) / 2), y: Math.round((from.y + to.y) / 2) };
    await director.place(page, from);
    await page.waitForTimeout(300);
    await cue(page, v, at);
    await director.shoot(page, out, () => director.track(page, [from, middle, to], v.seconds));
    return;
  }

  const subject = (await director.creatures(page))
    .filter((c) => c.name === camera.subject)
    .sort((a, b) => distance(a, at) - distance(b, at))[0];
  if (!subject) throw new Error(`no ${camera.subject} to follow`);

  await director.place(page, { x: subject.x - camera.drift.x, y: subject.y - camera.drift.y });
  await page.waitForTimeout(300);
  await cue(page, v, at);
  if (v.startle) await director.startle(page, v.startle, STARTLE_CHANCE, v.seconds);
  await director.shoot(page, out, () => director.follow(page, subject.id, camera.drift, v.seconds));
};

const descend = async (page: Page, survey: Survey, biome?: string): Promise<Survey> => {
  const entrances = survey.landmarks
    .filter((l) => l.name === "cave_entrance")
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const entrance = entrances.find((l) => inside(survey, l, biome)) ?? entrances[0];
  if (!entrance) throw new Error("no cave entrance");
  console.log(`  cave entrance at ${entrance.x},${entrance.y}`);
  await director.place(page, entrance);
  await director.loaded(page, SETTLE, 10_000);
  if (!(await director.enter(page, "cave"))) throw new Error("cave entrance not loaded");
  await director.settle(page, "cave");
  await director.cinematic(page);
  await director.unveil(page);
  await director.loaded(page, SETTLE, 15_000);
  return director.survey(page);
};

type Clip = { file: string; at: Point; decor: number; seed: string };

const page = (name: string, v: Vignette, clips: Clip[]) =>
  `<!DOCTYPE html><meta charset="utf-8"><title>Vignette: ${name}</title>
<style>body{background:#111;color:#ccc;font:14px system-ui;margin:24px}a{color:#9ac3c5}
.clips{display:grid;grid-template-columns:repeat(auto-fill,minmax(640px,1fr));gap:16px}
video{width:100%;display:block}figure{margin:0}figcaption{padding:4px 0 12px;color:#888}</style>
<p><a href="../../../index.html">All runs</a></p><h1>vignette · ${name}</h1>
<p>${v.map}${v.biome ? ` · ${v.biome}` : ""} · ${v.phase} · ${v.weather} · cast: ${v.cast.map((c) => c.name).join(", ") || "none"} · ${v.camera.move}</p>
<div class="clips">${clips
    .map((c) => `<figure><video src="${c.file}" controls loop muted autoplay></video><figcaption>${c.file} at ${c.at.x},${c.at.y} · seed ${c.seed} · ${c.decor} props nearby</figcaption></figure>`)
    .join("\n")}</div>`;

for (const name of names) {
  const v = VIGNETTES[name];
  if (!v) {
    console.error(`unknown vignette "${name}", one of ${Object.keys(VIGNETTES).join(", ")}`);
    continue;
  }

  const dir = `${OUT}${RUN}vignette-${name}`;
  mkdirSync(dir, { recursive: true });
  const opened = await director.open(v.world).catch(() => director.open(v.world));
  const { browser, page: tab } = opened;

  try {
    console.log(`${name}: entering ${v.map}`);
    await director.critters(tab, v.critters ?? CRITTERS, { ...(v.frogs === undefined ? {} : { frog: v.frogs }), ...(v.flies === undefined ? {} : { flies: v.flies }) });
    await director.stroll(tab, STROLL);
    await director.dev(tab, "phase", v.phase);
    await director.dev(tab, "weather", v.weather);
    const base = process.env.WAKEN_SEED ?? v.seed ?? `${name}-${Date.now()}`;
    let seed = base;
    await director.dev(tab, "seed", seed);
    console.log(`  seed ${seed}`);
    let survey = await director.go(tab, v.map);
    await director.cinematic(tab);
    if ("cave" in v.find) survey = await descend(tab, survey, v.biome);
    else if (v.indoor) await director.unveil(tab);

    const spots = pinned ?? v.spots ?? (await candidates(tab, survey, v, async (visit) => {
      seed = `${base}-${visit}`;
      await director.go(tab, "village");
      await director.dev(tab, "seed", seed);
      console.log(`  reseeded ${seed}`);
    }));
    console.log(`  ${spots.length} candidates`);
    const best = await score(tab, spots, TAKES, v.lush);
    if (!best.length) throw new Error("no spot found");

    const clips: Clip[] = [];
    for (const [i, { at, decor }] of best.entries()) {
      const file = `take-${i + 1}.mp4`;
      console.log(`  take ${i + 1} at ${at.x},${at.y} (${decor} props)`);
      await film(tab, v, at, `${dir}/${file}`);
      clips.push({ file, at, decor, seed });
    }

    writeFileSync(`${dir}/index.html`, page(name, v, clips));
  } catch (error) {
    console.error(`${name} failed:`, error instanceof Error ? error.message : error);
  } finally {
    await browser.close();
  }
}

overview();
console.log(`${OUT}index.html`);
