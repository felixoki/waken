import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("desktop", {
  steam: {
    ticket: (identity: string) => ipcRenderer.invoke("steam:ticket", identity),
  },
  fullscreen: {
    get: () => ipcRenderer.invoke("fullscreen:get"),
    set: (next: boolean) => ipcRenderer.send("fullscreen:set", next),
    watch: (listener: (fullscreen: boolean) => void) => {
      ipcRenderer.on("fullscreen:changed", (_event, fullscreen: boolean) =>
        listener(fullscreen),
      );
    },
  },
});
