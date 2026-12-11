// Solids, as Manim's three_dimensions module drew them with Cairo: every solid is a group of
// flat faces, each a VMobject with points in three coordinates, that the camera projects,
// the stage sorts by depth and the light shades by the direction the face looks. Faces look
// outward, so that a face of a closed solid that looks away from the eye can be left out:
// it is behind the others when the solid is opaque, which halves what is drawn and makes the
// order of a convex solid right whatever the sort. A line is a stroke, and an arrow ends in
// a cone, which reads as a tip from any direction.
import type { Mark, Projection } from "../marks.ts";
import type { Points } from "../math/bezier.ts";
import { arcPath } from "../math/bezier.ts";
import { IN, LEFT, ORIGIN, OUT, PI, RIGHT, TAU, UP, type Vec3, add, angleBetween, close, cross, dot, norm, normalize, rotatePoint, scale, sub } from "../math/vec.ts";
import { BACKGROUND, BLUE, FOREGROUND, GRAY, type Paint, mixPaint } from "../paint.ts";
import { DEFAULT_DOT_RADIUS, Line, type LineOptions } from "./geometry.ts";
import { Mobject } from "./mobject.ts";
import { type StyleOptions, VGroup, VMobject } from "./vmobject.ts";

/** The corners, the center and the direction of a flat face, computed once for its points. */
interface FaceShape {
  readonly corners: readonly Vec3[];
  readonly center: Vec3;
  readonly normal: Vec3;
}

// Points are replaced, never changed in place, so what is computed from them is kept with
// them: a camera that turns reads the shape of each face once.
const shapes = new WeakMap<Points, FaceShape>();

function shapeOf(points: Points): FaceShape {
  const known = shapes.get(points);
  if (known) return known;
  const corners: Vec3[] = [];
  const push = (point: Vec3 | undefined): void => {
    if (point && !(corners.length > 0 && close(point, corners[corners.length - 1] as Vec3, 1e-9))) corners.push(point);
  };
  for (let at = 0; at < points.length; at += 4) push(points[at]);
  push(points[points.length - 1]);
  while (corners.length > 1 && close(corners[0] as Vec3, corners[corners.length - 1] as Vec3, 1e-9)) corners.pop();
  let cx = 0;
  let cy = 0;
  let cz = 0;
  // Newell's method: the direction of a polygon that is not quite flat, or that has a corner
  // where two meet, as at the pole of a sphere.
  let nx = 0;
  let ny = 0;
  let nz = 0;
  corners.forEach((a, index) => {
    const b = corners[(index + 1) % corners.length] as Vec3;
    cx += a[0];
    cy += a[1];
    cz += a[2];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  });
  const count = Math.max(1, corners.length);
  const shape: FaceShape = { corners, center: [cx / count, cy / count, cz / count], normal: normalize([nx, ny, nz], OUT) };
  shapes.set(points, shape);
  return shape;
}

/**
 * A flat face of a solid, as Manim's ThreeDVMobject: its fill and its stroke are lit by the
 * direction it looks, and it is ordered by the depth of its center. The direction follows the
 * order of its corners: counterclockwise as seen from the side it looks to.
 *
 * @example
 * const face = new ThreeDVMobject({ color: BLUE, fillOpacity: 1 }).setPointsAsCorners([ORIGIN, RIGHT, [1, 1, 0], UP, ORIGIN]);
 * face.getUnitNormal(); // OUT
 */
export class ThreeDVMobject extends VMobject {
  /**
   * True for a face of a closed solid: when its fill is opaque and it looks away from the
   * eye, it is behind the faces in front of it and is not drawn.
   */
  cullBackFace = false;
  /** The place of the face along u in the grid of its surface, or -1 for a face of no surface. */
  uIndex = -1;
  /** The place of the face along v in the grid of its surface, or -1 for a face of no surface. */
  vIndex = -1;

  constructor(style: StyleOptions = {}) {
    super(style);
    this.shaded = true;
  }

  /** The direction the face looks, of length 1, from all its corners. */
  override getUnitNormal(): Vec3 {
    return shapeOf(this.points).normal;
  }

  /** The mean of the corners of the face. */
  getFaceCenter(): Vec3 {
    return this.points.length > 0 ? shapeOf(this.points).center : this.getCenter();
  }

  /** The depth of the center of the face toward the eye. */
  override depth(projection: Projection): number {
    return projection.project(this.getFaceCenter())[2];
  }

  /**
   * True when the face looks away from the eye of a projection. A flat polygon looks at the
   * eye exactly when its projected corners go counterclockwise on the screen, with
   * perspective or without, so the test needs nothing but the projection.
   */
  looksAway(projection: Projection): boolean {
    const corners = shapeOf(this.points).corners;
    if (corners.length < 3) return true;
    let area = 0;
    let previous = projection.project(corners[corners.length - 1] as Vec3);
    for (const corner of corners) {
      const next = projection.project(corner);
      area += previous[0] * next[1] - next[0] * previous[1];
      previous = next;
    }
    // The frame's y goes down, so a turn counterclockwise in the scene has a negative area.
    return area >= 0;
  }

  override toMark(projection: Projection, key: string): Mark | null {
    if (this.points.length < 4) return null;
    if (this.cullBackFace && this.fillOpacity >= 1 && this.looksAway(projection)) return null;
    if (!this.shaded) return super.toMark(projection, key);
    const { center, normal } = shapeOf(this.points);
    // The light is a point: the face is lit from its own place, as Manim lights a corner.
    const lit: Projection = {
      unit: projection.unit,
      project: (point) => projection.project(point),
      shade: (paint, direction) => projection.shade(paint, direction, center),
    };
    const mark = super.toMark(lit, key);
    if (!mark || mark.kind !== "path") return mark;
    return { ...mark, stroke: projection.shade(this.strokePaint, normal, center) };
  }
}

/** A point carried inside a solid, that moves with it: where an axis starts or ends. */
class Anchor extends Mobject {
  constructor(point: Vec3) {
    super();
    this.points = [point];
  }
}

/** The point that turns `OUT` to a direction, about the origin. */
function turnOutTo(direction: Vec3): (point: Vec3) => Vec3 {
  const unit = normalize(direction, OUT);
  const angle = angleBetween(OUT, unit);
  if (angle < 1e-12) return (point) => point;
  const axis = Math.PI - angle < 1e-12 ? RIGHT : normalize(cross(OUT, unit));
  return (point) => rotatePoint(point, angle, axis, ORIGIN);
}

/** Turn an object about a point so that one direction becomes another. */
function turnDirection(mobject: Mobject, from: Vec3, to: Vec3, about: Vec3): void {
  const a = normalize(from, OUT);
  const b = normalize(to, OUT);
  const angle = angleBetween(a, b);
  if (angle < 1e-12) return;
  let axis = cross(a, b);
  if (norm(axis) < 1e-9) axis = Math.abs(a[0]) < 0.9 ? cross(a, RIGHT) : cross(a, UP);
  mobject.rotate(angle, { axis: normalize(axis), aboutPoint: about });
}

function checkDirection(direction: Vec3, what: string): void {
  if (!direction.every((value) => Number.isFinite(value)) || norm(direction) < 1e-12) throw new Error(`The direction of ${what} must be a vector of finite coordinates that is not zero.`);
}

function checkPositive(value: number, what: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`The ${what} must be a finite number more than 0.`);
}

/** The most faces a surface may have: more is slower to draw than a frame allows. */
export const MAX_SURFACE_FACES = 40_000;

/** A function of two numbers that gives a point of a surface. */
export type SurfaceFunction = (u: number, v: number) => Vec3;

/** How a surface is made. */
export interface SurfaceOptions extends StyleOptions {
  /** The least and the greatest u: from 0 to 1 by default. */
  readonly uRange?: readonly [number, number];
  /** The least and the greatest v: from 0 to 1 by default. */
  readonly vRange?: readonly [number, number];
  /** The number of faces along u and along v, or one number for both: 32 by default. */
  readonly resolution?: number | readonly [number, number];
  /**
   * Paints the faces take in turn, as a checkerboard, or false for one fill. Two shades of
   * blue by default, unless a `color` or a `fillColor` is given.
   */
  readonly checkerboardColors?: readonly Paint[] | false;
}

/** The two shades of blue of a checkerboard that names none: blue, and blue toward the canvas. */
const CHECKERBOARD: readonly Paint[] = [BLUE, mixPaint(BLUE, BACKGROUND, 0.3)];

/** A paint along a scale of colors, with the value each one stands at, or spread evenly. */
export type Colorscale = readonly Paint[] | ReadonlyArray<readonly [Paint, number]>;

/** What `setFillByValue` accepts. */
export interface FillByValueOptions {
  /** The coordinate the colors follow: 0 for x, 1 for y, 2 for z, the default. */
  readonly axis?: 0 | 1 | 2;
  /**
   * The values the first and the last color stand at, when the colors are not given with
   * values: the least and the greatest value of the faces by default.
   */
  readonly range?: readonly [number, number];
  /**
   * The coordinates of a point of the scene, as `(point) => axes.p2c(point)` gives them for
   * a surface drawn on axes: the point itself by default.
   */
  readonly coordinates?: (point: Vec3) => Vec3;
}

function resolutionOf(given: number | readonly [number, number] | undefined, fallback: readonly [number, number]): [number, number] {
  const pair: readonly [number, number] = given === undefined ? fallback : typeof given === "number" ? [given, given] : given;
  for (const count of pair) {
    if (!Number.isInteger(count) || count < 1) throw new Error("The resolution of a surface is a whole number of faces of 1 or more, or two of them for u and v.");
  }
  if (pair[0] * pair[1] > MAX_SURFACE_FACES) {
    throw new Error(`A surface of ${pair[0]} by ${pair[1]} faces has more than ${MAX_SURFACE_FACES}: use a smaller resolution.`);
  }
  return [pair[0], pair[1]];
}

function rangeOf(given: readonly [number, number] | undefined, name: string): [number, number] {
  const range = given ?? [0, 1];
  if (range.length !== 2 || !range.every((value) => Number.isFinite(value)) || range[0] === range[1]) {
    throw new Error(`The ${name} of a surface is two different finite numbers.`);
  }
  return [range[0], range[1]];
}

/**
 * A surface given by a function of two numbers, as Manim's Surface: a grid of flat faces
 * between the points the function gives, lit by their direction, with a thin stroke that
 * hides the seams between them. The faces follow the grid, so a face looks along
 * `du x dv`: the side a surface of a function `z = f(x, y)` looks up from. Its edges are
 * straight, as Manim's with `should_make_jagged`.
 *
 * @example
 * const saddle = new Surface((u, v) => [u, v, (u * u - v * v) / 2], { uRange: [-2, 2], vRange: [-2, 2], resolution: 16 });
 * const graph = new Surface((u, v) => axes.c2p(u, v, Math.sin(u) * Math.cos(v)), { uRange: [-3, 3], vRange: [-3, 3] });
 *
 * @throws Error when a range is not two different finite numbers, the resolution is not
 * whole numbers of 1 or more, or the function gives a point that is not finite.
 */
export class Surface extends VGroup {
  /** The function that gives the points of the surface. */
  readonly func: SurfaceFunction;
  /** The least and the greatest u. */
  readonly uRange: readonly [number, number];
  /** The least and the greatest v. */
  readonly vRange: readonly [number, number];
  /** The number of faces along u and along v. */
  readonly resolution: readonly [number, number];

  constructor(func: SurfaceFunction, options: SurfaceOptions = {}) {
    super();
    this.func = func;
    this.uRange = rangeOf(options.uRange, "uRange");
    this.vRange = rangeOf(options.vRange, "vRange");
    this.resolution = resolutionOf(options.resolution, [32, 32]);
    const [uCount, vCount] = this.resolution;
    const [u0, u1] = this.uRange;
    const [v0, v1] = this.vRange;
    // Each point of the grid is computed once and shared by the four faces around it.
    const grid: Vec3[][] = [];
    for (let i = 0; i <= uCount; i += 1) {
      const u = u0 + ((u1 - u0) * i) / uCount;
      const row: Vec3[] = [];
      for (let j = 0; j <= vCount; j += 1) {
        const v = v0 + ((v1 - v0) * j) / vCount;
        const point = func(u, v);
        if (point.length !== 3 || !point.every((value) => Number.isFinite(value))) {
          throw new Error(`The function of the surface gives no finite point at u = ${u}, v = ${v}: give a function defined over its whole range.`);
        }
        row.push(point);
      }
      grid.push(row);
    }
    const faces: ThreeDVMobject[] = [];
    for (let i = 0; i < uCount; i += 1) {
      for (let j = 0; j < vCount; j += 1) {
        const face = new ThreeDVMobject();
        const corners = [grid[i]?.[j], grid[i + 1]?.[j], grid[i + 1]?.[j + 1], grid[i]?.[j + 1]] as Vec3[];
        face.setPointsAsCorners([...corners, corners[0] as Vec3]);
        face.uIndex = i;
        face.vIndex = j;
        faces.push(face);
      }
    }
    this.add(...faces);
    this.setStyle({ fillColor: BLUE, fillOpacity: 1, strokeColor: GRAY, strokeWidth: 0.5 });
    this.setStyle(options);
    const colored = options.color !== undefined || options.fillColor !== undefined;
    const checkerboard = options.checkerboardColors ?? (colored ? false : CHECKERBOARD);
    if (checkerboard !== false) this.setFillByCheckerboard([...checkerboard]);
  }

  /** The faces of the grid, in the order of u, then v. */
  getFaces(): ThreeDVMobject[] {
    return this.submobjects.filter((member): member is ThreeDVMobject => member instanceof ThreeDVMobject && member.uIndex >= 0);
  }

  /** Mark the faces of a closed surface, so that the ones that look away are not drawn. */
  protected closeSurface(closed: boolean): void {
    for (const member of this.getFamily()) {
      if (member instanceof ThreeDVMobject) member.cullBackFace = closed;
    }
  }

  /**
   * Fill the faces with paints in turn, as a checkerboard.
   *
   * @example
   * sphere.setFillByCheckerboard([BLUE, TEAL], 0.8);
   *
   * @throws Error when no paint is given.
   */
  setFillByCheckerboard(colors: Paint[], opacity?: number): this {
    if (colors.length === 0) throw new Error("A checkerboard needs one paint or more.");
    for (const face of this.getFaces()) face.setFill(colors[(face.uIndex + face.vIndex) % colors.length] as Paint, opacity);
    return this;
  }

  /**
   * Fill each face with a paint of a scale of colors, by the value of one coordinate at its
   * center, as Manim's `set_fill_by_value`. The colors are spread evenly over a range, or
   * each is given with the value it stands at. Only the fill changes: the stroke keeps the
   * mesh readable.
   *
   * @example
   * surface.setFillByValue([BLUE, TEAL, YELLOW], { axis: 2, coordinates: (point) => axes.p2c(point) });
   * surface.setFillByValue([[BLUE, -1], [YELLOW, 1]]);
   *
   * @throws Error when no color is given, the axis is not 0, 1 or 2, the values of the colors
   * do not grow, or the range is not two different finite numbers.
   */
  setFillByValue(colorscale: Colorscale, options: FillByValueOptions = {}): this {
    if (colorscale.length === 0) throw new Error("setFillByValue needs one color or more.");
    const axis = options.axis ?? 2;
    if (axis !== 0 && axis !== 1 && axis !== 2) throw new Error("The axis of setFillByValue is 0 for x, 1 for y or 2 for z.");
    const toCoordinates = options.coordinates ?? ((point: Vec3) => point);
    const faces = this.getFaces();
    const values = faces.map((face) => toCoordinates(face.getFaceCenter())[axis]);
    const withValues = colorscale.every((item) => Array.isArray(item) && item.length === 2 && typeof item[1] === "number");
    let paints: Paint[];
    let pivots: number[];
    if (withValues) {
      const pairs = colorscale as ReadonlyArray<readonly [Paint, number]>;
      paints = pairs.map((pair) => pair[0]);
      pivots = pairs.map((pair) => pair[1]);
      for (let at = 1; at < pivots.length; at += 1) {
        if (!((pivots[at] as number) > (pivots[at - 1] as number))) throw new Error("The values of the colors of setFillByValue must grow from one color to the next.");
      }
    } else {
      paints = [...(colorscale as readonly Paint[])];
      if (options.range && (options.range.length !== 2 || !options.range.every((value) => Number.isFinite(value)) || options.range[0] === options.range[1])) {
        throw new Error("The range of setFillByValue is two different finite numbers.");
      }
      const [low, high] = options.range ?? [Math.min(...values), Math.max(...values)];
      pivots = paints.map((_, at) => (paints.length === 1 ? low : low + ((high - low) * at) / (paints.length - 1)));
    }
    faces.forEach((face, index) => {
      const value = values[index] as number;
      let paint = paints[0] as Paint;
      if (value >= (pivots[pivots.length - 1] as number)) {
        paint = paints[paints.length - 1] as Paint;
      } else if (value > (pivots[0] as number)) {
        const at = pivots.findIndex((pivot) => pivot > value);
        const a = pivots[at - 1] as number;
        const b = pivots[at] as number;
        paint = mixPaint(paints[at - 1] as Paint, paints[at] as Paint, b > a ? (value - a) / (b - a) : 0);
      }
      face.setFill(paint);
    });
    return this;
  }
}

/** How a sphere is made. */
export interface SphereOptions extends SurfaceOptions {
  readonly center?: Vec3;
  readonly radius?: number;
}

/**
 * A sphere, as Manim's: u goes around the z axis from 0 to `TAU` and v from the bottom
 * (0) to the top (`PI`), 24 by 12 faces by default.
 *
 * @example
 * const sphere = new Sphere({ radius: 1.5, center: [0, 0, 1] });
 *
 * @throws Error when the radius is not more than 0, or as {@link Surface} does.
 */
export class Sphere extends Surface {
  /** The radius of the sphere, as it was made. */
  readonly radius: number;

  constructor(options: SphereOptions = {}) {
    const radius = options.radius ?? 1;
    checkPositive(radius, "radius of a sphere");
    const uRange = options.uRange ?? [0, TAU];
    const vRange = options.vRange ?? [0, PI];
    super(
      (u, v) => [radius * Math.cos(u) * Math.sin(v), radius * Math.sin(u) * Math.sin(v), -radius * Math.cos(v)],
      { resolution: [24, 12], ...options, uRange, vRange },
    );
    this.radius = radius;
    this.closeSurface(Math.abs(uRange[1] - uRange[0]) >= TAU - 1e-9 && Math.min(...vRange) <= 1e-9 && Math.max(...vRange) >= PI - 1e-9);
    if (options.center) this.shift(options.center);
  }
}

/** How a dot of a solid scene is made. */
export interface Dot3DOptions extends SurfaceOptions {
  readonly point?: Vec3;
  /** The radius: 0.08 by default, as a flat dot. */
  readonly radius?: number;
}

/**
 * A small sphere, to mark a point of a solid scene: 8 by 8 faces, in the color of text.
 *
 * @example
 * const dot = new Dot3D({ point: axes.c2p(1, 2, 1), color: ACCENT });
 *
 * @throws Error as {@link Sphere} does.
 */
export class Dot3D extends Sphere {
  constructor(options: Dot3DOptions = {}) {
    const { point, ...rest } = options;
    super({ radius: DEFAULT_DOT_RADIUS, resolution: [8, 8], ...rest, ...(point ? { center: point } : {}) });
    if (options.color === undefined && options.fillColor === undefined) this.setColor(FOREGROUND);
  }
}

/** How a box is made. */
export interface PrismOptions extends StyleOptions {
  /** The width, the height and the depth: 3, 2 and 1 by default. */
  readonly dimensions?: Vec3;
}

/** The six sides of a box, each with two directions along it that turn to its own. */
const SIDES: ReadonlyArray<readonly [Vec3, Vec3, Vec3]> = [
  [IN, UP, RIGHT],
  [OUT, RIGHT, UP],
  [LEFT, OUT, UP],
  [RIGHT, UP, OUT],
  [UP, OUT, RIGHT],
  [[0, -1, 0], RIGHT, OUT],
];

/**
 * A box, as Manim's Prism: six flat sides around the origin, a translucent blue fill and no
 * stroke by default.
 *
 * @example
 * const brick = new Prism({ dimensions: [3, 1, 0.5] }).shift(UP);
 *
 * @throws Error when a dimension is not more than 0.
 */
export class Prism extends VGroup {
  constructor(options: PrismOptions = {}) {
    super();
    const dimensions = options.dimensions ?? [3, 2, 1];
    for (const size of dimensions) checkPositive(size, "dimensions of a box");
    const half: Vec3 = scale(dimensions, 0.5);
    const along = (direction: Vec3): number => Math.abs(dot(direction, half));
    for (const [side, a, b] of SIDES) {
      const center = scale(side, along(side));
      const ha = scale(a, along(a));
      const hb = scale(b, along(b));
      const face = new ThreeDVMobject();
      const corners = [sub(sub(center, ha), hb), sub(add(center, ha), hb), add(add(center, ha), hb), add(sub(center, ha), hb)];
      face.setPointsAsCorners([...corners, corners[0] as Vec3]);
      face.cullBackFace = true;
      this.add(face);
    }
    this.setStyle({ fillColor: BLUE, fillOpacity: 0.75, strokeColor: BLUE, strokeWidth: 0 });
    this.setStyle(options);
  }
}

/** How a cube is made. */
export interface CubeOptions extends StyleOptions {
  /** The length of a side: 2 by default. */
  readonly sideLength?: number;
}

/**
 * A cube, as Manim's: six squares around the origin, a translucent blue fill and no stroke
 * by default. Here a cube is a {@link Prism} with three equal dimensions.
 *
 * @example
 * const cube = new Cube({ sideLength: 1.5, fillOpacity: 1 });
 *
 * @throws Error when the side is not more than 0.
 */
export class Cube extends Prism {
  constructor(options: CubeOptions = {}) {
    const side = options.sideLength ?? 2;
    checkPositive(side, "side of a cube");
    const { sideLength: _, ...style } = options;
    super({ ...style, dimensions: [side, side, side] });
  }
}

/** A disc of the radius, at the origin, looking `OUT`, or `IN` when `down` is true. */
function disc(radius: number, height: number, down: boolean): ThreeDVMobject {
  const face = new ThreeDVMobject();
  const points = arcPath(0, TAU, radius, [0, 0, height]);
  face.setPoints(down ? [...points].reverse() : points);
  return face;
}

/** How a cone is made. */
export interface ConeOptions extends SurfaceOptions {
  /** The radius of the base: 1 by default. */
  readonly baseRadius?: number;
  /** The distance from the base to the apex: 1 by default. */
  readonly height?: number;
  /** The direction from the base to the apex: `OUT` by default. */
  readonly direction?: Vec3;
  /** Close the base with a disc: false by default, as in Manim. */
  readonly showBase?: boolean;
  /** Where u starts along the side, from the apex: 0 by default. */
  readonly uMin?: number;
}

/**
 * A cone, as Manim's: its apex at the origin and its base `height` behind it, against
 * `direction`, so that a cone moved to the end of a line points along it. u goes along the
 * side from the apex and v around it. The side is straight and of one color, so one face
 * along u draws the cone Manim draws with 32, without the rings of its mesh: 1 by 32 faces
 * is the default.
 *
 * @example
 * const cone = new Cone({ baseRadius: 0.5, height: 1.5, direction: RIGHT, showBase: true });
 *
 * @throws Error when the radius or the height is not more than 0, or the direction is zero.
 */
export class Cone extends Surface {
  constructor(options: ConeOptions = {}) {
    const radius = options.baseRadius ?? 1;
    const height = options.height ?? 1;
    const direction = options.direction ?? OUT;
    checkPositive(radius, "baseRadius of a cone");
    checkPositive(height, "height of a cone");
    checkDirection(direction, "a cone");
    const slant = Math.hypot(radius, height);
    const vRange = options.vRange ?? [0, TAU];
    const uMin = options.uMin ?? 0;
    // The angle of the side from the z axis, past a quarter turn: the side goes down.
    const theta = PI - Math.atan(radius / height);
    super(
      (u, v) => [u * Math.sin(theta) * Math.cos(v), u * Math.sin(theta) * Math.sin(v), u * Math.cos(theta)],
      { checkerboardColors: false, resolution: [1, 32], ...options, uRange: [uMin, slant], vRange },
    );
    if (options.showBase) {
      const base = disc(radius, -height, true);
      base.matchStyle(this.getFaces()[0] as ThreeDVMobject);
      base.setStroke(undefined, { width: 0 });
      this.add(base);
    }
    this.add(new Anchor([0, 0, -height]), new Anchor(ORIGIN));
    this.closeSurface(Boolean(options.showBase) && uMin === 0 && Math.abs(vRange[1] - vRange[0]) >= TAU - 1e-9);
    this.applyFunction(turnOutTo(direction));
  }

  private anchors(): [Anchor, Anchor] {
    const found = this.submobjects.filter((member): member is Anchor => member instanceof Anchor);
    return [found[0] as Anchor, found[1] as Anchor];
  }

  /** The center of the base. */
  override getStart(): Vec3 {
    return this.anchors()[0].points[0] as Vec3;
  }

  /** The apex. */
  override getEnd(): Vec3 {
    return this.anchors()[1].points[0] as Vec3;
  }

  /** The direction from the base to the apex, of length 1. */
  getDirection(): Vec3 {
    return normalize(sub(this.getEnd(), this.getStart()), OUT);
  }

  /**
   * Turn the cone about its apex to point in a direction.
   *
   * @throws Error when the direction is zero.
   */
  setDirection(direction: Vec3): this {
    checkDirection(direction, "a cone");
    turnDirection(this, this.getDirection(), direction, this.getEnd());
    return this;
  }
}

/** How a cylinder is made. */
export interface CylinderOptions extends SurfaceOptions {
  /** 1 by default. */
  readonly radius?: number;
  /** 2 by default. */
  readonly height?: number;
  /** The direction of its axis: `OUT` by default. */
  readonly direction?: Vec3;
  /** Close both ends with discs: true by default. */
  readonly showEnds?: boolean;
}

/**
 * A cylinder, as Manim's: centered at the origin along `direction`, u along the axis and v
 * around it, 24 by 24 faces, closed at both ends.
 *
 * @example
 * const can = new Cylinder({ radius: 0.5, height: 1.5, direction: RIGHT });
 *
 * @throws Error when the radius or the height is not more than 0, or the direction is zero.
 */
export class Cylinder extends Surface {
  constructor(options: CylinderOptions = {}) {
    const radius = options.radius ?? 1;
    const height = options.height ?? 2;
    const direction = options.direction ?? OUT;
    checkPositive(radius, "radius of a cylinder");
    checkPositive(height, "height of a cylinder");
    checkDirection(direction, "a cylinder");
    const vRange = options.vRange ?? [0, TAU];
    super((u, v) => [radius * Math.cos(v), radius * Math.sin(v), u], { resolution: [24, 24], ...options, uRange: [-height / 2, height / 2], vRange });
    // Along u then around v turns inward: the corners are reversed so that faces look out.
    for (const face of this.getFaces()) face.reversePoints();
    const showEnds = options.showEnds ?? true;
    if (showEnds) {
      const style = this.getFaces()[0] as ThreeDVMobject;
      for (const end of [disc(radius, height / 2, false), disc(radius, -height / 2, true)]) {
        end.matchStyle(style);
        end.setStroke(undefined, { width: 0 });
        this.add(end);
      }
    }
    this.add(new Anchor([0, 0, -height / 2]), new Anchor([0, 0, height / 2]));
    this.closeSurface(showEnds && Math.abs(vRange[1] - vRange[0]) >= TAU - 1e-9);
    this.applyFunction(turnOutTo(direction));
  }

  private anchors(): [Anchor, Anchor] {
    const found = this.submobjects.filter((member): member is Anchor => member instanceof Anchor);
    return [found[0] as Anchor, found[1] as Anchor];
  }

  /** The direction of the axis, of length 1. */
  getDirection(): Vec3 {
    const [start, end] = this.anchors();
    return normalize(sub(end.points[0] as Vec3, start.points[0] as Vec3), OUT);
  }

  /**
   * Turn the cylinder about its center so that its axis has a direction.
   *
   * @throws Error when the direction is zero.
   */
  setDirection(direction: Vec3): this {
    checkDirection(direction, "a cylinder");
    const [start, end] = this.anchors();
    const center = scale(add(start.points[0] as Vec3, end.points[0] as Vec3), 0.5);
    turnDirection(this, this.getDirection(), direction, center);
    return this;
  }
}

/** How a torus is made. */
export interface TorusOptions extends SurfaceOptions {
  /** The distance from the center to the middle of the tube: 3 by default. */
  readonly majorRadius?: number;
  /** The radius of the tube: 1 by default. */
  readonly minorRadius?: number;
}

/**
 * A torus around the z axis, as Manim's: u goes around the axis and v around the tube, 24
 * by 24 faces by default.
 *
 * @example
 * const ring = new Torus({ majorRadius: 2, minorRadius: 0.5 });
 *
 * @throws Error when a radius is not more than 0.
 */
export class Torus extends Surface {
  constructor(options: TorusOptions = {}) {
    const major = options.majorRadius ?? 3;
    const minor = options.minorRadius ?? 1;
    checkPositive(major, "majorRadius of a torus");
    checkPositive(minor, "minorRadius of a torus");
    const uRange = options.uRange ?? [0, TAU];
    const vRange = options.vRange ?? [0, TAU];
    super(
      (u, v) => {
        const reach = major - minor * Math.cos(v);
        return [reach * Math.cos(u), reach * Math.sin(u), -minor * Math.sin(v)];
      },
      { resolution: [24, 24], ...options, uRange, vRange },
    );
    this.closeSurface(Math.abs(uRange[1] - uRange[0]) >= TAU - 1e-9 && Math.abs(vRange[1] - vRange[0]) >= TAU - 1e-9);
  }
}

/** How a line of a solid scene is made. */
export interface Line3DOptions extends LineOptions {
  /** Half the width of the line, in scene units: 0.02 by default, as in Manim. */
  readonly thickness?: number;
}

/**
 * A straight line between two points of a solid scene, or between the sides of two objects.
 * Manim draws it as a thin cylinder; here it is a stroke as wide as that cylinder, which
 * looks the same from every direction and is one mark instead of dozens. A stroke is not
 * lit and keeps its width when it is farther away.
 *
 * @example
 * const edge = new Line3D([-1, -1, 0], [1, 1, 2], { color: TEAL });
 *
 * @throws Error when the thickness is not more than 0.
 */
export class Line3D extends Line {
  constructor(start: Vec3 | Mobject = LEFT, end: Vec3 | Mobject = RIGHT, options: Line3DOptions = {}) {
    const thickness = options.thickness ?? 0.02;
    checkPositive(thickness, "thickness of a line");
    super(start, end, { strokeWidth: thickness * 200, ...options });
  }

  /**
   * A line through a point, parallel to another line, centered on the point.
   *
   * @example
   * const copy = Line3D.parallelTo(edge, [0, 0, 1], 3);
   */
  static parallelTo(line: Line, point: Vec3 = ORIGIN, length = 5, options: Line3DOptions = {}): Line3D {
    const half = scale(line.getUnitVector(), length / 2);
    return new Line3D(add(point, half), sub(point, half), options);
  }

  /**
   * A line through a point, at a right angle to another line, in the plane of the line and
   * the point, centered on the point.
   *
   * @example
   * const across = Line3D.perpendicularTo(edge, [1, 0, 0], 2);
   *
   * @throws Error when the point is on the line, where no one plane holds both.
   */
  static perpendicularTo(line: Line, point: Vec3 = ORIGIN, length = 5, options: Line3DOptions = {}): Line3D {
    const along = line.getUnitVector();
    const normal = cross(along, sub(point, line.getStart()));
    if (norm(normal) < 1e-9) throw new Error("The point is on the line: give a point off the line to find the perpendicular.");
    const half = scale(normalize(cross(normal, along)), length / 2);
    return new Line3D(add(point, half), sub(point, half), options);
  }
}

/** How an arrow of a solid scene is made. */
export interface Arrow3DOptions extends Line3DOptions {
  /** The length of the cone at the end: 0.3 by default, at most half the arrow. */
  readonly height?: number;
  /** The radius of the base of the cone: 0.08 by default. */
  readonly baseRadius?: number;
  /** The number of faces around the cone: 16 by default. */
  readonly tipResolution?: number;
}

/**
 * An arrow of a solid scene: a line that ends in a cone, which reads as a tip from any
 * direction, where a flat triangle would vanish when seen edge on. The cone is closed and
 * lit; the line is a stroke, as {@link Line3D}.
 *
 * @example
 * const arrow = new Arrow3D(ORIGIN, [1, 1, 1], { color: ACCENT });
 *
 * @throws Error when the two ends are one point, or a size is not more than 0.
 */
export class Arrow3D extends Line3D {
  /** The cone at the end. */
  tip: Cone;

  constructor(start: Vec3 | Mobject = LEFT, end: Vec3 | Mobject = RIGHT, options: Arrow3DOptions = {}) {
    super(start, end, { color: FOREGROUND, ...options });
    const from = this.getStart();
    const to = Line.prototype.getEnd.call(this);
    const length = norm(sub(to, from));
    if (length < 1e-9) throw new Error("An arrow needs two different points.");
    const height = Math.min(options.height ?? 0.3, length / 2);
    checkPositive(height, "height of the tip of an arrow");
    const direction = normalize(sub(to, from));
    this.setPointsAsCorners([from, sub(to, scale(direction, height))]);
    this.tip = new Cone({
      baseRadius: options.baseRadius ?? 0.08,
      height,
      direction,
      showBase: true,
      resolution: [1, options.tipResolution ?? 16],
      color: this.strokePaint,
      strokeWidth: 0,
    });
    this.tip.shift(to);
    this.add(this.tip);
  }

  /** The point of the tip. */
  override getEnd(): Vec3 {
    return this.tip.getEnd();
  }
}
