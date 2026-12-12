// What is selected, said three ways: as paths of the document, which the editor's core keeps
// (design 10, contract 2); as the keys of the nodes the canvas draws; and as a place in the
// code. This module turns one into the other, with no state, so the code and the canvas show
// the same selection (design 2, decision 6).
import type { Plan } from "@lonely-chart/contracts";
import { keyOf } from "@lonely-chart/visual-runtime";

/**
 * The selectable path that holds `path`: an appearance of a view, an entity or a relation of
 * the model, or null for any other part of the document. The compiler's `pathAt` gives the
 * innermost path, such as a property of an appearance, and the selection is the thing it
 * belongs to.
 *
 * @example
 * selectable("views/stack/appearances/transport/properties/at"); // "views/stack/appearances/transport"
 * selectable("model/entities/transport/title"); // "model/entities/transport"
 * selectable("document/title"); // null
 */
export function selectable(path: string | null): string | null {
  if (path === null) return null;
  const parts = path.split("/");
  if (parts[0] === "views" && parts[2] === "appearances" && parts.length >= 4) return parts.slice(0, 4).join("/");
  if (parts[0] === "model" && (parts[1] === "entities" || parts[1] === "relations") && parts.length >= 3) return parts.slice(0, 3).join("/");
  return null;
}

/**
 * The keys of the nodes that show what a path selects: the node of an appearance; or, for an
 * entity or a relation of the model, its node in every view, since a node of an entity or a
 * relation is keyed by its identifier.
 *
 * @example
 * keysOf(plan, "views/stack/appearances/transport"); // ["transport"]
 * keysOf(plan, "views/stack/appearances/osi-label"); // ["stack/osi-label"]
 */
export function keysOf(plan: Plan, path: string): string[] {
  const parts = path.split("/");
  if (parts[0] === "model" && parts.length === 3 && parts[2]) return [parts[2]];
  if (parts[0] !== "views" || parts[2] !== "appearances" || parts.length !== 4) return [];
  const view = plan.views.find((each) => each.id === parts[1]);
  const appearance = view?.appearances.find((each) => each.name === parts[3]);
  return view && appearance ? [keyOf(view.id, appearance)] : [];
}

/**
 * The path of the appearance a node of the canvas draws, looked for in the view on screen
 * first, then in every view; null for a node no appearance writes, such as a part of a Mermaid
 * drawing that the document does not name.
 *
 * @example
 * pathOfKey(plan, "stack", "transport"); // "views/stack/appearances/transport"
 */
export function pathOfKey(plan: Plan, view: string | null, key: string): string | null {
  const views = [...plan.views].sort((a, b) => Number(b.id === view) - Number(a.id === view));
  for (const each of views) {
    const appearance = each.appearances.find((candidate) => keyOf(each.id, candidate) === key);
    if (appearance) return `views/${each.id}/appearances/${appearance.name}`;
  }
  return null;
}

/**
 * How a screen reader hears the selection: the title of what is selected, or that nothing is.
 *
 * @example
 * spokenSelection(plan, ["views/stack/appearances/transport"]); // "Transport is selected."
 */
export function spokenSelection(plan: Plan, paths: readonly string[]): string {
  if (paths.length === 0) return "Nothing is selected.";
  const names = paths.map((path) => titleOf(plan, path));
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `${list} ${names.length === 1 ? "is" : "are"} selected.`;
}

/**
 * The name a person knows a selected thing by: the entity's title, the relation's label, the
 * appearance's own text, or its name in the document.
 *
 * @example
 * titleOf(plan, "views/stack/appearances/transport"); // "Transport"
 */
export function titleOf(plan: Plan, path: string): string {
  const parts = path.split("/");
  const named = (id: string | undefined | null) =>
    id ? (plan.model.entities.find((each) => each.id === id)?.title ?? plan.model.relations.find((each) => each.id === id)?.label ?? id) : undefined;
  if (parts[0] === "model") return named(parts[2]) ?? path;
  const view = plan.views.find((each) => each.id === parts[1]);
  const appearance = view?.appearances.find((each) => each.name === parts[3]);
  const text = appearance?.properties?.["text"];
  return named(appearance?.entity ?? appearance?.relation) ?? (typeof text === "string" ? text : undefined) ?? parts[3] ?? path;
}
