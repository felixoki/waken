/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LOBBY_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  desktop?: {
    steam: {
      ticket: (identity: string) => Promise<string | null>;
    };
    fullscreen: {
      get: () => Promise<boolean>;
      set: (next: boolean) => void;
      watch: (listener: (fullscreen: boolean) => void) => void;
    };
  };
  dev?: (name: string, ...args: (string | number)[]) => void;
}
