// The inspector (design 2, decision 4; design 10, step 8): the properties of what is selected,
// or of the scene when nothing is, and of the action chosen in it, as the compiler's
// `describe` gives them. The keys a part marks basic show first, the others under
// "Advanced". Each field shows the value as the document writes it, in its own spelling: a
// point is `760, 490` in XML and `[760, 490]` in YAML. Its edit is one transaction that sets
// the key with what was typed in that spelling, removes it when the field is emptied, or
// renames an identifier everywhere. This module holds no state: it says which parts to
// describe, how each key is shown, and what an edit writes.
import type { Described, KeyDescription, Operation, Plan } from "@lonely-chart/contracts";

import type { Moment } from "./moments.ts";
import { titleOf } from "./selection.ts";

/** The spelling of a document, in which the inspector shows and takes every value. */
export type Spelling = "yaml" | "xml";

/** A part the inspector describes, under its heading. */
export interface InspectedPart {
  /** The path `describe` takes. */
  readonly path: string;
  readonly heading: string;
  /** What an edit of it changes: this view only, the thing in every view, the scene, or the action chosen in the scene. */
  readonly scope: "view" | "everywhere" | "scene" | "action";
}

/** What the inspector shows: the parts, under a title, or a sentence when it shows none. */
export type Inspected =
  | { readonly title: string; readonly subtitle: string; readonly parts: readonly InspectedPart[] }
  | { readonly message: string };

/**
 * What the inspector says when the document cannot be described: it does not compile, or its
 * text stopped parsing; null when it can.
 *
 * @example
 * notDescribable({ kind: "document", plan, parses: false }); // { message: "The text does not parse. ..." }
 */
export function notDescribable(surface: { readonly kind: string; readonly plan?: Plan | null; readonly parses?: boolean }): Inspected | null {
  if (surface.kind !== "document") return null;
  if (!surface.plan) return { message: "The document does not compile yet, so there are no properties to show. Correct it in the code." };
  if (surface.parses === false) return { message: "The text does not parse. Correct it in the code to change properties here." };
  return null;
}

/**
 * The parts to describe for a selection: an appearance and the entity or relation it shows;
 * an entity or a relation alone; the scene on screen when nothing is selected, and the action
 * chosen in its "In this scene", under its name; or a sentence when several things are, since
 * one field cannot hold several values.
 *
 * @example
 * inspectedParts(plan, [], place, moment);
 * // { title: "Down the sender", ..., parts: [{ path: "stories/main/scenes/down-the-sender", heading: "This scene", scope: "scene" },
 * //   { path: "stories/main/scenes/down-the-sender/actions/#3/move", heading: "Move Message to 560, 270", scope: "action" }] }
 * inspectedParts(plan, ["views/stack/appearances/transport"], place);
 * // { title: "4 Transport", subtitle: "A box of the view stack", parts: [{ path: "views/stack/appearances/transport", heading: "In this view", scope: "view" },
 * //   { path: "model/entities/transport", heading: "Transport, in every view", scope: "everywhere" }] }
 */
export function inspectedParts(
  plan: Plan,
  selection: readonly string[],
  place: { readonly story: string; readonly scene: string } | null,
  moment: Pick<Moment, "source" | "action" | "label"> | null = null,
): Inspected {
  if (selection.length > 1) return { message: `${selection.length} things are selected. Select one to see its properties.` };
  const [path] = selection;
  if (path === undefined) {
    if (!place) return { message: "This document has no scene yet. Add one in the code to see its properties here." };
    const scene = plan.stories.find((story) => story.id === place.story)?.scenes.find((each) => each.id === place.scene);
    return {
      title: scene?.title ?? place.scene,
      subtitle: "The scene on the canvas. Select a box to see its properties.",
      parts: [
        { path: `stories/${place.story}/scenes/${place.scene}`, heading: "This scene", scope: "scene" },
        // The action is described under its name, whose keys `describe` gives.
        ...(moment ? [{ path: `${moment.source}/${moment.action}`, heading: moment.label, scope: "action" as const }] : []),
      ],
    };
  }
  const parts = path.split("/");
  if (parts[0] === "model") {
    const relation = parts[1] === "relations";
    return {
      title: titleOf(plan, path),
      subtitle: relation ? "A relation of the model" : "An entity of the model",
      parts: [{ path, heading: "In every view", scope: "everywhere" }],
    };
  }
  const view = plan.views.find((each) => each.id === parts[1]);
  const appearance = view?.appearances.find((each) => each.name === parts[3]);
  const kind = appearance?.members ? "A group" : appearance?.relation ? "A connector" : "A box";
  const found: InspectedPart[] = [{ path, heading: "In this view", scope: "view" }];
  const thing = appearance?.entity ?? appearance?.relation;
  if (thing) {
    const of = appearance?.entity ? "entities" : "relations";
    const named = appearance?.entity
      ? plan.model.entities.find((each) => each.id === thing)?.title
      : plan.model.relations.find((each) => each.id === thing)?.label;
    found.push({ path: `model/${of}/${thing}`, heading: `${named ?? thing}, in every view`, scope: "everywhere" });
  }
  return { title: titleOf(plan, path), subtitle: `${kind} of the view ${view?.id ?? parts[1] ?? ""}`, parts: found };
}

/** How a field edits its key. */
export type FieldKind =
  /** Words, written quoted when they need it. */
  | "text"
  /** One number. */
  | "number"
  /** Two numbers, such as a place or a size. */
  | "pair"
  /** One of a list of words. */
  | "choice"
  /** An identifier: a change renames it everywhere the document names it. */
  | "identifier"
  /** Any other value, written as the document writes it. */
  | "source"
  /** A list or a mapping, changed in the code. */
  | "structure";

/** A key as the inspector shows it. */
export interface InspectorField {
  readonly key: string;
  readonly label: string;
  readonly kind: FieldKind;
  /** The value to show: the words of a text, the two numbers of a pair, or the text written. */
  readonly value: string;
  /** The spelling of the document, in which the value is shown and an edit is written. */
  readonly spelling: Spelling;
  readonly pair?: readonly [string, string];
  /** The labels of the two numbers of a pair. */
  readonly pairLabels?: readonly [string, string];
  readonly choices: readonly string[];
  readonly required: boolean;
  readonly basic: boolean;
  /** Whether the document writes the key. */
  readonly written: boolean;
  /** Help under the field. */
  readonly help?: string;
  /** What the empty field says: the value used when none is written, or "Not set". */
  readonly placeholder?: string;
}

const LABELS: Readonly<Record<string, string>> = {
  at: "Position",
  id: "Identifier",
  rotate: "Rotation",
  "stroke-width": "Stroke width",
  "from-checkpoint": "From checkpoint",
};

const PAIR_LABELS: Readonly<Record<string, readonly [string, string]>> = {
  at: ["X", "Y"],
  from: ["X", "Y"],
  to: ["X", "Y"],
  size: ["Width", "Height"],
  range: ["Lowest", "Highest"],
};

/** The help under a field of this key, in the document's spelling, where its type's example is not enough. */
function helpOf(name: string, spelling: Spelling, example: string | null): string | undefined {
  const xml = spelling === "xml";
  switch (name) {
    case "fill":
    case "stroke":
    case "background":
      return xml ? "A color of the theme, such as accent, or a hexadecimal color, such as #1f6feb." : 'A color of the theme, such as accent, or a color in quotes, such as "#1f6feb".';
    case "target":
      return example && example.includes(" ")
        ? xml
          ? `What it acts on: one name, or several separated by spaces, such as ${example}.`
          : `What it acts on: one name, or several in brackets, such as ${example}.`
        : undefined;
    case "members":
      return xml ? `The names of the boxes it frames, separated by spaces, such as ${example ?? "web database"}.` : `The names of the boxes it frames, in brackets, such as ${example ?? "[web, database]"}.`;
    case "duration":
      return "A time with its unit, such as 400ms or 1.5s.";
    case "rotate":
      return "Degrees, such as 15deg.";
    case "view":
      return "The identifier of a view.";
    case "asset":
      return "A drawing of an imported asset set, as its alias and its identifier, such as shapes.cylinder. Its color is the stroke.";
    default:
      return undefined;
  }
}

/** The keys a box drawn by an asset does not take, since its drawing decides them (decision record 35, `LCL-S017`). */
const NOT_WITH_AN_ASSET: ReadonlySet<string> = new Set(["shape", "fill"]);

/** The label of a key: its name in words. */
export function labelOf(name: string): string {
  const label = LABELS[name] ?? name.replaceAll("-", " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * The words a value written as LCL says: a quoted text without its quotes, a plain text as it
 * is; null for a text written on several lines, which only the code changes.
 *
 * @example
 * wordsOf('"4 Transport"'); // "4 Transport"
 * wordsOf("'It''s'"); // "It's"
 */
export function wordsOf(written: string): string | null {
  if (written.startsWith('"')) {
    try {
      return JSON.parse(written) as string;
    } catch {
      return null;
    }
  }
  if (written.startsWith("'")) return written.slice(1, -1).replaceAll("''", "'");
  if (written.startsWith("|") || written.startsWith(">")) return null;
  return written;
}

/** The two numbers of a pair, written `[x, y]` in YAML and `x, y` in XML, or null when one is not a number. */
function pairOf(written: string, spelling: Spelling): readonly [string, string] | null {
  const number = String.raw`\s*(-?\d+(?:\.\d+)?)\s*`;
  const pattern = spelling === "xml" ? new RegExp(`^${number},${number}$`) : new RegExp(`^\\[${number},${number}\\]$`);
  const match = pattern.exec(written);
  return match?.[1] !== undefined && match[2] !== undefined ? [match[1], match[2]] : null;
}

/** A pair of numbers as the document's spelling writes it. */
function pairText(first: string, second: string, spelling: Spelling): string {
  return spelling === "xml" ? `${first}, ${second}` : `[${first}, ${second}]`;
}

/**
 * How the inspector shows one key that `describe` gave, in the spelling of its document. A
 * value written as an expression, or on several lines, is shown as the text written, to be
 * changed as the document writes it.
 *
 * @example
 * fieldOf({ name: "at", kind: "point", value: "760, 490", example: "760, 490", ... }, "xml"); // { kind: "pair", pair: ["760", "490"], pairLabels: ["X", "Y"], ... }
 * fieldOf({ name: "at", kind: "point", value: "[760, 490]", example: "[760, 490]", ... }, "yaml"); // the same pair
 */
export function fieldOf(key: KeyDescription, spelling: Spelling = "yaml"): InspectorField {
  const written = key.value ?? "";
  const help = helpOf(key.name, spelling, key.example);
  const base = {
    key: key.name,
    label: labelOf(key.name),
    choices: key.choices,
    required: key.required,
    basic: key.basic,
    written: key.value !== null,
    spelling,
    ...(help ? { help } : {}),
  };
  switch (key.kind) {
    case "text": {
      // XML holds the words themselves; YAML may quote them, or write a block of lines.
      const words = key.value === null ? "" : spelling === "xml" ? (written.includes("\n") ? null : written) : wordsOf(written);
      return words === null ? { ...base, kind: "source", value: written } : { ...base, kind: "text", value: words };
    }
    case "number":
    case "length":
      return { ...base, kind: /^-?\d+(\.\d+)?$/.test(written) || key.value === null ? "number" : "source", value: written };
    case "point":
    case "size":
    case "range": {
      const pair = key.value === null ? (["", ""] as const) : pairOf(written, spelling);
      return pair ? { ...base, kind: "pair", value: written, pair, pairLabels: PAIR_LABELS[key.name] ?? ["First", "Second"] } : { ...base, kind: "source", value: written };
    }
    case "choice":
      return { ...base, kind: "choice", value: written };
    case "boolean":
      return { ...base, kind: "choice", value: written, choices: ["true", "false"] };
    case "identifier":
      return { ...base, kind: "identifier", value: written, help: "A change renames it everywhere the document names it." };
    case "list":
      // A list of names is one value, `web database` in XML; a list of parts is the code's.
      return key.example === null ? { ...base, kind: "structure", value: written } : { ...base, kind: "source", value: written };
    case "object":
    case "action":
    case "extensions":
      return { ...base, kind: "structure", value: written };
    default:
      return { ...base, kind: "source", value: written };
  }
}

/**
 * What a part uses where the document writes nothing, said in the empty field: for a box, the
 * name of the thing it shows for its text and the theme for its colors; for a scene, the view
 * it starts in.
 *
 * @example
 * inheritedOf(plan, "views/v/appearances/pod"); // { text: "Pod, the name", fill: "From the theme", stroke: "From the theme" }
 * inheritedOf(osi, "stories/main/scenes/across-the-cable"); // { view: "hosts, from before" }
 */
export function inheritedOf(plan: Plan, part: string): Readonly<Record<string, string>> {
  const [root, viewId, , name] = part.split("/");
  if (root === "stories") {
    // A scene that names no view starts in the one every path into it leaves it in.
    const view = plan.stories.find((each) => each.id === viewId)?.scenes.find((each) => each.id === name)?.view;
    return view ? { view: `${view}, from before` } : {};
  }
  if (root !== "views") return {};
  const appearance = plan.views.find((each) => each.id === viewId)?.appearances.find((each) => each.name === name);
  if (!appearance) return {};
  const named = appearance.entity
    ? plan.model.entities.find((each) => each.id === appearance.entity)?.title
    : appearance.relation
      ? plan.model.relations.find((each) => each.id === appearance.relation)?.label
      : undefined;
  return { ...(named ? { text: `${named}, the name` } : {}), fill: "From the theme", stroke: "From the theme" };
}

/**
 * The fields of a description: the basic ones, and the others for "Advanced", each empty one
 * saying what is used instead. A box drawn by an asset shows its asset first and no shape or
 * fill, which its drawing decides.
 */
export function fieldsOf(described: Described, inherited: Readonly<Record<string, string>> = {}): { readonly basic: readonly InspectorField[]; readonly advanced: readonly InspectorField[] } {
  const keys = described.description?.keys ?? [];
  const spelling = described.description?.spelling ?? "yaml";
  // A box drawn by an asset shows its asset first among the basic keys, and no shape or fill.
  const drawn = keys.some((key) => key.name === "asset" && key.value !== null);
  const fields = keys
    .filter((key) => !drawn || !NOT_WITH_AN_ASSET.has(key.name))
    .map((key) => {
      const field = fieldOf(key, spelling);
      const placed = drawn && field.key === "asset" ? { ...field, basic: true } : field;
      if (placed.written) return placed;
      return { ...placed, placeholder: inherited[placed.key] ?? "Not set" };
    });
  const basic = fields.filter((field) => field.basic);
  return { basic: [...basic.filter((field) => field.key === "asset"), ...basic.filter((field) => field.key !== "asset")], advanced: fields.filter((field) => !field.basic) };
}

/** What a field gives when it is changed: the text typed, or the two numbers of a pair. */
export type FieldInput = string | readonly [string, string];

/**
 * The operations that write what was typed into a field: a `set`, a `remove` when the field is
 * emptied, a `rename` for an identifier, nothing when the value did not change; the reason
 * when the value cannot be written.
 *
 * @example
 * fieldOperations("views/stack/appearances/transport", field, ["700", "490"]); // in XML: [{ op: "set", path: ".../at", value: { written: "700, 490" } }]
 * // in YAML the same edit writes { written: "[700, 490]" }
 */
export function fieldOperations(part: string, field: InspectorField, input: FieldInput): readonly Operation[] | { readonly refused: string } {
  const path = `${part}/${field.key}`;
  const typed: string | readonly [string, string] = typeof input === "string" ? input.trim() : [input[0].trim(), input[1].trim()];
  const empty = typeof typed === "string" ? typed === "" : typed.every((each) => each === "");
  if (empty) {
    if (!field.written) return [];
    if (field.required) return { refused: `${field.label} is required here, so it cannot be emptied.` };
    return [{ op: "remove", path }];
  }
  switch (field.kind) {
    case "text":
      return typed === field.value ? [] : [{ op: "set", path, value: { text: typed as string } }];
    case "number":
      if (!/^-?\d+(\.\d+)?$/.test(typed as string)) return { refused: `${field.label} takes a number, such as 4.` };
      return typed === field.value ? [] : [{ op: "set", path, value: { written: typed as string } }];
    case "pair": {
      const [first, second] = typed as readonly [string, string];
      const labels = field.pairLabels ?? ["First", "Second"];
      for (const [at, each] of [first, second].entries()) {
        if (!/^-?\d+(\.\d+)?$/.test(each)) return { refused: `${labels[at]} of ${field.label.toLowerCase()} takes a number, such as 120.` };
      }
      if (field.pair && first === field.pair[0] && second === field.pair[1]) return [];
      return [{ op: "set", path, value: { written: pairText(first, second, field.spelling) } }];
    }
    case "identifier": {
      if (typed === field.value) return [];
      if (!field.written) return [{ op: "set", path, value: { written: typed as string } }];
      return [{ op: "rename", from: field.value, to: typed as string }];
    }
    case "choice":
    case "source":
      return typed === field.value ? [] : [{ op: "set", path, value: { written: typed as string } }];
    case "structure":
      return { refused: field.spelling === "xml" ? `${field.label} holds elements of its own. Change it in the code.` : `${field.label} is a list or a mapping. Change it in the code.` };
  }
}

/**
 * The shortcuts a part offers beside its fields (design 10, decisions 14 and 18): "Use the name
 * everywhere" when a view writes its own text for a thing that has a name, and "Return to
 * automatic layout" when a box of a laid-out view writes its own place.
 *
 * @example
 * shortcutsOf(plan, "views/stack/appearances/transport"); // [{ label: "Use the name everywhere", note: "This view says it differently: ...", operations: [...] }]
 */
export function shortcutsOf(plan: Plan, part: string): readonly { readonly label: string; readonly note: string; readonly done: string; readonly operations: readonly Operation[] }[] {
  const [root, viewId, , name] = part.split("/");
  if (root !== "views") return [];
  const view = plan.views.find((each) => each.id === viewId);
  const appearance = view?.appearances.find((each) => each.name === name);
  if (!view || !appearance || appearance.members) return [];
  const found: { label: string; note: string; done: string; operations: readonly Operation[] }[] = [];
  const text = appearance.properties["text"];
  const entity = appearance.entity ? plan.model.entities.find((each) => each.id === appearance.entity) : undefined;
  if (typeof text === "string" && entity?.title && text !== entity.title) {
    found.push({
      label: "Use the name everywhere",
      note: `This view says it differently: "${text}", where the name is "${entity.title}".`,
      done: `This view now says the name, ${entity.title}.`,
      operations: [{ op: "remove", path: `${part}/text` }],
    });
  }
  const layout = view.properties["layout"];
  if (typeof layout === "string" && appearance.properties["at"] !== undefined && !appearance.relation) {
    found.push({
      label: "Return to automatic layout",
      note: `This box writes its own place, where the view lays out the others ${layout}.`,
      done: `${appearance.entity ? (plan.model.entities.find((each) => each.id === appearance.entity)?.title ?? name) : name} returns to the automatic layout.`,
      operations: [{ op: "remove", path: `${part}/at` }],
    });
  }
  return found;
}

/**
 * The selection after an edit of the inspector, when the edit gives a part a new name, so the
 * selection stays on the thing edited; undefined when it keeps its name. A `rename` renames
 * the identifier in every selected path. An identifier written for the first time, such as
 * the `id` of an appearance, which a view then names it by, renames the part edited.
 *
 * @example
 * followedSelection(["views/canvas/appearances/box"], "views/canvas/appearances/box",
 *   { kind: "identifier", written: false } as InspectorField,
 *   [{ op: "set", path: "views/canvas/appearances/box/id", value: { source: "kettle" } }]);
 * // ["views/canvas/appearances/kettle"]
 */
export function followedSelection(selection: readonly string[], part: string, field: InspectorField, operations: readonly Operation[]): readonly string[] | undefined {
  const rename = operations.find((operation) => operation.op === "rename");
  if (rename && rename.op === "rename") {
    return selection.map((path) => path.split("/").map((segment) => (segment === rename.from ? rename.to : segment)).join("/"));
  }
  if (field.kind !== "identifier") return undefined;
  const named = operations.find((operation) => operation.op === "set" && operation.path === `${part}/id`);
  if (!named || named.op !== "set" || !("source" in named.value)) return undefined;
  const renamed = `${part.slice(0, part.lastIndexOf("/") + 1)}${named.value.source}`;
  return selection.map((path) => (path === part ? renamed : path));
}

/**
 * The scene on screen after an edit of the inspector: the same scene under its new name when
 * the edit renames it or its story, so the canvas stays on it; `place` itself otherwise.
 *
 * @example
 * followedPlace({ story: "main", scene: "scene-2" }, [{ op: "rename", from: "scene-2", to: "brew" }]);
 * // { story: "main", scene: "brew" }
 */
export function followedPlace<Place extends { readonly story: string; readonly scene: string }>(place: Place | null, operations: readonly Operation[]): Place | null {
  const rename = operations.find((operation) => operation.op === "rename");
  if (!place || !rename || rename.op !== "rename") return place;
  if (place.story !== rename.from && place.scene !== rename.from) return place;
  return { ...place, story: place.story === rename.from ? rename.to : place.story, scene: place.scene === rename.from ? rename.to : place.scene };
}
