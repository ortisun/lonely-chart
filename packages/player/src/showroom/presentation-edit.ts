// The editor of a presentation as the showroom shows it (design 28): a golden presentation
// with two edits typed into its source, one that compiles and one with an error, each
// compiled by the compiler the editor runs when the page is built. The showroom draws the
// code around the scene that changed, with its diagnostics, beside the frame the story shows.
import type { Plan, Reported } from "@lonely-chart/contracts";

/** The golden presentation the edits are typed into. */
export const EDITED_DOCUMENT = "examples/golden/osi-model/document.lcl.xml";

/** The scene the edits change, and the moment of it the story was at. */
export const EDITED_SCENE = { story: "main", scene: "down-the-sender", timeMs: 1500 } as const;

/** The edit that compiles: a longer title of the scene. */
export const COMPILING_EDIT = { find: 'title="Down the sender"', replace: 'title="Down the sender, layer by layer"' } as const;

/** The edit with an error: a name of the scene's first action misspelled. */
export const FAILING_EDIT = { find: '<reveal target="message"/>', replace: '<reveal target="mesage"/>' } as const;

/** How many lines of the source around the scene the showroom draws. */
export const EXCERPT_LINES = 9;

/** One state of the editor: the code around the scene, its diagnostics placed in it, and the plan the story shows. */
export interface EditorState {
  readonly code: string;
  /** The line of the source the code starts at, from 1. */
  readonly firstLine: number;
  readonly diagnostics: readonly Reported[];
  /** The plan the story plays: the edited one when it compiles, the one before otherwise. */
  readonly plan: Plan;
  /** Whether the story shows the edit, or the last version that compiled. */
  readonly shown: "edit" | "last";
}

/**
 * Where the scene `scene` starts in `source`, in XML, `<scene id="...">`, or in YAML,
 * `- id: ...`, or -1.
 *
 * @example
 * sceneAt('<scenes>\n  <scene id="a">', "a"); // 11
 */
export function sceneAt(source: string, scene: string): number {
  const xml = source.indexOf(`<scene id="${scene}"`);
  return xml === -1 ? source.indexOf(`- id: ${scene}\n`) : xml;
}

/**
 * The source with one edit, the first place of `find` in the scene replaced.
 *
 * @example
 * edited('<scene id="a" title="A">', "a", { find: 'title="A"', replace: 'title="B"' }); // '<scene id="a" title="B">'
 *
 * @throws Error when the scene or the text to replace is not in the source.
 */
export function edited(source: string, scene: string, edit: { readonly find: string; readonly replace: string }): string {
  const start = sceneAt(source, scene);
  const at = start === -1 ? -1 : source.indexOf(edit.find, start);
  if (at === -1) throw new Error(`The source has no scene ${scene} holding \`${edit.find}\`.`);
  return source.slice(0, at) + edit.replace + source.slice(at + edit.find.length);
}

/**
 * The lines of `source` from the scene's own, with the diagnostics that fall in them moved to
 * count from the start of the excerpt.
 *
 * @example
 * excerpt("a\n- id: s\nb\n", "s", [], 2).code; // "- id: s\nb"
 */
export function excerpt(source: string, scene: string, diagnostics: readonly Reported[], lines = EXCERPT_LINES): { code: string; firstLine: number; diagnostics: Reported[] } {
  const lineStart = source.lastIndexOf("\n", sceneAt(source, scene)) + 1;
  let end = lineStart;
  for (let line = 0; line < lines && end !== -1; line++) end = source.indexOf("\n", end + 1);
  const code = source.slice(lineStart, end === -1 ? source.length : end);
  const shift = (place: Reported["start"]) => ({ ...place, index: place.index - lineStart });
  const inside = diagnostics.filter((diagnostic) => diagnostic.start.index >= lineStart && diagnostic.start.index <= lineStart + code.length);
  return {
    code,
    firstLine: source.slice(0, lineStart).split("\n").length,
    diagnostics: inside.map((diagnostic) => ({ ...diagnostic, start: shift(diagnostic.start), end: shift(diagnostic.end) })),
  };
}

/**
 * The two states of the editor for a source and a way to compile it: the edit that compiles,
 * shown by the story at once, and the edit with an error, underlined while the story keeps the
 * version before.
 *
 * @throws Error when the source does not compile, the first edit does not either, or the second does.
 */
export function editorStates(source: string, compile: (text: string) => { diagnostics: readonly Reported[]; plan: Plan | null }): { compiling: EditorState; failing: EditorState } {
  const before = compile(source).plan;
  const compilingText = edited(source, EDITED_SCENE.scene, COMPILING_EDIT);
  const compiled = compile(compilingText);
  const failingText = edited(source, EDITED_SCENE.scene, FAILING_EDIT);
  const failed = compile(failingText);
  if (!before || !compiled.plan || failed.plan) throw new Error(`The edits of the showroom no longer behave as it says on ${EDITED_DOCUMENT}.`);
  const errors = failed.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  return {
    compiling: { ...excerpt(compilingText, EDITED_SCENE.scene, compiled.diagnostics), plan: compiled.plan, shown: "edit" },
    failing: { ...excerpt(failingText, EDITED_SCENE.scene, errors), plan: before, shown: "last" },
  };
}
