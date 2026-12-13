import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import EventBus from "../game/EventBus";
import { Event } from "@server/types";
import type { BarPosition, Note } from "../game/managers/Interface";
import { view } from "./view";

const GAP = 1;

const BUBBLE = [
  "..OOOOO..",
  ".OWWWWWO.",
  "OWWWOWWWO",
  "OWWWOWWWO",
  "OWWWOWWWO",
  "OWWWWWWWO",
  "OWWWOWWWO",
  ".OWWWWWO.",
  "..OOWOO..",
  "....O....",
];

const FILL: Record<string, string> = { O: "#1c1208", W: "#fffaf0" };

const PIXELS = BUBBLE.flatMap((row, y) =>
  [...row].flatMap((cell, x) =>
    FILL[cell] ? [{ x, y, fill: FILL[cell] }] : [],
  ),
);

function Bubble({ scale }: { scale: number }) {
  const width = BUBBLE[0].length;
  const height = BUBBLE.length;

  return (
    <svg
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className="block"
    >
      {PIXELS.map(({ x, y, fill }) => (
        <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={fill} />
      ))}
    </svg>
  );
}

const transform = (x: number, y: number) =>
  `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;

export function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [scale, setScale] = useState(view.scale);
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

    const zoom = () => setScale(view.scale());

    EventBus.on(Event.NOTES_UPDATE, update);
    EventBus.on(Event.NOTES_MOVE, move);
    EventBus.on(Event.CAMERA_VIEW, zoom);

    return () => {
      EventBus.off(Event.NOTES_UPDATE, update);
      EventBus.off(Event.NOTES_MOVE, move);
      EventBus.off(Event.CAMERA_VIEW, zoom);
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
            className="absolute top-0 left-0"
            style={{
              transform: last ? transform(last.x, last.y) : undefined,
              visibility: last ? undefined : "hidden",
            }}
          >
            {note.bark ? (
              <p className="mb-2 rounded-lg bg-black/40 px-3 py-1.5 text-white text-lg whitespace-nowrap">
                {note.bark}
              </p>
            ) : (
              <div
                className="animate-[bob_1.2s_steps(1)_infinite]"
                style={
                  {
                    marginBottom: GAP * scale,
                    "--bob": `${-scale}px`,
                  } as CSSProperties
                }
              >
                <Bubble scale={scale} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
