// The lines the canvas draws (the brief of 2026-12-13, wave 3): a straight line, from the tool
// Line, written as `shape: line` with its `from` and `to`, as Excalidraw's line; and a line drawn
// by hand, from the tool Draw, written as `shape: line` with its `points` from its `at`, as
// Excalidraw's free draw. Neither shows a thing of the model, so each is named on its own, and
// each is revealed at the end of the scene on screen, as a box added is. This module holds no
// state: it reads the plan and writes the operations.
import type { Operation, Plan } from "@lonely-chart/contracts";

import type { Addition } from "./adding.ts";
import { freshName, takenNames } from "./clipboard.ts";

/** A point of the scene. */
export type Point = readonly [number, number];

/** The step of the angle of a line drawn with Shift, in degrees, as Excalidraw keeps it. */
export const ANGLE_STEP = 15;

/** A line shorter than this, in scene units, is a click: the tool Line adds nothing. */
export const SHORTEST_LINE = 4;

/** Where a line goes: the view on screen, and the scene it is revealed in. */
export interface LineTarget {
  readonly view: string;
  readonly scene: { readonly story: string; readonly scene: string } | null;
}

/**
 * The end of a line from `from` toward `to` with its angle kept to steps of `step` degrees,
 * and its length kept: what Shift does to a line, as in Excalidraw.
 *
 * @example
 * snapAngle([0, 0], [100, 8]); // [100, 0]
 * snapAngle([0, 0], [70, 72]); // [71, 71]
 */
export function snapAngle(from: Point, to: Point, step = ANGLE_STEP): [number, number] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  const radians = (step * Math.PI) / 180;
  const angle = Math.round(Math.atan2(dy, dx) / radians) * radians;
  return [Math.round(from[0] + Math.cos(angle) * length), Math.round(from[1] + Math.sin(angle) * length)];
}

/**
 * The points of a line drawn by hand, simplified: every point closer than `tolerance` to the
 * line through its neighbors kept apart, by the algorithm of Ramer, Douglas and Peucker, so
 * that the document holds the turns of the stroke and not every event of the pointer.
 *
 * @example
 * simplified([[0, 0], [5, 0.2], [10, 0], [10, 10]], 1); // [[0, 0], [10, 0], [10, 10]]
 */
export function simplified(points: readonly Point[], tolerance: number): Point[] {
  if (points.length <= 2) return [...points];
  const first = points[0] as Point;
  const last = points.at(-1) as Point;
  let farthest = 0;
  let at = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const away = distanceToLine(points[index] as Point, first, last);
    if (away > farthest) {
      farthest = away;
      at = index;
    }
  }
  if (farthest <= tolerance) return [first, last];
  return [...simplified(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplified(points.slice(at), tolerance)];
}

/** How far `point` stands from the line through `from` and `to`, or from `from` when they are one point. */
function distanceToLine(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  if (length === 0) return Math.hypot(point[0] - from[0], point[1] - from[1]);
  return Math.abs(dy * point[0] - dx * point[1] + to[0] * from[1] - to[1] * from[0]) / length;
}

/** The next free name after `base`: `base`, then `base-2`. */
function nextName(plan: Plan, base: string): string {
  const taken = takenNames(plan);
  return taken.has(base) ? freshName(taken, base) : base;
}

/** The view of a target, or why it takes no line. */
function canvasOf(plan: Plan, target: LineTarget): Plan["views"][number] | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === target.view);
  if (!view) return { refused: "There is no view on screen to draw on. Add a scene that shows a canvas view first." };
  if (view.kind !== "canvas") return { refused: `A view of kind ${view.kind} draws its parts from its source. Draw in a canvas view.` };
  return view;
}

/** The reveal of a part added, at the end of the scene on screen. */
function revealed(target: LineTarget, name: string): Operation[] {
  return target.scene ? [{ op: "add", path: `stories/${target.scene.story}/scenes/${target.scene.scene}/actions`, value: { source: `reveal: ${name}` } }] : [];
}

/**
 * Add a straight line from `from` to `to`, in whole scene units: `{id: line, shape: line,
 * from, to}`, named `line` or the first free name after it, revealed at the end of the scene.
 * A line shorter than {@link SHORTEST_LINE} is refused, as a click.
 *
 * @example
 * lineAddition(plan, { view: "board", scene: null }, [100, 100], [400, 100]).operations[0];
 * // { op: "add", path: "views/board/appearances", value: { source: "{id: line, shape: line, from: [100, 100], to: [400, 100]}" } }
 */
export function lineAddition(plan: Plan, target: LineTarget, from: Point, to: Point): Addition | { readonly refused: string } {
  const view = canvasOf(plan, target);
  if ("refused" in view) return view;
  const [start, end] = [from.map(Math.round), to.map(Math.round)] as [number[], number[]];
  if (Math.hypot((end[0] ?? 0) - (start[0] ?? 0), (end[1] ?? 0) - (start[1] ?? 0)) < SHORTEST_LINE) return { refused: "Drag from where the line starts to where it ends." };
  const name = nextName(plan, "line");
  const operations: Operation[] = [
    { op: "add", path: `views/${view.id}/appearances`, value: { source: `{id: ${name}, shape: line, from: [${start[0]}, ${start[1]}], to: [${end[0]}, ${end[1]}]}` } },
    ...revealed(target, name),
  ];
  return { operations, name, path: `views/${view.id}/appearances/${name}`, done: `Added a line from ${start[0]}, ${start[1]} to ${end[0]}, ${end[1]}.` };
}

/**
 * Add a line drawn by hand through `points`, in scene units: `{id: sketch, shape: line, at,
 * points}`, its `at` the top left corner of the box around the points and each point a whole
 * number of units from it, named `sketch` or the first free name after it, revealed at the end
 * of the scene. Fewer than two points apart are refused.
 *
 * @example
 * sketchAddition(plan, { view: "board", scene: null }, [[100, 100], [110, 120], [130, 105]]).operations[0];
 * // { op: "add", path: "views/board/appearances", value: { source: "{id: sketch, shape: line, at: [100, 100], points: [[0, 0], [10, 20], [30, 5]]}" } }
 */
export function sketchAddition(plan: Plan, target: LineTarget, points: readonly Point[]): Addition | { readonly refused: string } {
  const view = canvasOf(plan, target);
  if ("refused" in view) return view;
  const whole = points.map(([x, y]) => [Math.round(x), Math.round(y)] as const).filter((each, index, all) => index === 0 || each[0] !== all[index - 1]?.[0] || each[1] !== all[index - 1]?.[1]);
  if (whole.length < 2) return { refused: "Drag to draw a line by hand." };
  const left = Math.min(...whole.map((each) => each[0]));
  const top = Math.min(...whole.map((each) => each[1]));
  const name = nextName(plan, "sketch");
  const written = whole.map(([x, y]) => `[${x - left}, ${y - top}]`).join(", ");
  const operations: Operation[] = [
    { op: "add", path: `views/${view.id}/appearances`, value: { source: `{id: ${name}, shape: line, at: [${left}, ${top}], points: [${written}]}` } },
    ...revealed(target, name),
  ];
  return { operations, name, path: `views/${view.id}/appearances/${name}`, done: `Added a line drawn by hand, of ${whole.length} points.` };
}
