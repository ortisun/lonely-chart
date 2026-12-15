// Change the route of a connector on the canvas, as draw.io and Excalidraw change an arrow: drag
// an end onto another box to connect it there, onto a point of a side to fix the end to that
// side, drag a bend to move it, drag the handle halfway between two points to add a bend, and
// double click a bend to remove it. The bends are the `via` of the connector's appearance, the
// fixed sides its `from-side` and `to-side`, and the boxes it joins the `from` and `to` of the
// relation it draws, so moving an end joins other things of the model.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { type Box, type Side, isSide, sideMiddle } from "@lonely-chart/visual-runtime";

import { type Connectable, connectable, promotions } from "./connect.ts";
import type { Unmovable } from "./move.ts";
import { pathOfKey, titleOf } from "./selection.ts";

type Point = readonly [number, number];

/** A connector whose route can change: where its appearance is, the relation it draws, and how its route is written now. */
export interface Routable {
  readonly key: string;
  /** The path of its appearance, `views/<view>/appearances/<name>`. */
  readonly path: string;
  readonly relation: string;
  readonly title: string;
  /** The keys of the two boxes it joins, which are the things of the model the relation joins. */
  readonly from: string;
  readonly to: string;
  readonly via: readonly Point[];
  readonly fromSide: Side | null;
  readonly toSide: Side | null;
}

/** What a drag holds of a connector: one of its ends, one of its bends, or the handle that adds a bend before the bend `index`. */
export type Grip = { readonly kind: "end"; readonly end: "from" | "to" } | { readonly kind: "bend"; readonly index: number } | { readonly kind: "insert"; readonly index: number };

/** A change of a route: other bends, other sides, or another box at one end. */
export interface RouteChange {
  readonly via?: readonly Point[];
  readonly fromSide?: Side | null;
  readonly toSide?: Side | null;
  /** The box an end moves to, by its key. */
  readonly end?: { readonly end: "from" | "to"; readonly target: string };
}

/**
 * How near, in pixels on screen, a bend dragged beside the point before or after it snaps to
 * stand level with it, so that a line between them runs straight across or straight down.
 */
export const BEND_SNAP_PIXELS = 8;

/**
 * How near, in pixels on screen, an end dropped on a box must be to the middle of one of its
 * sides to be fixed to that side; dropped further in, it is free, and its route chooses the side.
 */
export const SIDE_SNAP_PIXELS = 20;

/**
 * Whether the node `key` of the view on screen is a connector whose route can change; the
 * reason otherwise.
 *
 * @example
 * routable(plan, "network", "request"); // { key: "request", relation: "request", from: "client", to: "server", via: [], ... }
 */
export function routable(plan: Plan, view: string | null, key: string): Routable | Unmovable {
  const path = pathOfKey(plan, view, key);
  const [, viewId, , name] = path?.split("/") ?? [];
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!path || !shown || !appearance || !appearance.relation || appearance.entity) return { key, refused: "Only a connector has a route to change." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} draws its connectors from its source. Change them in the source.` };
  const relation = plan.model.relations.find((each) => each.id === appearance.relation);
  if (!relation) return { key, refused: "This connector draws no relation of the model, so it joins no boxes." };
  const properties = appearance.properties;
  const via = Array.isArray(properties["via"]) ? (properties["via"] as unknown[]).flatMap((each) => (Array.isArray(each) && typeof each[0] === "number" && typeof each[1] === "number" ? [[each[0], each[1]] as const] : [])) : [];
  return {
    key,
    path,
    relation: relation.id,
    title: titleOf(plan, path),
    from: relation.from,
    to: relation.to,
    via,
    fromSide: isSide(properties["from-side"]) ? properties["from-side"] : null,
    toSide: isSide(properties["to-side"]) ? properties["to-side"] : null,
  };
}

/**
 * The bends after a drag of a bend or of the handle that adds one, to the point `at`, rounded
 * to whole units and snapped level with the point before or after it within `reach` scene units.
 * The ends of the connector, `start` and `end`, count as the points before the first bend and
 * after the last.
 *
 * @example
 * movedBends([[600, 200]], { kind: "bend", index: 0 }, [603.4, 340], [480, 205], [1440, 540], 8);
 * // [[603, 340]]
 * movedBends([], { kind: "insert", index: 0 }, [700, 532], [480, 540], [1440, 540], 8);
 * // [[700, 540]]: level with the start
 */
export function movedBends(via: readonly Point[], grip: Grip, at: Point, start: Point, end: Point, reach: number): Point[] {
  if (grip.kind === "end") return [...via];
  const bends = [...via];
  if (grip.kind === "insert") bends.splice(grip.index, 0, at);
  const index = grip.index;
  const control = [start, ...bends, end];
  const before = control[index] as Point;
  const after = control[index + 2] as Point;
  let [x, y] = [Math.round(at[0]), Math.round(at[1])];
  // The nearer of the two points wins on each axis.
  const xs = [before[0], after[0]].filter((each) => Math.abs(each - at[0]) <= reach).sort((a, b) => Math.abs(a - at[0]) - Math.abs(b - at[0]));
  const ys = [before[1], after[1]].filter((each) => Math.abs(each - at[1]) <= reach).sort((a, b) => Math.abs(a - at[1]) - Math.abs(b - at[1]));
  if (xs[0] !== undefined) x = Math.round(xs[0]);
  if (ys[0] !== undefined) y = Math.round(ys[0]);
  bends[index] = [x, y];
  return bends;
}

/**
 * The bends without the one at `index`.
 *
 * @example
 * withoutBend([[600, 200], [700, 300]], 0); // [[700, 300]]
 */
export function withoutBend(via: readonly Point[], index: number): Point[] {
  return via.filter((_, at) => at !== index);
}

/**
 * The side of a box whose middle is within `reach` scene units of a point, the nearest one, or
 * null: where an end dropped there is fixed.
 *
 * @example
 * sideNear({ x: 0, y: 0, width: 100, height: 60 }, [52, 64], 10); // "bottom"
 */
export function sideNear(box: Box, at: Point, reach: number): Side | null {
  let best: Side | null = null;
  let distance = reach;
  for (const side of ["top", "right", "bottom", "left"] as const) {
    const middle = sideMiddle(box, side);
    const away = Math.hypot(middle[0] - at[0], middle[1] - at[1]);
    if (away <= distance) {
      best = side;
      distance = away;
    }
  }
  return best;
}

/**
 * The plan with a route changed, for the canvas to draw while a handle is dragged. A box an
 * end moves to that shows no thing of the model is joined by its key, which the frame finds.
 */
export function routedPlan(plan: Plan, node: Routable, change: RouteChange): Plan {
  const [, viewId, , name] = node.path.split("/");
  const properties = (current: Record<string, unknown>) => {
    const next: Record<string, unknown> = { ...current };
    if (change.via !== undefined) {
      if (change.via.length > 0) next["via"] = change.via.map((point) => [...point]);
      else delete next["via"];
    }
    for (const [key, side] of [
      ["from-side", change.fromSide],
      ["to-side", change.toSide],
    ] as const) {
      if (side === undefined) continue;
      if (side) next[key] = side;
      else delete next[key];
    }
    return next;
  };
  const target = change.end ? endOf(plan, viewId ?? null, change.end.target) : null;
  return {
    ...plan,
    model: change.end && target
      ? { ...plan.model, relations: plan.model.relations.map((relation) => (relation.id === node.relation ? { ...relation, [change.end?.end ?? "to"]: target } : relation)) }
      : plan.model,
    views: plan.views.map((view) =>
      view.id !== viewId ? view : { ...view, appearances: view.appearances.map((appearance) => (appearance.name === name ? { ...appearance, properties: properties(appearance.properties) as typeof appearance.properties } : appearance)) },
    ),
  };
}

/** What the relation names as an end when it moves to the box `key`: its entity, or for a box that shows none, its key. */
function endOf(plan: Plan, view: string | null, key: string): string | null {
  const one = connectable(plan, view, key);
  if ("refused" in one) return null;
  return one.promote ? key : one.entity;
}

/**
 * The operations of a change of a route: the bends written, or taken away when there are none
 * left; each side fixed or freed; and an end moved to another box, which the relation then
 * joins, the box becoming a thing of the model when it shows none. Null with the reason when
 * the end cannot move there.
 *
 * @example
 * routeOperations(plan, "network", node, { via: [[600, 200]] });
 * // [{ op: "set", path: "views/network/appearances/request/via", value: { source: "[[600, 200]]" } }]
 */
export function routeOperations(plan: Plan, view: string | null, node: Routable, change: RouteChange): Operation[] | Unmovable {
  const operations: Operation[] = [];
  if (change.end) {
    const target = connectable(plan, view, change.end.target);
    if ("refused" in target) return target;
    const other = change.end.end === "from" ? node.to : node.from;
    if (target.entity === other) return { key: node.key, refused: "A connector does not join a box to itself. Drop the end on another box." };
    if (target.entity !== (change.end.end === "from" ? node.from : node.to)) {
      operations.push(...promotions(plan, [target as Connectable]));
      operations.push({ op: "set", path: `model/relations/${node.relation}/${change.end.end}`, value: { source: target.entity } });
    }
  }
  if (change.via !== undefined && !samePoints(change.via, node.via)) {
    operations.push(change.via.length > 0 ? { op: "set", path: `${node.path}/via`, value: { source: `[${change.via.map((point) => `[${point[0]}, ${point[1]}]`).join(", ")}]` } } : { op: "remove", path: `${node.path}/via` });
  }
  for (const [key, side, now] of [
    ["from-side", change.fromSide, node.fromSide],
    ["to-side", change.toSide, node.toSide],
  ] as const) {
    if (side === undefined || side === now) continue;
    operations.push(side ? { op: "set", path: `${node.path}/${key}`, value: { source: side } } : { op: "remove", path: `${node.path}/${key}` });
  }
  return operations;
}

function samePoints(one: readonly Point[], other: readonly Point[]): boolean {
  return one.length === other.length && one.every((point, index) => point[0] === other[index]?.[0] && point[1] === other[index]?.[1]);
}

/** A box under the pointer while an end is dragged: its key and where it stands, in scene units. */
export interface RouteTarget {
  readonly key: string;
  readonly box: Box;
}

/**
 * The change of a route that a drag of `grip` to the point `at` makes, `scale` scene units a
 * pixel: a bend moved or added, snapped level with its neighbors; or an end dropped on the box
 * `over`, which it then joins, fixed to the side whose middle it is dropped near or else free.
 * Null when an end is dropped on no box, or on the box at its other end. `ends` are the start
 * and the end of the connector as drawn.
 *
 * @example
 * routeChange(node, { kind: "end", end: "to" }, [1600, 742], { key: "server", box: server }, ends, 1);
 * // { toSide: "bottom" }: the same box, fixed to the middle of its bottom
 */
export function routeChange(node: Routable, grip: Grip, at: Point, over: RouteTarget | null, ends: readonly [Point, Point], scale: number): RouteChange | null {
  if (grip.kind !== "end") return { via: movedBends(node.via, grip, at, ends[0], ends[1], BEND_SNAP_PIXELS * scale) };
  const other = grip.end === "from" ? node.to : node.from;
  if (!over || over.key === other) return null;
  const side = sideNear(over.box, at, SIDE_SNAP_PIXELS * scale);
  const current = grip.end === "from" ? node.from : node.to;
  return {
    ...(over.key === current ? {} : { end: { end: grip.end, target: over.key } }),
    ...(grip.end === "from" ? { fromSide: side } : { toSide: side }),
  };
}

/**
 * What a screen reader hears after a change of a route: the end connected or fixed, the bend
 * moved, added or removed.
 *
 * @example
 * spokenRoute(plan, "network", node, { kind: "insert", index: 0 }, { via: [[700, 540]] }); // "Added a bend to Request."
 */
export function spokenRoute(plan: Plan, view: string | null, node: Routable, grip: Grip | { readonly kind: "remove"; readonly index: number }, change: RouteChange): string {
  if (grip.kind === "insert") return `Added a bend to ${node.title}.`;
  if (grip.kind === "bend") return `Moved bend ${grip.index + 1} of ${node.title}.`;
  if (grip.kind === "remove") return `Removed bend ${grip.index + 1} of ${node.title}.`;
  const side = grip.end === "from" ? change.fromSide : change.toSide;
  const target = change.end?.target ?? (grip.end === "from" ? node.from : node.to);
  const path = pathOfKey(plan, view, target);
  const box = path ? titleOf(plan, path) : target;
  const where = side ? ` at the middle of its ${side} side` : "";
  if (change.end) return `Connected the ${grip.end === "from" ? "start" : "end"} of ${node.title} to ${box}${where}.`;
  return side ? `Fixed the ${grip.end === "from" ? "start" : "end"} of ${node.title} to the middle of the ${side} side of ${box}.` : `The ${grip.end === "from" ? "start" : "end"} of ${node.title} takes the side its route chooses.`;
}
