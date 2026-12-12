// What a drag on the canvas edits (design 10, decision 14): the value that produced what is
// seen. In the end of the first scene, which the canvas shows, a box stands at the `at` of its
// appearance, or where automatic layout put it, unless a `move` of that scene took it
// elsewhere. This module says, with no state, whether a node can be moved, and writes the
// operations that move it, so the canvas and the keyboard share one rule.
import type { Appearance, Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt, keyOf, pathTo, sceneTitle } from "@lonely-chart/visual-runtime";

import { pathOfKey } from "./selection.ts";

/** A node that can be moved: the path of its appearance and where it stands now. */
export interface Movable {
  readonly key: string;
  readonly path: string;
  readonly at: readonly [number, number];
}

/** Why a node cannot be moved, said to the person. */
export interface Unmovable {
  readonly key: string;
  readonly refused: string;
}

/** The appearance that draws a node of a canvas, with its path; the reason otherwise. */
export interface Found {
  readonly path: string;
  readonly appearance: Appearance;
}

/**
 * The appearance that draws the node `key` of the view on screen, when the canvas can change
 * it: an appearance of a view of kind `canvas` that is neither a connector nor a group. `verb`
 * names the change in the reason, such as `move` or `turn`.
 *
 * @example
 * appearanceOf(plan, "stack", "transport", "move"); // { path: "views/stack/appearances/transport", appearance }
 */
export function appearanceOf(plan: Plan, view: string | null, key: string, verb: string): Found | Unmovable {
  const path = pathOfKey(plan, view, key);
  if (path === null) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  const [, viewId, , name] = path.split("/");
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!shown || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} places its parts from its source. Change the source to ${verb} them.` };
  if (appearance.relation) return { key, refused: "A connector follows the boxes it joins. Move one of them." };
  if (appearance.members) return { key, refused: `A group stands around its members. ${verb[0]?.toUpperCase()}${verb.slice(1)} the members.` };
  return { path, appearance };
}

/**
 * Whether the node `key` of the view on screen can be moved, and from where.
 *
 * @example
 * movable(plan, "stack", "main", "only-scene", "transport"); // { key, path: "views/stack/appearances/transport", at: [760, 490] }
 */
export function movable(plan: Plan, view: string | null, story: string, scene: string, key: string): Movable | Unmovable {
  const found = appearanceOf(plan, view, key, "move");
  if ("refused" in found) return found;
  const { path, appearance } = found;
  // A move in this scene, or in a scene a viewer passes through to reach it, places the box.
  const shown = plan.stories.find((each) => each.id === story);
  const walked = (shown ? pathTo(shown, scene) : undefined) ?? [scene];
  const mover = [...walked]
    .reverse()
    .map((id) => shown?.scenes.find((each) => each.id === id))
    .find((each) => each?.steps.some((step) => step.action === "move" && step.targets.includes(key)));
  if (mover) {
    const which = mover.id === scene ? "of the scene" : `of the scene ${sceneTitle(mover)}`;
    return { key, refused: `Its place at the end of this scene comes from a move ${which}. Change the \`to\` of that move in the code.` };
  }
  const at = appearanceAt(appearance);
  if (!at) return { key, refused: "Its place is an expression, which the studio does not solve from a drag yet. Change it in the code." };
  return { key, path, at: [at[0], at[1]] };
}

/**
 * Whether every node of `keys` can be moved, a group standing for its members (design 6), and
 * from where; the first refusal otherwise. A node named twice, itself and through its group,
 * moves once.
 *
 * @example
 * movables(plan, "hosts", "main", "two-hosts", ["hosts/sender-stack"]).length; // 7, the layers of the sender
 */
export function movables(plan: Plan, view: string | null, story: string, scene: string, keys: readonly string[]): Movable[] | Unmovable {
  const found: Movable[] = [];
  const seen = new Set<string>();
  const visit = (key: string, depth: number): Unmovable | null => {
    const path = pathOfKey(plan, view, key);
    const [, viewId, , name] = path?.split("/") ?? [];
    const shown = plan.views.find((each) => each.id === viewId);
    const group = shown?.appearances.find((each) => each.name === name)?.members;
    if (shown && group && depth < 8) {
      for (const member of group) {
        const appearance = shown.appearances.find((each) => each.name === member);
        if (!appearance) continue;
        const refused = visit(keyOf(shown.id, appearance), depth + 1);
        if (refused) return refused;
      }
      return null;
    }
    const one = movable(plan, view, story, scene, key);
    if ("refused" in one) return one;
    if (!seen.has(one.path)) {
      seen.add(one.path);
      found.push(one);
    }
    return null;
  };
  for (const key of keys) {
    const refused = visit(key, 0);
    if (refused) return refused;
  }
  return found;
}

/**
 * The operations that move each node by `dx` and `dy` scene units, rounded to whole units: one
 * `set` of `at` a node, which adds `at` to a box that automatic layout placed.
 *
 * @example
 * moveOperations([{ key: "transport", path: "views/stack/appearances/transport", at: [760, 490] }], 20, -10);
 * // [{ op: "set", path: "views/stack/appearances/transport/at", value: { source: "[780, 480]" } }]
 */
export function moveOperations(nodes: readonly Movable[], dx: number, dy: number): Operation[] {
  return nodes.map((node) => ({
    op: "set",
    path: `${node.path}/at`,
    value: { source: `[${Math.round(node.at[0] + dx)}, ${Math.round(node.at[1] + dy)}]` },
  }));
}

/**
 * The plan with each node moved by `dx` and `dy`, for the canvas to draw while a drag goes on,
 * before the one transaction of the drop. Only the moved appearances are copied.
 */
export function movedPlan(plan: Plan, nodes: readonly Movable[], dx: number, dy: number): Plan {
  const byView = new Map<string, Map<string, Movable>>();
  for (const node of nodes) {
    const [, view, , name] = node.path.split("/");
    if (!view || !name) continue;
    if (!byView.has(view)) byView.set(view, new Map());
    byView.get(view)?.set(name, node);
  }
  return {
    ...plan,
    views: plan.views.map((view) => {
      const moved = byView.get(view.id);
      if (!moved) return view;
      return {
        ...view,
        appearances: view.appearances.map((appearance) => {
          const node = moved.get(appearance.name);
          return node ? { ...appearance, properties: { ...appearance.properties, at: [node.at[0] + dx, node.at[1] + dy] } } : appearance;
        }),
      };
    }),
  };
}
