import { useRef, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { ComponentName, EntityName, SpellName } from "@server/types";
import { SpellConfig } from "@server/types/spells";
import { Ingredient } from "@server/types/crafter";
import { configs } from "@server/configs";
import { levels } from "@server/configs/levels";
import { Icon } from "./Icon";
import { useIsDragging, useSlotActions, type DragData } from "./Provider";
import { TILE_SIZE } from "@server/globals";
import { scale, useScale } from "./scale";

const reaches = (unlock: number): string | undefined => {
  for (const level of levels) {
    if (level.requires === unlock) return level.map;
    const biome = level.biomes?.find((b) => b.requires === unlock);
    if (biome) return biome.biome;
  }
};

interface Props {
  name: EntityName | SpellName | null;
  title?: string;
  quantity?: number;
  bar?: number;
  barMax?: number;
  barLabel?: string;
  soul?: EntityName | null;
  weight?: number;
  hideWeight?: boolean;
  interactive?: boolean;
  disabled?: boolean;
  active?: boolean;
  hint?: string;
  recipe?: Ingredient[];
  stock?: Record<string, number>;
  dragId?: string;
  dropId?: string;
  dragData?: DragData;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onDoubleClick?: () => void;
}

export function Item({
  name,
  title,
  quantity,
  bar,
  barMax = 100,
  barLabel,
  soul,
  weight,
  hideWeight = false,
  interactive = false,
  disabled = false,
  active = false,
  hint,
  recipe,
  stock,
  dragId,
  dropId,
  dragData,
  onClick,
  onContextMenu,
  onDoubleClick,
}: Props) {
  useScale();
  const [hovered, setHovered] = useState(false);
  const [above, setAbove] = useState(true);
  const [alignRight, setAlignRight] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const globalDragging = useIsDragging();
  const slot = useSlotActions();

  const click = (e: React.MouseEvent) => {
    if (slot.holding) {
      if (dropId) slot.place(dropId);
      else slot.cancel();
      return;
    }

    if (e.shiftKey && dragData && quantity && quantity > 1 && ref.current) {
      slot.split(dragData, quantity, ref.current.getBoundingClientRect());
      return;
    }

    onClick?.(e);
  };

  const doubleClick = (e: React.MouseEvent) => {
    if (slot.holding || e.shiftKey) return;

    onDoubleClick?.();
  };

  const contextMenu = (e: React.MouseEvent) => {
    if (slot.holding) {
      e.preventDefault();
      slot.cancel();
      return;
    }

    if (interactive) onContextMenu?.(e);
  };

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: dragId ?? "",
    data: dragData,
    disabled: !dragId || !name,
  });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: dropId ?? "",
    disabled: !dropId,
  });

  const config =
    configs.entities[name as EntityName] ||
    configs.spells[name as SpellName] ||
    null;

  const displayName = title || config?.metadata?.displayName || name || "";
  const description = config?.metadata?.description;
  const baseWeight = (config?.metadata as { weight?: number } | undefined)
    ?.weight;
  const shownWeight = hideWeight ? undefined : (weight ?? baseWeight);

  const baseClass =
    "relative flex items-center justify-center rounded-lg text-xs aspect-square overflow-hidden transition-colors";

  const stateClass = disabled
    ? "bg-gray-200 opacity-50 cursor-not-allowed"
    : active
      ? "bg-gray-200 border-2 border-blue-600"
      : isOver
        ? "bg-gray-200 ring-2 ring-blue-400"
        : "bg-gray-200";

  const handleMouseEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setAbove(rect.top > scale.rem(9.375));
      setAlignRight(rect.left + scale.rem(15) > window.innerWidth);
    }
    setHovered(true);
  };

  const mergeRefs = (el: HTMLLIElement | null) => {
    (ref as React.MutableRefObject<HTMLLIElement | null>).current = el;
    setDragRef(el);
    setDropRef(el);
  };

  return (
    <li
      ref={mergeRefs}
      className={`relative ${isDragging ? "opacity-30" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setHovered(false)}
      {...attributes}
      {...listeners}
    >
      <button
        className={`${baseClass} ${stateClass}`}
        style={{ width: TILE_SIZE * scale.pixels(4) }}
        disabled={disabled && !interactive}
        onClick={disabled ? undefined : click}
        onDoubleClick={disabled ? undefined : doubleClick}
        onContextMenu={contextMenu}
      >
        {config?.metadata?.icon ? (
          <Icon icon={config.metadata.icon} />
        ) : (
          displayName
        )}
        {quantity !== undefined &&
          quantity > 0 &&
          bar === undefined &&
          !isDragging && (
            <span className="absolute bottom-1 right-1">{quantity}</span>
          )}
        {bar !== undefined &&
          (() => {
            const fill = Math.min(Math.max(bar, 0), barMax) / barMax;
            const barColor =
              fill > 0.5
                ? "bg-green-500"
                : fill > 0.2
                  ? "bg-yellow-400"
                  : "bg-red-500";
            return (
              <div className="absolute right-1.5 top-1.5 bottom-1.5 w-1.5 rounded-full bg-black/30 overflow-hidden">
                <div
                  className={`${barColor} absolute bottom-0 left-0 right-0 rounded-full transition-all`}
                  style={{ height: `${fill * 100}%` }}
                />
              </div>
            );
          })()}
      </button>

      {hovered && name && !globalDragging && (
        <div
          className={`absolute ${above ? "bottom-full mb-1" : "top-full mt-1"} ${alignRight ? "right-0" : "left-0"} z-50 w-60 bg-black/80 text-white text-sm rounded-lg p-3 pointer-events-none`}
        >
          <div className="flex items-center gap-2 mb-1">
            {config?.metadata?.icon && (
              <div className="rounded overflow-hidden">
                <Icon icon={config.metadata.icon} zoom={2} />
              </div>
            )}
            <p className="font-semibold leading-tight text-white">
              {displayName}
            </p>
          </div>
          {description && <p className="text-gray-300 mt-1">{description}</p>}
          {hint && <p className="text-white mt-1">{hint}</p>}
          {(() => {
            const entity = configs.entities[name as EntityName];
            const comp = entity?.components.find(
              (c) => c.name === ComponentName.CONSUMABLE,
            );
            if (!comp || comp.name !== ComponentName.CONSUMABLE) return null;
            const { effect, restore, unlock, wake, slots } = comp.config;
            if (
              !effect &&
              !restore?.health &&
              !restore?.mana &&
              unlock === undefined &&
              !wake &&
              !slots
            )
              return null;
            return (
              <div className="mt-2 flex flex-col gap-1 text-xs">
                {effect && (
                  <div className="flex justify-between">
                    <span className="text-white/50">Effect</span>
                    <span className="text-white capitalize">{effect}</span>
                  </div>
                )}
                {unlock !== undefined && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-white/50">Dreams reach</span>
                      <span className="text-white capitalize">
                        {reaches(unlock) ?? "Deeper"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/50">Drink</span>
                      <span className="text-white">In the party lobby</span>
                    </div>
                  </>
                )}
                {wake && (
                  <div className="flex justify-between">
                    <span className="text-white/50">Effect</span>
                    <span className="text-white">Wake up, keep your items</span>
                  </div>
                )}
                {slots && (
                  <div className="flex justify-between">
                    <span className="text-white/50">Inventory</span>
                    <span className="text-white">+{slots} slots</span>
                  </div>
                )}
                {restore?.health && (
                  <div className="flex justify-between">
                    <span className="text-white/50">Restore health</span>
                    <span className="text-white">+{restore.health}</span>
                  </div>
                )}
                {restore?.mana && (
                  <div className="flex justify-between">
                    <span className="text-white/50">Restore mana</span>
                    <span className="text-white">+{restore.mana}</span>
                  </div>
                )}
              </div>
            );
          })()}
          {(() => {
            const modifier = configs.entities[name as EntityName]?.modifier;
            if (!modifier) return null;

            const rows: { label: string; value: string }[] = [];
            const { multipliers, regen, max, bonus, immunities, resist, taken } =
              modifier;

            const percent = (value: number) =>
              `${value >= 0 ? "+" : ""}${Math.round(value * 100)}%`;

            if (multipliers?.damage)
              rows.push({ label: "Damage", value: percent(multipliers.damage - 1) });
            if (multipliers?.crit)
              rows.push({ label: "Crit damage", value: percent(multipliers.crit - 1) });
            if (multipliers?.defense)
              rows.push({ label: "Defense", value: percent(1 - multipliers.defense) });
            if (multipliers?.speed)
              rows.push({ label: "Speed", value: percent(multipliers.speed - 1) });
            if (regen?.health)
              rows.push({ label: "Health regen", value: `+${regen.health}/s` });
            if (regen?.mana)
              rows.push({ label: "Mana regen", value: `+${regen.mana}/s` });
            if (max?.health)
              rows.push({ label: "Max health", value: `${max.health}` });
            if (max?.mana)
              rows.push({ label: "Max mana", value: `${max.mana}` });
            if (bonus?.health)
              rows.push({ label: "Health", value: `+${bonus.health}` });
            if (bonus?.mana)
              rows.push({ label: "Mana", value: `+${bonus.mana}` });
            if (multipliers?.healthRegen)
              rows.push({
                label: "Health regen",
                value: percent(multipliers.healthRegen - 1),
              });
            if (multipliers?.manaRegen)
              rows.push({
                label: "Mana regen",
                value: percent(multipliers.manaRegen - 1),
              });
            if (bonus?.crit)
              rows.push({ label: "Crit chance", value: percent(bonus.crit) });
            if (modifier.depth)
              rows.push({ label: "Dream depth", value: `+${modifier.depth}` });
            if (bonus?.reflect)
              rows.push({
                label: "Reflect damage",
                value: percent(bonus.reflect),
              });
            for (const name of immunities ?? [])
              rows.push({ label: `Resist ${name}`, value: "100%" });
            for (const [name, value] of Object.entries(resist ?? {}))
              rows.push({ label: `Resist ${name}`, value: percent(value) });
            for (const [type, value] of Object.entries(taken ?? {}))
              rows.push({
                label: `${value > 1 ? "Weak to" : "Resist"} ${type}`,
                value: percent(Math.abs(value - 1)),
              });

            if (!rows.length) return null;

            return (
              <div className="mt-2 flex flex-col gap-1 text-xs">
                {rows.map((row, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-white/50">{row.label}</span>
                    <span className="text-white">{row.value}</span>
                  </div>
                ))}
              </div>
            );
          })()}
          {(() => {
            const bonuses = configs.entities[name as EntityName]?.bonuses;
            if (!bonuses?.length) return null;

            return (
              <div className="mt-2 flex flex-col gap-1 text-xs">
                {bonuses.flatMap((bonus, i) =>
                  bonus.effects.map(([effect, duration], j) => (
                    <div key={`${i}-${j}`} className="flex justify-between">
                      <span className="text-white/50 capitalize">
                        {bonus.spell ?? bonus.weapon}
                      </span>
                      <span className="text-white capitalize">
                        {effect} ({duration / 1000}s)
                      </span>
                    </div>
                  )),
                )}
              </div>
            );
          })()}
          {barLabel && (
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-white/50">Stock</span>
              <span className="text-white">{barLabel}</span>
            </div>
          )}
          {shownWeight !== undefined && (
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-white/50">Weight</span>
              <span className="text-white">
                {shownWeight.toFixed(2).replace(/\.?0+$/, "")} kg
              </span>
            </div>
          )}
          {soul && (
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-white/50">Soul</span>
              <span className="text-white capitalize">
                {configs.entities[soul]?.metadata?.displayName ?? soul}
              </span>
            </div>
          )}
          {configs.spells[name as SpellName] &&
            (() => {
              const spell = configs.spells[name as SpellName] as SpellConfig;
              return (
                <div className="mt-2 flex flex-col gap-1 text-xs">
                  {spell.damage.amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-white/50">Damage</span>
                      <span className="text-white">{spell.damage.amount}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-white/50">Mana</span>
                    <span className="text-white">{spell.mana}</span>
                  </div>
                  {spell.knockback > 0 && (
                    <div className="flex justify-between">
                      <span className="text-white/50">Knockback</span>
                      <span className="text-white">{spell.knockback}</span>
                    </div>
                  )}
                  {spell.range !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-white/50">Range</span>
                      <span className="text-white">{spell.range}</span>
                    </div>
                  )}
                </div>
              );
            })()}
          {recipe && recipe.length > 0 && (
            <div className="mt-2 flex flex-col gap-1.5">
              <span className="text-white font-medium text-sm">Recipe</span>
              {recipe.map((ing, i) => {
                const ingConfig = configs.entities[ing.item];
                const isSoul = !!ingConfig?.components.some(
                  (c) => c.name === ComponentName.CAPTURABLE,
                );
                const baseName = ingConfig?.metadata?.displayName || ing.item;
                const ingName = isSoul ? `Soul of ${baseName}` : baseName;
                const ingIcon = isSoul
                  ? configs.entities[EntityName.SOULSTONE]?.metadata?.icon
                  : ingConfig?.metadata?.icon;
                return (
                  <div key={i} className="flex items-center gap-1.5">
                    {ingIcon && (
                      <div className="relative shrink-0">
                        <Icon icon={ingIcon} zoom={1.5} />
                        <span className="absolute -bottom-1 -right-1 bg-black/80 text-white leading-none rounded px-0.5 text-[0.625rem]">
                          {ing.quantity}
                        </span>
                      </div>
                    )}
                    <span className="text-gray-300">{ingName}</span>
                    {stock && (
                      <span className="ml-auto pl-3 tabular-nums text-xs">
                        <span
                          className={
                            (stock[ing.item] ?? 0) < ing.quantity
                              ? "text-red-400"
                              : "text-white"
                          }
                        >
                          {stock[ing.item] ?? 0}
                        </span>
                        <span className="text-white/50"> / {ing.quantity}</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
