import { useEffect, useState } from "react";
import Phaser from "phaser";
import { Event } from "@server/types";
import SocketManager from "../game/managers/Socket";
import { Scene } from "../game/scenes/Scene";
import { usePerf } from "./perf";

const SAMPLE = 500;
const PING = 2000;

type Sample = {
  fps: number;
  ms: number;
  worst: number;
  calls: number;
  drawn: number;
  total: number;
  entities: number;
  ping: number | null;
  heap: number | null;
};

type Memory = { usedJSHeapSize: number };

const heap = (): number | null => {
  const memory = (performance as Performance & { memory?: Memory }).memory;
  return memory ? memory.usedJSHeapSize / 1048576 : null;
};

const active = (game: Phaser.Game): Scene | null => {
  for (const scene of game.scene.getScenes(true))
    if (
      scene instanceof Scene &&
      scene.managers.players.player?.map === scene.scene.key
    )
      return scene;

  return null;
};

function Overlay({ game }: { game: React.RefObject<Phaser.Game | null> }) {
  const [sample, setSample] = useState<Sample | null>(null);

  useEffect(() => {
    let attached: Phaser.Game | null = null;
    let gl: WebGLRenderingContext | null = null;
    let frames = 0;
    let total = 0;
    let worst = 0;
    let calls = 0;
    let ping: number | null = null;
    let sent = 0;

    const step = () => {
      const delta = attached!.loop.delta;
      frames++;
      total += delta;
      if (delta > worst) worst = delta;
    };

    const attach = (next: Phaser.Game) => {
      attached = next;
      next.events.on(Phaser.Core.Events.POST_STEP, step);

      if (!(next.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer))
        return;

      const context = next.renderer.gl;
      const arrays = context.drawArrays;
      const elements = context.drawElements;
      gl = context;

      context.drawArrays = (mode, first, count) => {
        calls++;
        arrays.call(context, mode, first, count);
      };
      context.drawElements = (mode, count, type, offset) => {
        calls++;
        elements.call(context, mode, count, type, offset);
      };
    };

    const tick = () => {
      if (!attached) {
        if (game.current) attach(game.current);
        return;
      }

      const now = performance.now();
      if (now - sent >= PING) {
        sent = now;
        SocketManager.emit(Event.PING, () => {
          ping = performance.now() - now;
        });
      }

      const scene = active(attached);
      const key = scene?.scene.key;
      let entities = 0;
      if (scene)
        for (const entity of scene.managers.entities.entities.values())
          if (entity.map === key) entities++;

      setSample({
        fps: Math.round(attached.loop.actualFps),
        ms: frames ? total / frames : 0,
        worst,
        calls: frames ? Math.round(calls / frames) : 0,
        drawn: scene?.cameras.main.renderList.length ?? 0,
        total: scene?.children.length ?? 0,
        entities,
        ping,
        heap: heap(),
      });

      frames = 0;
      total = 0;
      worst = 0;
      calls = 0;
    };

    const id = setInterval(tick, SAMPLE);

    return () => {
      clearInterval(id);
      attached?.events.off(Phaser.Core.Events.POST_STEP, step);
      if (gl) {
        Reflect.deleteProperty(gl, "drawArrays");
        Reflect.deleteProperty(gl, "drawElements");
      }
    };
  }, []);

  if (!sample) return null;

  return (
    <div className="fixed top-1 right-1 flex flex-col items-end text-white/60 text-xs font-mono pointer-events-none select-none">
      <span>
        {sample.fps} fps · {sample.ms.toFixed(1)} ms (worst{" "}
        {sample.worst.toFixed(1)})
      </span>
      <span>
        Draw calls {sample.calls} · Sprites {sample.drawn.toLocaleString()} /{" "}
        {sample.total.toLocaleString()}
      </span>
      <span>
        Entities {sample.entities.toLocaleString()} · Ping{" "}
        {sample.ping === null ? "–" : `${Math.round(sample.ping)} ms`}
      </span>
      {sample.heap !== null && <span>Heap {Math.round(sample.heap)} MB</span>}
    </div>
  );
}

export function Performance({
  game,
}: {
  game: React.RefObject<Phaser.Game | null>;
}) {
  return usePerf() ? <Overlay game={game} /> : null;
}
