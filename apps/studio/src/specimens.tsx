// The shell of the studio in each state of design 2, contract 4, as the showroom shows it in
// both themes (the owner's rule: the showroom follows every change). It is rendered to static
// markup in Node when the showroom is built, so the showroom page carries no React; the
// showroom draws the scene of the document states into the empty canvas with the same
// renderer the studio uses.
import type { Plan, Reported } from "@lonely-chart/contracts";
import { renderToStaticMarkup } from "react-dom/server";

import { Shell, type Surface } from "./shell.tsx";

/** A state of the shell, rendered: its name and its markup. */
export interface RenderedShellState {
  readonly name: string;
  /**
   * The plan whose scene the showroom draws into its `.studio-stage`: 0 for the document of
   * the states, 1 for the document with a Mermaid view, null when the canvas is empty.
   */
  readonly plan: 0 | 1 | null;
  readonly html: string;
}

/** Where the document with a Mermaid view is shown to be, in the state that draws it. */
export const MERMAID_PATH = "an-order/document.lcl";

/**
 * The diagnostic of the OSI Model with its title opened by `[` and never closed, as the
 * compiler gives it; a test of the studio compiles that text and compares.
 */
export const UNCLOSED_TITLE: Reported = {
  code: "LCL-P010",
  severity: "error",
  message: "This collection continues on the next line. Close it on its line, or write it as a block with one item a line.",
  start: { line: 4, column: 10, index: 0, offset: 0 },
  end: { line: 4, column: 10, index: 0, offset: 0 },
  path: null,
  fix: null,
  related: [],
};

const ROOT = "/0123456789abcdef0123456789abcdef/";

/**
 * Every state of the shell around `plan`, the document the showroom draws: no document, the
 * opening after 300 milliseconds, a document that could not be opened, one that does not
 * compile, one on the canvas, and one whose text stopped parsing. With `mermaid`, the plan of
 * a document whose view is drawn from a Mermaid file, a last state shows it on the canvas, as
 * the studio draws it from the text `serve` reads.
 *
 * @example
 * renderShellStates(plan).map((state) => state.name)[0]; // "No document"
 */
export function renderShellStates(plan: Plan, path = "osi-model/document.lcl", mermaid?: Plan): RenderedShellState[] {
  const states: Array<{ name: string; path: string | null; surface: Surface; diagnostics?: readonly Reported[]; plan?: 1 }> = [
    { name: "No document", path: null, surface: { kind: "no-document" } },
    { name: "Opening, after 300 ms", path, surface: { kind: "loading", path } },
    {
      name: "Could not be opened",
      path: "drafts/payment.lcl",
      surface: { kind: "failed", message: "There is no document drafts/payment.lcl in the folder that lonely-chart serve serves." },
    },
    { name: "Does not compile", path, surface: { kind: "document", plan: null, parses: false }, diagnostics: [UNCLOSED_TITLE] },
    { name: "On the canvas", path, surface: { kind: "document", plan, parses: true } },
    { name: "Last plan kept", path, surface: { kind: "document", plan, parses: false }, diagnostics: [UNCLOSED_TITLE] },
    ...(mermaid ? [{ name: "A Mermaid view", path: MERMAID_PATH, surface: { kind: "document", plan: mermaid, parses: true } as const, plan: 1 as const }] : []),
  ];
  return states.map((state) => ({
    name: state.name,
    plan: state.surface.kind === "document" && state.surface.plan !== null ? (state.plan ?? 0) : null,
    html: renderToStaticMarkup(
      <Shell
        path={state.path}
        diagnostics={state.diagnostics ?? []}
        surface={state.surface}
        tokens={null}
        listHref={ROOT}
        playHref={state.path ? `${ROOT}play/${state.path}` : null}
      />,
    ),
  }));
}
