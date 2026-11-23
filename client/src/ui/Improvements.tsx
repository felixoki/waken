import { useEffect, useRef, useState } from "react";
import { Check, Lock, X } from "lucide-react";
import { EconomySnapshot, Event, ImprovementName } from "@server/types";
import { configs } from "@server/configs";
import { TierUpgrade } from "@server/configs/tiers";
import EventBus from "../game/EventBus";
import { Item } from "./Item";
import { panels, useCover } from "./panels";

export function Improvements() {
  const [isOpen, setIsOpen] = useState(false);
  const [store, setStore] = useState<Record<string, number>>({});
  const [tier, setTier] = useState(1);
  const [owned, setOwned] = useState<ImprovementName[]>([]);
  const [canUpgrade, setCanUpgrade] = useState(false);
  const [capacity, setCapacity] = useState(Infinity);

  const ref = useRef<string | undefined>(undefined);

  useCover("improvements", isOpen);

  useEffect(() => {
    const open = (entityId?: string) => {
      if (!panels.isOpen()) EventBus.emit(Event.UI_TOGGLE);
      ref.current = entityId;
      setIsOpen(true);
    };
    const close = () => setIsOpen(false);
    const end = (entityId: string) => {
      if (ref.current && ref.current === entityId) setIsOpen(false);
    };
    const sync = (snapshot: Record<string, number>) => setStore(snapshot);
    const update = (snapshot: EconomySnapshot) => {
      setTier(snapshot.tier);
      setOwned(snapshot.improvements);
      setCanUpgrade(snapshot.canUpgrade);
      setCapacity(snapshot.capacity);
    };

    EventBus.on(Event.IMPROVEMENTS_OPEN, open);
    EventBus.on(Event.ENTITY_DIALOGUE_END, end);
    EventBus.on(Event.UI_TOGGLE, close);
    EventBus.on(Event.STORE_SYNC, sync);
    EventBus.on(Event.ECONOMY_UPDATE, update);

    return () => {
      EventBus.off(Event.IMPROVEMENTS_OPEN, open);
      EventBus.off(Event.ENTITY_DIALOGUE_END, end);
      EventBus.off(Event.UI_TOGGLE, close);
      EventBus.off(Event.STORE_SYNC, sync);
      EventBus.off(Event.ECONOMY_UPDATE, update);
    };
  }, []);

  if (!isOpen) return null;

  const entries = Object.entries(configs.improvements) as [
    ImprovementName,
    (typeof configs.improvements)[ImprovementName],
  ][];

  const upgrade: TierUpgrade | undefined = configs.tiers.find(
    (next) => next.tier === tier + 1,
  );
  const upgradeAffordable =
    !!upgrade &&
    canUpgrade &&
    upgrade.requirements.every(
      (req) => (store[req.item] ?? 0) >= req.quantity,
    );
  const overCapacity =
    !!upgrade && upgrade.requirements.some((req) => req.quantity > capacity);

  return (
    <div className="bg-black/25 rounded-lg p-4 self-start w-80">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-white">Improvements</h3>
        <button className="text-white/40 hover:text-white transition-colors" onClick={() => setIsOpen(false)}>
          <X size={16} />
        </button>
      </div>

      {upgrade && (
        <div className="flex flex-col gap-1.5 pb-3 mb-3 border-b border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-white text-sm">
              Village tier {upgrade.tier}
            </span>
            <button
              disabled={!upgradeAffordable}
              onClick={() => EventBus.emit(Event.ECONOMY_UPGRADE)}
              className="px-3 py-1 rounded bg-blue-600 text-white text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-500"
            >
              Upgrade
            </button>
          </div>
          {!canUpgrade && (
            <p className="text-white/50 text-xs">
              Every villager need must be stocked first
            </p>
          )}
          {overCapacity && (
            <p className="text-white/50 text-xs">
              The store holds {capacity} of each good. Build{" "}
              {configs.improvements[ImprovementName.STORAGE].displayName} first.
            </p>
          )}
          <ul className="flex flex-wrap gap-1">
            {upgrade.requirements.map((req, i) => (
              <Item
                key={i}
                name={req.item}
                quantity={req.quantity}
                disabled={(store[req.item] ?? 0) < req.quantity}
                hideWeight
              />
            ))}
          </ul>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {entries.map(([name, improvement]) => {
          const isOwned = owned.includes(name);
          const locked = improvement.tier > tier;
          const affordable = improvement.cost.every(
            (req) => (store[req.item] ?? 0) >= req.quantity,
          );

          return (
            <li key={name} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-white text-sm">
                  {improvement.displayName}
                </span>
                {isOwned ? (
                  <span className="flex items-center gap-1 text-xs text-green-400">
                    <Check size={12} /> Built
                  </span>
                ) : locked ? (
                  <span className="flex items-center gap-1 text-xs text-white/40">
                    <Lock size={12} /> Tier {improvement.tier}
                  </span>
                ) : (
                  <button
                    disabled={!affordable}
                    onClick={() =>
                      EventBus.emit(Event.ECONOMY_IMPROVE, { name })
                    }
                    className="px-3 py-1 rounded bg-blue-600 text-white text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-500"
                  >
                    Build
                  </button>
                )}
              </div>
              <p className="text-white/50 text-xs">{improvement.description}</p>
              {!isOwned && (
                <ul className="flex flex-wrap gap-1">
                  {improvement.cost.map((req, i) => (
                    <Item
                      key={i}
                      name={req.item}
                      quantity={req.quantity}
                      disabled={locked || (store[req.item] ?? 0) < req.quantity}
                      hideWeight
                    />
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
