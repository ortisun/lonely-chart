// The controls of the studio as the showroom shows them: the specimens of
// `packages/design-system`, rendered to static markup in Node when the pages are built, so the
// showroom page carries the markup and the style sheet of the controls and no React. It runs in
// the configuration of Vite and in the build of the showroom, never in the page.
import { join } from "node:path";

import type { Plugin } from "vite";
import { runnerImport } from "vite";

import type { RenderedSpecimen } from "@lonely-chart/design-system/specimens";

/** The name of the module that gives the page the rendered controls. */
export const STUDIO_MODULE = "virtual:studio-controls";

/** Render every specimen of the design system, loading its source through Vite. */
export async function renderedControls(repository: string): Promise<RenderedSpecimen[]> {
  const source = join(repository, "packages/design-system/src/specimens.tsx");
  const { module } = await runnerImport<{ renderSpecimens: () => RenderedSpecimen[] }>(source, { configFile: false, root: repository, logLevel: "silent" });
  return module.renderSpecimens();
}

/**
 * The plugin that gives `virtual:studio-controls`, whose `CONTROLS` is every specimen of the
 * design system with the markup of each of its states.
 */
export function studioControls(repository: string): Plugin {
  const resolved = `\0${STUDIO_MODULE}`;
  return {
    name: "lonely-chart-studio-controls",
    resolveId: (source) => (source === STUDIO_MODULE ? resolved : undefined),
    async load(id) {
      if (id !== resolved) return undefined;
      return `export const CONTROLS = ${JSON.stringify(await renderedControls(repository))};`;
    },
  };
}
