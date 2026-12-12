// Snapping a move on the canvas (design 10, decision 16). While a drag goes on, the edges and
// the center of what moves snap to the edges and centers of the other boxes within
// `SNAP_PIXELS` on screen, or to a gap equal to one between two other boxes, with a guide that
// shows why; otherwise its corner snaps to the grid of `GRID` scene units. Ctrl or Cmd held
// drags without snapping. Each axis snaps on its own.

/** The grid a drag snaps to when no other box is near, in scene units. */
export const GRID = 20;

/** How near, in pixels on screen, an edge or a center must come to another to snap to it. */
export const SNAP_PIXELS = 6;

/** A box of the scene, in scene units. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A guide drawn while a drag snaps: a line of alignment, or a gap with a tick at each end. */
export interface Guide {
  readonly kind: "line" | "gap";
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

/** A move after snapping: how far it goes, the guides that show why, and whether the grid decided it. */
export interface Snapped {
  readonly dx: number;
  readonly dy: number;
  readonly guides: readonly Guide[];
  readonly grid: boolean;
}

interface Axis {
  readonly start: number;
  readonly size: number;
  readonly crossStart: number;
  readonly crossSize: number;
}

interface Candidate {
  readonly shift: number;
  readonly guides: () => Guide[];
}

type Flip = (a1: number, b1: number, a2: number, b2: number) => [number, number, number, number];

const horizontal = (box: Box): Axis => ({ start: box.x, size: box.width, crossStart: box.y, crossSize: box.height });
const vertical = (box: Box): Axis => ({ start: box.y, size: box.height, crossStart: box.x, crossSize: box.width });
const onX: Flip = (a1, b1, a2, b2) => [a1, b1, a2, b2];
const onY: Flip = (a1, b1, a2, b2) => [b1, a1, b2, a2];

/**
 * Every place one axis could snap to: each edge or center of what moves on each edge or center
 * of another box, and each place that repeats a gap between two boxes of its row, after them,
 * before them or in the middle. `flip` turns an axis's guide into the scene's coordinates.
 */
function candidates(moving: Axis, others: readonly Axis[], flip: Flip): Candidate[] {
  const found: Candidate[] = [];
  const edges = (axis: Axis) => [axis.start, axis.start + axis.size / 2, axis.start + axis.size];
  for (const other of others) {
    for (const line of edges(other)) {
      for (const edge of edges(moving)) {
        found.push({
          shift: line - edge,
          guides: () => {
            const from = Math.min(other.crossStart, moving.crossStart);
            const to = Math.max(other.crossStart + other.crossSize, moving.crossStart + moving.crossSize);
            const [x1, y1, x2, y2] = flip(line, from, line, to);
            return [{ kind: "line", x1, y1, x2, y2 }];
          },
        });
      }
    }
  }
  const row = others.filter((other) => other.crossStart < moving.crossStart + moving.crossSize && moving.crossStart < other.crossStart + other.crossSize);
  const middle = moving.crossStart + moving.crossSize / 2;
  const segment = (from: number, to: number): Guide => {
    const [x1, y1, x2, y2] = flip(from, middle, to, middle);
    return { kind: "gap", x1, y1, x2, y2 };
  };
  // A gap counts between neighbors only: no other box of the row stands in it.
  const clear = (from: number, to: number, except: readonly Axis[]) =>
    row.every((other) => except.includes(other) || other.start + other.size / 2 <= from || other.start + other.size / 2 >= to);
  for (const a of row) {
    for (const b of row) {
      const gap = b.start - (a.start + a.size);
      if (a === b || gap <= 0 || !clear(a.start + a.size, b.start, [a, b])) continue;
      const after = b.start + b.size + gap;
      if (clear(b.start + b.size, after + moving.size, [a, b])) found.push({ shift: after - moving.start, guides: () => [segment(a.start + a.size, b.start), segment(b.start + b.size, after)] });
      const before = a.start - gap - moving.size;
      if (clear(before, a.start, [a, b])) found.push({ shift: before - moving.start, guides: () => [segment(before + moving.size, a.start), segment(a.start + a.size, b.start)] });
      const inside = (a.start + a.size + b.start - moving.size) / 2;
      if (inside > a.start + a.size) found.push({ shift: inside - moving.start, guides: () => [segment(a.start + a.size, inside), segment(inside + moving.size, b.start)] });
    }
  }
  return found;
}

/** The nearest place to snap to within `threshold`, or null. */
function nearest(found: readonly Candidate[], threshold: number): Candidate | null {
  let best: Candidate | null = null;
  for (const each of found) {
    if (Math.abs(each.shift) <= threshold && (!best || Math.abs(each.shift) < Math.abs(best.shift))) best = each;
  }
  return best;
}

/**
 * Every guide of the places where the box already stands, each once: lines on one coordinate
 * join into one line across every box they touch, so a row of boxes shows one guide.
 */
function guidesAt(found: readonly Candidate[]): Guide[] {
  const seen = new Map<string, Guide>();
  for (const each of found) {
    if (Math.abs(each.shift) > 0.5) continue;
    for (const guide of each.guides()) {
      const upright = guide.x1 === guide.x2;
      const key = guide.kind === "line" ? `line ${upright ? "x" : "y"} ${upright ? guide.x1 : guide.y1}` : JSON.stringify(guide);
      const known = seen.get(key);
      seen.set(
        key,
        known && guide.kind === "line"
          ? upright
            ? { ...known, y1: Math.min(known.y1, guide.y1), y2: Math.max(known.y2, guide.y2) }
            : { ...known, x1: Math.min(known.x1, guide.x1), x2: Math.max(known.x2, guide.x2) }
          : guide,
      );
    }
  }
  return [...seen.values()];
}

/**
 * Where a drag of `moving` by `dx` and `dy` goes once snapped to `others`, `threshold` being
 * `SNAP_PIXELS` in scene units: each axis to the nearest edge, center or equal gap, otherwise
 * the corner to the grid. The guides show every edge, center and gap the box then shares. With
 * `free`, Ctrl or Cmd held, it goes where the pointer says.
 *
 * @example
 * snapMove({ x: 0, y: 0, width: 100, height: 50 }, [{ x: 304, y: 200, width: 100, height: 50 }], 302, 7, 12, false);
 * // { dx: 304, dy: 0, ... }: its left on the other's left; its top on the grid
 */
export function snapMove(moving: Box, others: readonly Box[], dx: number, dy: number, threshold: number, free: boolean): Snapped {
  if (free) return { dx, dy, guides: [], grid: false };
  const moved: Box = { x: moving.x + dx, y: moving.y + dy, width: moving.width, height: moving.height };
  const alongX = nearest(candidates(horizontal(moved), others.map(horizontal), onX), threshold);
  const alongY = nearest(candidates(vertical(moved), others.map(vertical), onY), threshold);
  const toGrid = (start: number) => Math.round(start / GRID) * GRID - start;
  const shiftX = alongX ? alongX.shift : toGrid(moved.x);
  const shiftY = alongY ? alongY.shift : toGrid(moved.y);
  // The guides are drawn where the box stands once both axes snapped, so a line spans it.
  const placed: Box = { x: moved.x + shiftX, y: moved.y + shiftY, width: moved.width, height: moved.height };
  const guides = [
    ...(alongX ? guidesAt(candidates(horizontal(placed), others.map(horizontal), onX)) : []),
    ...(alongY ? guidesAt(candidates(vertical(placed), others.map(vertical), onY)) : []),
  ];
  return { dx: dx + shiftX, dy: dy + shiftY, guides, grid: !alongX || !alongY };
}

/**
 * The box around several boxes.
 *
 * @example
 * boundsOf([{ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 5, width: 10, height: 10 }]); // { x: 0, y: 0, width: 30, height: 15 }
 */
export function boundsOf(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}
