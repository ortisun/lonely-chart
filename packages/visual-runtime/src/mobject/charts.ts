// Charts over axes: a bar chart, as Manim's BarChart. Each bar is a polygon whose corners are
// set from the axes, from zero to its value, so bars always start at zero and a change of
// values is a change of corners that `chart.animate.changeBarValues(...)` interpolates. The
// bars take the categorical paints of the theme in turn.
import { scaleLinear } from "d3-scale";

import { DOWN, FRAME_HEIGHT, FRAME_WIDTH, MED_SMALL_BUFF, UP, type Vec3 } from "../math/vec.ts";
import { BLUE, GRAY, ORANGE, type Paint, PURPLE, SKY, TEAL, VERMILION, YELLOW } from "../paint.ts";
import { type AxisRange, Axes, type AxesOptions } from "./coordinates.ts";
import { Polygon } from "./geometry.ts";
import { DecimalNumber } from "./numbers.ts";
import { Text } from "./text.ts";
import { VGroup } from "./vmobject.ts";

/** The categorical paints of the theme, in the order the bars of a chart take them. */
export const CATEGORICAL_PAINTS: readonly Paint[] = [BLUE, ORANGE, TEAL, VERMILION, PURPLE, SKY, YELLOW, GRAY];

/** How a bar chart is made. */
export interface BarChartOptions extends Omit<AxesOptions, "xRange" | "yRange"> {
  /** The names written under the bars, one for each value. */
  readonly barNames?: readonly string[];
  /**
   * The range of y. It holds 0, since bars start at zero. By default it is the range of the
   * values and 0, widened to round ticks of `d3-scale`.
   */
  readonly yRange?: AxisRange;
  /** The paints of the bars, taken in turn: {@link CATEGORICAL_PAINTS} by default. */
  readonly barColors?: readonly Paint[];
  /** The width of a bar, as a share of the room of one value: 0.6 by default. */
  readonly barWidth?: number;
  /** The opacity of the fill of the bars: 0.7 by default. */
  readonly barFillOpacity?: number;
  /** The width of the stroke of the bars: 3 by default. */
  readonly barStrokeWidth?: number;
}

/**
 * Bars over axes, one for each value, as Manim's BarChart. The x axis has a slot of one unit
 * for each value and the y axis is the range of the values; every bar starts at zero.
 *
 * @example
 * const chart = new BarChart([3, 5, 2], { barNames: ["Mon", "Tue", "Wed"], yRange: [0, 6, 1] });
 * stage.add(chart, chart.getBarLabels());
 * stage.play(chart.animate.changeBarValues([4, 1, 6]));
 *
 * @throws Error when there is no value, a value is not finite, the names are not one for each
 * value, the range of y does not hold 0, or the width of a bar is not between 0 and 1.
 */
export class BarChart extends Axes {
  /** The names under the bars, or null. */
  barNames: readonly string[] | null;
  /** The paints of the bars, taken in turn. */
  barColors: readonly Paint[];
  /** The width of a bar, as a share of the room of one value. */
  barWidth: number;
  /** The bars, one polygon each, in the order of the values. */
  bars: VGroup;
  /** The names under the bars, or null. */
  xLabels: VGroup | null = null;

  constructor(values: readonly number[], options: BarChartOptions = {}) {
    if (values.length === 0) throw new Error("A bar chart needs at least one value.");
    const bad = values.find((value) => !Number.isFinite(value));
    if (bad !== undefined) throw new Error(`A bar chart shows finite values, and ${bad} is not one.`);
    if (options.barNames && options.barNames.length !== values.length) {
      throw new Error(`A bar chart takes one name for each value, and it has ${values.length} values and ${options.barNames.length} names.`);
    }
    const yLength = options.yLength === undefined ? FRAME_HEIGHT - 4 : options.yLength;
    const yRange = options.yRange ?? niceRange(values, Math.max(2, Math.round(yLength ?? 4)));
    if (!(yRange[0] <= 0 && yRange[1] >= 0)) {
      throw new Error(`Bars start at zero, so the range of y holds 0, and [${yRange[0]}, ${yRange[1]}] does not: widen it to reach 0.`);
    }
    const width = options.barWidth ?? 0.6;
    if (!(width > 0 && width <= 1)) throw new Error(`barWidth is ${width}: give a share of the room of one value above 0 and at most 1.`);
    super({
      tips: false,
      ...options,
      xRange: [0, values.length, 1],
      yRange,
      xLength: options.xLength === undefined ? Math.min(values.length, FRAME_WIDTH - 2) : options.xLength,
      yLength,
      yAxisConfig: { includeNumbers: true, ...options.yAxisConfig },
    });
    // The values are numbers of the object, so an animation of the bars passes through the values in between.
    this.values = { ...this.values, ...Object.fromEntries(values.map((value, at) => [`bar${at}`, value])) };
    this.barNames = options.barNames ?? null;
    this.barColors = options.barColors && options.barColors.length > 0 ? options.barColors : CATEGORICAL_PAINTS;
    this.barWidth = width;
    const opacity = options.barFillOpacity ?? 0.7;
    const stroke = options.barStrokeWidth ?? 3;
    this.bars = new VGroup(
      ...values.map((value, at) => {
        const paint = this.barColors[at % this.barColors.length] as Paint;
        return new Polygon(this.barCorners(at, value), { color: paint, fillOpacity: opacity, strokeWidth: stroke });
      }),
    );
    this.addToBack(this.bars);
    if (this.barNames) {
      const axis = this.xAxis;
      this.xLabels = new VGroup(
        ...this.barNames.map((name, at) =>
          new Text(name, { fontSize: axis.fontSize, color: axis.numberColor }).nextTo(axis.n2p(at + 0.5), (values[at] as number) < 0 ? UP : DOWN, { buff: axis.lineToNumberBuff }),
        ),
      );
      this.add(this.xLabels);
    }
  }

  /** The values the bars show now, in between two sets of values while they are animated. */
  get barValues(): number[] {
    return this.bars.submobjects.map((_, at) => this.getValue(`bar${at}`));
  }

  /** The corners of the bar of a slot, from zero to a value. */
  private barCorners(at: number, value: number): Vec3[] {
    const left = at + 0.5 - this.barWidth / 2;
    const right = at + 0.5 + this.barWidth / 2;
    return [this.c2p(left, 0), this.c2p(right, 0), this.c2p(right, value), this.c2p(left, value)];
  }

  /**
   * Set the bars to new values, from zero. Fewer values than bars change the first bars only.
   *
   * @example
   * stage.play(chart.animate.changeBarValues([4, 1, 6]));
   *
   * @throws Error when there are more values than bars, or a value is not finite.
   */
  changeBarValues(values: readonly number[]): this {
    if (values.length > this.bars.submobjects.length) {
      throw new Error(`The chart has ${this.bars.submobjects.length} bars, and ${values.length} values were given: give one value for each bar or fewer.`);
    }
    const bad = values.find((value) => !Number.isFinite(value));
    if (bad !== undefined) throw new Error(`A bar chart shows finite values, and ${bad} is not one.`);
    values.forEach((value, at) => {
      const bar = this.bars.submobjects[at] as Polygon;
      bar.setPointsAsCorners([...this.barCorners(at, value), this.barCorners(at, value)[0] as Vec3]);
    });
    this.values = { ...this.values, ...Object.fromEntries(values.map((value, at) => [`bar${at}`, value])) };
    return this;
  }

  /**
   * The values written over the bars, or under a bar below zero, in the paint of each bar.
   *
   * @example
   * stage.play(write(chart.getBarLabels({ fontSize: 24 })));
   */
  getBarLabels(options: { readonly color?: Paint; readonly fontSize?: number; readonly buff?: number; readonly numDecimalPlaces?: number } = {}): VGroup {
    const places = options.numDecimalPlaces ?? (this.barValues.every(Number.isInteger) ? 0 : 2);
    const labels = this.barValues.map((value, at) => {
      const bar = this.bars.submobjects[at] as Polygon;
      const label = new DecimalNumber(value, { numDecimalPlaces: places, fontSize: options.fontSize ?? 24, color: options.color ?? bar.fillPaint });
      return label.nextTo(bar, value >= 0 ? UP : DOWN, { buff: options.buff ?? MED_SMALL_BUFF });
    });
    return new VGroup(...labels);
  }
}

/** The range of y of values and 0, widened to round ticks of `d3-scale`, about as many as the given count. */
function niceRange(values: readonly number[], count: number): AxisRange {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  if (low === high) return [0, 1];
  const [start = low, end = high] = scaleLinear().domain([low, high]).nice(count).domain();
  return [start, end];
}
