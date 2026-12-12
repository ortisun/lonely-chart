// What the round handle of the canvas edits (design 2, decision 3: rotate): the `rotate` of the
// appearance that draws the box, an angle in degrees around its center, as the renderer turns
// it. This module says, with no state, whether a box can be turned, and computes the angle a
// drag of the handle gives, so the canvas, its preview and the transaction share one rule.
import type { Operation, Plan } from "@lonely-chart/contracts";

import { type Unmovable, appearanceOf } from "./move.ts";

/** The step an angle snaps to while Shift is held, in degrees. */
export const ANGLE_STEP = 15;

/** A box that can be turned: the path of its appearance, its angle now, and whether the document writes it. */
export interface Rotatable {
  readonly key: string;
  readonly path: string;
  readonly angle: number;
  readonly written: boolean;
}

/**
 * Whether the node `key` of the view on screen can be turned: a box of a canvas, neither a
 * connector, a group nor a line, whose `rotate` is a number of degrees or absent.
 *
 * @example
 * rotatable(plan, "stack", "transport"); // { key: "transport", path: "views/stack/appearances/transport", angle: 0, written: false }
 */
export function rotatable(plan: Plan, view: string | null, key: string): Rotatable | Unmovable {
  const found = appearanceOf(plan, view, key, "turn");
  if ("refused" in found) return found;
  const { path, appearance } = found;
  if (appearance.properties["shape"] === "line") return { key, refused: "A line is drawn between its points. Change them in the code." };
  const angle = appearance.properties["rotate"];
  if (angle !== undefined && typeof angle !== "number") return { key, refused: "Its angle is an expression, which the studio does not solve from a drag yet. Change it in the code." };
  return { key, path, angle: angle ?? 0, written: angle !== undefined };
}

/**
 * The angle a drag of the handle by `delta` degrees gives: in whole degrees from -179 to 180,
 * and with `snap` on the nearest multiple of {@link ANGLE_STEP}.
 *
 * @example
 * turned({ key, path, angle: 10, written: true }, 37.4, false); // 47
 * turned({ key, path, angle: 10, written: true }, 37.4, true); // 45
 * turned({ key, path, angle: 170, written: true }, 20, false); // -170
 */
export function turned(node: Rotatable, delta: number, snap: boolean): number {
  const raw = node.angle + delta;
  const angle = snap ? Math.round(raw / ANGLE_STEP) * ANGLE_STEP : Math.round(raw);
  const normal = ((((angle + 180) % 360) + 360) % 360) - 180;
  return normal === -180 ? 180 : normal === 0 ? 0 : normal;
}

/**
 * The operations that give the box `angle`: a `set` of `rotate` in degrees, or its removal
 * when the angle comes back to 0, so a box turned back is written as it was. Nothing when
 * the angle does not change.
 *
 * @example
 * rotateOperations({ key, path: "views/stack/appearances/transport", angle: 0, written: false }, 30);
 * // [{ op: "set", path: "views/stack/appearances/transport/rotate", value: { source: "30deg" } }]
 */
export function rotateOperations(node: Rotatable, angle: number): Operation[] {
  if (angle === node.angle) return [];
  if (angle === 0) return node.written ? [{ op: "remove", path: `${node.path}/rotate` }] : [];
  return [{ op: "set", path: `${node.path}/rotate`, value: { source: `${angle}deg` } }];
}

/** The plan with the box of `node` turned to `angle`, for the canvas to draw while the handle is dragged. */
export function rotatedPlan(plan: Plan, node: Rotatable, angle: number): Plan {
  const [, viewId, , name] = node.path.split("/");
  return {
    ...plan,
    views: plan.views.map((view) =>
      view.id !== viewId
        ? view
        : { ...view, appearances: view.appearances.map((appearance) => (appearance.name === name ? { ...appearance, properties: { ...appearance.properties, rotate: angle } } : appearance)) },
    ),
  };
}
