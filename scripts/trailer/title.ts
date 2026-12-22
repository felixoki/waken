import { chromium } from "playwright-core";
import { spawn } from "child_process";
import { mkdirSync } from "fs";
import { dirname } from "path";

const CLIENT = process.env.WAKEN_CLIENT ?? "http://localhost:3000";
const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 60;
const SECONDS = Number(process.env.WAKEN_SECONDS ?? 9);
const OUT = process.argv[2] ?? "previews/trailer/edit/title.mp4";
const HIDE = `
  .fixed > div:last-child > div:not(:first-child):not(:nth-child(2)) { display: none !important; }
  .fixed > div:last-child > div:nth-child(2) > :not(canvas):not(h1):not(p) { display: none !important; }
  .fixed .top-6, .fixed button, .fixed input { display: none !important; }
  * { cursor: none !important; }
  .fixed p.tracking-widest { display: none !important; }
`;
const PATH: [number, number, number][] = [
  [0, -1.2, -0.9],
  [1.8, -0.9, -0.6],
  [4.5, 0.15, -0.6],
  [6.5, 0.7, -0.3],
  [9, 0.45, -0.6],
];

const ease = (k: number) => k * k * (3 - 2 * k);

const light = (t: number, title: { x: number; y: number; w: number; h: number }) => {
  const next = PATH.findIndex(([at]) => at > t);
  const [a, b] = next < 0 ? [PATH[PATH.length - 1], PATH[PATH.length - 1]] : next === 0 ? [PATH[0], PATH[0]] : [PATH[next - 1], PATH[next]];
  const k = b[0] === a[0] ? 0 : ease((t - a[0]) / (b[0] - a[0]));
  return {
    x: title.x + (a[1] + (b[1] - a[1]) * k) * title.w / 2,
    y: title.y + (a[2] + (b[2] - a[2]) * k) * title.h / 2,
  };
};

const browser = await chromium.launch({
  channel: "chrome",
  headless: process.env.WAKEN_WINDOW !== "1",
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("page:", e.message));
await page.clock.install({ time: 0 });
await page.goto(CLIENT);
await page.addStyleTag({ content: HIDE });
await page.waitForFunction(() => {
  const v = document.querySelector<HTMLVideoElement>("video");
  return !!v && v.readyState >= 2 && document.fonts.check("16px Arco");
});
await page.evaluate(() => {
  const v = document.querySelector<HTMLVideoElement>("video");
  v?.pause();
});

const title = await page.evaluate(() => {
  const r = document.querySelector(`canvas[class*="fade-in-dream"]`)?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null;
});
if (!title) throw new Error("glass title canvas not found");
console.log(`title at ${Math.round(title.x)},${Math.round(title.y)} ${Math.round(title.w)}x${Math.round(title.h)}`);

const now = (await page.evaluate("Date.now()")) as number;
await page.clock.pauseAt(now + 1000);

mkdirSync(dirname(OUT), { recursive: true });
const ffmpeg = spawn("ffmpeg", [
  "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
  "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT,
]);
const finished = new Promise<void>((done, fail) =>
  ffmpeg.on("close", (code) => (code === 0 ? done() : fail(new Error(`ffmpeg exited ${code}`)))),
);

const frames = SECONDS * FPS;
for (let i = 0; i < frames; i++) {
  const t = i / FPS;
  const at = light(t, title);
  await page.mouse.move(at.x, at.y);
  await page.evaluate((t) => {
    const v = document.querySelector<HTMLVideoElement>("video");
    if (v) v.currentTime = t % v.duration;
    for (const a of document.getAnimations()) {
      a.pause();
      a.currentTime = t * 1000;
    }
  }, t);
  for (let tries = 0; tries < 200; tries++) {
    const ready = await page.evaluate(() => {
      const v = document.querySelector<HTMLVideoElement>("video");
      return !v || (!v.seeking && v.readyState >= 2);
    });
    if (ready) break;
    await new Promise((done) => setTimeout(done, 5));
  }
  await page.clock.runFor(1000 / FPS);
  const png = await page.screenshot({ type: "png" });
  if (!ffmpeg.stdin.write(png)) await new Promise((done) => ffmpeg.stdin.once("drain", done));
  if (i % 60 === 0) process.stdout.write(` ${t}s`);
}
process.stdout.write("\n");
ffmpeg.stdin.end();
await finished;
await browser.close();
console.log(OUT);
