import {
  DialogueChoice,
  DialogueEffect,
  DialogueEffectName,
  DialogueResponse,
} from "@server/types/dialogue";
import { useEffect, useState } from "react";
import EventBus from "../game/EventBus";
import { Event } from "@server/types";
import { useEscape } from "./escape";
import { replies } from "./replies";

export const Dialogue = () => {
  const [data, setData] = useState<DialogueResponse | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handlers: Record<DialogueEffectName, (effect: DialogueEffect) => void> =
    {
      [DialogueEffectName.CONVERSATION_END]: () => {
        if (data?.entityId)
          EventBus.emit(Event.ENTITY_DIALOGUE_END, data.entityId);
        setIsOpen(false);
        setData(null);
      },
      [DialogueEffectName.ITEM_HAND_OVER]: () => {
        if (data?.entityId)
          EventBus.emit(Event.ITEM_HAND_OVER, { entityId: data.entityId });
      },
      [DialogueEffectName.CRAFTER_OPEN]: (effect: DialogueEffect) => {
        if (data?.entityId)
          EventBus.emit(Event.ENTITY_DIALOGUE_END, data.entityId);
        if (effect.params) EventBus.emit(Event.CRAFTER_OPEN, effect.params);
      },
      [DialogueEffectName.IMPROVEMENTS_OPEN]: () => {
        if (data?.entityId)
          EventBus.emit(Event.ENTITY_DIALOGUE_END, data.entityId);
        EventBus.emit(Event.IMPROVEMENTS_OPEN, data?.entityId);
      },
      [DialogueEffectName.FISH_WEIGH]: (effect: DialogueEffect) => {
        if (data?.entityId)
          EventBus.emit(Event.FISHING_WEIGH, {
            entityId: data.entityId,
            ...effect.params,
          });
      },
    };

  const choose = (choice: DialogueChoice) => {
    choice.effects?.forEach((effect) => {
      const handler = handlers[effect.name];
      if (handler) handler(effect);
    });

    if (choice.next) {
      EventBus.emit(Event.ENTITY_DIALOGUE_CHOICE, {
        entityId: data?.entityId,
        nodeId: choice.next,
      });
    }
  };

  useEffect(() => {
    const handler = (response: DialogueResponse) => {
      setData(response);
      setIsOpen(true);
    };

    EventBus.on(Event.ENTITY_DIALOGUE_START, handler);

    return () => {
      EventBus.off(Event.ENTITY_DIALOGUE_START, handler);
    };
  }, []);

  useEffect(() => {
    const handler = (entityId?: string) => {
      if (!entityId || data?.entityId === entityId) {
        setIsOpen(false);
        setData(null);
      }
    };

    EventBus.on(Event.ENTITY_DIALOGUE_END, handler);

    return () => {
      EventBus.off(Event.ENTITY_DIALOGUE_END, handler);
    };
  }, [data]);

  useEffect(() => {
    if (!isOpen || !data) return;

    const handler = (e: KeyboardEvent) => {
      const digit = /^Digit([1-9])$/.exec(e.code);
      if (!digit && e.code !== "Enter" && e.code !== "NumpadEnter") return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.target instanceof HTMLTextAreaElement) return;

      if (digit) replies.handle(e);
      if (e.repeat || data.canChoose === false) return;

      const choice = data.choices[digit ? Number(digit[1]) - 1 : 0];
      if (!choice) return;

      e.preventDefault();
      choose(choice);
    };

    window.addEventListener("keydown", handler);

    return () => {
      window.removeEventListener("keydown", handler);
    };
  }, [isOpen, data]);

  useEscape(isOpen && !!data, () => {
    if (data?.entityId) EventBus.emit(Event.ENTITY_DIALOGUE_END, data.entityId);
    setIsOpen(false);
    setData(null);
  });

  if (!isOpen || !data) return null;

  return (
    <div className="fixed bottom-1/5 left-1/2 transform -translate-x-1/2 flex flex-col gap-8 rounded-lg w-175 bg-black/25 p-4">
      <div className="flex flex-col gap-2">
        {data.speaker && (
          <p className="text-white/60 text-sm uppercase tracking-wide">
            {data.speaker}
          </p>
        )}
        <p className="text-white text-lg">{data.text as string}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {data.canChoose === false && (
          <li className="text-white/60 text-sm">The party leader answers.</li>
        )}
        {data.choices.map((choice, i) => (
          <li key={i}>
            <button
              className="rounded bg-black/25 px-3 py-2 text-white text-lg hover:bg-black/50 disabled:opacity-50 disabled:hover:bg-black/25"
              disabled={data.canChoose === false}
              onClick={() => choose(choice)}
            >
              <span className="text-white/40 mr-2">{i + 1}.</span>
              {choice.text as string}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
