import { useEffect, useRef, useState } from "react";
import {
  Action,
  ComponentConfig,
  ComponentName,
  ConsumableConfig,
  EntityName,
  Event,
  Item as ItemInterface,
  PartyStatus,
  SlotType,
  SlotZone,
  SoundName,
  SpellName,
} from "@server/types";
import EventBus from "../game/EventBus";
import { configs } from "@server/configs";
import { wasted } from "@server/utils/consumable";
import {
  INVENTORY_MAX_SIZE,
  INVENTORY_SIZE,
  MAX_HEALTH,
  MAX_MANA,
} from "@server/globals";
import { ContextMenu, ContextMenuAction } from "./ContextMenu";
import { useParty } from "./useParty";
import { useEscape } from "./escape";
import { panels, usePanelsOpen } from "./panels";
import { Item } from "./Item";
import { useSlotActions, type DragData } from "./Provider";

export function Inventory() {
  const [items, setItems] = useState<(ItemInterface | null)[]>(
    Array(INVENTORY_SIZE).fill(null),
  );
  const isOpen = usePanelsOpen();
  const [storageEntityId, setStorageEntityId] = useState<string | null>(null);
  const shownRef = useRef(false);
  const quietRef = useRef(false);
  const [menu, setMenu] = useState<{
    index: number;
    x: number;
    y: number;
  } | null>(null);
  const [known, setKnown] = useState<SpellName[]>([]);
  const { party, inRealm } = useParty();
  const vitals = useVitals();

  useEffect(() => {
    const add = (items: (ItemInterface | null)[]) => setItems(items);

    const sync = (spells: SpellName[]) => setKnown(spells);

    const learn = (spell: SpellName) =>
      setKnown((prev) => (prev.includes(spell) ? prev : [...prev, spell]));

    const onStorageOpen = (data: { entityId: string; quiet?: boolean }) => {
      quietRef.current = !!data.quiet;
      setStorageEntityId(data.entityId);
      if (!panels.isOpen()) EventBus.emit(Event.UI_TOGGLE);
    };

    const onStorageClose = () => {
      quietRef.current = false;
      setStorageEntityId(null);
    };

    EventBus.on(Event.INVENTORY_UPDATE, add);
    EventBus.on(Event.STORAGE_OPEN, onStorageOpen);
    EventBus.on(Event.STORAGE_CLOSE, onStorageClose);
    EventBus.on(Event.SPELLS_SYNC, sync);
    EventBus.on(Event.SPELLBOOK_SYNC, sync);
    EventBus.on(Event.SPELL_LEARN_CONFIRM, learn);

    return () => {
      EventBus.off(Event.INVENTORY_UPDATE, add);
      EventBus.off(Event.STORAGE_OPEN, onStorageOpen);
      EventBus.off(Event.STORAGE_CLOSE, onStorageClose);
      EventBus.off(Event.SPELLS_SYNC, sync);
      EventBus.off(Event.SPELLBOOK_SYNC, sync);
      EventBus.off(Event.SPELL_LEARN_CONFIRM, learn);
    };
  }, []);

  useEffect(() => {
    if (isOpen === shownRef.current) return;
    shownRef.current = isOpen;
    setMenu(null);

    if (!quietRef.current && !panels.isTransformed())
      EventBus.emit(
        Event.SOUND_PLAY,
        isOpen ? SoundName.INVENTORY_OPEN : SoundName.INVENTORY_CLOSE,
      );
  }, [isOpen]);

  useEscape(isOpen, () => EventBus.emit(Event.UI_TOGGLE));

  const slot = useSlotActions();

  if (!isOpen) return null;

  const item = menu !== null ? items[menu.index] : null;

  const canUnlock =
    !!party && party.status === PartyStatus.LOBBY && !inRealm;

  const actions: ContextMenuAction[] = item
    ? getActions(item.name, !!storageEntityId, item.soul, inRealm).map((action) => {
        const consumable = getConsumable(item.name);
        const reason =
          action !== Action.CONSUME
            ? undefined
            : consumable?.unlock !== undefined && !canUnlock
              ? "Only in bed, before a dream"
              : consumable?.wake && !inRealm
                ? "Only in a dream"
                : consumable?.slots && items.length >= INVENTORY_MAX_SIZE
                  ? "Your pack can't get any bigger"
                  : consumable && wasted(consumable, vitals)
                    ? "Nothing to restore"
                    : undefined;
        const gated = reason !== undefined;

        const spell = action === Action.LEARN ? getSpell(item.name) : null;
        const learned = spell !== null && known.includes(spell);

        return {
          label: action,
          disabled: gated || learned,
          title: gated
            ? reason
            : learned
              ? "Already known"
              : undefined,
          onClick: () => {
            if (gated || learned) return;

            if (action === Action.CONSUME)
              EventBus.emit(Event.ITEM_CONSUME, { name: item.name });

            if (spell)
              EventBus.emit(Event.SPELL_LEARN, {
                entityName: item.name,
                spell,
              });

            if (action === Action.DEPOSIT && storageEntityId)
              EventBus.emit(Event.SLOT_MOVE, {
                source: { zone: SlotZone.INVENTORY, index: menu!.index },
                target: {
                  zone: SlotZone.STORAGE,
                  index: -1,
                  entityId: storageEntityId,
                },
              });

            if (action === Action.SOLIDIFY)
              EventBus.emit(Event.ITEM_SOLIDIFY, { index: menu!.index });

            if (action === Action.DROP && item.quantity > 1) {
              const index = menu!.index;
              slot.split(
                { zone: SlotZone.INVENTORY, index, name: item.name, item },
                item.quantity,
                new DOMRect(menu!.x, menu!.y, 0, 0),
                (quantity) =>
                  EventBus.emit(Event.ITEM_DROP, { index, quantity }),
              );
            } else if (action === Action.DROP)
              EventBus.emit(Event.ITEM_DROP, { index: menu!.index });

            setMenu(null);
          },
        };
      })
    : [];

  return (
    <>
      <ul className="grid grid-cols-[repeat(8,max-content)] gap-1 mt-2">
        {items.map((item, i) => {
          const data: DragData | undefined = item
            ? { zone: SlotZone.INVENTORY, index: i, name: item.name, item }
            : undefined;
          return (
            <Item
              key={i}
              name={item?.name ?? null}
              quantity={item?.quantity}
              soul={item?.soul}
              weight={item?.weight}
              interactive
              dragId={item ? `inventory-${i}` : undefined}
              dropId={`inventory-${i}`}
              dragData={data}
              onDoubleClick={() => {
                if (!item || !storageEntityId) return;

                EventBus.emit(Event.SLOT_MOVE, {
                  source: { zone: SlotZone.INVENTORY, index: i },
                  target: {
                    zone: SlotZone.STORAGE,
                    index: -1,
                    entityId: storageEntityId,
                  },
                  type: SlotType.ENTITY,
                });
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                if (!item) return;
                const actions = getActions(
                  item.name,
                  !!storageEntityId,
                  item.soul,
                  inRealm,
                );
                if (actions.length === 0) return;
                setMenu({ index: i, x: e.clientX, y: e.clientY });
              }}
            />
          );
        })}
      </ul>
      <button
        onClick={() => EventBus.emit(Event.INVENTORY_SORT)}
        className="mt-2 text-sm text-white/50 hover:text-white transition-colors"
      >
        Sort
      </button>

      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          actions={actions}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}

function getActions(
  name: EntityName,
  storageOpen = false,
  soul?: EntityName | null,
  inRealm = false,
): Action[] {
  const def = configs.entities[name];
  if (!def) return [];

  const actions: Action[] = [];

  if (def.components.some((c) => c.name === ComponentName.CONSUMABLE))
    actions.push(Action.CONSUME);

  if (def.components.some((c) => c.name === ComponentName.LEARNABLE))
    actions.push(Action.LEARN);

  if (name === EntityName.SOULSTONE && soul && isSolidifiable(soul))
    actions.push(Action.SOLIDIFY);

  if (storageOpen) actions.push(Action.DEPOSIT);

  if (isDroppable(name) && !(inRealm && configs.relics.has(name)))
    actions.push(Action.DROP);

  return actions;
}

function isDroppable(name: EntityName): boolean {
  const pickable = configs.entities[name]?.components.find(
    (c): c is Extract<ComponentConfig, { name: ComponentName.PICKABLE }> =>
      c.name === ComponentName.PICKABLE,
  );
  if (!pickable) return false;

  return !pickable.config || pickable.config.item === name;
}

function isSolidifiable(soul: EntityName): boolean {
  const capturable = configs.entities[soul]?.components.find(
    (c): c is Extract<ComponentConfig, { name: ComponentName.CAPTURABLE }> =>
      c.name === ComponentName.CAPTURABLE,
  );
  return capturable?.config.solidifiable !== false;
}

function useVitals() {
  const [vitals, setVitals] = useState({
    health: MAX_HEALTH,
    maxHealth: MAX_HEALTH,
    mana: MAX_MANA,
    maxMana: MAX_MANA,
  });

  useEffect(() => {
    const track = (key: keyof typeof vitals) => (value: number) =>
      setVitals((prev) =>
        prev[key] === value ? prev : { ...prev, [key]: value },
      );

    const listeners = [
      [Event.PLAYER_HEALTH, track("health")],
      [Event.PLAYER_MAX_HEALTH, track("maxHealth")],
      [Event.PLAYER_MANA, track("mana")],
      [Event.PLAYER_MAX_MANA, track("maxMana")],
    ] as const;

    for (const [event, listener] of listeners) EventBus.on(event, listener);

    return () => {
      for (const [event, listener] of listeners) EventBus.off(event, listener);
    };
  }, []);

  return vitals;
}

function getConsumable(name: EntityName): ConsumableConfig | undefined {
  const comp = configs.entities[name]?.components.find(
    (c) => c.name === ComponentName.CONSUMABLE,
  );

  return comp?.name === ComponentName.CONSUMABLE ? comp.config : undefined;
}

function getSpell(name: EntityName): SpellName | null {
  const def = configs.entities[name];
  const learnable = def?.components.find(
    (c) => c.name === ComponentName.LEARNABLE,
  );

  if (learnable && learnable.name === ComponentName.LEARNABLE)
    return learnable.config.spell;

  return null;
}
