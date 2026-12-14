import { app, BrowserWindow, ipcMain } from "electron";
import type { Client } from "steamworks.js";
import type { callback } from "steamworks.js/client";

type Steam = Omit<Client, "init" | "runCallbacks">;
type Lobby = Awaited<ReturnType<Steam["matchmaking"]["createLobby"]>>;

const DEV_APP_ID = 480;
const FRIENDS_ONLY = 1;
const WORLD = "world";
const JOIN_REQUESTED = 8 as callback.SteamCallback.GameLobbyJoinRequested;
const LOBBY_ID = /^\d{1,20}$/;

let client: Steam | null = null;
let lobby: Lobby | null = null;
let pending: bigint | null = null;

const parse = (value: unknown): bigint | null =>
  typeof value === "string" && LOBBY_ID.test(value) ? BigInt(value) : null;

const leave = () => {
  lobby?.leave();
  lobby = null;
};

export const steam = {
  async start(): Promise<void> {
    try {
      const steamworks = await import("steamworks.js");
      client = steamworks.init(app.isPackaged ? undefined : DEV_APP_ID);
      client.callback.register(JOIN_REQUESTED, ({ lobby_steam_id }) =>
        steam.request(lobby_steam_id),
      );
    } catch (error) {
      console.error("Steam is not available:", error);
    }
  },

  launch(argv: string[]): void {
    const index = argv.indexOf("+connect_lobby");
    const id = index < 0 ? null : parse(argv[index + 1]);
    if (id !== null) pending = id;
  },

  request(id: bigint): void {
    pending = id;
    for (const window of BrowserWindow.getAllWindows())
      window.webContents.send("steam:request");
  },

  async join(): Promise<string | null> {
    if (!client || pending === null) {
      leave();
      return null;
    }

    const id = pending;
    pending = null;
    leave();

    try {
      lobby = await client.matchmaking.joinLobby(id);
    } catch (error) {
      console.error("Steam lobby join failed:", error);
      return null;
    }

    const world = lobby.getData(WORLD);
    if (world) return world;

    leave();
    return null;
  },

  async enter(world: string, members: number): Promise<void> {
    if (!client || lobby?.getData(WORLD) === world) return;

    leave();

    try {
      lobby = await client.matchmaking.createLobby(FRIENDS_ONLY, members);
      lobby.setData(WORLD, world);
    } catch (error) {
      console.error("Steam lobby failed:", error);
    }
  },

  register(): void {
    ipcMain.handle("steam:ticket", async (_event, identity: unknown) => {
      if (!client || typeof identity !== "string") return null;

      try {
        const ticket = await client.auth.getAuthTicketForWebApi(identity);
        return ticket.getBytes().toString("hex");
      } catch (error) {
        console.error("Steam ticket failed:", error);
        return null;
      }
    });

    ipcMain.handle("steam:join", () => steam.join());

    ipcMain.handle(
      "steam:enter",
      (_event, world: unknown, members: unknown) => {
        if (typeof world !== "string" || typeof members !== "number") return;
        return steam.enter(world, members);
      },
    );

    ipcMain.on("steam:decline", () => {
      pending = null;
    });

    if (app.isPackaged) return;

    ipcMain.on("steam:simulate", (_event, id: unknown) => {
      const lobby = parse(id);
      if (lobby !== null) steam.request(lobby);
    });
  },
};
