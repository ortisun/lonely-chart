import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { type Plugin, defineConfig } from "vite";

import { GOLDEN_MODULE, compileGoldenStories, goldenDocuments, goldenModule } from "./src/golden-stories.ts";
import { planFile } from "./src/plans-route.ts";

const repository = resolve(import.meta.dirname, "../..");

/**
 * Serve the plans of the repository at `/plans/<path>` while developing, such as
 * `/plans/examples/golden/osi-model/document.plan.json`. The rule of what may be served is
 * `planFile`; anything else answers 404.
 */
function plans(): Plugin {
  return {
    name: "lonely-chart-plans",
    configureServer(server) {
      server.middlewares.use("/plans/", async (request, response) => {
        const file = await planFile(repository, request.url ?? "");
        if (!file) {
          response.statusCode = 404;
          response.end();
          return;
        }
        response.setHeader("Content-Type", "application/json");
        response.end(await readFile(file));
      });
    },
  };
}

/**
 * Give the showroom the golden presentations, compiled from `examples/golden/` by the command
 * line when the page is built or first served, as the module `virtual:golden-stories`. A
 * change of a document compiles them again.
 */
function goldenStories(): Plugin {
  const resolved = `\0${GOLDEN_MODULE}`;
  return {
    name: "lonely-chart-golden-stories",
    resolveId: (id) => (id === GOLDEN_MODULE ? resolved : undefined),
    load(id) {
      if (id !== resolved) return undefined;
      for (const document of goldenDocuments(repository)) this.addWatchFile(document);
      return goldenModule(compileGoldenStories(repository));
    },
  };
}

export default defineConfig({
  root: import.meta.dirname,
  plugins: [plans(), goldenStories()],
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  // Three pages: the player of a story, the page that plays the timelines of the gallery, and
  // the showroom of every example and capability.
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { input: [resolve(import.meta.dirname, "index.html"), resolve(import.meta.dirname, "timelines.html"), resolve(import.meta.dirname, "showroom.html")] },
  },
});
