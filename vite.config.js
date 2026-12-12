import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath } from "node:url";

// viteSingleFile inlines all JS/CSS into dist/index.html so the built app
// runs from a double-clicked file:// URL — no server needed.
// "@plcsim" is the PLCSIM git submodule (vendor/PLCSIM/src): its editors
// and engine are imported from there and bundled into the same file.
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
  resolve: { alias: { "@plcsim": fileURLToPath(new URL("./vendor/PLCSIM/src", import.meta.url)) } },
  test: { exclude: ["**/node_modules/**", "vendor/**"] },
});
