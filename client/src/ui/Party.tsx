import { ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import EventBus from "../game/EventBus";
import { useEscape } from "./escape";
import {
  ComponentName,
  Death,
  EntityName,
  Event,
  Item,
  MapName,
  Party as PartyData,
} from "@server/types";
import { configs } from "@server/configs";
import { levels, reachable } from "@server/configs/levels";
import { useParty } from "./useParty";
import { panels } from "./panels";
import { Item as Slot } from "./Item";
import { useNames } from "./names";

let screenOpen = false;
const screenListeners = new Set<() => void>();

const setScreen = (next: boolean) => {
  if (next === screenOpen) return;
  screenOpen = next;
  for (const listener of screenListeners) listener();
};

const subscribeScreen = (listener: () => void) => {
  screenListeners.add(listener);
  return () => {
    screenListeners.delete(listener);
  };
};

const useScreenOpen = () =>
  useSyncExternalStore(subscribeScreen, () => screenOpen);

export const PartyButton = () => {
  const { party, inRealm } = useParty();
  const open = useScreenOpen();

  if (!party || !inRealm) return null;

  return (
    <button
      className="fixed bottom-4 right-4 flex items-center gap-2 rounded-lg bg-black/40 px-4 py-2 text-base text-white hover:bg-black/60"
      onClick={() => setScreen(!open)}
    >
      <span className="size-2.5 rounded-full bg-green-500" />
      Party
    </button>
  );
};

const Screen = ({ children }: { children: ReactNode }) => (
  <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
    <div className="pointer-events-auto flex max-h-[80vh] w-[min(40rem,calc(100vw-2rem))] flex-col gap-6 rounded-xl bg-black/60 p-8">
      {children}
    </div>
  </div>
);

const draught = (
  name: EntityName,
): { unlock?: number; opens?: MapName } | undefined => {
  const component = configs.entities[name]?.components.find(
    (c) => c.name === ComponentName.CONSUMABLE,
  );
  if (component?.name !== ComponentName.CONSUMABLE) return undefined;

  const { unlock, opens } = component.config;
  return unlock === undefined && !opens ? undefined : { unlock, opens };
};

const Potions = ({
  party,
  items,
}: {
  party: PartyData;
  items: (Item | null)[];
}) => {
  const counts = new Map<EntityName, number>();

  for (const item of items)
    if (item && draught(item.name))
      counts.set(item.name, (counts.get(item.name) ?? 0) + item.quantity);

  if (!counts.size) return null;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-base text-white/70">Potions</span>
      <ul className="flex flex-wrap gap-1">
        {[...counts].map(([name, quantity]) => {
          const { unlock = 0, opens } = draught(name) ?? {};
          const deeper =
            unlock > party.unlocked ||
            (!!opens && !party.opened.includes(opens));

          return (
            <Slot
              key={name}
              name={name}
              quantity={quantity}
              disabled={!deeper}
              hint={deeper ? undefined : "Depth already reached"}
              onClick={
                deeper
                  ? () => EventBus.emit(Event.ITEM_CONSUME, { name })
                  : undefined
              }
            />
          );
        })}
      </ul>
    </div>
  );
};

const Header = ({ party }: { party: PartyData }) => (
  <div className="flex items-center justify-between">
    <h3 className="text-2xl text-white">Party</h3>
    <span
      className="rounded-lg bg-white/10 px-3 py-1 text-base text-white/70"
      title="Dream depth"
    >
      Depth{" "}
      {levels.filter((l) => reachable(l, party.unlocked, party.opened)).length}/
      {levels.length}
    </span>
  </div>
);

const Members = ({
  party,
  playerId,
  dead,
  ready,
}: {
  party: PartyData;
  playerId: string | null;
  dead: Set<string>;
  ready?: string[];
}) => {
  const name = useNames();

  return (
    <ul className="flex flex-col gap-2 overflow-y-auto">
      {party.members.map((id) => (
        <li
          key={id}
          className="flex items-center justify-between rounded-lg bg-white/5 px-4 py-3 text-lg text-white"
        >
          <span className="flex items-center gap-3">
            {ready && (
              <span
                className={`size-2.5 rounded-full ${ready.includes(id) ? "bg-green-500" : "border border-white/40"}`}
              />
            )}
            {dead.has(id) ? <s>{name(id)}</s> : name(id)}
            {id === playerId && " (you)"}
            {ready && !ready.includes(id) && (
              <span className="text-sm text-white/50">awake</span>
            )}
          </span>
          {id === party.leader && (
            <span className="text-sm text-white/50">leader</span>
          )}
        </li>
      ))}
    </ul>
  );
};

const Leave = ({ event }: { event: Event }) => (
  <button
    className="rounded-lg bg-white/10 px-6 py-3 text-lg text-white hover:bg-white/20"
    onClick={() => EventBus.emit(event)}
  >
    Leave
  </button>
);

const RealmLeave = ({ items }: { items: (Item | null)[] }) => {
  const [warning, setWarning] = useState(false);

  const loses =
    items.some(Boolean) &&
    !items.some((item) => item && configs.entities[item.name]?.modifier?.keep);

  if (!warning || !loses)
    return (
      <button
        className="rounded-lg bg-white/10 px-6 py-3 text-lg text-white hover:bg-white/20"
        onClick={() =>
          loses ? setWarning(true) : EventBus.emit(Event.PARTY_LEAVE_REQUEST)
        }
      >
        Leave
      </button>
    );

  return (
    <div className="flex flex-col gap-3">
      <span className="text-lg text-white/80">
        You'll wake with empty hands. Everything you carry stays in the dream.
      </span>
      <div className="flex gap-3">
        <button
          className="flex-1 rounded-lg bg-red-700 px-6 py-3 text-lg font-medium text-white hover:bg-red-800"
          onClick={() => EventBus.emit(Event.PARTY_LEAVE_REQUEST)}
        >
          Leave anyway
        </button>
        <button
          className="flex-1 rounded-lg bg-white/10 px-6 py-3 text-lg text-white hover:bg-white/20"
          onClick={() => setWarning(false)}
        >
          Stay
        </button>
      </div>
    </div>
  );
};

export const Party = () => {
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [dead, setDead] = useState<Set<string>>(new Set());
  const open = useScreenOpen();
  const [items, setItems] = useState<(Item | null)[]>([]);
  const { party, lobbies, inRealm, asleep } = useParty();
  const name = useNames();

  useEffect(() => {
    const onDeath = (data: Death) =>
      setDead((prev) => new Set([...prev, data.id]));

    const onRevive = (data: { id: string }) => {
      setDead((prev) => {
        const next = new Set(prev);
        next.delete(data.id);
        return next;
      });
    };

    const onWipe = () => setDead(new Set());

    const events = [
      [Event.PLAYER_CREATE_LOCAL, (id: string) => setPlayerId(id)],
      [Event.PARTY_LEAVE, onWipe],
      [Event.PLAYER_DEATH, onDeath],
      [Event.PLAYER_REVIVE, onRevive],
      [Event.PARTY_WIPE, onWipe],
      [Event.INVENTORY_UPDATE, (next: (Item | null)[]) => setItems(next)],
    ] as const;

    for (const [event, handler] of events) EventBus.on(event, handler);

    return () => {
      for (const [event, handler] of events) EventBus.off(event, handler);
    };
  }, []);

  useEffect(() => {
    if (!inRealm) setScreen(false);
  }, [inRealm]);

  const realm = !!party && inRealm;
  const showing = realm ? open : asleep;

  useEffect(() => {
    panels.block(showing);
    return () => panels.block(false);
  }, [showing]);

  useEscape(open && realm, () => setScreen(false));

  if (party && inRealm)
    return open ? (
      <Screen>
        <Header party={party} />
        <Members party={party} playerId={playerId} dead={dead} />
        <RealmLeave items={items} />
      </Screen>
    ) : null;

  if (!asleep) return null;

  if (party) {
    const ready = party.ready ?? [];
    const leads = party.leader === playerId;
    const waiting = !party.members.length || ready.length < party.members.length;

    return (
      <Screen>
        <Header party={party} />
        <Members party={party} playerId={playerId} dead={dead} ready={ready} />
        <Potions party={party} items={items} />
        <div className="flex gap-3">
          {leads ? (
            <button
              className="flex-1 rounded-lg bg-blue-600 px-6 py-3 text-lg font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-black/25 disabled:text-white/40"
              disabled={waiting}
              onClick={() => EventBus.emit(Event.PARTY_START_REQUEST)}
            >
              Start
            </button>
          ) : (
            <span className="flex-1 self-center text-lg text-white/50">
              Waiting for the leader…
            </span>
          )}
          <Leave event={Event.PLAYER_WAKE_REQUEST} />
        </div>
        {leads && waiting && (
          <span className="text-base text-white/50">
            Waiting for everyone to fall asleep
          </span>
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <h3 className="text-2xl text-white">Parties</h3>
      {lobbies.length > 0 ? (
        <ul className="flex flex-col gap-2 overflow-y-auto">
          {lobbies.map((p) => (
            <li key={p.id}>
              <button
                className="flex w-full items-center justify-between rounded-lg bg-white/5 px-4 py-4 text-lg text-white hover:bg-white/15"
                onClick={() => EventBus.emit(Event.PARTY_JOIN_REQUEST, p.id)}
              >
                <span>
                  {name(p.leader)}
                  <span className="ml-3 text-white/50">
                    {p.members.length}{" "}
                    {p.members.length === 1 ? "player" : "players"}
                  </span>
                </span>
                <span className="rounded-lg bg-blue-600 px-4 py-1.5 text-base font-medium">
                  Join
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-lg text-white/60">No parties available</span>
      )}
      <button
        className="rounded-lg bg-white/10 px-6 py-3 text-lg font-medium text-white hover:bg-white/20"
        onClick={() => EventBus.emit(Event.PARTY_CREATE_REQUEST)}
      >
        Create party
      </button>
    </Screen>
  );
};
