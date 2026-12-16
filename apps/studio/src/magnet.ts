// The magnet of a connection (the brief of 2026-12-15): while a connector is dragged from a box,
// the box it would join pulls its end from a little outside its outline, as Excalidraw binds an
// arrow that comes near a shape; the middle of a side pulls it further, fixing the end to that
// side, as draw.io's connection points do; and the line drawn is the connector as it will be,
// an elbow on its real route. Over no box, the end shows the copy that a drop there adds,
// connected, as draw.io clones a shape where its arrow is dropped. A model joins things, never
// a thing and nowhere, so a connector has a box at each end.
import { type Box, type Side, connect, facingSide } from "@lonely-chart/visual-runtime";

import type { Side as Port } from "./pad.ts";
import { sideNear } from "./route.ts";
import { GRID } from "./snap.ts";

type Point = readonly [number, number];

/**
 * How near, in pixels on screen, the end of a connector dragged outside a box must come to its
 * outline to join it, as an arrow of Excalidraw binds before it touches a shape.
 */
export const MAGNET_PIXELS = 24;

/**
 * How near, in pixels on screen, a copy dropped beside its box must stand to level with it to
 * snap there: twice the reach of a box that moves, since a hand that drags a connector aims at
 * the empty place, not at a line.
 */
export const COPY_LEVEL_PIXELS = 12;

/** A box that can be joined, by its key, where it stands in the scene. */
export interface Joinable {
  readonly key: string;
  readonly box: Box;
}

/** The box the end of a connection is drawn to, and the side of it the end is fixed to. */
export interface Pull {
  readonly key: string;
  readonly box: Box;
  readonly side: Side | null;
}

/**
 * The box that pulls the end of a connection at `point`: the topmost box of `boxes`, given
 * bottom first, that holds the point, otherwise the one whose outline is nearest, within
 * `reach` scene units. Null when no box is so near.
 *
 * @example
 * pulling([{ key: "a", box: { x: 0, y: 0, width: 100, height: 60 } }], [110, 30], 24); // { key: "a", ... }
 * pulling([{ key: "a", box: { x: 0, y: 0, width: 100, height: 60 } }], [140, 30], 24); // null
 */
export function pulling(boxes: readonly Joinable[], point: Point, reach: number): Joinable | null {
  let nearest: Joinable | null = null;
  let distance = reach;
  for (let at = boxes.length - 1; at >= 0; at -= 1) {
    const each = boxes[at];
    if (!each) continue;
    const away = outside(each.box, point);
    if (away === 0) return each;
    if (away <= distance) {
      nearest = each;
      distance = away;
    }
  }
  return nearest;
}

/** How far a point stands outside a box: 0 inside it or on its outline. */
function outside(box: Box, point: Point): number {
  const dx = Math.max(box.x - point[0], 0, point[0] - (box.x + box.width));
  const dy = Math.max(box.y - point[1], 0, point[1] - (box.y + box.height));
  return Math.hypot(dx, dy);
}

/**
 * What the end of a connection dragged to `point` would join: the box that pulls it within
 * `reach`, and the side whose middle is within `sideReach`, both in scene units.
 *
 * @example
 * pullAt([{ key: "a", box: { x: 0, y: 0, width: 100, height: 60 } }], [104, 32], 24, 20); // { key: "a", side: "right", ... }
 */
export function pullAt(boxes: readonly Joinable[], point: Point, reach: number, sideReach: number): Pull | null {
  const near = pulling(boxes, point, reach);
  return near ? { key: near.key, box: near.box, side: sideNear(near.box, point, sideReach) } : null;
}

/**
 * Where the copy that a drop on no box adds would stand: a box of the size of `from`, its
 * middle at `point`, its corner on the grid, as a box dragged snaps its corner. Within `reach`
 * scene units of standing level with `from`, or straight above or below it, it does, so that
 * the connector between them runs straight.
 *
 * @example
 * copyAt({ x: 100, y: 100, width: 200, height: 100 }, [700, 513]); // { x: 600, y: 460, width: 200, height: 100 }
 * copyAt({ x: 110, y: 100, width: 200, height: 100 }, [215, 513], 12).x; // 110
 */
export function copyAt(from: Box, point: Point, reach = 0): Box {
  const place = (at: number, level: number) => (Math.abs(at - level) <= reach ? level : Math.round(at / GRID) * GRID);
  return { x: place(point[0] - from.width / 2, from.x), y: place(point[1] - from.height / 2, from.y), width: from.width, height: from.height };
}

/**
 * The side of `from` that a copy at `to` stands on, as a port names it, for what the status
 * line says.
 *
 * @example
 * portToward({ x: 0, y: 0, width: 100, height: 60 }, { x: 0, y: 300, width: 100, height: 60 }); // "s"
 */
export function portToward(from: Box, to: Box): Port {
  const side = facingSide(from, [to.x + to.width / 2, to.y + to.height / 2]);
  return ({ top: "n", right: "e", bottom: "s", left: "w" } as const)[side];
}

/**
 * The line of the connector a drop would make, in scene units: the elbow from `from` to the box
 * that pulls the end, entering the side it is fixed to, around the boxes of `around`, as the
 * canvas will draw it once it is made.
 *
 * @example
 * previewRoute({ x: 0, y: 0, width: 100, height: 60 }, { x: 300, y: 0, width: 100, height: 60 }, null, []);
 * // [[100, 30], [294, 30]]
 */
export function previewRoute(from: Box, to: Box, side: Side | null, around: readonly Box[]): Point[] {
  return connect(from, to, true, { toSide: side, around });
}
