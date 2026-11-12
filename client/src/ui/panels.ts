import { useSyncExternalStore } from "react";
import { Event } from "@server/types";
import EventBus from "../game/EventBus";

let open = false;
let transformed = false;
const listeners = new Set<() => void>();

const set = (next: boolean) => {
  if (next === open) return;
  open = next;
  for (const listener of listeners) listener();
};

EventBus.on(Event.UI_TOGGLE, () => {
  if (!transformed) set(!open);
});

EventBus.on(Event.TRANSFORM_TOGGLE, (active: boolean) => {
  transformed = active;
  if (active) set(false);
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const panels = {
  isOpen: () => open,
  isTransformed: () => transformed,
};

export function usePanelsOpen(): boolean {
  return useSyncExternalStore(subscribe, panels.isOpen);
}
