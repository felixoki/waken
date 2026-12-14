import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      external: ["steamworks.js"],
      output: {
        entryFileNames: "[name].cjs",
      },
    },
  },
});
