import { Event } from "@server/types";
import EventBus from "../game/EventBus";
import type { CameraView } from "../game/managers/Camera";
import { resolution } from "../game/resolution";

const latest: CameraView = { x: 0, y: 0, zoom: 1 };

EventBus.on(Event.CAMERA_VIEW, (next: CameraView) => {
  latest.x = next.x;
  latest.y = next.y;
  latest.zoom = next.zoom;
});

export const view = {
  scale(): number {
    return latest.zoom / resolution.ratio();
  },

  translate(x: number, y: number): string {
    const ratio = resolution.ratio();
    const sx = Math.round(((x - latest.x) * latest.zoom) / ratio);
    const sy = Math.round(((y - latest.y) * latest.zoom) / ratio);
    return `translate(${sx}px, ${sy}px)`;
  },
};
