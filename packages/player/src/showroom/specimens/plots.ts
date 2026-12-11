// The specimens of axes and plots: number lines, curves given by a function, a parameter or an
// equation, the three planes, axes with a secant, a line graph and a bar chart.
import {
  ACCENT,
  Axes,
  BLUE,
  BarChart,
  ComplexPlane,
  Dot,
  FunctionGraph,
  Group,
  ImplicitFunction,
  LineGraph,
  NumberLine,
  NumberPlane,
  ORANGE,
  PI,
  ParametricFunction,
  PolarPlane,
  SecantSlopeGroup,
  TAU,
  TEAL,
  Text,
  UP,
  UnitInterval,
  ValueTracker,
  VERMILION,
  create,
  fadeIn,
  fadeOut,
  laggedStart,
  rate,
  replacementTransform,
  transform,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** A name of the engine, written in the monospaced face at the top of the frame. */
const apiName = (words: string): Text => new Text(words, { fontSize: 40, family: "mono" }).toEdge(UP, 0.5);

const numberLines: Specimen = {
  id: "plots-number-lines",
  area: "plots",
  title: "A number line and the unit interval",
  description: "A NumberLine from -5 to 5 with its numbers, and under it a UnitInterval from 0 to 1 in tenths. A dot marks 2.5 on the first and 0.7 on the second.",
  shows: ["NumberLine", "UnitInterval"],
  construct(stage) {
    const line = new NumberLine({ xRange: [-5, 5, 1], length: 11, includeNumbers: true, includeTip: true }).shift([0, 1.1, 0]);
    const lineName = new Text("NumberLine", { fontSize: 36, family: "mono" }).nextTo(line, UP, { buff: 0.4 });
    const unit = new UnitInterval({ includeNumbers: true, fontSize: 32 }).shift([0, -1.6, 0]);
    const unitName = new Text("UnitInterval", { fontSize: 36, family: "mono" }).nextTo(unit, UP, { buff: 0.4 });
    const onLine = new Dot({ point: line.n2p(2.5), radius: 0.14, color: ACCENT });
    const onUnit = new Dot({ point: unit.n2p(0.7), radius: 0.14, color: ORANGE });

    stage.nextSection("Two lines");
    stage.play(create(line), write(lineName), { runTime: 1.5, caption: "A number line from -5 to 5, a tick at every whole number." });
    stage.play(create(unit), write(unitName), { runTime: 1.5, caption: "The unit interval runs from 0 to 1, a tick at every tenth." });

    stage.nextSection("Numbers to points");
    stage.play(fadeIn(onLine, { scale: 0.2 }), fadeIn(onUnit, { scale: 0.2 }), { caption: "Each line turns a number into a point: 2.5 on one, 0.7 on the other." });
    stage.wait(1);
  },
};

const curves: Specimen = {
  id: "plots-curves",
  area: "plots",
  title: "Curves of a function, a parameter and an equation",
  description:
    "A FunctionGraph draws y = 1.5 sin x across the frame, then turns into a ParametricFunction, a Lissajous figure traced by a parameter t, and then into an ImplicitFunction, the oval where an equation in x and y is zero.",
  shows: ["FunctionGraph", "ParametricFunction", "ImplicitFunction"],
  construct(stage) {
    const graph = new FunctionGraph((x) => 1.5 * Math.sin(x), { xRange: [-2 * PI, 2 * PI], color: BLUE, strokeWidth: 6 });
    const lissajous = new ParametricFunction((t) => [3 * Math.sin(2 * t), 2.4 * Math.sin(3 * t), 0], { tRange: [0, TAU, 0.01], color: ORANGE, strokeWidth: 6 });
    // A Cassini oval: the points whose distances to (-2.4, 0) and (2.4, 0) multiply to 2.45².
    const a = 2.4;
    const b = 2.45;
    const oval = new ImplicitFunction((x, y) => (x * x + y * y) ** 2 - 2 * a * a * (x * x - y * y) - (b ** 4 - a ** 4), {
      xRange: [-4, 4],
      yRange: [-2.5, 2.5],
      color: TEAL,
      strokeWidth: 6,
    });
    const graphName = apiName("FunctionGraph: y = f(x)");
    const lissajousName = apiName("ParametricFunction: (x(t), y(t))");
    const ovalName = apiName("ImplicitFunction: f(x, y) = 0");

    stage.nextSection("A function");
    stage.play(create(graph), write(graphName), { runTime: 1.5, caption: "The graph of a function: one y for each x, from left to right." });
    stage.wait(0.4);

    stage.nextSection("A parameter");
    stage.play(replacementTransform(graph, lissajous), replacementTransform(graphName, lissajousName), {
      runTime: 1.5,
      caption: "A curve of a parameter: x and y both follow t, so the curve can cross itself.",
    });
    stage.wait(0.4);

    stage.nextSection("An equation");
    stage.play(replacementTransform(lissajous, oval), replacementTransform(lissajousName, ovalName), {
      runTime: 1.5,
      caption: "A curve of an equation: every point where the function of x and y is zero.",
    });
    stage.wait(1);
  },
};

const planes: Specimen = {
  id: "plots-planes",
  area: "plots",
  title: "Three planes",
  description:
    "A NumberPlane with the point (3, 2), a ComplexPlane where the same point is the number 3 + 2i, and a PolarPlane of rings and rays where a point stands at radius 2.5 and angle π/4.",
  shows: ["NumberPlane", "ComplexPlane", "PolarPlane"],
  construct(stage) {
    const ranges = { xRange: [-6, 6, 1] as const, yRange: [-3, 3, 1] as const, xLength: 12, yLength: 6 };
    const below: [number, number, number] = [0, -0.4, 0];

    const numberPlane = new NumberPlane(ranges).shift(below);
    const numberDot = new Dot({ point: numberPlane.c2p(3, 2), radius: 0.12, color: ACCENT });
    const numberLabel = new Text("(3, 2)", { fontSize: 36, color: ACCENT }).nextTo(numberDot, UP, { buff: 0.15 });
    const first = new Group(numberPlane, numberDot, numberLabel);

    const complexPlane = new ComplexPlane(ranges).addCoordinates().shift(below);
    const complexDot = new Dot({ point: complexPlane.n2p([3, 2]), radius: 0.12, color: ACCENT });
    const complexLabel = new Text("3 + 2i", { fontSize: 36, color: ACCENT }).nextTo(complexDot, UP, { buff: 0.15 });
    const second = new Group(complexPlane, complexDot, complexLabel);

    const polarPlane = new PolarPlane({ radiusMax: 3, size: 6 }).addCoordinates().shift(below);
    const polarDot = new Dot({ point: polarPlane.pr2pt(2.5, PI / 4), radius: 0.12, color: ACCENT });

    const names = [apiName("NumberPlane"), apiName("ComplexPlane"), apiName("PolarPlane")] as const;

    stage.nextSection("NumberPlane");
    stage.play(create(numberPlane), write(names[0]), { runTime: 1.5, caption: "A plane of x and y, with a grid in steps of 1." });
    stage.play(fadeIn(numberDot), fadeIn(numberLabel), { caption: "The point 3 across and 2 up." });

    stage.nextSection("ComplexPlane");
    stage.play(fadeOut(first), transform(names[0], names[1]), { runTime: 0.6 });
    stage.play(fadeIn(second), { caption: "On the complex plane the same point is the number 3 + 2i." });
    stage.wait(0.6);

    stage.nextSection("PolarPlane");
    stage.play(fadeOut(second), transform(names[0], names[2]), { runTime: 0.6 });
    stage.play(create(polarPlane), fadeIn(polarDot), { runTime: 1.5, caption: "A polar plane places a point by its distance from the center and its angle." });
    stage.wait(1);
  },
};

const secant: Specimen = {
  id: "plots-axes",
  area: "plots",
  title: "Axes, a curve and a secant",
  description:
    "Axes with their numbers plot the curve y = 0.35x². A SecantSlopeGroup through x = 1 shows the run dx, the rise dy and the secant line, which turns toward the tangent as dx shrinks from 2.5 to 0.4.",
  shows: ["Axes", "SecantSlopeGroup"],
  construct(stage) {
    const axes = new Axes({
      xRange: [-1, 5, 1],
      yRange: [-1, 6, 1],
      xLength: 7.5,
      yLength: 5.6,
      axisConfig: { includeNumbers: true, numbersToExclude: [0], fontSize: 32 },
    }).shift([-1.9, -0.6, 0]);
    const curve = axes.plot((x) => 0.35 * x * x, { xRange: [-1, 4.1], color: BLUE, strokeWidth: 5 });
    const dx = new ValueTracker(2.5);
    const slope = (): SecantSlopeGroup =>
      axes.getSecantSlopeGroup(1, curve, { dx: dx.getValue(), secantLineLength: 4.5, secantLineColor: VERMILION, ...(dx.getValue() > 0.9 ? { dxLabel: "dx", dyLabel: "dy" } : {}) });
    const group = slope();
    group.addUpdater((mobject) => mobject.become(slope()));
    const axesName = new Text("Axes", { fontSize: 40, family: "mono" }).moveTo([4.6, 2, 0]);
    const groupName = new Text("SecantSlopeGroup", { fontSize: 36, family: "mono", color: VERMILION }).moveTo([4.6, 1.2, 0]);

    stage.nextSection("The axes");
    stage.play(create(axes), write(axesName), { runTime: 1.5, caption: "Axes map coordinates to points of the frame." });
    stage.play(create(curve), { caption: "They plot the curve y = 0.35 x squared." });

    stage.nextSection("The secant");
    stage.play(create(group), write(groupName), { caption: "A secant through x = 1: the run dx, the rise dy and the line through both points." });
    stage.play(dx.animate.setValue(0.4), { runTime: 2.5, rateFunc: rate.smooth, caption: "As dx shrinks the secant turns toward the tangent at x = 1." });
    stage.wait(0.8);
  },
};

const lineGraph: Specimen = {
  id: "plots-line-graph",
  area: "plots",
  title: "A line graph of measured points",
  description: "Axes from week 0 to week 6 plot seven measured values as a LineGraph: a line through the points and a dot at each.",
  shows: ["LineGraph"],
  construct(stage) {
    const axes = new Axes({
      xRange: [0, 6, 1],
      yRange: [0, 10, 2],
      xLength: 9,
      yLength: 5,
      axisConfig: { includeNumbers: true, fontSize: 32 },
    }).shift([0, -0.5, 0]);
    const labels = axes.getAxisLabels("week", "visits");
    const graph: LineGraph = axes.plotLineGraph([0, 1, 2, 3, 4, 5, 6], [2, 3.5, 3, 6, 5.5, 8, 9], { lineColor: BLUE, strokeWidth: 5, addVertexDots: true, vertexDotRadius: 0.1 });
    graph.vertexDots.setColor(ORANGE);
    const name = new Text("axes.plotLineGraph", { fontSize: 40, family: "mono" }).toEdge(UP, 0.4);

    stage.nextSection("The axes");
    stage.play(create(axes), fadeIn(labels), write(name), { runTime: 1.5, caption: "Axes of weeks across and visits up." });

    stage.nextSection("The line graph");
    stage.play(laggedStart([...graph.vertexDots.submobjects].map((dot) => fadeIn(dot, { scale: 0.2 })), { lagRatio: 0.3 }), { runTime: 1.5, caption: "A dot for each measured value." });
    stage.play(create(graph.line), { runTime: 1.5, caption: "A line joins the dots in order, so the trend reads at a glance." });
    stage.wait(1);
  },
};

const barChart: Specimen = {
  id: "plots-bar-chart",
  area: "plots",
  title: "A bar chart whose values change",
  description: "A BarChart of four regions, each bar with its value written above it. The bars then grow and shrink to four new values, passing through the values in between.",
  shows: ["BarChart"],
  construct(stage) {
    const chart = new BarChart([3, 5, 2, 6], {
      barNames: ["north", "south", "east", "west"],
      barColors: [BLUE, ORANGE, TEAL, VERMILION],
      yRange: [0, 8, 2],
      xLength: 8,
      yLength: 5,
      axisConfig: { fontSize: 32 },
    }).shift([0, -0.4, 0]);
    const before = chart.getBarLabels({ fontSize: 32 });
    const name = new Text("BarChart", { fontSize: 40, family: "mono" }).toEdge(UP, 0.4);

    stage.nextSection("The chart");
    stage.play(create(chart), write(name), { runTime: 1.5, caption: "Four bars, each from zero up to its value." });
    stage.play(fadeIn(before, { shift: [0, -0.2, 0] }), { caption: "Each bar carries its value." });

    stage.nextSection("New values");
    stage.play(fadeOut(before), chart.animate.changeBarValues([5, 2, 7, 4]), { runTime: 2, caption: "New values arrive, and every bar grows or shrinks to meet them." });
    const after = chart.getBarLabels({ fontSize: 32 });
    stage.play(fadeIn(after, { shift: [0, -0.2, 0] }), { runTime: 0.8 });
    stage.wait(1);
  },
};

/** The specimens of the area "plots". */
export const plots: readonly Specimen[] = [numberLines, curves, planes, secant, lineGraph, barChart];
