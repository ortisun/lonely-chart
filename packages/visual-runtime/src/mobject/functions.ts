// Curves given by a function: a point for each value of a parameter, the graph of a function
// of x, and the set where a function of x and y is zero. Each is sampled once, when it is
// made, and kept as a path of cubic curves like any other shape, so it is drawn, moved and
// turned into other shapes the same way. The smoothing is a spline of `d3-shape` and the
// level set is the marching squares of `d3-contour`.
import { contours } from "d3-contour";
import { curveCatmullRomClosed, curveNatural, line } from "d3-shape";

import { PathBuilder, type Points, cornersPath } from "../math/bezier.ts";
import { FRAME_HEIGHT, FRAME_WIDTH, type Vec3 } from "../math/vec.ts";
import { YELLOW } from "../paint.ts";
import { type StyleOptions, VMobject } from "./vmobject.ts";

/** The most samples one curve may take, so that a step given by mistake does not hang a page. */
export const MAX_CURVE_SAMPLES = 100_000;

/**
 * A smooth path through points, in the plane or in space: a natural cubic spline, or a
 * closed spline when `closed` is true. Two points give a straight line.
 *
 * @example
 * smoothPath([[0, 0, 0], [1, 1, 0], [2, 0, 0]]); // two curves through the three points
 */
export function smoothPath(anchors: readonly Vec3[], closed = false): Points {
  if (anchors.length < 2) return [];
  const draw = (x: (p: Vec3) => number, y: (p: Vec3) => number): Points => {
    const builder = new PathBuilder();
    line<Vec3>()
      .x(x)
      .y(y)
      .curve(closed && anchors.length > 2 ? curveCatmullRomClosed : curveNatural)
      .context(builder as unknown as CanvasRenderingContext2D)(anchors as Vec3[]);
    return builder.points;
  };
  const flat = draw(
    (p) => p[0],
    (p) => p[1],
  );
  if (anchors.every((p) => p[2] === 0)) return flat;
  // The spline is worked out for each coordinate alone, so a second pass gives the depth.
  const depth = draw(
    (p) => p[2],
    () => 0,
  );
  return flat.map((p, at): Vec3 => [p[0], p[1], depth[at]?.[0] ?? 0]);
}

/** A range of a parameter: its start, its end, and the step between two samples. */
export type SampleRange = readonly [number, number] | readonly [number, number, number];

/** How a curve of a parameter is made. */
export interface ParametricFunctionOptions extends StyleOptions {
  /** The start, the end and the step of the parameter: `[0, 1, 0.01]` by default. */
  readonly tRange?: SampleRange;
  /** Values of the parameter where the curve breaks: a new stroke starts after each. */
  readonly discontinuities?: readonly number[];
  /** How near a discontinuity the strokes stop: `1e-8` by default. */
  readonly dt?: number;
  /** Join the samples by a smooth curve: true by default. False joins them by lines. */
  readonly useSmoothing?: boolean;
  /**
   * How the samples are spread: evenly, or with `log` evenly in the logarithm of the
   * parameter, for a curve over a logarithmic axis. The step is then in decades.
   */
  readonly scaling?: "linear" | "log";
}

/**
 * The curve of a function from a parameter to a point.
 *
 * @example
 * const spiral = new ParametricFunction((t) => [0.3 * t * Math.cos(t), 0.3 * t * Math.sin(t), 0], { tRange: [0, 4 * PI, 0.1], color: TEAL });
 *
 * @throws Error when the step is not positive, when the range asks for more than
 * {@link MAX_CURVE_SAMPLES} samples, or when the function gives a point that is not finite.
 */
export class ParametricFunction extends VMobject {
  /** The function the curve was sampled from. */
  function: (t: number) => Vec3;
  /** The start of the parameter. */
  tMin: number;
  /** The end of the parameter. */
  tMax: number;
  /** The step between two samples. */
  tStep: number;
  /** For the graph of a function of x plotted on axes: that function. Null for another curve. */
  underlyingFunction: ((x: number) => number) | null = null;

  constructor(func: (t: number) => readonly number[], options: ParametricFunctionOptions = {}) {
    super(options);
    this.function = (t: number): Vec3 => {
      const point = func(t);
      return [point[0] ?? 0, point[1] ?? 0, point[2] ?? 0];
    };
    const [tMin, tMax, tStep = 0.01] = options.tRange ?? [0, 1, 0.01];
    this.tMin = tMin;
    this.tMax = tMax;
    this.tStep = tStep;
    if (!(tStep > 0) || !Number.isFinite(tMin) || !Number.isFinite(tMax)) {
      throw new Error(`The range of a curve is [start, end, step] with finite ends and a step above 0, and this one is [${tMin}, ${tMax}, ${tStep}].`);
    }
    const log = options.scaling === "log";
    if (log && !(tMin > 0 && tMax > 0)) {
      throw new Error(`A curve sampled on a logarithmic scale needs a range above 0, and this one is [${tMin}, ${tMax}].`);
    }
    const dt = options.dt ?? 1e-8;
    const low = Math.min(tMin, tMax);
    const high = Math.max(tMin, tMax);
    const breaks = [...(options.discontinuities ?? [])].filter((t) => t >= low && t <= high).sort((a, b) => a - b);
    const bounds = [low, ...breaks.flatMap((t) => [t - dt, t + dt]), high];
    const smooth = options.useSmoothing ?? true;
    const points: Vec3[] = [];
    for (let at = 0; at + 1 < bounds.length; at += 2) {
      const samples = this.sample(bounds[at] as number, bounds[at + 1] as number, log);
      if (samples.length < 2) continue;
      points.push(...(smooth ? smoothPath(samples) : cornersPath(samples)));
    }
    this.points = points;
  }

  /** The points of the function from one value of the parameter to another, the end included. */
  private sample(from: number, to: number, log: boolean): Vec3[] {
    if (to <= from) return [];
    const a = log ? Math.log10(from) : from;
    const b = log ? Math.log10(to) : to;
    const count = Math.ceil((b - a) / this.tStep - 1e-9);
    if (count > MAX_CURVE_SAMPLES) {
      throw new Error(`The range [${this.tMin}, ${this.tMax}] with the step ${this.tStep} asks for ${count} samples, more than ${MAX_CURVE_SAMPLES}: give a larger step.`);
    }
    const samples: Vec3[] = [];
    for (let index = 0; index <= count; index += 1) {
      const value = a + index * this.tStep;
      const t = index === count ? to : log ? 10 ** value : value;
      const point = this.function(t);
      if (!Number.isFinite(point[0]) || !Number.isFinite(point[1]) || !Number.isFinite(point[2])) {
        throw new Error(`The function gives a point that is not finite at ${t}: name that value in \`discontinuities\`, or give a range that leaves it out.`);
      }
      samples.push(point);
    }
    return samples;
  }

  /** The function the curve was sampled from. */
  getFunction(): (t: number) => Vec3 {
    return this.function;
  }

  /** The point of the function at a value of the parameter. */
  getPointFromFunction(t: number): Vec3 {
    return this.function(t);
  }
}

/** How the graph of a function is made. */
export interface FunctionGraphOptions extends Omit<ParametricFunctionOptions, "tRange"> {
  /** The start, the end and the step of x: the width of the frame by default. */
  readonly xRange?: SampleRange;
}

/**
 * The graph of a function of x in the units of the scene, with no axes.
 *
 * @example
 * const wave = new FunctionGraph((x) => Math.sin(x), { xRange: [-PI, PI], color: BLUE });
 *
 * @throws Error as {@link ParametricFunction} does.
 */
export class FunctionGraph extends ParametricFunction {
  constructor(func: (x: number) => number, options: FunctionGraphOptions = {}) {
    super((x) => [x, func(x), 0], { color: YELLOW, ...options, tRange: options.xRange ?? [-FRAME_WIDTH / 2, FRAME_WIDTH / 2] });
    this.underlyingFunction = func;
  }
}

/** How the curve where a function is zero is made. */
export interface ImplicitFunctionOptions extends StyleOptions {
  /** The start and the end of x: the width of the frame by default. */
  readonly xRange?: readonly [number, number];
  /** The start and the end of y: the height of the frame by default. */
  readonly yRange?: readonly [number, number];
  /** The number of cells the longer side of the range is cut into: 100 by default. */
  readonly resolution?: number;
  /** Join the points by a smooth curve: true by default. */
  readonly useSmoothing?: boolean;
}

/**
 * The curve where a function of x and y is zero. The function is sampled on a grid, and the
 * curve is found by marching squares, so a branch thinner than a cell of the grid is missed:
 * raise `resolution` for a fine curve.
 *
 * @example
 * const circle = new ImplicitFunction((x, y) => x * x + y * y - 4, { xRange: [-3, 3], yRange: [-3, 3] });
 *
 * @throws Error when a range is empty, when the resolution is not a whole number from 2 to
 * 2000, or when the function gives a value that is not a number.
 */
export class ImplicitFunction extends VMobject {
  /** The function whose zeros are drawn. */
  function: (x: number, y: number) => number;
  /** The start and the end of x. */
  xRange: readonly [number, number];
  /** The start and the end of y. */
  yRange: readonly [number, number];

  constructor(func: (x: number, y: number) => number, options: ImplicitFunctionOptions = {}) {
    super(options);
    this.function = func;
    this.xRange = options.xRange ?? [-FRAME_WIDTH / 2, FRAME_WIDTH / 2];
    this.yRange = options.yRange ?? [-FRAME_HEIGHT / 2, FRAME_HEIGHT / 2];
    const [x0, x1] = this.xRange;
    const [y0, y1] = this.yRange;
    if (!(x1 > x0) || !(y1 > y0)) {
      throw new Error(`The ranges of an implicit curve go from a start to a greater end, and these are x [${x0}, ${x1}] and y [${y0}, ${y1}].`);
    }
    const resolution = options.resolution ?? 100;
    if (!Number.isInteger(resolution) || resolution < 2 || resolution > 2000) {
      throw new Error(`resolution is ${resolution}: give a whole number of cells from 2 to 2000.`);
    }
    const cell = Math.max(x1 - x0, y1 - y0) / resolution;
    const nx = Math.max(2, Math.round((x1 - x0) / cell)) + 1;
    const ny = Math.max(2, Math.round((y1 - y0) / cell)) + 1;
    const values = new Array<number>(nx * ny);
    for (let j = 0; j < ny; j += 1) {
      const y = y0 + ((y1 - y0) * j) / (ny - 1);
      for (let i = 0; i < nx; i += 1) {
        const x = x0 + ((x1 - x0) * i) / (nx - 1);
        const value = func(x, y);
        if (Number.isNaN(value)) throw new Error(`The function of an implicit curve gives no number at x = ${x}, y = ${y}: give ranges that leave that point out.`);
        values[j * nx + i] = value;
      }
    }
    // The contour is the edge of the region where the function is 0 or more. Its coordinates
    // count cells, with the sample (i, j) at (i + 0.5, j + 0.5).
    const region = contours().size([nx, ny]).smooth(true).contour(values, 0);
    const toScene = (p: readonly number[]): Vec3 => [
      x0 + ((x1 - x0) * ((p[0] as number) - 0.5)) / (nx - 1),
      y0 + ((y1 - y0) * ((p[1] as number) - 0.5)) / (ny - 1),
      0,
    ];
    const outside = (p: readonly number[]): boolean => p[0] === 0 || p[0] === nx || p[1] === 0 || p[1] === ny;
    const smooth = options.useSmoothing ?? true;
    const points: Vec3[] = [];
    for (const polygon of region.coordinates) {
      for (const ring of polygon) {
        for (const { run, closed } of insideRuns(ring.slice(0, -1), outside)) {
          const anchors = run.map(toScene);
          if (smooth) points.push(...smoothPath(anchors, closed));
          else points.push(...cornersPath(closed ? [...anchors, anchors[0] as Vec3] : anchors));
        }
      }
    }
    this.points = points;
  }
}

/**
 * The parts of a ring that are inside the grid. A region that reaches the side of the grid is
 * closed along that side by the contour; those points are not on the curve and are left out,
 * which opens the ring there.
 */
function insideRuns(ring: readonly (readonly number[])[], outside: (p: readonly number[]) => boolean): Array<{ run: (readonly number[])[]; closed: boolean }> {
  const first = ring.findIndex(outside);
  if (first === -1) return ring.length > 1 ? [{ run: [...ring], closed: true }] : [];
  const runs: Array<{ run: (readonly number[])[]; closed: boolean }> = [];
  let run: (readonly number[])[] = [];
  for (let step = 1; step <= ring.length; step += 1) {
    const point = ring[(first + step) % ring.length] as readonly number[];
    if (!outside(point)) {
      run.push(point);
      continue;
    }
    if (run.length > 1) runs.push({ run, closed: false });
    run = [];
  }
  return runs;
}
