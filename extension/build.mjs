import { build } from "esbuild";

const shared = {
  bundle: true,
  minify: false,
  sourcemap: true,
  target: ["chrome114"],
  format: "iife",
  logLevel: "info",
  jsx: "automatic",
};

await Promise.all([
  build({
    ...shared,
    entryPoints: ["extension/src/popup.tsx"],
    outfile: "extension/src/popup.js",
  }),
  build({
    ...shared,
    entryPoints: ["extension/src/content-script.tsx"],
    outfile: "extension/src/content-script.js",
  }),
]);
