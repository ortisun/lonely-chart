// The vectorized object: a path of cubic curves with a fill and a stroke, as Manim's
// VMobject. Every shape of the engine is one, which is why any shape can be drawn stroke by
// stroke and turned into any other.
import { curveNatural, line } from "d3-shape";

import type { Mark, Projection } from "../marks.ts";
import {
  PathBuilder,
  type Points,
  alignPaths,
  cornersPath,
  lineCurve,
  partial,
  pathLength,
  pointAtProportion,
  subpaths,
  svgPathData,
} from "../math/bezier.ts";
import { ORIGIN, OUT, type Vec3, add, angleBetween, close, cross, norm, normalize, scale, sub } from "../math/vec.ts";
import { FOREGROUND, type Paint, mixPaint } from "../paint.ts";
import { Mobject } from "./mobject.ts";

/** The width of a stroke that names none. One unit is a hundredth of a scene unit. */
export const DEFAULT_STROKE_WIDTH = 4;

/** The look of a shape, given when it is made or to `setStyle`. */
export interface StyleOptions {
  /** The color of the stroke and of the fill. */
  readonly color?: Paint;
  readonly fillColor?: Paint;
  /** From 0 to 1. A shape is not filled unless this is given. */
  readonly fillOpacity?: number;
  readonly strokeColor?: Paint;
  /** In hundredths of a scene unit: 4 by default. */
  readonly strokeWidth?: number;
  readonly strokeOpacity?: number;
}

/**
 * A path with a fill and a stroke.
 *
 * @example
 * const wave = new VMobject({ color: BLUE }).setPointsSmoothly([[-2, 0, 0], [-1, 1, 0], [0, 0, 0], [1, -1, 0], [2, 0, 0]]);
 */
export class VMobject extends Mobject {
  /** The paint of the fill. */
  fillPaint: Paint = FOREGROUND;
  /** The opacity of the fill, from 0 to 1. */
  fillOpacity = 0;
  /** The paint of the stroke. */
  strokePaint: Paint = FOREGROUND;
  /** The opacity of the stroke, from 0 to 1. */
  strokeOpacity = 1;
  /** The width of the stroke, in hundredths of a scene unit. */
  strokeWidth = DEFAULT_STROKE_WIDTH;
  /** The lengths of a dash and of its gap in scene units, or null for a solid stroke. */
  dash: readonly [number, number] | null = null;
  /** True for a face of a solid, whose fill is lit by its direction. */
  shaded = false;

  constructor(style: StyleOptions = {}) {
    super();
    this.applyStyle(style);
  }

  // ----- The path -----

  /** Replace the path by the given points, four for each curve. */
  setPoints(points: Points): this {
    this.points = points;
    return this;
  }

  /** Replace the path by straight lines through the given corners. */
  setPointsAsCorners(corners: readonly Vec3[]): this {
    this.points = cornersPath(corners);
    return this;
  }

  /** Replace the path by a smooth curve through the given points, a natural cubic spline. */
  setPointsSmoothly(anchors: readonly Vec3[]): this {
    const builder = new PathBuilder();
    line<Vec3>()
      .x((p) => p[0])
      .y((p) => p[1])
      .curve(curveNatural)
      .context(builder as unknown as CanvasRenderingContext2D)(anchors as Vec3[]);
    // The spline is drawn in the plane; the depth of each anchor is carried along the path.
    const flat = builder.points;
    const count = Math.max(1, flat.length - 1);
    const first = anchors[0]?.[2] ?? 0;
    const last = anchors.at(-1)?.[2] ?? 0;
    this.points = first === 0 && last === 0 ? flat : flat.map((p, at) => [p[0], p[1], first + ((last - first) * at) / count]);
    return this;
  }

  /** Add curves to the end of the path. */
  appendPoints(points: Points): this {
    this.points = [...this.points, ...points];
    return this;
  }

  /** Add a straight line from the end of the path to a point. */
  addLineTo(point: Vec3): this {
    const from = this.points.at(-1);
    if (!from) throw new Error("The path has no point to draw a line from: set its points first.");
    return this.appendPoints(lineCurve(from, point));
  }

  /** Close the last stroke of the path with a line back to its start. */
  closePath(): this {
    const last = subpaths(this.points).at(-1);
    if (last && !close(last[0] as Vec3, last.at(-1) as Vec3)) this.addLineTo(last[0] as Vec3);
    return this;
  }

  /** The point at a share of the length of the path, from 0 to 1. */
  pointFromProportion(proportion: number): Vec3 {
    return pointAtProportion(this.points, proportion);
  }

  /** The length of the path, in scene units. */
  getArcLength(): number {
    return pathLength(this.points);
  }

  /** Set the path to the part of another object's path between two shares of its length. */
  pointwiseBecomePartial(other: VMobject, lower: number, upper: number): this {
    this.points = partial(other.points, lower, upper);
    return this;
  }

  /** The path drawn in the other direction. */
  reversePoints(): this {
    this.points = [...this.points].reverse();
    return this;
  }

  /**
   * Move, turn and scale the object so that its path starts and ends at two points.
   *
   * @throws Error when the path starts and ends at the same point.
   */
  putStartAndEndOn(start: Vec3, end: Vec3): this {
    const from = this.getStart();
    const current = sub(this.getEnd(), from);
    const wanted = sub(end, start);
    if (norm(current) < 1e-9) throw new Error("A path that starts and ends at one point cannot be put on two.");
    this.scale(norm(wanted) / norm(current), { aboutPoint: from });
    const angle = angleBetween(current, wanted);
    if (angle > 1e-9) {
      let axis = cross(current, wanted);
      if (norm(axis) < 1e-9) axis = OUT;
      this.rotate(angle, { axis: normalize(axis), aboutPoint: from });
    }
    return this.shift(sub(start, from));
  }

  // ----- The look -----

  private applyStyle(style: StyleOptions): void {
    if (style.color !== undefined) {
      this.strokePaint = style.color;
      this.fillPaint = style.color;
    }
    if (style.fillColor !== undefined) this.fillPaint = style.fillColor;
    if (style.fillOpacity !== undefined) this.fillOpacity = style.fillOpacity;
    if (style.strokeColor !== undefined) this.strokePaint = style.strokeColor;
    if (style.strokeWidth !== undefined) this.strokeWidth = style.strokeWidth;
    if (style.strokeOpacity !== undefined) this.strokeOpacity = style.strokeOpacity;
  }

  /** Set the look of the family. */
  setStyle(style: StyleOptions): this {
    for (const mobject of this.getFamily()) {
      if (mobject instanceof VMobject) mobject.applyStyle(style);
    }
    return this;
  }

  /** Set the fill of the family: its paint, its opacity, or both. */
  setFill(paint?: Paint, opacity?: number): this {
    return this.setStyle({ ...(paint === undefined ? {} : { fillColor: paint }), ...(opacity === undefined ? {} : { fillOpacity: opacity }) });
  }

  /** Set the stroke of the family: its paint, its width and its opacity. */
  setStroke(paint?: Paint, options: { readonly width?: number; readonly opacity?: number } = {}): this {
    return this.setStyle({
      ...(paint === undefined ? {} : { strokeColor: paint }),
      ...(options.width === undefined ? {} : { strokeWidth: options.width }),
      ...(options.opacity === undefined ? {} : { strokeOpacity: options.opacity }),
    });
  }

  /** Draw the stroke of the family in dashes, or solid again with null. */
  setDash(dash: readonly [number, number] | null): this {
    for (const mobject of this.getFamily()) {
      if (mobject instanceof VMobject) mobject.dash = dash;
    }
    return this;
  }

  /** Take the look of another shape. */
  matchStyle(other: VMobject): this {
    return this.setStyle({
      fillColor: other.fillPaint,
      fillOpacity: other.fillOpacity,
      strokeColor: other.strokePaint,
      strokeWidth: other.strokeWidth,
      strokeOpacity: other.strokeOpacity,
    });
  }

  protected override applyColor(paint: Paint): void {
    this.strokePaint = paint;
    this.fillPaint = paint;
  }

  protected override applyOpacity(opacity: number): void {
    this.strokeOpacity = opacity;
    // A shape that is not filled stays an outline.
    if (this.fillOpacity > 0 || opacity === 0) this.fillOpacity = opacity;
  }

  protected override applyFade(darkness: number): void {
    this.strokeOpacity *= 1 - darkness;
    this.fillOpacity *= 1 - darkness;
  }

  protected override interpolateLook(from: Mobject, to: Mobject, alpha: number): void {
    if (!(from instanceof VMobject) || !(to instanceof VMobject)) return;
    const mix = (a: number, b: number): number => a + (b - a) * alpha;
    // A paint that is not seen at one end does not tint the way to the other.
    this.fillPaint = from.fillOpacity === 0 ? to.fillPaint : to.fillOpacity === 0 ? from.fillPaint : mixPaint(from.fillPaint, to.fillPaint, alpha);
    this.strokePaint =
      from.strokeOpacity * from.strokeWidth === 0 ? to.strokePaint : to.strokeOpacity * to.strokeWidth === 0 ? from.strokePaint : mixPaint(from.strokePaint, to.strokePaint, alpha);
    this.fillOpacity = mix(from.fillOpacity, to.fillOpacity);
    this.strokeOpacity = mix(from.strokeOpacity, to.strokeOpacity);
    this.strokeWidth = mix(from.strokeWidth, to.strokeWidth);
    this.dash = from.dash && to.dash ? [mix(from.dash[0], to.dash[0]), mix(from.dash[1], to.dash[1])] : alpha < 0.5 ? from.dash : to.dash;
    this.shaded = alpha < 0.5 ? from.shaded : to.shaded;
  }

  override alignPoints(other: Mobject): void {
    if (!(other instanceof VMobject)) {
      super.alignPoints(other);
      return;
    }
    if (this.points.length === 0 && other.points.length === 0) return;
    const [mine, theirs] = alignPaths(this.points, other.points);
    this.points = mine;
    other.points = theirs;
  }

  // ----- Drawing -----

  /** The direction a flat shape faces, from its first corners, or `OUT` for a line. */
  getUnitNormal(): Vec3 {
    const a = this.points[0];
    const b = this.points[3];
    const c = this.points[7] ?? this.points[this.points.length - 1];
    if (!a || !b || !c) return OUT;
    return normalize(cross(sub(b, a), sub(c, b)), OUT);
  }

  override toMark(projection: Projection, key: string): Mark | null {
    if (this.points.length < 4) return null;
    const stroked = this.strokeOpacity > 0 && this.strokeWidth > 0;
    if (this.fillOpacity <= 0 && !stroked) return null;
    const d = svgPathData(this.points.map((point) => projection.project(point)));
    if (d === "") return null;
    const round = (value: number): number => Math.round(value * 1000) / 1000;
    return {
      kind: "path",
      key,
      d,
      fill: this.shaded ? projection.shade(this.fillPaint, this.getUnitNormal()) : this.fillPaint,
      fillOpacity: round(Math.max(0, Math.min(1, this.fillOpacity))),
      stroke: this.strokePaint,
      strokeOpacity: round(Math.max(0, Math.min(1, this.strokeOpacity))),
      strokeWidth: round(this.strokeWidth * 0.01 * projection.unit),
      dash: this.dash ? [round(this.dash[0] * projection.unit), round(this.dash[1] * projection.unit)] : null,
    };
  }
}

/**
 * A group of shapes, styled, moved and animated together.
 *
 * @example
 * const row = new VGroup(new Circle(), new Square()).arrange(RIGHT).setColor(BLUE);
 */
export class VGroup extends VMobject {
  constructor(...mobjects: Mobject[]) {
    super();
    this.add(...mobjects);
  }
}

/** The point where a ray from the center of an object leaves the box around it. */
export function boundaryPoint(mobject: Mobject, direction: Vec3): Vec3 {
  const center = mobject.getCenter();
  const { min, max } = mobject.getBoundingBox();
  let reach = Infinity;
  for (const at of [0, 1, 2] as const) {
    if (Math.abs(direction[at]) < 1e-12) continue;
    const half = (max[at] - min[at]) / 2;
    reach = Math.min(reach, half / Math.abs(direction[at]));
  }
  return reach === Infinity ? center : add(center, scale(direction, reach));
}

/** A point given as coordinates, or the point of an object nearest to another place. */
export function pointOf(target: Vec3 | Mobject, toward: Vec3 | Mobject = ORIGIN): Vec3 {
  if (!(target instanceof Mobject)) return target;
  const other = toward instanceof Mobject ? toward.getCenter() : toward;
  const direction = sub(other, target.getCenter());
  return norm(direction) < 1e-9 ? target.getCenter() : boundaryPoint(target, normalize(direction));
}
