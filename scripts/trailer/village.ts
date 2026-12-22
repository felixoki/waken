import { Page } from "playwright-core";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { director, Beat, Point } from "./director";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;
const RUN = `runs/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}/`;
if (existsSync(`${OUT}${RUN}`)) throw new Error(`${RUN} already exists, refusing to overwrite`);

const CLOSER = 1;
const FRAMING = 1;
const EASE = 140;
const CRITTERS = 2.5;
const STROLL = 0.6;
const SAILS = "windmill_sails";
const SAILS_LIFT = 200;
const ARRIVAL = { x: 600, y: 2050 };
const AWAY = { x: 600, y: 60 };

type Extra = { name: string; at: Point };

const FARMYARD: Extra[] = [
  { name: "chicken", at: { x: 825, y: 312 } },
  { name: "chicken", at: { x: 842, y: 328 } },
  { name: "rooster", at: { x: 762, y: 326 } },
  { name: "chick", at: { x: 830, y: 334 } },
  { name: "cow", at: { x: 945, y: 262 } },
  { name: "calf", at: { x: 962, y: 278 } },
];

const HARBOR: Extra[] = [
  { name: "citizen7", at: { x: 865, y: 1405 } },
  { name: "dog", at: { x: 895, y: 1435 } },
  { name: "duck", at: { x: 795, y: 1615 } },
  { name: "duck", at: { x: 1075, y: 1545 } },
];

const POND: Extra[] = [
  { name: "duck", at: { x: 296, y: 285 } },
];


const SOWN: [string, number][] = [["carrot_seed", 840], ["carrot_seed", 824], ["carrot_seed", 808]];
type Bed = { at: Point; reach: number; crop: string };
const BED = {
  mill: { x: 656, y: 120 },
  millPath: { x: 680, y: 216 },
  north: { x: 808, y: 112 },
  front: { x: 816, y: 232 },
  south: { x: 704, y: 320 },
  east: { x: 1096, y: 168 },
};
const MILL_BEDS: Bed[] = [
  { at: BED.mill, reach: 30, crop: "hops_plant" },
  { at: BED.millPath, reach: 20, crop: "wheat_plant" },
  { at: BED.north, reach: 30, crop: "cabbage_plant" },
  { at: BED.front, reach: 30, crop: "carrot_plant" },
  { at: BED.south, reach: 30, crop: "tomato_plant" },
];
const FARM_BEDS: Bed[] = [
  { at: BED.mill, reach: 30, crop: "tomato_plant" },
  { at: BED.millPath, reach: 20, crop: "bean_plant" },
  { at: BED.north, reach: 30, crop: "cabbage_plant" },
  { at: BED.south, reach: 30, crop: "carrot_plant" },
  { at: BED.east, reach: 30, crop: "wheat_plant" },
];
const beds = async (page: Page, list: Bed[]) => {
  const here = await director.at(page);
  for (const bed of list) {
    await director.dev(page, "field", bed.reach, "ripe", bed.crop, bed.at.x - here.x, bed.at.y - here.y);
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(1500);
};

const STEP = 16;
const line = (from: Point, to: Point): Point[] => {
  const count = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) / STEP;
  return Array.from({ length: count + 1 }, (_, i) => ({
    x: from.x + (Math.sign(to.x - from.x) * STEP * i),
    y: from.y + (Math.sign(to.y - from.y) * STEP * i),
  }));
};
const ring = (left: number, top: number, right: number, bottom: number): Point[] => [
  ...line({ x: left, y: top }, { x: right, y: top }),
  ...line({ x: right, y: top + STEP }, { x: right, y: bottom }),
  ...line({ x: right - STEP, y: bottom }, { x: left, y: bottom }),
  ...line({ x: left, y: bottom - STEP }, { x: left, y: top + STEP }),
];
const PEN = ring(472, 2012, 584, 2092);
const FRAME = [
  { x: 608, y: 1996 },
  ...line({ x: 608, y: 2012 }, { x: 608, y: 2092 }),
  ...line({ x: 624, y: 2092 }, { x: 704, y: 2092 }),
  ...line({ x: 704, y: 2076 }, { x: 704, y: 1996 }),
];
const WOOD = 200;

const PIGS: Extra[] = [
  { name: "pig", at: { x: 530, y: 2034 } },
  { name: "pig", at: { x: 548, y: 2062 } },
  { name: "piglet", at: { x: 520, y: 2064 } },
  { name: "piglet", at: { x: 562, y: 2042 } },
];

const COWS: Extra[] = [
  { name: "cow", at: { x: 534, y: 2038 } },
  { name: "calf", at: { x: 556, y: 2064 } },
];

const pens = async (page: Page) => {
  await director.dev(page, "stock", "wood", WOOD);
  await page.waitForTimeout(300);
  await director.build(page, "fence", [...PEN, ...FRAME]);
};

const BUILDING: Beat[] = [
  { act: "wait", ms: 600, still: true },
  { act: "build", item: "fence", at: { x: 624, y: 1996 }, aim: 500, after: 250 },
  { act: "build", item: "fence", at: { x: 640, y: 1996 }, aim: 450, after: 250 },
  { act: "build", item: "fence", at: { x: 656, y: 1996 }, aim: 450, after: 300 },
  { act: "run", to: { x: 680, y: 1954 }, within: 4, ms: 1500, walk: true },
  { act: "build", item: "fence", at: { x: 672, y: 1996 }, aim: 450, after: 250 },
  { act: "build", item: "fence", at: { x: 688, y: 1996 }, aim: 450, after: 300 },
  { act: "wait", ms: 900, still: true },
];

const FURNISHING: Beat[] = [
  { act: "wait", ms: 900, still: true },
  { act: "build", item: "clock", at: { x: 96, y: 72 }, aim: 500, after: 500 },
  { act: "run", to: { x: 124, y: 122 }, within: 4, ms: 1200, walk: true },
  { act: "build", item: "chest1", at: { x: 128, y: 80 }, aim: 450, after: 500 },
  { act: "wait", ms: 900, still: true },
];

const furnish = async (page: Page) => {
  await director.dev(page, "stock", "wood", 20);
  await director.dev(page, "stock", "iron1", 4);
  await director.dev(page, "stock", "glass", 2);
  await page.waitForTimeout(300);
};

type Shot = {
  map?: string;
  phase: string;
  weather: string;
  at: Point;
  still?: boolean;
  drift?: { from: Point; to: Point };
  setup?: (page: Page) => Promise<void>;
  life?: { kind: "butterflies" | "flies" | "bees"; at: Point }[];
  extras?: Extra[];
  beats?: Beat[];
  framing?: { radius: number; ease?: number };
  seconds: number;
};

const SHOTS: Record<string, Shot> = {
  "still-farm": { phase: "day", weather: "cloudy", at: { x: 900, y: 220 }, still: true, seconds: 0, extras: FARMYARD,
    setup: (page) => beds(page, FARM_BEDS) },
  "still-market": { phase: "day", weather: "cloudy", at: { x: 800, y: 1250 }, still: true, seconds: 0 },
  "still-harbor": { phase: "day", weather: "cloudy", at: { x: 900, y: 1400 }, still: true, seconds: 0, extras: HARBOR },
  "still-herbalist": { phase: "day", weather: "cloudy", at: { x: 600, y: 200 }, still: true, seconds: 0 },
  "still-home": { phase: "day", weather: "cloudy", at: { x: 780, y: 600 }, still: true, seconds: 0 },
  "still-night": { phase: "night", weather: "clear", at: { x: 800, y: 1250 }, still: true, seconds: 0 },
  farm: {
    phase: "day",
    weather: "cloudy",
    at: { x: 840, y: 176 },
    setup: async (page) => {
      await beds(page, FARM_BEDS);
      for (const [seed] of SOWN) await director.dev(page, "give", seed, 2);
    },
    extras: FARMYARD,
    life: [
      { kind: "butterflies", at: { x: 830, y: 100 } },
      { kind: "butterflies", at: { x: 700, y: 330 } },
      { kind: "bees", at: { x: 780, y: 120 } },
      { kind: "bees", at: { x: 745, y: 310 } },
      { kind: "flies", at: { x: 676, y: 216 } },
      { kind: "flies", at: { x: 650, y: 130 } },
    ],
    beats: [
      { act: "wait", ms: 500, still: true },
      ...SOWN.map(([seed, x]): Beat => ({ act: "use", item: "hoe", seed, at: { x, y: 200 }, after: 700, still: true })),
      { act: "use", item: "watering_can", at: { x: 808, y: 200 }, after: 1200, still: true },
      { act: "use", item: "watering_can", at: { x: 824, y: 200 }, after: 1200, still: true },
      { act: "use", item: "watering_can", at: { x: 840, y: 200 }, after: 1200, still: true },
      { act: "wait", ms: 800, still: true },
    ],
    seconds: 9,
  },
  fishing: {
    phase: "day",
    weather: "cloudy",
    at: { x: 925, y: 1585 },
    extras: HARBOR,
    beats: [
      { act: "wait", ms: 600 },
      { act: "use", item: "fishing_rod", at: { x: 1045, y: 1590 }, hold: 700, after: 4500 },
    ],
    seconds: 7,
  },
  herbalist: {
    phase: "day",
    weather: "cloudy",
    at: { x: 209, y: 410 },
    setup: async (page) => { await director.dev(page, "remove", "goose", -82, 21); },
    extras: POND,
    beats: [
      { act: "wait", ms: 600, still: true },
      { act: "run", to: { x: 209, y: 165 }, within: 10, ms: 7000, walk: true },
      { act: "wait", ms: 300, still: true },
    ],
    seconds: 7,
  },
  mill: {
    phase: "day",
    weather: "cloudy",
    at: { x: 470, y: 200 },
    setup: async (page) => {
      await beds(page, MILL_BEDS);
    },
    life: [
      { kind: "butterflies", at: { x: 690, y: 215 } },
      { kind: "butterflies", at: { x: 800, y: 120 } },
      { kind: "bees", at: { x: 680, y: 130 } },
      { kind: "bees", at: { x: 820, y: 240 } },
      { kind: "flies", at: { x: 720, y: 320 } },
      { kind: "flies", at: { x: 640, y: 110 } },
    ],
    drift: { from: { x: 470, y: 200 }, to: { x: 640, y: 170 } },
    seconds: 6,
  },
  "build-pigs": {
    phase: "day",
    weather: "cloudy",
    at: { x: 640, y: 1954 },
    setup: pens,
    extras: PIGS,
    beats: BUILDING,
    framing: { radius: 240 },
    seconds: 8,
  },
  "build-cows": {
    phase: "day",
    weather: "cloudy",
    at: { x: 640, y: 1954 },
    setup: pens,
    extras: COWS,
    beats: BUILDING,
    framing: { radius: 240 },
    seconds: 8,
  },
  "home-build": {
    map: "home",
    phase: "day",
    weather: "cloudy",
    at: { x: 100, y: 122 },
    setup: furnish,
    beats: FURNISHING,
    framing: { radius: 160 },
    seconds: 6,
  },
  village: {
    phase: "day",
    weather: "cloudy",
    at: { x: 300, y: 1260 },
    drift: { from: { x: 300, y: 1260 }, to: { x: 560, y: 1300 } },
    seconds: 8,
  },
};

const names = (process.argv[2] ?? Object.keys(SHOTS).join(",")).split(",");
const { browser, page } = await director.open();
const seed = `village-${Date.now()}`;
const first = SHOTS[names[0]] ?? SHOTS.farm;
await director.critters(page, CRITTERS, { bees: 0, gnats: 0 });
await director.stroll(page, STROLL);
await director.dev(page, "phase", first.phase);
await director.dev(page, "weather", first.weather);
await director.dev(page, "seed", seed);
await director.dev(page, "go", "village", ARRIVAL.x, ARRIVAL.y);
await director.settle(page, "village");
await director.place(page, AWAY, true);
await director.loaded(page, 2000, 10_000);
const ghost = !names.some((name) => SHOTS[name]?.beats);
await director.cinematic(page, ghost);
await director.closer(page, CLOSER);
await director.bound(page);

for (const name of names) {
  const shot = SHOTS[name];
  if (!shot) {
    console.error(`unknown shot "${name}", one of ${Object.keys(SHOTS).join(", ")}`);
    continue;
  }
  const dir = `${OUT}${RUN}village-${name}`;
  mkdirSync(dir, { recursive: true });
  console.log(`${name}: at ${shot.at.x},${shot.at.y}`);

  if (shot.phase !== first.phase || shot.weather !== first.weather)
    console.warn(`  ${name} wants ${shot.phase}/${shot.weather}, run it on its own to get it without a fade`);
  if (shot.map) {
    console.log(`  entering ${shot.map}: ${(await director.go(page, shot.map)).map}`);
    await director.cinematic(page, false);
    await director.closer(page, CLOSER);
    await director.bound(page);
  }
  await director.place(page, shot.at, true);
  const loading = Date.now();
  await director.loaded(page, 2000, 120_000);
  console.log(`  loaded in ${Math.round((Date.now() - loading) / 1000)}s, done: ${await page.evaluate(() => window.director.loaded())}`);
  if (shot.setup) await shot.setup(page);
  if (shot.life) console.log(`  life: ${(await director.life(page, shot.life)).join(", ")}`);
  const here = await director.at(page);
  for (const extra of shot.extras ?? [])
    await director.spawn(page, extra.name, { x: extra.at.x - here.x, y: extra.at.y - here.y });
  if (shot.extras?.length) {
    const seen = await director.creatures(page);
    for (const extra of shot.extras) {
      const got = seen.filter((c) => c.name === extra.name).sort((a, b) => Math.hypot(a.x - extra.at.x, a.y - extra.at.y) - Math.hypot(b.x - extra.at.x, b.y - extra.at.y))[0];
      console.log(`  ${extra.name} wanted ${extra.at.x},${extra.at.y} got ${got ? `${got.x},${got.y}` : "none"}`);
    }
  }
  let sails = 0;
  for (let i = 0; i < (shot.map ? 0 : 20) && !sails; i++) {
    sails = await director.animate(page, SAILS, SAILS_LIFT);
    if (!sails) await page.waitForTimeout(500);
  }
  const near = (await director.census(page, shot.at, 600)).filter((e) => !/farmplot|plant/.test(e.name));
  console.log(`  sails turning: ${sails}, ${near.length} others near: ${[...new Set(near.map((e) => e.name))].join(",")}`);
  await page.waitForTimeout(1500);
  const stood = await director.at(page);
  console.log(`  standing at ${stood.x},${stood.y}`);

  if (shot.still) {
    await page.screenshot({ path: `${dir}/still.png` });
    writeFileSync(`${dir}/still.json`, JSON.stringify({ shot: name, seed, at: shot.at }, null, 2));
    continue;
  }

  if (shot.beats) {
    await director.actor(page);
    await director.framing(page, shot.framing?.radius ?? FRAMING, shot.framing?.ease ?? EASE);
  }

  await director.shoot(page, `${dir}/take-1.mp4`, async () => {
    if (shot.drift) await director.track(page, [shot.drift.from, shot.drift.to], shot.seconds);
    else if (shot.beats) await director.fight(page, shot.beats);
    else await page.waitForTimeout(shot.seconds * 1000);
  });
  writeFileSync(`${dir}/take-1.json`, JSON.stringify({ shot: name, seed, at: shot.at, stood, script: shot.beats }, null, 2));
  if (shot.map) console.log(`  built: ${(await director.census(page, shot.at, 200)).filter((e) => /clock|chest|bookshelf/.test(e.name)).map((e) => `${e.name}@${e.x},${e.y}`).join(" ")}`);
}

await browser.close();
