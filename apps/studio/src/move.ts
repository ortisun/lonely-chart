// What a drag on the canvas edits (design 10, decision 14): the value that produced what is
// seen. In the end of the first scene, which the canvas shows, a box stands at the `at` of its
// appearance, or where automatic layout put it, unless a `move` of that scene took it
// elsewhere. This module says, with no state, whether a node can be moved, and writes the
// operations that move it, so the canvas and the keyboard share one rule.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt } from "@lonely-chart/visual-runtime";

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

/**
 * Whether the node `key` of the view on screen can be moved, and from where.
 *
 * @example
 * movable(plan, "stack", "main", "only-scene", "transport"); // { key, path: "views/stack/appearances/transport", at: [760, 490] }
 */
export function movable(plan: Plan, view: string | null, story: string, scene: string, key: string): Movable | Unmovable {
  const path = pathOfKey(plan, view, key);
  if (path === null) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  const [, viewId, , name] = path.split("/");
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!shown || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} places its parts from its source. Change the source to move them.` };
  if (appearance.relation) return { key, refused: "A connector follows the boxes it joins. Move one of them." };
  const steps = plan.stories.find((each) => each.id === story)?.scenes.find((each) => each.id === scene)?.steps ?? [];
  if (steps.some((step) => step.action === "move" && step.targets.includes(key))) {
    return { key, refused: "Its place at the end of this scene comes from a move of the scene. Change the `to` of that move in the code." };
  }
  const at = appearanceAt(appearance);
  if (!at) return { key, refused: "Its place is an expression, which the studio does not solve from a drag yet. Change it in the code." };
  return { key, path, at: [at[0], at[1]] };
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
