import { useEffect, useRef, useState } from "react";
import EventBus from "../game/EventBus";
import { Event } from "@server/types";
import { view } from "./view";

interface TooltipData {
  text: string;
  x: number;
  y: number;
}

export function Tooltip() {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const element = useRef<HTMLDivElement>(null);
  const current = useRef<TooltipData | null>(null);

  useEffect(() => {
    const toggle = (data: TooltipData | null) => {
      current.current = data;
      setTooltip(data);
    };

    const place = () => {
      const data = current.current;
      if (data && element.current)
        element.current.style.transform = view.translate(data.x, data.y);
    };

    EventBus.on(Event.TOOLTIP_TOGGLE, toggle);
    EventBus.on(Event.CAMERA_VIEW, place);

    return () => {
      EventBus.off(Event.TOOLTIP_TOGGLE, toggle);
      EventBus.off(Event.CAMERA_VIEW, place);
    };
  }, []);

  if (!tooltip) return null;

  return (
    <div
      ref={element}
      className="fixed top-0 left-0 pointer-events-none select-none"
      style={{ transform: view.translate(tooltip.x, tooltip.y) }}
    >
      <div className="absolute -top-6 -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded text-xs font-semibold whitespace-nowrap bg-black/70 text-white">
        {tooltip.text}
      </div>
    </div>
  );
}
