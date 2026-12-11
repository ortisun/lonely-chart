// Paths of cubic Bézier curves, the one shape every drawn object of the engine is made of.
// A path is a list of points, four for each curve: the start, two handles and the end. A new
// stroke starts where a curve does not begin at the end of the one before. Keeping one kind
// of curve is what lets any shape be drawn in part and turned into any other, as in Manim.
import { type Vec3, add, close, distance, lerp, scale, sub } from "./vec.ts";

/** The points of a path, four for each cubic curve. Never changed in place. */
export type Points = readonly Vec3[];

/** The four points of one cubic curve: start, first handle, second handle, end. */
export type Curve = readonly [Vec3, Vec3, Vec3, Vec3];

const EMPTY: Points = [];

/** The point of a cubic curve at the parameter `t`, from 0 to 1. */
export function bezier(a: Vec3, h1: Vec3, h2: Vec3, b: Vec3, t: number): Vec3 {
  const u = 1 - t;
  const w0 = u * u * u;
  const w1 = 3 * u * u * t;
  const w2 = 3 * u * t * t;
  const w3 = t * t * t;
  return [
    w0 * a[0] + w1 * h1[0] + w2 * h2[0] + w3 * b[0],
    w0 * a[1] + w1 * h1[1] + w2 * h2[1] + w3 * b[1],
    w0 * a[2] + w1 * h1[2] + w2 * h2[2] + w3 * b[2],
  ];
}

/** The part of a cubic curve between two parameters, itself a cubic curve (de Casteljau). */
export function splitCurve(curve: Curve, from: number, to: number): Curve {
  const [a, h1, h2, b] = curve;
  if (from <= 0 && to >= 1) return curve;
  // Cut at `to`, then cut what is left at `from / to`.
  const left = (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Curve => {
    const q0 = lerp(p0, p1, t);
    const q1 = lerp(p1, p2, t);
    const q2 = lerp(p2, p3, t);
    const r0 = lerp(q0, q1, t);
    const r1 = lerp(q1, q2, t);
    return [p0, q0, r0, lerp(r0, r1, t)];
  };
  const right = (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Curve => {
    const q0 = lerp(p0, p1, t);
    const q1 = lerp(p1, p2, t);
    const q2 = lerp(p2, p3, t);
    const r0 = lerp(q0, q1, t);
    const r1 = lerp(q1, q2, t);
    return [lerp(r0, r1, t), r1, q2, p3];
  };
  const head = to >= 1 ? curve : left(a, h1, h2, b, to);
  if (from <= 0) return head;
  return right(head[0], head[1], head[2], head[3], to <= 0 ? 0 : from / to);
}

/** The straight curve from one point to another, with its handles at the thirds. */
export function lineCurve(a: Vec3, b: Vec3): Curve {
  return [a, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b];
}

/** The curve at an index of a path. */
export function curveAt(points: Points, index: number): Curve {
  const at = index * 4;
  return [points[at] as Vec3, points[at + 1] as Vec3, points[at + 2] as Vec3, points[at + 3] as Vec3];
}

/** The number of curves of a path. */
export function curveCount(points: Points): number {
  return Math.floor(points.length / 4);
}

/** The length of one curve, measured on eight chords. */
export function curveLength(curve: Curve): number {
  const [a, h1, h2, b] = curve;
  let length = 0;
  let previous = a;
  for (let step = 1; step <= 8; step += 1) {
    const point = bezier(a, h1, h2, b, step / 8);
    length += distance(previous, point);
    previous = point;
  }
  return length;
}

const LENGTHS = new WeakMap<Points, readonly number[]>();

/** The length of the path up to the end of each curve. Kept for each list of points. */
export function cumulativeLengths(points: Points): readonly number[] {
  const known = LENGTHS.get(points);
  if (known) return known;
  const lengths: number[] = [];
  let total = 0;
  for (let index = 0; index < curveCount(points); index += 1) {
    total += curveLength(curveAt(points, index));
    lengths.push(total);
  }
  LENGTHS.set(points, lengths);
  return lengths;
}

/** The length of a path. */
export function pathLength(points: Points): number {
  return cumulativeLengths(points).at(-1) ?? 0;
}

/** Where a proportion of the length of a path falls: the curve and the parameter on it. */
function locate(points: Points, proportion: number): { index: number; t: number } {
  const lengths = cumulativeLengths(points);
  const count = lengths.length;
  const total = lengths[count - 1] ?? 0;
  if (count === 0) return { index: 0, t: 0 };
  if (total <= 1e-12) {
    // A path with no length: every curve has the same share.
    const at = Math.min(count - 1e-9, Math.max(0, proportion) * count);
    return { index: Math.floor(at), t: at - Math.floor(at) };
  }
  const target = Math.max(0, Math.min(1, proportion)) * total;
  let low = 0;
  let high = count - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((lengths[middle] as number) < target) low = middle + 1;
    else high = middle;
  }
  const before = low === 0 ? 0 : (lengths[low - 1] as number);
  const own = (lengths[low] as number) - before;
  return { index: low, t: own <= 1e-12 ? 1 : (target - before) / own };
}

/**
 * The part of a path between two proportions of its length, from 0 to 1. This is how an
 * object is drawn little by little: `partial(points, 0, 0.5)` is its first half.
 */
export function partial(points: Points, lower: number, upper: number): Points {
  const count = curveCount(points);
  if (count === 0 || upper <= lower) return EMPTY;
  if (lower <= 0 && upper >= 1) return points;
  const start = locate(points, lower);
  const end = locate(points, upper);
  const result: Vec3[] = [];
  for (let index = start.index; index <= end.index; index += 1) {
    const from = index === start.index ? start.t : 0;
    const to = index === end.index ? end.t : 1;
    if (to <= from && index !== start.index) continue;
    result.push(...splitCurve(curveAt(points, index), from, to));
  }
  return result;
}

/** The point at a proportion of the length of a path. */
export function pointAtProportion(points: Points, proportion: number): Vec3 {
  if (curveCount(points) === 0) return points[0] ?? [0, 0, 0];
  const { index, t } = locate(points, proportion);
  const [a, h1, h2, b] = curveAt(points, index);
  return bezier(a, h1, h2, b, t);
}

/** The strokes of a path: a new one starts where a curve does not continue the one before. */
export function subpaths(points: Points): Points[] {
  const result: Points[] = [];
  let start = 0;
  const count = curveCount(points);
  for (let index = 1; index <= count; index += 1) {
    const ended = index === count || !close(points[index * 4 - 1] as Vec3, points[index * 4] as Vec3);
    if (ended) {
      result.push(points.slice(start * 4, index * 4));
      start = index;
    }
  }
  return result;
}

/** True when a stroke ends where it starts. */
export function isClosed(stroke: Points): boolean {
  return stroke.length >= 4 && close(stroke[0] as Vec3, stroke[stroke.length - 1] as Vec3);
}

/**
 * The same stroke made of more curves, by cutting its longest curves. Two paths need the
 * same number of curves before one can turn into the other.
 */
export function withCurveCount(stroke: Points, wanted: number): Points {
  const count = curveCount(stroke);
  if (count === 0 || wanted <= count) return stroke;
  const lengths = Array.from({ length: count }, (_, index) => curveLength(curveAt(stroke, index)));
  const pieces = new Array<number>(count).fill(1);
  for (let extra = count; extra < wanted; extra += 1) {
    let best = 0;
    let bestShare = -1;
    for (let index = 0; index < count; index += 1) {
      const share = (lengths[index] as number) / (pieces[index] as number);
      // A stroke with no length is cut evenly.
      const value = share > 1e-12 ? share : 1 / (pieces[index] as number) / 1e12;
      if (value > bestShare) {
        bestShare = value;
        best = index;
      }
    }
    pieces[best] = (pieces[best] as number) + 1;
  }
  const result: Vec3[] = [];
  for (let index = 0; index < count; index += 1) {
    const curve = curveAt(stroke, index);
    const parts = pieces[index] as number;
    for (let part = 0; part < parts; part += 1) {
      result.push(...splitCurve(curve, part / parts, (part + 1) / parts));
    }
  }
  return result;
}

/** A stroke of curves that all sit on one point, which stands for a stroke that is missing. */
function nullStroke(at: Vec3, count: number): Points {
  return new Array<Vec3>(count * 4).fill(at);
}

/**
 * Two paths with the same strokes and the same number of curves in each, so that one can be
 * interpolated into the other point by point. A stroke that one path lacks starts as a point.
 */
export function alignPaths(a: Points, b: Points): [Points, Points] {
  if (a.length === b.length && a.length % 4 === 0) {
    const sa = subpaths(a);
    const sb = subpaths(b);
    if (sa.length === sb.length && sa.every((stroke, index) => stroke.length === sb[index]?.length)) return [a, b];
  }
  const strokesA = subpaths(a);
  const strokesB = subpaths(b);
  const outA: Vec3[] = [];
  const outB: Vec3[] = [];
  const count = Math.max(strokesA.length, strokesB.length);
  for (let index = 0; index < count; index += 1) {
    let strokeA = strokesA[index];
    let strokeB = strokesB[index];
    if (!strokeA && !strokeB) continue;
    if (!strokeA) strokeA = nullStroke(outA.at(-1) ?? a[0] ?? (strokeB as Points)[0] ?? [0, 0, 0], curveCount(strokeB as Points));
    if (!strokeB) strokeB = nullStroke(outB.at(-1) ?? b[0] ?? strokeA[0] ?? [0, 0, 0], curveCount(strokeA));
    const curves = Math.max(curveCount(strokeA), curveCount(strokeB));
    outA.push(...withCurveCount(strokeA, curves));
    outB.push(...withCurveCount(strokeB, curves));
  }
  return [outA, outB];
}

/** The points of two aligned paths interpolated at `t`. */
export function interpolatePoints(a: Points, b: Points, t: number): Points {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const result = new Array<Vec3>(Math.min(a.length, b.length));
  for (let index = 0; index < result.length; index += 1) {
    result[index] = lerp(a[index] as Vec3, b[index] as Vec3, t);
  }
  return result;
}

/** A path of straight lines through the given corners. */
export function cornersPath(corners: readonly Vec3[]): Points {
  const result: Vec3[] = [];
  for (let index = 1; index < corners.length; index += 1) {
    result.push(...lineCurve(corners[index - 1] as Vec3, corners[index] as Vec3));
  }
  return result;
}

/**
 * An arc of a circle about the origin in the plane of the screen, as cubic curves, each of at
 * most a quarter turn.
 */
export function arcPath(startAngle: number, angle: number, radius = 1, center: Vec3 = [0, 0, 0]): Points {
  const pieces = Math.max(1, Math.ceil(Math.abs(angle) / (Math.PI / 2) - 1e-9));
  const step = angle / pieces;
  // The distance of a handle that makes a cubic curve follow a circle.
  const handle = (4 / 3) * Math.tan(step / 4) * radius;
  const result: Vec3[] = [];
  for (let piece = 0; piece < pieces; piece += 1) {
    const a0 = startAngle + piece * step;
    const a1 = a0 + step;
    const p0: Vec3 = [radius * Math.cos(a0), radius * Math.sin(a0), 0];
    const p1: Vec3 = [radius * Math.cos(a1), radius * Math.sin(a1), 0];
    const t0: Vec3 = [-Math.sin(a0), Math.cos(a0), 0];
    const t1: Vec3 = [-Math.sin(a1), Math.cos(a1), 0];
    result.push(add(p0, center), add(p0, scale(t0, handle), center), add(p1, scale(t1, -handle), center), add(p1, center));
  }
  return result;
}

/**
 * Builds a path from the drawing commands of a canvas: `moveTo`, `lineTo`, `bezierCurveTo`,
 * `quadraticCurveTo`, `arc`, `rect` and `closePath`. The generators of `d3-shape` draw into
 * it, so any D3 curve becomes a path of the engine.
 *
 * @example
 * const builder = new PathBuilder();
 * line().curve(curveNatural).context(builder)(data);
 * builder.points; // cubic curves through the data
 */
export class PathBuilder {
  private readonly result: Vec3[] = [];
  private start: Vec3 | null = null;
  private current: Vec3 | null = null;

  /** The points drawn so far. */
  get points(): Points {
    return this.result;
  }

  /** Start a new stroke at a point. */
  moveTo(x: number, y: number): void {
    this.start = [x, y, 0];
    this.current = this.start;
  }

  /** Draw a straight line to a point. */
  lineTo(x: number, y: number): void {
    const to: Vec3 = [x, y, 0];
    if (!this.current) {
      this.moveTo(x, y);
      return;
    }
    this.result.push(...lineCurve(this.current, to));
    this.current = to;
  }

  /** Draw a cubic curve with two handles to a point. */
  bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void {
    const from = this.current ?? [x1, y1, 0];
    const to: Vec3 = [x, y, 0];
    this.result.push(from, [x1, y1, 0], [x2, y2, 0], to);
    this.current = to;
    this.start ??= from;
  }

  /** Draw a quadratic curve with one handle to a point, kept as the same cubic curve. */
  quadraticCurveTo(x1: number, y1: number, x: number, y: number): void {
    const from = this.current ?? [x1, y1, 0];
    const handle: Vec3 = [x1, y1, 0];
    const to: Vec3 = [x, y, 0];
    this.result.push(from, lerp(from, handle, 2 / 3), lerp(to, handle, 2 / 3), to);
    this.current = to;
    this.start ??= from;
  }

  /** Draw an arc of a circle, with a line to its start when the stroke is elsewhere. */
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, counterclockwise = false): void {
    let sweep = endAngle - startAngle;
    const turn = 2 * Math.PI;
    if (counterclockwise) {
      if (sweep > 0) sweep = (sweep % turn) - turn;
      if (sweep < -turn) sweep = -turn;
    } else {
      if (sweep < 0) sweep = (sweep % turn) + turn;
      if (sweep > turn) sweep = turn;
    }
    const first: Vec3 = [x + radius * Math.cos(startAngle), y + radius * Math.sin(startAngle), 0];
    if (this.current && !close(this.current, first)) this.lineTo(first[0], first[1]);
    else if (!this.current) this.moveTo(first[0], first[1]);
    if (Math.abs(sweep) < 1e-12) return;
    const points = arcPath(startAngle, sweep, radius, [x, y, 0]);
    this.result.push(...points);
    this.current = points.at(-1) as Vec3;
  }

  /** Draw a rectangle as a closed stroke. */
  rect(x: number, y: number, width: number, height: number): void {
    this.moveTo(x, y);
    this.lineTo(x + width, y);
    this.lineTo(x + width, y + height);
    this.lineTo(x, y + height);
    this.closePath();
  }

  /** Close the stroke with a line back to its start. */
  closePath(): void {
    if (this.current && this.start && !close(this.current, this.start)) {
      this.result.push(...lineCurve(this.current, this.start));
    }
    this.current = this.start;
  }
}

/** True when the handles of a curve sit on the line between its ends, at the thirds. */
function straight(curve: Curve): boolean {
  const [a, h1, h2, b] = curve;
  return close(h1, lerp(a, b, 1 / 3), 1e-4) && close(h2, lerp(a, b, 2 / 3), 1e-4);
}

/** A number of the path data, with two decimals at most. */
function number(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/**
 * The path data of SVG for points already in the coordinates of the page, where y goes down.
 * A straight curve is written as a line and a stroke that ends where it starts is closed.
 *
 * @example
 * svgPathData(cornersPath([[0, 0, 0], [10, 0, 0], [10, 5, 0]])); // "M0 0L10 0L10 5"
 */
export function svgPathData(points: Points): string {
  let data = "";
  for (const stroke of subpaths(points)) {
    const first = stroke[0] as Vec3;
    data += `M${number(first[0])} ${number(first[1])}`;
    const count = curveCount(stroke);
    const closed = isClosed(stroke) && count > 1;
    for (let index = 0; index < count; index += 1) {
      const curve = curveAt(stroke, index);
      const last = index === count - 1;
      if (straight(curve)) {
        // The line that closes a stroke is drawn by Z.
        if (!(closed && last)) data += `L${number(curve[3][0])} ${number(curve[3][1])}`;
      } else {
        data += `C${number(curve[1][0])} ${number(curve[1][1])} ${number(curve[2][0])} ${number(curve[2][1])} ${number(curve[3][0])} ${number(curve[3][1])}`;
      }
    }
    if (closed) data += "Z";
  }
  return data;
}

/** The most commands the path data of an SVG may hold before the parser refuses it. */
export const MAX_SVG_COMMANDS = 100_000;

/**
 * The path of the `d` attribute of an SVG path, in the coordinates it was written in, where
 * y goes down. It reads every command of SVG 1.1: M, L, H, V, C, S, Q, T, A and Z, absolute
 * and relative.
 *
 * @example
 * parseSvgPath("M0 0 h10 v5 z"); // a closed triangle
 *
 * @throws Error when the data has a command it cannot read or more than
 * {@link MAX_SVG_COMMANDS} commands, since path data comes from outside.
 */
export function parseSvgPath(data: string): Points {
  const tokens = data.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const builder = new PathBuilder();
  let at = 0;
  let command = "";
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let lastHandle: [number, number] | null = null;
  let lastKind = "";
  let commands = 0;
  const next = (): number => {
    const token = tokens[at];
    if (token === undefined || /^[a-zA-Z]$/.test(token)) {
      throw new Error(`The path data ends in the middle of the command "${command}".`);
    }
    at += 1;
    return Number(token);
  };
  while (at < tokens.length) {
    const token = tokens[at] as string;
    if (/^[a-zA-Z]$/.test(token)) {
      command = token;
      at += 1;
    } else if (command === "") {
      throw new Error("The path data does not start with a command.");
    } else if (command === "M") {
      command = "L";
    } else if (command === "m") {
      command = "l";
    }
    commands += 1;
    if (commands > MAX_SVG_COMMANDS) {
      throw new Error(`The path data has more than ${MAX_SVG_COMMANDS} commands.`);
    }
    const relative = command === command.toLowerCase();
    const dx = relative ? x : 0;
    const dy = relative ? y : 0;
    const kind = command.toUpperCase();
    switch (kind) {
      case "M": {
        x = next() + dx;
        y = next() + dy;
        startX = x;
        startY = y;
        builder.moveTo(x, y);
        break;
      }
      case "L": {
        x = next() + dx;
        y = next() + dy;
        builder.lineTo(x, y);
        break;
      }
      case "H": {
        x = next() + dx;
        builder.lineTo(x, y);
        break;
      }
      case "V": {
        y = next() + dy;
        builder.lineTo(x, y);
        break;
      }
      case "C": {
        const x1 = next() + dx;
        const y1 = next() + dy;
        const x2 = next() + dx;
        const y2 = next() + dy;
        x = next() + dx;
        y = next() + dy;
        builder.bezierCurveTo(x1, y1, x2, y2, x, y);
        lastHandle = [x2, y2];
        break;
      }
      case "S": {
        const reflected: [number, number] = lastHandle && (lastKind === "C" || lastKind === "S") ? [2 * x - lastHandle[0], 2 * y - lastHandle[1]] : [x, y];
        const x2 = next() + dx;
        const y2 = next() + dy;
        x = next() + dx;
        y = next() + dy;
        builder.bezierCurveTo(reflected[0], reflected[1], x2, y2, x, y);
        lastHandle = [x2, y2];
        break;
      }
      case "Q": {
        const x1 = next() + dx;
        const y1 = next() + dy;
        x = next() + dx;
        y = next() + dy;
        builder.quadraticCurveTo(x1, y1, x, y);
        lastHandle = [x1, y1];
        break;
      }
      case "T": {
        const reflected: [number, number] = lastHandle && (lastKind === "Q" || lastKind === "T") ? [2 * x - lastHandle[0], 2 * y - lastHandle[1]] : [x, y];
        x = next() + dx;
        y = next() + dy;
        builder.quadraticCurveTo(reflected[0], reflected[1], x, y);
        lastHandle = reflected;
        break;
      }
      case "A": {
        const rx = next();
        const ry = next();
        const rotation = next();
        const large = next() !== 0;
        const sweep = next() !== 0;
        const fromX = x;
        const fromY = y;
        x = next() + dx;
        y = next() + dy;
        for (const curve of ellipticArc(fromX, fromY, rx, ry, rotation, large, sweep, x, y)) {
          builder.bezierCurveTo(...curve);
        }
        break;
      }
      case "Z": {
        builder.closePath();
        x = startX;
        y = startY;
        break;
      }
      default:
        throw new Error(`The path data has the command "${command}", which is not one of SVG.`);
    }
    lastKind = kind;
  }
  return builder.points;
}

/** An elliptic arc of SVG as cubic curves: handles and end of each (SVG 1.1, appendix F.6). */
type ArcCurve = [number, number, number, number, number, number];

function ellipticArc(x1: number, y1: number, rxIn: number, ryIn: number, degrees: number, large: boolean, sweep: boolean, x2: number, y2: number): ArcCurve[] {
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0 || (x1 === x2 && y1 === y2)) {
    return x1 === x2 && y1 === y2 ? [] : [[x1 + (x2 - x1) / 3, y1 + (y2 - y1) / 3, x1 + (2 * (x2 - x1)) / 3, y1 + (2 * (y2 - y1)) / 3, x2, y2]];
  }
  const phi = (degrees * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const px = (cos * (x1 - x2)) / 2 + (sin * (y1 - y2)) / 2;
  const py = (-sin * (x1 - x2)) / 2 + (cos * (y1 - y2)) / 2;
  const lambda = (px * px) / (rx * rx) + (py * py) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const numerator = rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px;
  const denominator = rx * rx * py * py + ry * ry * px * px;
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, numerator / denominator));
  const cxp = (factor * rx * py) / ry;
  const cyp = (-factor * ry * px) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number): number => {
    const sign = ux * vy - uy * vx < 0 ? -1 : 1;
    const cosine = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
    return sign * Math.acos(Math.max(-1, Math.min(1, cosine)));
  };
  const theta = angle(1, 0, (px - cxp) / rx, (py - cyp) / ry);
  let delta = angle((px - cxp) / rx, (py - cyp) / ry, (-px - cxp) / rx, (-py - cyp) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  const unit = arcPath(theta, delta, 1);
  const place = (p: Vec3): [number, number] => [cos * rx * p[0] - sin * ry * p[1] + cx, sin * rx * p[0] + cos * ry * p[1] + cy];
  const curves: ArcCurve[] = [];
  for (let index = 0; index < curveCount(unit); index += 1) {
    const [, h1, h2, end] = curveAt(unit, index);
    curves.push([...place(h1), ...place(h2), ...place(end)]);
  }
  return curves;
}

/** The corners of the box around some points: the least and the greatest of each coordinate. */
export function boundingBox(points: Points): { min: Vec3; max: Vec3 } | null {
  if (points.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const p of points) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
    if (p[2] < minZ) minZ = p[2];
    if (p[2] > maxZ) maxZ = p[2];
  }
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
}

/** The points moved by a vector. */
export function translate(points: Points, by: Vec3): Points {
  return points.map((p) => add(p, by));
}

/** The vector from the start of a path to its end, or zero for an empty path. */
export function span(points: Points): Vec3 {
  const first = points[0];
  const last = points.at(-1);
  return first && last ? sub(last, first) : [0, 0, 0];
}
