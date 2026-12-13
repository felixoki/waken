import { useEffect, useState } from "react";
import Phaser from "phaser";
import { ChannelName, Event } from "@server/types";
import { HOTBAR_SIZE, VERSION } from "@server/globals";
import { ArrowLeft } from "lucide-react";
import EventBus from "../game/EventBus";
import { loadVolume } from "../game/managers/Sound";
import { MenuOverlay } from "./MenuOverlay";
import { useEscape } from "./escape";
import { useSaved } from "./saved";
import { quit } from "./quit";
import { perf, usePerf } from "./perf";
import { fullscreen, useFullscreen } from "./fullscreen";
import { Binding, Bindings, bindings } from "../game/handlers/bindings";

type Row = { action: string } & ({ binding: Binding } | { key: string });

const groups = (current: Bindings): { title: string; rows: Row[] }[] => [
  {
    title: "Movement",
    rows: [
      { action: "Forward", binding: Binding.UP },
      { action: "Backward", binding: Binding.DOWN },
      { action: "Left", binding: Binding.LEFT },
      { action: "Right", binding: Binding.RIGHT },
      { action: "Run", binding: Binding.RUN },
      { action: "Jump", binding: Binding.JUMP },
      { action: "Roll", binding: Binding.ROLL },
    ],
  },
  {
    title: "Hotbar",
    rows: [
      { action: "Previous slot", binding: Binding.PREV },
      { action: "Next slot", binding: Binding.NEXT },
      { action: "Select slot", key: `1–${HOTBAR_SIZE} / Click` },
      { action: "Cycle slots", key: "Wheel" },
    ],
  },
  {
    title: "Actions",
    rows: [
      { action: "Attack / interact", key: "LMB" },
      { action: "Demolish", key: "RMB" },
      { action: "Aim", key: "Mouse" },
      { action: "Inventory", binding: Binding.INVENTORY },
      { action: "Move stack to chest", key: "Double-click" },
      {
        action: "Reel in fish",
        key: `${bindings.label(current[Binding.LEFT])} / ${bindings.label(current[Binding.RIGHT])}`,
      },
      { action: "Menu", key: "Esc" },
    ],
  },
];

const channels = [
  { channel: ChannelName.MASTER, label: "Master" },
  { channel: ChannelName.MUSIC, label: "Music" },
  { channel: ChannelName.AMBIENCE, label: "Ambience" },
  { channel: ChannelName.SFX, label: "Effects" },
];

const credits = [
  {
    title: "Assets by",
    entries: [
      {
        name: "Ngan Nguyen",
        source: "@ngannguyen17 on Fiverr",
        href: "https://www.fiverr.com/ngannguyen17",
      },
      {
        name: "CraftPix.net",
        source: "2D Game Assets Store & Free",
        href: "https://craftpix.net",
      },
    ],
  },
  {
    title: "Music by",
    entries: [
      {
        name: "Discount Dylan",
        source: "Spotify",
        href: "https://open.spotify.com/intl-de/artist/0bJC8fwPbZ4C51vXgH6pD5",
      },
      {
        name: "Sweet Village",
        source: "16Pixel, CC BY-SA 4.0",
        href: "https://opengameart.org/content/village-game-ost",
      },
    ],
  },
  {
    title: "Voices by",
    entries: [
      {
        name: "Sky Rae",
        source: "Dying Voices by Galacti-Chron, CC BY 3.0",
        href: "https://opengameart.org/content/dying-voices-female-rpg",
      },
    ],
  },
  {
    title: "Sound effects by",
    entries: [
      {
        name: "JC Sounds – Fantasy SFX Pack Vol 1, Nature Ambient Pack Vol 1, Woodland Music Pack Vol 1",
        source: "JC Sounds, CC BY 4.0",
        href: "https://www.patreon.com/jcsounds",
      },
      {
        name: "Animals Sound Effects Audio Package",
        source: "Aligned Games",
      },
      {
        name: "Crowd Ambience",
        source: "Gravity Sound",
        href: "https://gravity-sound.itch.io/crowd-ambience",
      },
      { name: "RPGSounds", source: "Kenney.nl", href: "https://kenney.nl" },
      {
        name: "CoMiGo",
        source: "Bleeps and Bloops, CC0",
        href: "https://comigo.itch.io/bleeps-n-bloops",
      },
      {
        name: "ViBo Projects",
        source: "Bee, CC BY 3.0",
        href: "https://opengameart.org/users/imadeit",
      },
      {
        name: "lentikula",
        source: "Healing and Druid Spell Impacts, Sci-Fi Weapon Shots, CC0",
        href: "https://lentikula.itch.io/healing-spell-impacts",
      },
      {
        name: "Little Robot Sound Factory",
        source: "Fantasy Sound Effects Library, CC BY 3.0",
        href: "https://opengameart.org/content/fantasy-sound-effects-library",
      },
      {
        name: "qubodup",
        source: "Squeaky rat, CC0",
        href: "https://opengameart.org/content/squeaky-rat",
      },
      {
        name: "Michel Baradari",
        source: "Water splashes, free with credit",
        href: "https://opengameart.org/content/water-splashes",
      },
      {
        name: "dave.des",
        source: "Large wings flap, CC0",
        href: "https://freesound.org/s/127197/",
      },
      {
        name: "CelesteVidal",
        source: "freesound.org, freesound_community from Pixabay",
        href: "https://freesound.org/people/CelesteVidal/sounds/501064/",
      },
      {
        name: "pegonthetrack",
        source: "Universal Sound Effects",
        href: "https://linktr.ee/pegonthetrack",
      },
      {
        name: "ELVGames",
        source: "Universal Sound Effects",
        href: "https://linktr.ee/elvgames",
      },
    ],
  },
];

function Keycap({ label, dim }: { label: string; dim?: boolean }) {
  return (
    <kbd
      className={`inline-flex shrink-0 whitespace-nowrap items-center justify-center min-w-8 px-2.5 h-8 bg-linear-to-b from-neutral-600 to-neutral-700 rounded text-sm font-mono border border-neutral-800 shadow-[0_3px_0_0_#1a1a1a,0_4px_4px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.06)] ${dim ? "text-white/40 cursor-not-allowed" : "text-white/80"}`}
    >
      {label}
    </kbd>
  );
}

const Saved = () => {
  const ago = useSaved();

  return (
    <span className="mt-4 text-white/30 text-base">
      {ago === null
        ? "Saves automatically"
        : ago < 5
          ? "Saved just now"
          : ago < 60
            ? `Saved ${ago} s ago`
            : `Saved ${Math.floor(ago / 60)} min ago`}
    </span>
  );
};

export type View = "controls" | "settings" | "credits";

export function MenuViews({ view }: { view: View }) {
  const [volume, setVolume] = useState(loadVolume);
  const [keys, setKeys] = useState(bindings.load);
  const [capturing, setCapturing] = useState<Binding | null>(null);
  const showPerf = usePerf();
  const isFullscreen = useFullscreen();

  const apply = (next: Bindings) => {
    bindings.save(next);
    setKeys(next);
    EventBus.emit(Event.BINDINGS_SET, next);
  };

  useEffect(() => {
    if (!capturing) return;

    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC)
        return setCapturing(null);
      if (!bindings.bindable(e.keyCode)) return;

      apply(bindings.assign(keys, capturing, e.keyCode));
      setCapturing(null);
    };

    window.addEventListener("keydown", onKey, true);

    return () => window.removeEventListener("keydown", onKey, true);
  }, [capturing, keys]);

  return (
    <>
      {view === "controls" && (
        <div className="flex flex-col items-center justify-center h-full gap-2">
          <div className="flex gap-12">
            {groups(keys).map(({ title, rows }) => (
              <div key={title} className="flex flex-col gap-2 w-80">
                <h2 className="text-white/40 text-base mb-1">{title}</h2>
                {rows.map((row) => (
                  <div
                    key={row.action}
                    className="flex items-center justify-between gap-4"
                  >
                    <span
                      className={`text-base whitespace-nowrap ${"binding" in row ? "text-white/50" : "text-white/30"}`}
                    >
                      {row.action}
                    </span>
                    {"binding" in row ? (
                      <button
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setCapturing(row.binding);
                        }}
                      >
                        <Keycap
                          label={
                            capturing === row.binding
                              ? "…"
                              : bindings.label(keys[row.binding])
                          }
                        />
                      </button>
                    ) : (
                      <Keycap label={row.key} dim />
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              setCapturing(null);
              apply(bindings.defaults());
            }}
            className="mt-8 px-4 py-2 bg-white/10 rounded-md text-white/60 hover:text-white hover:bg-white/15 transition-colors text-base"
          >
            Reset to defaults
          </button>
        </div>
      )}

      {view === "settings" && (
        <div className="flex flex-col items-center justify-center h-full gap-4">
          {channels.map(({ channel, label }) => (
            <label
              key={channel}
              className="flex items-center justify-between w-72"
            >
              <span className="text-white/50 text-base">{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume[channel] * 100)}
                onChange={(e) => {
                  const value = Number(e.target.value) / 100;
                  const next = { ...volume, [channel]: value };
                  localStorage.setItem("volume", JSON.stringify(next));
                  setVolume(next);
                  EventBus.emit(Event.VOLUME_SET, { channel, value });
                }}
                className="w-40 accent-white/60"
              />
            </label>
          ))}
          {fullscreen.available && (
            <label className="flex items-center justify-between w-72 mt-4">
              <span className="text-white/50 text-base">Fullscreen (F11)</span>
              <input
                type="checkbox"
                checked={isFullscreen}
                onChange={(e) => fullscreen.set(e.target.checked)}
                className="w-4 h-4 accent-white/60"
              />
            </label>
          )}
          <label
            className={`flex items-center justify-between w-72 ${fullscreen.available ? "" : "mt-4"}`}
          >
            <span className="text-white/50 text-base">
              Show performance stats
            </span>
            <input
              type="checkbox"
              checked={showPerf}
              onChange={(e) => perf.set(e.target.checked)}
              className="w-4 h-4 accent-white/60"
            />
          </label>
          <span className="absolute bottom-6 text-white/30 text-sm">
            v{VERSION}
          </span>
        </div>
      )}

      {view === "credits" && (
        <div className="flex flex-col items-center justify-center h-full gap-8">
          {credits.map(({ title, entries }) => (
            <div key={title} className="flex flex-col items-center gap-2">
              <h2 className="text-white/40 text-base mb-1">{title}</h2>
              {entries.map(({ name, source, href }) => (
                <div key={name} className="text-center">
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-white/60 text-base hover:text-white transition-colors"
                    >
                      {name}
                    </a>
                  ) : (
                    <span className="text-white/60 text-base">{name}</span>
                  )}
                  {source && (
                    <span className="text-white/30 text-sm"> — {source}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function Settings() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    const toggle = () => setOpen((prev) => !prev);

    EventBus.on(Event.MENU_TOGGLE, toggle);

    return () => {
      EventBus.off(Event.MENU_TOGGLE, toggle);
    };
  }, []);

  const close = () => setClosing(true);

  useEscape(open && !closing, close);

  if (!open) return null;

  return (
    <MenuOverlay
      closing={closing}
      onClose={close}
      onExited={() => {
        setOpen(false);
        setClosing(false);
        setView(null);
      }}
    >
      {view && (
        <button
          onClick={() => setView(null)}
          className="absolute top-4 left-4 flex items-center gap-1.5 px-4 py-2 bg-white/10 rounded-md text-white/60 hover:text-white hover:bg-white/15 transition-colors text-base"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      )}

      {!view && (
        <div className="flex flex-col items-center justify-center h-full gap-2">
          <button
            onClick={close}
            className="text-white/60 text-xl hover:text-white transition-colors py-2"
          >
            Resume
          </button>
          <button
            onClick={() => setView("controls")}
            className="text-white/60 text-xl hover:text-white transition-colors py-2"
          >
            Controls
          </button>
          <button
            onClick={() => setView("settings")}
            className="text-white/60 text-xl hover:text-white transition-colors py-2"
          >
            Settings
          </button>
          <button
            onClick={() => setView("credits")}
            className="text-white/60 text-xl hover:text-white transition-colors py-2"
          >
            Credits
          </button>
          <button
            onClick={() => window.location.reload()}
            className="text-white/60 text-xl hover:text-white transition-colors py-2"
          >
            Main menu
          </button>
          {quit.available && (
            <button
              onClick={quit.desktop}
              className="text-white/60 text-xl hover:text-white transition-colors py-2"
            >
              Quit to desktop
            </button>
          )}
          <Saved />
        </div>
      )}

      {view && <MenuViews view={view} />}
    </MenuOverlay>
  );
}
