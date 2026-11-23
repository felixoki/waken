import { useEffect, useRef, useState } from "react";
import EventBus from "../game/EventBus";
import { Event } from "@server/types";
import { view } from "./view";

interface DamageNumber {
  id: number;
  x: number;
  y: number;
  damage?: number;
  label?: string;
  isCritical?: boolean;
}

let nextId = 0;

export function DamageNumbers() {
  const [numbers, setNumbers] = useState<DamageNumber[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const elements = useRef(new Map<number, HTMLDivElement>());
  const live = useRef<DamageNumber[]>([]);

  useEffect(() => {
    const handler = (data: Omit<DamageNumber, "id">) => {
      const id = nextId++;
      setNumbers((prev) => [...prev, { id, ...data }]);

      const timer = setTimeout(() => {
        setNumbers((prev) => prev.filter((n) => n.id !== id));
        timers.current.delete(id);
      }, 800);

      timers.current.set(id, timer);
    };

    const place = () => {
      for (const n of live.current) {
        const element = elements.current.get(n.id);
        if (element) element.style.transform = view.translate(n.x, n.y);
      }
    };

    EventBus.on(Event.DAMAGE_NUMBER, handler);
    EventBus.on(Event.CAMERA_VIEW, place);

    return () => {
      EventBus.off(Event.DAMAGE_NUMBER, handler);
      EventBus.off(Event.CAMERA_VIEW, place);
      timers.current.forEach(clearTimeout);
      timers.current.clear();
    };
  }, []);

  live.current = numbers;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {numbers.map((n) => (
        <div
          key={n.id}
          ref={(element) => {
            if (element) elements.current.set(n.id, element);
            else elements.current.delete(n.id);
          }}
          className="absolute top-0 left-0"
          style={{ transform: view.translate(n.x, n.y) }}
        >
          <span
            className={`absolute -top-10 whitespace-nowrap font-bold animate-[damage-float_0.8s_ease-out_forwards] ${
              n.isCritical
                ? "text-yellow-400 text-xl"
                : n.label
                  ? "text-slate-300 text-sm"
                  : "text-white text-base"
            }`}
          >
            {n.label ?? n.damage}
          </span>
        </div>
      ))}
    </div>
  );
}
