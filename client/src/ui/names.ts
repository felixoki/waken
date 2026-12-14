import { useSyncExternalStore } from "react";
import { Event } from "@server/types";
import EventBus from "../game/EventBus";

const known = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;

EventBus.on(Event.PLAYER_NAMES, (next: Record<string, string>) => {
  for (const [id, name] of Object.entries(next)) known.set(id, name);
  version++;
  for (const listener of listeners) listener();
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const names = {
  get: (id: string): string => known.get(id) ?? "Someone",
};

export function useNames(): typeof names.get {
  useSyncExternalStore(subscribe, () => version);
  return names.get;
}
