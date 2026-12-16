// The drawn look of a canvas (design 14): the outline of a box or a line redrawn as a hand
// draws it, and a fill of lines. Excalidraw draws both with rough.js from a random seed; here
// every stray comes from the name of the thing and from places along its outline, so a frame is
// the same each time it is drawn, and a box that moves or grows keeps its lines instead of
// shimmering. Functions without state, that answer paths every exporter reads.

/** How far a drawn line strays: an artist's hand, or a cartoonist's, looser. */
export type Hand = "artist" | "cartoonist";

/** How a fill of lines runs: one way, or both. */
export type Hatch = "hachure" | "cross-hatch";

/** A point in the units of the scene. */
export type RoughPoint = readonly [number, number];

/** An outline to draw by hand: its points in order, and whether the last joins the first. */
export interface Outline {
  readonly points: readonly RoughPoint[];
  readonly closed: boolean;
}

/** The shapes whose outline {@link outlineOf} gives. */
export type OutlinedShape = "rectangle" | "diamond" | "ellipse";

/** The most a line strays from its place, in scene units, for a side of {@link FULL_SIDE} or more. */
const STRAY: Readonly<Record<Hand, number>> = { artist: 2.5, cartoonist: 6 };

/** A side shorter than this strays in proportion to its length, so a small box keeps its shape. */
const FULL_SIDE = 160;

/** A corner that turns more than this, in radians, parts the line: a hand lifts the pen there. */
const CORNER = 1;

/** The angle of the lines of a fill, in radians: up to the right, as a right hand hatches. */
const HATCH_ANGLE = (-41 * Math.PI) / 180;

/** The most lines a fill draws one way; a larger box spaces them further apart. */
const MOST_LINES = 160;

const round = (value: number): number => Math.round(value * 100) / 100;

/** A number from the letters of a name (FNV-1a), the same on every computer. */
function seedOf(name: string): number {
  let hash = 0x811c9dc5;
  for (const letter of name) hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 0x01000193);
  return hash >>> 0;
}

/** Numbers from -1 to 1 in an order that `seed` fixes (mulberry32). */
function strays(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2147483648 - 1;
  };
}

/** The points of a quarter of an ellipse around `[cx, cy]`, from the angle `from`, without its last. */
function quarter(cx: number, cy: number, rx: number, ry: number, from: number, steps: number): RoughPoint[] {
  return Array.from({ length: steps }, (_, at) => {
    const angle = from + (at / steps) * (Math.PI / 2);
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)] as const;
  });
}

/**
 * The outline of a shape in its own box, from its corner: a rectangle with corners of
 * `radius`, a diamond with each corner cut at `radius` along its sides, or an ellipse.
 *
 * @example
 * outlineOf("rectangle", 100, 50, 0).points; // [[0, 0], [100, 0], [100, 50], [0, 50]]
 */
export function outlineOf(shape: OutlinedShape, width: number, height: number, radius: number): Outline {
  const [w, h] = [width, height];
  if (shape === "ellipse") {
    return { closed: true, points: [2, 3, 0, 1].flatMap((turn) => quarter(w / 2, h / 2, w / 2, h / 2, (turn * Math.PI) / 2, 12)) };
  }
  if (shape === "diamond") {
    const corners: readonly RoughPoint[] = [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]];
    const side = Math.hypot(w / 2, h / 2);
    const cut = side > 0 ? Math.min(radius, side / 4) / side : 0;
    if (cut === 0) return { closed: true, points: corners };
    const points = corners.flatMap((corner, at) => {
      const before = corners[(at + 3) % 4] as RoughPoint;
      const after = corners[(at + 1) % 4] as RoughPoint;
      const start = [corner[0] + (before[0] - corner[0]) * cut, corner[1] + (before[1] - corner[1]) * cut] as const;
      const end = [corner[0] + (after[0] - corner[0]) * cut, corner[1] + (after[1] - corner[1]) * cut] as const;
      // The quadratic curve of `roundDiamond`, through points of it.
      return [0, 0.25, 0.5, 0.75, 1].map((t) => [(1 - t) ** 2 * start[0] + 2 * t * (1 - t) * corner[0] + t * t * end[0], (1 - t) ** 2 * start[1] + 2 * t * (1 - t) * corner[1] + t * t * end[1]] as const);
    });
    return { closed: true, points };
  }
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  if (r === 0) return { closed: true, points: [[0, 0], [w, 0], [w, h], [0, h]] };
  const turn = Math.PI / 2;
  return {
    closed: true,
    points: [
      ...quarter(r, r, r, r, 2 * turn, 4), [r, 0],
      ...quarter(w - r, r, r, r, 3 * turn, 4), [w, r],
      ...quarter(w - r, h - r, r, r, 0, 4), [w - r, h],
      ...quarter(r, h - r, r, r, turn, 4), [0, h - r],
    ],
  };
}

/** An outline parted at its sharp corners, so each side is a stroke of its own. */
function sidesOf({ points, closed }: Outline): Outline[] {
  const kept = points.filter((point, at) => at === 0 || Math.hypot(point[0] - (points[at - 1] as RoughPoint)[0], point[1] - (points[at - 1] as RoughPoint)[1]) > 1e-6);
  const count = kept.length;
  if (count < 2) return [];
  const sharp = (at: number): boolean => {
    const here = kept[at] as RoughPoint;
    const before = kept[(at + count - 1) % count] as RoughPoint;
    const after = kept[(at + 1) % count] as RoughPoint;
    const turn = Math.atan2(after[1] - here[1], after[0] - here[0]) - Math.atan2(here[1] - before[1], here[0] - before[0]);
    return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > CORNER;
  };
  const corners = kept.map((_, at) => at).filter((at) => (closed ? true : at > 0 && at < count - 1) && sharp(at));
  if (closed && corners.length === 0) return [{ points: kept, closed: true }];
  const bounds = closed ? [...corners, (corners[0] as number) + count] : [0, ...corners, count - 1];
  const sides: Outline[] = [];
  for (let at = 0; at + 1 < bounds.length; at += 1) {
    const [from, to] = [bounds[at] as number, bounds[at + 1] as number];
    sides.push({ closed: false, points: Array.from({ length: to - from + 1 }, (_, step) => kept[(from + step) % count] as RoughPoint) });
  }
  return sides;
}

/**
 * A smooth path through `points`: each stretch a cubic curve whose handles follow its
 * neighbors, as long as a third of the stretch itself, so a short corner beside a long side
 * does not throw the line past it.
 */
function through(points: readonly RoughPoint[]): string {
  const at = (index: number): RoughPoint => points[Math.max(0, Math.min(points.length - 1, index))] as RoughPoint;
  const apart = (from: RoughPoint, to: RoughPoint): number => Math.hypot(to[0] - from[0], to[1] - from[1]);
  // The way the line goes at a point, of length 1 at most.
  const way = (index: number): RoughPoint => {
    const [before, here, after] = [at(index - 1), at(index), at(index + 1)];
    const reach = apart(before, here) + apart(here, after);
    return reach === 0 ? [0, 0] : [(after[0] - before[0]) / reach, (after[1] - before[1]) / reach];
  };
  let path = `M ${round(at(0)[0])} ${round(at(0)[1])}`;
  for (let index = 0; index + 1 < points.length; index += 1) {
    const [from, to, leaving, arriving] = [at(index), at(index + 1), way(index), way(index + 1)];
    const third = apart(from, to) / 3;
    path += ` C ${round(from[0] + leaving[0] * third)} ${round(from[1] + leaving[1] * third)} ${round(to[0] - arriving[0] * third)} ${round(to[1] - arriving[1] * third)} ${round(to[0])} ${round(to[1])}`;
  }
  return path;
}

/**
 * One pass of the pen along a side. The stray is read at a fixed number of places along it,
 * whatever its length, so the same name gives the same bends at every size. `pinned` keeps its
 * two ends in place, as the ends of a connector must touch their boxes.
 */
function pass(side: Outline, stray: () => number, most: number, pinned: boolean): string {
  const source = side.closed ? [...side.points, side.points[0] as RoughPoint] : side.points;
  const places: number[] = [0];
  for (let at = 1; at < source.length; at += 1) {
    const [from, to] = [source[at - 1] as RoughPoint, source[at] as RoughPoint];
    places.push((places[at - 1] as number) + Math.hypot(to[0] - from[0], to[1] - from[1]));
  }
  const length = places.at(-1) as number;
  if (length === 0) return "";
  const reach = most * Math.min(1, length / (side.closed ? 2 * FULL_SIDE : FULL_SIDE));
  const knots = Array.from({ length: side.closed ? 9 : 4 }, () => [stray() * reach, stray() * reach] as const);
  const straying = (share: number): RoughPoint => {
    const place = share * (knots.length - 1);
    const at = Math.min(knots.length - 2, Math.floor(place));
    const t = place - at;
    const eased = t * t * (3 - 2 * t);
    const [from, to] = [knots[at] as RoughPoint, knots[at + 1] as RoughPoint];
    const hold = pinned ? Math.min(1, 4 * share, 4 * (1 - share)) : 1;
    return [(from[0] + (to[0] - from[0]) * eased) * hold, (from[1] + (to[1] - from[1]) * eased) * hold];
  };
  // A long straight stretch takes points between its ends, so that it bends.
  const drawn: RoughPoint[] = [];
  for (let at = 0; at + 1 < source.length; at += 1) {
    const [from, to] = [source[at] as RoughPoint, source[at + 1] as RoughPoint];
    const [start, end] = [places[at] as number, places[at + 1] as number];
    const steps = Math.max(1, Math.round((6 * (end - start)) / length));
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      const [dx, dy] = straying((start + (end - start) * t) / length);
      drawn.push([from[0] + (to[0] - from[0]) * t + dx, from[1] + (to[1] - from[1]) * t + dy]);
    }
  }
  const last = source.at(-1) as RoughPoint;
  const [dx, dy] = straying(1);
  drawn.push([last[0] + dx, last[1] + dy]);
  return through(drawn);
}

/**
 * An outline as a hand draws it: each side its own stroke, drawn twice a little apart, or once
 * for a line of dashes or dots, which two passes would fill in. The same `name` gives the same
 * lines every time. `pinned` keeps the ends of an open line in place.
 *
 * @example
 * roughPath({ points: [[0, 0], [200, 0]], closed: false }, "asks", "artist", { pinned: true });
 * // "M 0 0 C 8.11 0.3 ... 200 0 M 0 0 C ... 200 0", the same each time
 */
export function roughPath(outline: Outline, name: string, hand: Hand, { pinned = false, once = false }: { readonly pinned?: boolean; readonly once?: boolean } = {}): string {
  const stray = strays(seedOf(name));
  const paths: string[] = [];
  for (const side of sidesOf(outline)) {
    paths.push(pass(side, stray, STRAY[hand], pinned));
    // The second pass strays less, as a hand that corrects the first.
    if (!once) paths.push(pass(side, stray, STRAY[hand] * 0.6, pinned));
  }
  return paths.filter((path) => path !== "").join(" ");
}

/** The stretches of the lines at `angle`, `gap` apart, that lie inside a closed outline. */
function stretches(points: readonly RoughPoint[], angle: number, gap: number): (readonly [RoughPoint, RoughPoint])[] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  // Turned so that the lines run across: each line is then one height.
  const turned = points.map(([x, y]) => [x * cos + y * sin, y * cos - x * sin] as const);
  const heights = turned.map(([, y]) => y);
  const [top, bottom] = [Math.min(...heights), Math.max(...heights)];
  const spaced = Math.max(gap, (bottom - top) / MOST_LINES);
  const found: (readonly [RoughPoint, RoughPoint])[] = [];
  for (let height = top + spaced / 2; height < bottom; height += spaced) {
    const crossings: number[] = [];
    turned.forEach((from, at) => {
      const to = turned[(at + 1) % turned.length] as RoughPoint;
      if (from[1] <= height !== to[1] <= height) crossings.push(from[0] + ((height - from[1]) / (to[1] - from[1])) * (to[0] - from[0]));
    });
    crossings.sort((a, b) => a - b);
    for (let at = 0; at + 1 < crossings.length; at += 2) {
      const back = (x: number): RoughPoint => [x * cos - height * sin, x * sin + height * cos];
      found.push([back(crossings[at] as number), back(crossings[at + 1] as number)]);
    }
  }
  return found;
}

/** The space between the lines of a fill, and how wide each is, for a stroke of `strokeWidth`. */
export function hatchOf(strokeWidth: number): { readonly gap: number; readonly width: number } {
  return { gap: 8 + 2 * strokeWidth, width: 1 + strokeWidth / 2 };
}

/**
 * A fill of lines inside a closed outline, `gap` apart, one way for `hachure` and both ways
 * for `cross-hatch`. With a `hand`, each line strays a little; without one it is straight. No
 * line leaves the outline by more than the hand strays, so no clipping is needed.
 *
 * @example
 * hatchPath(outlineOf("rectangle", 100, 50, 0), "idea", "hachure", 12, null); // "M 0 ... L ... M ..."
 */
export function hatchPath(outline: Outline, name: string, hatch: Hatch, gap: number, hand: Hand | null): string {
  const stray = strays(seedOf(`${name} fill`));
  const reach = hand === null ? 0 : STRAY[hand] * 0.5;
  const angles = hatch === "cross-hatch" ? [HATCH_ANGLE, HATCH_ANGLE + Math.PI / 2] : [HATCH_ANGLE];
  return angles
    .flatMap((angle) => stretches(outline.points, angle, gap))
    .map(([from, to]) => {
      if (reach === 0) return `M ${round(from[0])} ${round(from[1])} L ${round(to[0])} ${round(to[1])}`;
      const near = Math.min(reach, Math.hypot(to[0] - from[0], to[1] - from[1]) / 6);
      const bent = ([x, y]: RoughPoint): RoughPoint => [x + stray() * near, y + stray() * near];
      return through([bent(from), bent([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]), bent(to)]);
    })
    .join(" ");
}
