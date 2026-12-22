import { spawn } from "child_process";
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { chromium } from "playwright-core";

const PAGE = resolve("previews/trailer/painting/index.html");
const SIT = 4500;
const DIM = 1000;
const ALONE = 2500;
const VANISH = 1000;
const HOLD = SIT + DIM + ALONE + VANISH + 300;
const SECONDS = (2000 + 1200 + HOLD + 1800) / 1000 + 0.2;
const FPS = 60;
const SCALE = 1920 / 188;
const TOP = 0;
const TRACE = [[43.5, 50], [45, 51.5], [46.5, 55], [48, 60], [49.5, 65], [51, 69], [53, 73], [54.5, 80], [55, 87], [53, 93], [23, 93], [21.5, 87], [22, 80], [24, 72], [27.5, 66], [32, 61.5], [35.5, 60], [37.5, 56], [40, 52]];
const inside = (x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = TRACE.length - 1; i < TRACE.length; j = i++) {
    const [ax, ay] = TRACE[i];
    const [bx, by] = TRACE[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
const GROW = 2.5;
const DARK = 24;
const edge = (x: number, y: number) =>
  Math.min(
    ...TRACE.map(([ax, ay], i) => {
      const [bx, by] = TRACE[(i + TRACE.length - 1) % TRACE.length];
      const dx = bx - ax;
      const dy = by - ay;
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - ax - k * dx, y - ay - k * dy);
    }),
  );
const DIST = Array.from({ length: 188 * 122 }, (_, i) => {
  const x = (i % 188) + 0.5;
  const y = Math.floor(i / 188) + 0.5;
  return Math.round((inside(x, y) ? -edge(x, y) : edge(x, y)) * 100) / 100;
});

const seed = Number(process.argv[2] ?? Date.now() % 2147483647);
const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
const dir = `previews/trailer/runs/${stamp}/painting`;
mkdirSync(dir, { recursive: true });
const out = `${dir}/take-1.mp4`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("page:", e.message));
await page.addInitScript(`
  let state = ${seed} >>> 0;
  Math.random = function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const clock = { now: 0, queue: [] };
  performance.now = function () { return clock.now; };
  window.requestAnimationFrame = function (callback) { return clock.queue.push(callback); };
  window.step = function (ms) {
    clock.now = ms;
    const due = clock.queue.splice(0);
    for (const callback of due) callback(ms);
    return due.length;
  };
  window.waiting = function () { return clock.queue.length; };
`);
const fadeRoom = `
  if (!CUT) {
    CUT = new Uint8Array(W * H);
    const dark = (i) => 0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2] < ${DARK};
    for (let i = 0; i < W * H; i++) CUT[i] = DIST[i] <= 0.3 || (DIST[i] < ${GROW} && dark(i)) ? 1 : 0;
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < W * H; i++) {
        if (!CUT[i] || DIST[i] <= 0) continue;
        const x = i % W, n = (x > 0 && CUT[i - 1]) + (x < W - 1 && CUT[i + 1]) + (CUT[i - W] || 0) + (CUT[i + W] || 0);
        if (n <= 1) { CUT[i] = 0; changed = true; }
      }
    }
  }
  const dim = smooth((t - IN - FIGURE - SIT) / DIM), gone = smooth((t - IN - FIGURE - SIT - DIM - ALONE) / VANISH);
  if (dim > 0) {
    const cw = canvas.width, ch = canvas.height;
    for (let Y = 0; Y < ch; Y++) {
      const row = Math.min(H - 1, Math.floor(Y / S)) * W;
      for (let X = 0; X < cw; X++) {
        const m = CUT[row + Math.min(W - 1, Math.floor(X / S))];
        const k = (1 - m) * (1 - dim) + m * (1 - gone);
        const j = Y * cw + X, p = pixels[j];
        pixels[j] = (p & 0xff000000) | (Math.round(((p >> 16) & 255) * k) << 16) | (Math.round(((p >> 8) & 255) * k) << 8) | Math.round((p & 255) * k);
      }
    }
  }
  ctx.putImageData(out, 0, 0);`;
const html = readFileSync(PAGE, "utf8")
  .replace("const W = 188, H = 122, S = 4;", `const W = 188, H = 122, S = ${SCALE};`)
  .replace("HOLD = 5000, OUT = 1800;", `HOLD = ${HOLD}, OUT = 1800; const SIT = ${SIT}, DIM = ${DIM}, ALONE = ${ALONE}, VANISH = ${VANISH}; const DIST = ${JSON.stringify(DIST)}; let CUT;`)
  .replace("  ctx.putImageData(out, 0, 0);\n  requestAnimationFrame(frame);", `${fadeRoom}\n  requestAnimationFrame(frame);`)
  .replace("const reveal = smooth((t - IN) / FIGURE) * (1 - smooth(leaving * 2.2));", "const reveal = smooth((t - IN * 0.55) / (IN * 0.6)) * (1 - smooth(leaving * 2.2));")
  .replace("const glow = smooth((t - IN - FIGURE * 0.6) / 350)", "const glow = smooth((t - IN * 0.55) / (IN * 0.6))");
if (![`S = ${SCALE}`, `const SIT = ${SIT}`, "const dim = smooth", "const DIST = [", "CUT[row", "smooth((t - IN * 0.55) / (IN * 0.6)) * (1 - smooth(leaving * 2.2))", "const glow = smooth((t - IN * 0.55)"].every((part) => html.includes(part))) throw new Error("painting page code changed");
await page.route("http://painting.local/", (route) => route.fulfill({ contentType: "text/html", body: html }));
await page.goto("http://painting.local/");
await page.waitForFunction("window.waiting() > 0");

const ffmpeg = spawn("ffmpeg", [
  "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
  "-vf", `crop=1920:1080:0:${TOP}`,
  "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out,
]);
const finished = new Promise<void>((done, fail) => ffmpeg.on("close", (code) => (code === 0 ? done() : fail(new Error(`ffmpeg exited ${code}`)))));

const frames = Math.round(SECONDS * FPS);
for (let f = 0; f < frames; f++) {
  const png = await page.evaluate<string>(`window.step(${(f * 1000) / FPS}); document.getElementById("c").toDataURL("image/png").split(",")[1]`);
  if (!ffmpeg.stdin.write(Buffer.from(png, "base64"))) await new Promise((done) => ffmpeg.stdin.once("drain", done));
}
ffmpeg.stdin.end();
await finished;
await browser.close();
writeFileSync(`${dir}/take-1.json`, JSON.stringify({ seed, seconds: SECONDS, sit: SIT, grow: GROW, dark: DARK, dim: DIM, alone: ALONE, vanish: VANISH, hold: HOLD, scale: SCALE, top: TOP, page: "previews/trailer/painting/index.html" }, null, 2));
console.log(`${out} · seed ${seed}`);
