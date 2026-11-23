import { useEffect, useRef, useState } from "react";
import SocketManager from "../game/managers/Socket";
import { tryCatch } from "@server/utils/tryCatch";
import { VERSION, WORLD_FULL, WORLD_NAME_MAX } from "@server/globals";
import { MenuOverlay } from "./MenuOverlay";
import { useMenuAmbience } from "./useMenuAmbience";
import { GlassTitle } from "./GlassTitle";
import { disconnect } from "./disconnect";
import { escape, useEscape } from "./escape";
import { MenuViews, View } from "./Settings";
import { quit } from "./quit";

const LOBBY_URL = (
  import.meta.env.VITE_LOBBY_URL || "http://localhost:3100"
).replace(/\/$/, "");

const PROTOCOL = LOBBY_URL.startsWith("https") ? "https" : "http";

const NO_WEBGL = "Waken needs WebGL. Update your graphics drivers.";

const canvas = document.createElement("canvas");
const WEBGL = !!(
  canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
);

const HEADERS = {
  "Content-Type": "application/json",
  "X-Waken-Version": VERSION,
};

const refused = async (response: Response, fallback: string) => {
  const body = await tryCatch<{ error?: string; server?: string }>(
    response.json(),
  );

  if (response.status === 426)
    return `Update required: you have ${VERSION}, the server runs ${body.data?.server ?? "another version"}`;

  return body.data?.error ?? fallback;
};

const getPlayerId = (): string => {
  let playerId = localStorage.getItem("playerId");

  if (!playerId) {
    playerId = crypto.randomUUID();
    localStorage.setItem("playerId", playerId);
  }

  return playerId;
};

type World = {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
};

type Modal = "new" | "join" | null;
type Closing = "new" | "join" | "worlds" | null;

export function Menu({ ready }: { ready: () => void }) {
  const [playerId] = useState(getPlayerId());
  const [worlds, setWorlds] = useState<World[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [world, setWorld] = useState("");
  const [joinId, setJoinId] = useState("");
  const [showWorlds, setShowWorlds] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [closing, setClosing] = useState<Closing>(null);
  const [starting, setStarting] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [confirming, setConfirming] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [faded, setFaded] = useState(false);
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState(WEBGL ? disconnect.hint : NO_WEBGL);
  const [panel, setPanel] = useState<View | null>(null);
  const [panelClosing, setPanelClosing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useMenuAmbience(played);

  useEffect(() => {
    if (faded && connected) ready();
  }, [faded, connected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") escape.close();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const fail = (message: string) => {
    setError(message);
    setLoading(false);
    setStarting(false);
    setStartingId(null);
    setPlaying(false);
    setPlayed(false);
    setFaded(false);
  };

  const openModal = (m: Modal) => {
    setNotice("");
    setError("");
    setModal(m);
  };

  const closeModal = () => {
    setClosing(modal as Closing);
  };

  const closeWorlds = () => {
    setClosing("worlds");
  };

  const openPanel = (view: View) => {
    setNotice("");
    setPanel(view);
  };

  const closePanel = () => setPanelClosing(true);

  useEscape(!!modal && !closing && !starting, closeModal);
  useEscape(showWorlds && !closing && !starting, closeWorlds);
  useEscape(!!panel && !panelClosing, closePanel);
  useEscape(!!editing || !!confirming, () => {
    setEditing(null);
    setConfirming(null);
  });

  const overlay = !!modal || showWorlds || !!panel;

  const create = async () => {
    if (!WEBGL) return setError(NO_WEBGL);

    if (!world.trim()) {
      setError("Enter a world name");
      return;
    }

    setLoading(true);
    setStarting(true);
    setError("");

    const result = await tryCatch(
      fetch(`${LOBBY_URL}/worlds`, {
        method: "POST",
        headers: HEADERS,
        body: JSON.stringify({ playerId, name: world.trim() }),
      }),
    );

    if (result.error) return fail("Can't reach the lobby");

    if (!result.data.ok)
      return fail(await refused(result.data, "Failed to create world"));

    const dataResult = await tryCatch(result.data.json());

    if (dataResult.error) return fail("Failed to parse response");

    connect(dataResult.data.host, dataResult.data.port);
  };

  const load = async () => {
    setNotice("");
    setLoading(true);
    setError("");

    const result = await tryCatch(
      fetch(`${LOBBY_URL}/worlds?playerId=${encodeURIComponent(playerId)}`, {
        headers: HEADERS,
      }),
    );

    if (result.error) return fail("Can't reach the lobby");

    if (!result.data.ok)
      return fail(await refused(result.data, "Failed to load worlds"));

    const dataResult = await tryCatch(result.data.json());

    if (dataResult.error) return fail("Failed to parse response");

    setWorlds(dataResult.data);
    setShowWorlds(true);
    setLoading(false);
    setError("");
  };

  const start = async (worldId: string) => {
    if (!WEBGL) return setError(NO_WEBGL);

    setLoading(true);
    setStarting(true);
    setStartingId(worldId);
    setEditing(null);
    setConfirming(null);
    setError("");

    const result = await tryCatch(
      fetch(`${LOBBY_URL}/worlds/${worldId}/start`, {
        method: "POST",
        headers: HEADERS,
      }),
    );

    if (result.error) return fail("Can't reach the lobby");

    if (!result.data.ok)
      return fail(await refused(result.data, "Failed to start world"));

    const dataResult = await tryCatch(result.data.json());

    if (dataResult.error) return fail("Failed to parse response");

    connect(dataResult.data.host, dataResult.data.port);
  };

  const rename = async () => {
    if (!editing) return;

    const name = editing.name.trim();
    if (!name) return setError("Enter a world name");

    const current = worlds.find((w) => w.id === editing.id);
    if (current?.name === name) return setEditing(null);

    const result = await tryCatch(
      fetch(`${LOBBY_URL}/worlds/${editing.id}`, {
        method: "PATCH",
        headers: HEADERS,
        body: JSON.stringify({ playerId, name }),
      }),
    );

    if (result.error) return setError("Can't reach the lobby");
    if (!result.data.ok)
      return setError(await refused(result.data, "Failed to rename world"));

    setWorlds((prev) =>
      prev.map((w) => (w.id === editing.id ? { ...w, name } : w)),
    );
    setEditing(null);
    setError("");
  };

  const remove = async (worldId: string) => {
    if (confirming !== worldId) return setConfirming(worldId);

    setConfirming(null);

    const result = await tryCatch(
      fetch(
        `${LOBBY_URL}/worlds/${worldId}?playerId=${encodeURIComponent(playerId)}`,
        { method: "DELETE", headers: HEADERS },
      ),
    );

    if (result.error) return setError("Can't reach the lobby");
    if (!result.data.ok)
      return setError(await refused(result.data, "Failed to remove world"));

    setWorlds((prev) => prev.filter((w) => w.id !== worldId));
    setError("");
  };

  const join = async () => {
    if (!WEBGL) return setError(NO_WEBGL);

    if (!joinId.trim()) {
      setError("Enter a world ID");
      return;
    }

    setLoading(true);
    setStarting(true);
    setError("");

    const result = await tryCatch(
      fetch(`${LOBBY_URL}/worlds/${joinId.trim()}/join`, {
        method: "POST",
        headers: HEADERS,
        body: JSON.stringify({ playerId }),
      }),
    );

    if (result.error) return fail("Can't reach the lobby");

    if (!result.data.ok)
      return fail(
        await refused(result.data, "Failed to join world"),
      );

    const dataResult = await tryCatch(result.data.json());

    if (dataResult.error) return fail("Failed to parse response");

    connect(dataResult.data.host, dataResult.data.port);
  };

  const connect = (host: string, port: number) => {
    const worldUrl = `${PROTOCOL}://${host}:${port}`;
    SocketManager.init(worldUrl);

    const settle = () => {
      clearTimeout(timeout);
      SocketManager.off("connect", onConnect);
      SocketManager.off("connect_error", onError);
    };

    const abort = (message: string) => {
      settle();
      SocketManager.disconnect();
      fail(message);
    };

    const onConnect = () => {
      settle();
      setConnected(true);
    };

    const onError = (error: Error) =>
      abort(
        error.message === WORLD_FULL
          ? WORLD_FULL
          : "Couldn't reach the world server",
      );

    const timeout = setTimeout(() => abort("Connection timed out"), 10000);

    SocketManager.on("connect", onConnect);
    SocketManager.on("connect_error", onError);
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-black">
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-0 animate-[fade-in_3s_ease-in-out_1.5s_forwards]"
        src="./assets/videos/mountains.mp4"
      />
      {starting && (
        <>
          <video
            autoPlay
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
            style={{ opacity: playing ? 1 : 0 }}
            src="./assets/videos/mountains_start.mp4"
            onPlaying={() => setPlaying(true)}
            onEnded={() => setPlayed(true)}
            onError={() => setPlayed(true)}
          />
          <div
            className="absolute inset-0 cursor-pointer"
            onClick={() => setPlayed(true)}
          >
            <p
              className={`absolute bottom-8 right-8 text-white/40 text-sm tracking-widest transition-opacity duration-1000 ${
                playing && !played ? "opacity-100" : "opacity-0"
              }`}
            >
              Click to skip
            </p>
          </div>
          <div
            className="absolute inset-0 bg-gray-900 pointer-events-none transition-opacity duration-1000"
            style={{ opacity: played ? 1 : 0 }}
            onTransitionEnd={(e) => {
              if (e.propertyName !== "opacity") return;
              if (played) setFaded(true);
            }}
          />
        </>
      )}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${starting ? "opacity-0 pointer-events-none" : ""}`}
      >
        <div className="absolute inset-0 bg-black/30" />
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-200 ${overlay ? "opacity-0!" : ""}`}
        >
          <GlassTitle
            video={videoRef}
            active={!overlay && !starting}
            className="animate-[fade-in-dream_3s_ease-out_forwards] opacity-0"
          />
          <p className="text-white/50 text-lg tracking-widest mt-4 animate-[fade-in_2.5s_ease-out_2.25s_forwards] opacity-0">
            by Discount Games
          </p>
        </div>
        <div className="opacity-0 animate-[fade-in_1.5s_ease-out_3s_forwards]">
          {notice && !overlay && (
            <p className="absolute bottom-32 inset-x-0 text-center text-white/50 text-sm tracking-wide">
              {notice}
            </p>
          )}
          <div
            className={`absolute top-6 right-8 flex gap-6 transition-opacity duration-200 ${overlay ? "opacity-0 pointer-events-none" : "opacity-100"}`}
          >
            <button
              onClick={() => openPanel("controls")}
              className="text-white/50 text-lg hover:text-white transition-colors"
            >
              Controls
            </button>
            <button
              onClick={() => openPanel("settings")}
              className="text-white/50 text-lg hover:text-white transition-colors"
            >
              Settings
            </button>
            <button
              onClick={() => openPanel("credits")}
              className="text-white/50 text-lg hover:text-white transition-colors"
            >
              Credits
            </button>
            {quit.available && (
              <button
                onClick={quit.desktop}
                className="text-white/50 text-lg hover:text-white transition-colors"
              >
                Quit
              </button>
            )}
          </div>
          <div
            className={`absolute bottom-0 inset-x-0 flex gap-4 px-8 pb-8 transition-opacity duration-200 ${overlay ? "opacity-0 pointer-events-none" : "opacity-100"}`}
          >
            <button
              onClick={() => openModal("new")}
              className="flex-1 py-6 text-white text-xl font-semibold rounded-xl bg-black/40 hover:bg-black/60 transition-colors"
            >
              New game
            </button>
            <button
              onClick={() => openModal("join")}
              className="flex-1 py-6 text-white text-xl font-semibold rounded-xl bg-black/40 hover:bg-black/60 transition-colors"
            >
              Join
            </button>
            <button
              onClick={load}
              disabled={loading}
              className="flex-1 py-6 text-white text-xl font-semibold rounded-xl bg-black/40 hover:bg-black/60 transition-colors disabled:opacity-50"
            >
              {loading ? "Loading..." : "Load"}
            </button>
          </div>
        </div>

        {panel && (
          <MenuOverlay
            closing={panelClosing}
            onClose={closePanel}
            onExited={() => {
              setPanel(null);
              setPanelClosing(false);
            }}
          >
            <MenuViews view={panel} />
          </MenuOverlay>
        )}

        {showWorlds && (
          <MenuOverlay
            closing={closing === "worlds"}
            onClose={closeWorlds}
            onExited={() => {
              setShowWorlds(false);
              setClosing(null);
              setError("");
            }}
          >
            <div className="flex flex-col h-full px-16 py-16">
              <h2 className="text-white text-3xl font-semibold mb-8">
                Load game
              </h2>
              {worlds.length === 0 ? (
                <p className="text-white/40">No worlds found.</p>
              ) : (
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-white border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-white/40 text-sm text-left">
                        <th className="pb-4 px-4 font-normal">Name</th>
                        <th className="pb-4 px-4 font-normal">Created</th>
                        <th className="pb-4 px-4 font-normal text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {worlds.map((w) => (
                        <tr
                          key={w.id}
                          className="border-b border-white/5 hover:bg-white/5"
                        >
                          <td className="py-4 px-4 text-lg">
                            {editing?.id === w.id ? (
                              <input
                                type="text"
                                value={editing.name}
                                maxLength={WORLD_NAME_MAX}
                                onChange={(e) =>
                                  setEditing({ id: w.id, name: e.target.value })
                                }
                                onKeyDown={(e) => e.key === "Enter" && rename()}
                                onBlur={() => setEditing(null)}
                                autoFocus
                                className="w-full rounded-lg bg-white/10 px-3 py-1 text-white outline-none focus:bg-white/15"
                              />
                            ) : (
                              w.name
                            )}
                          </td>
                          <td className="py-4 px-4 text-white/50">
                            {new Date(w.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex gap-4 justify-end">
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(w.id);
                                  setError("World ID copied!");
                                  setTimeout(() => setError(""), 2000);
                                }}
                                className="text-white/40 hover:text-white/70 transition-colors"
                              >
                                Copy ID
                              </button>
                              {w.owner_id === playerId && (
                                <button
                                  onClick={() => {
                                    setConfirming(null);
                                    setEditing({ id: w.id, name: w.name });
                                  }}
                                  disabled={loading}
                                  className="text-white/40 hover:text-white/70 disabled:opacity-50 transition-colors"
                                >
                                  Rename
                                </button>
                              )}
                              <button
                                onClick={() => remove(w.id)}
                                onBlur={() =>
                                  setConfirming((id) => (id === w.id ? null : id))
                                }
                                disabled={loading}
                                className={`${
                                  confirming === w.id
                                    ? "text-red-300 hover:text-red-200"
                                    : "text-white/40 hover:text-white/70"
                                } disabled:opacity-50 transition-colors`}
                              >
                                {confirming === w.id
                                  ? "Sure?"
                                  : w.owner_id === playerId
                                    ? "Delete"
                                    : "Leave"}
                              </button>
                              <button
                                onClick={() => start(w.id)}
                                disabled={loading}
                                className="rounded-xl bg-white/15 px-6 py-2 hover:bg-white/25 disabled:opacity-50 transition-colors"
                              >
                                {startingId === w.id ? "Starting..." : "Play"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {error && <p className="text-white/50 mt-4 text-sm">{error}</p>}
            </div>
          </MenuOverlay>
        )}

        {modal === "new" && (
          <MenuOverlay
            closing={closing === "new"}
            onClose={closeModal}
            onExited={() => {
              setModal(null);
              setClosing(null);
              setError("");
              setWorld("");
            }}
          >
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-4 w-full max-w-xl px-8">
                <h2 className="text-white text-3xl font-semibold mb-4">
                  New game
                </h2>
                <div className="flex gap-3 w-full">
                  <input
                    type="text"
                    placeholder="World name"
                    maxLength={WORLD_NAME_MAX}
                    value={world}
                    onChange={(e) => setWorld(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && create()}
                    autoFocus
                    className="flex-1 rounded-xl bg-white/10 px-5 py-4 text-white placeholder:text-white/25 outline-none focus:bg-white/15 transition-colors text-lg"
                    disabled={loading}
                  />
                  <button
                    onClick={create}
                    disabled={loading || !world.trim()}
                    className="rounded-xl bg-white/15 px-8 py-4 text-white hover:bg-white/25 disabled:opacity-40 transition-colors text-lg whitespace-nowrap"
                  >
                    {loading ? "Creating..." : "Create"}
                  </button>
                </div>
                {error && (
                  <p className="text-red-400 text-sm self-start">{error}</p>
                )}
              </div>
            </div>
          </MenuOverlay>
        )}

        {modal === "join" && (
          <MenuOverlay
            closing={closing === "join"}
            onClose={closeModal}
            onExited={() => {
              setModal(null);
              setClosing(null);
              setError("");
              setJoinId("");
            }}
          >
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-4 w-full max-w-xl px-8">
                <h2 className="text-white text-3xl font-semibold mb-4">
                  Join Game
                </h2>
                <div className="flex gap-3 w-full">
                  <input
                    type="text"
                    placeholder="World ID"
                    value={joinId}
                    onChange={(e) => setJoinId(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && join()}
                    autoFocus
                    className="flex-1 rounded-xl bg-white/10 px-5 py-4 text-white placeholder:text-white/25 outline-none focus:bg-white/15 transition-colors text-lg"
                    disabled={loading}
                  />
                  <button
                    onClick={join}
                    disabled={loading || !joinId.trim()}
                    className="rounded-xl bg-white/15 px-8 py-4 text-white hover:bg-white/25 disabled:opacity-40 transition-colors text-lg whitespace-nowrap"
                  >
                    {loading ? "Joining..." : "Join"}
                  </button>
                </div>
                {error && (
                  <p className="text-red-400 text-sm self-start">{error}</p>
                )}
              </div>
            </div>
          </MenuOverlay>
        )}
      </div>
    </div>
  );
}
