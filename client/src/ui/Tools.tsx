import { useState } from "react";
import { SpellBook } from "./SpellBook";
import { Seeds } from "./Seeds";
import { Build } from "./Build";
import { usePanelsOpen } from "./panels";

const tabs = ["Spellbook", "Seeds", "Build"] as const;

export function Tools() {
  const [active, setActive] = useState(0);
  const isOpen = usePanelsOpen();

  return (
    <div className={`bg-black/25 rounded-lg p-4 ${isOpen ? "" : "hidden"}`}>
      <div className="flex gap-4 mb-2">
        {tabs.map((name, i) => (
          <button
            key={name}
            onClick={() => setActive(i)}
            className={`transition-colors ${
              i === active ? "text-white" : "text-white/40 hover:text-white/70"
            }`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={active === 0 ? "" : "hidden"}>
        <SpellBook />
      </div>
      <div className={active === 1 ? "" : "hidden"}>
        <Seeds />
      </div>
      <div className={active === 2 ? "" : "hidden"}>
        <Build />
      </div>
    </div>
  );
}
