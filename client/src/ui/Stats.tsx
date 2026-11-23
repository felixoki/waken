import { useEffect, useState } from "react";
import EventBus from "../game/EventBus";
import { Event, MapName } from "@server/types";
import { MAX_HEALTH, MAX_MANA } from "@server/globals";
import { configs } from "@server/configs";

export function Stats() {
  const [health, setHealth] = useState(MAX_HEALTH);
  const [maxHealth, setMaxHealth] = useState(MAX_HEALTH);
  const [mana, setMana] = useState(MAX_MANA);
  const [maxMana, setMaxMana] = useState(MAX_MANA);
  const [isSacred, setSacred] = useState(false);

  useEffect(() => {
    const locate = (map: MapName) => setSacred(!!configs.maps[map]?.isSacred);

    EventBus.on(Event.PLAYER_HEALTH, setHealth);
    EventBus.on(Event.PLAYER_MAX_HEALTH, setMaxHealth);
    EventBus.on(Event.PLAYER_MANA, setMana);
    EventBus.on(Event.PLAYER_MAX_MANA, setMaxMana);
    EventBus.on(Event.PLAYER_MAP, locate);

    return () => {
      EventBus.off(Event.PLAYER_HEALTH, setHealth);
      EventBus.off(Event.PLAYER_MAX_HEALTH, setMaxHealth);
      EventBus.off(Event.PLAYER_MANA, setMana);
      EventBus.off(Event.PLAYER_MAX_MANA, setMaxMana);
      EventBus.off(Event.PLAYER_MAP, locate);
    };
  }, []);

  if (isSacred) return null;

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative h-7 bg-gray-800 rounded-md overflow-hidden"
        style={{ width: `${(maxHealth / MAX_HEALTH) * 22.5}rem`, transition: "width 0.4s ease" }}
      >
        <div
          className="h-full bg-green-600 rounded"
          style={{ width: `${(health / maxHealth) * 100}%`, transition: "width 0.4s ease" }}
        />
        <span
          className="absolute inset-y-0 right-2 flex items-center text-sm text-white/85 font-mono"
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.8)" }}
        >
          {Math.ceil(health)} / {maxHealth}
        </span>
      </div>
      <div
        className="relative h-7 bg-gray-800 rounded-md overflow-hidden"
        style={{ width: `${(maxMana / MAX_MANA) * 22.5}rem`, transition: "width 0.4s ease" }}
      >
        <div
          className="h-full bg-blue-600 rounded"
          style={{ width: `${(mana / maxMana) * 100}%`, transition: "width 0.4s ease" }}
        />
        <span
          className="absolute inset-y-0 right-2 flex items-center text-sm text-white/85 font-mono"
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.8)" }}
        >
          {Math.ceil(mana)} / {maxMana}
        </span>
      </div>
    </div>
  );
}
