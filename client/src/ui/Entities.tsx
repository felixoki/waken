import { useEffect, useRef, useState } from "react";
import EventBus from "../game/EventBus";
import { Event } from "@server/types";
import type { Bar, BarPosition } from "../game/managers/Interface";

const transform = (x: number, y: number) =>
  `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -40px)`;

export function Entities() {
  const [bars, setBars] = useState<Bar[]>([]);
  const elements = useRef(new Map<string, HTMLDivElement>());
  const latest = useRef(new Map<string, { x: number; y: number }>());

  useEffect(() => {
    const update = (data: Bar[]) => {
      const ids = new Set(data.map((bar) => bar.id));
      for (const id of latest.current.keys())
        if (!ids.has(id)) latest.current.delete(id);

      setBars(data);
    };

    const move = (positions: BarPosition[]) => {
      for (const { id, x, y } of positions) {
        const last = latest.current.get(id);
        if (last) {
          if (last.x === x && last.y === y) continue;
          last.x = x;
          last.y = y;
        } else latest.current.set(id, { x, y });

        const element = elements.current.get(id);
        if (!element) continue;
        element.style.transform = transform(x, y);
        element.style.visibility = "";
      }
    };

    EventBus.on(Event.ENTITIES_UPDATE, update);
    EventBus.on(Event.ENTITIES_MOVE, move);

    return () => {
      EventBus.off(Event.ENTITIES_UPDATE, update);
      EventBus.off(Event.ENTITIES_MOVE, move);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none">
      {bars.map((e) => {
        const pct = (e.health / e.maxHealth) * 100;
        const last = latest.current.get(e.id);

        return (
          <div
            key={e.id}
            ref={(element) => {
              if (element) elements.current.set(e.id, element);
              else elements.current.delete(e.id);
            }}
            className="w-12 h-2 bg-gray-800 rounded-xs overflow-hidden absolute top-0 left-0"
            style={{
              transform: last ? transform(last.x, last.y) : undefined,
              visibility: last ? undefined : "hidden",
            }}
          >
            <div
              className={`h-full rounded-xs ${pct < 30 ? "bg-red-600" : pct < 70 ? "bg-yellow-600" : "bg-green-600"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}
