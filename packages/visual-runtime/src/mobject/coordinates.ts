// Coordinate systems: a number line, axes in the plane and in space, a grid plane, the complex
// plane and the polar plane, as Manim's. A number line is a path whose two ends carry the
// mapping from numbers to points, so an axis that is moved, turned or sheared maps numbers to
// its new place with no state of its own beside its points. The scale between a number and its
// share of the line is a scale of `d3-scale`, linear or logarithmic, which also gives the ticks
// of a line whose step is not given. Everything an axes draws for a graph (lines to a point,
// areas, Riemann sums, secants) is made in coordinates and placed with `c2p`, so it follows the
// axes wherever they are.
import { scaleLinear, scaleLog } from "d3-scale";

import { measureText } from "../environment.ts";
import { type Points, curveCount, subpaths, withCurveCount } from "../math/bezier.ts";
import {
  DL,
  DOWN,
  DR,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  LEFT,
  MED_SMALL_BUFF,
  ORIGIN,
  OUT,
  PI,
  RIGHT,
  SMALL_BUFF,
  TAU,
  UP,
  UR,
  type Vec3,
  add,
  distance,
  dot,
  lerp,
  neg,
  normalize,
  scale as scaleVec,
  sub,
} from "../math/vec.ts";
import { ACCENT, BACKGROUND, BLUE, FOREGROUND, GRAY, MUTED, ORANGE, type Paint, TEAL, VERMILION, YELLOW, mixPaint } from "../paint.ts";
import { ImplicitFunction, type ImplicitFunctionOptions, ParametricFunction, type ParametricFunctionOptions, type SampleRange } from "./functions.ts";
import { Arrow, type ArrowOptions, Circle, DashedLine, Dot, Line, type LineOptions, Polygon, RegularPolygon } from "./geometry.ts";
import { Group, Mobject } from "./mobject.ts";
import { type Complex, DecimalNumber, type DecimalNumberOptions, MINUS_SIGN, formatNumber } from "./numbers.ts";
import { Text, type TextOptions } from "./text.ts";
import { type StyleOptions, VGroup, VMobject } from "./vmobject.ts";

/** The most ticks one number line may have, so that a step given by mistake does not hang a page. */
export const MAX_TICKS = 1000;

/** The size of the numbers of an axis that names none, as in Manim. */
export const AXIS_FONT_SIZE = 36;

/** A range of an axis: its start, its end, and the step between two ticks. Without a step, the ticks come from `d3-scale`. */
export type AxisRange = readonly [number, number] | readonly [number, number, number];

/** How the numbers of a line are spread: evenly, or evenly in their logarithm. */
export type AxisScaling = "linear" | "log";

/** Labels of an axis given by the number they stand at. */
export type AxisLabels = Readonly<Record<number, string | Mobject>>;

/** A number with no noise of floating point in its last digits, so that a tick at 0.3 is 0.3. */
function clean(value: number): number {
  return Math.abs(value) < 1e-12 ? 0 : Number(value.toPrecision(12));
}

/** The digits after the point a step needs: 0 for 1, 1 for 0.5, 2 for 0.25. */
export function decimalPlacesOf(step: number): number {
  for (let places = 0; places < 10; places += 1) {
    const shifted = Math.abs(step) * 10 ** places;
    if (Math.abs(Math.round(shifted) - shifted) < 1e-6 * Math.max(1, shifted)) return places;
  }
  return 10;
}

const SUPERSCRIPTS: Readonly<Record<string, string>> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
};

/** A whole number written in superscript characters: `superscript(-3)` is `"⁻³"`. */
function superscript(whole: number): string {
  return [...String(whole)].map((character) => SUPERSCRIPTS[character] ?? character).join("");
}

/** The function of a scale of `d3-scale` that the engine uses: a number to its share of a line, and back. */
interface ShareScale {
  (value: number): number;
  invert(share: number): number;
  ticks(count?: number): number[];
}

/** How a tip at the end of an axis is drawn: a filled triangle that starts at the end and points on. */
function axisTip(end: Vec3, direction: Vec3, length: number, width: number, paint: Paint): VMobject {
  const side: Vec3 = [-direction[1], direction[0], 0];
  const point = add(end, scaleVec(direction, length));
  return new VMobject({ fillColor: paint, fillOpacity: 1, strokeColor: paint, strokeWidth: 0 }).setPointsAsCorners([
    point,
    add(end, scaleVec(side, width / 2)),
    sub(end, scaleVec(side, width / 2)),
    point,
  ]);
}

/** Move an object back inside the frame when it leaves it, keeping a gap. */
function shiftOntoScreen(mobject: Mobject, buff = MED_SMALL_BUFF): Mobject {
  const { min, max } = mobject.getBoundingBox();
  const limits = [FRAME_WIDTH / 2 - buff, FRAME_HEIGHT / 2 - buff] as const;
  const by: [number, number, number] = [0, 0, 0];
  for (const at of [0, 1] as const) {
    if (max[at] > limits[at]) by[at] = limits[at] - max[at];
    else if (min[at] < -limits[at]) by[at] = -limits[at] - min[at];
  }
  return by[0] === 0 && by[1] === 0 ? mobject : mobject.shift(by);
}

/** The solution of a small system of linear equations, or null when it has none. */
function solve(matrix: readonly (readonly number[])[], rhs: readonly number[]): number[] | null {
  const n = rhs.length;
  const rows = matrix.map((row, at) => [...row, rhs[at] as number]);
  const size = Math.max(1e-300, ...matrix.flat().map(Math.abs));
  for (let column = 0; column < n; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < n; row += 1) {
      if (Math.abs((rows[row] as number[])[column] as number) > Math.abs((rows[pivot] as number[])[column] as number)) pivot = row;
    }
    const top = rows[pivot] as number[];
    if (Math.abs(top[column] as number) < 1e-12 * size) return null;
    rows[pivot] = rows[column] as number[];
    rows[column] = top;
    for (let row = 0; row < n; row += 1) {
      if (row === column) continue;
      const current = rows[row] as number[];
      const factor = (current[column] as number) / (top[column] as number);
      rows[row] = current.map((value, at) => value - factor * (top[at] as number));
    }
  }
  return rows.map((row, at) => (row[n] as number) / (row[at] as number));
}

// ----- The number line -----

/** How a number line is made. */
export interface NumberLineOptions extends StyleOptions {
  /** The start, the end and the step of the ticks: `[-7, 7, 1]` by default. A log line takes the step in powers of its base. */
  readonly xRange?: AxisRange;
  /** The length of the line in scene units. Without it, the length is the range times `unitSize`. */
  readonly length?: number;
  /** The scene units for one unit of the range, or for one power of the base on a log line: 1 by default. */
  readonly unitSize?: number;
  /** Draw ticks: true by default. */
  readonly includeTicks?: boolean;
  /** Half the length of a tick, in scene units: 0.1 by default. */
  readonly tickSize?: number;
  /** Numbers whose ticks are longer. */
  readonly numbersWithElongatedTicks?: readonly number[];
  /** How much longer those ticks are: 2 by default. */
  readonly longerTickMultiple?: number;
  /** Leave out the tick at 0. */
  readonly excludeOriginTick?: boolean;
  /** Turn the line by this angle, in radians, about its center. */
  readonly rotation?: number;
  /** Draw a tip past the end of the line. */
  readonly includeTip?: boolean;
  /** The length of the tip: 0.35 by default. */
  readonly tipLength?: number;
  /** The width of the base of the tip: 0.35 by default. */
  readonly tipWidth?: number;
  /** Write the numbers of the ticks. */
  readonly includeNumbers?: boolean;
  /** The size of the numbers: 36 by default. */
  readonly fontSize?: number;
  /** The side of the line the numbers are on: `DOWN` by default. */
  readonly labelDirection?: Vec3;
  /** The gap between the line and its numbers: 0.25 by default. */
  readonly lineToNumberBuff?: number;
  /** How the numbers are written: the decimal places of the step by default. */
  readonly decimalNumberConfig?: DecimalNumberOptions;
  /** Numbers that are not written. */
  readonly numbersToExclude?: readonly number[];
  /** Numbers that are written, in place of those of the ticks. */
  readonly numbersToInclude?: readonly number[];
  /** `linear` by default, or `log` for a logarithmic line. */
  readonly scaling?: AxisScaling;
  /** The base of a log line: 10 by default. */
  readonly base?: number;
  /** The paint of the numbers: `MUTED` by default. */
  readonly numberColor?: Paint;
}

/** What `addNumbers` accepts besides the numbers. */
export interface AddNumbersOptions extends DecimalNumberOptions {
  /** Numbers that are not written, in place of the line's `numbersToExclude`. */
  readonly excluding?: readonly number[];
}

/**
 * A line of numbers with ticks, as Manim's NumberLine. Its own path is the line from the start
 * of its range to the end, and its inner objects are the ticks, the tip and the numbers.
 *
 * @example
 * const line = new NumberLine({ xRange: [-2, 2, 0.5], length: 8, includeNumbers: true });
 * line.n2p(1); // [2, 0, 0]
 * line.p2n([-4, 0, 0]); // -2
 * new NumberLine({ xRange: [1, 1000], scaling: "log", includeNumbers: true }); // ticks 1, 2, ... 1000, numbers 10⁰ to 10³
 *
 * @throws Error when the range is not a start below an end, the step is not above 0, the length
 * is not above 0, a log line has a range that reaches 0 or a base not above 1, or the ticks
 * would be more than {@link MAX_TICKS}.
 */
export class NumberLine extends VMobject {
  /** The start of the range. */
  xMin: number;
  /** The end of the range. */
  xMax: number;
  /** The step of the ticks, or null when `d3-scale` chooses them. In powers of the base on a log line. */
  xStep: number | null;
  /** How the numbers are spread. */
  scaling: AxisScaling;
  /** The base of a log line. */
  base: number;
  /** The scene units for one unit, or for one power of the base, when the line was made. */
  unitSize: number;
  /** Half the length of a tick. */
  tickSize: number;
  /** Numbers whose ticks are longer. */
  numbersWithElongatedTicks: readonly number[];
  /** How much longer those ticks are. */
  longerTickMultiple: number;
  /** True when the tick at 0 is left out. */
  excludeOriginTick: boolean;
  /** The size of the numbers. */
  fontSize: number;
  /** The side of the line the numbers are on. */
  labelDirection: Vec3;
  /** The gap between the line and its numbers. */
  lineToNumberBuff: number;
  /** How the numbers are written. */
  decimalNumberConfig: DecimalNumberOptions;
  /** Numbers that are not written. */
  numbersToExclude: readonly number[];
  /** The paint of the numbers. */
  numberColor: Paint;
  /** The ticks, one line each. */
  ticks: VGroup;
  /** The tip past the end, or null. */
  tip: VMobject | null = null;
  /** The numbers written along the line. */
  numbers: VGroup;

  constructor(options: NumberLineOptions = {}) {
    super({ color: MUTED, strokeWidth: 2, ...options });
    const [min, max, step] = options.xRange ?? [-7, 7, 1];
    if (!Number.isFinite(min) || !Number.isFinite(max) || !(max > min)) {
      throw new Error(`The range of a number line goes from a start to a greater end, and this one is [${min}, ${max}]: give [start, end] or [start, end, step].`);
    }
    if (step !== undefined && !(step > 0 && Number.isFinite(step))) {
      throw new Error(`The step of a number line is above 0, and this one is ${step}: give a positive step, or leave it out for ticks chosen by d3-scale.`);
    }
    this.xMin = min;
    this.xMax = max;
    this.xStep = step ?? null;
    this.scaling = options.scaling ?? "linear";
    this.base = options.base ?? 10;
    if (this.scaling === "log") {
      if (!(min > 0)) throw new Error(`A log number line holds numbers above 0, and its range is [${min}, ${max}]: start the range above 0, at 1 or 0.01 for instance.`);
      if (!(this.base > 1) || !Number.isFinite(this.base)) throw new Error(`The base of a log number line is above 1, and this one is ${this.base}.`);
    }
    const span = this.scaling === "log" ? Math.log(max / min) / Math.log(this.base) : max - min;
    const length = options.length ?? span * (options.unitSize ?? 1);
    if (!(length > 0) || !Number.isFinite(length)) {
      throw new Error(`The length of a number line is above 0, and this one is ${length}: give a positive length or unitSize.`);
    }
    this.unitSize = length / span;
    this.tickSize = options.tickSize ?? 0.1;
    this.numbersWithElongatedTicks = options.numbersWithElongatedTicks ?? [];
    this.longerTickMultiple = options.longerTickMultiple ?? 2;
    this.excludeOriginTick = options.excludeOriginTick ?? false;
    this.fontSize = options.fontSize ?? AXIS_FONT_SIZE;
    this.labelDirection = options.labelDirection ?? DOWN;
    this.lineToNumberBuff = options.lineToNumberBuff ?? MED_SMALL_BUFF;
    this.decimalNumberConfig = options.decimalNumberConfig ?? {};
    this.numbersToExclude = options.numbersToExclude ?? [];
    this.numberColor = options.numberColor ?? MUTED;
    this.setPointsAsCorners([
      [-length / 2, 0, 0],
      [length / 2, 0, 0],
    ]);
    if (options.includeTip) {
      const tipLength = options.tipLength ?? 0.35;
      this.tip = axisTip(this.getEnd(), RIGHT, tipLength, options.tipWidth ?? tipLength, this.strokePaint);
      this.add(this.tip);
    }
    this.ticks = new VGroup();
    if (options.includeTicks ?? true) this.ticks = this.makeTicks();
    this.add(this.ticks);
    if (options.rotation) this.rotate(options.rotation, { aboutPoint: ORIGIN });
    this.numbers = new VGroup();
    this.add(this.numbers);
    if (options.includeNumbers || options.numbersToInclude !== undefined) this.addNumbers(options.numbersToInclude);
  }

  // ----- The mapping -----

  /** The scale of `d3-scale` from a number to its share of the line, 0 at the start and 1 at the end. */
  getScale(): ShareScale {
    return this.scaling === "log"
      ? scaleLog().base(this.base).domain([this.xMin, this.xMax]).range([0, 1])
      : scaleLinear().domain([this.xMin, this.xMax]).range([0, 1]);
  }

  /**
   * The share of the line at a number: 0 at the start of the range, 1 at its end, and beyond
   * for a number outside it.
   *
   * @throws Error when the number is not finite, or not above 0 on a log line.
   */
  numberToProportion(number: number): number {
    if (!Number.isFinite(number)) throw new Error(`A number line places finite numbers, and this one is ${number}.`);
    if (this.scaling === "log" && !(number > 0)) {
      throw new Error(`A log number line places numbers above 0, and this one is ${number}: leave it out, or use a linear axis.`);
    }
    return this.getScale()(number);
  }

  /** The number at a share of the line. */
  proportionToNumber(proportion: number): number {
    return this.getScale().invert(proportion);
  }

  /**
   * The point of a number on the line, wherever the line is now.
   *
   * @throws Error as {@link NumberLine.numberToProportion} does.
   */
  numberToPoint(number: number): Vec3 {
    return lerp(this.getStart(), this.getEnd(), this.numberToProportion(number));
  }

  /** Short for {@link NumberLine.numberToPoint}. */
  n2p(number: number): Vec3 {
    return this.numberToPoint(number);
  }

  /** The number of the point of the line nearest to a point. */
  pointToNumber(point: Vec3): number {
    const start = this.getStart();
    const along = sub(this.getEnd(), start);
    const squared = dot(along, along);
    if (squared < 1e-18) throw new Error("The number line has no length, so a point has no number on it: undo the scaling that shrank it.");
    return this.proportionToNumber(dot(sub(point, start), along) / squared);
  }

  /** Short for {@link NumberLine.pointToNumber}. */
  p2n(point: Vec3): number {
    return this.pointToNumber(point);
  }

  /**
   * The number where the line meets the other axes of a coordinate system: 0 when the range
   * holds it, else the end nearest to 0, and the start on a log line.
   */
  getOriginValue(): number {
    if (this.scaling === "log") return this.xMin;
    if (this.xMin <= 0 && this.xMax >= 0) return 0;
    return this.xMin > 0 ? this.xMin : this.xMax;
  }

  /** The length of the line, from the start of its range to its end. */
  getLength(): number {
    return distance(this.getStart(), this.getEnd());
  }

  /** The direction of the line, of length 1. */
  getUnitVector(): Vec3 {
    return normalize(sub(this.getEnd(), this.getStart()), RIGHT);
  }

  /** The scene units for one unit of the range now, or for one power of the base on a log line. */
  getUnitSize(): number {
    const span = this.scaling === "log" ? Math.log(this.xMax / this.xMin) / Math.log(this.base) : this.xMax - this.xMin;
    return this.getLength() / span;
  }

  // ----- Ticks and numbers -----

  /**
   * The numbers of the ticks. With a step they start at 0 when the range holds it, as in Manim,
   * and else at the start; without one they are the ticks of `d3-scale`.
   *
   * @throws Error when there would be more than {@link MAX_TICKS} ticks.
   */
  getTickRange(): number[] {
    const step = this.xStep;
    if (step === null) {
      const ticks = this.scaling === "log" ? this.getScale().ticks() : this.getScale().ticks(Math.max(2, Math.round(this.getLength())));
      return ticks.map(clean);
    }
    const log = this.scaling === "log";
    const low = log ? Math.log(this.xMin) / Math.log(this.base) : this.xMin;
    const high = log ? Math.log(this.xMax) / Math.log(this.base) : this.xMax;
    const count = (high - low) / step + 1;
    if (count > MAX_TICKS) {
      throw new Error(`The range [${this.xMin}, ${this.xMax}] with the step ${step} asks for ${Math.floor(count)} ticks, more than ${MAX_TICKS}: give a larger step.`);
    }
    const eps = step * 1e-6;
    const values: number[] = [];
    if (low > 0 || high < 0 || log) {
      for (let k = 0; low + k * step <= high + eps; k += 1) values.push(low + k * step);
    } else {
      for (let k = 0; k * step <= high + eps; k += 1) values.push(k * step);
      for (let k = 1; -k * step >= low - eps; k += 1) values.push(-k * step);
      values.sort((a, b) => a - b);
    }
    return values.map((value) => clean(log ? this.base ** value : value));
  }

  /** The distance between two ticks: the step, or the step `d3-scale` chose. One power of the base on a log line without a step. */
  getTickStep(): number {
    if (this.xStep !== null) return this.xStep;
    if (this.scaling === "log") return 1;
    const ticks = this.getTickRange();
    return ticks.length > 1 ? (ticks[1] as number) - (ticks[0] as number) : this.xMax - this.xMin;
  }

  /** The tick at a number: a short line across the line. */
  getTick(number: number, size = this.tickSize): Line {
    const across = scaleVec(normalize([-this.getUnitVector()[1], this.getUnitVector()[0], 0], UP), size);
    const at = this.n2p(number);
    return new Line(sub(at, across), add(at, across), { color: this.strokePaint, strokeWidth: this.strokeWidth });
  }

  private makeTicks(): VGroup {
    const elongated = (x: number): boolean => this.numbersWithElongatedTicks.some((value) => Math.abs(value - x) < 1e-9);
    const ticks = this.getTickRange()
      .filter((x) => !(this.excludeOriginTick && Math.abs(x) < 1e-12))
      .map((x) => this.getTick(x, this.tickSize * (elongated(x) ? this.longerTickMultiple : 1)));
    return new VGroup(...ticks);
  }

  /** The numbers written by default: those of the ticks, and only the powers of the base on a log line. */
  private defaultNumbers(): number[] {
    const ticks = this.getTickRange();
    if (this.scaling !== "log") return ticks;
    return ticks.filter((x) => {
      const exponent = Math.log(x) / Math.log(this.base);
      return Math.abs(exponent - Math.round(exponent)) < 1e-9;
    });
  }

  /**
   * The object that writes a number beside the line: a {@link DecimalNumber}, or on a log line a
   * text such as `10³` for a power of the base.
   */
  getNumberMobject(number: number, options: DecimalNumberOptions = {}): Mobject {
    const fontSize = options.fontSize ?? this.decimalNumberConfig.fontSize ?? this.fontSize;
    const color = options.color ?? this.decimalNumberConfig.color ?? this.numberColor;
    let label: Mobject;
    const exponent = this.scaling === "log" ? Math.log(number) / Math.log(this.base) : Number.NaN;
    if (Number.isFinite(exponent) && Math.abs(exponent - Math.round(exponent)) < 1e-9) {
      const base = this.base === Math.E ? "e" : formatNumber(this.base, { numDecimalPlaces: decimalPlacesOf(this.base), groupWithCommas: false });
      label = new Text(`${base}${superscript(Math.round(exponent))}`, { fontSize, color });
    } else {
      const places = this.scaling === "log" ? decimalPlacesOf(number) : decimalPlacesOf(this.getTickStep());
      label = new DecimalNumber(number, { numDecimalPlaces: Math.min(places, 6), ...this.decimalNumberConfig, ...options, fontSize, color });
    }
    label.nextTo(this.n2p(number), this.labelDirection, { buff: this.lineToNumberBuff });
    // A minus sign does not push the digits off their tick: they stay centered on it.
    if (number < 0 && label instanceof DecimalNumber && this.labelDirection[0] === 0) {
      const minus = measureText(MINUS_SIGN, label.font) * (fontSize / 100);
      label.shift(scaleVec(LEFT, minus / 2));
    }
    return label;
  }

  /**
   * Write numbers along the line, in place of those written before: the numbers of the ticks
   * by default.
   *
   * @example
   * new NumberLine({ xRange: [0, 10, 1] }).addNumbers([0, 5, 10]);
   */
  addNumbers(xValues?: readonly number[], options: AddNumbersOptions = {}): this {
    const excluding = options.excluding ?? this.numbersToExclude;
    const { excluding: _, ...format } = options;
    const values = (xValues ?? this.defaultNumbers()).filter((x) => !excluding.some((value) => Math.abs(value - x) < 1e-9));
    return this.setNumbers(new VGroup(...values.map((x) => this.getNumberMobject(x, format))));
  }

  /**
   * Write labels of one's own at numbers of the line, in place of the numbers written before.
   *
   * @example
   * new NumberLine({ xRange: [0, 4, 1] }).addLabels({ 1: "one", 3: "three" });
   */
  addLabels(labels: AxisLabels, options: TextOptions = {}): this {
    const entries = Object.entries(labels).sort(([a], [b]) => Number(a) - Number(b));
    const made = entries.map(([at, given]) => {
      const label = typeof given === "string" ? new Text(given, { fontSize: this.fontSize, color: this.numberColor, ...options }) : given;
      return label.nextTo(this.n2p(Number(at)), this.labelDirection, { buff: this.lineToNumberBuff });
    });
    return this.setNumbers(new VGroup(...made));
  }

  private setNumbers(numbers: VGroup): this {
    this.remove(this.numbers);
    this.numbers = numbers;
    return this.add(numbers);
  }
}

/**
 * The line from 0 to 1, ten units long, with a tick every tenth.
 *
 * @example
 * const unit = new UnitInterval({ includeNumbers: true });
 * unit.n2p(0.5); // its center
 */
export class UnitInterval extends NumberLine {
  constructor(options: Omit<NumberLineOptions, "xRange"> = {}) {
    super({ unitSize: 10, numbersWithElongatedTicks: [0, 1], decimalNumberConfig: { numDecimalPlaces: 1 }, ...options, xRange: [0, 1, 0.1] });
  }
}

// ----- Axes -----

/** How a set of axes is made. */
export interface AxesOptions {
  /** The range of x: `[-7, 7, 1]` by default. */
  readonly xRange?: AxisRange;
  /** The range of y: `[-4, 4, 1]` by default. */
  readonly yRange?: AxisRange;
  /** The length of the x axis: 12 by default, or null for one scene unit for each unit. */
  readonly xLength?: number | null;
  /** The length of the y axis: 6 by default, or null for one scene unit for each unit. */
  readonly yLength?: number | null;
  /** What every axis is made with. */
  readonly axisConfig?: NumberLineOptions;
  /** What the x axis is made with, over `axisConfig`. */
  readonly xAxisConfig?: NumberLineOptions;
  /** What the y axis is made with, over `axisConfig`. */
  readonly yAxisConfig?: NumberLineOptions;
  /** Draw a tip at the end of each axis: true by default. */
  readonly tips?: boolean;
}

/** How a graph is plotted over axes. */
export interface PlotOptions extends Omit<ParametricFunctionOptions, "tRange" | "scaling"> {
  /** The start, the end and the step of x: the range of the x axis, with a tenth of its step, by default. */
  readonly xRange?: SampleRange;
}

/** How a line from an axis to a point is drawn. */
export interface AxisLineOptions extends LineOptions {
  /** The kind of line: `DashedLine` by default, or `Line`. */
  readonly lineFunc?: new (start: Vec3, end: Vec3, options?: LineOptions) => Line;
}

/** How a label is placed next to something. */
export interface LabelPlacement {
  /** The side or corner of the thing the label is put at. */
  readonly edge?: Vec3;
  /** The direction from there to the label. */
  readonly direction?: Vec3;
  /** The gap between them. */
  readonly buff?: number;
  /** The size of a label given as characters: 36 by default. */
  readonly fontSize?: number;
}

/** How an area under a graph is drawn. */
export interface AreaOptions extends StyleOptions {
  /** The start and the end of x: the range of the graph by default. */
  readonly xRange?: readonly [number, number];
  /** The opacity of the fill: 0.3 by default. */
  readonly opacity?: number;
  /** The area between the graph and this one, in place of the area down to the x axis. */
  readonly boundedGraph?: VMobject;
  /** The number of samples of the graph along the edge: 200 by default. */
  readonly samples?: number;
}

/** How a Riemann sum is drawn. */
export interface RiemannOptions {
  /** The start and the end of x: the range of the graph by default. */
  readonly xRange?: readonly [number, number];
  /** The width of each rectangle, in units of x: 0.1 by default. */
  readonly dx?: number;
  /** Where the height of a rectangle is sampled: `left` by default, `right` or `center`. */
  readonly inputSampleType?: "left" | "right" | "center";
  readonly strokeWidth?: number;
  /** The paint of the edges: the paint of the fill when `blend` is true, the canvas by default. */
  readonly strokeColor?: Paint;
  readonly fillOpacity?: number;
  /** One paint, or two the rectangles go from and to: `[BLUE, TEAL]` by default. */
  readonly color?: Paint | readonly Paint[];
  /** The paint of a rectangle below the base when `showSignedArea` is true: `VERMILION` by default. */
  readonly negativeColor?: Paint;
  /** Paint a rectangle below the base in `negativeColor`: true by default. */
  readonly showSignedArea?: boolean;
  /** Rectangles between the graph and this one, in place of rectangles down to the x axis. */
  readonly boundedGraph?: VMobject;
  /** Draw the edges in the paint of the fill. */
  readonly blend?: boolean;
  /** A factor on the width, so that two rectangles side by side leave no hairline: 1.001 by default. */
  readonly widthScaleFactor?: number;
}

/** The most rectangles one Riemann sum may have. */
export const MAX_RIEMANN_RECTANGLES = 10_000;

/**
 * The parts of a secant: the run, the rise, their labels and the secant line.
 *
 * @example
 * const secant = axes.getSecantSlopeGroup(1, graph, { dx: 0.5 });
 * secant.secantLine?.getSlope();
 */
export class SecantSlopeGroup extends VGroup {
  /** The line along x, from the first point. */
  dxLine: Line;
  /** The line along y, up or down to the second point. */
  dfLine: Line;
  /** The label of the run, or null. */
  dxLabel: Mobject | null = null;
  /** The label of the rise, or null. */
  dfLabel: Mobject | null = null;
  /** The line through both points, or null. */
  secantLine: Line | null = null;

  /** Made by {@link Axes.getSecantSlopeGroup}. */
  constructor(dxLine: Line, dfLine: Line) {
    super(dxLine, dfLine);
    this.dxLine = dxLine;
    this.dfLine = dfLine;
  }
}

/**
 * A line through points with a dot at each, as `plotLineGraph` makes it.
 *
 * @example
 * const graph = axes.plotLineGraph([0, 1, 2], [1, 3, 2]);
 * stage.play(create(graph.line), fadeIn(graph.vertexDots));
 */
export class LineGraph extends VGroup {
  /** The line through the points. */
  line: VMobject;
  /** The dots at the points: empty when they are not drawn. */
  vertexDots: VGroup;

  /** Made by {@link Axes.plotLineGraph}. */
  constructor(line: VMobject, vertexDots: VGroup) {
    super(line, vertexDots);
    this.line = line;
    this.vertexDots = vertexDots;
  }
}

/** The graph's own range of x: the range it was sampled over, or the x of its ends. */
function rangeOf(axes: Axes, graph: VMobject): [number, number] {
  if (graph instanceof ParametricFunction && graph.underlyingFunction) return [Math.min(graph.tMin, graph.tMax), Math.max(graph.tMin, graph.tMax)];
  const a = axes.p2c(graph.getStart())[0] as number;
  const b = axes.p2c(graph.getEnd())[0] as number;
  return [Math.min(a, b), Math.max(a, b)];
}

/**
 * Two axes in the plane, as Manim's Axes: a coordinate system that maps coordinates to points
 * and plots functions. The axes cross at 0, or at the end of a range nearest to 0, and the
 * middle of the ranges is at the center of the frame.
 *
 * @example
 * const axes = new Axes({ xRange: [-3, 3, 1], yRange: [-1, 9, 1], xLength: 6, yLength: 5 });
 * const parabola = axes.plot((x) => x * x, { color: BLUE });
 * const dot = new Dot({ point: axes.c2p(2, 4), color: ACCENT });
 * stage.play(create(axes), create(parabola));
 */
export class Axes extends VGroup {
  /** The x axis. */
  xAxis: NumberLine;
  /** The y axis. */
  yAxis: NumberLine;

  constructor(options: AxesOptions = {}) {
    super();
    const shared: NumberLineOptions = { includeTip: options.tips ?? true, numbersToExclude: [0], ...options.axisConfig };
    this.xAxis = Axes.createAxis(options.xRange ?? [-7, 7, 1], { ...shared, ...options.xAxisConfig }, options.xLength === undefined ? 12 : options.xLength);
    this.yAxis = Axes.createAxis(
      options.yRange ?? [-4, 4, 1],
      { ...shared, rotation: PI / 2, labelDirection: LEFT, ...options.yAxisConfig },
      options.yLength === undefined ? 6 : options.yLength,
    );
    this.add(this.xAxis, this.yAxis);
    const middle = add(this.xAxis.n2p(this.xAxis.proportionToNumber(0.5)), sub(this.yAxis.n2p(this.yAxis.proportionToNumber(0.5)), this.yAxis.n2p(this.yAxis.getOriginValue())));
    this.shift(neg(middle));
  }

  /** An axis of a range, with its origin at the center of the scene. */
  protected static createAxis(range: AxisRange, config: NumberLineOptions, length: number | null): NumberLine {
    const linear = (config.scaling ?? "linear") === "linear";
    const axis = new NumberLine({ excludeOriginTick: linear, ...config, xRange: range, ...(length === null ? {} : { length }) });
    return axis.shift(neg(axis.n2p(axis.getOriginValue())));
  }

  /** The axes, x first. */
  getAxes(): NumberLine[] {
    return [this.xAxis, this.yAxis];
  }

  /**
   * One axis: 0 for x, 1 for y.
   *
   * @throws Error when there is no axis of that index.
   */
  getAxis(index: number): NumberLine {
    const axis = this.getAxes()[index];
    if (!axis) throw new Error(`The axes have ${this.getAxes().length} axes, so there is no axis ${index}: give 0 for x or 1 for y.`);
    return axis;
  }

  /** The x axis. */
  getXAxis(): NumberLine {
    return this.xAxis;
  }

  /** The y axis. */
  getYAxis(): NumberLine {
    return this.yAxis;
  }

  /** The scene units for one unit of x. */
  getXUnitSize(): number {
    return this.xAxis.getUnitSize();
  }

  /** The scene units for one unit of y. */
  getYUnitSize(): number {
    return this.yAxis.getUnitSize();
  }

  /** The point where the axes cross: the coordinates of {@link NumberLine.getOriginValue}. */
  getOrigin(): Vec3 {
    return this.xAxis.n2p(this.xAxis.getOriginValue());
  }

  /**
   * The point of coordinates, wherever the axes are now. A coordinate left out is the origin's.
   *
   * @example
   * axes.c2p(2, 4);
   *
   * @throws Error when a coordinate is not finite, or more coordinates than axes are given and
   * the extra ones are not 0.
   */
  coordsToPoint(...coords: number[]): Vec3 {
    const axes = this.getAxes();
    if (coords.slice(axes.length).some((extra) => extra !== 0)) {
      throw new Error(`These axes have ${axes.length} axes and take ${axes.length} coordinates, and [${coords.join(", ")}] has more: use ThreeDAxes for a third.`);
    }
    let point = this.getOrigin();
    axes.forEach((axis, at) => {
      const origin = axis.getOriginValue();
      const value = coords[at] ?? origin;
      point = add(point, sub(axis.n2p(value), axis.n2p(origin)));
    });
    return point;
  }

  /** Short for {@link Axes.coordsToPoint}. */
  c2p(...coords: number[]): Vec3 {
    return this.coordsToPoint(...coords);
  }

  /**
   * The coordinates of a point, wherever the axes are now, even after a shear: the point is
   * written as a sum of steps along each axis.
   *
   * @throws Error when two axes point the same way, so that a point has no coordinates.
   */
  pointToCoords(point: Vec3): number[] {
    const axes = this.getAxes();
    const directions = axes.map((axis) => sub(axis.getEnd(), axis.getStart()));
    const offset = sub(point, this.getOrigin());
    const shares = solve(
      directions.map((a) => directions.map((b) => dot(a, b))),
      directions.map((direction) => dot(direction, offset)),
    );
    if (!shares) throw new Error("Two axes point the same way, so a point has no coordinates on them: undo the transformation that folded them.");
    return axes.map((axis, at) => axis.proportionToNumber(axis.numberToProportion(axis.getOriginValue()) + (shares[at] as number)));
  }

  /** Short for {@link Axes.pointToCoords}. */
  p2c(point: Vec3): number[] {
    return this.pointToCoords(point);
  }

  /** The point at a radius and an angle in radians from the x axis. */
  polarToPoint(radius: number, azimuth: number): Vec3 {
    return this.c2p(radius * Math.cos(azimuth), radius * Math.sin(azimuth));
  }

  /** Short for {@link Axes.polarToPoint}. */
  pr2pt(radius: number, azimuth: number): Vec3 {
    return this.polarToPoint(radius, azimuth);
  }

  /** The radius and the angle, from `-PI` to `PI`, of a point. */
  pointToPolar(point: Vec3): [number, number] {
    const [x = 0, y = 0] = this.p2c(point);
    return [Math.hypot(x, y), Math.atan2(y, x)];
  }

  /** Short for {@link Axes.pointToPolar}. */
  pt2pr(point: Vec3): [number, number] {
    return this.pointToPolar(point);
  }

  // ----- Labels -----

  private axisLabel(label: string | Mobject, axis: NumberLine, placement: LabelPlacement, edge: Vec3, direction: Vec3): Mobject {
    const made = typeof label === "string" ? new Text(label, { fontSize: placement.fontSize ?? AXIS_FONT_SIZE, italic: true, color: FOREGROUND }) : label;
    made.nextTo(axis.getCriticalPoint(placement.edge ?? edge), placement.direction ?? direction, { buff: placement.buff ?? SMALL_BUFF });
    return shiftOntoScreen(made);
  }

  /**
   * The label of the x axis, past its end. A label given as characters is italic, as a variable is.
   *
   * @example
   * stage.add(axes.getXAxisLabel("t"));
   */
  getXAxisLabel(label: string | Mobject = "x", placement: LabelPlacement = {}): Mobject {
    return this.axisLabel(label, this.xAxis, placement, UR, UR);
  }

  /** The label of the y axis, past its end. */
  getYAxisLabel(label: string | Mobject = "y", placement: LabelPlacement = {}): Mobject {
    return this.axisLabel(label, this.yAxis, placement, UR, [1, 0.5, 0]);
  }

  /**
   * The labels of the axes, x first.
   *
   * @example
   * stage.add(axes, axes.getAxisLabels("time", "distance"));
   */
  getAxisLabels(xLabel: string | Mobject = "x", yLabel: string | Mobject = "y"): VGroup {
    return new VGroup(this.getXAxisLabel(xLabel), this.getYAxisLabel(yLabel));
  }

  /**
   * Write numbers along the axes: for each axis, the numbers of its ticks, the numbers given,
   * or labels given by number. Null keeps the numbers of the ticks.
   *
   * @example
   * axes.addCoordinates(); // every tick but 0
   * axes.addCoordinates([1, 2, 3], { 1: "high" });
   */
  addCoordinates(...axesNumbers: Array<readonly number[] | AxisLabels | null>): this {
    this.getAxes().forEach((axis, at) => {
      const given = axesNumbers[at] ?? null;
      if (given === null || Array.isArray(given)) axis.addNumbers((given as readonly number[] | null) ?? undefined);
      else axis.addLabels(given as AxisLabels);
    });
    return this;
  }

  /** The numbers written along each axis, x first. */
  getCoordinateLabels(): VGroup[] {
    return this.getAxes().map((axis) => axis.numbers);
  }

  // ----- Graphs -----

  /**
   * The graph of a function of x, sampled over the range of the x axis with ten samples for each
   * tick, or over `xRange`. It keeps the function, which the methods of the axes read.
   *
   * @example
   * const graph = axes.plot((x) => Math.sin(x), { xRange: [-PI, PI], color: BLUE });
   *
   * @throws Error as {@link ParametricFunction} does, and when a value is not above 0 on a log axis.
   */
  plot(func: (x: number) => number, options: PlotOptions = {}): ParametricFunction {
    const axis = this.xAxis;
    const [start, end, step] = options.xRange ?? [axis.xMin, axis.xMax];
    const { xRange: _, ...style } = options;
    const graph = new ParametricFunction(
      (x) => {
        const y = func(x);
        return Number.isFinite(y) ? this.c2p(x, y) : [Number.NaN, Number.NaN, 0];
      },
      { color: YELLOW, ...style, tRange: [start, end, step ?? axis.getTickStep() / 10], scaling: axis.scaling },
    );
    graph.underlyingFunction = func;
    return graph;
  }

  /**
   * The curve of a function from a parameter to coordinates.
   *
   * @example
   * axes.plotParametricCurve((t) => [Math.cos(t), Math.sin(t)], { tRange: [0, TAU, 0.05] });
   */
  plotParametricCurve(func: (t: number) => readonly number[], options: ParametricFunctionOptions = {}): ParametricFunction {
    return new ParametricFunction(
      (t) => {
        const coords = func(t);
        return coords.every(Number.isFinite) ? this.c2p(...coords) : [Number.NaN, Number.NaN, 0];
      },
      { color: YELLOW, ...options },
    );
  }

  /**
   * The curve of a radius as a function of the angle, from 0 to a whole turn by default.
   *
   * @example
   * axes.plotPolarGraph((theta) => 2 * Math.sin(3 * theta), { color: PURPLE });
   */
  plotPolarGraph(radius: (azimuth: number) => number, options: ParametricFunctionOptions = {}): ParametricFunction {
    return new ParametricFunction(
      (t) => {
        const r = radius(t);
        return Number.isFinite(r) ? this.polarToPoint(r, t) : [Number.NaN, Number.NaN, 0];
      },
      { color: YELLOW, tRange: [0, TAU, 0.01], ...options },
    );
  }

  /**
   * The curve where a function of x and y is zero, over the ranges of the axes.
   *
   * @example
   * axes.plotImplicitCurve((x, y) => x * x + y * y - 4, { color: TEAL });
   *
   * @throws Error on a log axis, and as {@link ImplicitFunction} does.
   */
  plotImplicitCurve(func: (x: number, y: number) => number, options: ImplicitFunctionOptions = {}): ImplicitFunction {
    if (this.xAxis.scaling === "log" || this.yAxis.scaling === "log") {
      throw new Error("plotImplicitCurve samples the plane evenly and needs linear axes: plot the curve as a function, or use linear axes.");
    }
    const curve = new ImplicitFunction(func, {
      color: YELLOW,
      xRange: [this.xAxis.xMin, this.xAxis.xMax],
      yRange: [this.yAxis.xMin, this.yAxis.xMax],
      ...options,
    });
    return curve.applyFunction((point) => this.c2p(point[0], point[1]));
  }

  /**
   * Straight lines through points given by their coordinates, with a dot at each.
   *
   * @example
   * axes.plotLineGraph([0, 1, 2, 3], [1, 3, 2, 4], { lineColor: BLUE });
   *
   * @throws Error when the lists are not of one length.
   */
  plotLineGraph(
    xValues: readonly number[],
    yValues: readonly number[],
    options: { readonly lineColor?: Paint; readonly addVertexDots?: boolean; readonly vertexDotRadius?: number; readonly strokeWidth?: number } = {},
  ): LineGraph {
    if (xValues.length !== yValues.length) {
      throw new Error(`plotLineGraph takes as many values of x as of y, and these are ${xValues.length} and ${yValues.length}.`);
    }
    const paint = options.lineColor ?? YELLOW;
    const corners = xValues.map((x, at) => this.c2p(x, yValues[at] as number));
    const line = new VMobject({ color: paint, strokeWidth: options.strokeWidth ?? 2 }).setPointsAsCorners(corners);
    const dots = (options.addVertexDots ?? true) ? corners.map((point) => new Dot({ point, color: paint, radius: options.vertexDotRadius ?? 0.08 })) : [];
    return new LineGraph(line, new VGroup(...dots));
  }

  /**
   * The graph of the derivative of a graph made by {@link Axes.plot}, by central differences.
   *
   * @throws Error when the graph has no function of x.
   */
  plotDerivativeGraph(graph: VMobject, options: PlotOptions = {}): ParametricFunction {
    const func = functionOf(graph, "plotDerivativeGraph");
    const h = 1e-5;
    return this.plot((x) => (func(x + h) - func(x - h)) / (2 * h), { color: GRAY, ...options });
  }

  /**
   * The graph of an antiderivative of a graph made by {@link Axes.plot}, which is `yIntercept`
   * at the start of x, by Simpson's rule.
   *
   * @throws Error when the graph has no function of x.
   */
  plotAntiderivativeGraph(graph: VMobject, options: PlotOptions & { readonly yIntercept?: number; readonly samples?: number } = {}): ParametricFunction {
    const func = functionOf(graph, "plotAntiderivativeGraph");
    const start = options.xRange?.[0] ?? this.xAxis.xMin;
    const pieces = 2 * Math.ceil((options.samples ?? 100) / 2);
    const { yIntercept = 0, samples: _, ...rest } = options;
    return this.plot((x) => {
      const h = (x - start) / pieces;
      let sum = func(start) + func(x);
      for (let at = 1; at < pieces; at += 1) sum += (at % 2 === 1 ? 4 : 2) * func(start + at * h);
      return yIntercept + (sum * h) / 3;
    }, rest);
  }

  /**
   * The point of a graph above an x: on the function for a graph made by {@link Axes.plot},
   * and found along the path for another curve whose x goes one way.
   *
   * @throws Error when the function gives no finite value at x, or x is not in the range of the curve.
   */
  inputToGraphPoint(x: number, graph: VMobject): Vec3 {
    if (graph instanceof ParametricFunction && graph.underlyingFunction) {
      const y = graph.underlyingFunction(x);
      if (!Number.isFinite(y)) throw new Error(`The function of the graph gives no finite value at x = ${x}.`);
      return this.c2p(x, y);
    }
    const xAt = (proportion: number): number => this.p2c(graph.pointFromProportion(proportion))[0] as number;
    let low = 0;
    let high = 1;
    const first = xAt(0);
    const last = xAt(1);
    if (!((x - first) * (x - last) <= 0)) {
      throw new Error(`x = ${x} is not in the range of the curve, which goes from ${first} to ${last}.`);
    }
    const rising = last >= first;
    for (let step = 0; step < 50; step += 1) {
      const middle = (low + high) / 2;
      if (xAt(middle) < x === rising) low = middle;
      else high = middle;
    }
    return graph.pointFromProportion((low + high) / 2);
  }

  /** Short for {@link Axes.inputToGraphPoint}. */
  i2gp(x: number, graph: VMobject): Vec3 {
    return this.inputToGraphPoint(x, graph);
  }

  /** The coordinates of the point of a graph above an x. */
  inputToGraphCoords(x: number, graph: VMobject): [number, number] {
    const [, y = 0] = this.p2c(this.i2gp(x, graph));
    return [x, y];
  }

  /** Short for {@link Axes.inputToGraphCoords}. */
  i2gc(x: number, graph: VMobject): [number, number] {
    return this.inputToGraphCoords(x, graph);
  }

  /**
   * A label beside a graph, in the paint of the graph: at `xVal`, or at the last point of the
   * graph that is inside the frame.
   *
   * @example
   * stage.add(axes.getGraphLabel(graph, "sin x", { xVal: PI / 2, direction: UP }));
   */
  getGraphLabel(
    graph: VMobject,
    label: string | Mobject = "f(x)",
    options: { readonly xVal?: number; readonly direction?: Vec3; readonly buff?: number; readonly color?: Paint; readonly dot?: boolean; readonly fontSize?: number } = {},
  ): Mobject {
    const paint = options.color ?? graph.strokePaint;
    const made = typeof label === "string" ? new Text(label, { fontSize: options.fontSize ?? AXIS_FONT_SIZE, italic: true, color: paint }) : label;
    if (typeof label !== "string" && options.color !== undefined) made.setColor(options.color);
    let point: Vec3;
    if (options.xVal === undefined) {
      const [start, end] = rangeOf(this, graph);
      point = this.i2gp(start, graph);
      for (let at = 0; at <= 100; at += 1) {
        const candidate = this.i2gp(end + ((start - end) * at) / 100, graph);
        point = candidate;
        if (Math.abs(candidate[1]) < FRAME_HEIGHT / 2) break;
      }
    } else {
      point = this.i2gp(options.xVal, graph);
    }
    made.nextTo(point, options.direction ?? RIGHT, { buff: options.buff ?? MED_SMALL_BUFF });
    shiftOntoScreen(made);
    if (!options.dot) return made;
    return new Group(made, new Dot({ point, color: paint }));
  }

  private lineFromAxis(index: 0 | 1, point: Vec3, options: AxisLineOptions): Line {
    const coords = this.p2c(point);
    const foot = index === 0 ? this.c2p(coords[0] as number, this.yAxis.getOriginValue()) : this.c2p(this.xAxis.getOriginValue(), coords[1] as number);
    const { lineFunc = DashedLine, ...style } = options;
    return new lineFunc(foot, point, { color: MUTED, strokeWidth: 2, ...style });
  }

  /**
   * A dashed line from the x axis up or down to a point.
   *
   * @example
   * axes.getVerticalLine(axes.i2gp(2, graph));
   */
  getVerticalLine(point: Vec3, options: AxisLineOptions = {}): Line {
    return this.lineFromAxis(0, point, options);
  }

  /** A dashed line from the y axis across to a point. */
  getHorizontalLine(point: Vec3, options: AxisLineOptions = {}): Line {
    return this.lineFromAxis(1, point, options);
  }

  /** The lines from both axes to a point: the horizontal one, then the vertical one. */
  getLinesToPoint(point: Vec3, options: AxisLineOptions = {}): VGroup {
    return new VGroup(this.getHorizontalLine(point, options), this.getVerticalLine(point, options));
  }

  /**
   * Vertical lines from the x axis to a graph, evenly spread over a range.
   *
   * @example
   * axes.getVerticalLinesToGraph(graph, { xRange: [0, 4], numLines: 9, color: BLUE });
   */
  getVerticalLinesToGraph(graph: VMobject, options: AxisLineOptions & { readonly xRange?: readonly [number, number]; readonly numLines?: number } = {}): VGroup {
    const { xRange, numLines = 20, ...line } = options;
    const [start, end] = xRange ?? [this.xAxis.xMin, this.xAxis.xMax];
    const lines = Array.from({ length: numLines }, (_, at) => {
      const x = numLines === 1 ? start : start + ((end - start) * at) / (numLines - 1);
      return this.getVerticalLine(this.i2gp(x, graph), line);
    });
    return new VGroup(...lines);
  }

  /**
   * The region between a graph and the x axis, or between two graphs, over a range: a polygon
   * through samples of the graph.
   *
   * @example
   * const area = axes.getArea(graph, { xRange: [0, 2], color: BLUE, opacity: 0.4 });
   *
   * @throws Error when the bounding graph does not meet the range.
   */
  getArea(graph: VMobject, options: AreaOptions = {}): Polygon {
    let [start, end] = options.xRange ?? rangeOf(this, graph);
    const bounded = options.boundedGraph;
    if (bounded) {
      const [low, high] = rangeOf(this, bounded);
      if (low > end || high < start) {
        throw new Error(`The bounding graph spans x from ${low} to ${high}, which does not meet the range from ${start} to ${end}: give a range they share.`);
      }
      start = Math.max(start, low);
      end = Math.min(end, high);
    }
    const samples = Math.max(2, Math.min(10_000, Math.round(options.samples ?? 200)));
    const from = this.xAxis.numberToProportion(start);
    const to = this.xAxis.numberToProportion(end);
    const xs = Array.from({ length: samples + 1 }, (_, at) => this.xAxis.proportionToNumber(from + ((to - from) * at) / samples));
    const top = xs.map((x) => this.i2gp(x, graph));
    const base = bounded ? [...xs].reverse().map((x) => this.i2gp(x, bounded)) : [this.c2p(end, this.yAxis.getOriginValue()), this.c2p(start, this.yAxis.getOriginValue())];
    const { xRange: _, opacity, boundedGraph: __, samples: ___, ...style } = options;
    return new Polygon([...top, ...base], { color: BLUE, strokeWidth: 0, fillOpacity: opacity ?? 0.3, ...style });
  }

  /**
   * Rectangles under a graph whose areas add up to an estimate of its integral.
   *
   * @example
   * stage.play(create(axes.getRiemannRectangles(graph, { xRange: [0, 2], dx: 0.25 })));
   *
   * @throws Error when `dx` is not above 0, or the rectangles would be more than {@link MAX_RIEMANN_RECTANGLES}.
   */
  getRiemannRectangles(graph: VMobject, options: RiemannOptions = {}): VGroup {
    const bounded = options.boundedGraph;
    let [start, end] = options.xRange ?? rangeOf(this, graph);
    if (!options.xRange && bounded) {
      const [low, high] = rangeOf(this, bounded);
      start = Math.max(start, low);
      end = Math.min(end, high);
    }
    const dx = options.dx ?? 0.1;
    if (!(dx > 0)) throw new Error(`The width of a Riemann rectangle is above 0, and dx is ${dx}.`);
    const count = Math.ceil((end - start) / dx - 1e-9);
    if (count > MAX_RIEMANN_RECTANGLES) {
      throw new Error(`The range from ${start} to ${end} with dx ${dx} asks for ${count} rectangles, more than ${MAX_RIEMANN_RECTANGLES}: give a larger dx.`);
    }
    const given = options.color ?? [BLUE, TEAL];
    const paints: readonly Paint[] = typeof given === "string" || !Array.isArray(given) ? [given as Paint] : (given as readonly Paint[]);
    const width = dx * (options.widthScaleFactor ?? 1.001);
    const shift = options.inputSampleType === "right" ? dx : options.inputSampleType === "center" ? dx / 2 : 0;
    const rectangles: Polygon[] = [];
    for (let at = 0; at < Math.max(0, count); at += 1) {
      const x = start + at * dx;
      const [, top = 0] = this.i2gc(x + shift, graph);
      const bottom = bounded ? this.i2gc(x, bounded)[1] : this.yAxis.getOriginValue();
      const share = count > 1 ? at / (count - 1) : 0;
      let paint = paints.length > 1 ? mixPaint(paints[0] as Paint, paints[paints.length - 1] as Paint, share) : (paints[0] as Paint);
      if ((options.showSignedArea ?? true) && top < bottom) paint = options.negativeColor ?? VERMILION;
      rectangles.push(
        new Polygon([this.c2p(x, bottom), this.c2p(x + width, bottom), this.c2p(x + width, top), this.c2p(x, top)], {
          fillColor: paint,
          fillOpacity: options.fillOpacity ?? 1,
          strokeColor: options.blend ? paint : (options.strokeColor ?? BACKGROUND),
          strokeWidth: options.strokeWidth ?? 1,
        }),
      );
    }
    return new VGroup(...rectangles);
  }

  /**
   * The slope of a graph at an x, in coordinates, by central differences.
   *
   * @example
   * axes.slopeOfTangent(1, axes.plot((x) => x * x)); // about 2
   */
  slopeOfTangent(x: number, graph: VMobject, dx = 1e-6): number {
    const [, before = 0] = this.i2gc(x - dx, graph);
    const [, after = 0] = this.i2gc(x + dx, graph);
    return (after - before) / (2 * dx);
  }

  /** The angle of the tangent of a graph at an x, in radians, in coordinates. */
  angleOfTangent(x: number, graph: VMobject, dx = 1e-6): number {
    return Math.atan(this.slopeOfTangent(x, graph, dx));
  }

  /**
   * The run and the rise between the points of a graph at x and at x + dx, and the secant line
   * through them.
   *
   * @example
   * const secant = axes.getSecantSlopeGroup(1, graph, { dx: 1, dxLabel: "dx", dyLabel: "dy" });
   */
  getSecantSlopeGroup(
    x: number,
    graph: VMobject,
    options: {
      readonly dx?: number;
      readonly dxLineColor?: Paint;
      readonly dyLineColor?: Paint;
      readonly dxLabel?: string | Mobject;
      readonly dyLabel?: string | Mobject;
      readonly includeSecantLine?: boolean;
      readonly secantLineColor?: Paint;
      readonly secantLineLength?: number;
    } = {},
  ): SecantSlopeGroup {
    const dx = options.dx ?? (this.xAxis.xMax - this.xAxis.xMin) / 10;
    const p1 = this.i2gp(x, graph);
    const p2 = this.i2gp(x + dx, graph);
    const corner = this.c2p(x + dx, this.p2c(p1)[1] as number);
    const group = new SecantSlopeGroup(new Line(p1, corner, { color: options.dxLineColor ?? ORANGE }), new Line(corner, p2, { color: options.dyLineColor ?? graph.strokePaint }));
    const label = (given: string | Mobject, paint: Paint): Mobject =>
      typeof given === "string" ? new Text(given, { fontSize: AXIS_FONT_SIZE, italic: true, color: paint }) : given.setColor(paint);
    if (options.dxLabel !== undefined) {
      const made = label(options.dxLabel, group.dxLine.strokePaint);
      made.nextTo(group.dxLine, scaleVec(DOWN, Math.sign(dx)), { buff: made.getHeight() / 2 });
      group.dxLabel = made;
      group.add(made);
    }
    if (options.dyLabel !== undefined) {
      const made = label(options.dyLabel, group.dfLine.strokePaint);
      made.nextTo(group.dfLine, scaleVec(RIGHT, Math.sign(dx)), { buff: made.getHeight() / 2 });
      group.dfLabel = made;
      group.add(made);
    }
    if (options.includeSecantLine ?? true) {
      const secant = new Line(p1, p2, { color: options.secantLineColor ?? TEAL });
      const length = secant.getLength();
      if (length > 1e-9) secant.scale((options.secantLineLength ?? 10) / length);
      group.secantLine = secant;
      group.add(secant);
    }
    return group;
  }

  /**
   * A triangle under the x axis at an x, pointing up a vertical line to the graph, with an
   * optional label: the mark of a value of the input.
   *
   * @example
   * stage.add(axes.getTLabel(2, graph, { label: "t" }));
   */
  getTLabel(
    xVal: number,
    graph: VMobject,
    options: { readonly label?: string | Mobject; readonly labelColor?: Paint; readonly triangleSize?: number; readonly triangleColor?: Paint; readonly lineColor?: Paint } = {},
  ): VGroup {
    const group = new VGroup();
    const triangle = new RegularPolygon(3, { startAngle: PI / 2, strokeWidth: 0, fillColor: options.triangleColor ?? ACCENT, fillOpacity: 1 });
    triangle.setHeight(options.triangleSize ?? MED_SMALL_BUFF);
    triangle.moveTo(this.c2p(xVal, this.yAxis.getOriginValue()), UP);
    if (options.label !== undefined) {
      const paint = options.labelColor ?? FOREGROUND;
      const made = typeof options.label === "string" ? new Text(options.label, { fontSize: AXIS_FONT_SIZE, italic: true, color: paint }) : options.label;
      made.nextTo(triangle, DOWN);
      group.add(made);
    }
    group.add(triangle, this.getVerticalLine(this.i2gp(xVal, graph), { color: options.lineColor ?? ACCENT, lineFunc: Line }));
    return group;
  }
}

/** The function of x of a graph made by `plot`. */
function functionOf(graph: VMobject, method: string): (x: number) => number {
  if (graph instanceof ParametricFunction && graph.underlyingFunction) return graph.underlyingFunction;
  throw new Error(`${method} needs a graph made by axes.plot, which keeps its function of x.`);
}

// ----- Axes in space -----

/** How axes in space are made. */
export interface ThreeDAxesOptions extends AxesOptions {
  /** The range of z: `[-4, 4, 1]` by default. */
  readonly zRange?: AxisRange;
  /** The length of the z axis: 6.5 by default, or null for one scene unit for each unit. */
  readonly zLength?: number | null;
  /** What the z axis is made with, over `axisConfig`. */
  readonly zAxisConfig?: NumberLineOptions;
}

/**
 * Three axes: x to the right, y up and z out of the screen, toward the viewer. Seen by the
 * default camera, z points at the viewer; a camera turned in space shows it.
 *
 * @example
 * const axes = new ThreeDAxes();
 * const dot = new Dot({ point: axes.c2p(1, 2, 3) });
 */
export class ThreeDAxes extends Axes {
  /** The z axis. */
  zAxis: NumberLine;

  constructor(options: ThreeDAxesOptions = {}) {
    super({ xRange: [-6, 6, 1], yRange: [-5, 5, 1], xLength: FRAME_HEIGHT + 2.5, yLength: FRAME_HEIGHT + 2.5, ...options });
    const shared: NumberLineOptions = { includeTip: options.tips ?? true, numbersToExclude: [0], ...options.axisConfig };
    const zAxis = Axes.createAxis(options.zRange ?? [-4, 4, 1], { ...shared, ...options.zAxisConfig }, options.zLength === undefined ? FRAME_HEIGHT - 1.5 : options.zLength);
    zAxis.rotate(-PI / 2, { axis: UP, aboutPoint: ORIGIN });
    zAxis.shift(this.getOrigin());
    this.zAxis = zAxis;
    this.add(zAxis);
  }

  override getAxes(): NumberLine[] {
    return [this.xAxis, this.yAxis, this.zAxis];
  }

  /** The z axis. */
  getZAxis(): NumberLine {
    return this.zAxis;
  }

  /** The label of the z axis, past its end, standing up in the plane of x and z. */
  getZAxisLabel(label: string | Mobject = "z", placement: LabelPlacement & { readonly rotation?: number } = {}): Mobject {
    const made = typeof label === "string" ? new Text(label, { fontSize: placement.fontSize ?? AXIS_FONT_SIZE, italic: true, color: FOREGROUND }) : label;
    made.rotate(placement.rotation ?? PI / 2, { axis: RIGHT });
    made.nextTo(this.zAxis.getCriticalPoint(placement.edge ?? OUT), placement.direction ?? RIGHT, { buff: placement.buff ?? SMALL_BUFF });
    return made;
  }

  override getAxisLabels(xLabel: string | Mobject = "x", yLabel: string | Mobject = "y", zLabel: string | Mobject = "z"): VGroup {
    return new VGroup(this.getXAxisLabel(xLabel), this.getYAxisLabel(yLabel), this.getZAxisLabel(zLabel));
  }
}

// ----- Planes -----

/** How a plane of lines is made. */
export interface NumberPlaneOptions extends AxesOptions {
  /** The look of the lines of the grid: thin and `GRAY` by default. */
  readonly backgroundLineStyle?: StyleOptions;
  /** The look of the lines between them: half as wide and as opaque by default. */
  readonly fadedLineStyle?: StyleOptions;
  /** The number of faded lines between two lines of the grid, plus one: 1, no faded lines, by default. */
  readonly fadedLineRatio?: number;
}

const PLANE_AXIS_DEFAULTS: NumberLineOptions = {
  strokeWidth: 2,
  includeTicks: false,
  includeTip: false,
  lineToNumberBuff: SMALL_BUFF,
  labelDirection: DR,
  fontSize: 24,
};

/** Half of each number of a style: the faded lines of a plane. */
function halved(style: StyleOptions): StyleOptions {
  const result: Record<string, unknown> = { ...style };
  for (const key of ["strokeWidth", "strokeOpacity", "fillOpacity"] as const) {
    const value = style[key];
    if (value !== undefined) result[key] = value * 0.5;
  }
  return result as StyleOptions;
}

/**
 * Axes with a grid of lines, as Manim's NumberPlane: the plane a linear transformation acts on.
 * The grid is behind the axes, thin and gray, with optional faded lines between its lines.
 *
 * @example
 * const plane = new NumberPlane({ fadedLineRatio: 2 });
 * plane.prepareForNonlinearTransform();
 * stage.add(plane);
 * stage.play(applyMatrix(matrix3([[1, 1], [0, 1]]), plane)); // a shear
 *
 * @throws Error when an axis is a log axis: a plane is linear.
 */
export class NumberPlane extends Axes {
  /** The lines of the grid. */
  backgroundLines: VGroup;
  /** The lines between the lines of the grid. */
  fadedLines: VGroup;
  /** The look of the lines of the grid. */
  backgroundLineStyle: StyleOptions;
  /** The look of the faded lines. */
  fadedLineStyle: StyleOptions;
  /** The number of faded lines between two lines of the grid, plus one. */
  fadedLineRatio: number;

  constructor(options: NumberPlaneOptions = {}) {
    super({
      xRange: [-FRAME_WIDTH / 2, FRAME_WIDTH / 2, 1],
      yRange: [-FRAME_HEIGHT / 2, FRAME_HEIGHT / 2, 1],
      xLength: null,
      yLength: null,
      ...options,
      axisConfig: { ...PLANE_AXIS_DEFAULTS, ...options.axisConfig },
      yAxisConfig: { labelDirection: DR, ...options.yAxisConfig },
    });
    if (this.xAxis.scaling === "log" || this.yAxis.scaling === "log") {
      throw new Error("A NumberPlane is linear: use Axes for a log axis.");
    }
    const ratio = options.fadedLineRatio ?? 1;
    if (!Number.isInteger(ratio) || ratio < 1) throw new Error(`fadedLineRatio is ${ratio}: give a whole number of 1 or more.`);
    this.fadedLineRatio = ratio;
    this.backgroundLineStyle = { strokeColor: GRAY, strokeWidth: 1, strokeOpacity: 1, ...options.backgroundLineStyle };
    this.fadedLineStyle = options.fadedLineStyle ?? halved(this.backgroundLineStyle);
    const main: Line[] = [];
    const faded: Line[] = [];
    this.gridLines(this.yAxis, (y) => [this.c2p(this.xAxis.xMin, y), this.c2p(this.xAxis.xMax, y)], main, faded);
    this.gridLines(this.xAxis, (x) => [this.c2p(x, this.yAxis.xMin), this.c2p(x, this.yAxis.xMax)], main, faded);
    this.backgroundLines = new VGroup(...main).setStyle(this.backgroundLineStyle);
    this.fadedLines = new VGroup(...faded).setStyle(this.fadedLineStyle);
    this.addToBack(this.fadedLines, this.backgroundLines);
  }

  /** The lines across an axis, at every step from its origin both ways. */
  private gridLines(across: NumberLine, ends: (value: number) => [Vec3, Vec3], main: Line[], faded: Line[]): void {
    const step = across.getTickStep() / this.fadedLineRatio;
    const origin = across.getOriginValue();
    const count = (across.xMax - across.xMin) / step;
    if (count > MAX_TICKS) throw new Error(`The plane asks for ${Math.floor(count)} lines across an axis, more than ${MAX_TICKS}: give a larger step.`);
    const eps = step * 1e-6;
    for (let k = Math.ceil((across.xMin - origin) / step - 1e-6); origin + k * step <= across.xMax + eps; k += 1) {
      const [from, to] = ends(clean(origin + k * step));
      (k % this.fadedLineRatio === 0 ? main : faded).push(new Line(from, to));
    }
  }

  /**
   * An arrow from the origin to a point given by coordinates.
   *
   * @example
   * stage.add(plane.getVector([2, 1], { color: TEAL }));
   */
  getVector(coords: readonly number[], options: ArrowOptions = {}): Arrow {
    return new Arrow(this.c2p(0, 0), this.c2p(...coords), { ...options, buff: 0 });
  }

  /**
   * Cut every line into enough curves that a function that is not linear bends it smoothly.
   *
   * @example
   * plane.prepareForNonlinearTransform();
   * stage.play(applyComplexFunction(([re, im]) => [re * re - im * im, 2 * re * im], plane));
   */
  prepareForNonlinearTransform(numInsertedCurves = 50): this {
    prepareFamily(this, numInsertedCurves);
    return this;
  }
}

/** Give every path of a family at least a number of curves, spread over its strokes. */
function prepareFamily(root: Mobject, wanted: number): void {
  for (const member of root.getFamily()) {
    if (!(member instanceof VMobject) || member.points.length < 4) continue;
    const strokes = subpaths(member.points);
    if (curveCount(member.points) >= wanted) continue;
    const each = Math.ceil(wanted / strokes.length);
    const points: Vec3[] = [];
    for (const stroke of strokes) points.push(...withCurveCount(stroke, Math.max(curveCount(stroke), each)));
    member.points = points as Points;
  }
}

/** A complex number written with `i`: `2i`, `−i`, `1.5`. */
function complexLabel(re: number, im: number, places: number): string {
  if (im === 0) return formatNumber(re, { numDecimalPlaces: places });
  const size = Math.abs(im) === 1 ? "" : formatNumber(Math.abs(im), { numDecimalPlaces: places });
  if (re === 0) return `${im < 0 ? MINUS_SIGN : ""}${size}i`;
  return `${formatNumber(re, { numDecimalPlaces: places })} ${im < 0 ? MINUS_SIGN : "+"} ${size}i`;
}

/**
 * The plane of the complex numbers: x is the real part and y the imaginary part. A complex
 * number is `[real, imaginary]`, as `applyComplexFunction` takes it.
 *
 * @example
 * const plane = new ComplexPlane().addCoordinates();
 * const dot = new Dot({ point: plane.n2p([1, 2]) }); // 1 + 2i
 */
export class ComplexPlane extends NumberPlane {
  /**
   * The point of a complex number, or of a real one.
   *
   * @throws Error when a part is not finite.
   */
  numberToPoint(number: number | Complex): Vec3 {
    const [re, im] = typeof number === "number" ? [number, 0] : number;
    return this.c2p(re, im);
  }

  /** Short for {@link ComplexPlane.numberToPoint}. */
  n2p(number: number | Complex): Vec3 {
    return this.numberToPoint(number);
  }

  /** The complex number of a point, as `[real, imaginary]`. */
  pointToNumber(point: Vec3): Complex {
    const [re = 0, im = 0] = this.p2c(point);
    return [re, im];
  }

  /** Short for {@link ComplexPlane.pointToNumber}. */
  p2n(point: Vec3): Complex {
    return this.pointToNumber(point);
  }

  /**
   * Write the real numbers along the x axis and the imaginary ones, with `i`, along the y axis:
   * every tick but 0 by default.
   *
   * @example
   * plane.addCoordinates([-2, -1, 1, 2], [-1, 1]); // −2, −1, 1, 2 and −i, i
   */
  override addCoordinates(...axesNumbers: Array<readonly number[] | AxisLabels | null>): this {
    const [real = null, imaginary = null] = axesNumbers;
    if (real !== null && !Array.isArray(real)) this.xAxis.addLabels(real as AxisLabels);
    else this.xAxis.addNumbers((real as readonly number[] | null) ?? undefined);
    if (imaginary !== null && !Array.isArray(imaginary)) {
      this.yAxis.addLabels(imaginary as AxisLabels);
    } else {
      const values = ((imaginary as readonly number[] | null) ?? this.yAxis.getTickRange()).filter((value) => !this.yAxis.numbersToExclude.includes(value));
      const places = decimalPlacesOf(this.yAxis.getTickStep());
      this.yAxis.addLabels(Object.fromEntries(values.map((value) => [value, complexLabel(0, value, places)])));
    }
    return this;
  }
}

/** The units the angles of a polar plane are written in. */
export type AzimuthUnits = "PI radians" | "TAU radians" | "degrees" | "gradians" | null;

/** How a polar plane is made. */
export interface PolarPlaneOptions {
  /** The largest radius: 4 by default. */
  readonly radiusMax?: number;
  /** The width and the height of the plane: null, one scene unit for each unit, by default. */
  readonly size?: number | null;
  /** The step between two rings: 1 by default. */
  readonly radiusStep?: number;
  /** The number of rays in a whole turn: 20 for radians, 36 for degrees, 40 for gradians, 1 for none, by default. */
  readonly azimuthStep?: number;
  /** How the angles are written: `"PI radians"` by default. */
  readonly azimuthUnits?: AzimuthUnits;
  /** Write `3π/4` rather than `3/4π`: true by default. */
  readonly azimuthCompactFraction?: boolean;
  /** The angle of the first ray, in radians: 0 by default. */
  readonly azimuthOffset?: number;
  /** The direction the angles grow in: counterclockwise by default. */
  readonly azimuthDirection?: "CCW" | "CW";
  /** The gap between the outer ring and the labels of the angles: 0.1 by default. */
  readonly azimuthLabelBuff?: number;
  /** The size of the labels of the angles: 24 by default. */
  readonly azimuthLabelFontSize?: number;
  /** What the two axes are made with. */
  readonly radiusConfig?: NumberLineOptions;
  /** The look of the rings and the rays: thin and `GRAY` by default. */
  readonly backgroundLineStyle?: StyleOptions;
  /** The look of the faded rings and rays: half as wide and as opaque by default. */
  readonly fadedLineStyle?: StyleOptions;
  /** The number of faded rings and rays between two others, plus one: 1 by default. */
  readonly fadedLineRatio?: number;
}

/** A share of a turn as a fraction, `[numerator, denominator]` in lowest terms. */
function toFraction(value: number, maxDenominator = 1000): [number, number] {
  for (let denominator = 1; denominator <= maxDenominator; denominator += 1) {
    const numerator = Math.round(value * denominator);
    if (Math.abs(numerator / denominator - value) < 1e-9) return [numerator, denominator];
  }
  return [Math.round(value * maxDenominator), maxDenominator];
}

/** A number written with no zeros after its last digit: `90`, `22.5`. */
function shortNumber(value: number): string {
  return formatNumber(value, { numDecimalPlaces: Math.min(decimalPlacesOf(value), 4), groupWithCommas: false });
}

/**
 * Rings and rays about a center, as Manim's PolarPlane, with the angles written around the
 * outer ring in fractions of π, of τ, in degrees or in gradians.
 *
 * @example
 * const polar = new PolarPlane({ radiusMax: 3, azimuthUnits: "degrees" }).addCoordinates();
 * const rose = polar.plotPolarGraph((theta) => 2 * Math.cos(2 * theta), { color: PURPLE });
 *
 * @throws Error when the units or the direction of the angles are not known, or a step is not above 0.
 */
export class PolarPlane extends Axes {
  /** The largest radius. */
  radiusMax: number;
  /** The number of rays in a whole turn. */
  azimuthStep: number;
  /** How the angles are written. */
  azimuthUnits: AzimuthUnits;
  /** True when a fraction is written as `3π/4`. */
  azimuthCompactFraction: boolean;
  /** The angle of the first ray. */
  azimuthOffset: number;
  /** The direction the angles grow in. */
  azimuthDirection: "CCW" | "CW";
  /** The gap between the outer ring and the labels of the angles. */
  azimuthLabelBuff: number;
  /** The size of the labels of the angles. */
  azimuthLabelFontSize: number;
  /** The rings and the rays. */
  backgroundLines: VGroup;
  /** The faded rings and rays. */
  fadedLines: VGroup;
  /** The labels of the angles: empty until `addCoordinates`. */
  azimuthLabels: VGroup;

  constructor(options: PolarPlaneOptions = {}) {
    const radiusMax = options.radiusMax ?? FRAME_HEIGHT / 2;
    const radiusStep = options.radiusStep ?? 1;
    const size = options.size ?? null;
    super({
      xRange: [-radiusMax, radiusMax, radiusStep],
      yRange: [-radiusMax, radiusMax, radiusStep],
      xLength: size,
      yLength: size,
      axisConfig: { ...PLANE_AXIS_DEFAULTS, labelDirection: DL, ...options.radiusConfig },
    });
    const units = options.azimuthUnits === undefined ? "PI radians" : options.azimuthUnits;
    if (!["PI radians", "TAU radians", "degrees", "gradians", null].includes(units)) {
      throw new Error(`azimuthUnits is ${String(units)}: give "PI radians", "TAU radians", "degrees", "gradians" or null.`);
    }
    const direction = options.azimuthDirection ?? "CCW";
    if (direction !== "CCW" && direction !== "CW") throw new Error(`azimuthDirection is ${String(direction)}: give "CCW" or "CW".`);
    this.radiusMax = radiusMax;
    this.azimuthUnits = units;
    this.azimuthStep = options.azimuthStep ?? (units === "degrees" ? 36 : units === "gradians" ? 40 : units === null ? 1 : 20);
    if (!Number.isInteger(this.azimuthStep) || this.azimuthStep < 1) throw new Error(`azimuthStep is ${this.azimuthStep}: give a whole number of rays of 1 or more.`);
    this.azimuthCompactFraction = options.azimuthCompactFraction ?? true;
    this.azimuthOffset = options.azimuthOffset ?? 0;
    this.azimuthDirection = direction;
    this.azimuthLabelBuff = options.azimuthLabelBuff ?? SMALL_BUFF;
    this.azimuthLabelFontSize = options.azimuthLabelFontSize ?? 24;
    const ratio = options.fadedLineRatio ?? 1;
    if (!Number.isInteger(ratio) || ratio < 1) throw new Error(`fadedLineRatio is ${ratio}: give a whole number of 1 or more.`);
    const center = this.getOrigin();
    const unit = this.xAxis.getUnitSize();
    const main: VMobject[] = [];
    const faded: VMobject[] = [];
    const ringStep = radiusStep / ratio;
    for (let k = 1; k * ringStep <= radiusMax + 1e-9; k += 1) {
      (k % ratio === 0 ? main : faded).push(new Circle({ radius: k * ringStep * unit, arcCenter: center }));
    }
    const rays = this.azimuthStep * ratio;
    for (let k = 0; k < rays; k += 1) {
      (k % ratio === 0 ? main : faded).push(new Line(center, this.xAxis.getEnd()).rotate((k * TAU) / rays + this.azimuthOffset, { aboutPoint: center }));
    }
    const style: StyleOptions = { strokeColor: GRAY, strokeWidth: 1, strokeOpacity: 1, ...options.backgroundLineStyle };
    this.backgroundLines = new VGroup(...main).setStyle(style);
    this.fadedLines = new VGroup(...faded).setStyle(options.fadedLineStyle ?? halved(style));
    this.azimuthLabels = new VGroup();
    this.addToBack(this.fadedLines, this.backgroundLines);
    this.add(this.azimuthLabels);
  }

  /**
   * The words of an angle given as a share of a whole turn, in the units of the plane:
   * `getRadianLabel(0.375)` is `3π/4`.
   */
  getAzimuthLabelText(share: number): string {
    const fraction = (turns: number, symbol: string): string => {
      const [numerator, denominator] = toFraction(turns);
      if (numerator === 0) return "0";
      const top = numerator === 1 ? "" : numerator === -1 ? MINUS_SIGN : formatNumber(numerator, { numDecimalPlaces: 0 });
      if (denominator === 1) return `${top}${symbol}`;
      return this.azimuthCompactFraction ? `${top}${symbol}/${denominator}` : `${formatNumber(numerator, { numDecimalPlaces: 0 })}/${denominator}${symbol}`;
    };
    switch (this.azimuthUnits) {
      case "PI radians":
        return fraction(2 * share, "π");
      case "TAU radians":
        return fraction(share, "τ");
      case "degrees":
        return `${shortNumber(360 * share)}°`;
      case "gradians":
        return `${shortNumber(400 * share)}ᵍ`;
      default:
        return shortNumber(share);
    }
  }

  /** The label of an angle given as a share of a whole turn, as a text in the units of the plane. */
  getRadianLabel(share: number, options: TextOptions = {}): Text {
    return new Text(this.getAzimuthLabelText(share), { fontSize: this.azimuthLabelFontSize, color: MUTED, ...options });
  }

  /**
   * Write the radii along the x axis and the angles around the outer ring. The angles are
   * shares of a whole turn: every ray by default.
   *
   * @example
   * polar.addCoordinates([1, 2, 3], [0, 0.25, 0.5, 0.75]);
   */
  override addCoordinates(...axesNumbers: Array<readonly number[] | AxisLabels | null>): this {
    const [radii = null, angles = null] = axesNumbers;
    if (radii !== null && !Array.isArray(radii)) this.xAxis.addLabels(radii as AxisLabels);
    else this.xAxis.addNumbers((radii as readonly number[] | null) ?? this.xAxis.getTickRange().filter((r) => r > 0));
    const shares = Array.isArray(angles) ? (angles as readonly number[]) : Array.from({ length: this.azimuthStep }, (_, k) => k / this.azimuthStep);
    const center = this.getOrigin();
    const reach = this.radiusMax * this.xAxis.getUnitSize();
    const sign = this.azimuthDirection === "CCW" ? 1 : -1;
    const labels = shares.map((share) => {
      const angle = sign * share * TAU + this.azimuthOffset;
      const outward: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
      const rounded: Vec3 = [Math.abs(outward[0]) < 1e-9 ? 0 : outward[0], Math.abs(outward[1]) < 1e-9 ? 0 : outward[1], 0];
      return this.getRadianLabel(share).nextTo(add(center, scaleVec(outward, reach)), rounded, { buff: this.azimuthLabelBuff });
    });
    this.remove(this.azimuthLabels);
    this.azimuthLabels = new VGroup(...labels);
    this.add(this.azimuthLabels);
    return this;
  }

  /** An arrow from the center to a point given by coordinates. */
  getVector(coords: readonly number[], options: ArrowOptions = {}): Arrow {
    return new Arrow(this.c2p(0, 0), this.c2p(...coords), { ...options, buff: 0 });
  }

  /** Cut every ring and ray into enough curves that a function that is not linear bends it smoothly. */
  prepareForNonlinearTransform(numInsertedCurves = 50): this {
    prepareFamily(this, numInsertedCurves);
    return this;
  }
}
