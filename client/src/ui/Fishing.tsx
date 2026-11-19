import { useEffect, useRef, useState } from "react";
import { Event, FishName } from "@server/types";
import { REEL_METER_START } from "@server/globals";
import { configs } from "@server/configs";
import EventBus from "../game/EventBus";

interface Start {
  bar: number;
  name: FishName;
}

const SWIM_COLUMNS = 8;
const SWIM_ROWS = Object.keys(configs.fish).length;
const SWIM_FIGHT_RATE = 1.8;

interface Update {
  bar: number;
  fish: number;
  meter: number;
  on: boolean;
}

export const Fishing = () => {
  const [start, setStart] = useState<Start | null>(null);
  const [meter, setMeter] = useState(REEL_METER_START);
  const [on, setOn] = useState(false);

  const barRef = useRef<HTMLDivElement>(null);
  const fishRef = useRef<HTMLDivElement>(null);
  const swimRef = useRef<Animation | null>(null);

  useEffect(() => {
    const onStart = (data: Start) => {
      setStart(data);
      setMeter(REEL_METER_START);
      setOn(false);
    };

    const onUpdate = (data: Update) => {
      if (barRef.current)
        barRef.current.style.left = `${data.bar * 100}%`;
      if (fishRef.current)
        fishRef.current.style.left = `${data.fish * 100}%`;

      setMeter(data.meter);
      setOn(data.on);
    };

    const onEnd = () => setStart(null);

    EventBus.on(Event.FISHING_MINIGAME_START, onStart);
    EventBus.on(Event.FISHING_MINIGAME_UPDATE, onUpdate);
    EventBus.on(Event.FISHING_MINIGAME_END, onEnd);

    return () => {
      EventBus.off(Event.FISHING_MINIGAME_START, onStart);
      EventBus.off(Event.FISHING_MINIGAME_UPDATE, onUpdate);
      EventBus.off(Event.FISHING_MINIGAME_END, onEnd);
    };
  }, []);

  useEffect(() => {
    const el = fishRef.current;
    if (!start || !el) return;

    const { frames, ms } = configs.fish[start.name].swim;
    const swim = el.animate(
      [
        { backgroundPositionX: "0%" },
        { backgroundPositionX: `${(frames / (SWIM_COLUMNS - 1)) * 100}%` },
      ],
      { duration: frames * ms, iterations: Infinity, easing: `steps(${frames})` },
    );
    swimRef.current = swim;

    return () => {
      swim.cancel();
      swimRef.current = null;
    };
  }, [start]);

  useEffect(() => {
    if (swimRef.current) swimRef.current.playbackRate = on ? 1 : SWIM_FIGHT_RATE;
  }, [on, start]);

  if (!start) return null;

  const { row } = configs.fish[start.name].swim;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-200 max-w-[90vw] bg-black/25 rounded-lg p-8 flex flex-col gap-4 select-none pointer-events-none">
      <div className="relative h-14 bg-gray-800 rounded-md overflow-hidden">
        <div
          ref={barRef}
          className={`absolute top-0 bottom-0 -translate-x-1/2 rounded ${
            on ? "bg-green-600/70" : "bg-red-600/50"
          }`}
          style={{ left: "50%", width: `${start.bar * 200}%` }}
        />
        <div
          ref={fishRef}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: "50%",
            width: "6rem",
            height: "6rem",
            backgroundImage: "url('./assets/sprites/fish_swim.png')",
            backgroundSize: `${SWIM_COLUMNS * 100}% ${SWIM_ROWS * 100}%`,
            backgroundPositionY: `${SWIM_ROWS > 1 ? (row / (SWIM_ROWS - 1)) * 100 : 0}%`,
            imageRendering: "pixelated",
          }}
        />
      </div>

      <div className="h-6 bg-gray-800 rounded-md overflow-hidden">
        <div
          className={`h-full rounded ${on ? "bg-green-500" : "bg-amber-500"}`}
          style={{ width: `${meter}%` }}
        />
      </div>
    </div>
  );
};
