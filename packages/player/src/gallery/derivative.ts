// Coordinates and plots: a secant of a parabola closes in on its tangent as the step h
// shrinks, with the slope and the step written beside it.
import {
  ACCENT,
  Axes,
  BLUE,
  DOWN,
  DecimalNumber,
  Dot,
  Group,
  MUTED,
  ORANGE,
  RIGHT,
  Text,
  UL,
  UR,
  ValueTracker,
  create,
  fadeIn,
  rate,
} from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

/** The curve the timeline studies. */
const f = (x: number): number => 0.5 * x * x;
/** Where the slope is taken. */
const X = 1;

export const derivative: GalleryEntry = {
  id: "derivative",
  title: "A secant becomes a tangent",
  description:
    "The parabola y = x²/2 on axes. A secant through x = 1 and x = 1 + h turns as h shrinks from 2 toward 0, and its slope, written beside it, goes from 2 to 1: the slope of the tangent, the derivative at 1.",
  construct(stage) {
    const axes = new Axes({
      xRange: [-1, 4, 1],
      yRange: [-1, 6, 1],
      xLength: 7,
      yLength: 5.6,
      axisConfig: { includeNumbers: true, numbersToExclude: [0], fontSize: 28 },
    }).shift([-1.6, -0.6, 0]);
    axes.name = "axes";
    // Up to x = 3.4, where y is 5.78, inside the y axis.
    const curve = axes.plot(f, { xRange: [-1, 3.4], color: BLUE, strokeWidth: 5 });
    curve.name = "curve";
    const curveLabel = axes.getGraphLabel(curve, "y = x²/2", { xVal: 3, direction: UL, color: BLUE });
    curveLabel.name = "curve-label";

    const h = new ValueTracker(2);
    const secant = axes.getSecantSlopeGroup(X, curve, { dx: 2, dxLabel: "h", secantLineLength: 6, secantLineColor: ACCENT });
    secant.name = "secant";
    secant.addUpdater((group) =>
      // The label h goes once the run is too short to hold it.
      group.become(
        axes.getSecantSlopeGroup(X, curve, { dx: h.getValue(), secantLineLength: 6, secantLineColor: ACCENT, ...(h.getValue() > 0.3 ? { dxLabel: "h" } : {}) }),
      ),
    );
    const fixed = new Dot({ point: axes.c2p(X, f(X)), color: ACCENT });
    fixed.name = "point";
    const moving = new Dot({ point: axes.c2p(X + 2, f(X + 2)), color: ORANGE });
    moving.name = "second-point";
    moving.addUpdater((dot) => dot.moveTo(axes.c2p(X + h.getValue(), f(X + h.getValue()))));

    const slopeName = new Text("slope =", { fontSize: 36 });
    const slope = new DecimalNumber((f(X + 2) - f(X)) / 2, { fontSize: 36, numDecimalPlaces: 2 });
    slope.addUpdater((number) => (number as DecimalNumber).setValue((f(X + h.getValue()) - f(X)) / h.getValue()));
    const readout = new Group(slopeName, slope).arrange(RIGHT, { buff: 0.2 }).toCorner(UR, 0.6);
    readout.name = "readout";
    const hName = new Text("h =", { fontSize: 36, color: MUTED });
    const hValue = new DecimalNumber(2, { fontSize: 36, numDecimalPlaces: 2, color: MUTED });
    hValue.addUpdater((number) => (number as DecimalNumber).setValue(h.getValue()));
    const hReadout = new Group(hName, hValue).arrange(RIGHT, { buff: 0.2 }).nextTo(readout, DOWN, { buff: 0.3, alignedEdge: [-1, 0, 0] });
    hReadout.name = "h-readout";

    stage.nextSection("The curve");
    stage.play(create(axes), { runTime: 1.5, caption: "Axes, from -1 to 4 across and from -1 to 6 up." });
    stage.play(create(curve), fadeIn(curveLabel), { runTime: 1.5, caption: "The parabola y equals x squared over 2." });

    stage.nextSection("The secant");
    stage.play(fadeIn(fixed), fadeIn(moving), create(secant), fadeIn(readout), fadeIn(hReadout), {
      caption: "A secant through the curve at x = 1 and at x = 1 + h, with h = 2. Its slope is the rise over the run: 2.",
    });
    stage.wait(0.5);

    stage.nextSection("h shrinks");
    stage.play(h.animate.setValue(0.01), {
      runTime: 4,
      rateFunc: rate.smooth,
      caption: "As h shrinks toward 0 the second point slides down the curve, and the slope falls toward 1.",
    });
    stage.wait(1, {
      caption: "The secant has become the tangent at x = 1. Its slope, 1, is the derivative of x squared over 2 at 1.",
    });
  },
};
