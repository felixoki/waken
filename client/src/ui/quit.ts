export const quit = {
  available: navigator.userAgent.includes("Electron"),

  desktop(): void {
    window.close();
  },
};
