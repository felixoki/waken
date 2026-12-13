import { useSyncExternalStore } from "react";

const desktop = window.desktop;

let active = false;
const listeners = new Set<() => void>();

const apply = (next: boolean) => {
  active = next;
  for (const listener of listeners) listener();
};

desktop?.fullscreen.watch(apply);
desktop?.fullscreen.get().then(apply);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const fullscreen = {
  available: !!desktop,
  get: () => active,
  set: (next: boolean) => desktop?.fullscreen.set(next),
};

export function useFullscreen(): boolean {
  return useSyncExternalStore(subscribe, fullscreen.get);
}
