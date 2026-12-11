// The tips of Manim other than the filled triangle an Arrow is made with: a stealth tip, a
// circle, a square and an open triangle. A tip is a path that starts at the point it points
// with, and whose middle, by length, is its base, where the line of the arrow ends. That one
// convention is what lets any tip be put on any arrow, or drawn at the end of an edge of a
// graph, without knowing its shape.
import { arcPath, cornersPath, type Points } from "../math/bezier.ts";
import { ORIGIN, TAU, type Vec3, add, angleOf, distance, norm, rotatePoint, scale, sub } from "../math/vec.ts";
import { type Arrow, DEFAULT_TIP_LENGTH } from "./geometry.ts";
import { type StyleOptions, VMobject } from "./vmobject.ts";

/** How a tip is made. */
export interface TipOptions extends StyleOptions {
  /** The length of the tip along the arrow, in scene units: 0.35 by default. */
  readonly length?: number;
}

/**
 * The tip of an arrow. Its path starts at the point it points with and is the same on both
 * sides of its axis, so the point halfway along the path is its base. The functions of this
 * module make one that points right with its point at the origin.
 *
 * @example
 * const tip = stealthTip({ length: 0.3 });
 * tip.getLength(); // the distance from its point to its base
 */
export class ArrowTip extends VMobject {
  /** The point the tip points with. */
  getTipPoint(): Vec3 {
    return this.points[0] ?? ORIGIN;
  }

  /** The point where the line of the arrow ends. */
  getBase(): Vec3 {
    return this.pointFromProportion(0.5);
  }

  /** The vector from the base to the point. */
  getVector(): Vec3 {
    return sub(this.getTipPoint(), this.getBase());
  }

  /** The angle the tip points at, from the x axis, in radians. */
  getTipAngle(): number {
    return angleOf(this.getVector());
  }

  /** The distance from the base to the point. */
  getLength(): number {
    return norm(this.getVector());
  }
}

function tip(points: Points, defaults: StyleOptions, options: TipOptions): ArrowTip {
  return new ArrowTip({ ...defaults, ...options }).setPoints(points);
}

function trianglePoints(length: number, width: number): Points {
  return cornersPath([ORIGIN, [-length, width / 2, 0], [-length, -width / 2, 0], ORIGIN]);
}

function squarePoints(length: number): Points {
  const half = length / 2;
  return cornersPath([ORIGIN, [0, half, 0], [-length, half, 0], [-length, -half, 0], [0, -half, 0], ORIGIN]);
}

/**
 * A filled triangle: the tip an Arrow is made with.
 *
 * @example
 * setArrowTip(arrow, arrowTriangleFilledTip({ width: 0.2 }));
 */
export function arrowTriangleFilledTip(options: TipOptions & { readonly width?: number } = {}): ArrowTip {
  const length = options.length ?? DEFAULT_TIP_LENGTH;
  return tip(trianglePoints(length, options.width ?? length), { fillOpacity: 1, strokeWidth: 0 }, options);
}

/**
 * The outline of a triangle.
 *
 * @example
 * setArrowTip(arrow, arrowTriangleTip());
 */
export function arrowTriangleTip(options: TipOptions & { readonly width?: number } = {}): ArrowTip {
  const length = options.length ?? DEFAULT_TIP_LENGTH;
  return tip(trianglePoints(length, options.width ?? length), { fillOpacity: 0, strokeWidth: 3 }, options);
}

/**
 * A filled circle.
 *
 * @example
 * setArrowTip(arrow, arrowCircleFilledTip());
 */
export function arrowCircleFilledTip(options: TipOptions = {}): ArrowTip {
  const length = options.length ?? DEFAULT_TIP_LENGTH;
  return tip(arcPath(0, TAU, length / 2, [-length / 2, 0, 0]), { fillOpacity: 1, strokeWidth: 0 }, options);
}

/**
 * The outline of a circle.
 *
 * @example
 * setArrowTip(arrow, arrowCircleTip());
 */
export function arrowCircleTip(options: TipOptions = {}): ArrowTip {
  const length = options.length ?? DEFAULT_TIP_LENGTH;
  return tip(arcPath(0, TAU, length / 2, [-length / 2, 0, 0]), { fillOpacity: 0, strokeWidth: 3 }, options);
}

/**
 * A filled square.
 *
 * @example
 * setArrowTip(arrow, arrowSquareFilledTip());
 */
export function arrowSquareFilledTip(options: TipOptions = {}): ArrowTip {
  return tip(squarePoints(options.length ?? DEFAULT_TIP_LENGTH), { fillOpacity: 1, strokeWidth: 0 }, options);
}

/**
 * The outline of a square.
 *
 * @example
 * setArrowTip(arrow, arrowSquareTip());
 */
export function arrowSquareTip(options: TipOptions = {}): ArrowTip {
  return tip(squarePoints(options.length ?? DEFAULT_TIP_LENGTH), { fillOpacity: 0, strokeWidth: 3 }, options);
}

/**
 * A stealth tip: a triangle with a notch at its back, as the arrows of TikZ. As in Manim, its
 * length is measured from its point to the notch, which is its base, half the length of the
 * other tips by default; its wings reach 1.6 times as far back.
 *
 * @example
 * setArrowTip(arrow, stealthTip());
 */
export function stealthTip(options: TipOptions = {}): ArrowTip {
  const length = options.length ?? DEFAULT_TIP_LENGTH / 2;
  const points = cornersPath([ORIGIN, [-1.6 * length, 0.8 * length, 0], [-length, 0, 0], [-1.6 * length, -0.8 * length, 0], ORIGIN]);
  return tip(points, { fillOpacity: 1, strokeWidth: 3 }, options);
}

/**
 * The path of a tip as it points right from the origin with its base one unit behind its
 * point: the shape of the tip, free of its place and its size. Any path that follows the
 * convention of {@link ArrowTip} is read, the triangle an Arrow is made with included.
 *
 * @example
 * unitTipPoints(stealthTip({ length: 2 })); // the same points as for a stealth tip of length 1
 *
 * @throws Error when the tip has no length.
 */
export function unitTipPoints(shape: VMobject): Points {
  const from = shape.points[0] ?? ORIGIN;
  const vector = sub(from, shape.pointFromProportion(0.5));
  const length = norm(vector);
  if (length < 1e-9) throw new Error("The tip has no length: its point and its base are one point.");
  const angle = -angleOf(vector);
  return shape.points.map((point) => scale(rotatePoint(sub(point, from), angle), 1 / length));
}

/**
 * The points of a tip of unit shape, put with its point at a place, pointing along a
 * direction of length 1, at a length in scene units.
 *
 * @example
 * placeTipPoints(unitTipPoints(tip), [2, 0, 0], UP, 0.3); // the tip points up from (2, 0)
 */
export function placeTipPoints(unit: Points, at: Vec3, direction: Vec3, length: number): Points {
  const [cos, sin] = [direction[0], direction[1]];
  return unit.map((point) => add(at, [(point[0] * cos - point[1] * sin) * length, (point[0] * sin + point[1] * cos) * length, point[2] * length]));
}

/**
 * Put a tip on an arrow in place of the one it has. The tip is scaled so that its base sits
 * where the line of the arrow ends, so the line does not change: the size of a tip is the
 * `tipLength` the arrow was made with. The tip takes the color of the arrow.
 *
 * @example
 * const arrow = new Arrow(LEFT, RIGHT);
 * setArrowTip(arrow, stealthTip());
 * setArrowTip(new DoubleArrow(LEFT, RIGHT), arrowCircleTip(), { atStart: true });
 *
 * @throws Error when `atStart` is asked of an arrow with one tip, or the arrow has no length.
 */
export function setArrowTip<T extends Arrow>(arrow: T, shape: ArrowTip, options: { readonly atStart?: boolean } = {}): T {
  const atStart = options.atStart ?? false;
  const old = atStart ? arrow.startTip : arrow.tip;
  if (!old) throw new Error("The arrow has no tip at its start: make it with DoubleArrow, or with the option double.");
  const point = old.points[0] ?? (atStart ? arrow.getStart() : arrow.getEnd());
  const lineEnd = atStart ? arrow.getStart() : arrow.getEnd();
  const length = distance(point, lineEnd);
  if (length < 1e-9) throw new Error("The arrow has no length, so a tip on it has no direction: give it two ends that differ.");
  const direction = scale(sub(point, lineEnd), 1 / length);
  shape.setPoints(placeTipPoints(unitTipPoints(shape), point, direction, length)).setColor(arrow.strokePaint);
  arrow.submobjects = arrow.submobjects.map((inner) => (inner === old ? shape : inner));
  if (atStart) arrow.startTip = shape;
  else arrow.tip = shape;
  return arrow;
}
