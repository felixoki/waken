import { useEffect, useState } from "react";
import { MenuOverlay } from "./MenuOverlay";
import { useEscape } from "./escape";

export function JoinRequest() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => window.desktop?.steam.watch(() => setOpen(true)), []);

  const stay = () => {
    window.desktop?.steam.decline();
    setClosing(true);
  };

  useEscape(open && !closing, stay);

  if (!open) return null;

  return (
    <MenuOverlay
      closing={closing}
      onClose={stay}
      onExited={() => {
        setOpen(false);
        setClosing(false);
      }}
    >
      <div className="flex flex-col items-center justify-center h-full gap-2">
        <p className="text-white text-xl pb-4">
          Join your friend's world? You'll leave this one.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="text-white/60 text-xl hover:text-white transition-colors py-2"
        >
          Join
        </button>
        <button
          onClick={stay}
          className="text-white/60 text-xl hover:text-white transition-colors py-2"
        >
          Stay
        </button>
      </div>
    </MenuOverlay>
  );
}
