import { Page } from "playwright-core";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { Beat, director, Filler, Mark, Point, Step, Survey } from "./director";
import { overview } from "./overview";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;
const KEPT = new URL("./takes/", import.meta.url).pathname;
const RUN = `runs/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}/`;
if (existsSync(new URL(`../../previews/trailer/${RUN}`, import.meta.url))) throw new Error(`${RUN} already exists, refusing to overwrite`);
const TILE = 16;
const OPEN = 200;
const SPOKES = 8;
const DETOUR = 1.3;
const LINE = 1.05;
const GRID = 360;
const EDGE = 800;
const APART = 900;
const DRY = 120;
const SWAMP_DRY = 48;
const SWAMP_GRID = 120;
const SWAMP_EDGE = 400;
const SWAMP_SPACE = 100;
const FOOTING = 24;
const SHORE_STEP = 120;
const SHORE_MIN = 40;
const SHORE_MAX = 70;
const SHORE_DRY = 60;
const APPROACH = 110;
const DEPTH = 2;
const STAGE_REACH = 96;
const STAGE_STEP = 32;
const HALL = 512;
const HALL_STEP = 96;
const TAKES = Number(process.env.WAKEN_TAKES ?? 3);
const TRACE = process.env.WAKEN_TRACE;
const VISITS = 6;
const PARTNER = { x: -85, y: 25 };
const CLOSER = 1;
const CLEAR = 700;
const FRAMING = 240;
const ROBE = process.env.WAKEN_ROBE ?? "robe6";

type Extra = { name: string; at: Point; health?: number };
type Scenario = {
  map: string;
  biome?: string;
  edge?: number;
  space?: number;
  margin?: number;
  grid?: number;
  indoor?: boolean;
  stage?: { prop: string; offset: Point };
  side?: number;
  shore?: (edge: Point, deep: Point) => Pick<Scenario, "cast" | "lead" | "partner">;
  filler?: Filler;
  settle?: number;
  lines?: boolean;
  fell?: number;
  phase: string;
  weather: string;
  duo: boolean;
  cast: Extra[];
  lead: Beat[];
  partner?: Beat[];
};

type Take = {
  scenario: string;
  seed?: string;
  arena: Point;
  script?: Scenario;
  steps?: { lead: Step[]; partner: Step[] };
};

const GOBLINS = "goblin1|goblin2";
const TEMPLE = "golem|bloodgeist1";
const ORIGIN = { x: 0, y: 0 };
const GEIST_SCAN = 1500;
const AMBUSH_GOBLIN = 140;
const STURDY = 300;
const SHARD_FULL = 1150;
const SHARD_REACH = 360;
const MIDWAY = 0.6;
const BRAWL = 0.25;
const LURE = 0.95;
const CANOPY = 90;

const group = (names: string[], x: number, y: number, health?: number): Extra[] =>
  [
    [0, 0],
    [16, -22],
    [-14, 24],
    [28, 18],
  ].map(([dx, dy], i) => ({
    name: names[i % names.length],
    at: { x: x + dx * Math.sign(x || 1), y: y + dy },
    health,
  }));

const pack = (x: number, y: number, health?: number) => group(["goblin1", "goblin2"], x, y, health);

const SCENARIOS: Record<string, Scenario> = {
  duel: {
    map: "forest",
    biome: "swamp",
    margin: SWAMP_DRY,
    grid: SWAMP_GRID,
    edge: SWAMP_EDGE,
    phase: "day",
    weather: "cloudy",
    duo: false,
    lines: true,
    space: SWAMP_SPACE,
    fell: CANOPY,
    filler: { spell: "slash", near: "orc1" },
    cast: [
      { name: "orc1", at: { x: 130, y: 0 }, health: STURDY },
      { name: "goblin1", at: { x: -75, y: 10 } },
      ...pack(-170, 0, STURDY),
    ],
    lead: [
      { act: "wait", ms: 400 },
      { act: "await", near: "orc1", within: 55, ms: 3000 },
      { act: "roll", toward: { x: 0, y: 110 } },
      { act: "run", to: { near: "goblin1" }, within: 26, ms: 1200 },
      { act: "cast", spell: "slash", at: { near: "goblin1" }, clicks: 3, gap: 230 },
      { act: "await", near: GOBLINS, count: 3, within: 150, ms: 700 },
      { act: "roll", toward: { x: 10, y: 110 } },
      { act: "cast", spell: "blink", at: { through: GOBLINS, by: 40, within: 240 }, after: 120 },
      { act: "cast", spell: "sunder", at: { near: GOBLINS }, after: 60 },
      { act: "punch" },
      { act: "wait", ms: 2600 },
    ],
  },
  duo: {
    map: "forest",
    biome: "swamp",
    margin: SWAMP_DRY,
    grid: SWAMP_GRID,
    edge: SWAMP_EDGE,
    phase: "day",
    weather: "cloudy",
    duo: true,
    filler: { spell: "slash", near: GOBLINS },
    cast: [...pack(195, -40, STURDY), ...pack(210, 55, STURDY)],
    lead: [
      { act: "wait", ms: 300 },
      { act: "await", near: GOBLINS, count: 4, within: 100, ms: 6000 },
      { act: "cast", spell: "hypnic_jerk", at: { near: GOBLINS }, after: 60 },
      { act: "punch" },
      { act: "signal", name: "jerk" },
      { act: "roll", toward: { x: -40, y: 60 } },
      { act: "cast", spell: "slash", at: { near: GOBLINS }, clicks: 3, gap: 230, after: 150 },
      { act: "roll", toward: { x: 60, y: -40 } },
      { act: "cast", spell: "slash", at: { near: GOBLINS }, clicks: 3, gap: 230 },
    ],
    partner: [
      { act: "run", to: { x: -30, y: 30 }, within: 12, ms: 1200 },
      { act: "cue", name: "jerk", ms: 9000 },
      { act: "wait", ms: 250 },
      { act: "cast", spell: "lightning_strike", at: { near: GOBLINS }, after: 400 },
      { act: "roll", toward: { x: 20, y: -50 } },
      { act: "cast", spell: "lightning_strike", at: { near: GOBLINS }, after: 400 },
      { act: "run", to: { near: GOBLINS }, within: 34, ms: 1200 },
      { act: "cast", spell: "slash", at: { near: GOBLINS }, clicks: 3, gap: 230 },
    ],
  },
  storm: {
    map: "forest",
    biome: "forest",
    phase: "day",
    weather: "rain",
    duo: true,
    cast: group(["orc1"], 190, 0, 100),
    lead: [
      { act: "run", to: { near: "orc1" }, within: 110, ms: 900 },
      { act: "await", near: "orc1", count: 3, within: 95, ms: 2500 },
      { act: "cast", spell: "delta_wave", at: { near: "orc1" }, after: 60 },
      { act: "punch", zoom: 1.06 },
      { act: "signal", name: "soak" },
      { act: "roll", toward: { x: -40, y: 50 } },
      { act: "cast", spell: "slash", at: { near: "orc1" }, clicks: 3, gap: 230, after: 200 },
      { act: "roll", toward: { x: -80, y: -20 } },
      { act: "cast", spell: "slash", at: { near: "orc1" }, clicks: 3, gap: 230 },
    ],
    partner: [
      { act: "run", to: { x: -100, y: 30 }, within: 12, ms: 900 },
      { act: "cast", spell: "shard", at: { near: "orc1", within: SHARD_REACH }, hold: SHARD_FULL, after: 200 },
      { act: "cue", name: "soak", ms: 9000 },
      { act: "roll", toward: { x: 0, y: -40 } },
      { act: "cast", spell: "lightning_strike", at: { through: "orc1", by: 0, within: 320 }, after: 300 },
      { act: "run", to: { near: "orc1" }, within: 34, ms: 1200 },
      { act: "cast", spell: "slash", at: { near: "orc1" }, clicks: 4, gap: 230 },
    ],
  },
  ambush: {
    map: "forest",
    biome: "swamp",
    phase: "day",
    weather: "cloudy",
    duo: true,
    filler: { spell: "slash", near: `${GOBLINS}|bog_troll` },
    cast: [],
    lead: [],
    shore: (edge, deep) => {
      const toward = (f: number, side = 0): Point => ({
        x: Math.round(edge.x * f - edge.y * side),
        y: Math.round(edge.y * f + edge.x * side),
      });
      const start = toward(BRAWL);
      return {
        cast: [
          { name: "bog_troll", at: deep },
          ...group(["goblin1", "goblin2"], start.x, start.y, AMBUSH_GOBLIN),
          ...group(["goblin2", "goblin1"], toward(LURE, 0.35).x, toward(LURE, 0.35).y, AMBUSH_GOBLIN),
        ],
        lead: [
          { act: "wait", ms: 600 },
          { act: "run", to: toward(MIDWAY), within: 14, ms: 900 },
          { act: "wait", ms: 400 },
          { act: "roll", toward: toward(1) },
          { act: "run", to: toward(LURE, 0.12), within: 12, ms: 900 },
          { act: "await", near: "bog_troll", within: 55, ms: 3500 },
          { act: "signal", name: "troll" },
          { act: "roll", toward: ORIGIN },
          { act: "cast", spell: "grease", at: { near: "bog_troll" }, after: 250 },
          { act: "cast", spell: "meteor_shower", at: { near: "bog_troll" }, after: 120 },
          { act: "punch" },
          { act: "wait", ms: 2800 },
        ],
        partner: [
          { act: "wait", ms: 900 },
          { act: "run", to: toward(LURE, -0.15), within: 12, ms: 1200 },
          { act: "cue", name: "troll", ms: 9000 },
          { act: "wait", ms: 900 },
          { act: "cast", spell: "lightning_strike", at: { near: "bog_troll" }, after: 1200 },
          { act: "wait", ms: 2000 },
        ],
      };
    },
  },
  golem: {
    map: "temple",
    space: 100,
    indoor: true,
    stage: { prop: "altar", offset: { x: 0, y: 120 } },
    phase: "day",
    weather: "cloudy",
    duo: true,
    filler: { spell: "slash", near: TEMPLE },
    settle: GEIST_SCAN,
    cast: [
      { name: "golem", at: { x: 140, y: 0 } },
      { name: "bloodgeist1", at: { x: PARTNER.x + 45, y: PARTNER.y + 30 } },
      { name: "bloodgeist1", at: { x: 195, y: -15 } },
      { name: "bloodgeist1", at: { x: 185, y: 40 } },
    ],
    lead: [
      { act: "wait", ms: 200 },
      { act: "cue", name: "momentum", ms: 2500 },
      { act: "run", to: { near: "golem" }, within: 30, ms: 1500 },
      { act: "cast", spell: "slash", at: { near: "golem" }, clicks: 4, gap: 230 },
      { act: "await", near: "bloodgeist1", count: 2, within: 130, ms: 1800 },
      { act: "cast", spell: "blink", at: { through: TEMPLE, by: 30, within: 220 }, after: 120 },
      { act: "signal", name: "blink" },
      { act: "cast", spell: "sunder", at: { near: TEMPLE }, after: 60 },
      { act: "punch" },
      { act: "wait", ms: 2600 },
    ],
    partner: [
      { act: "cast", spell: "gain_momentum", at: ORIGIN, after: 250 },
      { act: "signal", name: "momentum" },
      { act: "cast", spell: "shield", at: ORIGIN, after: 300 },
      { act: "wait", ms: 500 },
      { act: "cast", spell: "heal_party", at: ORIGIN, after: 300 },
      { act: "cue", name: "blink", ms: 9000 },
      { act: "cast", spell: "meteor_shower", at: { near: TEMPLE }, after: 2600 },
    ],
  },
};

const names = process.argv[2]?.split(",") ?? Object.keys(SCENARIOS);

const kept = (name: string): Take | undefined => {
  const file = `${KEPT}${name}.json`;
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Take) : undefined;
};

const offset = (origin: Point, p: Point): Point => ({ x: origin.x + p.x, y: origin.y + p.y });

const anchor = (beats: Beat[], origin: Point): Beat[] => {
  const mark = (m: Mark): Mark => ("x" in m ? offset(origin, m) : m);
  return beats.map((beat) => {
    if (beat.act === "run") return { ...beat, to: mark(beat.to) };
    if (beat.act === "roll") return { ...beat, toward: mark(beat.toward) };
    if (beat.act === "cast") return { ...beat, at: mark(beat.at) };
    if (beat.act === "spawn") return { ...beat, at: offset(origin, beat.at) };
    return beat;
  });
};

const spokes = async (page: Page, at: Point, space: number) => {
  let clear = 0;
  for (let i = 0; i < SPOKES; i++) {
    const angle = (i / SPOKES) * Math.PI * 2;
    const to = { x: at.x + Math.cos(angle) * space, y: at.y + Math.sin(angle) * space };
    const route = await director.reach(page, to);
    if (route && route.length <= space * DETOUR && Math.hypot(route.end.x - to.x, route.end.y - to.y) <= 24)
      clear++;
  }
  return clear;
};

const open = async (page: Page, at: Point, space: number) => (await spokes(page, at, space)) === SPOKES;

const dry = async (page: Page, at: Point, cast: Extra[], margin = DRY) => {
  if (await director.wet(page, at, margin)) return false;
  for (const extra of cast)
    if (await director.wet(page, offset(at, extra.at), FOOTING)) return false;
  return true;
};

const flip = (scenario: Scenario): Scenario => {
  const point = (p: Point): Point => ({ x: -p.x, y: p.y });
  const mark = (m: Mark): Mark => ("x" in m ? point(m) : m);
  const beats = (list: Beat[]): Beat[] =>
    list.map((beat) => {
      if (beat.act === "run") return { ...beat, to: mark(beat.to) };
      if (beat.act === "roll") return { ...beat, toward: mark(beat.toward) };
      if (beat.act === "cast") return { ...beat, at: mark(beat.at) };
      if (beat.act === "spawn") return { ...beat, at: point(beat.at) };
      return beat;
    });
  return {
    ...scenario,
    side: -(scenario.side ?? 1),
    cast: scenario.cast.map((extra) => ({ ...extra, at: point(extra.at) })),
    lead: beats(scenario.lead),
    partner: scenario.partner && beats(scenario.partner),
  };
};

const straight = async (page: Page, from: Point, to: Point, detour = DETOUR) => {
  const route = await director.reach(page, to);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return !!route && route.length <= distance * detour + 8 && Math.hypot(route.end.x - to.x, route.end.y - to.y) <= 24;
};

const lines = async (page: Page, at: Point, cast: Extra[]) => {
  for (const extra of cast)
    if (!(await straight(page, at, offset(at, extra.at), LINE))) return false;
  return true;
};

const shores = async (page: Page, survey: Survey, scenario: Scenario, count: number) => {
  const band = survey.bands.find((b) => b.biome === scenario.biome);
  const top = band ? band.y * TILE + GRID : EDGE;
  const bottom = band ? (band.y + band.height) * TILE - GRID : survey.height - EDGE;
  const found: { at: Point; script: Scenario }[] = [];

  for (let y = top; y < bottom && found.length < count; y += SHORE_STEP)
    for (let x = EDGE; x < survey.width - EDGE && found.length < count; x += SHORE_STEP) {
      const edge = { x, y };
      if (found.some((f) => Math.hypot(f.at.x - x, f.at.y - y) < APART)) continue;
      if (await director.wet(page, edge, FOOTING)) continue;

      const deep = await director.deep(page, edge, SHORE_MIN, SHORE_MAX, DEPTH);
      if (!deep) continue;

      const dx = edge.x - deep.x;
      const dy = edge.y - deep.y;
      const length = Math.hypot(dx, dy) || 1;
      const at = { x: Math.round(edge.x + (dx / length) * APPROACH), y: Math.round(edge.y + (dy / length) * APPROACH) };
      if (await director.wet(page, at, SHORE_DRY)) continue;

      await director.place(page, at);
      await director.loaded(page, 300, 4000);
      const stood = await director.at(page);
      if (!stood || Math.hypot(stood.x - at.x, stood.y - at.y) > 8) continue;
      if (!(await straight(page, at, edge))) continue;

      const relative = (p: Point): Point => ({ x: p.x - at.x, y: p.y - at.y });
      found.push({ at, script: { ...scenario, ...scenario.shore!(relative(edge), relative(deep)) } });
    }

  return found;
};

const stages = async (page: Page, scenario: Scenario, count: number) => {
  const stage = scenario.stage!;
  await director.loaded(page, 2000, 15_000);
  const props = await director.props(page, stage.prop);
  if (!props.length) throw new Error(`no ${stage.prop} in this map`);

  const scored: { at: Point; script: Scenario; clear: number }[] = [];
  for (const prop of props)
    for (let dy = -STAGE_REACH; dy <= STAGE_REACH; dy += STAGE_STEP)
      for (let dx = -STAGE_REACH; dx <= STAGE_REACH; dx += STAGE_STEP) {
        const at = offset(prop, { x: stage.offset.x + dx, y: stage.offset.y + dy });
        await director.place(page, at);
        await director.loaded(page, 150, 3000);
        const stood = await director.at(page);
        if (!stood || Math.hypot(stood.x - at.x, stood.y - at.y) > 8) continue;

        for (const script of [scenario, flip(scenario)]) {
          const partner = { x: PARTNER.x * (script.side ?? 1), y: PARTNER.y };
          const spots = [...script.cast.map((e) => e.at), ...(script.duo ? [partner] : [])];
          let reachable = true;
          for (const spot of spots)
            if (!(await straight(page, at, offset(at, spot)))) {
              reachable = false;
              break;
            }
          if (reachable) scored.push({ at, script, clear: await spokes(page, at, scenario.space ?? OPEN) });
        }
      }

  if (!scored.length) throw new Error(`no open floor by any ${stage.prop}`);
  scored.sort((a, b) => b.clear - a.clear);
  return Array.from({ length: count }, (_, i) => scored[i % Math.min(scored.length, 3)]);
};

const halls = async (page: Page, survey: Survey, space: number, count: number) => {
  const scored: { at: Point; clear: number }[] = [];
  for (let dy = -HALL; dy <= HALL; dy += HALL_STEP)
    for (let dx = -HALL; dx <= HALL; dx += HALL_STEP) {
      const at = { x: Math.round(survey.spawn.x + dx), y: Math.round(survey.spawn.y + dy) };
      if (at.x < 0 || at.y < 0 || at.x > survey.width || at.y > survey.height) continue;

      await director.place(page, at);
      await director.loaded(page, 200, 3000);
      const stood = await director.at(page);
      if (!stood || Math.hypot(stood.x - at.x, stood.y - at.y) > 8) continue;
      scored.push({ at, clear: await spokes(page, at, space) });
    }

  const found: Point[] = [];
  for (const { at, clear } of scored.sort((a, b) => b.clear - a.clear)) {
    if (clear < SPOKES - 2 || found.length >= count) break;
    if (!found.some((f) => Math.hypot(f.x - at.x, f.y - at.y) < space * 2)) found.push(at);
  }
  return found;
};

const arenas = async (page: Page, survey: Survey, scenario: Scenario, count: number) => {
  const band = survey.bands.find((b) => b.biome === scenario.biome);
  const edge = scenario.edge ?? EDGE;
  const space = scenario.space ?? OPEN;
  const grid = scenario.grid ?? Math.min(GRID, space * 2);
  const apart = Math.min(APART, space * 4);
  const top = band ? band.y * TILE + GRID : edge;
  const bottom = band ? (band.y + band.height) * TILE - GRID : survey.height - edge;
  const found: Point[] = [];
  const tally = { points: 0, centre: 0, dry: 0, best: 0 };
  const near: Point[] = [];

  for (const shift of [0, grid / 2])
    for (let y = top + shift; y < bottom && found.length < count; y += grid)
      for (let x = edge + shift; x < survey.width - edge && found.length < count; x += grid) {
        const at = { x, y };
        if (found.some((f) => Math.hypot(f.x - x, f.y - y) < apart)) continue;

        tally.points++;
        if (!(await director.wet(page, at, scenario.margin ?? DRY))) tally.centre++;
        if (!(await dry(page, at, scenario.cast, scenario.margin))) continue;
        tally.dry++;
        await director.place(page, at);
        await director.loaded(page, 400, 5000);
        const clear = await spokes(page, at, space);
        if (scenario.lines && !(await lines(page, at, scenario.cast))) continue;
        tally.best = Math.max(tally.best, clear);
        if (clear === SPOKES) found.push(at);
        else if (clear === SPOKES - 1) near.push(at);
      }

  if (found.length) return found;
  console.log(`  ${tally.points} points from y ${top} to ${bottom}, ${tally.centre} dry at the centre, ${tally.dry} with dry footing for the cast, best ${tally.best}/${SPOKES} spokes clear`);
  return near.slice(0, count);
};

const take = async (
  lead: Page,
  partner: Page | undefined,
  name: string,
  scenario: Scenario,
  arena: Point,
  out: string,
  seed: string,
) => {
  await director.place(lead, arena);
  if (partner) await director.place(partner, offset(arena, { x: PARTNER.x * (scenario.side ?? 1), y: PARTNER.y }));
  await director.loaded(lead, 2500, 10_000);
  await director.dev(lead, "clear", CLEAR);
  await director.actor(lead);
  if (partner) await director.actor(partner);
  await director.framing(lead, FRAMING);
  await lead.waitForTimeout(800);

  const origin = await director.at(lead);
  if (scenario.fell)
    for (const tree of (await director.census(lead, arena, scenario.fell)).filter((c) => /^tree/.test(c.name)))
      await director.dev(lead, "remove", tree.name, tree.x, tree.y);
  for (const extra of scenario.cast)
    await director.spawn(lead, extra.name, extra.at, extra.health);
  if (scenario.settle) await lead.waitForTimeout(scenario.settle);
  console.log(`    cast ${(await director.census(lead, arena, 500)).filter((c) => !/^(tree|bush|rock|flora)/.test(c.name)).map((c) => `${c.name}@${c.x},${c.y}`).join(" ")}`);

  const lead$ = anchor(scenario.lead, origin);
  const partner$ = scenario.partner ? anchor(scenario.partner, origin) : [];

  let steps: Take["steps"];
  if (TRACE) await director.watch(lead, arena, 500, TRACE);
  await director.shoot(
    lead,
    out,
    async () => {
      const [a, b] = await Promise.all([
        director.fight(lead, lead$, scenario.filler),
        partner ? director.fight(partner, partner$, scenario.filler) : Promise.resolve([]),
      ]);
      steps = { lead: a, partner: b };
    },
    partner ? [partner] : [],
  );

  console.log(`    left ${(await director.census(lead, arena, 500)).filter((c) => !/^(tree|bush|rock|flora)/.test(c.name)).map((c) => `${c.name}@${c.x},${c.y}`).join(" ")}`);
  if (TRACE) writeFileSync(out.replace(/\.mp4$/, ".trace.txt"), (await director.watched(lead)).join("\n"));
  const record: Take = { scenario: name, seed, arena, script: scenario, steps };
  writeFileSync(out.replace(/\.mp4$/, ".json"), JSON.stringify(record, null, 2));
};

for (const name of names) {
  const keep = kept(name);
  const scenario = keep ? keep.script ?? SCENARIOS[keep.scenario] : SCENARIOS[name];
  if (!scenario) {
    console.error(`unknown scenario "${name}", one of ${Object.keys(SCENARIOS).join(", ")} or a file in takes/`);
    continue;
  }

  const dir = `${OUT}${RUN}fight-${name}`;
  mkdirSync(dir, { recursive: true });

  const lead = await director.open();
  const partner = scenario.duo ? await director.open(lead.world) : undefined;

  try {
    console.log(`${name}: entering ${scenario.map}`);
    await director.dev(lead.page, "phase", scenario.phase);
    await director.dev(lead.page, "weather", scenario.weather);
    const base = keep?.seed ?? `${name}-${Date.now()}`;
    let seed = base;
    for (const actor of [lead, partner]) {
      if (!actor) continue;
      await director.dev(actor.page, "freecast");
      await director.dev(actor.page, "stage");
    }

    let staged: { at: Point; script: Scenario }[] = [];
    let found: Point[] = [];
    for (let visit = 0; visit < VISITS; visit++) {
      seed = visit ? `${base}-${visit}` : base;
      if (visit)
        for (const actor of [lead, partner]) {
          if (!actor) continue;
          await director.dev(actor.page, "go", "village");
          await director.settle(actor.page, "village");
        }
      await director.dev(lead.page, "seed", seed);
      console.log(`  seed ${seed}`);
      await director.dev(lead.page, "go", scenario.map, ...(partner ? ["all"] : []));
      await director.settle(lead.page, scenario.map);
      if (partner) await director.settle(partner.page, scenario.map);
      if (scenario.stage && !keep) {
        await director.loaded(lead.page, 2000, 15_000);
        if (!(await director.props(lead.page, scenario.stage.prop)).length) {
          console.log(`  no ${scenario.stage.prop}, entering again`);
          continue;
        }
      }
      const survey = await director.survey(lead.page);

      await director.cinematic(lead.page, false);
      if (scenario.indoor) await director.unveil(lead.page);
      await director.closer(lead.page, CLOSER);
      if (partner && ROBE) console.log(`  dressed ${await director.dress(lead.page, ROBE)} partner in ${ROBE}`);
      if (partner) await director.cinematic(partner.page, false);
      if (partner && scenario.indoor) await director.unveil(partner.page);

      await director.actor(lead.page);
      if (!keep) console.log(`  finding ${TAKES} arenas in the ${scenario.biome ?? scenario.map}`);
      staged = scenario.stage
        ? await stages(lead.page, scenario, TAKES).catch(() => [])
        : scenario.shore
          ? await shores(lead.page, survey, scenario, TAKES)
          : [];
      if (keep && staged.length) {
        const pinned = staged.reduce((best, s) =>
          Math.hypot(s.at.x - keep.arena.x, s.at.y - keep.arena.y) < Math.hypot(best.at.x - keep.arena.x, best.at.y - keep.arena.y) ? s : best,
        );
        if (pinned.at.x !== keep.arena.x || pinned.at.y !== keep.arena.y) console.log(`  pinned arena ${keep.arena.x},${keep.arena.y} not among the staged spots, filming there anyway`);
        staged = Array.from({ length: TAKES }, () => ({ ...pinned, at: keep.arena }));
      }
      found = staged.length
        ? staged.map((s) => s.at)
        : keep && !scenario.indoor
        ? Array.from({ length: TAKES }, () => keep.arena)
        : scenario.indoor
          ? await halls(lead.page, survey, scenario.space ?? OPEN, TAKES)
          : scenario.shore
            ? []
            : await arenas(lead.page, survey, scenario, TAKES);
      if (found.length || keep) break;
      console.log("  nowhere to stage it, entering again");
    }
    if (!found.length) throw new Error("no open ground");

    const clips: string[] = [];
    for (const [i, arena] of found.entries()) {
      const clip = `take-${i + 1}.mp4`;
      console.log(`  take ${i + 1} at ${arena.x},${arena.y}`);
      const script = staged[i]?.script ?? scenario;
      await take(lead.page, partner?.page, keep?.scenario ?? name, script, arena, `${dir}/${clip}`, seed);
      clips.push(clip);
    }

    writeFileSync(
      `${dir}/index.html`,
      `<!DOCTYPE html><meta charset="utf-8"><title>Fight: ${name}</title>
<style>body{background:#111;color:#ccc;font:14px system-ui;margin:24px}a{color:#9ac3c5}
.clips{display:grid;grid-template-columns:repeat(auto-fill,minmax(640px,1fr));gap:16px}
video{width:100%;display:block}figure{margin:0}figcaption{padding:4px 0 12px;color:#888}</style>
<p><a href="../../../index.html">All runs</a></p><h1>fight · ${name}</h1><div class="clips">${clips
        .map((c) => `<figure><video src="${c}" controls loop muted autoplay></video><figcaption>${c}</figcaption></figure>`)
        .join("\n")}</div>`,
    );
  } catch (error) {
    console.error(`${name} failed:`, error instanceof Error ? error.message : error);
  } finally {
    await lead.browser.close();
    await partner?.browser.close();
  }
}

overview();
console.log(`${OUT}index.html`);
