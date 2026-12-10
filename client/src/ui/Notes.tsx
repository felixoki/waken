import { useEffect, useRef, useState } from "react";
import EventBus from "../game/EventBus";
import { Event } from "@server/types";
import type { BarPosition, Note } from "../game/managers/Interface";

const transform = (x: number, y: number) =>
  `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;

export function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const elements = useRef(new Map<string, HTMLDivElement>());
  const latest = useRef(new Map<string, { x: number; y: number }>());

  useEffect(() => {
    const update = (data: Note[]) => {
      const ids = new Set(data.map((note) => note.id));
      for (const id of latest.current.keys())
        if (!ids.has(id)) latest.current.delete(id);

      setNotes(data);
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

    EventBus.on(Event.NOTES_UPDATE, update);
    EventBus.on(Event.NOTES_MOVE, move);

    return () => {
      EventBus.off(Event.NOTES_UPDATE, update);
      EventBus.off(Event.NOTES_MOVE, move);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none">
      {notes.map((note) => {
        const last = latest.current.get(note.id);

        return (
          <div
            key={note.id}
            ref={(element) => {
              if (element) elements.current.set(note.id, element);
              else elements.current.delete(note.id);
            }}
            className="absolute top-0 left-0 pb-2"
            style={{
              transform: last ? transform(last.x, last.y) : undefined,
              visibility: last ? undefined : "hidden",
            }}
          >
            {note.bark ? (
              <p className="rounded-lg bg-black/40 px-3 py-1.5 text-white text-lg whitespace-nowrap">
                {note.bark}
              </p>
            ) : (
              <p className="text-amber-300 text-3xl font-bold leading-none drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] animate-bounce">
                !
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
