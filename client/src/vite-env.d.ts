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
      join: () => Promise<string | null>;
      enter: (world: string, members: number) => Promise<void>;
      decline: () => void;
      simulate: (lobby: string) => void;
      watch: (listener: () => void) => () => void;
    };
    fullscreen: {
      get: () => Promise<boolean>;
      set: (next: boolean) => void;
      watch: (listener: (fullscreen: boolean) => void) => void;
    };
  };
  dev?: (name: string, ...args: (string | number)[]) => void;
}
