// Group and ungroup on the canvas (design 2, decision 3; design 6). A group is an appearance
// with `members` and a frame; it is written before its first member, so the frame is drawn
// under them, and revealed at the end of the scene on screen, since a scene shows only what
// it reveals. Ungrouping removes the group and puts its members where the document named it:
// in a `reveal`, `hide`, `spotlight`, `zoom`, `pan` or `fade`, which stand for a group and its
// members alike, and in the `members` of a group around it. A `move` takes a group as one
// block, its `to` the corner of the members' bounds, so its meaning would change: it is
// refused, with the reason.
import type { Operation, Plan } from "@lonely-chart/contracts";

import { freshName, takenNames } from "./clipboard.ts";
import type { Unmovable } from "./move.ts";
import { pathOfKey, titleOf } from "./selection.ts";

/** A group to make: its operations, its name, its path, and the titles of its members. */
export interface Grouping {
  readonly operations: readonly Operation[];
  readonly name: string;
  readonly path: string;
  readonly titles: readonly string[];
}

/**
 * The operations that group the nodes `keys` of the canvas `view`: a group named `group`, or
 * the first free `group-<n>`, with a rectangle for its frame, written before its first member,
 * and a `reveal` of it at the end of `scene` when it is given.
 *
 * @example
 * grouping(plan, "v", ["v/a", "v/b"], { story: "main", scene: "only" });
 * // add {id: group, members: [a, b], shape: rectangle} at 1; add reveal: group
 */
export function grouping(plan: Plan, view: string | null, keys: readonly string[], scene?: { readonly story: string; readonly scene: string }): Grouping | Unmovable {
  const shown = plan.views.find((each) => each.id === view);
  const first = keys[0] ?? "";
  if (!shown) return { key: first, refused: "There is no view on screen to group in." };
  if (shown.kind !== "canvas") return { key: first, refused: `A view of kind ${shown.kind} draws its parts from its source. Group them in the source.` };
  const members: string[] = [];
  const titles: string[] = [];
  let at = Number.POSITIVE_INFINITY;
  for (const key of keys) {
    const path = pathOfKey(plan, view, key);
    const index = shown.appearances.findIndex((each) => `views/${shown.id}/appearances/${each.name}` === path);
    const appearance = shown.appearances[index];
    if (!path || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so it cannot be grouped." };
    if (appearance.relation && !appearance.entity) return { key, refused: "A connector follows the boxes it joins, so it is not grouped." };
    if (members.includes(appearance.name)) continue;
    members.push(appearance.name);
    titles.push(titleOf(plan, path));
    at = Math.min(at, index + 1);
  }
  if (members.length < 2) return { key: first, refused: "Select two boxes or more to group them." };
  const taken = takenNames(plan);
  const name = taken.has("group") ? freshName(taken, "group") : "group";
  const operations: Operation[] = [
    { op: "add", path: `views/${shown.id}/appearances`, position: at, value: { source: `{id: ${name}, members: [${members.join(", ")}], shape: rectangle}` } },
  ];
  if (scene) operations.push({ op: "add", path: `stories/${scene.story}/scenes/${scene.scene}/actions`, value: { source: `reveal: ${name}` } });
  return { operations, name, path: `views/${shown.id}/appearances/${name}`, titles };
}

/** A group to take apart: its path, its name, and its members' names and paths. */
export interface Ungroupable {
  readonly key: string;
  readonly path: string;
  readonly view: string;
  readonly name: string;
  readonly members: readonly string[];
  readonly titles: readonly string[];
}

/**
 * The group drawn as the node `key` of the view on screen; the reason when it is not a group.
 *
 * @example
 * ungroupable(plan, "hosts", "hosts/sender-stack").members; // ["application", ..., "physical"]
 */
export function ungroupable(plan: Plan, view: string | null, key: string): Ungroupable | Unmovable {
  const path = pathOfKey(plan, view, key);
  const [, viewId, , name] = path?.split("/") ?? [];
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!path || !shown || !appearance || !name || !viewId) return { key, refused: "This part is drawn by no appearance of the document, so there is nothing to ungroup." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} draws its parts from its source. Change the source to ungroup them.` };
  if (!appearance.members) return { key, refused: "This is not a group. Select the frame of a group to ungroup it." };
  const members = appearance.members;
  return { key, path, view: viewId, name, members, titles: members.map((member) => titleOf(plan, `views/${viewId}/appearances/${member}`)) };
}

/** A place where the text names the group, and the path the compiler says holds it. */
export interface Mention {
  readonly index: number;
  readonly path: string | null;
}

/**
 * The spelling of a document's text: XML when its first character is `<`, as the compiler
 * reads a text with no name.
 *
 * @example
 * spellingOf('<?xml version="1.0"?>\n<lcl …>'); // "xml"
 */
export function spellingOf(source: string): "yaml" | "xml" {
  return source.replace(/^\uFEFF/, "").trimStart().startsWith("<") ? "xml" : "yaml";
}

/**
 * Every place of `source` that names the group `name`, alone or after its view and a `/`,
 * outside comments: where the studio asks the compiler which path holds it.
 *
 * @example
 * mentionsOf("reveal: [a, group] # the group", "group"); // [{ start: 12, end: 17, view: null }]
 */
export function mentionsOf(source: string, name: string): { readonly start: number; readonly end: number; readonly view: string | null }[] {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?<![\\w-])(?:([\\w-]+)/)?${escaped}(?![\\w-])`, "g");
  const found: { start: number; end: number; view: string | null }[] = [];
  for (const match of source.matchAll(pattern)) {
    const start = match.index ?? 0;
    const line = source.slice(source.lastIndexOf("\n", start - 1) + 1, start);
    if (/(^|\s)#/.test(line)) continue;
    found.push({ start, end: start + match[0].length, view: match[1] ?? null });
  }
  return found;
}

const DISTRIBUTED = new Set(["reveal", "hide", "spotlight", "zoom", "pan", "fade"]);

/**
 * The operations that ungroup `group`: each mention in a reveal, hide, spotlight, zoom, pan,
 * fade or `members` names its members instead, from the last to the first so the places stay
 * true, then the group is removed; the reason when a mention cannot be rewritten.
 *
 * @example
 * ungroupOperations(group, [{ start: 568, end: 573, view: null, path: "stories/main/scenes/only/actions/#2/reveal" }]);
 * // [splice 568..573 "[a, b]", remove views/v/appearances/group]
 * ungroupOperations(group, mentions, "xml");
 * // in a document of XML the members are an attribute's words: [splice 568..573 "a b", …]
 */
export function ungroupOperations(
  group: Ungroupable,
  mentions: readonly { readonly start: number; readonly end: number; readonly view: string | null; readonly path: string | null }[],
  spelling: "yaml" | "xml" = "yaml",
): Operation[] | { readonly refused: string } {
  const splices: Operation[] = [];
  for (const mention of mentions) {
    const path = mention.path ?? "";
    if (path === `${group.path}/id` || path === group.path) continue;
    const segments = path.split("/");
    const inActions = segments[0] === "stories" && segments.includes("actions");
    const inMembers = segments[0] === "views" && segments[4] === "members";
    const key = inActions ? (segments[segments.indexOf("actions") + 2] ?? "") : inMembers ? "members" : "";
    if (inActions && key === "move") return { refused: "A move of a scene takes this group as one block. Change that move in the code first." };
    if (inActions && !DISTRIBUTED.has(key)) return { refused: `A ${key} of a scene names this group. Change it in the code first.` };
    if (!inActions && !inMembers) continue;
    const names = group.members.map((member) => (mention.view ? `${mention.view}/${member}` : member));
    // In YAML a single target becomes a list, and inside a list the members take the group's
    // place; in XML a list is the words of its attribute, alone or not.
    const alone = segments.at(-1) === key;
    const text = spelling === "xml" ? names.join(" ") : alone ? `[${names.join(", ")}]` : names.join(", ");
    splices.push({ op: "splice", start: mention.start, end: mention.end, text });
  }
  splices.sort((one, other) => (other.op === "splice" && one.op === "splice" ? other.start - one.start : 0));
  return [...splices, { op: "remove", path: group.path }];
}
