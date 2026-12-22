import { configs } from "@server/configs";
import { MainScene } from "../scenes/Main";
import {
  AmbienceDomain,
  AmbienceName,
  AudioConfig,
  BossThemeName,
  ChannelName,
  MapName,
  MusicName,
  SfxConfig,
  SoundName,
} from "@server/types";
import {
  BOSS_LOOKAHEAD,
  CROSSFADE_DURATION,
  MASTER_FADE_OUT,
  MUFFLE_FREQUENCY,
  MUFFLE_GAIN,
  MUFFLE_OPEN,
  MUSIC_GAP,
} from "@server/globals";
import {
  SFX_FALLOFF_NEAR,
  SFX_FALLOFF_FAR,
  SFX_MAX_PAN,
  SFX_MAX_VOICES,
  SFX_COOLDOWN,
  LOOP_DETUNE,
} from "@server/globals";
import { AMBIENCE_PATH, MUSIC_PATH } from "../loaders/Sound";

type Sound = Phaser.Sound.WebAudioSound;

type Stream = {
  name: MusicName;
  element: HTMLAudioElement;
  source: MediaElementAudioSourceNode;
  gain: GainNode;
};

type Layer = { key: string; sound: Sound | null };

type BossPart = "intro" | "loop" | "outro";

type BossTrack = {
  theme: BossThemeName;
  map: MapName;
  gain: GainNode;
  source: AudioBufferSourceNode | null;
  started: number;
  part: BossPart;
  resume: MusicName[] | null;
  ready: boolean;
};

const VOLUME_DEFAULTS: Record<ChannelName, number> = {
  [ChannelName.MASTER]: 1,
  [ChannelName.MUSIC]: 0.5,
  [ChannelName.AMBIENCE]: 0.5,
  [ChannelName.SFX]: 0.5,
};

export const loadVolume = (): Record<ChannelName, number> => {
  const volume = { ...VOLUME_DEFAULTS };

  let stored: unknown = null;
  try {
    stored = JSON.parse(localStorage.getItem("volume") ?? "null");
  } catch {
    return volume;
  }
  if (!stored || typeof stored !== "object") return volume;

  for (const channel of Object.values(ChannelName)) {
    const value = (stored as Record<string, unknown>)[channel];
    if (typeof value === "number" && Number.isFinite(value))
      volume[channel] = Phaser.Math.Clamp(value, 0, 1);
  }

  return volume;
};

export class SoundManager {
  private scene: MainScene;
  private manager: Phaser.Sound.WebAudioSoundManager;
  private bus: GainNode;
  private filter: BiquadFilterNode;
  private dim: GainNode;
  private muffled = false;
  private current: Stream | null = null;
  private track: BossTrack | null = null;
  private layers: Map<AmbienceName, Layer> = new Map();
  private domains: Map<AmbienceName, AmbienceDomain> = new Map();
  private voices: Map<SoundName, number> = new Map();
  private played: Map<SoundName, number> = new Map();
  private variants: Map<SoundName | AmbienceName, number> = new Map();
  private volume: Record<ChannelName, number>;
  private loops: Map<Sound, number> = new Map();
  private gap: Phaser.Time.TimerEvent | null = null;
  private queue: { music: MusicName[]; index: number } = {
    music: [],
    index: 0,
  };

  constructor(scene: MainScene) {
    this.scene = scene;
    this.volume = loadVolume();
    this.manager = scene.sound as Phaser.Sound.WebAudioSoundManager;
    this.bus = this.manager.context.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(this.manager.destination);
    this.filter = this.manager.context.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = MUFFLE_OPEN;
    this.dim = this.manager.context.createGain();
    this.filter.connect(this.dim).connect(this.bus);
    this.manager.setVolume(this.volume.master);
  }

  mix(): { bus: number; dim: number; cutoff: number; master: number } {
    return {
      bus: this.bus.gain.value,
      dim: this.dim.gain.value,
      cutoff: this.filter.frequency.value,
      master: this.manager.volume,
    };
  }

  fade = {
    in: () => this._ramp(this.bus.gain, 1, CROSSFADE_DURATION),
    out: () => this._ramp(this.bus.gain, 0, MASTER_FADE_OUT),
  };

  muffle(on: boolean) {
    if (this.muffled === on) return;
    this.muffled = on;

    const now = this.manager.context.currentTime;
    const frequency = this.filter.frequency;

    frequency.cancelScheduledValues(now);
    frequency.setValueAtTime(frequency.value, now);
    frequency.exponentialRampToValueAtTime(
      on ? MUFFLE_FREQUENCY : MUFFLE_OPEN,
      now + CROSSFADE_DURATION / 1000,
    );
    this._ramp(this.dim.gain, on ? MUFFLE_GAIN : 1, CROSSFADE_DURATION);
  }

  play = {
    sfx: (
      name: SoundName,
      opts?: {
        volume?: number;
        rate?: number;
        seek?: number;
        position?: { x: number; y: number };
        direct?: boolean;
      },
    ) => {
      const config: SfxConfig =
        configs.sounds.sfx[name as keyof typeof configs.sounds.sfx];
      if (!config) return;

      let volume = (opts?.volume ?? config.volume) * this.volume.sfx;
      let pan = 0;

      if (opts?.position) {
        const spatial = this._spatial(opts.position);
        if (spatial.volume <= 0) return;
        volume *= spatial.volume;
        pan = spatial.pan;
      }

      const now = performance.now();
      if (
        now - (this.played.get(name) ?? -Infinity) <
        (config.cooldown ?? SFX_COOLDOWN)
      )
        return;

      const voices = this.voices.get(name) ?? 0;
      if (voices >= (config.voices ?? SFX_MAX_VOICES)) return;

      const key = config.variants ? this._variant(name, config.variants) : name;

      if (config.exclusive) this.manager.stopByKey(key);

      for (const stopped of config.stops ?? []) {
        const other: SfxConfig | undefined =
          configs.sounds.sfx[stopped as keyof typeof configs.sounds.sfx];
        for (const variant of other?.variants ?? [stopped])
          this.manager.stopByKey(variant);
      }

      const play = () => {
        const sound = this.manager.add(key);

        const release = () => {
          sound.off(Phaser.Sound.Events.COMPLETE, release);
          sound.off(Phaser.Sound.Events.STOP, release);
          this.voices.set(name, (this.voices.get(name) ?? 1) - 1);
          sound.destroy();
        };

        if (
          !sound.play({
            volume,
            pan,
            rate: opts?.rate ?? 0.95 + Math.random() * 0.1,
            seek: opts?.seek ?? 0,
          })
        ) {
          sound.destroy();
          return;
        }

        sound.once(Phaser.Sound.Events.COMPLETE, release);
        sound.once(Phaser.Sound.Events.STOP, release);
        this.voices.set(name, (this.voices.get(name) ?? 0) + 1);
        this.played.set(name, now);
      };

      if (opts?.direct) play();
      else this._routed(play);
    },

    loop: (
      name: SoundName,
      opts?: {
        volume?: number;
        position?: { x: number; y: number };
        persist?: boolean;
        scatter?: boolean;
        rate?: number;
      },
    ): Sound | null => {
      const config: SfxConfig =
        configs.sounds.sfx[name as keyof typeof configs.sounds.sfx];
      if (!config) return null;

      let base = opts?.volume ?? config.volume;
      let pan = 0;

      if (opts?.position) {
        const spatial = this._spatial(opts.position);
        if (spatial.volume <= 0 && !opts.persist) return null;
        base *= spatial.volume;
        pan = spatial.pan;
      }

      const volume = base * this.volume.sfx;

      const key = config.variants ? this._variant(name, config.variants) : name;

      const sound = this._routed(
        () =>
          this.manager.add(key, {
            volume,
            pan,
            loop: true,
          }) as Sound,
      );

      this.loops.set(sound, base);
      sound.once(Phaser.Sound.Events.DESTROY, () => this.loops.delete(sound));

      if (opts?.scatter)
        sound.play({
          seek: Math.random() * sound.duration,
          detune: (Math.random() * 2 - 1) * LOOP_DETUNE,
          rate: opts.rate ?? 1,
        });
      else sound.play({ rate: opts?.rate ?? 1 });

      return sound;
    },

    music: (names: MusicName[]) => {
      const config = configs.sounds.music[names[0]];
      if (!config) return;

      this.queue.music = names;
      this.queue.index = 0;
      this.stop.music();
      this.play.queue(0);
    },

    ambience: (
      name: AmbienceName,
      domain: AmbienceDomain,
      duration = CROSSFADE_DURATION,
      ease = "Linear",
    ) => {
      if (this.layers.has(name)) return;

      const config = configs.sounds.ambience[name] as AudioConfig;
      if (!config) return;

      const key = config.variants ? this._variant(name, config.variants) : name;
      const layer: Layer = { key, sound: null };
      this.layers.set(name, layer);
      this.domains.set(name, domain);

      this._fetch(key, () => {
        if (this.layers.get(name) !== layer) return this._evict(key);

        const sound = this._routed(
          () =>
            this.manager.add(key, {
              volume: 0,
              loop: true,
            }) as Sound,
          this.filter,
        );
        sound.play();

        this.scene.tweens.add({
          targets: sound,
          volume: { from: 0, to: config.volume * this.volume.ambience },
          duration,
          ease,
        });
        layer.sound = sound;
      });
    },

    queue: (index: number) => {
      const name = this.queue.music[index];
      const config = configs.sounds.music[name];
      if (!config) return;

      const stream = this._stream(name);
      this._ramp(
        stream.gain.gain,
        config.volume * this.volume.music,
        CROSSFADE_DURATION,
      );

      stream.element.onended = () => {
        if (this.current !== stream) return;
        this._release(stream);
        this.current = null;
        this.queue.index = (index + 1) % this.queue.music.length;
        this.gap = this.scene.time.delayedCall(MUSIC_GAP, () => {
          this.gap = null;
          this.play.queue(this.queue.index);
        });
      };

      this.current = stream;
    },
  };

  boss = {
    start: (theme: BossThemeName, map: MapName) => {
      if (this.track) return;

      const config = configs.sounds.boss[theme];
      const gain = this.manager.context.createGain();

      gain.gain.value = 0;
      gain.connect(this.bus);
      this._ramp(gain.gain, config.volume * this.volume.music, CROSSFADE_DURATION);

      const track: BossTrack = {
        theme,
        map,
        gain,
        source: null,
        started: 0,
        part: "intro",
        resume: this.getActiveMusic(),
        ready: false,
      };

      this.track = track;
      this.stop.music();

      const keys = [config.intro, config.loop, config.outro];
      let pending = keys.length;

      for (const key of keys)
        this._fetch(
          key,
          () => {
            if (--pending > 0) return;
            if (this.track !== track) return this._unload(theme);

            track.ready = true;
            this._schedule(track, track.part, this.manager.context.currentTime);
          },
          MUSIC_PATH,
        );
    },

    fight: (theme: BossThemeName, map: MapName) => {
      if (!this.track) this.boss.start(theme, map);

      const track = this.track;
      if (!track || track.part !== "intro") return;

      if (!track.ready || !track.source?.buffer) {
        track.part = "loop";
        return;
      }

      const length = track.source.buffer.duration;
      const now = this.manager.context.currentTime;
      const at =
        track.started +
        Math.ceil((now + BOSS_LOOKAHEAD - track.started) / length) * length;

      this._schedule(track, "loop", at);
    },

    end: () => {
      const track = this.track;
      if (!track || track.part === "outro") return;
      if (!track.ready || !track.source) return this.boss.stop();

      const bar = (60 / configs.sounds.boss[track.theme].bpm) * 4;
      const now = this.manager.context.currentTime;
      const at =
        track.started > now
          ? track.started
          : track.started +
            Math.ceil((now + BOSS_LOOKAHEAD - track.started) / bar) * bar;

      this._schedule(track, "outro", at);
    },

    stop: () => {
      const track = this.track;
      if (!track) return;

      this.track = null;
      this._ramp(track.gain.gain, 0, CROSSFADE_DURATION);
      this.scene.time.delayedCall(CROSSFADE_DURATION, () => {
        track.source?.stop();
        track.gain.disconnect();
        this._unload(track.theme);
      });
    },

    active: (map: MapName): boolean => this.track?.map === map,
  };

  stop = {
    music: () => {
      this.gap?.remove();
      this.gap = null;
      if (!this.current) return;
      const stream = this.current;
      this.current = null;
      stream.element.onended = null;
      this._ramp(stream.gain.gain, 0, CROSSFADE_DURATION);
      this.scene.time.delayedCall(CROSSFADE_DURATION, () =>
        this._release(stream),
      );
    },

    ambience: (
      name: AmbienceName,
      duration = CROSSFADE_DURATION,
      ease = "Linear",
    ) => {
      const layer = this.layers.get(name);
      if (!layer) return;

      this.layers.delete(name);
      this.domains.delete(name);
      this._fade(layer, duration, ease);
    },

    all: () => {
      this.stop.music();
      this.layers.forEach((_, name) => this.stop.ambience(name));
    },
  };

  setVolume(channel: ChannelName, value: number) {
    this.volume[channel] = value;
    this._save();

    if (channel === ChannelName.MASTER) this.manager.setVolume(value);

    if (channel === ChannelName.SFX)
      this.loops.forEach((base, sound) => sound.setVolume(base * value));

    if (channel === ChannelName.MUSIC && this.current)
      this._ramp(
        this.current.gain.gain,
        configs.sounds.music[this.current.name].volume * value,
        0,
      );

    if (channel === ChannelName.MUSIC && this.track)
      this._ramp(
        this.track.gain.gain,
        configs.sounds.boss[this.track.theme].volume * value,
        0,
      );

    if (channel === ChannelName.AMBIENCE)
      this.layers.forEach((layer, name) => {
        layer.sound?.setVolume(configs.sounds.ambience[name].volume * value);
      });
  }

  getActiveAmbience(domain?: AmbienceDomain): AmbienceName[] {
    const keys = [...this.layers.keys()];

    return domain
      ? keys.filter((name) => this.domains.get(name) === domain)
      : keys;
  }

  hasAmbience(name: AmbienceName): boolean {
    return this.layers.has(name);
  }

  getDuration(name: SoundName): number {
    const buffer = this.scene.cache.audio.get(name) as AudioBuffer | undefined;
    return (buffer?.duration ?? 0) * 1000;
  }

  getActiveMusic(): MusicName[] | null {
    if (!this.current) return null;
    return this.queue.music.length ? [...this.queue.music] : null;
  }

  private _ramp(gain: AudioParam, volume: number, duration: number) {
    const now = this.manager.context.currentTime;

    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(volume, now + duration / 1000);
  }

  private _stream(name: MusicName): Stream {
    const context = this.manager.context;
    const element = new Audio(`${MUSIC_PATH}/${name}.ogg`);
    const source = context.createMediaElementSource(element);
    const gain = context.createGain();

    gain.gain.value = 0;
    source.connect(gain).connect(this.bus);

    const start = () => {
      if (element.src) element.play().catch(() => {});
    };
    if (this.manager.locked)
      this.manager.once(Phaser.Sound.Events.UNLOCKED, start);
    else start();

    return { name, element, source, gain };
  }

  private _release(stream: Stream) {
    stream.element.pause();
    stream.element.removeAttribute("src");
    stream.element.load();
    stream.source.disconnect();
    stream.gain.disconnect();
  }

  private _schedule(track: BossTrack, part: BossPart, at: number) {
    const config = configs.sounds.boss[track.theme];
    const buffer = this.scene.cache.audio.get(config[part]) as AudioBuffer;
    const source = this.manager.context.createBufferSource();

    source.buffer = buffer;
    source.loop = part !== "outro";
    source.connect(track.gain);
    source.start(at);
    track.source?.stop(at);

    track.source = source;
    track.started = at;
    track.part = part;

    if (part === "outro")
      source.onended = () => {
        if (this.track !== track) return;

        this.track = null;
        track.gain.disconnect();
        this._unload(track.theme);
        if (track.resume) this.play.music(track.resume);
      };
  }

  private _unload(theme: BossThemeName) {
    const config = configs.sounds.boss[theme];

    for (const key of [config.intro, config.loop, config.outro])
      this.scene.cache.audio.remove(key);
  }

  private _fetch(key: string, done: () => void, path = AMBIENCE_PATH) {
    if (this.scene.cache.audio.exists(key)) return done();

    this.scene.load.once(
      `${Phaser.Loader.Events.FILE_KEY_COMPLETE}audio-${key}`,
      done,
    );
    this.scene.load.audio(key, `${path}/${key}.ogg`);
    this.scene.load.start();
  }

  private _evict(key: string) {
    for (const layer of this.layers.values()) if (layer.key === key) return;
    this.scene.cache.audio.remove(key);
  }

  private _variant(name: SoundName | AmbienceName, variants: string[]): string {
    const n = variants.length;
    if (n < 2) return variants[0];

    const last = this.variants.get(name) ?? -1;
    let i = Math.floor(Math.random() * (last < 0 ? n : n - 1));
    if (last >= 0 && i >= last) i++;

    this.variants.set(name, i);
    return variants[i];
  }

  private _routed<T>(create: () => T, target: AudioNode = this.bus): T {
    const destination = this.manager.destination;

    this.manager.destination = target;
    const result = create();
    this.manager.destination = destination;

    return result;
  }

  private _fade(layer: Layer, duration: number, ease: string) {
    const sound = layer.sound;
    if (!sound) return;

    this.scene.tweens.killTweensOf(sound);
    this.scene.tweens.add({
      targets: sound,
      volume: 0,
      duration,
      ease,
      onComplete: () => {
        sound.destroy();
        this._evict(layer.key);
      },
    });
  }

  spatial(
    name: SoundName,
    position: { x: number; y: number },
  ): { volume: number; pan: number } {
    const config: SfxConfig =
      configs.sounds.sfx[name as keyof typeof configs.sounds.sfx];
    const spatial = this._spatial(position);

    return {
      volume: (config?.volume ?? 1) * this.volume.sfx * spatial.volume,
      pan: spatial.pan,
    };
  }

  private _spatial(position: { x: number; y: number }): {
    volume: number;
    pan: number;
  } {
    const listener = this.scene.managers.players?.player;
    if (!listener) return { volume: 0, pan: 0 };

    const dx = position.x - listener.x;
    const dy = position.y - listener.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance >= SFX_FALLOFF_FAR) return { volume: 0, pan: 0 };

    const volume =
      distance <= SFX_FALLOFF_NEAR
        ? 1
        : 1 -
          (distance - SFX_FALLOFF_NEAR) / (SFX_FALLOFF_FAR - SFX_FALLOFF_NEAR);

    const pan = Phaser.Math.Clamp(dx / SFX_FALLOFF_FAR, -1, 1) * SFX_MAX_PAN;

    return { volume, pan };
  }

  private _save() {
    localStorage.setItem("volume", JSON.stringify(this.volume));
  }
}
