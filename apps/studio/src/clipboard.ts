// Duplicate, copy and paste on the canvas (design 2, decision 3). A copy holds the text of
// each appearance as the document writes it, and of the entity it shows, so a paste writes the
// same keys, comments of the item aside, with a place moved by `PASTE_OFFSET` units. A view
// draws one node for one entity, the runtime keying a node by its entity so that a morph can
// follow it: a paste into a view that does not show the entity yet shows the same entity
// there, as a cut and a paste carry a box to another view; otherwise, as a duplicate always
// does, the paste makes a new entity like the first, with a fresh id, as tools built on a
// model do (IcePanel, Structurizr). An appearance with only an `id` takes a fresh `id`. A
// scene starts empty and shows what it reveals, and the canvas shows the end of a scene, so a
// paste ends that scene with one `reveal` of the copies: what is put on the canvas is seen
// there, and the storyboard is where the moment of its entrance is chosen.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt } from "@lonely-chart/visual-runtime";

import { type Unmovable, appearanceOf } from "./move.ts";
import { titleOf } from "./selection.ts";

/** How far a paste or a duplicate moves its copy from the last one, in scene units, right and down. */
export const PASTE_OFFSET = 20;

/** One appearance copied: its name, its text in the document, its place when it is two numbers, and the entity it shows. */
export interface ClipItem {
  readonly name: string;
  readonly title: string;
  readonly text: string;
  readonly at: readonly [number, number] | null;
  /** The entity the appearance shows, and the text of the entity's item, empty when it has none. */
  readonly entity?: { readonly id: string; readonly text: string } | undefined;
}

/** What a copy holds. */
export interface Clip {
  readonly items: readonly ClipItem[];
}

/** An appearance that can be copied: its path, name, title and place, and the path of the entity it shows. */
export interface Copyable {
  readonly entity?: { readonly id: string; readonly path: string } | undefined;
  readonly path: string;
  readonly name: string;
  readonly title: string;
  readonly at: readonly [number, number] | null;
}

/**
 * The appearances of the nodes `keys` that a copy takes, in the order of the selection; the
 * first refusal otherwise. A connector follows its boxes and a group stands around its
 * members, so neither is copied alone.
 *
 * @example
 * copyables(plan, "stack", ["transport"]); // [{ path: "views/stack/appearances/transport", name: "transport", title: "Transport", at: [760, 490] }]
 */
export function copyables(plan: Plan, view: string | null, keys: readonly string[]): Copyable[] | Unmovable {
  const found: Copyable[] = [];
  for (const key of keys) {
    const each = appearanceOf(plan, view, key, "copy");
    if ("refused" in each) {
      if (each.refused.startsWith("A connector")) return { key, refused: "A connector follows the boxes it joins, so it is not copied alone." };
      return each;
    }
    if (found.some((copied) => copied.path === each.path)) continue;
    const at = appearanceAt(each.appearance);
    const entity = each.appearance.entity;
    found.push({
      path: each.path,
      name: each.appearance.name,
      title: titleOf(plan, each.path),
      at: at ? [at[0], at[1]] : null,
      ...(entity ? { entity: { id: entity, path: `model/entities/${entity}` } } : {}),
    });
  }
  return found;
}

/**
 * Every identifier the document already uses, which a pasted `id` must not take: the
 * entities, relations, views, stories, scenes and objectives, and the names of every
 * appearance.
 *
 * @example
 * takenNames(plan).has("transport"); // true
 */
export function takenNames(plan: Plan): Set<string> {
  const taken = new Set<string>();
  for (const entity of plan.model.entities) taken.add(entity.id);
  for (const relation of plan.model.relations) taken.add(relation.id);
  for (const view of plan.views) {
    taken.add(view.id);
    for (const appearance of view.appearances) taken.add(appearance.name);
  }
  for (const story of plan.stories) {
    taken.add(story.id);
    for (const scene of story.scenes) taken.add(scene.id);
  }
  return taken;
}

/**
 * A name free in `taken`, from `base` and the smallest number from 2 that makes it free:
 * `transport-2`, then `transport-3`. A base that already ends in a number counts on from it.
 *
 * @example
 * freshName(new Set(["transport", "transport-2"]), "transport"); // "transport-3"
 */
export function freshName(taken: ReadonlySet<string>, base: string): string {
  const numbered = /^(.*)-(\d+)$/.exec(base);
  const stem = numbered?.[1] ?? base;
  let count = numbered ? Number(numbered[2]) + 1 : 2;
  while (taken.has(`${stem}-${count}`)) count += 1;
  return `${stem}-${count}`;
}

/**
 * The text of an item as a value of its own: the lines after the first lose the indentation
 * they share, which the item had from its place in the document.
 *
 * @example
 * itemText("entity: pod\n        at: [0, 0]"); // "entity: pod\nat: [0, 0]"
 */
export function itemText(text: string): string {
  const [first = "", ...rest] = text.split("\n");
  const indents = rest.filter((line) => line.trim() !== "").map((line) => line.length - line.trimStart().length);
  const shared = indents.length === 0 ? 0 : Math.min(...indents);
  return [first, ...rest.map((line) => line.slice(Math.min(shared, line.length - line.trimStart().length)))].join("\n");
}

/**
 * The text of an entity's item with its own `id` changed to `name`: the first `id` of the
 * item, which is its own; null when the item does not write it.
 *
 * @example
 * renamedItem("{id: pod, title: Pod}", "pod", "pod-2"); // "{id: pod-2, title: Pod}"
 */
export function renamedItem(text: string, id: string, name: string): string | null {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const own = new RegExp(`(^|[{,\\n]\\s*)id:\\s*${escaped}(?=\\s*(?:[,}\\n#]|$))`);
  return own.test(text) ? text.replace(own, `$1id: ${name}`) : null;
}

/** The edit of a paste, the names it gives, and the paths of the copies. */
export interface Paste {
  readonly operations: readonly Operation[];
  readonly names: readonly string[];
  readonly paths: readonly string[];
}

/**
 * The operations that paste `clip` at the end of the appearances of the canvas `view`, each
 * copy, when its place is two numbers, moved by `offset` units right and down, or by `[dx, dy]`
 * for a drag with Alt. A copy shows
 * the same entity when the view does not show it yet, unless `newEntities`; otherwise a new
 * entity like it, added at the end of the model. An entity the document lacks, as when the
 * copy came from another document or from the library, comes with its box, under its own name
 * when it is free. With `keepFreeNames`, an appearance with only an `id` keeps it when it is
 * free, as a placed entry of the library does. The copies are added at the end of the view,
 * so they are drawn over what is there, and revealed at the end of `scene` when it is given.
 *
 * @example
 * pasteOperations(plan, "stack", clip, 20, { newEntities: true }).operations;
 * // add model/entities, add views/stack/appearances, set .../#8/entity, set .../#8/at to [780, 510]
 */
export function pasteOperations(
  plan: Plan,
  view: string,
  clip: Clip,
  offset: number | readonly [number, number],
  options: {
    readonly newEntities?: boolean;
    readonly keepFreeNames?: boolean;
    /** Whether the document writes a list `model/entities`; true when absent. */
    readonly entitiesWritten?: boolean;
    readonly scene?: { readonly story: string; readonly scene: string };
  } = {},
): Paste | { readonly refused: string } {
  const shown = plan.views.find((each) => each.id === view);
  if (!shown) return { refused: "There is no view on screen to paste into." };
  if (shown.kind !== "canvas") return { refused: `A view of kind ${shown.kind} draws its parts from its source. Paste into a canvas view.` };
  const taken = takenNames(plan);
  const [offsetX, offsetY] = typeof offset === "number" ? [offset, offset] : offset;
  const operations: Operation[] = [];
  const names: string[] = [];
  const paths: string[] = [];
  const shownEntities = new Set(shown.appearances.flatMap((each) => (each.entity ? [each.entity] : [])));
  const modelled = new Set(plan.model.entities.map((each) => each.id));
  // The items of the entities the paste adds, written before the boxes that show them.
  const entities: string[] = [];
  for (const [index, item] of clip.items.entries()) {
    const list = `views/${view}/appearances`;
    const added = `${list}/#${shown.appearances.length + index + 1}`;
    operations.push({ op: "add", path: list, value: { source: itemText(item.text) } });
    let name: string;
    if (item.entity && !modelled.has(item.entity.id)) {
      // The document lacks the entity: it comes with the box, renamed only when its name is taken.
      const id = item.entity.id;
      name = taken.has(id) ? freshName(taken, id) : id;
      const entity = item.entity.text === "" ? null : name === id ? itemText(item.entity.text) : renamedItem(itemText(item.entity.text), id, name);
      if (entity === null) return { refused: `The entity ${id} is not in this document, and its text was not kept. Copy the box from a document that has it.` };
      entities.push(entity);
      if (name !== id) operations.push({ op: "set", path: `${added}/entity`, value: { text: name } });
    } else if (item.entity && !options.newEntities && !shownEntities.has(item.entity.id)) {
      // The view does not show the entity yet: the copy shows the same entity.
      name = item.entity.id;
    } else if (item.entity) {
      name = freshName(taken, item.entity.id);
      const entity = item.entity.text === "" ? null : renamedItem(itemText(item.entity.text), item.entity.id, name);
      if (entity === null) return { refused: `The entity ${item.entity.id} could not be copied from the code. Correct the code first.` };
      entities.push(entity);
      operations.push({ op: "set", path: `${added}/entity`, value: { text: name } });
    } else if (options.keepFreeNames && !taken.has(item.name)) {
      name = item.name;
    } else {
      name = freshName(taken, item.name);
      operations.push({ op: "set", path: `${added}/id`, value: { text: name } });
    }
    taken.add(name);
    if (item.entity) shownEntities.add(name);
    if (item.at) operations.push({ op: "set", path: `${added}/at`, value: { source: `[${item.at[0] + offsetX}, ${item.at[1] + offsetY}]` } });
    names.push(name);
    paths.push(`${list}/${name}`);
  }
  if (entities.length > 0) {
    // A document without the list gets it with the first item, written as a list of one.
    const listed: Operation[] = entities.map((source) => ({ op: "add", path: "model/entities", value: { source } }));
    const [first] = entities;
    if (options.entitiesWritten === false && first !== undefined) listed[0] = { op: "set", path: "model/entities", value: { source: listOfOne(first) } };
    operations.unshift(...listed);
  }
  if (options.scene && names.length > 0) {
    const reveal = names.length === 1 ? (names[0] ?? "") : `[${names.join(", ")}]`;
    operations.push({ op: "add", path: `stories/${options.scene.story}/scenes/${options.scene.scene}/actions`, value: { source: `reveal: ${reveal}` } });
  }
  return { operations, names, paths };
}

/**
 * A list of one item, in the form its text allows: in brackets for an item on one line, as a
 * block for an item of several lines.
 *
 * @example
 * listOfOne("{id: pod}"); // "[{id: pod}]"
 * listOfOne("id: pod\ntitle: Pod"); // "- id: pod\n  title: Pod"
 */
export function listOfOne(item: string): string {
  return item.includes("\n") ? `- ${item.split("\n").join("\n  ")}` : `[${item}]`;
}

/**
 * What the status line says of a copy, a cut, a paste or a duplicate.
 *
 * @example
 * spokenClip("Duplicated", ["Transport"], ["transport-2"]); // "Duplicated Transport as transport-2."
 */
export function spokenClip(verb: string, titles: readonly string[], names: readonly string[] = []): string {
  const list = (items: readonly string[]) => (items.length === 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
  return names.length === 0 ? `${verb} ${list(titles)}.` : `${verb} ${list(titles)} as ${list(names)}.`;
}
