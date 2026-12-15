// What a golden presentation uses of the language, as the showroom lists it under its tile:
// a view the compiler laid out and its routed connectors, a view drawn from a Mermaid file, the groups of its views, the actions of its scenes, the effects of its transitions, and its
// checkpoints and choices. A story shows its capabilities by playing them; the list says which
// ones to look for.
import type { Plan, PropertyValue } from "@lonely-chart/contracts";

/**
 * The fixtures of the language that the showroom shows in its section on automatic layout,
 * by folder of `tests/fixtures/valid/`: views whose boxes write no `at`, which the compiler
 * lays out and whose connectors it routes, and views drawn from a Mermaid file, a flowchart
 * with its diamond, pill, circle, dashed and thick edges and a sequence diagram with its
 * lifelines, replies, crossed and open tips, self-message and note, compiled when the page is
 * built with the files of their folders.
 */
export const LAYOUT_FIXTURES: readonly string[] = [
  "55-automatic-layout",
  "56-layout-to-the-right",
  "82-mermaid-flowchart-and-canvas",
  "83-mermaid-sequence",
  "89-mermaid-dropped-and-changed",
];

/**
 * The fixtures of the language that the showroom shows in its section Assets, by folder of
 * `tests/fixtures/valid/`: a canvas whose boxes are drawn by assets of an imported set
 * (decision record 35), compiled when the page is built.
 */
export const ASSET_FIXTURES: readonly string[] = ["60-asset-on-a-canvas", "100-product-mark", "103-name-badges", "108-product-logos", "116-cloud-icons"];

/**
 * The fixtures of the language that the showroom shows in its section Signals and bindings,
 * by folder of `tests/fixtures/valid/`: a canvas whose places are expressions of signals,
 * which the player works out at every frame while a `set` animates a signal (design 9,
 * decision 3), compiled when the page is built.
 */
export const BINDING_FIXTURES: readonly string[] = ["10-expressions-and-signals"];

/**
 * The fixtures of the language that the showroom shows in its section Hooks, by folder of
 * `tests/fixtures/valid/`: an Excalidraw sketch whose tag opens a canvas beside it and whose
 * other tag dives into a BPMN process (design 30, build step 4a), a sketch whose tags open
 * pictures beside them (build step 4b), and a BPMN process whose collapsed subprocesses dive
 * into their own diagrams with no hook written (build step 4c), compiled when the page is
 * built with the files of their folders.
 */
export const HOOK_FIXTURES: readonly string[] = [
  "134-hooks-open-a-view-and-dive",
  "137-hook-opens-an-image",
  "139-bpmn-subprocess-dives-by-itself",
];

/**
 * The folder of the diagram gallery, from the root of the repository: every folder of it that
 * holds a `document.lcl.xml`, in XML, or a `document.lcl`, in YAML, is a reference the section
 * Diagram gallery shows, compiled when the page is built (design 25).
 */
export const DIAGRAM_GALLERY = "libraries/diagrams";

/**
 * The documents whose claims cite evidence in a repository, from the root of the repository,
 * which the section Repositories shows: the fixture of the language that holds every kind of
 * record, the document `lonely-chart discover` writes in XML from the sample payment
 * platform, kept beside the test of discovery (design 26), and the fixture of a capture, whose
 * picture of the checkout page shows the button Pay outlined (decision record 48). Exploring
 * an entity of any lists what it rests on, with a link to the line or the picture.
 */
export const REPOSITORY_DOCUMENTS: readonly string[] = [
  "tests/fixtures/valid/96-evidence/document.lcl.xml",
  "crates/lcl-discover/tests/payment-platform/document.lcl.xml",
  "tests/fixtures/valid/118-capture/document.lcl.xml",
];

/** A finding of the didactic pass on a story, as the command line printed it. */
export interface Finding {
  readonly severity: "warning" | "info";
  readonly code: string;
  readonly message: string;
}

/**
 * The findings of the didactic pass in the output of `lonely-chart build` or `validate`: each
 * line `warning[LCL-D...]: <message>` or `info[LCL-D...]: <message>`, in the order printed.
 * The didactic pass gives no error, and the findings of the other passes are left out.
 *
 * @example
 * didacticFindings("info[LCL-D002]: A viewer can finish the story ...\n  --> document.lcl:132:13\n");
 * // [{ severity: "info", code: "LCL-D002", message: "A viewer can finish the story ..." }]
 */
export function didacticFindings(output: string): Finding[] {
  return [...output.matchAll(/^(warning|info)\[(LCL-D\d{3})\]: (.*)$/gm)].map(([, severity, code, message]) => ({
    severity: severity as Finding["severity"],
    code: code as string,
    message: message as string,
  }));
}

/**
 * What the showroom says under a story of what the didactic pass found in it: one line a
 * finding, or one line that says there is none.
 *
 * @example
 * didacticLines([]); // ["The didactic pass finds nothing to correct."]
 */
export function didacticLines(findings: readonly Finding[]): string[] {
  if (findings.length === 0) return ["The didactic pass finds nothing to correct."];
  return findings.map((finding) => `${finding.severity === "warning" ? "Warning" : "Info"} ${finding.code}: ${finding.message}`);
}

/** The words of each action, in the order the showroom lists them. */
const ACTIONS: readonly (readonly [string, string])[] = [
  ["reveal", "reveal"],
  ["hide", "hide"],
  ["fade", "fade"],
  ["spotlight", "spotlight"],
  ["move", "move"],
  ["zoom", "zoom"],
  ["pan", "pan"],
  ["set-state", "states of a component"],
  ["set", "signals"],
  ["open-hook", "open"],
  ["close-hook", "close"],
];

/**
 * Whether a value of a plan holds a binding, itself or in a list. The build of the page reads
 * this module in Node without the runtime, so it does not import `holdsBinding` from it.
 */
function bindingIn(value: PropertyValue): boolean {
  return Array.isArray(value) ? value.some(bindingIn) : typeof value === "object" && value !== null && "tree" in value;
}

/**
 * The capabilities a plan uses, in a fixed order: `automatic layout` when the compiler placed
 * a box of a view, `routed connectors` when it routed a connector, `groups` when a view has
 * one, `bindings` when a value of an appearance is an expression of signals, `hooks` when a
 * view has one, then each action its scenes use, then each effect of its transitions, a
 * dive and a rise included, then `checkpoints` and
 * `choices` when a scene has them.
 *
 * @example
 * storyFeatures(osiPlan);
 * // ["groups", "reveal", "spotlight", "move", "zoom", "pan", "states of a component", "morph", "checkpoints"]
 */
export function storyFeatures(plan: Plan): string[] {
  const steps = plan.stories.flatMap((story) => story.scenes.flatMap((scene) => scene.steps));
  const scenes = plan.stories.flatMap((story) => story.scenes);
  const actions = new Set(steps.map((step) => step.action));
  const effects = new Set(steps.flatMap((step) => (step.action === "transition" ? [step.effect] : [])));
  return [
    // A drawing's parts are placed by its file, not laid out by the compiler.
    ...(plan.views.some((view) => view.kind !== "drawio" && view.kind !== "excalidraw" && view.kind !== "bpmn" && view.appearances.some((appearance) => appearance.placed)) ? ["automatic layout"] : []),
    ...(plan.views.some((view) => view.appearances.some((appearance) => appearance.route)) ? ["routed connectors"] : []),
    ...(plan.views.some((view) => view.kind === "mermaid") ? ["Mermaid views"] : []),
    ...(plan.views.some((view) => view.kind === "drawio") ? ["Draw.io views"] : []),
    ...(plan.views.some((view) => view.kind === "excalidraw") ? ["Excalidraw views"] : []),
    ...(plan.views.some((view) => view.kind === "bpmn") ? ["BPMN views"] : []),
    ...(plan.views.some((view) => view.appearances.some((appearance) => appearance.members)) ? ["groups"] : []),
    ...(plan.views.some((view) => view.appearances.some((appearance) => Object.values(appearance.properties).some(bindingIn))) ? ["bindings"] : []),
    ...(plan.views.some((view) => (view.hooks ?? []).length > 0) ? ["hooks"] : []),
    ...ACTIONS.filter(([action]) => actions.has(action as never)).map(([, words]) => words),
    ...(["morph", "crossfade", "zoom", "cut", "dive", "rise"] as const).filter((effect) => effects.has(effect)).map((effect) => (effect === "zoom" ? "zoom between views" : effect)),
    ...(scenes.some((scene) => scene.checkpoints.length > 0) ? ["checkpoints"] : []),
    ...(scenes.some((scene) => scene.choices.length > 0) ? ["choices"] : []),
    ...(plan.evidence.length > 0 ? ["evidence"] : []),
  ];
}
