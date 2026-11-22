import { useEffect, useRef, useState } from "react";
import EventBus from "../game/EventBus";
import { Event, MapName } from "@server/types";

const FADE_MS = 300;
const TIP_MS = 10_000;

const backdrops: Partial<Record<MapName, string>> = {
  [MapName.FOREST]: "forest_glade.webp",
  [MapName.DUNGEON]: "dungeon_corridor.webp",
  [MapName.TEMPLE]: "dungeon_corridor.webp",
};

const tips = [
  "Shadow wanderers will only strike if you attack first.",
  "If you die or leave your party in the realm, you lose your inventory.",
  "Look for nearby caves if you come across trolls. They often stash treasure there.",
  "The herbalist can help you reach deeper dream levels with potions.",
  "You get vials from the glassblower. They can be used to store potions.",
  "If villagers aren't happy, they are less likely to give you quests or tell you important information.",
  "Unlocking a tier will give you access to better gear, but it will also increase the needs of your villagers.",
  "Some items let you carry special effects as long as you have them in your inventory.",
  "Weaken a creature before casting Catch Soul. Animals caught in a soulstone can be solidified back in the village.",
  "Goblins often keep goats and hens as livestock.",
  "To unlock the next tier, your villagers must be happy and every item they need must be in stock.",
  "Only the young trolls still wander down into the forest. The ancient ones stay on the mountain peaks.",
  "The mountain peaks are freezing cold. Don't linger in the snow for too long.",
];

function randomTip(exclude?: string) {
  const pool = tips.filter((t) => t !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function Loading() {
  const [visible, setVisible] = useState(true);
  const [showTips, setShowTips] = useState(false);
  const [tip, setTip] = useState(randomTip);
  const [map, setMap] = useState<MapName>(MapName.FOREST);
  const interval = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    const show = (opts?: { tips?: boolean; map?: MapName }) => {
      const hasTips = opts?.tips === true;
      setShowTips(hasTips);
      if (hasTips) setTip(randomTip());
      if (opts?.map) setMap(opts.map);
      setVisible(true);
    };

    const hide = () => {
      setVisible(false);
    };

    EventBus.on(Event.FADE_OUT, show);
    EventBus.on(Event.FADE_IN, hide);

    return () => {
      EventBus.off(Event.FADE_OUT, show);
      EventBus.off(Event.FADE_IN, hide);
    };
  }, []);

  useEffect(() => {
    clearInterval(interval.current);

    if (showTips && visible)
      interval.current = setInterval(() => setTip(randomTip), TIP_MS);

    return () => clearInterval(interval.current);
  }, [showTips, visible]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900 bg-cover bg-center"
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${FADE_MS}ms ease-in-out`,
        pointerEvents: visible ? "auto" : "none",
        backgroundImage: showTips
          ? `url('./assets/images/${backdrops[map] ?? "forest_glade.webp"}')`
          : undefined,
      }}
      onTransitionEnd={(e) => {
        if (e.propertyName !== "opacity") return;
        if (visible) EventBus.emit(Event.FADE_OUT_DONE);
      }}
    >
      {showTips && visible && (
        <p
          className="px-8 py-4 text-white text-2xl text-center animate-pulse"
          style={{ textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}
        >
          {tip}
        </p>
      )}
    </div>
  );
}
