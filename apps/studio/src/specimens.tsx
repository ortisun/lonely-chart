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
  /** True when the showroom draws the plan's scene into its `.studio-stage`. */
  readonly drawn: boolean;
  readonly html: string;
}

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
 * compile, one on the canvas, and one whose text stopped parsing.
 *
 * @example
 * renderShellStates(plan).map((state) => state.name)[0]; // "No document"
 */
export function renderShellStates(plan: Plan, path = "osi-model/document.lcl"): RenderedShellState[] {
  const states: Array<{ name: string; path: string | null; surface: Surface; diagnostics?: readonly Reported[] }> = [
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
  ];
  return states.map((state) => ({
    name: state.name,
    drawn: state.surface.kind === "document" && state.surface.plan !== null,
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
