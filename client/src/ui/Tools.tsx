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
      <div className="flex mb-3 bg-black/20 rounded-lg p-0.5 gap-0.5">
        {tabs.map((name, i) => (
          <button
            key={name}
            onClick={() => setActive(i)}
            className={`flex-1 px-3 py-1.5 rounded-md text-sm transition-colors ${
              i === active
                ? "bg-white/20 text-white"
                : "text-white/40 hover:text-white/60"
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
