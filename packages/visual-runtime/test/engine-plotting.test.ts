import { describe, expect, test } from "vitest";

import { changeDecimalToValue, changingDecimal } from "../src/animation/numbers.ts";
import { applyMatrix } from "../src/animation/transform.ts";
import type { TextMark } from "../src/marks.ts";
import * as bezier from "../src/math/bezier.ts";
import { linear } from "../src/math/rate.ts";
import { type Vec3, distance, matrix3, norm } from "../src/math/vec.ts";
import { BarChart, CATEGORICAL_PAINTS } from "../src/mobject/charts.ts";
import {
  Axes,
  ComplexPlane,
  NumberLine,
  NumberPlane,
  PolarPlane,
  ThreeDAxes,
  UnitInterval,
  decimalPlacesOf,
} from "../src/mobject/coordinates.ts";
import { FunctionGraph, ImplicitFunction, ParametricFunction } from "../src/mobject/functions.ts";
import { Dot, Line, Polygon } from "../src/mobject/geometry.ts";
import type { Mobject } from "../src/mobject/mobject.ts";
import { ComplexValueTracker, DecimalNumber, Integer, ValueTracker, Variable, formatNumber } from "../src/mobject/numbers.ts";
import { Text } from "../src/mobject/text.ts";
import { ArrowVectorField, StreamLines, streamLinesFlow } from "../src/mobject/vector-field.ts";
import { VERMILION, BLUE, YELLOW } from "../src/paint.ts";
import { record } from "../src/timeline/stage.ts";

const near = (actual: readonly number[], expected: readonly number[], digits = 6): void => {
  expect(actual.length).toBeGreaterThanOrEqual(expected.length);
  expected.forEach((value, at) => expect(actual[at], `coordinate ${at} of [${actual.join(", ")}]`).toBeCloseTo(value, digits));
};

/** The characters of every text of a family, in order. */
const texts = (mobject: Mobject): string[] => mobject.getFamily().flatMap((member) => (member instanceof Text ? [member.text] : []));

/** The area of a polygon of points given as coordinates, by the shoelace formula. */
const shoelace = (corners: readonly (readonly number[])[]): number => {
  let sum = 0;
  corners.forEach((p, at) => {
    const q = corners[(at + 1) % corners.length] as readonly number[];
    sum += (p[0] as number) * (q[1] as number) - (q[0] as number) * (p[1] as number);
  });
  return Math.abs(sum) / 2;
};

/** The least distance from a point to a path, sampled along its length. */
const distanceToPath = (points: bezier.Points, point: Vec3): number => {
  let best = Infinity;
  for (let index = 0; index < bezier.curveCount(points); index += 1) {
    const [a, h1, h2, b] = bezier.curveAt(points, index);
    for (let t = 0; t <= 1; t += 0.005) best = Math.min(best, distance(bezier.bezier(a, h1, h2, b, t), point));
  }
  return best;
};

describe("number lines", () => {
  test("map numbers to points and back, centered, after a move and a turn", () => {
    const line = new NumberLine({ xRange: [-2, 2, 0.5], length: 8 });
    near(line.n2p(-2), [-4, 0, 0]);
    near(line.n2p(1), [2, 0, 0]);
    expect(line.p2n([3, 5, 0])).toBeCloseTo(1.5, 9);
    expect(line.getUnitSize()).toBeCloseTo(2, 9);
    line.rotate(Math.PI / 2).shift([1, 0, 0]);
    near(line.n2p(1), [1, 2, 0]);
    expect(line.p2n([0, -4, 0])).toBeCloseTo(-2, 9);
    const right = new NumberLine({ xRange: [0, 10, 1] });
    near(right.n2p(0), [-5, 0, 0]);
    near(new UnitInterval().n2p(0.5), [0, 0, 0]);
  });

  test("ticks start at 0 with a step, come from d3-scale without one, and numbers are written", () => {
    const line = new NumberLine({ xRange: [-2, 2, 0.5], length: 8, includeNumbers: true });
    expect(line.getTickRange()).toEqual([-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]);
    expect(line.ticks.submobjects).toHaveLength(9);
    expect(texts(line.numbers)).toEqual(["−2.0", "−1.5", "−1.0", "−0.5", "0.0", "0.5", "1.0", "1.5", "2.0"]);
    // Each number sits under its tick; a minus sign does not push the digits off it.
    const two = line.numbers.submobjects[8] as Text;
    expect(two.getCenter()[0]).toBeCloseTo(4, 6);
    expect(two.getTop()[1]).toBeCloseTo(-0.25, 6);
    const minus = line.numbers.submobjects[0] as Text;
    expect(minus.getCenter()[0]).toBeLessThan(-4);
    expect(new NumberLine({ xRange: [0.3, 2.2, 0.5] }).getTickRange()).toEqual([0.3, 0.8, 1.3, 1.8]);
    expect(new NumberLine({ xRange: [0, 10], length: 5 }).getTickRange()).toEqual([0, 2, 4, 6, 8, 10]);
    expect(new NumberLine({ xRange: [-1, 1, 1], excludeOriginTick: true }).ticks.submobjects).toHaveLength(2);
    const elongated = new NumberLine({ xRange: [0, 2, 1], numbersWithElongatedTicks: [1] });
    expect((elongated.ticks.submobjects[1] as Line).getLength()).toBeCloseTo(0.4, 9);
    expect((elongated.ticks.submobjects[0] as Line).getLength()).toBeCloseTo(0.2, 9);
    expect(texts(new NumberLine({ xRange: [0, 4, 1] }).addLabels({ 1: "one", 3: "three" }).numbers)).toEqual(["one", "three"]);
    expect(decimalPlacesOf(0.25)).toBe(2);
    expect(decimalPlacesOf(2)).toBe(0);
  });

  test("a log line spreads powers evenly, takes ticks from d3-scale and writes powers", () => {
    const line = new NumberLine({ xRange: [1, 1000], scaling: "log", length: 6, includeNumbers: true });
    near(line.n2p(10), [-1, 0, 0]);
    expect(line.p2n([1, 0, 0])).toBeCloseTo(100, 6);
    expect(line.getTickRange()).toContain(20);
    expect(line.getTickRange()).toHaveLength(28);
    expect(texts(line.numbers)).toEqual(["10⁰", "10¹", "10²", "10³"]);
    expect(new NumberLine({ xRange: [1, 1000, 1], scaling: "log" }).getTickRange()).toEqual([1, 10, 100, 1000]);
    const axes = new Axes({ xRange: [0, 3, 1], yRange: [1, 100, 1], yAxisConfig: { scaling: "log" }, xLength: 3, yLength: 2 });
    near(axes.c2p(0, 10), axes.c2p(0, 1).map((value, at) => value + (at === 1 ? 1 : 0)));
    const growth = axes.plot((x) => 10 ** (x / 1.5));
    expect(distanceToPath(growth.points, axes.c2p(1.5, 10))).toBeLessThan(1e-3);
    expect(() => axes.c2p(1, 0)).toThrow("above 0");
  });
});

describe("axes", () => {
  const axes = new Axes({ xRange: [-3, 3, 1], yRange: [0, 9, 1], xLength: 6, yLength: 4.5 });
  const parabola = axes.plot((x) => x * x);

  test("map coordinates to points and back, with the middle of the ranges at the center", () => {
    near(axes.c2p(0, 4.5), [0, 0, 0]);
    near(axes.c2p(2, 4), [2, -0.25, 0]);
    near(axes.getOrigin(), axes.c2p(0, 0));
    near(axes.p2c(axes.c2p(-1.5, 7)), [-1.5, 7]);
    near(axes.coordsToPoint(1, 1, 0), axes.c2p(1, 1));
    near(axes.pointToPolar(axes.polarToPoint(2, Math.PI / 4)), [2, Math.PI / 4]);
    expect(axes.getXUnitSize()).toBeCloseTo(1, 9);
    expect(axes.getYUnitSize()).toBeCloseTo(0.5, 9);
  });

  test("label their axes and write their coordinates without 0", () => {
    const labels = axes.getAxisLabels("t", "d");
    expect(texts(labels)).toEqual(["t", "d"]);
    expect((labels.submobjects[0] as Text).italic).toBe(true);
    expect(labels.submobjects[0]?.getLeft()[0]).toBeGreaterThan(axes.xAxis.getEnd()[0]);
    axes.addCoordinates();
    expect(texts(axes.xAxis.numbers)).toEqual(["−3", "−2", "−1", "1", "2", "3"]);
    expect(texts(axes.yAxis.numbers)[0]).toBe("1");
    expect(axes.getCoordinateLabels()).toHaveLength(2);
    // The tick at 0 of a linear axis is left out, as in Manim.
    expect(axes.xAxis.ticks.submobjects).toHaveLength(6);
  });

  test("a parabola goes through its known points", () => {
    near(parabola.getStart(), axes.c2p(-3, 9));
    near(parabola.getEnd(), axes.c2p(3, 9));
    for (const x of [-2, -0.5, 1, 2.5]) expect(distanceToPath(parabola.points, axes.c2p(x, x * x))).toBeLessThan(1e-3);
    near(axes.i2gp(2, parabola), axes.c2p(2, 4));
    expect(axes.slopeOfTangent(1, parabola)).toBeCloseTo(2, 5);
    expect(axes.angleOfTangent(0, parabola)).toBeCloseTo(0, 5);
    // A curve with no function of x is searched along its path.
    const line = new Line(axes.c2p(-2, 1), axes.c2p(2, 5));
    near(axes.i2gp(0, line), axes.c2p(0, 3), 6);
    const derivative = axes.plotDerivativeGraph(parabola);
    near(axes.i2gp(1.5, derivative), axes.c2p(1.5, 3), 4);
    const antiderivative = axes.plotAntiderivativeGraph(axes.plot((x) => 2 * x), { yIntercept: 9 });
    near(axes.i2gp(0, antiderivative), axes.c2p(0, 0), 6);
  });

  test("a circle where x² + y² = 4 is 2 from the center", () => {
    const plane = new Axes({ xRange: [-3, 3, 1], yRange: [-3, 3, 1], xLength: 6, yLength: 6 });
    const circle = plane.plotImplicitCurve((x, y) => x * x + y * y - 4);
    expect(bezier.subpaths(circle.points)).toHaveLength(1);
    for (let t = 0; t <= 1; t += 0.01) expect(norm(bezier.pointAtProportion(circle.points, t))).toBeCloseTo(2, 3);
    const parametric = plane.plotParametricCurve((t) => [2 * Math.cos(t), 2 * Math.sin(t)], { tRange: [0, Math.PI, 0.05] });
    near(parametric.getEnd(), [-2, 0, 0]);
    const rose = plane.plotPolarGraph((theta) => 2 * Math.cos(2 * theta));
    near(rose.getStart(), [2, 0, 0]);
  });

  test("the area under a graph and its Riemann sums are near the integral", () => {
    const area = axes.getArea(parabola, { xRange: [0, 2] });
    expect(area).toBeInstanceOf(Polygon);
    expect(shoelace(area.getVertices().map((point) => axes.p2c(point)))).toBeCloseTo(8 / 3, 3);
    const line = axes.plot((x) => x + 4);
    const between = axes.getArea(line, { xRange: [0, 2], boundedGraph: parabola });
    // The area between x + 4 and x² from 0 to 2 is 10 - 8/3.
    expect(shoelace(between.getVertices().map((point) => axes.p2c(point)))).toBeCloseTo(10 - 8 / 3, 3);
    const rectangles = axes.getRiemannRectangles(parabola, { xRange: [0, 2], dx: 0.1, inputSampleType: "center", widthScaleFactor: 1 });
    expect(rectangles.submobjects).toHaveLength(20);
    const sum = rectangles.submobjects.reduce((total, rectangle) => total + shoelace((rectangle as Polygon).getVertices().map((point) => axes.p2c(point))), 0);
    expect(Math.abs(sum - 8 / 3)).toBeLessThan(0.002);
    const left = axes.getRiemannRectangles(parabola, { xRange: [0, 2], dx: 0.5 });
    const leftSum = left.submobjects.reduce((total, rectangle) => total + shoelace((rectangle as Polygon).getVertices().map((point) => axes.p2c(point))), 0);
    expect(leftSum).toBeCloseTo((0 + 0.25 + 1 + 2.25) * 0.5 * 1.001, 6);
    const signed = new Axes({ xRange: [0, 2, 1], yRange: [-1, 1, 1] });
    const below = signed.getRiemannRectangles(signed.plot((x) => x - 1), { dx: 0.5 });
    expect((below.submobjects[0] as Polygon).fillPaint).toBe(VERMILION);
    expect((below.submobjects[3] as Polygon).fillPaint).not.toBe(VERMILION);
  });

  test("a secant joins two points of the graph, with its run and its rise", () => {
    const group = axes.getSecantSlopeGroup(1, parabola, { dx: 1, dxLabel: "dx", dyLabel: "dy", secantLineLength: 4 });
    near(group.dxLine.getStart(), axes.c2p(1, 1));
    near(group.dxLine.getEnd(), axes.c2p(2, 1));
    near(group.dfLine.getEnd(), axes.c2p(2, 4));
    const [x0 = 0, y0 = 0] = axes.p2c(group.secantLine?.getStart() ?? [0, 0, 0]);
    const [x1 = 0, y1 = 0] = axes.p2c(group.secantLine?.getEnd() ?? [0, 0, 0]);
    expect((y1 - y0) / (x1 - x0)).toBeCloseTo(3, 6);
    expect(group.secantLine?.getLength()).toBeCloseTo(4, 6);
    expect(texts(group)).toEqual(["dx", "dy"]);
  });

  test("draw lines to points, a T label and a label of the graph", () => {
    const point = axes.c2p(2, 4);
    const vertical = axes.getVerticalLine(point);
    near(vertical.getStart(), axes.c2p(2, 0));
    near(axes.getHorizontalLine(point).getStart(), axes.c2p(0, 4));
    expect(axes.getLinesToPoint(point).submobjects).toHaveLength(2);
    expect(axes.getVerticalLinesToGraph(parabola, { xRange: [0, 2], numLines: 5 }).submobjects).toHaveLength(5);
    const t = axes.getTLabel(2, parabola, { label: "t" });
    expect(texts(t)).toEqual(["t"]);
    const label = axes.getGraphLabel(parabola, "x²", { xVal: 2, dot: true });
    expect(texts(label)).toEqual(["x²"]);
    const graph = axes.plotLineGraph([0, 1, 2], [1, 3, 2]);
    expect(graph.vertexDots.submobjects).toHaveLength(3);
    near(graph.line.getEnd(), axes.c2p(2, 2));
  });

  test("axes in space put z out of the screen", () => {
    const space = new ThreeDAxes({ xLength: 6, yLength: 6, zLength: 6, xRange: [-3, 3, 1], yRange: [-3, 3, 1], zRange: [-3, 3, 1] });
    near(space.c2p(0, 0, 1), [0, 0, 1]);
    near(space.c2p(1, 2, 3), [1, 2, 3]);
    near(space.p2c([1, -2, 0.5]), [1, -2, 0.5]);
    expect(space.getAxes()).toHaveLength(3);
    expect(texts(space.getAxisLabels())).toEqual(["x", "y", "z"]);
  });
});

describe("planes", () => {
  test("a plane under applyMatrix maps coordinates to the sheared points, and back", () => {
    let plane: NumberPlane | null = null;
    const timeline = record((stage) => {
      plane = new NumberPlane({ xRange: [-4, 4, 1], yRange: [-3, 3, 1] });
      stage.add(plane);
      stage.play(applyMatrix(matrix3([[1, 1], [0, 1]]), plane), { rateFunc: linear });
    });
    const shown = plane as unknown as NumberPlane;
    timeline.seek(timeline.durationMs);
    near(shown.c2p(1, 1), [2, 1, 0]);
    near(shown.p2c([2, 1, 0]), [1, 1]);
    timeline.seek(500);
    near(shown.c2p(0, 1), [0.5, 1, 0]);
    timeline.seek(0);
    near(shown.c2p(1, 1), [1, 1, 0]);
    // The grid has a line at each unit of each axis.
    expect(shown.backgroundLines.submobjects).toHaveLength(9 + 7);
    const before = JSON.stringify(timeline.frameAt(700));
    timeline.frameAt(100);
    timeline.frameAt(1000);
    expect(JSON.stringify(timeline.frameAt(700))).toBe(before);
  });

  test("faded lines sit between the lines of the grid, and a plane bends after it is prepared", () => {
    const plane = new NumberPlane({ xRange: [-2, 2, 1], yRange: [-1, 1, 1], fadedLineRatio: 2 });
    expect(plane.backgroundLines.submobjects).toHaveLength(5 + 3);
    expect(plane.fadedLines.submobjects).toHaveLength(4 + 2);
    expect((plane.fadedLines.submobjects[0] as Line).strokeWidth).toBeCloseTo(0.5, 9);
    plane.prepareForNonlinearTransform(20);
    expect(bezier.curveCount((plane.backgroundLines.submobjects[0] as Line).points)).toBe(20);
    const vector = plane.getVector([1, 1]);
    near(vector.getStart(), plane.c2p(0, 0));
    near(vector.tip.points[0] as Vec3, plane.c2p(1, 1));
  });

  test("the complex plane writes i, and polar planes write angles", () => {
    const complex = new ComplexPlane({ xRange: [-2, 2, 1], yRange: [-2, 2, 1] }).addCoordinates();
    near(complex.n2p([1, 2]), complex.c2p(1, 2));
    near(complex.p2n(complex.n2p([-1.5, 0.5])), [-1.5, 0.5]);
    expect(texts(complex.yAxis.numbers)).toEqual(["−2i", "−i", "i", "2i"]);
    const polar = new PolarPlane({ radiusMax: 3 }).addCoordinates();
    near(polar.polarToPoint(2, Math.PI / 2), [0, 2, 0]);
    near(polar.pointToPolar([0, -1, 0]), [1, -Math.PI / 2]);
    const angles = texts(polar.azimuthLabels);
    expect(angles.slice(0, 6)).toEqual(["0", "π/10", "π/5", "3π/10", "2π/5", "π/2"]);
    expect(angles[10]).toBe("π");
    expect(texts(polar.xAxis.numbers)).toEqual(["1", "2", "3"]);
    expect(polar.backgroundLines.submobjects).toHaveLength(3 + 20);
    const degrees = new PolarPlane({ radiusMax: 2, azimuthUnits: "degrees", azimuthStep: 8 }).addCoordinates();
    expect(texts(degrees.azimuthLabels).slice(0, 3)).toEqual(["0°", "45°", "90°"]);
    expect(new PolarPlane({ azimuthCompactFraction: false }).getAzimuthLabelText(0.375)).toBe("3/4π");
    expect(new PolarPlane({ azimuthUnits: "TAU radians" }).getAzimuthLabelText(0.25)).toBe("τ/4");
  });
});

describe("numbers", () => {
  test("a number is written with its sign, its commas and its unit", () => {
    expect(formatNumber(-1234.5, { numDecimalPlaces: 1 })).toBe("−1,234.5");
    expect(formatNumber(-0.001)).toBe("0.00");
    expect(formatNumber(3, { includeSign: true, unit: " m" })).toBe("+3.00 m");
    expect(new Integer(12345.6).text).toBe("12,346");
    const decimal = new DecimalNumber(1, { numDecimalPlaces: 1 });
    const left = decimal.getLeft()[0];
    decimal.setValue(1000);
    expect(decimal.text).toBe("1,000.0");
    expect(decimal.getLeft()[0]).toBeCloseTo(left, 9);
  });

  test("a number animated through a recording shows the number in between, the same after seeking", () => {
    let shown: DecimalNumber | null = null;
    const timeline = record((stage) => {
      const number = new DecimalNumber(0, { numDecimalPlaces: 1 });
      number.name = "n";
      shown = number;
      stage.add(number);
      stage.play(number.animate.setValue(10), { rateFunc: linear });
      stage.play(changeDecimalToValue(number, 20), { rateFunc: linear });
      stage.play(changingDecimal(number, (alpha) => 100 * alpha * alpha), { rateFunc: linear });
    });
    const text = (time: number): string => (timeline.frameAt(time).marks.find((mark) => mark.key === "n") as TextMark).text;
    expect(text(0)).toBe("0.0");
    expect(text(500)).toBe("5.0");
    expect(text(1250)).toBe("12.5");
    expect(text(2500)).toBe("25.0");
    expect(text(3000)).toBe("100.0");
    const half = JSON.stringify(timeline.frameAt(500));
    timeline.frameAt(2900);
    timeline.frameAt(100);
    expect(JSON.stringify(timeline.frameAt(500))).toBe(half);
    timeline.seek(0);
    const left = (shown as unknown as DecimalNumber).getLeft()[0];
    timeline.seek(1700);
    expect((shown as unknown as DecimalNumber).getLeft()[0]).toBeCloseTo(left, 9);
  });

  test("a value tracker drives an updater, and a variable follows its tracker", () => {
    let dot: Dot | null = null;
    let axes: Axes | null = null;
    const timeline = record((stage) => {
      const made = new Axes({ xRange: [0, 4, 1], yRange: [0, 2, 1], xLength: 4, yLength: 2 });
      const x = new ValueTracker(0);
      const follower = new Dot();
      follower.addUpdater((m) => m.moveTo(made.c2p(x.getValue(), 1)));
      axes = made;
      dot = follower;
      stage.add(made, x, follower);
      stage.play(x.animate.setValue(4), { rateFunc: linear });
      stage.play(x.animate.incrementValue(-2), { rateFunc: linear });
      const variable = new Variable(0.5, "x", { numDecimalPlaces: 2 });
      variable.name = "variable";
      stage.add(variable);
      stage.play(variable.tracker.animate.setValue(2), { rateFunc: linear });
    });
    const placed = (time: number): Vec3 => {
      timeline.seek(time);
      return (dot as unknown as Dot).getCenter();
    };
    near(placed(500), (axes as unknown as Axes).c2p(2, 1));
    near(placed(1500), (axes as unknown as Axes).c2p(3, 1));
    near(placed(2000), (axes as unknown as Axes).c2p(2, 1));
    const value = timeline.frameAt(2500).marks.filter((mark): mark is TextMark => mark.kind === "text" && mark.key.startsWith("variable"));
    expect(value.map((mark) => mark.text)).toEqual(["x", "=", "1.25"]);
    const z = new ComplexValueTracker([1, 2]).incrementComplex([1, -1]);
    expect(z.getComplex()).toEqual([2, 1]);
    expect(new ValueTracker(1).incrementValue(2).getValue()).toBe(3);
  });
});

describe("functions", () => {
  test("a curve breaks at a discontinuity and refuses a point that is not finite", () => {
    const hyperbola = new ParametricFunction((t) => [t, 1 / t, 0], { tRange: [-2, 2, 0.1], discontinuities: [0], dt: 0.05 });
    expect(bezier.subpaths(hyperbola.points)).toHaveLength(2);
    expect(() => new ParametricFunction((t) => [t, 1 / t, 0], { tRange: [-1, 1, 0.5] })).toThrow("discontinuities");
    expect(() => new ParametricFunction((t) => [t, t, 0], { tRange: [0, 1, 0] })).toThrow("step above 0");
    expect(() => new ParametricFunction((t) => [t, t, 0], { tRange: [0, 1e9, 1] })).toThrow("larger step");
    expect(() => new ParametricFunction((t) => [t, t, 0], { tRange: [-1, 1], scaling: "log" })).toThrow("above 0");
    const sine = new FunctionGraph(Math.sin, { xRange: [0, Math.PI] });
    expect(sine.strokePaint).toBe(YELLOW);
    near(sine.getEnd(), [Math.PI, 0, 0]);
    expect(() => new ImplicitFunction((x, y) => x + y, { resolution: 1 })).toThrow("resolution");
    expect(() => new ImplicitFunction((x, y) => x + y, { xRange: [1, 0] })).toThrow("greater end");
    expect(() => new ImplicitFunction(() => Number.NaN, { xRange: [0, 1], yRange: [0, 1], resolution: 2 })).toThrow("no number");
  });
});

describe("charts", () => {
  test("bars start at zero, take the categorical paints, and change their values", () => {
    let chart: BarChart | null = null;
    const timeline = record((stage) => {
      chart = new BarChart([3, -1, 2], { barNames: ["a", "b", "c"], yRange: [-2, 4, 1] });
      stage.add(chart);
      stage.play(chart.animate.changeBarValues([1, -1, 4]), { rateFunc: linear });
    });
    const made = chart as unknown as BarChart;
    timeline.seek(0);
    const [first, second] = made.bars.submobjects as Polygon[];
    expect(first?.getBottom()[1]).toBeCloseTo(made.c2p(0, 0)[1], 9);
    expect(first?.getTop()[1]).toBeCloseTo(made.c2p(0, 3)[1], 9);
    expect(second?.getTop()[1]).toBeCloseTo(made.c2p(0, 0)[1], 9);
    expect(second?.getBottom()[1]).toBeCloseTo(made.c2p(0, -1)[1], 9);
    expect(first?.getCenter()[0]).toBeCloseTo(made.c2p(0.5, 0)[0], 9);
    expect(made.bars.submobjects.map((bar) => (bar as Polygon).fillPaint)).toEqual(CATEGORICAL_PAINTS.slice(0, 3));
    expect(texts(made.xLabels as Mobject)).toEqual(["a", "b", "c"]);
    expect(texts(made.getBarLabels())).toEqual(["3", "−1", "2"]);
    timeline.seek(500);
    expect(first?.getTop()[1]).toBeCloseTo(made.c2p(0, 2)[1], 9);
    timeline.seek(timeline.durationMs);
    expect(made.barValues).toEqual([1, -1, 4]);
    expect(first?.getBottom()[1]).toBeCloseTo(made.c2p(0, 0)[1], 9);
    const automatic = new BarChart([0.4, 2.7]);
    expect(automatic.yAxis.xMin).toBe(0);
    expect(automatic.yAxis.xMax).toBe(3);
  });
});

describe("vector fields", () => {
  test("arrows show the field, sized by a length function and painted by magnitude", () => {
    const field = new ArrowVectorField(([x, y]) => [-y, x, 0], { xRange: [-1, 1, 1], yRange: [-1, 1, 1] });
    expect(field.submobjects).toHaveLength(9);
    const right = field.getVector([1, 0, 0]);
    near(right.getStart(), [1, 0, 0]);
    near(right.tip.points[0] as Vec3, [1, 0.45 / (1 + Math.exp(-1)), 0]);
    expect(right.strokePaint).toEqual({ mix: [BLUE, YELLOW, 0.5] });
    const single = new ArrowVectorField(() => [1, 0, 0], { xRange: [0, 1, 1], yRange: [0, 0, 1], color: BLUE });
    expect(single.submobjects.map((arrow) => (arrow as Line).strokePaint)).toEqual([BLUE, BLUE]);
    const axes = new Axes({ xRange: [0, 2, 1], yRange: [0, 2, 1], xLength: 4, yLength: 4 });
    const fitted = new ArrowVectorField(() => [0.5, 0, 0], { xRange: [1, 1, 1], yRange: [1, 1, 1] }).fitToCoordinateSystem(axes);
    near(fitted.submobjects[0]?.getStart() ?? [0, 0, 0], axes.c2p(1, 1));
  });

  test("stream lines follow the field from a seeded grid, and their flow is the same after seeking", () => {
    const rotation = ([x, y]: Vec3): Vec3 => [-y, x, 0];
    const lines = new StreamLines(rotation, { xRange: [-2, 2, 1], yRange: [-2, 2, 1], virtualTime: 2 });
    const again = new StreamLines(rotation, { xRange: [-2, 2, 1], yRange: [-2, 2, 1], virtualTime: 2 });
    expect(again.getStreamLines().map((line) => line.points)).toEqual(lines.getStreamLines().map((line) => line.points));
    const other = new StreamLines(rotation, { xRange: [-2, 2, 1], yRange: [-2, 2, 1], virtualTime: 2, seed: 7 });
    expect(other.getStreamLines()[0]?.points).not.toEqual(lines.getStreamLines()[0]?.points);
    for (const line of lines.getStreamLines()) {
      const radius = norm(line.points[0] as Vec3);
      for (let at = 0; at < line.points.length; at += 4) expect(Math.abs(norm(line.points[at] as Vec3) - radius)).toBeLessThan(1e-3);
      expect(line.duration).toBeCloseTo(2, 9);
    }
    let shown: StreamLines | null = null;
    const timeline = record((stage) => {
      const flow = new StreamLines(rotation, { xRange: [-1, 1, 1], yRange: [-1, 1, 1], virtualTime: 2 });
      flow.name = "flow";
      shown = flow;
      stage.play(streamLinesFlow(flow, { runTime: 2 }));
      stage.wait(0.5);
    });
    const at = JSON.stringify(timeline.frameAt(700));
    timeline.frameAt(1900);
    timeline.frameAt(0);
    expect(JSON.stringify(timeline.frameAt(700))).toBe(at);
    timeline.seek(700);
    const partial = bezier.pathLength((shown as unknown as StreamLines).getStreamLines()[1]?.points ?? []);
    timeline.seek(2200);
    const whole = bezier.pathLength((shown as unknown as StreamLines).getStreamLines()[1]?.points ?? []);
    expect(partial).toBeLessThan(whole * 0.5);
  });
});

describe("errors say what is wrong and what to do", () => {
  test("number lines, axes and planes", () => {
    expect(() => new NumberLine({ xRange: [2, 1] })).toThrow("greater end");
    expect(() => new NumberLine({ xRange: [0, 1, 0] })).toThrow("step");
    expect(() => new NumberLine({ xRange: [0, 1, 1], length: 0 })).toThrow("length");
    expect(() => new NumberLine({ xRange: [0, 100], scaling: "log" })).toThrow("above 0");
    expect(() => new NumberLine({ xRange: [1, 100], scaling: "log", base: 1 })).toThrow("base");
    expect(() => new NumberLine({ xRange: [0, 1e6, 1] })).toThrow("larger step");
    expect(() => new NumberLine({ xRange: [1, 10], scaling: "log" }).n2p(-1)).toThrow("above 0");
    expect(() => new NumberLine().n2p(Number.NaN)).toThrow("finite");
    expect(() => new NumberLine().scale(0).p2n([0, 0, 0])).toThrow("no length");
    const axes = new Axes({ xRange: [-2, 2, 1], yRange: [-2, 2, 1] });
    expect(() => axes.c2p(1, 1, 2)).toThrow("ThreeDAxes");
    expect(() => axes.getAxis(2)).toThrow("no axis 2");
    expect(() => axes.plotLineGraph([1, 2], [1])).toThrow("as many");
    expect(() => axes.i2gp(5, new Line(axes.c2p(-1, 0), axes.c2p(1, 1)))).toThrow("not in the range");
    expect(() => axes.i2gp(0, axes.plot((x) => 1 / (x - 0.05)))).not.toThrow();
    expect(() => axes.plotDerivativeGraph(new Line())).toThrow("axes.plot");
    const graph = axes.plot((x) => x);
    expect(() => axes.getArea(graph, { xRange: [-2, -1], boundedGraph: axes.plot((x) => x, { xRange: [1, 2] }) })).toThrow("does not meet");
    expect(() => axes.getRiemannRectangles(graph, { dx: 0 })).toThrow("dx");
    expect(() => axes.getRiemannRectangles(graph, { dx: 1e-4 })).toThrow("larger dx");
    expect(() => axes.plot((x) => Math.sqrt(x))).toThrow("discontinuities");
    const log = new Axes({ xRange: [1, 10], xAxisConfig: { scaling: "log" } });
    expect(() => log.plotImplicitCurve((x, y) => x - y)).toThrow("linear axes");
    expect(() => new NumberPlane({ xAxisConfig: { scaling: "log" }, xRange: [1, 10] })).toThrow("linear");
    expect(() => new NumberPlane({ fadedLineRatio: 0 })).toThrow("fadedLineRatio");
    const folded = new Axes({ xRange: [-1, 1, 1], yRange: [-1, 1, 1] }).applyMatrix(matrix3([[1, 1], [1, 1]]));
    expect(() => (folded as Axes).p2c([1, 1, 0])).toThrow("point the same way");
    expect(() => new PolarPlane({ azimuthUnits: "turns" as never })).toThrow("azimuthUnits");
    expect(() => new PolarPlane({ azimuthDirection: "up" as never })).toThrow("azimuthDirection");
    expect(() => new PolarPlane({ azimuthStep: 0 })).toThrow("azimuthStep");
  });

  test("charts, fields and numbers", () => {
    expect(() => new BarChart([])).toThrow("at least one");
    expect(() => new BarChart([1, Number.NaN])).toThrow("finite");
    expect(() => new BarChart([1, 2], { barNames: ["a"] })).toThrow("one name for each value");
    expect(() => new BarChart([1, 2], { yRange: [1, 5] })).toThrow("start at zero");
    expect(() => new BarChart([1, 2], { barWidth: 0 })).toThrow("barWidth");
    expect(() => new BarChart([1, 2]).changeBarValues([1, 2, 3])).toThrow("2 bars");
    expect(() => new BarChart([1, 2]).changeBarValues([Number.POSITIVE_INFINITY])).toThrow("finite");
    expect(() => new ArrowVectorField(([x]) => [1 / x, 0, 0], { xRange: [0, 1, 1], yRange: [0, 0, 1] })).toThrow("not finite");
    expect(() => new ArrowVectorField(() => [1, 0, 0], { xRange: [0, 1000, 0.01] })).toThrow("larger step");
    expect(() => new ArrowVectorField(() => [1, 0, 0], { xRange: [1, 0] })).toThrow("x range");
    expect(() => new StreamLines(() => [1, 0, 0], { dt: 0 })).toThrow("dt");
    expect(() => new StreamLines(() => [1, 0, 0], { nRepeats: 0 })).toThrow("nRepeats");
    const short = new StreamLines(([x, y]) => [-y, x, 0], { xRange: [0, 1, 1], yRange: [0, 0, 1], virtualTime: 1 });
    expect(() => streamLinesFlow(short, { flowSpeed: 10 })).toThrow("three times a second");
    expect(() => streamLinesFlow(short, { timeWidth: 2 })).toThrow("timeWidth");
    expect(() => new DecimalNumber(Number.NaN)).toThrow("finite");
    expect(() => new DecimalNumber(1, { numDecimalPlaces: 1.5 })).toThrow("numDecimalPlaces");
    expect(() => changingDecimal(new Text("1") as unknown as DecimalNumber, () => 1)).toThrow("ValueTracker");
  });
});
