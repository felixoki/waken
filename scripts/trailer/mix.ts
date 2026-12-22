import { spawnSync } from "child_process";
import { readFileSync, unlinkSync, writeFileSync } from "fs";
import type { Mix, Voice } from "./director.js";

const SOUNDS = "client/public/assets/sounds/";
const RATE = 48000;
const OPEN = 20000;
const LIFT: Record<string, number> = { "spells/sunder.ogg": 3.5, "spells/blink.ogg": 0.6, "spells/lightning_strike.ogg": 2 };

const decoded = new Map<string, Float32Array>();
const decode = (file: string) => {
  const known = decoded.get(file);
  if (known) return known;
  const run = spawnSync("ffmpeg", ["-v", "error", "-i", SOUNDS + file, "-f", "f32le", "-ac", "2", "-ar", String(RATE), "-"], { maxBuffer: 1 << 30 });
  if (run.status !== 0) throw new Error(`cannot decode ${file}`);
  const samples = new Float32Array(run.stdout.buffer, run.stdout.byteOffset, run.stdout.byteLength / 4);
  decoded.set(file, samples);
  return samples;
};

const panned = (left: number, right: number, pan: number): [number, number] => {
  if (pan <= 0) {
    const x = (pan + 1) * (Math.PI / 2);
    return [left + right * Math.cos(x), right * Math.sin(x)];
  }
  const x = pan * (Math.PI / 2);
  return [left * Math.cos(x), right + left * Math.sin(x)];
};

export type Warp = [number, number][];

const warped = (frames: (Mix | null)[], fps: number, warp: Warp) => {
  if (!warp.length) return frames;
  const points = [[0, 0], ...warp].sort((a, b) => a[1] - b[1]).filter((p, i, all) => i === 0 || (p[0] > all[i - 1][0] && p[1] > all[i - 1][1]));
  const source = (kept: number) => {
    const i = points.findIndex((p) => p[1] > kept);
    if (i === -1) return kept + points[points.length - 1][0] - points[points.length - 1][1];
    const [a, b] = [points[i - 1], points[i]];
    return a[0] + ((kept - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
  };
  return frames.map((_, f) => frames[Math.max(0, Math.min(frames.length - 1, Math.round((source((f / fps) * 1000) / 1000) * fps)))]);
};

export const mix = (log: string, out: string, warp: Warp = [], mute: string[] = []) => {
  const parsed = JSON.parse(readFileSync(log, "utf8")) as { fps: number; frames: (Mix | null)[] };
  const fps = parsed.fps;
  const frames = warped(parsed.frames, fps, warp);
  const step = RATE / fps;
  const total = Math.round(frames.length * step);
  const output = new Float32Array(total * 2);
  const ambience = new Float32Array(Math.ceil(step) * 2);
  const position = new Map<number, number>();
  const finished = new Set<number>();
  const held = new Map<number, Voice>();
  const filter = { left: 0, right: 0 };

  frames.forEach((frame, f) => {
    if (!frame) return;
    const next = frames[f + 1];
    const from = Math.round(f * step);
    const to = Math.min(total, Math.round((f + 1) * step));
    const length = to - from;
    ambience.fill(0);

    const live = new Set(frame.playing.map((v) => v.id));
    for (const voice of frame.playing) if (!voice.loop) held.set(voice.id, voice);
    const sounding = [...frame.playing, ...[...held.values()].filter((v) => !live.has(v.id))];
    for (const voice of sounding) {
      if (mute.some((prefix) => voice.file.startsWith(prefix))) continue;
      if (finished.has(voice.id)) continue;
      const source = decode(voice.file);
      const size = source.length / 2;
      const after: Voice | undefined = next?.playing.find((v) => v.id === voice.id);
      let at = position.get(voice.id) ?? voice.seek * RATE;
      for (let i = 0; i < length; i++) {
        if (at >= size) {
          if (!voice.loop) {
            finished.add(voice.id);
            held.delete(voice.id);
            break;
          }
          at %= size;
        }
        const k = i / length;
        const gain = (after ? voice.volume + (after.volume - voice.volume) * k : voice.volume) * (LIFT[voice.file] ?? 1);
        const pan = after ? voice.pan + (after.pan - voice.pan) * k : voice.pan;
        const a = Math.floor(at);
        const b = (a + 1) % size;
        const r = at - a;
        const left = source[a * 2] + (source[b * 2] - source[a * 2]) * r;
        const right = source[a * 2 + 1] + (source[b * 2 + 1] - source[a * 2 + 1]) * r;
        const [l, rr] = panned(left * gain, right * gain, pan);
        if (voice.ambience) {
          ambience[i * 2] += l;
          ambience[i * 2 + 1] += rr;
        } else {
          output[(from + i) * 2] += l;
          output[(from + i) * 2 + 1] += rr;
        }
        at += voice.rate;
      }
      position.set(voice.id, at);
    }

    const alpha = frame.cutoff >= OPEN ? 1 : 1 - Math.exp((-2 * Math.PI * frame.cutoff) / RATE);
    for (let i = 0; i < length; i++) {
      filter.left += (ambience[i * 2] - filter.left) * alpha;
      filter.right += (ambience[i * 2 + 1] - filter.right) * alpha;
      output[(from + i) * 2] += filter.left * frame.dim;
      output[(from + i) * 2 + 1] += filter.right * frame.dim;
    }
    for (let i = from; i < to; i++) {
      output[i * 2] *= frame.bus * frame.master;
      output[i * 2 + 1] *= frame.bus * frame.master;
    }
  });

  const raw = `${out}.f32`;
  writeFileSync(raw, Buffer.from(output.buffer));
  const run = spawnSync("ffmpeg", ["-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", raw, "-c:a", "pcm_f32le", out]);
  unlinkSync(raw);
  if (run.status !== 0) throw new Error(`cannot write ${out}`);
  return out;
};

if (process.argv[1]?.endsWith("mix.ts")) {
  const logs = process.argv.slice(2);
  if (!logs.length) throw new Error("usage: tsx scripts/trailer/mix.ts <take.sound.json>...");
  for (const log of logs) console.log(mix(log, log.replace(/\.sound\.json$/, ".sound.wav")));
}
