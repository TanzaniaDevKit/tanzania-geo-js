import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  target: "es2021",
  platform: "neutral",
  dts: true,
  clean: true,
  sourcemap: false,
  minify: false,
});
