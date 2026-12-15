// The controls and the shell of the studio as the showroom shows them: the specimens of
// `packages/design-system` and the states of the shell of `apps/studio`, rendered to static
// markup in Node when the pages are built, so the showroom page carries the markup and the
// style sheets and no React. It runs in the configuration of Vite and in the build of the
// showroom, never in the page.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plugin } from "vite";
import { runnerImport } from "vite";

import type { RenderedSpecimen } from "@lonely-chart/design-system/specimens";
import type { RenderedHomeState, RenderedShellState } from "@lonely-chart/studio/specimens";

import { compileDocuments } from "./golden-stories.ts";
import { EDITED_DOCUMENT, editorStates } from "./showroom/presentation-edit.ts";

/** The golden presentation the shell of the studio is shown around. */
export const SHELL_DOCUMENT = "examples/golden/osi-model/document.lcl.xml";

/** The golden presentation whose story offers a choice, for the state "Lanes of a choice". */
export const SHELL_CHOICES_DOCUMENT = "examples/golden/kubernetes-internals/document.lcl.xml";

/** The fixture of containers, lanes and a lock, for the state "Containers, lanes and layers". */
export const SHELL_STRUCTURED_DOCUMENT = "tests/fixtures/valid/125-containers-lanes-and-a-lock/document.lcl.xml";

/** The document whose view the studio draws from a Mermaid file, in the last state. */
export const SHELL_MERMAID_DOCUMENT = "tests/fixtures/valid/82-mermaid-flowchart-and-canvas/document.lcl.xml";

/** The compiler the studio carries, which answers the inspector of the states. */
export const STUDIO_COMPILER = "apps/cli/assets/studio/lcl_wasm.wasm";

/** The states of the shell around the golden presentation, with the plans for the canvas. */
export interface RenderedShell {
  /** The plans, as JSON, whose first scene the showroom draws into a canvas: a state's `plan` indexes them. */
  readonly plans: readonly string[];
  readonly states: readonly RenderedShellState[];
}

/** The name of the module that gives the page the rendered controls. */
export const STUDIO_MODULE = "virtual:studio-controls";

/** Render every specimen of the design system, loading its source through Vite. */
export async function renderedControls(repository: string): Promise<RenderedSpecimen[]> {
  const source = join(repository, "packages/design-system/src/specimens.tsx");
  const { module } = await runnerImport<{ renderSpecimens: () => RenderedSpecimen[] }>(source, { configFile: false, root: repository, logLevel: "silent" });
  return module.renderSpecimens();
}

/**
 * Render every state of the shell of the studio around the OSI Model, and the document with a
 * Mermaid view and Kubernetes Internals, whose story offers a choice, compiled by the command
 * line, which reads the Mermaid files from disk; the third and fourth plans are the OSI Model
 * after the drags of the states "Moved" and "Moved by its move".
 */
export async function renderedShell(repository: string): Promise<RenderedShell> {
  const [compiled, mermaid, choices] = compileDocuments(repository, [join(repository, SHELL_DOCUMENT), join(repository, SHELL_MERMAID_DOCUMENT), join(repository, SHELL_CHOICES_DOCUMENT)]);
  if (!compiled || !mermaid || !choices) throw new Error(`${SHELL_DOCUMENT}, ${SHELL_MERMAID_DOCUMENT} or ${SHELL_CHOICES_DOCUMENT} did not compile.`);
  const source = join(repository, "apps/studio/src/specimens.tsx");
  type Document = { plan: unknown; source: string };
  const { module } = await runnerImport<{
    renderShellStates: (options: { document: Document; mermaid: Document; choices: Document; describe: (source: string, path: string) => unknown; assetSets: unknown; blank: Document; drawn: Document; routed: Document; structured: Document }) => RenderedShellState[];
    boxedBlank: (blank: string) => string;
    movedDocument: (document: Document) => Document;
    retargetedDocument: (document: Document) => Document;
    styledDocument: (document: Document) => Document;
    drawnDocument: (source: string) => string;
    routedDocument: (source: string) => string;
  }>(source, {
    configFile: false,
    root: repository,
    logLevel: "silent",
  });
  const text = (file: string) => readFileSync(join(repository, file), "utf8");
  const document = { plan: JSON.parse(compiled.plan), source: text(SHELL_DOCUMENT) };
  // The inspector of each state asks the compiler the studio carries what a part may hold.
  const compiler = await createCompiler(readFileSync(join(repository, STUDIO_COMPILER)), { sets: folderSets() });
  const describe = (source: string, path: string) => {
    if (compiler.source() !== source) compiler.open(source);
    return compiler.describe(path);
  };
  // The first steps under way: the blank template with the box the tool Box puts in it.
  const boxed = module.boxedBlank(text("libraries/templates/blank/document.lcl.xml"));
  const blankPlan = compiler.compile(boxed).plan;
  if (!blankPlan) throw new Error("The blank template with a box did not compile.");
  // What the tools of the toolbar drew: a diamond and a line drawn by hand.
  const drawn = module.drawnDocument(document.source);
  const drawnPlan = compiler.compile(drawn).plan;
  if (!drawnPlan) throw new Error("The document with what the tools drew did not compile.");
  // A connector from Transport to the cable, whose route goes around the layers under Transport.
  const routed = module.routedDocument(document.source);
  const routedPlan = compiler.compile(routed).plan;
  if (!routedPlan) throw new Error("The document with a connector routed around did not compile.");
  // Containers that hold lanes, and a legend locked under them (design 11).
  const structured = text(SHELL_STRUCTURED_DOCUMENT);
  const structuredPlan = compiler.compile(structured).plan;
  if (!structuredPlan) throw new Error(`${SHELL_STRUCTURED_DOCUMENT} did not compile.`);
  return {
    plans: [compiled.plan, mermaid.plan, JSON.stringify(module.movedDocument(document).plan), JSON.stringify(module.retargetedDocument(document).plan), choices.plan, JSON.stringify(blankPlan), JSON.stringify(module.styledDocument(document).plan), JSON.stringify(drawnPlan), JSON.stringify(routedPlan), JSON.stringify(structuredPlan)],
    states: module.renderShellStates({
      document,
      mermaid: { plan: JSON.parse(mermaid.plan), source: text(SHELL_MERMAID_DOCUMENT) },
      choices: { plan: JSON.parse(choices.plan), source: text(SHELL_CHOICES_DOCUMENT) },
      describe,
      // The drawer of assets shows the sets the compiler carries.
      assetSets: compiler.assetSets().sets,
      blank: { plan: blankPlan, source: boxed },
      drawn: { plan: drawnPlan, source: drawn },
      routed: { plan: routedPlan, source: routed },
      structured: { plan: structuredPlan, source: structured },
    }),
  };
}

/** The home page of the studio as the showroom shows it: its states, and each template's plan. */
export interface RenderedHome {
  /** Each template, in the order of the home page, with its plan as JSON and the scene its picture shows. */
  readonly templates: ReadonlyArray<{ readonly id: string; readonly picture: string; readonly plan: string }>;
  readonly states: readonly RenderedHomeState[];
}

/**
 * Render every state of the home page of the studio, and compile each template of
 * `libraries/templates/` with the compiler the studio carries, for the pictures of its cards.
 */
export async function renderedHome(repository: string): Promise<RenderedHome> {
  const source = join(repository, "apps/studio/src/specimens.tsx");
  const { module } = await runnerImport<{ renderHomeStates: () => RenderedHomeState[] }>(source, { configFile: false, root: repository, logLevel: "silent" });
  const manifest = JSON.parse(readFileSync(join(repository, "libraries/templates/templates.json"), "utf8")) as { templates: Array<{ id: string; picture: string }> };
  const compiler = await createCompiler(readFileSync(join(repository, STUDIO_COMPILER)), { sets: folderSets() });
  const templates = manifest.templates.map((template) => {
    const { plan } = compiler.compile(readFileSync(join(repository, "libraries/templates", template.id, "document.lcl.xml"), "utf8"));
    if (!plan) throw new Error(`The template ${template.id} did not compile.`);
    return { id: template.id, picture: template.picture, plan: JSON.stringify(plan) };
  });
  return { templates, states: module.renderHomeStates() };
}

/**
 * The editor of a presentation in its two states, an edit that compiles and one with an
 * error, compiled by the compiler the editor runs (design 28).
 */
export async function renderedPresentationEdit(repository: string): Promise<ReturnType<typeof editorStates>> {
  const compiler = await createCompiler(readFileSync(join(repository, STUDIO_COMPILER)), { sets: folderSets() });
  return editorStates(readFileSync(join(repository, EDITED_DOCUMENT), "utf8"), (text) => compiler.compile(text));
}

/**
 * The plugin that gives `virtual:studio-controls`, whose `CONTROLS` is every specimen of the
 * design system with the markup of each of its states, whose `SHELL` is every state of the
 * shell of the studio, whose `HOME` is every state of its home page with its templates, and
 * whose `PRESENTATION_EDIT` is the editor of a presentation in its two states.
 */
export function studioControls(repository: string): Plugin {
  const resolved = `\0${STUDIO_MODULE}`;
  return {
    name: "lonely-chart-studio-controls",
    resolveId: (source) => (source === STUDIO_MODULE ? resolved : undefined),
    async load(id) {
      if (id !== resolved) return undefined;
      const shell = await renderedShell(repository);
      const home = await renderedHome(repository);
      const templates = home.templates.map((template) => `{ id: ${JSON.stringify(template.id)}, picture: ${JSON.stringify(template.picture)}, plan: ${template.plan} }`);
      const edit = await renderedPresentationEdit(repository);
      return `export const PRESENTATION_EDIT = ${JSON.stringify(edit)};\nexport const CONTROLS = ${JSON.stringify(await renderedControls(repository))};\nexport const SHELL = { plans: [${shell.plans.join(", ")}], states: ${JSON.stringify(shell.states)} };\nexport const HOME = { templates: [${templates.join(", ")}], states: ${JSON.stringify(home.states)} };`;
    },
  };
}
