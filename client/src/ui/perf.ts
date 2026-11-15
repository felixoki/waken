import { useSyncExternalStore } from "react";

const KEY = "waken:stats";

let shown = localStorage.getItem(KEY) === "1";
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const perf = {
  get: () => shown,

  set(next: boolean): void {
    shown = next;
    localStorage.setItem(KEY, next ? "1" : "0");
    for (const listener of listeners) listener();
  },
};

export function usePerf(): boolean {
  return useSyncExternalStore(subscribe, perf.get);
}
