// The templates a story starts from on the home page (design 10, decision 22): the documents
// of `libraries/templates/`, carried in the studio's script, and how a new document is made
// from one. The new document is the template with the title its author typed, written by the
// compiler as the document's title, its identifier and the story's title, so that the text
// stays in the canonical form and the template's comments are kept.
import type { Operation } from "@lonely-chart/contracts";
import type { CompilerSession } from "@lonely-chart/editor";

import manifest from "../../../libraries/templates/templates.json" with { type: "json" };
import aProcessWithADecision from "../../../libraries/templates/a-process-with-a-decision/document.lcl.xml?raw";
import anOrderOnTheWeb from "../../../libraries/templates/an-order-on-the-web/document.lcl.xml?raw";
import blank from "../../../libraries/templates/blank/document.lcl.xml?raw";
import partsOfAWhole from "../../../libraries/templates/parts-of-a-whole/document.lcl.xml?raw";

/** A template, as its manifest describes it, with its text. */
export interface Template {
  readonly id: string;
  readonly title: string;
  /** The pattern of storytelling it follows, such as "A flow". */
  readonly pattern: string;
  readonly description: string;
  /** The number of its scenes, which a test compares with its document. */
  readonly scenes: number;
  /** The scene whose end its picture shows. */
  readonly picture: string;
  readonly text: string;
}

const TEXTS: Readonly<Record<string, string>> = {
  blank,
  "an-order-on-the-web": anOrderOnTheWeb,
  "parts-of-a-whole": partsOfAWhole,
  "a-process-with-a-decision": aProcessWithADecision,
};

/** The version of the library `lonely-chart/templates` the studio carries. */
export const TEMPLATES_VERSION: string = manifest.version;

/** Every template, in the order the home page shows them, the blank one first. */
export const TEMPLATES: readonly Template[] = manifest.templates.map((entry) => {
  const text = TEXTS[entry.id];
  if (text === undefined) throw new Error(`The template ${entry.id} of templates.json has no document in the studio.`);
  return { ...entry, text };
});

/** The longest title a new story takes, in characters. */
export const TITLE_MAX = 120;

/** The longest name a new file takes before `.lcl.xml`, in characters. */
const NAME_MAX = 60;

/**
 * What stops a title from making a story, or null: an empty title, or one past
 * {@link TITLE_MAX} characters.
 *
 * @example
 * titleProblem("  "); // "A story needs a title."
 * titleProblem("Payments"); // null
 */
export function titleProblem(title: string): string | null {
  if (title.trim() === "") return "A story needs a title.";
  if ([...title.trim()].length > TITLE_MAX) return `A title has at most ${TITLE_MAX} characters.`;
  return null;
}

/**
 * The name a title gives a file and a document's identifier: its letters without their
 * accents and its digits, in lowercase, joined by hyphens, at most 60 characters cut at a
 * hyphen, starting with a letter as an identifier must. A title with no such letter or digit
 * gives `story`.
 *
 * @example
 * nameOf("Café: how an order travels!"); // "cafe-how-an-order-travels"
 * nameOf("2026 plan"); // "story-2026-plan"
 * nameOf("Ωμέγα"); // "story"
 */
export function nameOf(title: string): string {
  const words = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .match(/[a-z0-9]+/g);
  if (!words) return "story";
  let name = words.join("-");
  if (!/^[a-z]/.test(name)) name = `story-${name}`;
  if (name.length > NAME_MAX) {
    const cut = name.slice(0, NAME_MAX + 1);
    name = cut.includes("-") ? cut.slice(0, cut.lastIndexOf("-")) : cut.slice(0, NAME_MAX);
  }
  return name;
}

/**
 * The first name of a new document that no document of the folder has: `<name>.lcl.xml`,
 * then `<name>-2.lcl.xml`, `<name>-3.lcl.xml`. A new document is written in XML, the primary
 * spelling of LCL (decision record 39), and a name a document of YAML holds, `<name>.lcl`,
 * is taken too, so that two documents never share a name.
 *
 * @example
 * freeFileName("Payments", ["payments.lcl.xml", "payments-2.lcl"]); // "payments-3.lcl.xml"
 */
export function freeFileName(title: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((file) => file.replace(/\.lcl(\.xml)?$/, "")));
  const name = nameOf(title);
  let stem = name;
  for (let count = 2; used.has(stem); count += 1) stem = `${name}-${count}`;
  return `${stem}.lcl.xml`;
}

/**
 * The name after a file name that turned out to be taken, when a file appeared at it since
 * the list was read, in the same spelling: `<name>-2.lcl.xml` after `<name>.lcl.xml`,
 * `<name>-3.lcl` after `<name>-2.lcl`.
 *
 * @example
 * nextFileName("payments.lcl.xml"); // "payments-2.lcl.xml"
 * nextFileName("payments-2.lcl"); // "payments-3.lcl"
 */
export function nextFileName(file: string): string {
  const extension = file.endsWith(".lcl.xml") ? ".lcl.xml" : ".lcl";
  const name = file.slice(0, file.length - (file.endsWith(extension) ? extension.length : 0));
  const numbered = /^(.*)-(\d+)$/.exec(name);
  return numbered ? `${numbered[1]}-${Number(numbered[2]) + 1}${extension}` : `${name}-2${extension}`;
}

/** The text of a new document, or why it could not be made. */
export type Made = { readonly text: string } | { readonly refused: string };

/**
 * The text of a new document made from `template` with `title`: the compiler opens the
 * template and sets the document's title, its identifier, from {@link nameOf}, and the title
 * of each story that has one.
 *
 * @example
 * await madeFrom(session, TEMPLATES[0], "Payments");
 * // { text: "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<lcl …>\n  <document id=\"payments\" title=\"Payments\" …/>\n…" }
 */
export async function madeFrom(session: CompilerSession, template: Template, title: string): Promise<Made> {
  const problem = titleProblem(title);
  if (problem) return { refused: problem };
  const written = title.trim();
  const opened = await session.open(template.text);
  if (!opened.plan) return { refused: `The template ${template.title} does not compile, so no story was made from it.` };
  const operations: Operation[] = [
    { op: "set", path: "document/title", value: { text: written } },
    { op: "set", path: "document/id", value: { text: nameOf(written) } },
    ...opened.plan.stories.filter((story) => story.title !== null && story.title !== undefined).map((story): Operation => ({ op: "set", path: `stories/${story.id}/title`, value: { text: written } })),
  ];
  const answer = await session.apply({ operations });
  if (!answer.applied) return { refused: answer.refused?.message ?? "The compiler refused the title." };
  if (answer.applied.diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return { refused: "The title makes the template fail to compile; try a plainer title." };
  }
  let text = template.text;
  for (const splice of answer.applied.splices) {
    if (splice.op === "splice") text = text.slice(0, splice.start) + splice.text + text.slice(splice.end);
  }
  return { text };
}
