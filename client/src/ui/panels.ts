import { useEffect, useSyncExternalStore } from "react";
import { Event } from "@server/types";
import EventBus from "../game/EventBus";

let open = false;
let transformed = false;
let blocked = false;
const listeners = new Set<() => void>();
const covering = new Set<string>();
const coverListeners = new Set<() => void>();

const set = (next: boolean) => {
  if (next === open) return;
  open = next;
  for (const listener of listeners) listener();
};

EventBus.on(Event.UI_TOGGLE, () => {
  if (!transformed && !blocked) set(!open);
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
  isCovered: () => covering.size > 0,
  block(active: boolean) {
    if (active && open) EventBus.emit(Event.UI_TOGGLE);
    blocked = active;
  },
  cover(name: string, active: boolean) {
    const had = covering.size > 0;
    if (active) covering.add(name);
    else covering.delete(name);
    if (had !== covering.size > 0) for (const listener of coverListeners) listener();
  },
};

const subscribeCover = (listener: () => void) => {
  coverListeners.add(listener);
  return () => {
    coverListeners.delete(listener);
  };
};

export function usePanelsCovered(): boolean {
  return useSyncExternalStore(subscribeCover, panels.isCovered);
}

export function useCover(name: string, active: boolean): void {
  useEffect(() => {
    panels.cover(name, active);
    return () => panels.cover(name, false);
  }, [name, active]);
}

export function usePanelsOpen(): boolean {
  return useSyncExternalStore(subscribe, panels.isOpen);
}
