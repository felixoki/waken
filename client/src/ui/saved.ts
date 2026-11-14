import { useEffect, useState } from "react";
import { Event } from "@server/types";
import EventBus from "../game/EventBus";

let at: number | null = null;

EventBus.on(Event.WORLD_SAVED, () => {
  at = Date.now();
});

const ago = () => (at === null ? null : Math.floor((Date.now() - at) / 1000));

export function useSaved(): number | null {
  const [seconds, setSeconds] = useState(ago);

  useEffect(() => {
    const id = setInterval(() => setSeconds(ago()), 1000);
    return () => clearInterval(id);
  }, []);

  return seconds;
}
