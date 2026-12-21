import { useEffect, useRef, useState } from "react";
import { Lock, X } from "lucide-react";
import {
  ComponentName,
  EntityName,
  EconomySnapshot,
  Event,
  Recipe,
} from "@server/types";
import { configs } from "@server/configs";
import EventBus from "../game/EventBus";
import { Item } from "./Item";
import { Split } from "./Split";
import { MAX_CRAFT } from "@server/globals";
import { panels, useCover } from "./panels";

interface CrafterData {
  entityId?: string;
  entityName: EntityName;
}

interface Picking {
  recipe: Recipe;
  total: number;
  x: number;
  y: number;
}

export function Crafter() {
  const [data, setData] = useState<CrafterData | null>(null);
  const [store, setStore] = useState<Record<string, number>>({});
  const [tier, setTier] = useState(1);
  const [activeTab, setActiveTab] = useState(1);
  const [picking, setPicking] = useState<Picking | null>(null);
  const dataRef = useRef<CrafterData | null>(null);

  useCover("crafter", !!data);

  useEffect(() => {
    const open = (payload: CrafterData) => {
      if (!panels.isOpen()) EventBus.emit(Event.UI_TOGGLE);
      dataRef.current = payload;
      setData(payload);
      setActiveTab(1);
      setPicking(null);
    };

    const sync = (snapshot: Record<string, number>) => {
      setStore(snapshot);
    };

    const update = (snapshot: EconomySnapshot) => {
      setTier(snapshot.tier);
    };

    const end = (entityId: string) => {
      if (dataRef.current?.entityId && dataRef.current.entityId === entityId) {
        dataRef.current = null;
        setData(null);
        setPicking(null);
      }
    };

    const toggle = () => {
      dataRef.current = null;
      setData(null);
      setPicking(null);
    };

    EventBus.on(Event.CRAFTER_OPEN, open);
    EventBus.on(Event.STORE_SYNC, sync);
    EventBus.on(Event.ECONOMY_UPDATE, update);
    EventBus.on(Event.ENTITY_DIALOGUE_END, end);
    EventBus.on(Event.UI_TOGGLE, toggle);

    return () => {
      EventBus.off(Event.CRAFTER_OPEN, open);
      EventBus.off(Event.STORE_SYNC, sync);
      EventBus.off(Event.ECONOMY_UPDATE, update);
      EventBus.off(Event.ENTITY_DIALOGUE_END, end);
      EventBus.off(Event.UI_TOGGLE, toggle);
    };
  }, []);

  if (!data) return null;

  const entityDef = configs.entities[data.entityName];
  const crafter = entityDef?.components.find(
    (c) => c.name === ComponentName.CRAFTER,
  );

  const recipes: Recipe[] =
    crafter?.name === ComponentName.CRAFTER ? crafter.config.recipes : [];

  const maxTier = Math.max(
    1,
    tier,
    ...recipes.map((r) => r.tier),
  );

  const affordable = (ingredients: Recipe["ingredients"]): number =>
    ingredients.reduce(
      (n, ing) => Math.min(n, Math.floor((store[ing.item] ?? 0) / ing.quantity)),
      MAX_CRAFT,
    );

  const craft = (recipe: Recipe, count: number) => {
    if (!data) return;

    EventBus.emit(Event.CRAFTER_CRAFT, {
      crafter: data.entityName,
      output: recipe.output,
      recipe: recipes.indexOf(recipe),
      entityId: data.entityId,
      count,
    });
  };

  const tabs = Array.from({ length: maxTier }, (_, i) => i + 1);

  const listed = recipes.filter((r) => r.tier === activeTab);
  const sections = recipes.some((r) => configs.meaty.has(r.output))
    ? [
        {
          label: "Meat",
          recipes: listed.filter((r) => configs.meaty.has(r.output)),
        },
        {
          label: "Vegetarian",
          recipes: listed.filter((r) => !configs.meaty.has(r.output)),
        },
      ].filter((section) => section.recipes.length)
    : [{ label: null, recipes: listed }];

  const displayName =
    entityDef?.metadata?.displayName ?? data.entityName;

  return (
    <div className="bg-black/25 rounded-lg p-4 self-start min-w-72">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-white">{displayName}</h3>
        <button
          className="text-white/40 hover:text-white transition-colors"
          onClick={() => {
            dataRef.current = null;
            setData(null);
            setPicking(null);
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex mb-3 bg-black/20 rounded-lg p-0.5 gap-0.5">
        {tabs.map((t) => {
          const locked = t > tier;
          const active = activeTab === t;
          return (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm whitespace-nowrap transition-colors ${
                active
                  ? "bg-white/20 text-white"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              {locked && <Lock size={12} className="opacity-60" />}
              <span>Tier {t}</span>
            </button>
          );
        })}
      </div>

      {sections.map((section) => (
        <div key={section.label ?? "all"} className="mb-2 last:mb-0">
          {section.label && (
            <p className="text-xs mb-1 text-white/50">{section.label}</p>
          )}
          <ul className="flex flex-wrap gap-1">
            {section.recipes.map((recipe) => {
              const locked = recipe.tier > tier;
              const max = locked ? 0 : affordable(recipe.ingredients);
              return (
                <Item
                  key={recipes.indexOf(recipe)}
                  name={recipe.output}
                  quantity={recipe.quantity}
                  recipe={recipe.ingredients}
                  stock={store}
                  interactive={max > 0}
                  disabled={max < 1}
                  onClick={
                    max > 0
                      ? (e) => craft(recipe, e.shiftKey ? max : 1)
                      : undefined
                  }
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setPicking({
                      recipe,
                      total: max,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                />
              );
            })}
          </ul>
        </div>
      ))}
      {listed.length === 0 && (
        <p className="text-white/50 text-sm">No recipes at this tier</p>
      )}
      {picking && (
        <Split
          name={picking.recipe.output}
          total={picking.total}
          x={picking.x}
          y={picking.y}
          onConfirm={(count) => {
            craft(picking.recipe, count);
            setPicking(null);
          }}
          onCancel={() => setPicking(null)}
        />
      )}
    </div>
  );
}
