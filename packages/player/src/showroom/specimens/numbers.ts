// The specimens of numbers: a decimal and an integer that count, a tracker that a dot and its
// reading follow, variables with their label, and a complex tracker that moves a point over
// the complex plane.
import {
  ACCENT,
  Arrow,
  BLUE,
  ComplexPlane,
  ComplexValueTracker,
  DOWN,
  DecimalNumber,
  Dot,
  Group,
  Integer,
  LEFT,
  MUTED,
  NumberLine,
  ORANGE,
  PI,
  TEAL,
  Text,
  UP,
  ValueTracker,
  Variable,
  changeDecimalToValue,
  changingDecimal,
  create,
  fadeIn,
  formatNumber,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

const counting: Specimen = {
  id: "numbers-counting",
  area: "numbers",
  title: "A decimal and an integer that count",
  description:
    "A DecimalNumber counts from 0 to pi with changeDecimalToValue, showing every number in between, and an Integer climbs from 0 to 100 along a curve with changingDecimal.",
  shows: ["DecimalNumber", "Integer", "changeDecimalToValue", "changingDecimal"],
  construct(stage) {
    const decimal = new DecimalNumber(0, { numDecimalPlaces: 3, fontSize: 120, color: BLUE }).moveTo([-3.4, 0.5, 0]);
    // Placed as 100, then set to 0: the left edge stays, so the final number is centered.
    const integer = new Integer(100, { fontSize: 120, color: ORANGE }).moveTo([3.4, 0.5, 0]);
    integer.setValue(0);
    const decimalName = new Text("DecimalNumber", { fontSize: 36, family: "mono" }).moveTo([-3.4, -0.9, 0]);
    const integerName = new Text("Integer", { fontSize: 36, family: "mono" }).moveTo([3.4, -0.9, 0]);
    const decimalCall = new Text("changeDecimalToValue", { fontSize: 32, family: "mono", color: MUTED }).moveTo([-3.4, -1.6, 0]);
    const integerCall = new Text("changingDecimal", { fontSize: 32, family: "mono", color: MUTED }).moveTo([3.4, -1.6, 0]);

    stage.nextSection("Two numbers");
    stage.play(fadeIn(decimal), fadeIn(integer), write(decimalName), write(integerName), { caption: "A decimal number and an integer, each a line of digits." });

    stage.nextSection("To a value");
    stage.play(changeDecimalToValue(decimal, PI), fadeIn(decimalCall), { runTime: 2, caption: "The decimal counts from 0 to pi, through every number in between." });

    stage.nextSection("Along a curve");
    stage.play(changingDecimal(integer, (alpha) => 100 * alpha * alpha), fadeIn(integerCall), {
      runTime: 2.5,
      caption: "The integer follows a function of the progress: it climbs slowly, then fast, to 100.",
    });
    stage.wait(1);
  },
};

const tracker: Specimen = {
  id: "numbers-tracker",
  area: "numbers",
  title: "A tracker that others follow",
  description: "A ValueTracker draws nothing, but a dot on a number line and the number above it read it, so when the tracker moves from -4 to 3.5 and back to -1.25 both follow.",
  shows: ["ValueTracker"],
  construct(stage) {
    const value = new ValueTracker(-4);
    const line = new NumberLine({ xRange: [-5, 5, 1], length: 11, includeNumbers: true }).shift([0, -0.8, 0]);
    const dot = new Dot({ point: line.n2p(-4), radius: 0.14, color: ACCENT });
    dot.addUpdater((mobject) => mobject.moveTo(line.n2p(value.getValue())));
    const reading = new DecimalNumber(-4, { numDecimalPlaces: 2, fontSize: 56, color: ACCENT }).nextTo(dot, UP, { buff: 0.4 });
    reading.addUpdater((mobject) => (mobject as DecimalNumber).setValue(value.getValue()).nextTo(dot, UP, { buff: 0.4 }));
    const name = new Text("ValueTracker", { fontSize: 40, family: "mono" }).toEdge(UP, 0.6);

    stage.nextSection("The line");
    stage.play(create(line), fadeIn(dot), fadeIn(reading), write(name), { runTime: 1.5, caption: "A dot and a number both read one tracker, now at -4." });

    stage.nextSection("The tracker moves");
    stage.play(value.animate.setValue(3.5), { runTime: 2, caption: "The tracker moves to 3.5, and the dot and its number follow it." });
    stage.play(value.animate.setValue(-1.25), { runTime: 1.5, caption: "Back to -1.25: whatever reads the tracker moves with it." });
    stage.wait(0.8);
  },
};

const variables: Specimen = {
  id: "numbers-variable",
  area: "numbers",
  title: "Variables with their label",
  description: "Two Variables, x with two decimal places and n as a whole number, each a label, an equals sign and a number. x counts to 2.75 and n to 12, then the tracker of x takes it to -1.5.",
  shows: ["Variable"],
  construct(stage) {
    const x = new Variable(0.5, "x", { numDecimalPlaces: 2, fontSize: 96, color: BLUE });
    const n = new Variable(1, "n", { integer: true, fontSize: 96, color: TEAL });
    new Group(x, n).arrange(DOWN, { buff: 0.7, alignedEdge: LEFT }).moveTo([-1.2, -0.2, 0]);
    const name = new Text("Variable", { fontSize: 40, family: "mono" }).toEdge(UP, 0.6);

    stage.nextSection("Two variables");
    stage.play(fadeIn(x), fadeIn(n), write(name), { caption: "Each variable is a label, an equals sign and a number." });

    stage.nextSection("They count");
    stage.play(x.animate.setValue(2.75), n.animate.setValue(12), { runTime: 2, caption: "x counts to 2.75 and n, a whole number, counts to 12." });
    stage.play(x.tracker.animate.setValue(-1.5), { runTime: 1.5, caption: "Moving the tracker inside x moves its number too, down to -1.5." });
    stage.wait(0.8);
  },
};

const complex: Specimen = {
  id: "numbers-complex",
  area: "numbers",
  title: "A complex tracker on the plane",
  description:
    "A ComplexValueTracker holds a real and an imaginary part. A point of the complex plane and the line from 0 to it follow the tracker as it moves from 2 + i to -1 + 2i, -2 - 1.5i and 1.5 - 2i, and the number is written beside the plane.",
  shows: ["ComplexValueTracker"],
  construct(stage) {
    const z = new ComplexValueTracker([2, 1]);
    const plane = new ComplexPlane({ xRange: [-4, 4, 1], yRange: [-3, 3, 1], xLength: 7.2, yLength: 5.4 }).addCoordinates().moveTo([-2.4, -0.3, 0]);
    const origin = plane.n2p(0);
    const arrow = new Arrow(origin, plane.n2p(z.getComplex()), { buff: 0, color: ACCENT });
    arrow.addUpdater((mobject) => mobject.become(new Arrow(origin, plane.n2p(z.getComplex()), { buff: 0, color: ACCENT })));
    const dot = new Dot({ point: plane.n2p(z.getComplex()), radius: 0.12, color: ACCENT });
    dot.addUpdater((mobject) => mobject.moveTo(plane.n2p(z.getComplex())));
    const name = new Text("ComplexValueTracker", { fontSize: 36, family: "mono" }).moveTo([4.3, 1.2, 0]);
    const written = (): string => {
      const [re, im] = z.getComplex();
      return `z = ${formatNumber(re, { numDecimalPlaces: 1 })} ${im < 0 ? "−" : "+"} ${formatNumber(Math.abs(im), { numDecimalPlaces: 1 })}i`;
    };
    const reading = new Text(written(), { fontSize: 48, color: ACCENT }).moveTo([4.3, 0.2, 0]);
    reading.addUpdater((mobject) => (mobject as Text).setText(written()).moveTo([4.3, 0.2, 0]));

    stage.nextSection("The plane");
    stage.play(create(plane), write(name), { runTime: 1.5, caption: "The complex plane: real numbers across, imaginary numbers up." });
    stage.play(create(arrow), fadeIn(dot), fadeIn(reading), { caption: "The tracker holds 2 + i, and the point follows it." });

    stage.nextSection("The tracker moves");
    stage.play(z.animate.setComplex([-1, 2]), { runTime: 1.2, caption: "Both parts change together: the point moves to -1 + 2i." });
    stage.play(z.animate.setComplex([-2, -1.5]), { runTime: 1.2, caption: "Then to -2 - 1.5i." });
    stage.play(z.animate.setComplex([1.5, -2]), { runTime: 1.2, caption: "And to 1.5 - 2i." });
    stage.wait(0.8);
  },
};

/** The specimens of the area "numbers". */
export const numbers: readonly Specimen[] = [counting, tracker, variables, complex];
