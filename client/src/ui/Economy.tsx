import { useEffect, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import EventBus from "../game/EventBus";
import { usePanelsCovered, usePanelsOpen } from "./panels";
import {
  ComponentName,
  EconomySnapshot,
  EntityName,
  Event,
  GroupName,
  ImprovementName,
  Mood,
  NeedName,
} from "@server/types";
import { configs } from "@server/configs";
import { Item } from "./Item";
import { ECONOMY_DROP_ID, useSlotActions } from "./Provider";

type Entry =
  EconomySnapshot["needs"][number]["groups"][number]["items"][number];

const moods: Record<Mood, string> = {
  [Mood.HAPPY]: "Content",
  [Mood.HUNGRY]: "Hungry",
  [Mood.THIRSTY]: "Thirsty",
  [Mood.COLD]: "Cold",
  [Mood.SLEEPLESS]: "Sleepless",
};

type Tab = "needs" | "resources";

type Row = {
  name: string;
  items: Entry[];
  stocked?: number;
  needed?: number;
};

const needs: Record<NeedName, string> = {
  [NeedName.FOOD]: "Foods",
  [NeedName.DRINKS]: "Drinks",
  [NeedName.WARMTH]: "Clothing",
  [NeedName.REST]: "Comfort",
  [NeedName.RESOURCES]: "Resources",
};

const groups: Record<GroupName, string> = {
  [GroupName.MEALS]: "Meals",
  [GroupName.MILK]: "Milk",
  [GroupName.ALCOHOL]: "Alcohol",
  [GroupName.CLOTHING]: "Clothing",
  [GroupName.LIGHT]: "Light",
  [GroupName.BEDDING]: "Bedding",
  [GroupName.MATERIALS]: "Materials",
  [GroupName.INGREDIENTS]: "Ingredients",
  [GroupName.ANIMAL_PARTS]: "Animal parts",
  [GroupName.PLANTS]: "Plants",
  [GroupName.RARE]: "Rare",
};

const crafters = (Object.keys(configs.entities) as EntityName[]).filter(
  (name) =>
    configs.entities[name]?.components.some(
      (component) => component.name === ComponentName.CRAFTER,
    ),
);

const ordered = (items: Entry[], tier: number): Entry[] =>
  [...items].sort(
    (a, b) => Number(a.tier > tier) - Number(b.tier > tier) || a.tier - b.tier,
  );

export function Economy() {
  const [snapshot, setSnapshot] = useState<EconomySnapshot | null>(null);
  const isOpen = usePanelsOpen();
  const isCovered = usePanelsCovered();
  const [tab, setTab] = useState<Tab>("needs");

  useEffect(() => {
    const handler = (data: EconomySnapshot) => setSnapshot(data);

    EventBus.on(Event.ECONOMY_UPDATE, handler);

    return () => {
      EventBus.off(Event.ECONOMY_UPDATE, handler);
    };
  }, []);

  const courier = !!snapshot?.improvements.includes(ImprovementName.COURIER);
  const orders = !!snapshot?.improvements.includes(ImprovementName.ORDERS);

  const slot = useSlotActions();

  const { setNodeRef, isOver } = useDroppable({
    id: ECONOMY_DROP_ID,
    disabled: !isOpen || isCovered || !courier,
  });

  if (!isOpen || isCovered || !snapshot?.needs.length) return null;

  const consumed = snapshot.needs.filter((need) => need.consumed);
  const isContent = snapshot.mood === Mood.HAPPY;

  const rows: Row[] =
    tab === "needs"
      ? consumed.map((need) => {
          const required = need.groups.filter((group) => group.required);
          return {
            name: needs[need.name],
            items: ordered(
              need.groups.flatMap((group) => group.items),
              snapshot.tier,
            ),
            stocked: required.reduce((n, group) => n + group.stocked, 0),
            needed: required.reduce((n, group) => n + group.needed, 0),
          };
        })
      : snapshot.needs
          .filter((need) => !need.consumed)
          .flatMap((need) => need.groups)
          .filter((group) => group.items.length)
          .map((group) => ({
            name: groups[group.name],
            items: ordered(group.items, snapshot.tier),
          }));

  const renderItem = (entry: Entry, i: number) => {
    const locked = entry.tier > snapshot.tier;
    const hidden = locked && tab === "needs";
    const definition = configs.entities[entry.item];
    const soul = definition?.components.some(
      (component) => component.name === ComponentName.CAPTURABLE,
    );

    return (
      <Item
        key={i}
        name={soul ? EntityName.SOULSTONE : entry.item}
        title={
          soul
            ? `${definition?.metadata?.displayName ?? entry.item} soul`
            : undefined
        }
        bar={hidden ? undefined : entry.quantity}
        barMax={snapshot.capacity}
        barLabel={hidden ? undefined : `${entry.quantity}/${snapshot.capacity}`}
        disabled={locked}
        hint={locked ? `Unlock with tier ${entry.tier}` : undefined}
        hideWeight
      />
    );
  };

  return (
    <div
      ref={setNodeRef}
      onClickCapture={(e) => {
        if (!slot.holding || !courier) return;

        e.stopPropagation();
        slot.place(ECONOMY_DROP_ID);
      }}
      className={`fixed top-4 right-4 w-max p-4 rounded-lg transition-colors ${
        isOver ? "bg-white/15" : "bg-black/10"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white">Economy</h3>
        {courier && (
          <span className="text-white/40 text-xs ml-3 mr-auto">
            Drop goods here to send them to the store
          </span>
        )}
        <span className="flex items-center gap-1.5 text-sm text-white/70">
          <span
            className={`w-2 h-2 rounded-full ${isContent ? "bg-green-400" : "bg-amber-400"}`}
          />
          {moods[snapshot.mood]}
        </span>
      </div>

      <div className="flex mb-3 bg-black/20 rounded-lg p-0.5 gap-0.5">
        {(["needs", "resources"] as const).map((name) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={`flex-1 px-3 py-1.5 rounded-md text-sm capitalize transition-colors ${
              name === tab
                ? "bg-white/20 text-white"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            {name}
            {name === "needs" && consumed.some((need) => !need.met) && (
              <span className="ml-1 text-amber-400">•</span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 max-h-[calc(100vh-14rem)] overflow-y-auto overflow-x-hidden [scrollbar-width:thin] [scrollbar-gutter:stable]">
        {rows.map((row) => (
          <div key={row.name}>
            <p className="flex justify-between text-xs mb-1 text-white/70">
              <span>{row.name}</span>
              {row.needed !== undefined && (
                <span
                  className={
                    !row.needed
                      ? "text-white/30"
                      : row.stocked === row.needed
                        ? "text-green-400"
                        : "text-amber-400"
                  }
                >
                  {!row.needed
                    ? "Not needed yet"
                    : `${row.stocked} of ${row.needed}`}
                </span>
              )}
            </p>
            <ul className="grid grid-cols-[repeat(8,max-content)] gap-1">
              {row.items.map((entry, i) => renderItem(entry, i))}
            </ul>
          </div>
        ))}
      </div>

      {tab === "needs" && (
        <p className="text-white/50 text-xs mt-2">
          These items are consumed by your villagers
        </p>
      )}

      {orders && (
        <div className="mt-4 flex items-start gap-3">
          <p className="text-white/70 text-sm py-1.5">Orders</p>
          <div className="flex flex-wrap gap-1">
            {crafters.map((name) => (
              <button
                key={name}
                onClick={() =>
                  EventBus.emit(Event.CRAFTER_OPEN, { entityName: name })
                }
                className="px-3 py-1.5 rounded-md bg-black/20 text-sm text-white/70 hover:text-white hover:bg-white/10"
              >
                {configs.entities[name]?.metadata?.displayName ?? name}
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
