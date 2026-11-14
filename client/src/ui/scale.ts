import { useSyncExternalStore } from "react";

const BASE_WIDTH = 1280;
const BASE_HEIGHT = 720;
const BASE_FONT = 16;
const STEPS = 4;
const MIN_SCALE = 0.5;

let current = 1;
const listeners = new Set<() => void>();

const measure = () =>
  Math.max(
    MIN_SCALE,
    Math.floor(
      Math.min(window.innerWidth / BASE_WIDTH, window.innerHeight / BASE_HEIGHT) *
        STEPS,
    ) / STEPS,
  );

const apply = () => {
  const next = measure();
  if (next === current && document.documentElement.style.fontSize) return;

  current = next;
  document.documentElement.style.fontSize = `${BASE_FONT * current}px`;
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const scale = {
  watch() {
    apply();
    window.addEventListener("resize", apply);
  },
  get: () => current,
  rem: (value: number) => value * BASE_FONT * current,
};

export function useScale(): number {
  return useSyncExternalStore(subscribe, scale.get);
}
