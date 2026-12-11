// Vector fields: a function from a point to a vector, drawn as arrows on a grid, or as stream
// lines that follow it. A stream line is integrated once, when it is made, with a fixed step
// from a start point on a grid jittered by a seeded generator, so the same field gives the
// same lines on every machine. Color shows magnitude as a mix of two paints of the theme. The
// flow along the lines is an animation whose frame depends only on its progress.
import { type AnimationOptions, Animation, type StageLike, clamp01 } from "../animation/animation.ts";
import { linear } from "../math/rate.ts";
import { FRAME_HEIGHT, FRAME_WIDTH, type Vec3, add, norm, scale } from "../math/vec.ts";
import { BLUE, type Paint, YELLOW, mixPaint } from "../paint.ts";
import type { Axes } from "./coordinates.ts";
import { smoothPath } from "./functions.ts";
import { type ArrowOptions, Vector } from "./geometry.ts";
import type { Mobject } from "./mobject.ts";
import { VGroup, VMobject } from "./vmobject.ts";

/** A function from a point of the scene to a vector at that point. */
export type FieldFunction = (point: Vec3) => Vec3;

/** A range of a field: its start, its end, and the step between two samples, 0.5 by default. */
export type FieldRange = readonly [number, number] | readonly [number, number, number];

/** The most arrows or stream lines one field may have, so that a step given by mistake does not hang a page. */
export const MAX_FIELD_SAMPLES = 10_000;

/** How a field is colored. */
export interface FieldColorOptions {
  /** One paint for everything, in place of the color by magnitude. */
  readonly color?: Paint;
  /** The paints of the smallest and of the largest magnitude: `[BLUE, YELLOW]` by default. */
  readonly colors?: readonly [Paint, Paint];
  /** The number a vector is colored by: its length by default. */
  readonly colorScheme?: (vector: Vec3) => number;
  /** The number that takes the first paint: 0 by default. */
  readonly minColorSchemeValue?: number;
  /** The number that takes the second paint: 2 by default. */
  readonly maxColorSchemeValue?: number;
}

/** The ranges of a field. */
export interface FieldRangeOptions {
  /** The range of x: the width of the frame, in whole units, by default. */
  readonly xRange?: FieldRange;
  /** The range of y: the height of the frame, in whole units, by default. */
  readonly yRange?: FieldRange;
  /** The range of z, for a field in space. */
  readonly zRange?: FieldRange;
  /** Sample z too, over the range of y when `zRange` is not given. */
  readonly threeDimensions?: boolean;
}

/** The samples of a range, its end included. */
function samplesOf(range: FieldRange, name: string): number[] {
  const [start, end, step = 0.5] = range;
  if (!Number.isFinite(start) || !Number.isFinite(end) || !(end >= start) || !(step > 0)) {
    throw new Error(`The ${name} range of a field is [start, end, step] with a start not above the end and a step above 0, and this one is [${start}, ${end}, ${step}].`);
  }
  const count = Math.floor((end - start) / step + 1e-9) + 1;
  if (count > MAX_FIELD_SAMPLES) throw new Error(`The ${name} range [${start}, ${end}] with the step ${step} has ${count} samples, more than ${MAX_FIELD_SAMPLES}: give a larger step.`);
  return Array.from({ length: count }, (_, at) => start + at * step);
}

/** The grid of a field's ranges, and the step of y. */
function gridOf(options: FieldRangeOptions): { points: Vec3[]; steps: Vec3 } {
  const xRange = options.xRange ?? [Math.floor(-FRAME_WIDTH / 2), Math.ceil(FRAME_WIDTH / 2)];
  const yRange = options.yRange ?? [Math.floor(-FRAME_HEIGHT / 2), Math.ceil(FRAME_HEIGHT / 2)];
  const solid = options.threeDimensions || options.zRange !== undefined;
  const zRange: FieldRange = solid ? (options.zRange ?? yRange) : [0, 0];
  const xs = samplesOf(xRange, "x");
  const ys = samplesOf(yRange, "y");
  const zs = samplesOf(zRange, "z");
  if (xs.length * ys.length * zs.length > MAX_FIELD_SAMPLES) {
    throw new Error(`The field has ${xs.length * ys.length * zs.length} samples, more than ${MAX_FIELD_SAMPLES}: give larger steps.`);
  }
  const points: Vec3[] = [];
  for (const x of xs) for (const y of ys) for (const z of zs) points.push([x, y, z]);
  return { points, steps: [xRange[2] ?? 0.5, yRange[2] ?? 0.5, solid ? (zRange[2] ?? 0.5) : 0] };
}

/** The value of a field at a point, refused when it is not finite. */
function valueAt(func: FieldFunction, point: Vec3): Vec3 {
  const value = func(point);
  if (!value.every(Number.isFinite)) {
    throw new Error(`The function of the field gives a vector that is not finite at [${point.join(", ")}]: give ranges that leave that point out.`);
  }
  return value;
}

/** The number a vector is colored by: its length unless the options name another. */
function schemeOf(options: FieldColorOptions, vector: Vec3): number {
  return (options.colorScheme ?? norm)(vector);
}

/** The paint of a number of the color scheme: one paint, or the mix of two by the number. */
function paintFor(options: FieldColorOptions, value: number): Paint {
  if (options.color !== undefined) return options.color;
  const [low, high] = options.colors ?? [BLUE, YELLOW];
  const min = options.minColorSchemeValue ?? 0;
  const max = options.maxColorSchemeValue ?? 2;
  return mixPaint(low, high, max === min ? 1 : clamp01((value - min) / (max - min)));
}

/** The logistic function, which the length of an arrow follows by default. */
function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/** How a field of arrows is made. */
export interface ArrowVectorFieldOptions extends FieldColorOptions, FieldRangeOptions {
  /** The length an arrow is drawn at for a vector of a length: `0.45 * sigmoid(length)` by default, so long vectors do not cover the field. */
  readonly lengthFunc?: (length: number) => number;
  /** The opacity of the arrows: 1 by default. */
  readonly opacity?: number;
  /** What each arrow is made with. */
  readonly vectorConfig?: ArrowOptions;
}

/**
 * Arrows on a grid that show a function from a point to a vector, as Manim's
 * ArrowVectorField. Each arrow starts at its point; its length follows `lengthFunc`, and its
 * paint mixes two paints by the length of the vector.
 *
 * @example
 * const swirl = new ArrowVectorField(([x, y]) => [-y, x, 0], { xRange: [-3, 3, 1], yRange: [-2, 2, 1] });
 * stage.play(create(swirl));
 *
 * @throws Error when a range is not a start, an end and a step above 0, the grid has more than
 * {@link MAX_FIELD_SAMPLES} points, or the function gives a vector that is not finite.
 */
export class ArrowVectorField extends VGroup {
  /** The function of the field. */
  func: FieldFunction;
  /** The length an arrow is drawn at for a vector of a length. */
  lengthFunc: (length: number) => number;
  /** How the arrows are colored. */
  colorOptions: FieldColorOptions;
  /** What each arrow is made with. */
  vectorConfig: ArrowOptions;

  constructor(func: FieldFunction, options: ArrowVectorFieldOptions = {}) {
    super();
    this.func = func;
    this.lengthFunc = options.lengthFunc ?? ((length) => 0.45 * sigmoid(length));
    this.colorOptions = options;
    this.vectorConfig = options.vectorConfig ?? {};
    const arrows = gridOf(options).points.map((point) => this.getVector(point));
    this.add(...arrows);
    if (options.opacity !== undefined) this.setOpacity(options.opacity);
  }

  /**
   * The arrow of the field at a point, colored and sized as the field's.
   *
   * @throws Error when the function gives a vector that is not finite there.
   */
  getVector(point: Vec3): Vector {
    const value = valueAt(this.func, point);
    const length = norm(value);
    const drawn = length > 0 ? scale(value, this.lengthFunc(length) / length) : value;
    const arrow = new Vector(drawn, { color: paintFor(this.colorOptions, schemeOf(this.colorOptions, value)), ...this.vectorConfig });
    return arrow.shift(point);
  }

  /**
   * Move the field onto axes: every point is taken as coordinates and put where the axes show
   * them. The function is not changed: it is given in coordinates.
   *
   * @example
   * field.fitToCoordinateSystem(axes);
   */
  fitToCoordinateSystem(axes: Axes): this {
    return this.applyFunction((point) => axes.c2p(point[0], point[1], point[2]));
  }
}

/**
 * A line that follows a field, with the time it took to travel it. {@link StreamLines} makes them.
 *
 * @example
 * const first = new StreamLines(([x, y]) => [-y, x, 0]).getStreamLines()[0];
 * first?.duration; // the time it was integrated over
 */
export class StreamLine extends VMobject {
  /** The time the line was integrated over, in the units of the field: what `streamLinesFlow` paces it by. */
  duration = 0;
}

/** How stream lines are made. */
export interface StreamLinesOptions extends FieldColorOptions, FieldRangeOptions {
  /** How far each start point is moved from its place on the grid, at most: half the step of y by default. */
  readonly noiseFactor?: number;
  /** The number of start points on each place of the grid: 1 by default. */
  readonly nRepeats?: number;
  /** The step of the integration: 0.05 by default. */
  readonly dt?: number;
  /** The time a line is integrated over: 3 by default. */
  readonly virtualTime?: number;
  /** The most points a line is drawn through: 100 by default. */
  readonly maxAnchorsPerLine?: number;
  /** How far past the ranges a line may go before it stops: 3 by default. */
  readonly padding?: number;
  /** The width of the stroke of the lines: 1 by default. */
  readonly strokeWidth?: number;
  /** The opacity of the lines: 1 by default. */
  readonly opacity?: number;
  /** The seed of the jitter of the start points: 0 by default. */
  readonly seed?: number;
}

/**
 * A generator of numbers from 0 to 1 from a seed: mulberry32. The same seed gives the same numbers.
 *
 * @example
 * const random = seededRandom(7);
 * random(); // the same number on every machine
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lines that follow a field, as Manim's StreamLines. Each starts at a place of a grid moved by
 * a seeded jitter and is integrated with a fixed step by the fourth-order method of Runge and
 * Kutta, until its time is spent, it leaves the ranges by more than the padding, or it stops.
 * A line is painted by the mean of the color scheme along it, its magnitude by default.
 *
 * @example
 * const flow = new StreamLines(([x, y]) => [y, -x, 0], { xRange: [-3, 3, 1], yRange: [-2, 2, 1], strokeWidth: 2 });
 * stage.add(flow);
 * stage.play(streamLinesFlow(flow, { runTime: 4 }));
 *
 * @throws Error as {@link ArrowVectorField} does, and when `dt`, `virtualTime` or `nRepeats` is
 * not above 0.
 */
export class StreamLines extends VGroup {
  /** The function of the field. */
  func: FieldFunction;
  /** The time a line is integrated over. */
  virtualTime: number;

  constructor(func: FieldFunction, options: StreamLinesOptions = {}) {
    super();
    this.func = func;
    const dt = options.dt ?? 0.05;
    const virtualTime = options.virtualTime ?? 3;
    const repeats = options.nRepeats ?? 1;
    if (!(dt > 0) || !(virtualTime > 0)) throw new Error(`dt and virtualTime of stream lines are above 0, and they are ${dt} and ${virtualTime}.`);
    if (!Number.isInteger(repeats) || repeats < 1) throw new Error(`nRepeats is ${repeats}: give a whole number of 1 or more.`);
    this.virtualTime = virtualTime;
    const { points: grid, steps } = gridOf(options);
    if (grid.length * repeats > MAX_FIELD_SAMPLES) throw new Error(`The stream lines would be ${grid.length * repeats}, more than ${MAX_FIELD_SAMPLES}: give larger steps.`);
    const noise = options.noiseFactor ?? steps[1] / 2;
    const random = seededRandom(options.seed ?? 0);
    const xs = grid.map((p) => p[0]);
    const ys = grid.map((p) => p[1]);
    const zs = grid.map((p) => p[2]);
    const padding = options.padding ?? 3;
    const low: Vec3 = [Math.min(...xs) - padding, Math.min(...ys) - padding, Math.min(...zs) - (steps[2] > 0 ? padding : 0)];
    const high: Vec3 = [Math.max(...xs) + padding, Math.max(...ys) + padding, Math.max(...zs) + (steps[2] > 0 ? padding : 0)];
    const outside = (p: Vec3): boolean => p.some((value, at) => value < (low[at] as number) || value > (high[at] as number));
    const maxSteps = Math.ceil(virtualTime / dt);
    const maxAnchors = Math.max(2, options.maxAnchorsPerLine ?? 100);
    const lines: StreamLine[] = [];
    for (let repeat = 0; repeat < repeats; repeat += 1) {
      for (const place of grid) {
        const jitter: Vec3 = [(random() - 0.5) * noise, (random() - 0.5) * noise, steps[2] > 0 ? (random() - 0.5) * noise : 0];
        const line = this.integrate(add(place, jitter), dt, maxSteps, outside, maxAnchors, options);
        if (line) lines.push(line);
      }
    }
    this.add(...lines);
  }

  private integrate(
    start: Vec3,
    dt: number,
    maxSteps: number,
    outside: (p: Vec3) => boolean,
    maxAnchors: number,
    options: StreamLinesOptions,
  ): StreamLine | null {
    const at = (p: Vec3): Vec3 => valueAt(this.func, p);
    const points: Vec3[] = [start];
    let total = schemeOf(options, at(start));
    for (let step = 0; step < maxSteps; step += 1) {
      const p = points[points.length - 1] as Vec3;
      const k1 = at(p);
      const k2 = at(add(p, scale(k1, dt / 2)));
      const k3 = at(add(p, scale(k2, dt / 2)));
      const k4 = at(add(p, scale(k3, dt)));
      const move = scale(add(k1, scale(k2, 2), scale(k3, 2), k4), dt / 6);
      // A line that has stopped, at a point where the field is zero, ends there.
      if (norm(move) < 1e-9) break;
      const next = add(p, move);
      if (outside(next)) break;
      points.push(next);
      total += schemeOf(options, at(next));
    }
    if (points.length < 2) return null;
    const every = Math.max(1, Math.ceil(points.length / maxAnchors));
    const anchors = points.filter((_, index) => index % every === 0 || index === points.length - 1);
    const line = new StreamLine({ strokeWidth: options.strokeWidth ?? 1, strokeOpacity: options.opacity ?? 1 });
    line.setPoints(smoothPath(anchors));
    line.strokePaint = paintFor(options, total / points.length);
    line.duration = (points.length - 1) * dt;
    return line;
  }

  /** The lines, in the order they were made. */
  getStreamLines(): StreamLine[] {
    return this.submobjects.filter((mobject): mobject is StreamLine => mobject instanceof StreamLine);
  }
}

/** How the flow along stream lines is shown. */
export interface StreamLinesFlowOptions extends AnimationOptions {
  /** How many times faster than the field the flow goes: 1 by default. */
  readonly flowSpeed?: number;
  /** The length of the part of a line that is shown, as a share of the line: 0.3 by default. */
  readonly timeWidth?: number;
}

/** The shortest time one pass along a line may take, in seconds, so that nothing flashes more than three times a second (WCAG 2.3.1). */
export const MIN_FLOW_PERIOD = 1 / 3;

/**
 * The animation behind {@link streamLinesFlow}.
 *
 * @example
 * stage.play(new StreamLinesFlow(lines, { runTime: 4 }));
 */
export class StreamLinesFlow extends Animation {
  private readonly flowSpeed: number;
  private readonly timeWidth: number;
  private lines: Array<{ live: StreamLine; start: StreamLine; period: number; phase: number }> = [];

  constructor(lines: StreamLines, options: StreamLinesFlowOptions = {}) {
    super(lines, { rateFunc: linear, runTime: 3, ...options });
    this.flowSpeed = options.flowSpeed ?? 1;
    this.timeWidth = options.timeWidth ?? 0.3;
    if (!(this.flowSpeed > 0)) throw new Error(`flowSpeed is ${this.flowSpeed}: give a speed above 0.`);
    if (!(this.timeWidth > 0 && this.timeWidth <= 1)) throw new Error(`timeWidth is ${this.timeWidth}: give a share of a line above 0 and at most 1.`);
    for (const line of lines.getStreamLines()) {
      if (line.duration / this.flowSpeed < MIN_FLOW_PERIOD) {
        throw new Error(
          `A stream line would be passed in ${line.duration / this.flowSpeed} seconds, under ${MIN_FLOW_PERIOD.toFixed(2)}: lower flowSpeed or raise virtualTime, so that nothing flashes more than three times a second.`,
        );
      }
    }
  }

  override setup(stage: StageLike): void {
    stage.add(this.mobject);
  }

  override begin(): void {
    super.begin();
    const starting = this.starting as Mobject;
    const live = this.mobject.getFamily();
    const start = starting.getFamily();
    this.lines = [];
    live.forEach((member, at) => {
      const from = start[at];
      if (!(member instanceof StreamLine) || !(from instanceof StreamLine)) return;
      // The phases are spread by the golden ratio, so lines do not pass in step, with no random number.
      const phase = (this.lines.length * 0.6180339887498949) % 1;
      this.lines.push({ live: member, start: from, period: member.duration / this.flowSpeed, phase });
    });
    this.interpolate(0);
  }

  override interpolate(alpha: number): void {
    if (!this.starting) throw new Error("The animation has not begun: play it on a stage.");
    const time = this.rateFunc(clamp01(alpha)) * this.runTime;
    for (const { live, start, period, phase } of this.lines) {
      const progress = (time / period + phase) % 1;
      const upper = progress * (1 + this.timeWidth);
      live.pointwiseBecomePartial(start, clamp01(upper - this.timeWidth), clamp01(upper));
    }
  }

  override finish(): void {
    super.finish();
    // The lines are whole again after the flow.
    for (const { live, start } of this.lines) live.points = start.points;
  }
}

/**
 * Show the flow along stream lines: a part of each line travels along it at the speed of the
 * field, again and again, each line at its own phase. The frame at a moment depends only on
 * the progress of the animation, and the lines are whole when it ends.
 *
 * @example
 * stage.play(streamLinesFlow(lines, { runTime: 5, flowSpeed: 1.5 }));
 *
 * @throws Error when a pass along a line would take less than {@link MIN_FLOW_PERIOD} seconds,
 * or `flowSpeed` or `timeWidth` is out of range.
 */
export function streamLinesFlow(lines: StreamLines, options: StreamLinesFlowOptions = {}): Animation {
  return new StreamLinesFlow(lines, options);
}
