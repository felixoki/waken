import type { ForgeConfig } from "@electron-forge/shared-types";
import { VitePlugin } from "@electron-forge/plugin-vite";
import { MakerSquirrel } from "@electron-forge/maker-squirrel";
import { MakerDMG } from "@electron-forge/maker-dmg";
import { MakerZIP } from "@electron-forge/maker-zip";
import { cpSync } from "fs";
import path from "path";

const config: ForgeConfig = {
  packagerConfig: {
    name: "Waken",
    icon: "./public/assets/images/icon",
    asar: { unpack: "**/node_modules/steamworks.js/**" },
  },
  hooks: {
    packageAfterCopy: async (_config, buildPath) => {
      const source = path.dirname(require.resolve("steamworks.js/package.json"));
      cpSync(source, path.join(buildPath, "node_modules", "steamworks.js"), {
        recursive: true,
      });
    },
  },
  makers: [
    new MakerSquirrel({
      name: "Waken",
      setupIcon: "./public/assets/images/icon.ico",
    }),
    new MakerDMG({ name: "Waken", icon: "./public/assets/images/icon.icns" }),
    new MakerZIP({}, ["darwin", "win32"]),
  ],
  plugins: [
    new VitePlugin({
      build: [
        {
          entry: "src/app/main.ts",
          config: "vite.main.config.ts",
          target: "main",
        },
        {
          entry: "src/app/preload.ts",
          config: "vite.preload.config.ts",
          target: "preload",
        },
      ],
      renderer: [
        {
          name: "main_window",
          config: "vite.config.ts",
        },
      ],
    }),
  ],
};

export default config;
