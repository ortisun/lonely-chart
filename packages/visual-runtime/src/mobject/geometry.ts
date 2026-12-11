// The shapes: arcs, circles, lines, arrows, polygons and the shapes that mark another object.
// Each is a VMobject whose path is set when it is made, with the names and the defaults of
// Manim where a default is a size, and the tokens of the theme where it is a color.
import { arcPath, cornersPath } from "../math/bezier.ts";
import {
  DOWN,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  LEFT,
  MED_SMALL_BUFF,
  ORIGIN,
  OUT,
  RIGHT,
  SMALL_BUFF,
  TAU,
  UP,
  type Vec3,
  add,
  angleOf,
  cross,
  distance,
  norm,
  normalize,
  scale,
  sub,
} from "../math/vec.ts";
import { ACCENT, BACKGROUND, VERMILION } from "../paint.ts";
import type { Mobject } from "./mobject.ts";
import { type StyleOptions, VGroup, VMobject, pointOf } from "./vmobject.ts";

/** How an arc is made. */
export interface ArcOptions extends StyleOptions {
  readonly radius?: number;
  /** Where the arc starts, in radians from the x axis. */
  readonly startAngle?: number;
  /** How far it turns, in radians, counterclockwise: a quarter turn by default. */
  readonly angle?: number;
  readonly arcCenter?: Vec3;
}

/**
 * An arc of a circle.
 *
 * @example
 * new Arc({ radius: 2, startAngle: 0, angle: PI });
 */
export class Arc extends VMobject {
  constructor(options: ArcOptions = {}) {
    super(options);
    this.points = arcPath(options.startAngle ?? 0, options.angle ?? TAU / 4, options.radius ?? 1, options.arcCenter ?? ORIGIN);
  }
}

/**
 * An arc from one point to another that turns by an angle.
 *
 * @example
 * new ArcBetweenPoints(LEFT, RIGHT, { angle: PI / 2 });
 */
export class ArcBetweenPoints extends VMobject {
  constructor(start: Vec3, end: Vec3, options: StyleOptions & { readonly angle?: number } = {}) {
    super(options);
    const angle = options.angle ?? TAU / 4;
    if (Math.abs(angle) < 1e-9) {
      this.setPointsAsCorners([start, end]);
    } else {
      this.points = arcPath(0, angle);
      this.putStartAndEndOn(start, end);
    }
  }
}

/**
 * A circle.
 *
 * @example
 * new Circle({ radius: 1.5, color: BLUE, fillOpacity: 0.2 });
 */
export class Circle extends VMobject {
  constructor(options: StyleOptions & { readonly radius?: number; readonly arcCenter?: Vec3 } = {}) {
    super(options);
    this.points = arcPath(0, TAU, options.radius ?? 1, options.arcCenter ?? ORIGIN);
  }

  /** The radius, as the circle is now. */
  getRadius(): number {
    return this.getWidth() / 2;
  }

  /** The point of the circle at an angle from the x axis, in radians. */
  pointAtAngle(angle: number): Vec3 {
    const center = this.getCenter();
    const radius = this.getRadius();
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle), center[2]];
  }

  /** Move and scale the circle to go around another object. */
  surround(mobject: Mobject, bufferFactor = 1.2): this {
    const diagonal = Math.hypot(mobject.getWidth(), mobject.getHeight());
    this.setWidth(diagonal * bufferFactor);
    return this.moveTo(mobject);
  }
}

/** The radius of a dot that names none. */
export const DEFAULT_DOT_RADIUS = 0.08;

/**
 * A small filled circle that marks a point.
 *
 * @example
 * new Dot({ point: [1, 2, 0], color: ACCENT });
 */
export class Dot extends Circle {
  constructor(options: StyleOptions & { readonly point?: Vec3; readonly radius?: number } = {}) {
    super({ fillOpacity: 1, strokeWidth: 0, ...options, radius: options.radius ?? DEFAULT_DOT_RADIUS, arcCenter: options.point ?? ORIGIN });
  }
}

/**
 * An ellipse.
 *
 * @example
 * new Ellipse({ width: 4, height: 2 });
 */
export class Ellipse extends Circle {
  constructor(options: StyleOptions & { readonly width?: number; readonly height?: number } = {}) {
    super(options);
    this.stretch((options.width ?? 2) / 2, 0).stretch((options.height ?? 1) / 2, 1);
  }
}

/**
 * A ring: the region between two circles with one center.
 *
 * @example
 * new Annulus({ innerRadius: 1, outerRadius: 1.5, fillOpacity: 1 });
 */
export class Annulus extends VMobject {
  constructor(options: StyleOptions & { readonly innerRadius?: number; readonly outerRadius?: number } = {}) {
    super({ fillOpacity: 1, strokeWidth: 0, ...options });
    // The inner circle is drawn the other way, so that the fill leaves it out.
    this.points = [...arcPath(0, TAU, options.outerRadius ?? 2), ...arcPath(0, -TAU, options.innerRadius ?? 1)];
  }
}

/**
 * A slice of a ring.
 *
 * @example
 * new AnnularSector({ innerRadius: 1, outerRadius: 2, angle: PI / 3 });
 */
export class AnnularSector extends VMobject {
  constructor(options: ArcOptions & { readonly innerRadius?: number; readonly outerRadius?: number } = {}) {
    super({ fillOpacity: 1, strokeWidth: 0, ...options });
    const start = options.startAngle ?? 0;
    const angle = options.angle ?? TAU / 4;
    const center = options.arcCenter ?? ORIGIN;
    const outer = arcPath(start, angle, options.outerRadius ?? 2, center);
    const inner = arcPath(start + angle, -angle, options.innerRadius ?? 1, center);
    this.points = outer;
    this.addLineTo(inner[0] as Vec3).appendPoints(inner).closePath();
  }
}

/**
 * A slice of a disc.
 *
 * @example
 * new Sector({ radius: 2, angle: PI / 2, fillOpacity: 0.5 });
 */
export class Sector extends AnnularSector {
  constructor(options: ArcOptions = {}) {
    super({ ...options, innerRadius: 0, outerRadius: options.radius ?? 1 });
  }
}

/** How a line is made. */
export interface LineOptions extends StyleOptions {
  /** A gap left at both ends, in scene units. */
  readonly buff?: number;
  /** A bend of the line as an arc that turns by this angle, in radians. */
  readonly pathArc?: number;
}

/**
 * A line between two points, or between the sides of two objects that face each other.
 *
 * @example
 * new Line(LEFT, RIGHT);
 * new Line(square, circle, { buff: 0.1 }); // from one shape to the other
 */
export class Line extends VMobject {
  constructor(start: Vec3 | Mobject = LEFT, end: Vec3 | Mobject = RIGHT, options: LineOptions = {}) {
    super(options);
    this.setEnds(pointOf(start, end), pointOf(end, start), options);
  }

  /** Set the path from its two ends. */
  protected setEnds(start: Vec3, end: Vec3, options: LineOptions): void {
    let from = start;
    let to = end;
    const buff = options.buff ?? 0;
    const length = distance(from, to);
    if (buff > 0 && length > 2 * buff) {
      const unit = normalize(sub(to, from));
      from = add(from, scale(unit, buff));
      to = sub(to, scale(unit, buff));
    }
    if (options.pathArc && Math.abs(options.pathArc) > 1e-9 && length > 1e-9) {
      this.points = arcPath(0, options.pathArc);
      this.putStartAndEndOn(from, to);
    } else {
      this.setPointsAsCorners([from, to]);
    }
  }

  /** The vector from the start to the end. */
  getVector(): Vec3 {
    return sub(this.getEnd(), this.getStart());
  }

  /** The direction of the line, of length 1. */
  getUnitVector(): Vec3 {
    return normalize(this.getVector(), RIGHT);
  }

  /** The angle of the line from the x axis, in radians. */
  getAngle(): number {
    return angleOf(this.getVector());
  }

  /** The distance from the start to the end. */
  getLength(): number {
    return norm(this.getVector());
  }

  /** The slope of the line: its rise for one unit to the right. */
  getSlope(): number {
    return Math.tan(this.getAngle());
  }
}

/**
 * A line drawn in dashes.
 *
 * @example
 * new DashedLine(LEFT, RIGHT, { dashLength: 0.2 });
 */
export class DashedLine extends Line {
  constructor(start: Vec3 | Mobject = LEFT, end: Vec3 | Mobject = RIGHT, options: LineOptions & { readonly dashLength?: number; readonly dashedRatio?: number } = {}) {
    super(start, end, options);
    const length = options.dashLength ?? 0.15;
    const ratio = options.dashedRatio ?? 0.5;
    this.dash = [length * ratio, length * (1 - ratio)];
  }
}

/**
 * A line that touches a shape at a share of its length.
 *
 * @example
 * new TangentLine(circle, 0.125, { length: 3 });
 */
export class TangentLine extends Line {
  constructor(shape: VMobject, alpha: number, options: LineOptions & { readonly length?: number; readonly dAlpha?: number } = {}) {
    const step = options.dAlpha ?? 1e-4;
    const before = shape.pointFromProportion(Math.max(0, alpha - step));
    const after = shape.pointFromProportion(Math.min(1, alpha + step));
    const at = shape.pointFromProportion(alpha);
    const half = scale(normalize(sub(after, before), RIGHT), (options.length ?? 1) / 2);
    super(sub(at, half), add(at, half), options);
  }
}

/** The length of the tip of an arrow that names none. */
export const DEFAULT_TIP_LENGTH = 0.35;

/** How an arrow is made. */
export interface ArrowOptions extends LineOptions {
  readonly tipLength?: number;
  /** The longest the tip may be, as a share of the arrow: a short arrow gets a small tip. */
  readonly maxTipLengthToLengthRatio?: number;
  /** The widest the stroke may be, in hundredths of a scene unit for each unit of length. */
  readonly maxStrokeWidthToLengthRatio?: number;
}

/**
 * A line with a tip at its end. The tip is an object inside the arrow, drawn after the line.
 *
 * @example
 * new Arrow(ORIGIN, [2, 1, 0], { buff: 0, color: ACCENT });
 */
export class Arrow extends Line {
  /** The tip at the end of the arrow. */
  tip: VMobject;
  /** The tip at the start, for a double arrow. */
  startTip: VMobject | null = null;

  constructor(start: Vec3 | Mobject = LEFT, end: Vec3 | Mobject = RIGHT, options: ArrowOptions & { readonly double?: boolean } = {}) {
    super(start, end, { strokeWidth: 6, buff: MED_SMALL_BUFF, ...options });
    const length = pathLengthOf(this);
    const tipLength = Math.min(options.tipLength ?? DEFAULT_TIP_LENGTH, length * (options.maxTipLengthToLengthRatio ?? 0.25));
    this.strokeWidth = Math.min(options.strokeWidth ?? 6, Math.max(length, 0.01) * (options.maxStrokeWidthToLengthRatio ?? 5));
    this.tip = this.makeTip(tipLength, 1);
    this.add(this.tip);
    if (options.double) {
      this.startTip = this.makeTip(tipLength, 0);
      this.add(this.startTip);
    }
    this.shorten(tipLength, Boolean(options.double));
  }

  private makeTip(length: number, at: 0 | 1): VMobject {
    const end = at === 1 ? this.getEnd() : this.getStart();
    const near = this.pointFromProportion(at === 1 ? 0.999 : 0.001);
    const direction = normalize(sub(end, near), RIGHT);
    const side = normalize(cross(OUT, direction), UP);
    const base = sub(end, scale(direction, length));
    const tip = new VMobject({ fillColor: this.strokePaint, fillOpacity: 1, strokeWidth: 0, strokeColor: this.strokePaint });
    tip.setPointsAsCorners([end, add(base, scale(side, length / 2)), sub(base, scale(side, length / 2)), end]);
    return tip;
  }

  /** End the line at the base of its tips, so that the stroke does not show through them. */
  private shorten(tipLength: number, both: boolean): void {
    const length = pathLengthOf(this);
    if (length <= 1e-9) return;
    const share = Math.min(0.49, tipLength / length);
    this.pointwiseBecomePartial(this.copyOfPath(), both ? share : 0, 1 - share);
  }

  private copyOfPath(): VMobject {
    return new VMobject().setPoints(this.points);
  }
}

function pathLengthOf(shape: VMobject): number {
  return shape.getArcLength();
}

/**
 * An arrow from the origin: a vector.
 *
 * @example
 * new Vector([1, 2, 0], { color: TEAL });
 */
export class Vector extends Arrow {
  constructor(direction: Vec3 = RIGHT, options: ArrowOptions = {}) {
    super(ORIGIN, direction, { buff: 0, ...options });
  }
}

/**
 * An arrow with a tip at both ends.
 *
 * @example
 * new DoubleArrow(LEFT, RIGHT);
 */
export class DoubleArrow extends Arrow {
  constructor(start: Vec3 | Mobject = LEFT, end: Vec3 | Mobject = RIGHT, options: ArrowOptions = {}) {
    super(start, end, { ...options, double: true });
  }
}

/**
 * An arrow that bends as an arc.
 *
 * @example
 * new CurvedArrow(LEFT, RIGHT, { angle: -PI / 2 });
 */
export class CurvedArrow extends Arrow {
  constructor(start: Vec3, end: Vec3, options: ArrowOptions & { readonly angle?: number } = {}) {
    super(start, end, { buff: 0, ...options, pathArc: options.angle ?? TAU / 4 });
  }
}

/**
 * A closed shape with straight sides through the given corners.
 *
 * @example
 * new Polygon([[0, 0, 0], [2, 0, 0], [1, 1.5, 0]], { color: PURPLE });
 */
export class Polygon extends VMobject {
  constructor(vertices: readonly Vec3[], options: StyleOptions = {}) {
    super(options);
    if (vertices.length > 0) this.points = cornersPath([...vertices, vertices[0] as Vec3]);
  }

  /** The corners of the polygon, as it is now. */
  getVertices(): Vec3[] {
    const corners: Vec3[] = [];
    for (let at = 0; at < this.points.length; at += 4) corners.push(this.points[at] as Vec3);
    return corners;
  }
}

/**
 * A polygon with equal sides and equal angles.
 *
 * @example
 * new RegularPolygon(6, { radius: 1.5 });
 */
export class RegularPolygon extends Polygon {
  constructor(sides = 6, options: StyleOptions & { readonly radius?: number; readonly startAngle?: number } = {}) {
    const radius = options.radius ?? 1;
    // A side is at the bottom for an even number of sides, a corner at the top for an odd one.
    const start = options.startAngle ?? (sides % 2 === 0 ? 0 : TAU / 4);
    super(
      Array.from({ length: sides }, (_, at): Vec3 => [radius * Math.cos(start + (at * TAU) / sides), radius * Math.sin(start + (at * TAU) / sides), 0]),
      options,
    );
  }
}

/**
 * A triangle with equal sides.
 *
 * @example
 * new Triangle({ fillOpacity: 0.5 });
 */
export class Triangle extends RegularPolygon {
  constructor(options: StyleOptions & { readonly radius?: number } = {}) {
    super(3, options);
  }
}

/**
 * A star.
 *
 * @example
 * new Star(5, { outerRadius: 2, color: YELLOW });
 */
export class Star extends Polygon {
  constructor(points = 5, options: StyleOptions & { readonly outerRadius?: number; readonly innerRadius?: number; readonly startAngle?: number } = {}) {
    const outer = options.outerRadius ?? 1;
    // The inner radius of the star whose sides join every second corner.
    const inner = options.innerRadius ?? (points > 4 ? (outer * Math.cos(TAU / points)) / Math.cos(TAU / (2 * points)) : outer / 2);
    const start = options.startAngle ?? TAU / 4;
    const corners: Vec3[] = [];
    for (let at = 0; at < 2 * points; at += 1) {
      const radius = at % 2 === 0 ? outer : inner;
      const angle = start + (at * TAU) / (2 * points);
      corners.push([radius * Math.cos(angle), radius * Math.sin(angle), 0]);
    }
    super(corners, options);
  }
}

/**
 * A rectangle.
 *
 * @example
 * new Rectangle({ width: 4, height: 2, color: BLUE });
 */
export class Rectangle extends Polygon {
  constructor(options: StyleOptions & { readonly width?: number; readonly height?: number } = {}) {
    const w = (options.width ?? 4) / 2;
    const h = (options.height ?? 2) / 2;
    super(
      [
        [w, h, 0],
        [-w, h, 0],
        [-w, -h, 0],
        [w, -h, 0],
      ],
      options,
    );
  }
}

/**
 * A square.
 *
 * @example
 * new Square({ sideLength: 2 });
 */
export class Square extends Rectangle {
  constructor(options: StyleOptions & { readonly sideLength?: number } = {}) {
    super({ ...options, width: options.sideLength ?? 2, height: options.sideLength ?? 2 });
  }
}

/**
 * A rectangle with round corners.
 *
 * @example
 * new RoundedRectangle({ width: 4, height: 2, cornerRadius: 0.3 });
 */
export class RoundedRectangle extends VMobject {
  constructor(options: StyleOptions & { readonly width?: number; readonly height?: number; readonly cornerRadius?: number } = {}) {
    super(options);
    const w = (options.width ?? 4) / 2;
    const h = (options.height ?? 2) / 2;
    const r = Math.min(options.cornerRadius ?? 0.5, w, h);
    const corner = (cx: number, cy: number, from: number): void => {
      const arc = arcPath(from, TAU / 4, r, [cx, cy, 0]);
      if (this.points.length > 0) this.addLineTo(arc[0] as Vec3);
      this.appendPoints(arc);
    };
    corner(w - r, h - r, 0);
    corner(-w + r, h - r, TAU / 4);
    corner(-w + r, -h + r, TAU / 2);
    corner(w - r, -h + r, (3 * TAU) / 4);
    this.closePath();
  }
}

/**
 * One cubic curve from its four points.
 *
 * @example
 * new CubicBezier(LEFT, [-1, 1, 0], [1, 1, 0], RIGHT);
 */
export class CubicBezier extends VMobject {
  constructor(start: Vec3, startHandle: Vec3, endHandle: Vec3, end: Vec3, options: StyleOptions = {}) {
    super(options);
    this.points = [start, startHandle, endHandle, end];
  }
}

/**
 * Two lines at a right angle: the corner of an elbow.
 *
 * @example
 * new Elbow({ width: 0.3, angle: PI / 4 });
 */
export class Elbow extends VMobject {
  constructor(options: StyleOptions & { readonly width?: number; readonly angle?: number } = {}) {
    super(options);
    const width = options.width ?? 0.2;
    this.setPointsAsCorners([scale(UP, width), add(scale(UP, width), scale(RIGHT, width)), scale(RIGHT, width)]);
    if (options.angle) this.rotate(options.angle, { aboutPoint: ORIGIN });
  }
}

/**
 * The arc that marks the angle between two lines that meet.
 *
 * @example
 * new Angle(new Line(ORIGIN, RIGHT), new Line(ORIGIN, UP), { radius: 0.5 });
 */
export class Angle extends VMobject {
  /** The size of the angle, in radians. */
  readonly angle: number;

  constructor(first: Line, second: Line, options: StyleOptions & { readonly radius?: number; readonly otherAngle?: boolean } = {}) {
    super(options);
    const vertex = intersection(first, second);
    const start = angleOf(first.getVector());
    let turn = angleOf(second.getVector()) - start;
    turn = ((turn % TAU) + TAU) % TAU;
    if (options.otherAngle) turn -= TAU;
    this.angle = turn;
    this.points = arcPath(start, turn, options.radius ?? 0.4, vertex);
  }

  /** The size of the angle, in radians, or in degrees with `true`. */
  getAngleValue(degrees = false): number {
    return degrees ? (this.angle * 360) / TAU : this.angle;
  }
}

/**
 * The small square that marks a right angle between two lines that meet.
 *
 * @example
 * new RightAngle(horizontal, vertical, { length: 0.3 });
 */
export class RightAngle extends VMobject {
  constructor(first: Line, second: Line, options: StyleOptions & { readonly length?: number } = {}) {
    super(options);
    const vertex = intersection(first, second);
    const length = options.length ?? 0.3;
    const a = scale(first.getUnitVector(), length);
    const b = scale(second.getUnitVector(), length);
    this.setPointsAsCorners([add(vertex, a), add(vertex, a, b), add(vertex, b)]);
  }
}

/** The point where the lines through two segments meet, or the start of the first. */
function intersection(first: Line, second: Line): Vec3 {
  const p = first.getStart();
  const r = first.getVector();
  const q = second.getStart();
  const s = second.getVector();
  const denominator = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(denominator) < 1e-12) return p;
  const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / denominator;
  return add(p, scale(r, t));
}

/**
 * A rectangle around another object.
 *
 * @example
 * new SurroundingRectangle(term, { buff: 0.15, cornerRadius: 0.1 });
 */
export class SurroundingRectangle extends RoundedRectangle {
  constructor(mobject: Mobject, options: StyleOptions & { readonly buff?: number; readonly cornerRadius?: number } = {}) {
    const buff = options.buff ?? SMALL_BUFF;
    super({
      color: ACCENT,
      ...options,
      width: mobject.getWidth() + 2 * buff,
      height: mobject.getHeight() + 2 * buff,
      cornerRadius: options.cornerRadius ?? 0,
    });
    this.moveTo(mobject);
  }
}

/**
 * A rectangle in the color of the canvas behind another object, so that it reads over what
 * is under it.
 *
 * @example
 * new BackgroundRectangle(label, { fillOpacity: 0.8 });
 */
export class BackgroundRectangle extends SurroundingRectangle {
  constructor(mobject: Mobject, options: StyleOptions & { readonly buff?: number } = {}) {
    super(mobject, { color: BACKGROUND, fillOpacity: 0.75, strokeWidth: 0, buff: 0, ...options });
  }
}

/**
 * Two lines that cross out another object.
 *
 * @example
 * new Cross(wrongTerm);
 */
export class Cross extends VGroup {
  constructor(mobject?: Mobject, options: StyleOptions & { readonly scaleFactor?: number } = {}) {
    const style = { color: VERMILION, strokeWidth: 6, ...options };
    super(new Line([-1, 1, 0], [1, -1, 0], style), new Line([-1, -1, 0], [1, 1, 0], style));
    if (mobject) {
      this.setWidth(Math.max(mobject.getWidth(), 0.01), { stretch: true });
      this.setHeight(Math.max(mobject.getHeight(), 0.01), { stretch: true });
      this.moveTo(mobject);
    }
    if (options.scaleFactor) this.scale(options.scaleFactor);
  }
}

/**
 * A line under another object.
 *
 * @example
 * new Underline(title, { buff: 0.1 });
 */
export class Underline extends Line {
  constructor(mobject: Mobject, options: LineOptions = {}) {
    super(LEFT, RIGHT, { ...options, buff: 0 });
    this.setWidth(Math.max(mobject.getWidth(), 0.01));
    this.nextTo(mobject, DOWN, { buff: options.buff ?? SMALL_BUFF });
  }
}

/**
 * A rectangle of the proportions of the frame, 16 to 9.
 *
 * @example
 * new ScreenRectangle({ height: 4 });
 */
export class ScreenRectangle extends Rectangle {
  constructor(options: StyleOptions & { readonly height?: number } = {}) {
    const height = options.height ?? 4;
    super({ ...options, height, width: (height * FRAME_WIDTH) / FRAME_HEIGHT });
  }
}

/**
 * A rectangle that covers the frame.
 *
 * @example
 * new FullScreenRectangle({ fillOpacity: 0.5, color: BACKGROUND });
 */
export class FullScreenRectangle extends ScreenRectangle {
  constructor(options: StyleOptions = {}) {
    super({ ...options, height: FRAME_HEIGHT });
  }
}
