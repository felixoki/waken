import { existsSync, mkdirSync, writeFileSync } from "fs";
import { director, Point, Survey } from "./director";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;
const RUN = `lookalike/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}/`;
if (existsSync(`${OUT}${RUN}`)) throw new Error(`${RUN} already exists, refusing to overwrite`);

const TILE = 16;
const GRID = 160;
const EDGE = 320;
const REACH = 340;
const FORESTS = Number(process.env.WAKEN_FORESTS ?? 4);
const BEST = Number(process.env.WAKEN_BEST ?? 6);

type Prop = { name: string; x: number; y: number };

const offset = (a: Point, b: Point): Point => ({ x: Math.round(a.x + b.x), y: Math.round(a.y + b.y) });
const within = (p: Prop, at: Point, r: number) => Math.hypot(p.x - at.x, p.y - at.y) <= r;

const TREE = /^tree/;
const BOULDER = /^rock\d+$/;
const TALL = /^(grass|tallgrass|reed|fern)/;

const score = (props: Prop[], pond: number, wet: number) => {
  if (wet > 0) return null;
  if (props.some((p) => TREE.test(p.name) && within(p, { x: 0, y: 0 }, 70))) return null;

  const tall = props.filter((p) => TALL.test(p.name) && within(p, { x: 0, y: 0 }, 150)).length;
  const boulder = props.some((p) => BOULDER.test(p.name) && within(p, { x: -15, y: -115 }, 90));
  const east = props.filter((p) => TREE.test(p.name) && p.x > 90 && Math.abs(p.y) < 160).length;
  const south = props.filter((p) => TREE.test(p.name) && p.y > 90 && Math.abs(p.x) < 220).length;
  const west = props.filter((p) => TREE.test(p.name) && p.x < -120 && p.y < 60).length;

  return {
    total:
      (pond > 0 ? 3 : 0) +
      (boulder ? 2 : 0) +
      Math.min(tall, 14) / 4 +
      Math.min(east, 10) / 4 +
      Math.min(south, 10) / 5 +
      Math.min(west, 6) / 6,
    pond: pond > 0,
    boulder,
    tall,
    east,
    south,
  };
};

const grid = (survey: Survey) => {
  const band = survey.bands.find((b) => b.biome === "forest");
  const top = band ? band.y * TILE : 0;
  const bottom = band ? (band.y + band.height) * TILE : survey.height;
  const out: Point[] = [];
  for (let y = top + EDGE; y < bottom - EDGE; y += GRID)
    for (let x = EDGE; x < survey.width - EDGE; x += GRID) out.push({ x, y });
  return out;
};

mkdirSync(`${OUT}${RUN}`, { recursive: true });
let named = false;
const found: { seed: string; at: Point; file: string; why: string; total: number }[] = [];

for (let f = 0; f < FORESTS; f++) {
  const seed = `lookalike-${Date.now()}`;
  const { browser, page } = await director.open();
  try {
    await director.dev(page, "phase", "day");
    await director.dev(page, "weather", "cloudy");
    await director.dev(page, "seed", seed);
    const survey = await director.go(page, "forest");
    await director.cinematic(page);
    console.log(`forest ${f + 1}/${FORESTS} seed ${seed}`);

    const ranked: { at: Point; total: number; why: string }[] = [];
    for (const at of grid(survey)) {
      if ((await director.wet(page, at, 170)) > 0) continue;
      await director.place(page, at);
      await director.loaded(page, 300, 5000);
      const props = await director.census(page, at, REACH);
      if (!named && props.length) {
        named = true;
        console.log("  names:", [...new Set(props.map((p) => p.name))].sort().join(" "));
      }
      const s = score(props, await director.wet(page, offset(at, { x: -290, y: 130 }), 100), 0);
      if (!s) continue;
      ranked.push({
        at,
        total: s.total,
        why: `${s.pond ? "pond" : "no pond"} · ${s.boulder ? "boulder" : "no boulder"} · ${s.tall} tall grass · ${s.east} trees east · ${s.south} south`,
      });
    }

    ranked.sort((a, b) => b.total - a.total);
    const picked: typeof ranked = [];
    for (const r of ranked) {
      if (picked.length >= BEST) break;
      if (picked.some((p) => Math.hypot(p.at.x - r.at.x, p.at.y - r.at.y) < 400)) continue;
      picked.push(r);
    }

    for (const r of picked) {
      await director.place(page, r.at);
      await director.loaded(page, 1500, 8000);
      const file = `${seed}-${r.at.x}-${r.at.y}.png`;
      await page.screenshot({ path: `${OUT}${RUN}${file}` });
      found.push({ seed, at: r.at, file, why: r.why, total: r.total });
      console.log(`  ${r.total.toFixed(1)} at ${r.at.x},${r.at.y}: ${r.why}`);
    }
  } finally {
    await browser.close();
  }
}

found.sort((a, b) => b.total - a.total);
writeFileSync(
  `${OUT}${RUN}index.html`,
  `<!DOCTYPE html><meta charset="utf-8"><title>Deer clearing look-alikes</title>
<style>body{background:#111;color:#ccc;font:14px system-ui;margin:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(560px,1fr));gap:16px}
img{width:100%;display:block}figure{margin:0}figcaption{padding:4px 0 12px;color:#888}</style>
<h1>Deer clearing look-alikes</h1>
<figure><img src="original.png"><figcaption>the take you picked (stills, area lost)</figcaption></figure>
<div class="grid">${found
    .map(
      (c, i) =>
        `<figure><img src="${c.file}"><figcaption>#${i + 1} · ${c.why}<br>WAKEN_SEED=${c.seed} WAKEN_SPOT=${c.at.x},${c.at.y}</figcaption></figure>`,
    )
    .join("\n")}</div>`,
);
console.log(`${OUT}${RUN}index.html`);
