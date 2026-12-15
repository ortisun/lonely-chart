// The route of a connector between two boxes, when it is more than the line between them: through
// the bends its appearance writes in `via`, from and to the sides it fixes in `from-side` and
// `to-side`, and, for an elbow, around the other boxes of its view. An elbow that the line of
// draw.io or of Excalidraw would draw through another box goes around it instead, on the
// shortest way with the fewest turns.
import type { Point } from "./plan.ts";

/** A side of a box, as `from-side` and `to-side` name it. */
export type Side = "top" | "right" | "bottom" | "left";

/** Every {@link Side}, clockwise from the top. */
export const SIDES: readonly Side[] = ["top", "right", "bottom", "left"];

/** A box that a route leaves, enters or goes around, in scene units. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** An ellipse or a diamond is entered on its outline, any other shape on its box. */
  readonly shape?: string;
}

/**
 * How far a route around boxes keeps from them, in scene units, and how far an end runs
 * straight out of its side before it turns, so that a turn never hides under a box or its
 * arrowhead.
 */
export const ROUTE_CLEARANCE = 24;

/**
 * What one turn costs a route around boxes, in scene units of length: a route takes a way up
 * to this much longer to save a turn, as an elbow arrow of Excalidraw prefers fewer turns.
 */
export const ROUTE_TURN_COST = 60;

/**
 * How far the end of a connector stops short of the outline of the box it points at, in scene
 * units, so that its arrowhead stands clear of the box's stroke, as Excalidraw leaves a gap
 * between a bound arrow and its shape. Its start touches the outline it leaves.
 */
export const CONNECTOR_END_GAP = 6;

const OUTWARD: Record<Side, Point> = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };

/**
 * Whether a word names a side.
 *
 * @example
 * isSide("top"); // true
 * isSide("middle"); // false
 */
export function isSide(word: unknown): word is Side {
  return typeof word === "string" && (SIDES as readonly string[]).includes(word);
}

/**
 * The middle of a side of a box: where an end fixed to that side leaves or arrives.
 *
 * @example
 * sideMiddle({ x: 0, y: 0, width: 100, height: 60 }, "bottom"); // [50, 60]
 */
export function sideMiddle(box: Box, side: Side): Point {
  switch (side) {
    case "top":
      return [box.x + box.width / 2, box.y];
    case "right":
      return [box.x + box.width, box.y + box.height / 2];
    case "bottom":
      return [box.x + box.width / 2, box.y + box.height];
    case "left":
      return [box.x, box.y + box.height / 2];
  }
}

/**
 * The side of a box that faces a point: the one the point is furthest beyond, measured in
 * halves of the box, so a wide box is left by its top or bottom only when the point is
 * above or below it by more than it is beside it.
 *
 * @example
 * facingSide({ x: 0, y: 0, width: 100, height: 60 }, [400, 40]); // "right"
 */
export function facingSide(box: Box, toward: Point): Side {
  const dx = (toward[0] - (box.x + box.width / 2)) / Math.max(box.width / 2, 1);
  const dy = (toward[1] - (box.y + box.height / 2)) / Math.max(box.height / 2, 1);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

/**
 * Where the segment from the center of a box toward a point crosses its outline: the ellipse
 * of an ellipse, the four edges of a diamond, otherwise the rectangle of the box.
 *
 * @example
 * outline({ x: 0, y: 0, width: 100, height: 60 }, [400, 30]); // [100, 30]
 */
export function outline(box: Box, toward: Point): Point {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const dx = toward[0] - cx;
  const dy = toward[1] - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const rx = box.width / 2;
  const ry = box.height / 2;
  let scale: number;
  if (box.shape === "ellipse" && rx > 0 && ry > 0) scale = 1 / Math.hypot(dx / rx, dy / ry);
  else if (box.shape === "diamond" && rx > 0 && ry > 0) scale = 1 / (Math.abs(dx) / rx + Math.abs(dy) / ry);
  else scale = Math.min(dx === 0 ? Infinity : rx / Math.abs(dx), dy === 0 ? Infinity : ry / Math.abs(dy));
  return [cx + dx * Math.min(scale, 1), cy + dy * Math.min(scale, 1)];
}

/**
 * The points with the last one moved {@link CONNECTOR_END_GAP} back along the last segment,
 * when that segment is long enough to keep a length of its own.
 *
 * @example
 * shortened([[0, 0], [100, 0]]); // [[0, 0], [94, 0]]
 */
export function shortened(points: Point[]): Point[] {
  const end = points.at(-1);
  const before = points.at(-2);
  if (!end || !before) return points;
  const length = Math.hypot(end[0] - before[0], end[1] - before[1]);
  if (length <= 2 * CONNECTOR_END_GAP) return points;
  const k = (length - CONNECTOR_END_GAP) / length;
  return [...points.slice(0, -1), [before[0] + (end[0] - before[0]) * k, before[1] + (end[1] - before[1]) * k]];
}

/**
 * Where an elbow leaves or enters a side of a box toward a point: level with the point when the
 * point stands within the length of that side, so that the line runs straight, otherwise at
 * the middle of the side; always at the middle of a side fixed for it.
 */
function anchorOn(box: Box, side: Side, toward: Point, fixed: boolean): Point {
  const middle = sideMiddle(box, side);
  if (fixed) return middle;
  if (side === "top" || side === "bottom") return toward[0] > box.x && toward[0] < box.x + box.width ? [toward[0], middle[1]] : middle;
  return toward[1] > box.y && toward[1] < box.y + box.height ? [middle[0], toward[1]] : middle;
}

/** An elbow from a side of `from`, through the bends, into a side of `to`, each two points joined by one turn. */
function elbowThrough(from: Box, to: Box, via: readonly Point[], fromSide: Side, toSide: Side, fixed: readonly [boolean, boolean]): Point[] {
  const start = anchorOn(from, fromSide, via[0] as Point, fixed[0]);
  const end = anchorOn(to, toSide, via.at(-1) as Point, fixed[1]);
  const out: Point[] = [start];
  // Whether the line arrives at the last point it reached running along x.
  let along = fromSide === "left" || fromSide === "right";
  const leg = (target: Point, firstHorizontal: boolean) => {
    const here = out.at(-1) as Point;
    if (here[0] !== target[0] && here[1] !== target[1]) {
      out.push(firstHorizontal ? [target[0], here[1]] : [here[0], target[1]]);
      along = !firstHorizontal;
    } else if (here[0] !== target[0] || here[1] !== target[1]) {
      along = here[1] === target[1];
    }
    out.push(target);
  };
  leg(via[0] as Point, along);
  for (const bend of via.slice(1)) leg(bend, !along);
  // The last leg turns onto the axis of the side it enters.
  leg(end, toSide === "top" || toSide === "bottom");
  return cleaned(out, via);
}

/**
 * What an elbow costs, to choose its sides: its length, {@link ROUTE_TURN_COST} a turn, and four
 * times that for a turn back on itself, for a start that does not leave its side outward or an
 * end that does not enter its side inward, for a line through one of its two boxes, and for a
 * line through one of the other boxes `around`; and how many turns it makes, which decides
 * between two of the same cost.
 */
function elbowCost(points: readonly Point[], from: Box, to: Box, fromSide: Side, toSide: Side, around: readonly Box[]): { cost: number; turns: number } {
  let cost = 0;
  let turns = 0;
  let before: Point | null = null;
  const directions: Point[] = [];
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1] as Point;
    const b = points[index] as Point;
    cost += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    const direction: Point = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    if (direction[0] === 0 && direction[1] === 0) continue;
    if (before) {
      if (direction[0] === -before[0] && direction[1] === -before[1]) cost += 4 * ROUTE_TURN_COST;
      else if (direction[0] !== before[0] || direction[1] !== before[1]) cost += ROUTE_TURN_COST;
      if (direction[0] !== before[0] || direction[1] !== before[1]) turns += 1;
    }
    directions.push(direction);
    before = direction;
  }
  const first = directions[0];
  const last = directions.at(-1);
  const out = OUTWARD[fromSide];
  const into = OUTWARD[toSide];
  if (!first || first[0] !== out[0] || first[1] !== out[1]) cost += 4 * ROUTE_TURN_COST;
  if (!last || last[0] !== -into[0] || last[1] !== -into[1]) cost += 4 * ROUTE_TURN_COST;
  if (crosses(points, [from, to])) cost += 4 * ROUTE_TURN_COST;
  if (around.length > 0 && crosses(points, around)) cost += 4 * ROUTE_TURN_COST;
  return { cost, turns };
}

/**
 * The route of a connector through its bends: a straight connector runs from bend to bend;
 * an elbow joins each two points by a line that runs along one axis and turns once onto the
 * other, leaving and entering its boxes along the axis of their side. A straight connector
 * leaves from the side fixed for it, or else from the outline toward its nearest bend. An
 * elbow leaves and enters the sides fixed for it, at their middles; a side not fixed is the one
 * of the four whose route costs least, by its length and its turns, so that a bend dragged
 * under two boxes draws a line that leaves the bottom of one and enters the bottom of the
 * other rather than one that turns back on itself, or through a box of `around`. The bends
 * stay points of the route, so an editor finds each one on the line.
 *
 * @example
 * throughBends({ x: 0, y: 0, width: 100, height: 60 }, { x: 400, y: 0, width: 100, height: 60 }, [[250, 200]], true);
 * // [[50, 60], [50, 200], [250, 200], [450, 200], [450, 60]]
 */
export function throughBends(from: Box, to: Box, via: readonly Point[], elbow: boolean, fromSide: Side | null = null, toSide: Side | null = null, around: readonly Box[] = []): Point[] {
  const first = via[0];
  const last = via.at(-1);
  if (!first || !last) return [];
  if (!elbow) {
    const start = fromSide ? sideMiddle(from, fromSide) : outline(from, first);
    const end = toSide ? sideMiddle(to, toSide) : outline(to, last);
    return [start, ...via, end];
  }
  let best: { points: Point[]; cost: number; turns: number } | null = null;
  for (const one of fromSide ? [fromSide] : SIDES) {
    for (const other of toSide ? [toSide] : SIDES) {
      const points = elbowThrough(from, to, via, one, other, [fromSide !== null, toSide !== null]);
      const { cost, turns } = elbowCost(points, from, to, one, other, around);
      if (!best || cost < best.cost || (cost === best.cost && turns < best.turns)) best = { points, cost, turns };
    }
  }
  return best?.points ?? [];
}

/** The points without repeats, and without a point in the middle of a straight run unless it is a bend. */
function cleaned(points: readonly Point[], keep: readonly Point[]): Point[] {
  const kept = (point: Point) => keep.some((each) => each[0] === point[0] && each[1] === point[1]);
  const out: Point[] = [];
  for (const point of points) {
    const before = out.at(-1);
    if (before && before[0] === point[0] && before[1] === point[1]) continue;
    out.push(point);
  }
  return out.filter((point, index) => {
    const before = out[index - 1];
    const after = out[index + 1];
    if (!before || !after || kept(point)) return true;
    const straight = (before[0] === point[0] && point[0] === after[0]) || (before[1] === point[1] && point[1] === after[1]);
    return !straight;
  });
}

/**
 * Whether a route passes through a box: any of its segments crosses the inside of one of the
 * boxes, its outline aside.
 *
 * @example
 * crosses([[0, 50], [400, 50]], [{ x: 150, y: 0, width: 100, height: 100 }]); // true
 */
export function crosses(points: readonly Point[], boxes: readonly Box[]): boolean {
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1] as Point;
    const b = points[index] as Point;
    for (const box of boxes) if (segmentEnters(a, b, box)) return true;
  }
  return false;
}

/** Whether the segment from `a` to `b` runs inside the box, by the clipping of Liang and Barsky. */
function segmentEnters(a: Point, b: Point, box: Box): boolean {
  const inset = 1;
  const left = box.x + inset;
  const right = box.x + box.width - inset;
  const top = box.y + inset;
  const bottom = box.y + box.height - inset;
  if (right <= left || bottom <= top) return false;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  let low = 0;
  let high = 1;
  const edges: [number, number][] = [
    [-dx, a[0] - left],
    [dx, right - a[0]],
    [-dy, a[1] - top],
    [dy, bottom - a[1]],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q <= 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) low = Math.max(low, t);
    else high = Math.min(high, t);
    if (low >= high) return false;
  }
  return true;
}

/** How many routes {@link routeAround} keeps, so that a frame drawn again does not search again. */
const REMEMBERED_ROUTES = 512;
const remembered = new Map<string, Point[] | null>();

/**
 * The route of an elbow from one box to another around the other boxes, or null when there is
 * none. It leaves the middle of one of `fromSides` of `from`, runs {@link ROUTE_CLEARANCE} out
 * of it, keeps that far from every box, and enters the middle of one of `toSides` of `to`,
 * along the lines of a grid drawn by the edges of the boxes and the middles between them. Of
 * those ways it takes the one of least length, each turn counting {@link ROUTE_TURN_COST},
 * found by the search A* (Hart, Nilsson and Raphael, 1968). A box that overlaps one of the two
 * ends, such as a frame drawn around them, is not gone around.
 *
 * @example
 * routeAround({ x: 0, y: 200, width: 100, height: 60 }, { x: 600, y: 200, width: 100, height: 60 }, [{ x: 250, y: 150, width: 200, height: 160 }]);
 * // leaves the right side, goes over the box in the middle, and enters the left side
 */
export function routeAround(from: Box, to: Box, obstacles: readonly Box[], fromSides: readonly Side[] = SIDES, toSides: readonly Side[] = SIDES): Point[] | null {
  const key = JSON.stringify([rect(from), rect(to), fromSides, toSides, obstacles.map(rect)]);
  const known = remembered.get(key);
  if (known !== undefined) return known && known.map((point) => [...point] as Point);
  const found = search(from, to, obstacles, fromSides, toSides);
  if (remembered.size >= REMEMBERED_ROUTES) remembered.clear();
  remembered.set(key, found);
  return found && found.map((point) => [...point] as Point);
}

function rect(box: Box): number[] {
  return [box.x, box.y, box.width, box.height];
}

function padded(box: Box, by: number): Box {
  return { x: box.x - by, y: box.y - by, width: box.width + 2 * by, height: box.height + 2 * by };
}

function overlaps(one: Box, other: Box): boolean {
  return one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height;
}

function strictlyInside(point: Point, box: Box): boolean {
  return point[0] > box.x && point[0] < box.x + box.width && point[1] > box.y && point[1] < box.y + box.height;
}

/** The values sorted without repeats, with the middle between each two next to each other. */
function lines(values: readonly number[]): number[] {
  const sorted = [...new Set(values.map((value) => Math.round(value * 1000) / 1000))].sort((a, b) => a - b);
  const out: number[] = [];
  sorted.forEach((value, index) => {
    if (index > 0) out.push(((sorted[index - 1] as number) + value) / 2);
    out.push(value);
  });
  return out;
}

/** A binary heap of states by their estimated cost. */
class Queue {
  private readonly items: { cost: number; state: number }[] = [];
  get size(): number {
    return this.items.length;
  }
  push(cost: number, state: number): void {
    const items = this.items;
    items.push({ cost, state });
    let index = items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if ((items[parent] as { cost: number }).cost <= cost) break;
      [items[parent], items[index]] = [items[index] as { cost: number; state: number }, items[parent] as { cost: number; state: number }];
      index = parent;
    }
  }
  pop(): { cost: number; state: number } {
    const items = this.items;
    const top = items[0] as { cost: number; state: number };
    const last = items.pop() as { cost: number; state: number };
    if (items.length > 0) {
      items[0] = last;
      let index = 0;
      for (;;) {
        const left = 2 * index + 1;
        const right = left + 1;
        let least = index;
        if (left < items.length && (items[left] as { cost: number }).cost < (items[least] as { cost: number }).cost) least = left;
        if (right < items.length && (items[right] as { cost: number }).cost < (items[least] as { cost: number }).cost) least = right;
        if (least === index) break;
        [items[least], items[index]] = [items[index] as { cost: number; state: number }, items[least] as { cost: number; state: number }];
        index = least;
      }
    }
    return top;
  }
}

/** The four ways a route runs on the grid: right, down, left, up. */
const STEPS: readonly Point[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

function stepOf(side: Side): number {
  return side === "right" ? 0 : side === "bottom" ? 1 : side === "left" ? 2 : 3;
}

function search(from: Box, to: Box, obstacles: readonly Box[], fromSides: readonly Side[], toSides: readonly Side[]): Point[] | null {
  const clearance = ROUTE_CLEARANCE;
  const ends = [padded(from, clearance), padded(to, clearance)];
  const others = obstacles.filter((box) => box.width > 0 && box.height > 0 && !ends.some((end) => overlaps(box, end))).map((box) => padded(box, clearance));
  const blocks = [...ends, ...others];
  const free = (point: Point) => !blocks.some((block) => strictlyInside(point, block));
  const out = (box: Box, side: Side): Point => {
    const middle = sideMiddle(box, side);
    const [dx, dy] = OUTWARD[side];
    return [middle[0] + dx * clearance, middle[1] + dy * clearance];
  };
  const starts = fromSides.map((side) => ({ side, point: out(from, side) })).filter((each) => free(each.point));
  const goals = toSides.map((side) => ({ side, point: out(to, side) })).filter((each) => free(each.point));
  if (starts.length === 0 || goals.length === 0) return null;
  const xs = lines([...blocks.flatMap((block) => [block.x, block.x + block.width]), ...starts.map((each) => each.point[0]), ...goals.map((each) => each.point[0])]);
  const ys = lines([...blocks.flatMap((block) => [block.y, block.y + block.height]), ...starts.map((each) => each.point[1]), ...goals.map((each) => each.point[1])]);
  const column = (x: number) => xs.indexOf(Math.round(x * 1000) / 1000);
  const row = (y: number) => ys.indexOf(Math.round(y * 1000) / 1000);
  const width = xs.length;
  const cells = width * ys.length;
  const open = new Uint8Array(cells);
  for (let j = 0; j < ys.length; j += 1) for (let i = 0; i < width; i += 1) open[j * width + i] = free([xs[i] as number, ys[j] as number]) ? 1 : 0;
  // Whether the grid line from one cell to the next along a step stays out of every box.
  const passes = (i: number, j: number, step: number): boolean => {
    const [dx, dy] = STEPS[step] as Point;
    const ni = i + dx;
    const nj = j + dy;
    if (ni < 0 || nj < 0 || ni >= width || nj >= ys.length || !open[nj * width + ni]) return false;
    const middle: Point = [((xs[i] as number) + (xs[ni] as number)) / 2, ((ys[j] as number) + (ys[nj] as number)) / 2];
    return free(middle);
  };
  const goalOf = new Map<number, number>();
  for (const goal of goals) goalOf.set(row(goal.point[1]) * width + column(goal.point[0]), (stepOf(goal.side) + 2) % 4);
  const estimate = (i: number, j: number) => Math.min(...goals.map((goal) => Math.abs((xs[i] as number) - goal.point[0]) + Math.abs((ys[j] as number) - goal.point[1])));
  // A state is a cell and the step that reached it.
  const best = new Float64Array(cells * 4).fill(Infinity);
  const cameFrom = new Int32Array(cells * 4).fill(-1);
  const queue = new Queue();
  for (const start of starts) {
    const i = column(start.point[0]);
    const j = row(start.point[1]);
    const state = (j * width + i) * 4 + stepOf(start.side);
    best[state] = clearance;
    queue.push(clearance + estimate(i, j), state);
  }
  let reached = -1;
  let reachedCost = Infinity;
  while (queue.size > 0) {
    const { cost, state } = queue.pop();
    if (cost >= reachedCost) break;
    const cell = state >> 2;
    const step = state & 3;
    const g = best[state] as number;
    if (cost - estimate(cell % width, Math.floor(cell / width)) > g + 1e-9) continue;
    const entering = goalOf.get(cell);
    if (entering !== undefined) {
      // The last piece enters the box along the normal of its side: a turn unless the route already runs that way.
      const total = g + clearance + (entering === step ? 0 : ROUTE_TURN_COST);
      if (total < reachedCost) {
        reachedCost = total;
        reached = state;
      }
    }
    const i = cell % width;
    const j = Math.floor(cell / width);
    for (let next = 0; next < 4; next += 1) {
      if (next === (step + 2) % 4 || !passes(i, j, next)) continue;
      const [dx, dy] = STEPS[next] as Point;
      const ni = i + dx;
      const nj = j + dy;
      const length = Math.abs((xs[ni] as number) - (xs[i] as number)) + Math.abs((ys[nj] as number) - (ys[j] as number));
      const nextState = ((nj * width + ni) << 2) | next;
      const nextCost = g + length + (next === step ? 0 : ROUTE_TURN_COST);
      if (nextCost < (best[nextState] as number)) {
        best[nextState] = nextCost;
        cameFrom[nextState] = state;
        queue.push(nextCost + estimate(ni, nj), nextState);
      }
    }
  }
  if (reached < 0) return null;
  const cellsOnWay: Point[] = [];
  for (let state = reached; state >= 0; state = cameFrom[state] as number) {
    const cell = state >> 2;
    cellsOnWay.push([xs[cell % width] as number, ys[Math.floor(cell / width)] as number]);
  }
  cellsOnWay.reverse();
  const first = cellsOnWay[0] as Point;
  const last = cellsOnWay.at(-1) as Point;
  const startSide = (starts.find((each) => each.point[0] === first[0] && each.point[1] === first[1]) ?? starts[0])!.side;
  const endSide = (goals.find((each) => each.point[0] === last[0] && each.point[1] === last[1]) ?? goals[0])!.side;
  return cleaned([sideMiddle(from, startSide), ...cellsOnWay, sideMiddle(to, endSide)], []);
}
