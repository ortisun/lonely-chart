// What a handle of the canvas edits (design 10, decisions 10 and 14): the `size` of the
// appearance that draws the box, and its `at` when the side that moves is the left or the top.
// This module says, with no state, whether a box can be resized, and computes the place and
// the size a drag of a handle gives, so the canvas, its preview and the transaction share one
// rule.
import type { Operation, Plan } from "@lonely-chart/contracts";
import type { Handle } from "@lonely-chart/renderer-svg";
import { appearanceSize } from "@lonely-chart/visual-runtime";

import { type Unmovable, movable } from "./move.ts";

/** The smallest side a resize leaves a box, in scene units, so a box never vanishes under a handle. */
export const SMALLEST_SIDE = 10;

/** A box that can be resized: the path of its appearance, its place and its size now. */
export interface Resizable {
  readonly key: string;
  readonly path: string;
  readonly at: readonly [number, number];
  readonly size: readonly [number, number];
}

/** A place and a size, in whole scene units. */
export interface Box {
  readonly at: readonly [number, number];
  readonly size: readonly [number, number];
}

/**
 * Whether the node `key` of the view on screen can be resized: a box that can move (see
 * `movable`), that is not a group, and whose size is numbers.
 *
 * @example
 * resizable(plan, "stack", "main", "seven-layers", "transport"); // { key, path, at: [760, 490], size: [400, 100] }
 */
export function resizable(plan: Plan, view: string | null, story: string, scene: string, key: string, timeMs: number | null = null): Resizable | Unmovable {
  const one = movable(plan, view, story, scene, key, timeMs);
  if ("refused" in one) return one.refused.startsWith("A group") ? { key, refused: "A group stands around its members. Resize the members." } : one;
  // A container is resized as a box: its frame changes, and what it holds stays (design 11).
  if (one.mover) return { key, refused: "A move places it at this moment. Resize it at a moment before its move, or change its size in the code." };
  const [, viewId, , name] = one.path.split("/");
  const appearance = plan.views.find((each) => each.id === viewId)?.appearances.find((each) => each.name === name);
  if (!appearance) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  if (appearance.properties["shape"] === "line") return { key, refused: "A line is drawn between its points. Change them in the code." };
  const size = appearanceSize(appearance);
  if (!size) return { key, refused: "Its size is an expression, which the studio does not solve from a drag yet. Change it in the code." };
  return { key, path: one.path, at: one.at, size: [size[0], size[1]] };
}

/**
 * The place and the size a drag of `handle` by `dx`, `dy` scene units gives: the opposite
 * side or corner stays where it is, a side never passes the other, and no side is shorter than
 * {@link SMALLEST_SIDE}. With `keepRatio`, a corner keeps the proportions of the box, by the
 * axis that moved the most. Rounded to whole units.
 *
 * @example
 * resized({ key, path, at: [760, 490], size: [400, 100] }, "se", 40, 20, false); // { at: [760, 490], size: [440, 120] }
 * resized({ key, path, at: [760, 490], size: [400, 100] }, "nw", 40, 20, false); // { at: [800, 510], size: [360, 80] }
 */
export function resized(node: Resizable, handle: Handle, dx: number, dy: number, keepRatio: boolean): Box {
  let left = node.at[0];
  let top = node.at[1];
  let right = left + node.size[0];
  let bottom = top + node.size[1];
  const west = handle.includes("w");
  const east = handle.includes("e");
  const north = handle.startsWith("n");
  const south = handle.startsWith("s");
  if (keepRatio && (west || east) && (north || south) && node.size[0] > 0 && node.size[1] > 0) {
    const ratio = node.size[0] / node.size[1];
    // The axis that moved the most, relative to the box, decides; the other follows it.
    const growX = (east ? dx : -dx) / node.size[0];
    const growY = (south ? dy : -dy) / node.size[1];
    const grow = Math.abs(growX) >= Math.abs(growY) ? growX : growY;
    const width = Math.max(SMALLEST_SIDE * Math.max(1, ratio), node.size[0] * (1 + grow));
    const height = width / ratio;
    if (east) right = left + width;
    else left = right - width;
    if (south) bottom = top + height;
    else top = bottom - height;
  } else {
    if (west) left = Math.min(left + dx, right - SMALLEST_SIDE);
    if (east) right = Math.max(right + dx, left + SMALLEST_SIDE);
    if (north) top = Math.min(top + dy, bottom - SMALLEST_SIDE);
    if (south) bottom = Math.max(bottom + dy, top + SMALLEST_SIDE);
  }
  const x = Math.round(left);
  const y = Math.round(top);
  return { at: [x, y], size: [Math.round(right) - x, Math.round(bottom) - y] };
}

/**
 * The operations of a resize: a `set` of `size`, and a `set` of `at` when the place changed or
 * the document did not write one, so a box automatic layout placed keeps where it stands.
 *
 * @example
 * resizeOperations(node, { at: [760, 490], size: [440, 120] });
 * // [{ op: "set", path: "views/stack/appearances/transport/size", value: { source: "[440, 120]" } }]
 */
export function resizeOperations(node: Resizable, box: Box, wroteAt = true): Operation[] {
  const operations: Operation[] = [];
  if (!wroteAt || box.at[0] !== node.at[0] || box.at[1] !== node.at[1]) {
    operations.push({ op: "set", path: `${node.path}/at`, value: { source: `[${box.at[0]}, ${box.at[1]}]` } });
  }
  operations.push({ op: "set", path: `${node.path}/size`, value: { source: `[${box.size[0]}, ${box.size[1]}]` } });
  return operations;
}

/** Whether the document writes the `at` of the appearance at `path`, rather than automatic layout placing it. */
export function writesAt(plan: Plan, path: string): boolean {
  const [, viewId, , name] = path.split("/");
  const appearance = plan.views.find((each) => each.id === viewId)?.appearances.find((each) => each.name === name);
  return appearance?.properties["at"] !== undefined;
}

/** The plan with the box of `node` at another place and size, for the canvas to draw while a handle is dragged. */
export function resizedPlan(plan: Plan, node: Resizable, box: Box): Plan {
  const [, viewId, , name] = node.path.split("/");
  return {
    ...plan,
    views: plan.views.map((view) =>
      view.id !== viewId
        ? view
        : {
            ...view,
            appearances: view.appearances.map((appearance) =>
              appearance.name === name ? { ...appearance, properties: { ...appearance.properties, at: [...box.at], size: [...box.size] } } : appearance,
            ),
          },
    ),
  };
}
