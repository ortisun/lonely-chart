// Polyhedra, as Manim's polyhedra module: a solid given by its corners and by the corners of
// each face. The faces are turned so that they all look outward, whatever order they were
// listed in, because the light and the faces that are left out depend on it: neighbors are
// made to agree along the edge they share, and the sign of the volume says which side is out.
import { type Vec3, add, cross, dot, norm, normalize, scale, sub } from "../math/vec.ts";
import { BLUE } from "../paint.ts";
import { ThreeDVMobject } from "./three-d.ts";
import { type StyleOptions, VGroup } from "./vmobject.ts";

/** How a polyhedron is made. */
export interface PolyhedronOptions {
  /** The look of the faces: a translucent blue by default, as in Manim. */
  readonly faceStyle?: StyleOptions;
}

/** Each face listed in an order in which neighbors agree, and whether the solid is closed. */
function orient(vertices: readonly Vec3[], faces: readonly (readonly number[])[]): { faces: number[][]; closed: boolean } {
  const result = faces.map((face) => [...face]);
  const users = new Map<string, number[]>();
  const keyOf = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
  result.forEach((face, index) => {
    face.forEach((a, at) => {
      const key = keyOf(a, face[(at + 1) % face.length] as number);
      users.set(key, [...(users.get(key) ?? []), index]);
    });
  });
  const closed = [...users.values()].every((list) => list.length === 2);
  const goes = (face: readonly number[], a: number, b: number): boolean => face.some((value, at) => value === a && face[(at + 1) % face.length] === b);
  const seen = new Array<boolean>(result.length).fill(false);
  for (let start = 0; start < result.length; start += 1) {
    if (seen[start]) continue;
    seen[start] = true;
    const queue = [start];
    while (queue.length > 0) {
      const index = queue.shift() as number;
      const face = result[index] as number[];
      face.forEach((a, at) => {
        const b = face[(at + 1) % face.length] as number;
        const pair = users.get(keyOf(a, b)) ?? [];
        if (pair.length !== 2) return;
        const other = pair[0] === index ? (pair[1] as number) : (pair[0] as number);
        // Two faces that agree go along their shared edge in opposite directions.
        const agrees = !goes(result[other] as number[], a, b);
        if (seen[other]) {
          if (!agrees) throw new Error(`Faces ${index} and ${other} of the polyhedron cannot both look outward: its surface has only one side.`);
          return;
        }
        if (!agrees) (result[other] as number[]).reverse();
        seen[other] = true;
        queue.push(other);
      });
    }
  }
  // Which side is out: the volume of a closed solid is positive when its faces look out; an
  // open one looks away from the center of its corners.
  let sign = 0;
  const center = scale(add(...vertices), 1 / vertices.length);
  for (const face of result) {
    const points = face.map((index) => vertices[index] as Vec3);
    const first = points[0] as Vec3;
    for (let at = 1; at + 1 < points.length; at += 1) {
      const a = sub(first, center);
      const b = sub(points[at] as Vec3, center);
      const c = sub(points[at + 1] as Vec3, center);
      sign += dot(a, cross(b, c));
    }
  }
  if (sign < 0) for (const face of result) face.reverse();
  return { faces: result, closed };
}

/**
 * A solid of flat faces, given by its corners and by the corners of each face in order
 * around it, as Manim's Polyhedron. The faces may be listed clockwise or counterclockwise:
 * they are turned to look outward. Manim also draws a graph of the corners as small spheres
 * and edges; here the faces alone are drawn, and their stroke marks the edges.
 *
 * @example
 * const pyramid = new Polyhedron(
 *   [[1, 1, 0], [-1, 1, 0], [-1, -1, 0], [1, -1, 0], [0, 0, 1.5]],
 *   [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
 * );
 *
 * @throws Error when there are fewer than four corners, a corner is not finite, a face has
 * fewer than three corners, names a corner that does not exist or twice, is not flat, or the
 * faces cannot all look outward.
 */
export class Polyhedron extends VGroup {
  /** The corners of the solid, as they were given. */
  readonly vertexCoords: readonly Vec3[];
  /** The corners of each face, in the order that makes it look outward. */
  readonly facesList: readonly (readonly number[])[];
  /** The faces, in the order of {@link facesList}. */
  faces: VGroup;

  constructor(vertexCoords: readonly Vec3[], facesList: readonly (readonly number[])[], options: PolyhedronOptions = {}) {
    super();
    if (vertexCoords.length < 4) throw new Error("A polyhedron needs four corners or more.");
    vertexCoords.forEach((corner, index) => {
      if (corner.length !== 3 || !corner.every((value) => Number.isFinite(value))) throw new Error(`Corner ${index} of the polyhedron is not three finite coordinates.`);
    });
    if (facesList.length < 1) throw new Error("A polyhedron needs at least one face.");
    let size = 0;
    for (const corner of vertexCoords) size = Math.max(size, norm(corner));
    facesList.forEach((face, index) => {
      if (face.length < 3) throw new Error(`Face ${index} of the polyhedron has fewer than three corners.`);
      if (new Set(face).size !== face.length) throw new Error(`Face ${index} of the polyhedron names a corner twice.`);
      for (const corner of face) {
        if (!Number.isInteger(corner) || corner < 0 || corner >= vertexCoords.length) {
          throw new Error(`Face ${index} of the polyhedron names corner ${corner}, which does not exist: there are ${vertexCoords.length}.`);
        }
      }
      const points = face.map((corner) => vertexCoords[corner] as Vec3);
      let normal: Vec3 = [0, 0, 0];
      points.forEach((a, at) => {
        normal = add(normal, cross(a, points[(at + 1) % points.length] as Vec3));
      });
      const unit = normalize(normal);
      const first = points[0] as Vec3;
      if (norm(normal) < 1e-12 || points.some((point) => Math.abs(dot(sub(point, first), unit)) > 1e-6 * Math.max(1, size))) {
        throw new Error(`Face ${index} of the polyhedron is not flat: its corners must lie in one plane, in order around it.`);
      }
    });
    const { faces, closed } = orient(vertexCoords, facesList);
    this.vertexCoords = vertexCoords;
    this.facesList = faces;
    this.faces = new VGroup(
      ...faces.map((face) => {
        const shape = new ThreeDVMobject();
        const corners = face.map((corner) => vertexCoords[corner] as Vec3);
        shape.setPointsAsCorners([...corners, corners[0] as Vec3]);
        shape.cullBackFace = closed;
        return shape;
      }),
    );
    this.faces.setStyle({ color: BLUE, fillOpacity: 0.5 });
    if (options.faceStyle) this.faces.setStyle(options.faceStyle);
    this.add(this.faces);
  }

  /** The edges of the solid, each once, as the two corners it joins. */
  getEdges(): Array<readonly [number, number]> {
    const seen = new Set<string>();
    const edges: Array<readonly [number, number]> = [];
    for (const face of this.facesList) {
      face.forEach((a, at) => {
        const b = face[(at + 1) % face.length] as number;
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        if (seen.has(key)) return;
        seen.add(key);
        edges.push([a, b]);
      });
    }
    return edges;
  }
}

function checkEdge(edgeLength: number): void {
  if (!Number.isFinite(edgeLength) || edgeLength <= 0) throw new Error("The edgeLength of a polyhedron must be a finite number more than 0.");
}

/**
 * The regular solid of four triangles, around the origin.
 *
 * @example
 * const tetrahedron = new Tetrahedron(2);
 *
 * @throws Error when the edge is not more than 0.
 */
export class Tetrahedron extends Polyhedron {
  constructor(edgeLength = 1, options: PolyhedronOptions = {}) {
    checkEdge(edgeLength);
    const u = (edgeLength * Math.SQRT2) / 4;
    super(
      [
        [u, u, u],
        [u, -u, -u],
        [-u, u, -u],
        [-u, -u, u],
      ],
      [
        [0, 1, 2],
        [3, 0, 2],
        [0, 1, 3],
        [3, 1, 2],
      ],
      options,
    );
  }
}

/**
 * The regular solid of eight triangles, around the origin.
 *
 * @example
 * const octahedron = new Octahedron(2, { faceStyle: { color: TEAL } });
 *
 * @throws Error when the edge is not more than 0.
 */
export class Octahedron extends Polyhedron {
  constructor(edgeLength = 1, options: PolyhedronOptions = {}) {
    checkEdge(edgeLength);
    const u = (edgeLength * Math.SQRT2) / 2;
    super(
      [
        [u, 0, 0],
        [-u, 0, 0],
        [0, u, 0],
        [0, -u, 0],
        [0, 0, u],
        [0, 0, -u],
      ],
      [
        [2, 4, 1],
        [0, 4, 2],
        [4, 3, 0],
        [1, 3, 4],
        [3, 5, 0],
        [1, 5, 3],
        [2, 5, 1],
        [0, 5, 2],
      ],
      options,
    );
  }
}

/**
 * The regular solid of twenty triangles, around the origin.
 *
 * @example
 * const icosahedron = new Icosahedron();
 *
 * @throws Error when the edge is not more than 0.
 */
export class Icosahedron extends Polyhedron {
  constructor(edgeLength = 1, options: PolyhedronOptions = {}) {
    checkEdge(edgeLength);
    const a = (edgeLength * (1 + Math.sqrt(5))) / 4;
    const b = edgeLength / 2;
    super(
      [
        [0, b, a],
        [0, -b, a],
        [0, b, -a],
        [0, -b, -a],
        [b, a, 0],
        [b, -a, 0],
        [-b, a, 0],
        [-b, -a, 0],
        [a, 0, b],
        [a, 0, -b],
        [-a, 0, b],
        [-a, 0, -b],
      ],
      [
        [1, 8, 0],
        [1, 5, 7],
        [8, 5, 1],
        [7, 3, 5],
        [5, 9, 3],
        [8, 9, 5],
        [3, 2, 9],
        [9, 4, 2],
        [8, 4, 9],
        [0, 4, 8],
        [6, 4, 0],
        [6, 2, 4],
        [11, 2, 6],
        [3, 11, 2],
        [0, 6, 10],
        [10, 1, 0],
        [10, 7, 1],
        [11, 7, 3],
        [10, 11, 7],
        [10, 11, 6],
      ],
      options,
    );
  }
}

/**
 * The regular solid of twelve pentagons, around the origin.
 *
 * @example
 * const dodecahedron = new Dodecahedron(1, { faceStyle: { color: ORANGE, fillOpacity: 1 } });
 *
 * @throws Error when the edge is not more than 0.
 */
export class Dodecahedron extends Polyhedron {
  constructor(edgeLength = 1, options: PolyhedronOptions = {}) {
    checkEdge(edgeLength);
    const a = (edgeLength * (1 + Math.sqrt(5))) / 4;
    const b = (edgeLength * (3 + Math.sqrt(5))) / 4;
    const c = edgeLength / 2;
    super(
      [
        [a, a, a],
        [a, a, -a],
        [a, -a, a],
        [a, -a, -a],
        [-a, a, a],
        [-a, a, -a],
        [-a, -a, a],
        [-a, -a, -a],
        [0, c, b],
        [0, c, -b],
        [0, -c, -b],
        [0, -c, b],
        [c, b, 0],
        [-c, b, 0],
        [c, -b, 0],
        [-c, -b, 0],
        [b, 0, c],
        [-b, 0, c],
        [b, 0, -c],
        [-b, 0, -c],
      ],
      [
        [18, 16, 0, 12, 1],
        [3, 18, 16, 2, 14],
        [3, 10, 9, 1, 18],
        [1, 9, 5, 13, 12],
        [0, 8, 4, 13, 12],
        [2, 16, 0, 8, 11],
        [4, 17, 6, 11, 8],
        [17, 19, 5, 13, 4],
        [19, 7, 15, 6, 17],
        [6, 15, 14, 2, 11],
        [19, 5, 9, 10, 7],
        [7, 10, 3, 14, 15],
      ],
      options,
    );
  }
}
