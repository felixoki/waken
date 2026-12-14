import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("desktop", {
  steam: {
    ticket: (identity: string) => ipcRenderer.invoke("steam:ticket", identity),
    join: () => ipcRenderer.invoke("steam:join"),
    enter: (world: string, members: number) =>
      ipcRenderer.invoke("steam:enter", world, members),
    decline: () => ipcRenderer.send("steam:decline"),
    simulate: (lobby: string) => ipcRenderer.send("steam:simulate", lobby),
    watch: (listener: () => void) => {
      const handler = () => listener();
      ipcRenderer.on("steam:request", handler);
      return () => {
        ipcRenderer.off("steam:request", handler);
      };
    },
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
