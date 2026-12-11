// Vectors and matrices of the engine. A point has three coordinates even in a flat scene,
// as in Manim, so that one camera projects flat and solid scenes the same way. The x axis
// goes right, the y axis goes up and the z axis comes out of the screen.

/** A point or a direction in scene units: `[x, y, z]`. */
export type Vec3 = readonly [number, number, number];

/** A matrix of three rows, applied to a column vector. */
export type Matrix3 = readonly [Vec3, Vec3, Vec3];

/** The center of the scene. */
export const ORIGIN: Vec3 = [0, 0, 0];
/** One unit up. */
export const UP: Vec3 = [0, 1, 0];
/** One unit down. */
export const DOWN: Vec3 = [0, -1, 0];
/** One unit to the right. */
export const RIGHT: Vec3 = [1, 0, 0];
/** One unit to the left. */
export const LEFT: Vec3 = [-1, 0, 0];
/** One unit out of the screen, toward the viewer. */
export const OUT: Vec3 = [0, 0, 1];
/** One unit into the screen. */
export const IN: Vec3 = [0, 0, -1];
/** Up and left, for a corner. */
export const UL: Vec3 = [-1, 1, 0];
/** Up and right, for a corner. */
export const UR: Vec3 = [1, 1, 0];
/** Down and left, for a corner. */
export const DL: Vec3 = [-1, -1, 0];
/** Down and right, for a corner. */
export const DR: Vec3 = [1, -1, 0];

/** Half a turn, in radians. */
export const PI = Math.PI;
/** A whole turn, in radians. */
export const TAU = 2 * Math.PI;
/** One degree, in radians: `90 * DEGREES` is a quarter turn. */
export const DEGREES = TAU / 360;

/** The height of the frame a camera shows by default, in scene units. */
export const FRAME_HEIGHT = 8;
/** The width of the frame a camera shows by default, in scene units: 16 to 9. */
export const FRAME_WIDTH = (FRAME_HEIGHT * 16) / 9;
/** A small gap, in scene units. */
export const SMALL_BUFF = 0.1;
/** The gap `nextTo` and `arrange` leave between two objects, in scene units. */
export const MED_SMALL_BUFF = 0.25;
/** A medium gap, the distance `toEdge` keeps from the edge of the frame. */
export const MED_LARGE_BUFF = 0.5;
/** A large gap, in scene units. */
export const LARGE_BUFF = 1;

/** The sum of vectors: `add([1, 0, 0], [0, 2, 0])` is `[1, 2, 0]`. */
export function add(...vectors: readonly Vec3[]): Vec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const v of vectors) {
    x += v[0];
    y += v[1];
    z += v[2];
  }
  return [x, y, z];
}

/** The difference `a - b`. */
export function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/** The vector times a number: `scale(UP, 2)` is `[0, 2, 0]`. */
export function scale(v: Vec3, factor: number): Vec3 {
  return [v[0] * factor, v[1] * factor, v[2] * factor];
}

/** The opposite vector. */
export function neg(v: Vec3): Vec3 {
  return [-v[0], -v[1], -v[2]];
}

/** The dot product. */
export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The cross product: `cross(RIGHT, UP)` is `OUT`. */
export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** The length of a vector. */
export function norm(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

/** The distance between two points. */
export function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** The vector of length 1 in the same direction, or the fallback for a vector of length 0. */
export function normalize(v: Vec3, fallback: Vec3 = ORIGIN): Vec3 {
  const length = norm(v);
  return length < 1e-12 ? fallback : [v[0] / length, v[1] / length, v[2] / length];
}

/** The point at `t` between two points: `lerp(ORIGIN, [2, 0, 0], 0.25)` is `[0.5, 0, 0]`. */
export function lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** The point halfway between two points. */
export function midpoint(a: Vec3, b: Vec3): Vec3 {
  return lerp(a, b, 0.5);
}

/** True when two points are closer than a tolerance, `1e-6` by default. */
export function close(a: Vec3, b: Vec3, tolerance = 1e-6): boolean {
  return Math.abs(a[0] - b[0]) <= tolerance && Math.abs(a[1] - b[1]) <= tolerance && Math.abs(a[2] - b[2]) <= tolerance;
}

/** The angle of a flat vector from the x axis, in radians, between `-PI` and `PI`. */
export function angleOf(v: Vec3): number {
  return Math.atan2(v[1], v[0]);
}

/** The angle between two vectors, in radians, between 0 and `PI`. */
export function angleBetween(a: Vec3, b: Vec3): number {
  const lengths = norm(a) * norm(b);
  if (lengths < 1e-12) return 0;
  return Math.acos(Math.max(-1, Math.min(1, dot(a, b) / lengths)));
}

/** The identity matrix. */
export const IDENTITY: Matrix3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * The matrix of a rotation by an angle about an axis through the origin, counterclockwise
 * when the axis points at the viewer (Rodrigues' formula).
 *
 * @example
 * apply(rotationMatrix(PI / 2), RIGHT); // about [0, 1, 0]
 */
export function rotationMatrix(angle: number, axis: Vec3 = OUT): Matrix3 {
  const [x, y, z] = normalize(axis, OUT);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

/** The matrix times a vector. */
export function apply(m: Matrix3, v: Vec3): Vec3 {
  return [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
}

/** The product of two matrices: `multiply(a, b)` applies `b` first. */
export function multiply(a: Matrix3, b: Matrix3): Matrix3 {
  const column = (j: 0 | 1 | 2): Vec3 => [b[0][j], b[1][j], b[2][j]];
  const row = (r: Vec3): Vec3 => [dot(r, column(0)), dot(r, column(1)), dot(r, column(2))];
  return [row(a[0]), row(a[1]), row(a[2])];
}

/** A point turned by an angle about an axis through another point. */
export function rotatePoint(point: Vec3, angle: number, axis: Vec3 = OUT, about: Vec3 = ORIGIN): Vec3 {
  return add(apply(rotationMatrix(angle, axis), sub(point, about)), about);
}

/**
 * A matrix of three rows from one of two, for a transformation of the plane:
 * `[[a, b], [c, d]]` keeps the z axis.
 */
export function matrix3(rows: readonly (readonly number[])[]): Matrix3 {
  const cell = (i: number, j: number): number => rows[i]?.[j] ?? (i === j ? 1 : 0);
  return [
    [cell(0, 0), cell(0, 1), cell(0, 2)],
    [cell(1, 0), cell(1, 1), cell(1, 2)],
    [cell(2, 0), cell(2, 1), cell(2, 2)],
  ];
}
