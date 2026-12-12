// The build of the studio into fixed names, so the binary embeds a known list of files
// (design 10, decision 8): the page, one script, one style sheet and the compiler's worker.
// `pnpm studio` runs it and adds the compiler's module beside them.
import { defineConfig } from "vite";

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  logLevel: "silent",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rolldownOptions: { output: { entryFileNames: "studio.js", assetFileNames: "studio[extname]", codeSplitting: false } },
  },
  worker: { format: "es", rolldownOptions: { output: { entryFileNames: "worker.js", codeSplitting: false } } },
});
