import { MapName, SpellConfig } from "@server/types";
import { Event } from "@server/types";
import { Entity } from "../Entity";
import { Hitbox } from "../Hitbox";
import { vfx } from "../vfx";
import { handlers } from ".";
import { EFFECT_DEPTH_BIAS, EFFECT_GLOW_BIAS } from "@server/globals";

const CHARGE_MS = 180;
const IGNITION_MS = 130;
const THICKNESS = 60;
const TINTS = {
  chip: [
    [0x070d10, 0x0b171a, 0x12282b],
    [0x0c0a14, 0x120f22, 0x151e3a],
  ],
  spark: [
    [0xb8fff0, 0x5fe0d0],
    [0xc6ecff, 0x4ac7f2],
  ],
};

export interface BeamState {
  config: SpellConfig;
  entity: Entity;
  beam: ReturnType<typeof vfx.quads.hyperbeam>;
  chip: Phaser.GameObjects.Particles.ParticleEmitter;
  spark: Phaser.GameObjects.Particles.ParticleEmitter;
  updateListener: () => void;
  startTime: number;
  lastTick: number;
  tipX: number;
  tipY: number;
  fling: { x: number; y: number };
  sound: Phaser.Sound.WebAudioSound | null;
  mouth: { x: number; y: number };
  stopped: boolean;
}

function updateBeam(state: BeamState): void {
  if (state.stopped) return;

  const { entity, config, beam, chip, spark, mouth } = state;
  const channel = config.channel!;
  const scene = entity.scene;

  if (state.sound && config.sounds.loop) {
    const { volume, pan } = scene.managers.sound.spatial(
      config.sounds.loop,
      entity,
    );
    state.sound.setVolume(volume);
    state.sound.setPan(pan);
  }
  const now = scene.time.now;

  const target = entity.target || { x: entity.x + 1, y: entity.y };
  const dir = handlers.direction.getDirectionToPoint(entity, target);
  const angle = Math.atan2(dir.y, dir.x);
  const ox = entity.x + mouth.x;
  const oy = entity.y + mouth.y;

  const ignite = Math.min(Math.max(now - state.startTime - CHARGE_MS, 0) / IGNITION_MS, 1);
  const ease = 1 - Math.pow(1 - ignite, 3);
  const len = channel.range * ease;

  beam.aim(ox, oy, angle, ease);

  const tx = ox + dir.x * len;
  const ty = oy + dir.y * len;

  state.tipX = tx;
  state.tipY = ty;

  if (ignite === 0 && Math.random() < 0.5)
    spark.emitParticleAt(ox + dir.x * 4, oy + dir.y * 4, 1);

  if (ease > 0.4) {
    if (Math.random() < 0.55) {
      const t = (0.1 + Math.random() * 0.85) * len;
      const side = Math.random() < 0.5 ? -1 : 1;
      const perp = side * THICKNESS * (0.3 + Math.random() * 0.15);
      const push = 50 + Math.random() * 90;
      const out = side * (8 + Math.random() * 26);
      state.fling.x = dir.x * push - dir.y * out;
      state.fling.y = dir.y * push + dir.x * out;
      chip.emitParticleAt(
        ox + dir.x * t - dir.y * perp,
        oy + dir.y * t + dir.x * perp,
        1,
      );
    }

    if (Math.random() < 0.35) {
      const t = Math.random() * len;
      spark.emitParticleAt(ox + dir.x * t, oy + dir.y * t, 1);
    }

    if (Math.random() < 0.5) spark.emitParticleAt(tx, ty, 1);
  }

  if (ignite < 0.5 || now - state.lastTick < channel.tick) return;

  state.lastTick = now;

  const player = scene.managers.players.get(entity.id);

  if (player?.isControllable) {
    const form = handlers.combat.innate(entity, config.name);
    scene.game.events.emit(Event.PLAYER_CAST, { name: config.name, form });
    if (!form) player.mana = Math.max(player.mana - config.mana, 0);
    scene.managers.camera.shake(70, 0.0003);
  }

  const seg = channel.range / channel.segments;

  for (let i = 1; i <= channel.segments; i++) {
    const d = i * seg;

    new Hitbox(
      scene,
      ox + dir.x * d,
      oy + dir.y * d,
      config.hitbox!.width,
      config.hitbox!.height,
      entity.id,
      { ...config, duration: channel.tick },
    );
  }
}

export const beam = {
  start: (entity: Entity, config: SpellConfig): BeamState => {
    const channel = config.channel!;
    const scene = entity.scene;
    const tone = entity.map === MapName.NETHER ? 1 : 0;

    const quad = vfx.quads.hyperbeam(
      scene,
      channel.range,
      entity.depth + EFFECT_DEPTH_BIAS,
      tone,
    );

    const fling = { x: 0, y: 0 };
    const chip = scene.add.particles(0, 0, "particle_square", {
      tint: TINTS.chip[tone],
      alpha: { start: 0.85, end: 0 },
      scale: { start: 0.12, end: 0.04 },
      speedX: { onEmit: () => fling.x },
      speedY: { onEmit: () => fling.y },
      rotate: { min: 0, max: 360 },
      lifespan: { min: 260, max: 620 },
      emitting: false,
    });
    chip.setDepth(entity.depth + EFFECT_GLOW_BIAS);

    const spark = scene.add.particles(0, 0, "particle_circle", {
      tint: TINTS.spark[tone],
      alpha: { start: 0.7, end: 0 },
      scale: { start: 0.08, end: 0.01 },
      speed: { min: 10, max: 40 },
      lifespan: 200,
      blendMode: "ADD",
      emitting: false,
    });
    spark.setDepth(entity.depth + EFFECT_GLOW_BIAS);

    const updateListener = () => updateBeam(state);

    const state: BeamState = {
      config,
      entity,
      beam: quad,
      chip,
      spark,
      updateListener,
      startTime: scene.time.now,
      lastTick: 0,
      tipX: entity.x,
      tipY: entity.y,
      fling,
      mouth: handlers.combat.attack(entity, config.name)?.mouth?.[
        entity.facing
      ] ?? { x: 0, y: 0 },
      stopped: false,
      sound: config.sounds.loop
        ? scene.managers.sound.play.loop(config.sounds.loop, {
            position: { x: entity.x, y: entity.y },
          })
        : null,
    };

    const player = scene.managers.players.get(entity.id);
    if (player?.isControllable) scene.managers.camera.shake(120, 0.0009);

    scene.events.on("update", updateListener);
    return state;
  },

  stop: (state: BeamState): void => {
    const scene = state.entity.scene;
    state.stopped = true;
    scene.events.off("update", state.updateListener);

    state.sound?.stop();
    state.sound?.destroy();

    const { beam: quad, chip, spark } = state;

    spark.emitParticleAt(state.tipX, state.tipY, 14);
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const push = 20 + Math.random() * 50;
      state.fling.x = Math.cos(a) * push;
      state.fling.y = Math.sin(a) * push;
      chip.emitParticleAt(state.tipX, state.tipY, 1);
    }
    chip.stop();
    spark.stop();

    quad.stop();

    scene.time.delayedCall(1000, () => {
      chip.destroy();
      spark.destroy();
    });
  },
};
