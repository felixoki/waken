import { Page } from "playwright-core";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { overview } from "./overview";
import { director, Point, Pool, Sighting, Survey } from "./director";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;
const RUN = `runs/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}/`;
if (existsSync(new URL(`../../previews/trailer/${RUN}`, import.meta.url))) throw new Error(`${RUN} already exists, refusing to overwrite`);
const TILE = 16;
const HOP = { x: 640, y: 480 };
const HOP_WAIT = { min: 600, max: 6000 };
const LONE = 360;
const APART = 900;
const DRIFT = 160;
const FOLLOW_DRIFT = { x: 70, y: 0 };
const SECONDS = 14;
const SETTLE = 3000;
const POOL = 480;
const WATERS = ["waterfall", "lake", "river"];
const SHORE = 0.45;
const SNOWY = 0.6;
const DEEP_SNOW = 0.85;
const EDGE = 240;
const PREDATORS = /wolf|goblin|orc|troll|geist|shadow/;
const CAVE_ZONE = 36;
const DEEP = 840;

type Subject = "creatures" | "water" | "snow";
type Shot = { map: string; phase: string; weather: string; subject: Subject; per: number };
type Spot = { name: string; center: Point; label: string; creature?: Sighting };
type Stop = { at: Point; biome: string; image: string; count: number };

const SHOTS: Record<string, Shot> = {
  forest: { map: "forest", phase: "day", weather: "cloudy", subject: "creatures", per: 3 },
  snow: { map: "forest", phase: "day", weather: "cloudy", subject: "snow", per: 4 },
  water: { map: "forest", phase: "day", weather: "cloudy", subject: "water", per: 2 },
  rain: { map: "forest", phase: "day", weather: "rain", subject: "creatures", per: 2 },
  night: { map: "forest", phase: "night", weather: "clear", subject: "creatures", per: 2 },
  dungeon: { map: "dungeon", phase: "day", weather: "cloudy", subject: "creatures", per: 3 },
  temple: { map: "temple", phase: "day", weather: "cloudy", subject: "creatures", per: 3 },
  cave: { map: "cave", phase: "day", weather: "clear", subject: "creatures", per: 2 },
};

const names = process.argv[2]?.split(",") ?? Object.keys(SHOTS);

const biomeAt = (survey: Survey, y: number) =>
  survey.bands.find((b) => y >= b.y * TILE && y < (b.y + b.height) * TILE)
    ?.biome ?? survey.map;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const enter = async (page: Page, map: string): Promise<Survey> => {
  if (map !== "cave") return director.go(page, map);

  const forest = await director.go(page, "forest");
  for (const mouth of forest.landmarks.filter((l) => l.name === "cave_entrance")) {
    await director.place(page, { x: mouth.x, y: mouth.y + CAVE_ZONE + 120 });
    await director.loaded(page, 2000, 10_000);
    await director.place(page, { x: mouth.x, y: mouth.y + CAVE_ZONE });

    const entered = await director
      .settle(page, "cave", 30_000)
      .then(() => true)
      .catch(() => false);
    if (entered) return director.survey(page);
    console.log(`  cave entrance at ${mouth.x},${mouth.y} did not open`);
  }
  throw new Error("no cave entrance opened");
};

const scout = async (page: Page, survey: Survey, dir: string) => {
  const seen = new Map<string, Sighting>();
  const stops: Stop[] = [];
  mkdirSync(`${dir}/scout`, { recursive: true });

  const total =
    Math.ceil(survey.width / HOP.x) * Math.ceil(survey.height / HOP.y);

  for (let y = HOP.y / 2; y < survey.height; y += HOP.y)
    for (let x = HOP.x / 2; x < survey.width; x += HOP.x) {
      await director.place(page, { x, y });
      await director.loaded(page, HOP_WAIT.min, HOP_WAIT.max);

      const creatures = await director.creatures(page);
      for (const c of creatures) seen.set(c.id, c);

      const image = `scout/${x}-${y}.jpg`;
      await page.screenshot({ path: `${dir}/${image}`, type: "jpeg", quality: 60 });
      stops.push({ at: { x, y }, biome: biomeAt(survey, y), image, count: creatures.length });
      if (stops.length % 20 === 0) console.log(`  scouted ${stops.length}/${total}`);
    }

  return { creatures: [...seen.values()], stops };
};

const inside = (survey: Survey, p: Point) =>
  p.x > EDGE && p.y > EDGE && p.x < survey.width - EDGE && p.y < survey.height - EDGE;

const cast = (survey: Survey, all: Sighting[], per: number): Spot[] => {
  const creatures = all.filter((c) => inside(survey, c));
  const crowd = (c: Sighting) =>
    creatures.filter((o) => o !== c && distance(o, c) < LONE).length;
  const biomes = [...new Set(creatures.map((c) => biomeAt(survey, c.y)))];

  return biomes.flatMap((biome) => {
    const here = creatures.filter((c) => biomeAt(survey, c.y) === biome);
    const calm = here.filter((c) => !PREDATORS.test(c.name));
    const species = (name: string) => here.filter((c) => c.name === name).length;
    const ranked = (calm.length ? calm : here)
      .map((c) => ({ c, crowd: crowd(c), species: species(c.name) }))
      .sort((a, b) => a.crowd - b.crowd || a.species - b.species)
      .map(({ c }) => c);

    const picked: Spot[] = [];
    for (const fresh of [true, false])
      for (const c of ranked) {
        if (picked.length === per) break;
        if (fresh && picked.some((p) => p.creature?.name === c.name)) continue;
        if (picked.some((p) => distance(p.center, c) < APART)) continue;

        picked.push({
          name: `${biome}-${picked.length + 1}`,
          center: { x: c.x, y: c.y },
          label: c.name,
          creature: c,
        });
      }
    return picked;
  });
};

const pools = (pools: Pool[], per: number, kinds = WATERS): Spot[] =>
  kinds.flatMap((kind) => {
    const full = (POOL / TILE) ** 2;
    const fit = (p: Pool) =>
      kind === "lake"
        ? -Math.abs(p.cells / full - SHORE)
        : kind === "snow"
          ? -Math.abs(p.cells / full - DEEP_SNOW)
          : p.cells;
    const ranked = pools
      .filter((p) => p.kind === kind)
      .sort((a, b) => fit(b) - fit(a));
    if (!ranked.length) console.log(`no ${kind} on this map`);

    const picked: Spot[] = [];
    for (const p of ranked) {
      if (picked.length === per) break;
      if (picked.some((o) => distance(o.center, p) < APART)) continue;
      picked.push({ name: `${kind}-${picked.length + 1}`, center: p, label: kind });
    }
    return picked;
  });

const track = async (page: Page, spot: Spot, out: string) => {
  const { x, y } = spot.center;
  const start = { x: x - DRIFT, y: y + 20 };
  await director.place(page, start);
  await director.loaded(page, SETTLE, 10_000);

  console.log(`shooting ${spot.name} (${spot.label}) at ${Math.round(x)},${Math.round(y)}`);
  await director.shoot(page, out, () =>
    director.track(page, [start, { x, y }, { x: x + DRIFT, y: y - 20 }], SECONDS),
  );
};

const follow = async (page: Page, spot: Spot, creature: Sighting, out: string) => {
  await director.place(page, creature);
  await director.loaded(page, SETTLE, 10_000);

  const now = await director.creatures(page);
  const subject =
    now.find((c) => c.id === creature.id) ??
    now
      .filter((c) => c.name === creature.name && distance(c, creature) < LONE * 2)
      .sort((a, b) => distance(a, creature) - distance(b, creature))[0];
  if (!subject) return track(page, spot, out);

  await director.place(page, { x: subject.x - FOLLOW_DRIFT.x, y: subject.y - FOLLOW_DRIFT.y });
  await page.waitForTimeout(500);

  console.log(`shooting ${spot.name} following ${subject.name} at ${subject.x},${subject.y}`);
  await director.shoot(page, out, () =>
    director.follow(page, subject.id, FOLLOW_DRIFT, SECONDS),
  );
};

const film = (page: Page, spot: Spot, dir: string) => {
  const out = `${dir}/${spot.name}.mp4`;
  return spot.creature ? follow(page, spot, spot.creature, out) : track(page, spot, out);
};

const deep = async (page: Page, from: Point): Promise<Point> => {
  await director.place(page, from);
  await page.waitForTimeout(300);

  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const to = { x: from.x + Math.cos(angle) * DEEP, y: from.y + Math.sin(angle) * DEEP };
    const route = await director.reach(page, to);
    if (route && route.length > DEEP * 0.8) return route.end;
  }
  return from;
};

const tunnels = async (page: Page, survey: Survey): Promise<Spot[]> => [
  { name: "cave-1", center: survey.spawn, label: "tunnel" },
  { name: "cave-2", center: await deep(page, survey.spawn), label: "tunnel" },
];

const index = (name: string, shot: Shot, stops: Stop[], picked: Spot[]) => {
  const cells = stops
    .map(
      (s) =>
        `<figure><img src="${s.image}" loading="lazy"><figcaption>${s.biome} ${s.at.x},${s.at.y} · ${s.count} creatures</figcaption></figure>`,
    )
    .join("\n");
  const clips = picked
    .map(
      (s) =>
        `<figure><video src="${s.name}.mp4" controls loop muted autoplay></video><figcaption>${s.name}: ${s.label}</figcaption></figure>`,
    )
    .join("\n");

  return `<!DOCTYPE html><meta charset="utf-8"><title>Trailer: ${name}</title>
<style>body{background:#111;color:#ccc;font:14px system-ui;margin:24px}a{color:#9ac3c5}
.clips{display:grid;grid-template-columns:repeat(auto-fill,minmax(640px,1fr));gap:16px}
.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
img,video{width:100%;display:block;image-rendering:pixelated}figure{margin:0}figcaption{padding:4px 0 12px;color:#888}</style>
<p><a href="../../../index.html">All runs</a></p><h1>${name} · ${shot.map} · ${shot.phase} · ${shot.weather} · ${shot.subject}</h1><h2>Shots</h2><div class="clips">${clips}</div>
${cells ? `<h2>Scout</h2><div class="grid">${cells}</div>` : ""}`;
};

const snowfield = async (page: Page) => {
  const full = (POOL / TILE) ** 2;
  const cells = new Set(
    (await director.features(page, POOL))
      .filter((p) => p.kind === "snow" && p.cells / full >= SNOWY)
      .map((p) => `${Math.floor(p.x / POOL)}:${Math.floor(p.y / POOL)}`),
  );
  return (p: Point) => cells.has(`${Math.floor(p.x / POOL)}:${Math.floor(p.y / POOL)}`);
};

const plan = async (page: Page, shot: Shot, survey: Survey, dir: string) => {
  if (shot.subject === "water")
    return { stops: [], picked: pools(await director.features(page, POOL), shot.per) };

  console.log(`  scouting ${survey.width}x${survey.height}`);
  const { creatures, stops } = await scout(page, survey, dir);
  if (shot.subject === "snow") {
    const snowy = await snowfield(page);
    const picked = cast(survey, creatures.filter((c) => snowy(c)), shot.per);
    const fill = pools((await director.features(page, POOL)).filter((p) => p.kind === "snow"), shot.per, ["snow"])
      .filter((p) => !picked.some((o) => distance(o.center, p.center) < APART))
      .slice(0, Math.max(0, shot.per - picked.length));
    picked.push(...fill);
    writeFileSync(`${dir}/scout.json`, JSON.stringify({ survey, creatures, picked }, null, 2));
    return { stops, picked };
  }
  const picked = cast(survey, creatures, shot.per);
  if (shot.map === "cave" && !picked.length) picked.push(...(await tunnels(page, survey)));

  writeFileSync(`${dir}/scout.json`, JSON.stringify({ survey, creatures, picked }, null, 2));
  return { stops, picked };
};

for (const name of names) {
  const shot = SHOTS[name];
  if (!shot) {
    console.error(`unknown shot "${name}", one of ${Object.keys(SHOTS).join(", ")}`);
    continue;
  }

  const { browser, page } = await director.open();
  const dir = `${OUT}${RUN}${name}`;

  try {
    console.log(`${name}: entering ${shot.map}`);
    await director.dev(page, "phase", shot.phase);
    await director.dev(page, "weather", shot.weather);
    const survey = await enter(page, shot.map);
    mkdirSync(dir, { recursive: true });

    await director.cinematic(page);
    await director.unveil(page);

    const { stops, picked } = await plan(page, shot, survey, dir);
    for (const spot of picked) await film(page, spot, dir);

    writeFileSync(`${dir}/index.html`, index(name, shot, stops, picked));
  } catch (error) {
    console.error(`${name} failed:`, error instanceof Error ? error.message : error);
  } finally {
    await browser.close();
  }
}

overview();
console.log(`${OUT}index.html`);
