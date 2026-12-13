import { app, BrowserWindow, ipcMain } from "electron";
import fs from "fs";
import path from "path";

const file = () => path.join(app.getPath("userData"), "window.json");

const load = (): boolean => {
  try {
    const stored: unknown = JSON.parse(fs.readFileSync(file(), "utf8"));
    if (stored && typeof stored === "object" && "fullscreen" in stored)
      return stored.fullscreen === true;
  } catch {
    return app.isPackaged;
  }

  return app.isPackaged;
};

const save = (fullscreen: boolean) => {
  try {
    fs.writeFileSync(file(), JSON.stringify({ fullscreen }));
  } catch (error) {
    console.error("Saving the window state failed:", error);
  }
};

export const screen = {
  load,

  register(): void {
    ipcMain.handle(
      "fullscreen:get",
      (event) =>
        BrowserWindow.fromWebContents(event.sender)?.isFullScreen() ?? false,
    );
    ipcMain.on("fullscreen:set", (event, next: unknown) =>
      BrowserWindow.fromWebContents(event.sender)?.setFullScreen(next === true),
    );
  },

  watch(window: BrowserWindow): void {
    let closing = false;

    const changed = (fullscreen: boolean) => {
      if (closing || window.isDestroyed()) return;

      save(fullscreen);
      window.webContents.send("fullscreen:changed", fullscreen);
    };

    window.on("close", () => {
      closing = true;
    });
    window.on("enter-full-screen", () => changed(true));
    window.on("leave-full-screen", () => changed(false));

    window.webContents.on("before-input-event", (event, input) => {
      if (input.type !== "keyDown" || input.key !== "F11") return;

      event.preventDefault();
      if (!input.isAutoRepeat) window.setFullScreen(!window.isFullScreen());
    });
  },
};
