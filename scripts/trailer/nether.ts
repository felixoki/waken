import { existsSync, mkdirSync, writeFileSync } from "fs";
import { Beat, director, Point } from "./director";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;
const RUN = `runs/${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}/`;
if (existsSync(`${OUT}${RUN}`)) throw new Error(`${RUN} already exists, refusing to overwrite`);

const CLOSER = 1;
const CLEAR = 600;
const FRAMING = 420;
const EASE = 120;
const TAKES = Number(process.env.WAKEN_TAKES ?? 2);
const START: Point = { x: 800, y: 900 };
const BRINK: Point = { x: 800, y: 828 };
const ACROSS: Point = { x: 800, y: 742 };
const MEET: Point = { x: 752, y: 620 };

const BEATS: Beat[] = [
  { act: "wait", ms: 700, still: true },
  { act: "run", to: BRINK, within: 6, ms: 1500 },
  { act: "jump", toward: ACROSS },
  { act: "run", to: MEET, within: 6, ms: 2200, walk: true },
  { act: "wait", ms: 1800, still: true },
  { act: "engage" },
  { act: "wait", ms: 6500, still: true, face: { x: 752, y: 400 } },
];

const dir = `${OUT}${RUN}nether-villain`;
mkdirSync(dir, { recursive: true });
const { browser, page } = await director.open();

try {
  await director.dev(page, "freecast");
  await director.dev(page, "stage");
  await director.go(page, "nether");
  await director.cinematic(page, false);
  await director.unveil(page);
  await director.closer(page, CLOSER);
  await director.loaded(page, 2000, 20_000);

  for (let take = 1; take <= TAKES; take++) {
    if (take > 1) {
      await director.go(page, "village");
      await director.go(page, "nether");
      await director.unveil(page);
      await director.closer(page, CLOSER);
      await director.loaded(page, 2000, 20_000);
    }
    await director.hush(page, "up");
    await director.place(page, START, true);
    await director.loaded(page, 1500, 10_000);
    const villain = await director.hush(page, "up");
    console.log(`  take ${take}: villain at ${villain ? `${villain.x},${villain.y}` : "none"}`);
    await director.place(page, START, true);
    await page.waitForTimeout(1200);
    const here = await director.at(page);
    if (!here) throw new Error("player not placed");
    const around = (await director.creatures(page)).filter(
      (c) => c.name !== "villain" && Math.hypot(c.x - here.x, c.y - here.y) < CLEAR,
    );
    for (const c of around) await director.dev(page, "remove", c.name, Math.round(c.x - here.x), Math.round(c.y - here.y));
    console.log(`  removed: ${around.map((c) => c.name).join(", ") || "none"}`);
    await page.waitForTimeout(400);
    await director.actor(page);
    await director.framing(page, FRAMING, EASE);
    const out = `${dir}/take-${take}.mp4`;
    let steps: unknown = [];
    await director.shoot(page, out, async () => {
      steps = await director.fight(page, BEATS);
    });
    writeFileSync(out.replace(/\.mp4$/, ".json"), JSON.stringify({ villain, start: START, beats: BEATS, steps }, null, 2));
    console.log(`  ${out}`);
  }
} finally {
  await browser.close();
}
