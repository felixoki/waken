import { app, ipcMain } from "electron";
import type { Client } from "steamworks.js";

const DEV_APP_ID = 480;

let client: Omit<Client, "init" | "runCallbacks"> | null = null;

export const steam = {
  async start(): Promise<void> {
    try {
      const steamworks = await import("steamworks.js");
      client = steamworks.init(app.isPackaged ? undefined : DEV_APP_ID);
    } catch (error) {
      console.error("Steam is not available:", error);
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
  },
};
