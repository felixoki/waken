import { useEffect, useState } from "react";
import EventBus from "../game/EventBus";
import { Effect, EffectName, Event } from "@server/types";
import { configs } from "@server/configs";

function useNow(active: boolean, interval = 100) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [active, interval]);
  return now;
}

interface TrackedEffect extends Effect {
  appliedAt: number;
}

export function Effects() {
  const [effects, setEffects] = useState<Map<EffectName, TrackedEffect>>(new Map());
  const [hovered, setHovered] = useState<EffectName | null>(null);
  const now = useNow(effects.size > 0);

  useEffect(() => {
    const onApply = (effect: Effect) => {
      setEffects((prev) => {
        const existing = prev.get(effect.name);
        const appliedAt =
          existing &&
          existing.expiresAt === effect.expiresAt &&
          existing.held === effect.held
            ? existing.appliedAt
            : Date.now();
        return new Map(prev).set(effect.name, { ...effect, appliedAt });
      });
    };

    const onRemove = (name: EffectName) => {
      setEffects((prev) => {
        const next = new Map(prev);
        next.delete(name);
        return next;
      });
    };

    EventBus.on(Event.EFFECT_APPLY, onApply);
    EventBus.on(Event.EFFECT_REMOVE, onRemove);

    return () => {
      EventBus.off(Event.EFFECT_APPLY, onApply);
      EventBus.off(Event.EFFECT_REMOVE, onRemove);
    };
  }, []);

  const active = [...effects.values()].filter((e) => e.held || e.expiresAt > now);
  if (!active.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {active.map((effect) => {
        const remaining = effect.held
          ? null
          : Math.ceil((effect.expiresAt - now) / 1000);
        const { displayName, description } =
          configs.effects[effect.name].metadata;
        return (
          <div
            key={effect.name}
            className="relative flex items-center gap-3 bg-black/60 backdrop-blur-sm rounded-md px-3 py-2 text-base text-white font-mono border border-white/10"
            onMouseEnter={() => setHovered(effect.name)}
            onMouseLeave={() => setHovered(null)}
          >
            <span className="font-semibold">{displayName}</span>
            {remaining !== null && (
              <span className="text-white/60">{remaining}s</span>
            )}
            {hovered === effect.name && (
              <div className="absolute bottom-full left-0 mb-1 z-50 w-60 bg-black/80 text-gray-300 text-sm font-sans rounded-lg p-3 pointer-events-none">
                {description}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
