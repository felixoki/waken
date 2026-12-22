import { chromium, Browser, Page } from "playwright-core";
import { spawn } from "child_process";
import { mkdirSync, writeFileSync } from "fs";
import { dirname } from "path";

export type Point = { x: number; y: number };
export type Sighting = { id: string; name: string; x: number; y: number };
export type Pool = { kind: string; x: number; y: number; cells: number };
export type Route = { length: number; end: Point };
export type Mark =
  | Point
  | { near: string; within?: number }
  | { through: string; by: number; within: number };
export type Beat =
  | { act: "wait"; ms: number; still?: boolean; face?: Point }
  | { act: "await"; near: string; within: number; ms: number; count?: number }
  | { act: "signal"; name: string }
  | { act: "slow"; scale: number; ms: number }
  | { act: "spawn"; name: string; at: Point; hp?: number }
  | { act: "health"; name: string; hp: number; near?: string }
  | { act: "punch"; zoom?: number; shake?: number }
  | { act: "cue"; name: string; ms: number; still?: boolean }
  | { act: "run"; to: Mark; within?: number; ms?: number; walk?: boolean }
  | { act: "roll"; toward: Mark }
  | { act: "jump"; toward: Mark }
  | { act: "engage" }
  | { act: "use"; item: string; at: Mark; after?: number; hold?: number; still?: boolean; seed?: string }
  | { act: "build"; item: string; at: Point; aim?: number; after?: number }
  | { act: "cast"; spell: string; at: Mark; clicks?: number; gap?: number; taps?: number[]; after?: number; hold?: number };
export type Filler = { spell: string; near: string };
export type Step = { act: Beat["act"]; start: number; end: number; from: Point; to?: Point };
export type Survey = {
  map: string;
  width: number;
  height: number;
  spawn: Point;
  bands: { label: string; biome?: string; y: number; height: number }[];
  landmarks: Omit<Sighting, "id">[];
};

type Director = {
  ready: () => boolean;
  loaded: () => boolean;
  survey: () => Survey | null;
  hide: () => void;
  unveil: () => void;
  features: (bucket: number) => Pool[];
  smooth: (on: boolean) => void;
  closer: (steps: number) => number;
  fired: () => string[];
  sounds: () => Mix | null;
  hear: (names: string[]) => void;
  place: (to: Point, exact?: boolean) => void;
  creatures: () => Sighting[];
  track: (path: Point[], seconds: number) => Promise<void>;
  follow: (id: string, drift: Point, seconds: number) => Promise<void>;
  reach: (to: Point) => Route | null;
  actor: () => void;
  reveal: () => void;
  hush: (facing: string) => Point | null;
  overcast: (scale: number) => void;
  bound: () => void;
  at: () => Point | null;
  fight: (beats: Beat[], filler?: Filler) => Promise<Step[]>;
  props: (name: string) => Point[];
  wet: (at: Point, radius: number) => number;
  critters: (scale: number, fixed?: Record<string, number>) => void;
  life: (spots: { kind: "butterflies" | "flies" | "bees"; at: Point }[]) => string[];
  animate: (name: string, lift?: number) => number;
  build: (name: string, points: Point[]) => number;
  stroll: (scale: number) => void;
  startle: (kind: "frog", every: number, chance: number, seconds: number) => void;
  leap: (sprite: string, at: Point, after: number) => void;
  face: (id: string, facing: "up" | "down" | "left" | "right", hold: number) => void;
  walk: (id: string, to: Point, after: number) => void;
  climb: (id: string, after: number, only?: "up" | "down" | "left" | "right", rest?: number) => Point | null;
  enter: (map: string) => Point | null;
  probe: (id: string) => { x: number; y: number; state: string; facing: string } | null;
  ledges: (at: Point, radius: number, north?: boolean) => number;
  brink: (at: Point, reach: number) => Point | null;
  census: (at: Point, radius: number) => { name: string; x: number; y: number; health: number; effects: string[] }[];
  watch: (at: Point, radius: number, pattern: string) => void;
  watched: () => string[];
  decor: (at: Point, radius: number) => number;
  deep: (at: Point, min: number, max: number, depth: number) => Point | null;
  tick: (pace: number) => void;
  pace: () => number;
  tempo: (base: number) => void;
  framing: (radius: number, ease?: number) => void;
  dress: (sheet: string) => Promise<number>;
  pause: () => void;
  frame: () => Promise<string>;
  resume: () => void;
};

declare const window: {
  director: Director;
  dev: (name: string, ...args: (string | number)[]) => void;
};

const CLIENT = process.env.WAKEN_CLIENT ?? "http://localhost:3000";
const WIDTH = 1920;
const HEIGHT = 1080;
const LONGEST = 60 * 45;

export type Voice = { id: number; file: string; ambience: boolean; volume: number; pan: number; rate: number; loop: boolean; seek: number };
export type Mix = { bus: number; dim: number; cutoff: number; master: number; playing: Voice[] };

export const director = {
  open: async (
    join?: string,
  ): Promise<{ browser: Browser; page: Page; world: string }> => {
    const browser = await chromium.launch({
      channel: "chrome",
      headless: process.env.WAKEN_WINDOW !== "1",
      args: [
        "--use-angle=metal",
        "--enable-gpu",
        "--ignore-gpu-blocklist",
        `--window-size=${WIDTH},${HEIGHT + 120}`,
        "--disable-backgrounding-occluded-windows",
        "--disable-renderer-backgrounding",
        "--disable-background-timer-throttling",
        "--autoplay-policy=no-user-gesture-required",
      ],
    });
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    page.on("pageerror", (e) => console.error("page:", e.message));
    page.on("crash", () => console.error("page crashed"));
    page.on("close", () => console.error("page closed"));
    page.on("console", (m) => {
      if (m.type() === "error") console.error("console:", m.text().slice(0, 300));
    });
    browser.on("disconnected", () => console.error("browser disconnected"));

    await page.goto(CLIENT);
    await page.mouse.click(WIDTH / 2, HEIGHT / 2);

    if (join) {
      await page.getByRole("button", { name: "Join", exact: true }).click();
      await page.getByPlaceholder("World ID").fill(join);
      await page.getByPlaceholder("World ID").press("Enter");
      await director.settle(page);
      return { browser, page, world: join };
    }

    const created = page.waitForResponse(
      (r) => r.request().method() === "POST" && /\/worlds$/.test(new URL(r.url()).pathname),
    );
    await page.getByRole("button", { name: "New game" }).click();
    await page.getByPlaceholder("World name").fill(`trailer ${Date.now()}`);
    await page.getByPlaceholder("World name").press("Enter");
    const { worldId } = (await (await created).json()) as { worldId: string };
    await director.settle(page);

    return { browser, page, world: worldId };
  },

  settle: async (page: Page, map?: string, timeout = 180_000): Promise<void> => {
    await page.waitForFunction(
      (map) =>
        !!window.director?.ready() &&
        (!map || window.director.survey()?.map === map),
      map,
      { timeout, polling: 250 },
    );
    await page.waitForTimeout(2500);
  },

  dev: (page: Page, name: string, ...args: (string | number)[]) =>
    page.evaluate(([name, args]) => window.dev(name, ...args), [
      name,
      args,
    ] as const),

  survey: async (page: Page): Promise<Survey> => {
    const survey = await page.evaluate(() => window.director.survey());
    if (!survey) throw new Error("no survey");
    return survey;
  },

  go: async (page: Page, map: string): Promise<Survey> => {
    await director.dev(page, "go", map);
    await director.settle(page, map);
    return director.survey(page);
  },

  place: (page: Page, to: Point, exact = false) =>
    page.evaluate(([to, exact]) => window.director.place(to, exact), [to, exact] as const),

  creatures: (page: Page) =>
    page.evaluate(() => window.director.creatures()),

  cinematic: async (page: Page, ghost = true) => {
    await page.addStyleTag({
      content: "#root > div > :not(#game) { display: none !important; }",
    });
    await page.evaluate((ghost) => {
      if (ghost) window.director.hide();
      window.director.smooth(true);
    }, ghost);
  },

  loaded: (page: Page, min: number, max: number) =>
    page
      .waitForTimeout(min)
      .then(() =>
        page.waitForFunction(() => window.director.loaded(), null, {
          timeout: max,
          polling: 100,
        }),
      )
      .catch(() => undefined),

  actor: (page: Page) => page.evaluate(() => window.director.actor()),
  reveal: (page: Page) => page.evaluate(() => window.director.reveal()),
  hush: (page: Page, facing: string) => page.evaluate((facing) => window.director.hush(facing), facing),
  overcast: (page: Page, scale: number) => page.evaluate((scale) => window.director.overcast(scale), scale),
  bound: (page: Page) => page.evaluate(() => window.director.bound()),

  framing: (page: Page, radius: number, ease?: number) =>
    page.evaluate(([radius, ease]) => window.director.framing(radius, ease), [radius, ease] as const),

  tempo: (page: Page, base: number) =>
    page.evaluate((base) => window.director.tempo(base), base),

  dress: (page: Page, sheet: string) =>
    page.evaluate((sheet) => window.director.dress(sheet), sheet),

  closer: (page: Page, steps: number) =>
    page.evaluate((steps) => window.director.closer(steps), steps),

  at: async (page: Page): Promise<Point> => {
    const at = await page.evaluate(() => window.director.at());
    if (!at) throw new Error("no player");
    return at;
  },

  deep: (page: Page, at: Point, min: number, max: number, depth: number) =>
    page.evaluate(([at, min, max, depth]) => window.director.deep(at, min, max, depth), [at, min, max, depth] as const),

  life: (page: Page, spots: { kind: "butterflies" | "flies" | "bees"; at: Point }[]) =>
    page.evaluate((spots) => window.director.life(spots), spots),
  critters: (page: Page, scale: number, fixed: Record<string, number> = {}) =>
    page.evaluate(([scale, fixed]) => window.director.critters(scale, fixed), [scale, fixed] as const),
  animate: (page: Page, name: string, lift = 0) =>
    page.evaluate(([name, lift]) => window.director.animate(name, lift), [name, lift] as const),
  build: (page: Page, name: string, points: Point[]) =>
    page.evaluate(([name, points]) => window.director.build(name, points), [name, points] as const),
  watch: (page: Page, at: Point, radius: number, pattern: string) =>
    page.evaluate(([at, radius, pattern]) => window.director.watch(at, radius, pattern), [at, radius, pattern] as const),

  watched: (page: Page) => page.evaluate(() => window.director.watched()),

  census: (page: Page, at: Point, radius: number) =>
    page.evaluate(([at, radius]) => window.director.census(at, radius), [at, radius] as const),
  face: (page: Page, id: string, facing: "up" | "down" | "left" | "right", hold: number) =>
    page.evaluate(([id, facing, hold]) => window.director.face(id, facing, hold), [id, facing, hold] as const),
  walk: (page: Page, id: string, to: Point, after: number) =>
    page.evaluate(([id, to, after]) => window.director.walk(id, to, after), [id, to, after] as const),
  climb: (page: Page, id: string, after: number, only?: "up" | "down" | "left" | "right", rest?: number) =>
    page.evaluate(([id, after, only, rest]) => window.director.climb(id, after, only, rest), [id, after, only, rest] as const),
  enter: (page: Page, map: string) => page.evaluate((map) => window.director.enter(map), map),
  probe: (page: Page, id: string) => page.evaluate((id) => window.director.probe(id), id),
  brink: (page: Page, at: Point, reach: number) =>
    page.evaluate(([at, reach]) => window.director.brink(at, reach), [at, reach] as const),
  ledges: (page: Page, at: Point, radius: number, north = false) =>
    page.evaluate(([at, radius, north]) => window.director.ledges(at, radius, north), [at, radius, north] as const),
  leap: (page: Page, sprite: string, at: Point, after: number) =>
    page.evaluate(([sprite, at, after]) => window.director.leap(sprite, at, after), [sprite, at, after] as const),
  stroll: (page: Page, scale: number) => page.evaluate((scale) => window.director.stroll(scale), scale),
  startle: (page: Page, every: number, chance: number, seconds: number) =>
    page.evaluate(([every, chance, seconds]) => window.director.startle("frog", every, chance, seconds), [every, chance, seconds] as const),

  decor: (page: Page, at: Point, radius: number) =>
    page.evaluate(([at, radius]) => window.director.decor(at, radius), [at, radius] as const),

  wet: (page: Page, at: Point, radius: number) =>
    page.evaluate(([at, radius]) => window.director.wet(at, radius), [at, radius] as const),

  props: (page: Page, name: string) => page.evaluate((name) => window.director.props(name), name),

  fight: (page: Page, beats: Beat[], filler?: Filler) =>
    page.evaluate(([beats, filler]) => window.director.fight(beats, filler), [beats, filler] as const),

  spawn: async (page: Page, name: string, offset: Point, health?: number) => {
    const before = (await director.creatures(page)).filter((c) => c.name === name).length;
    await director.dev(
      page,
      "spawn",
      name,
      Math.round(offset.x),
      Math.round(offset.y),
      ...(health === undefined ? [] : [health]),
    );
    await page
      .waitForFunction(
        ([name, before]) =>
          window.director.creatures().filter((c) => c.name === name).length > before,
        [name, before] as const,
        { timeout: 5000, polling: 50 },
      )
      .catch(() => console.log(`  ${name} did not appear`));
  },

  unveil: (page: Page) => page.evaluate(() => window.director.unveil()),

  features: (page: Page, bucket: number) =>
    page.evaluate((bucket) => window.director.features(bucket), bucket),

  reach: (page: Page, to: Point) =>
    page.evaluate((to) => window.director.reach(to), to),

  follow: (page: Page, id: string, drift: Point, seconds: number) =>
    page.evaluate(
      ([id, drift, seconds]) => window.director.follow(id, drift, seconds),
      [id, drift, seconds] as const,
    ),

  track: (page: Page, path: Point[], seconds: number) =>
    page.evaluate(([path, seconds]) => window.director.track(path, seconds), [
      path,
      seconds,
    ] as const),

  shoot: async (
    page: Page,
    out: string,
    action: () => Promise<unknown>,
    extras: Page[] = [],
  ) => {
    mkdirSync(dirname(out), { recursive: true });

    const ffmpeg = spawn("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      "60",
      "-c:v",
      "png",
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "14",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      out,
    ]);
    const finished = new Promise<void>((done, fail) =>
      ffmpeg.on("close", (code) =>
        code === 0 ? done() : fail(new Error(`ffmpeg exited ${code}`)),
      ),
    );

    await page.evaluate(() => window.director.pause());
    for (const extra of extras) await extra.evaluate(() => window.director.pause());

    let running = true;
    const acting = action().finally(() => {
      running = false;
    });
    acting.catch(() => undefined);

    let frames = 0;
    const heard: (Mix | null)[] = [];
    try {
      while (running) {
        const pace = extras.length ? await page.evaluate(() => window.director.pace()) : 1;
        const [png] = await Promise.all([
          page.evaluate(() => window.director.frame()),
          ...extras.map((extra) => extra.evaluate((pace) => window.director.tick(pace), pace)),
        ]);
        if (extras.length) {
          const pages = [page, ...extras];
          const fired = await Promise.all(pages.map((p) => p.evaluate(() => window.director.fired())));
          for (const [i, names] of fired.entries())
            if (names.length)
              await Promise.all(
                pages
                  .filter((_, j) => j !== i)
                  .map((p) => p.evaluate((names) => window.director.hear(names), names)),
              );
        }
        heard.push(await page.evaluate(() => window.director.sounds()));
        if (++frames % 120 === 0) process.stdout.write(` ${frames / 60}s`);
        if (frames > LONGEST) throw new Error(`clip ran past ${LONGEST / 60}s`);
        if (!ffmpeg.stdin.write(Buffer.from(png, "base64")))
          await new Promise((done) => ffmpeg.stdin.once("drain", done));
      }
      process.stdout.write("\n");
      if (!running) await acting;
    } finally {
      ffmpeg.stdin.end();
      await page.evaluate(() => window.director.resume());
      for (const extra of extras) await extra.evaluate(() => window.director.resume());
    }

    await finished;
    writeFileSync(out.replace(/\.mp4$/, ".sound.json"), JSON.stringify({ fps: 60, frames: heard }));
  },
};
