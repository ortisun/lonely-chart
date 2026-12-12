import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { type Plugin, defineConfig } from "vite";

import { goldenStories } from "./src/golden-stories.ts";
import { planFile } from "./src/plans-route.ts";
import { studioControls } from "./src/studio-controls.ts";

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

export default defineConfig({
  root: import.meta.dirname,
  plugins: [plans(), goldenStories(repository), studioControls(repository)],
  // Only this machine, and no page of another origin: the server serves the files of the
  // repository, and Vite's default would let any page on localhost read them.
  server: { host: "127.0.0.1", port: 5173, strictPort: true, cors: false },
  // Three pages: the showroom of every example and capability, at `/`; the player of a
  // story; and the page that plays the timelines of the gallery.
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { input: [resolve(import.meta.dirname, "index.html"), resolve(import.meta.dirname, "play.html"), resolve(import.meta.dirname, "timelines.html")] },
  },
});
