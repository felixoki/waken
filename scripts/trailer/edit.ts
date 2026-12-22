import { chromium } from "playwright-core";
import { spawnSync } from "child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";

const ROOT = "previews/trailer/";
const OUT = `${ROOT}edit/`;
const SOUNDS = "client/public/assets/sounds/";
const VOICE = process.env.WAKEN_VOICE ?? "previews/trailer-voice/round1/r1_2.wav";
const TITLE = `${OUT}title.mp4`;
const FPS = 60;
const AMBIENCE = 0.22;
const W = 3840;
const H = 2160;
const SHARP = `scale=${W}:${H}:flags=neighbor`;

type Cut = { clip: string; file: string; in: number; out: number };
type Transition = { kind: "fade" | "fadeblack" | "cut"; seconds: number };
type Sound = { file: string; at: number; volume?: number };
type Shot = {
  clip: string;
  seconds?: number;
  into: Transition;
  lines?: [number, number][];
  ambience: [string, number][];
  sounds?: Sound[];
  fight?: string;
};
type Step = { act: string; start: number; end: number };
type Beat = { act: string; spell?: string; clicks?: number; gap?: number };
type Take = { script: { lead: Beat[]; partner?: Beat[] }; steps: { lead: Step[]; partner?: Step[] } };

const LINES = [
  { text: "The villagers sleep troubled.", from: 2.46, to: 4.27 },
  { text: "Something haunts them in their dreams.", from: 5.25, to: 8.12 },
  { text: "Will you help us?", from: 9.07, to: 10.13 },
  { text: "In dreams you can wander any realm,", from: 12.92, to: 15.73 },
  { text: "and are capable of powers limited only by imagination.", from: 16.53, to: 20.25 },
  { text: "But be wary,", from: 21.77, to: 22.82 },
  { text: "you’re not alone in there.", from: 23.61, to: 24.58 },
  { text: "A dangerous cult is clinging to your downfall", from: 26.32, to: 29.57 },
  { text: "and hoping to set free what they call the Daeowol.", from: 30.03, to: 33.05 },
  { text: "Will you find it first?", from: 34.3, to: 35.77 },
  { text: "Tend to the village,", from: 38.19, to: 39.18 },
  { text: "gather the resources needed to supply it", from: 39.94, to: 43.44 },
  { text: "and find the fiend that’s haunting us.", from: 44.06, to: 47.17 },
  { text: "Waken now.", from: 48.8, to: 49.6 },
];

const FADE: Transition = { kind: "fade", seconds: 0.6 };
const QUICK: Transition = { kind: "fade", seconds: 0.3 };
const DIP: Transition = { kind: "fadeblack", seconds: 0.9 };
const CUT: Transition = { kind: "cut", seconds: 1 / FPS };

const SHOTS: Shot[] = [
  { clip: "#19", into: CUT, lines: [[0, 1.5]], ambience: [["ambience/people1.ogg", 0.8], ["ambience/birds1.ogg", 0.6]] },
  {
    clip: "#22", into: FADE, lines: [[1, 2.0]], ambience: [["ambience/birds1.ogg", 0.9]],
    sounds: [
      { file: "misc/sow.ogg", at: 0.9 }, { file: "misc/sow.ogg", at: 1.9 }, { file: "misc/sow.ogg", at: 2.9 },
      { file: "misc/watering.ogg", at: 3.6 }, { file: "misc/watering2.ogg", at: 4.8 },
    ],
  },
  {
    clip: "#25", into: FADE, ambience: [["ambience/birds2.ogg", 0.9]],
    sounds: [1.1, 1.8, 2.5, 4.75, 5.45].map((at) => ({ file: "misc/build_place.ogg", at })),
  },
  { clip: "#23", into: FADE, lines: [[2, 3.0]], ambience: [["water/river.ogg", 0.7], ["ambience/birds3.ogg", 0.6]], sounds: [{ file: "misc/millstone.ogg", at: 0, volume: 0.4 }] },
  {
    clip: "#24", into: FADE, ambience: [["ambience/canals.ogg", 0.9]],
    sounds: [
      { file: "misc/mine1.ogg", at: 0.95 }, { file: "misc/mine2.ogg", at: 1.8 }, { file: "misc/mine3.ogg", at: 2.65 },
      { file: "misc/rock_impact.ogg", at: 2.7, volume: 0.8 },
    ],
  },
  { clip: "#20", into: FADE, ambience: [["water/lake.ogg", 0.9], ["ambience/people1.ogg", 0.4]], sounds: [{ file: "misc/throw.ogg", at: 1.3, volume: 0.6 }, { file: "misc/splash.ogg", at: 2.0, volume: 0.6 }] },
  { clip: "#1", into: DIP, lines: [[3, 0.5]], ambience: [["water/waterfall.ogg", 1], ["ambience/birds2.ogg", 0.5]] },
  { clip: "#2", into: FADE, ambience: [["ambience/birds3.ogg", 0.8]], sounds: [{ file: "animals/deer_idle1.ogg", at: 1.2, volume: 0.5 }] },
  { clip: "#3", into: FADE, lines: [[4, 0.3]], ambience: [["ambience/winter_wind.ogg", 0.9]], sounds: [{ file: "animals/goat_idle2.ogg", at: 1.5, volume: 0.5 }] },
  { clip: "#5", into: FADE, lines: [[5, 2.2]], ambience: [["ambience/swamp.ogg", 1]] },
  { clip: "#7", into: FADE, lines: [[6, 1.0]], ambience: [["ambience/canals.ogg", 0.9]] },
  { clip: "#10", into: FADE, ambience: [["ambience/canals.ogg", 0.9]], sounds: [{ file: "animals/rat_idle1.ogg", at: 2.0, volume: 0.4 }] },
  { clip: "#8", into: DIP, lines: [[7, 0.8]], ambience: [["ambience/fog.ogg", 1]] },
  { clip: "#9", into: FADE, lines: [[8, 0.8]], ambience: [["ambience/fog.ogg", 1]] },
  { clip: "#21", into: DIP, lines: [[9, 0.8]], ambience: [["ambience/swamp.ogg", 0.7]], fight: "runs/2026-12-17-06-02-39/fight-duel-swamp/take-1.json" },
  { clip: "#14", into: CUT, ambience: [["ambience/fog.ogg", 0.7]], fight: "runs/2026-12-16-10-56-25/fight-golem-wave/take-2.json" },
  { clip: "#16", into: CUT, lines: [[10, 0.4]], ambience: [["ambience/storm1.ogg", 1]], sounds: [{ file: "weather/thunder2.ogg", at: 0.1, volume: 0.8 }], fight: "runs/2026-12-16-14-14-37/fight-storm/take-1.json" },
  { clip: "#15", into: QUICK, lines: [[11, 1.0]], ambience: [["ambience/swamp.ogg", 0.9]], sounds: [{ file: "creatures/troll_idle1.ogg", at: 0.8, volume: 0.7 }], fight: "runs/2026-12-16-18-59-15/fight-ambush-1/take-1.json" },
  {
    clip: "#26", into: DIP, lines: [[12, 1.9]], ambience: [["ambience/fog.ogg", 0.9], ["ambience/canals.ogg", 0.5]],
    sounds: [
      { file: "footsteps/jump1.ogg", at: 0.93 }, { file: "footsteps/land2.ogg", at: 1.75 },
      { file: "misc/portal.ogg", at: 5.2, volume: 0.8 }, { file: "spells/frog_leap.ogg", at: 5.95, volume: 0.9 },
    ],
  },
  { clip: "black", seconds: 1.8, into: { kind: "fadeblack", seconds: 0.35 }, lines: [[13, 0.4]], ambience: [] },
  { clip: "title", into: CUT, ambience: [["ambience/rain.ogg", 0.7], ["ambience/wind.ogg", 0.5]] },
];

const SPELLS: Record<string, string[]> = {
  slash: ["spells/slash1.ogg", "spells/slash2.ogg", "spells/slash3.ogg"],
  lightning_strike: ["spells/lightning_strike.ogg"],
  hypnic_jerk: ["spells/hypnic_jerk.ogg"],
  blink: ["spells/blink.ogg"],
  sunder: ["spells/sunder.ogg"],
  delta_wave: ["spells/delta_wave.ogg"],
  dark_wave: ["spells/dark_wave.ogg"],
  meteor_shower: ["spells/meteor.ogg"],
  grease: ["spells/grease.ogg"],
  shard: ["spells/shard_launch1.ogg"],
};

const fight = (path: string): Sound[] => {
  const take = JSON.parse(readFileSync(ROOT + path, "utf8")) as Take;
  const sounds: Sound[] = [];
  for (const who of ["lead", "partner"] as const) {
    const beats = take.script[who] ?? [];
    const steps = take.steps[who] ?? [];
    beats.forEach((beat, i) => {
      const step = steps[i];
      if (!step) return;
      if (beat.act === "roll") sounds.push({ file: "misc/roll.ogg", at: step.start / 1000, volume: 0.7 });
      if (beat.act !== "cast" || !beat.spell) return;
      const files = SPELLS[beat.spell];
      if (!files) return;
      const clicks = beat.clicks ?? 1;
      for (let c = 0; c < clicks; c++)
        sounds.push({ file: files[c % files.length], at: (step.start + c * (beat.gap ?? 230)) / 1000, volume: 0.8 });
    });
  }
  return sounds;
};

const probe = (file: string) =>
  Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).stdout.toString());

const cuts = JSON.parse(readFileSync(`${ROOT}cuts.json`, "utf8")) as Cut[];
const source = (clip: string) => {
  const cut = cuts.find((c) => c.clip.split(" ")[0] === clip);
  if (!cut) throw new Error(`no span for ${clip}`);
  return { file: ROOT + cut.file, from: cut.in / 1000, seconds: (cut.out - cut.in) / 1000 };
};

mkdirSync(`${OUT}subs`, { recursive: true });
if (!existsSync(TITLE)) throw new Error(`record the title card first: tsx scripts/trailer/title.ts ${TITLE}`);

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
for (const [i, line] of LINES.entries()) {
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="position:absolute;left:0;right:0;bottom:92px;text-align:center;font:400 46px Georgia,serif;color:#f4efe6;letter-spacing:0.5px;
      text-shadow:0 2px 3px rgba(0,0,0,.85),0 0 18px rgba(0,0,0,.6)">${line.text}</div></body></html>`);
  await page.screenshot({ path: `${OUT}subs/${i}.png`, omitBackground: true });
}
await browser.close();

const inputs: string[] = [];
const graph: string[] = [];
const input = (...args: string[]) => {
  inputs.push(...args);
  return inputs.filter((a) => a === "-i").length - 1;
};

let length = 0;
let video = "";
const placed: { shot: Shot; start: number; seconds: number }[] = [];

for (const [i, shot] of SHOTS.entries()) {
  let n: number;
  let seconds: number;
  if (shot.clip === "black") {
    seconds = shot.seconds ?? 1;
    n = input("-f", "lavfi", "-i", `color=black:s=${W}x${H}:r=${FPS}:d=${seconds}`);
    graph.push(`[${n}:v]format=yuv420p,setsar=1[v${i}]`);
  } else if (shot.clip === "title") {
    seconds = probe(TITLE);
    n = input("-i", TITLE);
    graph.push(`[${n}:v]fps=${FPS},scale=${W}:${H}:flags=lanczos,format=yuv420p,setsar=1[v${i}]`);
  } else {
    const s = source(shot.clip);
    seconds = s.seconds;
    n = input("-i", s.file);
    graph.push(`[${n}:v]trim=start=${s.from}:duration=${seconds},setpts=PTS-STARTPTS,fps=${FPS},${SHARP},format=yuv420p,setsar=1[v${i}]`);
  }

  if (!video) {
    video = `v${i}`;
    placed.push({ shot, start: 0, seconds });
    length = seconds;
    continue;
  }
  const d = shot.into.seconds;
  const start = length - d;
  const transition = shot.into.kind === "cut" ? "fade" : shot.into.kind;
  graph.push(`[${video}][v${i}]xfade=transition=${transition}:duration=${d.toFixed(4)}:offset=${start.toFixed(4)}[x${i}]`);
  video = `x${i}`;
  placed.push({ shot, start, seconds });
  length = start + seconds;
}

const TAIL = 1.5;
graph.push(`[${video}]fade=t=in:st=0:d=1.2,fade=t=out:st=${(length - TAIL).toFixed(3)}:d=${TAIL}[base]`);
video = "base";

const audio: string[] = [];
const voice = input("-i", VOICE);
const said = placed.flatMap(({ shot, start }) => (shot.lines ?? []).map(([line, at]) => ({ line, at: start + at })));
graph.push(`[${voice}:a]asplit=${said.length}${said.map((_, i) => `[vo${i}]`).join("")}`);

for (const [i, { line, at }] of said.entries()) {
  const l = LINES[line];
  const next = LINES[line + 1];
  const from = Math.max(0, l.from - 0.12);
  const to = next ? Math.min(next.from - 0.12, l.to + 1.4) : l.to + 1.4;
  const delay = Math.round(at * 1000);
  graph.push(`[vo${i}]atrim=start=${from}:end=${to},asetpts=PTS-STARTPTS,afade=t=out:st=${(to - from - 0.3).toFixed(3)}:d=0.3,adelay=${delay}|${delay}[say${i}]`);
  audio.push(`say${i}`);

  const sub = input("-loop", "1", "-framerate", String(FPS), "-t", (l.to - l.from + 0.5).toFixed(3), "-i", `${OUT}subs/${line}.png`);
  const shown = l.to - l.from + 0.5;
  graph.push(`[${sub}:v]format=rgba,fade=t=in:st=0:d=0.25:alpha=1,fade=t=out:st=${(shown - 0.35).toFixed(3)}:d=0.35:alpha=1,setpts=PTS+${at.toFixed(3)}/TB[sub${i}]`);
  graph.push(`[${video}][sub${i}]overlay=eof_action=pass:format=auto[s${i}]`);
  video = `s${i}`;
}

let k = 0;
for (const [i, { shot, start, seconds }] of placed.entries()) {
  const into = i ? shot.into.seconds : 0.6;
  const out = placed[i + 1]?.shot.into.seconds ?? TAIL;
  for (const [file, volume] of shot.ambience) {
    const n = input("-stream_loop", "-1", "-i", SOUNDS + file);
    const delay = Math.round(start * 1000);
    graph.push(`[${n}:a]aformat=channel_layouts=stereo,atrim=duration=${seconds.toFixed(3)},afade=t=in:d=${Math.max(into, 0.2).toFixed(3)},afade=t=out:st=${(seconds - Math.max(out, 0.2)).toFixed(3)}:d=${Math.max(out, 0.2).toFixed(3)},volume=${(volume * AMBIENCE).toFixed(3)},adelay=${delay}|${delay}[amb${k}]`);
    audio.push(`amb${k++}`);
  }
  const from = shot.clip.startsWith("#") ? source(shot.clip).from : 0;
  const sounds = [...(shot.sounds ?? []), ...(shot.fight ? fight(shot.fight).map((s) => ({ ...s, at: s.at - from })) : [])];
  for (const sound of sounds) {
    if (sound.at < 0 || sound.at > seconds) continue;
    const n = input("-i", SOUNDS + sound.file);
    const delay = Math.round((start + sound.at) * 1000);
    graph.push(`[${n}:a]aformat=channel_layouts=stereo,volume=${(sound.volume ?? 0.7).toFixed(2)},adelay=${delay}|${delay}[fx${k}]`);
    audio.push(`fx${k++}`);
  }
}

graph.push(`${audio.map((a) => `[${a}]`).join("")}amix=inputs=${audio.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,loudnorm=I=-16:TP=-1.5:LRA=11[mix]`);

const version = process.argv[2] ?? "v1";
const out = `${OUT}trailer-${version}.mp4`;
writeFileSync(`${OUT}graph-${version}.txt`, graph.join(";\n"));
const args = [
  "-y", "-loglevel", "error", ...inputs,
  "-/filter_complex", `${OUT}graph-${version}.txt`,
  "-map", `[${video}]`, "-map", "[mix]", "-t", length.toFixed(3),
  "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-tune", "animation", "-profile:v", "high", "-level", "5.2", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", out,
];
writeFileSync(`${OUT}args-${version}.json`, JSON.stringify(args));
console.log(`${placed.length} shots, ${length.toFixed(1)} s, ${audio.length} sounds`);
if (process.env.WAKEN_DRY) process.exit(0);
const run = spawnSync("ffmpeg", args, { stdio: "inherit" });
if (run.status !== 0) throw new Error(`ffmpeg exited ${run.status}`);
writeFileSync(
  `${OUT}trailer-${version}.json`,
  JSON.stringify({ voice: VOICE, shots: placed.map(({ shot, start, seconds }) => ({ clip: shot.clip, start: +start.toFixed(3), seconds })), lines: said }, null, 2),
);
console.log(out);
