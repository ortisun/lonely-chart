// Shapes made of several outlines or of other shapes, as Manim's Polygram, Cutout,
// ConvexHull, ArcPolygon, CurvesAsSubmobjects and VDict. Each is a VMobject whose path is set
// when it is made, so it is drawn, filled and turned into another shape like any other.
import { type Points, cornersPath, curveAt, curveCount, subpaths } from "../math/bezier.ts";
import { type Vec3, distance } from "../math/vec.ts";
import { ArcBetweenPoints } from "./geometry.ts";
import type { Mobject } from "./mobject.ts";
import { type StyleOptions, VGroup, VMobject } from "./vmobject.ts";

/**
 * Closed outlines of straight sides, one for each group of corners, held in one path: a
 * hexagram is two triangles.
 *
 * @example
 * new Polygram([[[0, 2, 0], [-1.7, -1, 0], [1.7, -1, 0]], [[0, -2, 0], [1.7, 1, 0], [-1.7, 1, 0]]], { color: PURPLE });
 *
 * @throws Error when a group has fewer than two corners.
 */
export class Polygram extends VMobject {
  constructor(vertexGroups: Vec3[][], options: StyleOptions = {}) {
    super(options);
    let points: Vec3[] = [];
    for (const group of vertexGroups) {
      if (group.length < 2) throw new Error(`A group of corners of a Polygram has 2 corners or more, and one has ${group.length}.`);
      points = [...points, ...cornersPath([...group, group[0] as Vec3])];
    }
    this.points = points;
  }

  /** The corners of every outline, in order. */
  getVertices(): Vec3[] {
    return this.getVertexGroups().flat();
  }

  /** The corners of each outline. */
  getVertexGroups(): Vec3[][] {
    return subpaths(this.points).map((stroke) => {
      const corners: Vec3[] = [];
      for (let at = 0; at < curveCount(stroke); at += 1) corners.push(curveAt(stroke, at)[0]);
      return corners;
    });
  }
}

/** The area a closed stroke encloses, positive when it turns counterclockwise. */
function signedArea(stroke: Points): number {
  let area = 0;
  for (let at = 0; at < curveCount(stroke); at += 1) {
    const [a, h1, h2, b] = curveAt(stroke, at);
    // The shoelace formula over the anchors and the handles, a close measure of the turn.
    for (const [p, q] of [
      [a, h1],
      [h1, h2],
      [h2, b],
    ] as const) {
      area += p[0] * q[1] - q[0] * p[1];
    }
  }
  return area / 2;
}

function turning(points: Points, counterclockwise: boolean): Points {
  return subpaths(points).flatMap((stroke) => (signedArea(stroke) > 0 === counterclockwise ? stroke : [...stroke].reverse()));
}

/**
 * A shape with holes: the outlines of the other shapes are cut out of the first, by drawing
 * them the other way round. It takes the look of the first shape unless a style is given.
 *
 * @example
 * new Cutout(new Square({ sideLength: 3 }), [new Circle({ radius: 0.5 }).shift(LEFT), new Triangle().scale(0.4).shift(RIGHT)], { fillOpacity: 1, color: BLUE });
 */
export class Cutout extends VMobject {
  constructor(mainShape: VMobject, holes: VMobject[], options: StyleOptions = {}) {
    super();
    this.matchStyle(mainShape);
    this.setStyle(options);
    const main = subpaths(mainShape.points);
    const outward = main.length > 0 && signedArea(main[0] as Points) > 0;
    this.points = [...mainShape.points, ...holes.flatMap((hole) => turning(hole.points, !outward))];
  }
}

/**
 * The smallest convex polygon around points given in any order, in the plane of the screen.
 *
 * @example
 * new ConvexHull([[-2, 0, 0], [0, 1, 0], [1, -1, 0], [0, 0, 0], [2, 0.5, 0]], { color: TEAL });
 *
 * @throws Error when the points do not span an area: fewer than three, or all on one line.
 */
export class ConvexHull extends Polygram {
  constructor(points: Vec3[], options: StyleOptions = {}) {
    super([hull(points)], options);
  }
}

/** The corners of the convex hull of points, counterclockwise, by the monotone chain. */
function hull(points: readonly Vec3[]): Vec3[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Vec3, a: Vec3, b: Vec3): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list: readonly Vec3[]): Vec3[] => {
    const result: Vec3[] = [];
    for (const point of list) {
      while (result.length >= 2 && turn(result[result.length - 2] as Vec3, result[result.length - 1] as Vec3, point) <= 1e-12) result.pop();
      result.push(point);
    }
    return result;
  };
  const lower = chain(sorted);
  const upper = chain([...sorted].reverse());
  const corners = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  if (corners.length < 3) throw new Error("A convex hull needs three points or more that are not on one line.");
  return corners;
}

/** How an arc of an ArcPolygon is made. */
export interface ArcConfig {
  /** The angle the arc turns, in radians. */
  readonly angle?: number;
  /** The radius of the arc, in place of the angle. */
  readonly radius?: number;
}

/**
 * A closed shape whose sides are arcs between its corners: a Reuleaux triangle is three
 * arcs. The arcs are kept, in order, in `arcs`.
 *
 * @example
 * new ArcPolygon([[-1, 0, 0], [1, 0, 0], [0, 1.73, 0]], { angle: PI / 3, fillOpacity: 0.5 });
 * new ArcPolygon(corners, { arcConfig: [{ angle: PI / 2 }, { radius: 2 }, { angle: 0 }] });
 *
 * @throws Error when fewer than two corners are given, or a radius is shorter than half the
 * distance between its two corners.
 */
export class ArcPolygon extends VMobject {
  /** The arcs, from each corner to the next. */
  readonly arcs: readonly VMobject[];

  constructor(vertices: Vec3[], options: StyleOptions & ArcConfig & { readonly arcConfig?: ArcConfig[] } = {}) {
    super(options);
    if (vertices.length < 2) throw new Error(`An ArcPolygon has 2 corners or more, and it was given ${vertices.length}.`);
    this.arcs = vertices.map((start, at) => {
      const end = vertices[(at + 1) % vertices.length] as Vec3;
      const config = options.arcConfig?.[at] ?? options;
      let angle = config.angle ?? Math.PI / 4;
      if (config.radius !== undefined) {
        const half = distance(start, end) / 2;
        if (Math.abs(config.radius) < half) {
          throw new Error(`An arc of radius ${config.radius} cannot join two corners ${2 * half} apart: give a radius of at least ${half}.`);
        }
        angle = Math.sign(config.radius) * 2 * Math.asin(half / Math.abs(config.radius));
      }
      return new ArcBetweenPoints(start, end, { ...options, angle });
    });
    this.points = this.arcs.flatMap((arc) => arc.points);
  }
}

/**
 * The curves of a shape, each an inner object with the look of the shape, so that they can
 * be colored or animated one by one.
 *
 * @example
 * const pieces = new CurvesAsSubmobjects(new Circle());
 * pieces.submobjects.forEach((piece, at) => (piece as VMobject).setColor(at % 2 === 0 ? BLUE : ORANGE));
 */
export class CurvesAsSubmobjects extends VGroup {
  constructor(vmobject: VMobject) {
    super();
    const parts = subpaths(vmobject.points).flatMap((stroke) => Array.from({ length: curveCount(stroke) }, (_, at) => curveAt(stroke, at)));
    this.add(...parts.map((curve) => new VMobject().setPoints(curve).matchStyle(vmobject)));
  }
}

/**
 * A group of shapes found by name.
 *
 * @example
 * const parts = new VDict({ square: new Square(), circle: new Circle() });
 * parts.get("circle").shift(RIGHT);
 * parts.addKeyValuePair("dot", new Dot()).removeKey("square");
 */
export class VDict extends VGroup {
  /** The names, in the order they were added. */
  dictKeys: readonly string[] = [];
  /** The objects, in the order of their names. */
  dictValues: readonly Mobject[] = [];

  constructor(entries: Readonly<Record<string, Mobject>> | ReadonlyArray<readonly [string, Mobject]> = []) {
    super();
    for (const [key, value] of Array.isArray(entries) ? (entries as ReadonlyArray<readonly [string, Mobject]>) : Object.entries(entries)) this.addKeyValuePair(key, value);
  }

  /** Add an object by name, in place of the one of that name if there is one. */
  addKeyValuePair(key: string, value: Mobject): this {
    const at = this.dictKeys.indexOf(key);
    if (at >= 0) {
      const old = this.dictValues[at] as Mobject;
      this.dictValues = this.dictValues.map((item, index) => (index === at ? value : item));
      this.submobjects = this.submobjects.map((item) => (item === old ? value : item));
      return this;
    }
    this.dictKeys = [...this.dictKeys, key];
    this.dictValues = [...this.dictValues, value];
    return this.add(value);
  }

  /**
   * The object of a name.
   *
   * @throws Error when no object has that name.
   */
  get(key: string): Mobject {
    const at = this.dictKeys.indexOf(key);
    if (at < 0) throw new Error(`The VDict has nothing named "${key}": its names are ${this.dictKeys.map((name) => `"${name}"`).join(", ") || "none"}.`);
    return this.dictValues[at] as Mobject;
  }

  /** True when an object has that name. */
  has(key: string): boolean {
    return this.dictKeys.includes(key);
  }

  /**
   * Take the object of a name out of the group.
   *
   * @throws Error when no object has that name.
   */
  removeKey(key: string): this {
    const value = this.get(key);
    this.dictKeys = this.dictKeys.filter((name) => name !== key);
    this.dictValues = this.dictValues.filter((item) => item !== value);
    return this.remove(value);
  }
}
