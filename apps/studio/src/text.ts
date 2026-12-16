// The text of a box, edited in place on the canvas (design 10, decision 18). The edit changes
// the value that produced the words on screen, as a drag changes the place (decision 14): the
// `text` the view writes, or, when the view writes none, the title of the entity, which every
// view that shows the entity by its name then says; for a connector, the label of its
// relation; for a box with neither, such as a drawing of the asset drawer, a text of its own.
// A box whose words come from the states of a component is changed in the code.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { textWidth } from "@lonely-chart/renderer-svg";
import { appearanceAt, appearanceSize } from "@lonely-chart/visual-runtime";

import type { Unmovable } from "./move.ts";
import { isContainer } from "./structure.ts";
import { pathOfKey, titleOf } from "./selection.ts";

/** Where the words of a box come from, and what they are now. */
export interface EditableText {
  readonly key: string;
  /** The path of the value the edit sets. */
  readonly path: string;
  readonly value: string;
  /** `view` for the text one view writes, `everywhere` for the title of an entity, `relation` for the label of a relation. */
  readonly scope: "view" | "everywhere" | "relation";
  /** The title said of the box, before the edit. */
  readonly title: string;
  /** Whether an empty text removes the value, which the box then does without. */
  readonly removable: boolean;
}

/**
 * Where the words of the node `key` of the view on screen come from; the reason when the
 * canvas cannot change them.
 *
 * @example
 * editableText(plan, "stack", "transport"); // { path: "views/stack/appearances/transport/text", value: "4 Transport", scope: "view", ... }
 */
export function editableText(plan: Plan, view: string | null, key: string): EditableText | Unmovable {
  const path = pathOfKey(plan, view, key);
  const [, viewId, , name] = path?.split("/") ?? [];
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!path || !shown || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so it has no text to change." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} takes its words from its source. Change them in the source.` };
  // A container's words are its title (design 11, decision 1).
  if (appearance.members && isContainer(appearance)) {
    const written = appearance.properties["text"];
    if (written !== undefined && typeof written !== "string") return { key, refused: "Its title is written as an expression, which the canvas does not change. Change it in the code." };
    return { key, path: `${path}/text`, value: typeof written === "string" ? written : "", scope: "view", title: titleOf(plan, path), removable: true };
  }
  if (appearance.members) return { key, refused: "A group has no words of its own. Change the text of its members." };
  const title = titleOf(plan, path);
  const written = appearance.properties["text"];
  if (appearance.relation && !appearance.entity) {
    const relation = plan.model.relations.find((each) => each.id === appearance.relation);
    if (!relation) return { key, refused: "This connector draws no relation of the model, so it has no label to change." };
    return { key, path: `model/relations/${relation.id}/label`, value: relation.label ?? "", scope: "relation", title, removable: true };
  }
  if (written !== undefined) {
    if (typeof written !== "string") return { key, refused: "Its text is written as an expression, which the canvas does not change. Change it in the code." };
    return { key, path: `${path}/text`, value: written, scope: "view", title, removable: appearance.entity !== undefined && appearance.entity !== null };
  }
  const entity = appearance.entity ? plan.model.entities.find((each) => each.id === appearance.entity) : undefined;
  // A box that shows no thing of the model and writes no text, such as a drawing placed from
  // the asset drawer, takes a text of its own, as a shape of draw.io or Excalidraw takes words
  // at a double click.
  if (!entity && !appearance.entity) return { key, path: `${path}/text`, value: "", scope: "view", title, removable: true };
  if (!entity) return { key, refused: "This box shows a thing the model does not hold, so it has no title to change. Give it a `text` in the code." };
  if (entity.component) return { key, refused: "Its words come from the states of its component. Change the states in the code." };
  return { key, path: `model/entities/${entity.id}/title`, value: entity.title ?? "", scope: "everywhere", title, removable: false };
}

/**
 * The operations that write `value` in place of the words of `text`: none when it does not
 * change; the removal of the value when it is empty and the box can do without it; the reason
 * when it cannot.
 *
 * @example
 * textOperations(transport, "Transport layer"); // [{ op: "set", path: "views/stack/appearances/transport/text", value: { text: "Transport layer" } }]
 */
export function textOperations(text: EditableText, value: string): Operation[] | { readonly refused: string } {
  const words = value.trim();
  if (words === text.value) return [];
  if (words === "") {
    if (text.removable) return [{ op: "remove", path: text.path }];
    return { refused: text.scope === "everywhere" ? "A thing of the model keeps a title. Type one, or press Escape." : "This box shows only its text. Type some, or press Escape." };
  }
  return [{ op: "set", path: text.path, value: { text: words } }];
}

/**
 * The operations that widen a box of shape `text` to hold `value` at its full size, as a text of
 * Excalidraw grows while it is typed: its width becomes {@link textWidth}, and its place moves
 * left by half of what it gains, so it keeps its middle. None for any other box, for words that
 * fit, or for a text whose place or size is not written as two numbers.
 *
 * @example
 * grownText(plan, { path: "views/canvas/appearances/text/text", ... }, "A browser asks a server");
 * // [set …/text/size [687, 80], set …/text/at [617, 142]]
 */
export function grownText(plan: Plan, text: EditableText, value: string): Operation[] {
  const words = value.trim();
  if (text.scope !== "view" || words === "" || !text.path.endsWith("/text")) return [];
  const path = text.path.slice(0, -"/text".length);
  const [, viewId, , name] = path.split("/");
  const appearance = plan.views.find((each) => each.id === viewId)?.appearances.find((each) => each.name === name);
  if (!appearance || appearance.properties["shape"] !== "text") return [];
  const at = appearanceAt(appearance);
  const size = appearanceSize(appearance);
  if (!at || !size) return [];
  const written = Number(appearance.properties["font-size"]);
  const width = textWidth(words, size[1], Number.isFinite(written) && written > 0 ? written : undefined, appearance.properties["font-family"] === "code" ? "code" : undefined);
  if (width <= size[0]) return [];
  const x = Math.round(at[0] - (width - size[0]) / 2);
  return [
    { op: "set", path: `${path}/size`, value: { source: `[${width}, ${size[1]}]` } },
    { op: "set", path: `${path}/at`, value: { source: `[${x}, ${at[1]}]` } },
  ];
}

/**
 * What the status line says of an edit of text.
 *
 * @example
 * spokenText(transport, "Transport layer"); // "Changed the text of Transport to Transport layer."
 */
export function spokenText(text: EditableText, value: string): string {
  const words = value.trim();
  if (text.scope === "everywhere") return `Renamed ${text.title} to ${words} in every view.`;
  if (text.scope === "relation") return words === "" ? `Took the label off ${text.title}.` : `Labeled ${text.title} ${words}.`;
  if (text.value === "" && words !== "") return `Wrote ${words} on ${text.title}.`;
  return words === "" ? `Took the text off ${text.title}; it shows its title.` : `Changed the text of ${text.title} to ${words}.`;
}
