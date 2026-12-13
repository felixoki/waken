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

const groups: Record<GroupName, string> = {
  [GroupName.FRUIT]: "Fruit",
  [GroupName.PROTEIN]: "Protein",
  [GroupName.VEGETABLES]: "Vegetables",
  [GroupName.BAKED]: "Baked goods",
  [GroupName.SWEETS]: "Sweets",
  [GroupName.MILK]: "Milk",
  [GroupName.ALCOHOL]: "Alcohol",
  [GroupName.CLOTHING]: "Clothing",
  [GroupName.LIGHT]: "Light",
  [GroupName.BEDDING]: "Bedding",
  [GroupName.MATERIALS]: "Materials",
  [GroupName.ANIMAL_PARTS]: "Animal parts",
  [GroupName.RARE]: "Rare",
  [GroupName.FLOWERS]: "Flowers",
  [GroupName.HERBS]: "Herbs",
  [GroupName.CROPS]: "Crops",
  [GroupName.FUNGI]: "Fungi",
};

const crafters = (Object.keys(configs.entities) as EntityName[]).filter(
  (name) =>
    configs.entities[name]?.components.some(
      (component) => component.name === ComponentName.CRAFTER,
    ),
);

export function Economy() {
  const [snapshot, setSnapshot] = useState<EconomySnapshot | null>(null);
  const isOpen = usePanelsOpen();
  const isCovered = usePanelsCovered();
  const [activeTab, setActiveTab] = useState<NeedName | null>(null);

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

  const categories = snapshot.needs.map((need) => need.name);
  const active =
    activeTab && categories.includes(activeTab) ? activeTab : categories[0];
  const need = snapshot.needs.find((need) => need.name === active);
  const isContent = snapshot.mood === Mood.HAPPY;

  const renderItem = (entry: Entry, i: number) => {
    const locked = entry.tier > snapshot.tier;
    const hidden = locked && !!need?.consumed;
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
        {snapshot.needs.map(({ name, met }) => (
          <button
            key={name}
            onClick={() => setActiveTab(name)}
            className={`flex-1 px-3 py-1.5 rounded-md text-sm capitalize transition-colors ${
              name === active
                ? "bg-white/20 text-white"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            {name}
            {!met && <span className="ml-1 text-amber-400">•</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {need?.groups
          .filter((group) => group.items.length)
          .map((group) => (
            <div key={group.name}>
              <p className="flex justify-between text-xs mb-1 text-white/70">
                <span>{groups[group.name]}</span>
                {need.consumed && (
                  <span
                    className={
                      !group.required
                        ? "text-white/30"
                        : group.met
                          ? "text-green-400"
                          : "text-amber-400"
                    }
                  >
                    {!group.required
                      ? "Not needed yet"
                      : `${group.stocked} of ${group.needed}`}
                  </span>
                )}
              </p>
              <ul className="grid grid-cols-[repeat(9,max-content)] gap-1">
                {group.items.map((entry, i) => renderItem(entry, i))}
              </ul>
            </div>
          ))}
      </div>

      {need?.consumed && (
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
