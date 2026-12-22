import { spawnSync } from "child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { mix, type Warp } from "./mix.js";

const ROOT = "previews/trailer/";
const OUT = `${ROOT}edit/`;
const SOUNDS = "client/public/assets/sounds/";
const W = 3840;
const H = 2160;
const AMBIENCE = 0.22;
const LEVEL = -22;
const LOUDER = 4;
const FADE = 1;
const HOLD = 0.75;
const OPEN = FADE;
const CLOSE = FADE;
const SLOW = 1;
const FPS = Math.round(60 * SLOW);

type Cut = { clip: string; file: string; in: number; out: number };
type Into = { kind: "cut" } | { kind: "fade" | "fadeblack"; seconds: number } | { kind: "black"; out: number; in: number; hold: number };
type Sound = { file: string; at: number; volume?: number };
type Shot = { clip: string; seconds?: number; speed?: number; into?: Into; ambience?: [string, number][]; sounds?: Sound[]; fight?: string; sound?: { log: string; match?: string; mute?: string[] } };
type Beat = { act: string; spell?: string; clicks?: number; gap?: number };
type Take = { script: { lead: Beat[]; partner?: Beat[] }; steps: { lead: { start: number }[]; partner?: { start: number }[] } };
type Text = { text: string; on: string; until?: string; scale: number; x: number | "center"; bottom: number; drift: number; from: number; fade: number; out?: number };

const FULL: Shot[] = [
  { clip: "#2", sound: { log: "runs/2026-12-21-19-58-50/vignette-forest-deer/take-1" } },
  { clip: "#1", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-00-26/vignette-forest-waterfall/take-1" }, sounds: [{ file: "animals/bear_idle.ogg", at: 7.3, volume: 0.35 }] },
  { clip: "#31", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-15-29/vignette-swamp-otter/take-1" } },
  { clip: "#32", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-35-04/vignette-mountain-snowfield/take-1", mute: ["misc/hit"] }, sounds: [{ file: "animals/goat_idle2.ogg", at: 3.1, volume: 0.8 }] },
  { clip: "#19", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-04-32/village-village/take-1" } },
  { clip: "#20", into: { kind: "fade", seconds: FADE }, sound: { log: "runs/2026-12-21-20-04-32/village-fishing/take-1" } },
  { clip: "#28", into: { kind: "fade", seconds: FADE }, sound: { log: "runs/2026-12-21-20-04-32/village-mill/take-1" } },
  { clip: "#27", into: { kind: "fade", seconds: FADE }, sound: { log: "runs/2026-12-21-20-55-58/village-farm/take-1" } },
  { clip: "#25", into: { kind: "fade", seconds: FADE }, sound: { log: "runs/2026-12-21-20-04-32/village-build-pigs/take-1" }, sounds: [{ file: "previews/audit/pig/pig_4.ogg", at: 2.4, volume: 0.2 }] },
  { clip: "#53", into: { kind: "fade", seconds: FADE }, sound: { log: "runs/2026-12-22-10-30-58/village-home-build/take-1" } },
  { clip: "#18", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, ambience: [["ambience/night.ogg", 0.8]] },
  { clip: "black", seconds: 3.5, into: { kind: "black", out: 0.5, in: 0.1, hold: 0.1 }, ambience: [["ambience/night.ogg", 0.5]] },
  { clip: "#10", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-00-26/vignette-dungeon-corridor/take-1" } },
  { clip: "#7", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-00-26/vignette-mountain-cave-chest/take-1" } },
  { clip: "#9", into: { kind: "black", out: FADE, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-21-20-00-26/vignette-temple-study/take-1" } },
  { clip: "#54", into: { kind: "black", out: FADE, in: 0, hold: HOLD }, sound: { log: "runs/2026-12-22-10-48-47/fight-golem-j/take-1" } },
  { clip: "#15", into: { kind: "cut" }, sound: { log: "runs/2026-12-21-21-43-55/fight-ambush-1/take-1", match: "runs/2026-12-16-18-59-15/fight-ambush-1/take-1" } },
  { clip: "#16", into: { kind: "cut" }, sound: { log: "runs/2026-12-21-21-43-55/fight-storm-1/take-2", match: "runs/2026-12-16-14-14-37/fight-storm/take-1" } },
  { clip: "#21", into: { kind: "cut" }, sound: { log: "runs/2026-12-21-20-06-54/fight-duel-swamp/take-3", match: "runs/2026-12-17-06-02-39/fight-duel-swamp/take-1" } },
  { clip: "#64", into: { kind: "black", out: 0, in: FADE, hold: HOLD }, sound: { log: "runs/2026-12-22-12-06-33/nether-villain/take-1" } },
  { clip: "#65", into: { kind: "black", out: 0.4, in: 0, hold: 0.8 }, sound: { log: "runs/2026-12-22-12-06-33/nether-villain/take-1" } },
  { clip: "black-waken", seconds: 2.2, into: { kind: "cut" } },
  { clip: "#66", into: { kind: "cut" }, ambience: [["ambience/rain.ogg", 0.6]] },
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

const anchors = (path: string) => {
  const take = JSON.parse(readFileSync(`${ROOT}${path}.json`, "utf8")) as Take;
  return (["lead", "partner"] as const).flatMap((who) =>
    (take.script[who] ?? []).map((beat, i) => ({ who, i, act: beat.act, start: take.steps[who]?.[i]?.start })),
  );
};

const recorded = (log: string, match?: string, mute: string[] = []) => {
  const warp: Warp = [];
  if (match) {
    const kept = anchors(match);
    for (const step of anchors(log))
      if (step.start !== undefined && ["cast", "roll", "run"].includes(step.act)) {
        const twin = kept.find((k) => k.who === step.who && k.i === step.i);
        if (twin?.start !== undefined) warp.push([step.start, twin.start]);
      }
  }
  const out = `${ROOT}${log}${match ? ".matched" : ""}${mute.length ? ".muted" : ""}.sound.wav`;
  if (!existsSync(out)) mix(`${ROOT}${log}.sound.json`, out, warp, mute);
  return out;
};

const level = (wav: string, from: number, span: number, target: number) => {
  const probe = spawnSync("ffmpeg", ["-nostdin", "-ss", String(from), "-t", String(span), "-i", wav, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const mean = Number(/mean_volume: (-?[\d.]+) dB/.exec(probe.stderr)?.[1] ?? target);
  return 10 ** (Math.min(target - mean, 30) / 20);
};

const fight = (path: string): Sound[] => {
  const take = JSON.parse(readFileSync(ROOT + path, "utf8")) as Take;
  const sounds: Sound[] = [];
  for (const who of ["lead", "partner"] as const) {
    const steps = take.steps[who] ?? [];
    (take.script[who] ?? []).forEach((beat, i) => {
      const step = steps[i];
      if (!step) return;
      if (beat.act === "roll") sounds.push({ file: "misc/roll.ogg", at: step.start / 1000, volume: 0.7 });
      const files = beat.act === "cast" && beat.spell ? SPELLS[beat.spell] : undefined;
      if (!files) return;
      for (let c = 0; c < (beat.clicks ?? 1); c++) sounds.push({ file: files[c % files.length], at: (step.start + c * (beat.gap ?? 230)) / 1000, volume: 0.8 });
    });
  }
  return sounds;
};

const WORDS: Text[] = [
  { text: "Discount Games", on: "#2", until: "#1", scale: 3, x: 220, bottom: 290, drift: 12, from: 0.3, fade: FADE },
  { text: "presents", on: "#2", until: "#1", scale: 2, x: 260, bottom: 220, drift: -12, from: 0.5, fade: FADE },
  { text: "Come to our village", on: "#19", scale: 3, x: "center", bottom: 160, drift: 0, from: 1.2, fade: FADE / 2, out: 1.6 },
  { text: "Life is peaceful here", on: "#20", until: "#28", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.6, fade: FADE / 2, out: 1.6 },
  { text: "Almost too peaceful", on: "#27", until: "#25", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.6, fade: FADE / 2, out: 1.2 },
  { text: "The villagers sleep troubled", on: "#18", scale: 3, x: "center", bottom: 160, drift: 0, from: 2.2, fade: FADE / 2, out: 6.4 },
  { text: "Something haunts them in their dreams", on: "#18", scale: 3, x: "center", bottom: 160, drift: 0, from: 6.4, fade: FADE / 2, out: 1.1 },
  { text: "Will you help us", on: "black", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.5, fade: FADE / 2, out: 0.3 },
  { text: "In dreams you can wander any realm", on: "#10", scale: 3, x: "center", bottom: 160, drift: 0, from: 1.2, fade: FADE / 2, out: 1.2 },
  { text: "Be wary, you're not alone in there", on: "#7", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.6, fade: FADE / 2, out: 0 },
  { text: "But fear not", on: "#9", scale: 3, x: "center", bottom: 160, drift: 0, from: 1.0, fade: FADE / 2, out: 0.6 },
  { text: "Bend the dream to your will", on: "#54", until: "#15", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.4, fade: FADE / 2, out: 5 },
  { text: "Waken now", on: "black-waken", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.4, fade: FADE / 2, out: 0.3 },
  { text: "Find the fiend that's been haunting us", on: "#64", scale: 3, x: "center", bottom: 160, drift: 0, from: 0.6, fade: FADE / 2, out: 0.4 },
];

const version = process.argv[2];
const start = process.argv[3];
const SHOTS = start ? FULL.slice(FULL.findIndex((s) => s.clip === start)) : FULL;
if (start && !FULL.some((s) => s.clip === start)) throw new Error(`no shot ${start}`);
const TEXTS = WORDS.filter((t) => [t.on, t.until ?? t.on].every((clip) => SHOTS.some((s) => s.clip === clip)));
if (!version) throw new Error("usage: tsx scripts/trailer/cut.ts <version>");

const cuts = JSON.parse(readFileSync(`${ROOT}cuts.json`, "utf8")) as Cut[];
const source = (clip: string) => {
  const blank = SHOTS.find((s) => s.clip === clip && clip.startsWith("black"));
  if (blank) {
    const seconds = blank.seconds ?? 2;
    return { file: "", from: 0, span: seconds, speed: 1, seconds };
  }
  const cut = cuts.find((c) => c.clip.split(" ")[0] === clip);
  if (!cut) throw new Error(`no span for ${clip}`);
  const shot = SHOTS.find((s) => s.clip === clip);
  const speed = shot?.speed ?? SLOW;
  const span = (cut.out - cut.in) / 1000;
  return { file: ROOT + cut.file, from: cut.in / 1000, span, speed, seconds: span / speed };
};
const inputs: string[] = [];
const graph: string[] = [];
const input = (...args: string[]) => {
  inputs.push(...args);
  return inputs.filter((a) => a === "-i").length - 1;
};

let video = "";
let length = 0;
const starts: number[] = [];
for (const [i, shot] of SHOTS.entries()) {
  const s = source(shot.clip);
  const n = s.file ? input("-i", s.file) : input("-f", "lavfi", "-i", `color=black:s=1920x1080:r=60:d=${s.seconds}`);
  graph.push(`[${n}:v]trim=start=${s.from}:duration=${s.span},setpts=(PTS-STARTPTS)/${s.speed},fps=${FPS},scale=${W}:${H}:flags=neighbor,format=yuv420p,setsar=1,settb=AVTB[v${i}]`);
  if (!video) {
    video = `v${i}`;
    starts.push(0);
    length = s.seconds;
    continue;
  }
  const into = shot.into ?? { kind: "fade", seconds: 0.6 };
  if (into.kind === "black") {
    graph.push(`[${video}]fade=out:st=${(length - into.out).toFixed(4)}:d=${into.out}[f${i}]`);
    graph.push(into.in > 0 ? `[v${i}]fade=in:st=0:d=${into.in}[g${i}]` : `[v${i}]null[g${i}]`);
    graph.push(`color=black:s=${W}x${H}:r=${FPS}:d=${into.hold},format=yuv420p,setsar=1[b${i}]`);
    graph.push(`[f${i}][b${i}][g${i}]concat=n=3:v=1:a=0,settb=AVTB[x${i}]`);
    video = `x${i}`;
    starts.push(length + into.hold);
    length += into.hold + s.seconds;
    continue;
  }
  if (into.kind === "cut") {
    graph.push(`[${video}][v${i}]concat=n=2:v=1:a=0,settb=AVTB[x${i}]`);
    video = `x${i}`;
    starts.push(length);
    length += s.seconds;
    continue;
  }
  const start = length - into.seconds;
  graph.push(`[${video}][v${i}]xfade=transition=${into.kind}:duration=${into.seconds}:offset=${start.toFixed(4)}[x${i}]`);
  video = `x${i}`;
  starts.push(start);
  length = start + s.seconds;
}
graph.push(`[${video}]fade=in:st=0:d=${OPEN},fade=out:st=${(length - CLOSE).toFixed(4)}:d=${CLOSE}[base]`);

mkdirSync(`${OUT}text`, { recursive: true });
let layered = "base";
for (const [i, t] of TEXTS.entries()) {
  const png = `${OUT}text/${version}-${i}.png`;
  const made = spawnSync("python3", ["scripts/trailer/pixeltext.py", t.text, String(t.scale), png], { stdio: "inherit" });
  if (made.status !== 0) throw new Error(`text ${i} failed`);
  const shot = SHOTS.findIndex((s) => s.clip === t.on);
  if (shot < 0) throw new Error(`text ${i} is on ${t.on}, which is not in SHOTS`);
  const from = starts[shot] + t.from;
  const last = SHOTS.findIndex((s) => s.clip === (t.until ?? t.on));
  if (last < 0) throw new Error(`text ${i} runs until ${t.until}, which is not in SHOTS`);
  const span = starts[last] + source(SHOTS[last].clip).seconds - (t.out ?? 0) - from;
  const frames = Math.round(span * FPS);
  const dir = `${OUT}text/${version}-${i}`;
  const moved = spawnSync("python3", ["scripts/trailer/drift.py", png, dir, String(frames), String(t.drift)], { stdio: "inherit" });
  if (moved.status !== 0) throw new Error(`text ${i} drift failed`);
  const n = input("-framerate", String(FPS), "-i", `${dir}/%05d.png`);
  graph.push(
    `[${n}:v]format=rgba,fade=in:st=0:d=${t.fade}:alpha=1,fade=out:st=${(span - t.fade).toFixed(4)}:d=${t.fade}:alpha=1,setpts=PTS-STARTPTS+${from.toFixed(4)}/TB[t${i}]`,
  );
  const x = t.x === "center" ? "(W-w)/2" : t.drift >= 0 ? t.x : t.x - Math.abs(t.drift);
  graph.push(`[${layered}][t${i}]overlay=x=${x}:y=H-${t.bottom}-h:eof_action=pass:format=auto[o${i}]`);
  layered = `o${i}`;
}
graph.push(`[${layered}]format=yuv420p[vout]`);

const audio: string[] = [];
for (const [i, shot] of SHOTS.entries()) {
  const s = source(shot.clip);
  const at = starts[i];
  if (shot.sound) {
    const wav = recorded(shot.sound.log, shot.sound.match, shot.sound.mute);
    const n = input("-i", wav);
    const gain = level(wav, s.from, s.span, LEVEL + (shot.sound.match ? LOUDER : 0));
    const label = `a${audio.length}`;
    const lead = !i || !shot.into ? 0 : shot.into.kind === "black" ? shot.into.in : shot.into.kind === "cut" ? 0 : shot.into.seconds;
    const next = SHOTS[i + 1]?.into;
    const tail = !next ? CLOSE : next.kind === "black" ? next.out : next.kind === "cut" ? 0 : next.seconds;
    graph.push(
      `[${n}:a]atrim=start=${s.from.toFixed(4)}:duration=${s.span.toFixed(4)},asetpts=PTS-STARTPTS,volume=${gain.toFixed(3)},afade=in:d=${Math.max(lead, 0.02)},afade=out:st=${(s.seconds - Math.max(tail, 0.02)).toFixed(4)}:d=${Math.max(tail, 0.02)},adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)}[${label}]`,
    );
    audio.push(label);
    for (const sound of shot.sounds ?? []) {
      if (sound.at < s.from || sound.at > s.from + s.span) continue;
      const m = input("-i", sound.file.startsWith("previews/") ? sound.file : SOUNDS + sound.file);
      const extra = `a${audio.length}`;
      const ms = Math.round((at + sound.at - s.from) * 1000);
      graph.push(`[${m}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${((sound.volume ?? 1) * gain).toFixed(3)},adelay=${ms}|${ms}[${extra}]`);
      audio.push(extra);
    }
    continue;
  }
  for (const [file, volume] of shot.ambience ?? []) {
    const n = input("-stream_loop", "-1", "-i", SOUNDS + file);
    const label = `a${audio.length}`;
    graph.push(
      `[${n}:a]atrim=duration=${s.seconds.toFixed(4)},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,volume=${(AMBIENCE * volume).toFixed(3)},afade=in:d=0.5,afade=out:st=${(s.seconds - 0.6).toFixed(4)}:d=0.6,adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)}[${label}]`,
    );
    audio.push(label);
  }
  const fought = shot.fight ? fight(shot.fight).map((x) => ({ ...x, at: x.at - s.from })).filter((x) => x.at >= 0 && x.at <= s.seconds) : [];
  for (const sound of [...(shot.sounds ?? []), ...fought]) {
    const n = input("-i", SOUNDS + sound.file);
    const label = `a${audio.length}`;
    const ms = Math.round((at + sound.at) * 1000);
    graph.push(`[${n}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${sound.volume ?? 1},adelay=${ms}|${ms}[${label}]`);
    audio.push(label);
  }
}
graph.push(
  `${audio.map((a) => `[${a}]`).join("")}amix=inputs=${audio.length}:normalize=0,afade=in:d=${OPEN},afade=out:st=${(length - CLOSE).toFixed(4)}:d=${CLOSE},alimiter=limit=0.9[aout]`,
);

const graphFile = `${OUT}graph-${version}.txt`;
writeFileSync(graphFile, graph.join(";\n"));
const out = `${OUT}trailer-${version}.mp4`;
const args = [
  "-y", "-loglevel", "error", ...inputs,
  "-/filter_complex", graphFile, "-map", "[vout]", "-map", "[aout]", "-t", length.toFixed(4),
  "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-tune", "animation", "-profile:v", "high", "-level", "5.2", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", out,
];
const run = spawnSync("ffmpeg", args, { stdio: "inherit" });
if (run.status !== 0) throw new Error("ffmpeg failed");
writeFileSync(`${OUT}trailer-${version}.json`, JSON.stringify({ shots: SHOTS.map((s, i) => ({ clip: s.clip, start: +starts[i].toFixed(3) })), texts: TEXTS, length }, null, 2));
console.log(`${out} · ${length.toFixed(2)} s`);
