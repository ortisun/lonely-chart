// The specimens of transformation: one shape turning into another, shapes that travel along
// arcs as they turn, functions applied to every point of a grid, the changes of one square
// step by step, crossfades between things that cannot morph, and shapes that take each
// other's places. Each animation is named in the mono face while it plays.
import {
  BLUE,
  Circle,
  FadeTransform,
  MUTED,
  type Mobject,
  type Animation,
  type AnimationBuilder,
  ORANGE,
  PI,
  PURPLE,
  RIGHT,
  ReplacementTransform,
  SKY,
  Square,
  Star,
  TEAL,
  Text,
  Transform,
  Triangle,
  VGroup,
  VMobject,
  type Vec3,
  YELLOW,
  Dot,
  animateWith,
  applyComplexFunction,
  applyFunction,
  applyMatrix,
  applyPointwiseFunction,
  clockwiseTransform,
  counterclockwiseTransform,
  cyclicReplace,
  fadeIn,
  fadeToColor,
  fadeTransformPieces,
  matrix3,
  moveToTarget,
  pathAlongArc,
  restore,
  scaleInPlace,
  shrinkToCenter,
  spiralIn,
  swap,
  transformFromCopy,
  updateFromAlphaFunc,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The name of an animation in the mono face, centered at a point. */
const apiName = (name: string, at: Vec3): Text => new Text(name, { fontSize: 32, family: "mono", color: MUTED }).moveTo(at);

/** What `stage.play` accepts as one of its arguments. */
type Playable = Animation | AnimationBuilder;

const shapes: Specimen = {
  id: "transform-shapes",
  area: "transform",
  title: "One shape turning into another",
  description:
    "A square turns into a circle where it stands. The circle then moves to the middle and is replaced by a triangle. Last, a copy of the triangle travels to the right and becomes a star, while the triangle stays.",
  shows: ["Transform", "ReplacementTransform", "transformFromCopy"],
  construct(stage) {
    const square = new Square({ sideLength: 2, color: BLUE, fillOpacity: 0.4 }).moveTo([-4.2, 0.4, 0]);
    const circle = new Circle({ radius: 1.1, color: ORANGE, fillOpacity: 0.4 }).moveTo([-4.2, 0.4, 0]);
    const triangle = new Triangle({ radius: 1.3, color: TEAL, fillOpacity: 0.4 }).moveTo([0, 0.4, 0]);
    const star = new Star(5, { outerRadius: 1.3, innerRadius: 0.55, color: YELLOW, fillOpacity: 0.4 }).moveTo([4.2, 0.4, 0]);

    stage.nextSection("Transform");
    stage.play(fadeIn(square), { runTime: 0.6 });
    stage.play(new Transform(square, circle), fadeIn(apiName("Transform", [-4.2, -1.6, 0])), { runTime: 1.5, caption: "The square turns into a circle where it stands." });
    stage.nextSection("Replacement");
    stage.play(new ReplacementTransform(square, triangle), fadeIn(apiName("ReplacementTransform", [0, -1.6, 0])), {
      runTime: 1.5,
      caption: "The circle moves to the middle, and a triangle takes its place.",
    });
    stage.nextSection("From a copy");
    stage.play(transformFromCopy(triangle, star), fadeIn(apiName("transformFromCopy", [4.2, -1.6, 0])), {
      runTime: 1.5,
      caption: "A copy of the triangle travels right and becomes a star; the triangle stays.",
    });
    stage.wait(1.2);
  },
};

const arcs: Specimen = {
  id: "transform-arcs",
  area: "transform",
  title: "Turning along an arc",
  description:
    "Three tracks, each beside its name. A square turns into a circle along a clockwise arc over the top, a triangle turns into a square along a counterclockwise arc underneath, and a dot travels a quarter turn along the path an arc gives.",
  shows: ["clockwiseTransform", "counterclockwiseTransform", "pathAlongArc"],
  construct(stage) {
    const start = 0.8;
    const end = 3.4;
    const square = new Square({ sideLength: 0.8, color: BLUE, fillOpacity: 0.5 }).moveTo([start, 1.5, 0]);
    const circle = new Circle({ radius: 0.45, color: ORANGE, fillOpacity: 0.5 }).moveTo([end, 1.5, 0]);
    const triangle = new Triangle({ radius: 0.5, color: TEAL, fillOpacity: 0.5 }).moveTo([start, -1.5, 0]);
    const block = new Square({ sideLength: 0.8, color: PURPLE, fillOpacity: 0.5 }).moveTo([end, -1.5, 0]);
    const dot = new Dot({ radius: 0.18, color: YELLOW }).moveTo([start, 0, 0]);
    const dotFrom = dot.copy();
    const dotTo = dot.copy().moveTo([end, 0, 0]);
    const quarterTurn = pathAlongArc(-PI / 2);
    const names = [apiName("clockwiseTransform", [-3.6, 1.5, 0]), apiName("pathAlongArc", [-3.6, 0, 0]), apiName("counterclockwiseTransform", [-3.6, -1.5, 0])];

    stage.nextSection("The tracks");
    stage.play(fadeIn(square), fadeIn(triangle), fadeIn(dot), ...names.map((name) => fadeIn(name)), { runTime: 0.8 });
    stage.nextSection("Clockwise");
    stage.play(clockwiseTransform(square, circle), { runTime: 1.5, caption: "The square turns into a circle along a clockwise arc, over the top." });
    stage.nextSection("Counterclockwise");
    stage.play(counterclockwiseTransform(triangle, block), { runTime: 1.5, caption: "The triangle turns into a square along a counterclockwise arc, underneath." });
    stage.nextSection("Along an arc");
    stage.play(
      updateFromAlphaFunc(dot, (moving, alpha) => {
        moving.interpolate(dotFrom, dotTo, alpha, quarterTurn);
      }),
      { runTime: 1.5, caption: "The dot travels a quarter turn, on the path an arc gives." },
    );
    stage.wait(1);
  },
};

/** A line of the grid as many short straight pieces, so that a function can bend it. */
function gridLine(from: Vec3, to: Vec3): VMobject {
  const pieces = 16;
  const corners = Array.from({ length: pieces + 1 }, (_, at): Vec3 => {
    const t = at / pieces;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, 0];
  });
  return new VMobject({ color: BLUE, strokeWidth: 3 }).setPointsAsCorners(corners);
}

const functions: Specimen = {
  id: "transform-functions",
  area: "transform",
  title: "Functions applied to every point",
  description:
    "A grid of lines is turned and shrunk by a function of the whole object, sheared by a matrix, bent into a wave by a function of each point, and mapped by the complex exponential into a fan of arcs and rays. It returns to a square grid between the changes.",
  shows: ["applyFunction", "applyMatrix", "applyPointwiseFunction", "applyComplexFunction"],
  construct(stage) {
    const steps = [-1, -0.5, 0, 0.5, 1];
    const rows = [-1.2, -0.6, 0, 0.6, 1.2];
    const grid = new VGroup(...steps.map((x) => gridLine([x, -1.2, 0], [x, 1.2, 0])), ...rows.map((y) => gridLine([-1, y, 0], [1, y, 0])));
    const square = grid.copy();
    const label = apiName("applyFunction", [0, 3.1, 0]);

    const change = (name: string, animation: Playable, caption: string): void => {
      stage.nextSection(name);
      stage.play(animation, new Transform(label, apiName(name, [0, 3.1, 0])), { runTime: 1.5, caption });
      stage.wait(0.4);
      stage.play(new Transform(grid, square), { runTime: 0.6 });
    };

    stage.nextSection("The grid");
    stage.play(fadeIn(grid), fadeIn(label), { runTime: 0.8 });
    change("applyFunction", applyFunction((copy: VGroup) => copy.rotate(PI / 4).scale(0.7), grid), "A function of the whole grid turns it and shrinks it.");
    change("applyMatrix", applyMatrix(matrix3([[1, 0.6], [0, 1]]), grid), "A matrix shears the grid: each row slides in proportion to its height.");
    change("applyPointwiseFunction", applyPointwiseFunction(([x, y, z]) => [x, y + 0.35 * Math.sin(2.5 * x), z], grid), "A function of each point bends the lines into a wave.");
    stage.nextSection("applyComplexFunction");
    stage.play(applyComplexFunction(([re, im]) => [Math.exp(re) * Math.cos(im), Math.exp(re) * Math.sin(im)], grid), new Transform(label, apiName("applyComplexFunction", [0, 3.1, 0])), {
      runTime: 2,
      caption: "The complex exponential maps the lines into arcs and rays.",
    });
    stage.wait(1.2);
  },
};

const changes: Specimen = {
  id: "transform-changes",
  area: "transform",
  title: "A square that changes step by step",
  description:
    "A square saves its state, fades to orange, grows where it stands, moves to a target prepared beforehand, returns to the saved state, swings left along an arc, and shrinks to its center.",
  shows: ["fadeToColor", "scaleInPlace", "moveToTarget", "restore", "animateWith", "shrinkToCenter"],
  construct(stage) {
    const square = new Square({ sideLength: 1.6, color: BLUE, fillOpacity: 0.4 });
    square.saveState();
    const label = apiName("saveState", [0, 3.1, 0]);
    const step = (name: string, animation: Playable, caption: string): void => {
      stage.nextSection(name);
      stage.play(animation, new Transform(label, apiName(name, [0, 3.1, 0])), { runTime: 1.2, caption });
      stage.wait(0.3);
    };

    stage.nextSection("The square");
    stage.play(fadeIn(square), fadeIn(label), { runTime: 0.8 });
    step("fadeToColor", fadeToColor(square, ORANGE), "The square fades to orange.");
    step("scaleInPlace", scaleInPlace(square, 1.5), "It grows where it stands.");
    const target = square.generateTarget();
    target.scale(0.6).rotate(PI / 4).setColor(TEAL).moveTo([3.6, 0, 0]);
    step("moveToTarget", moveToTarget(square), "It moves to a target prepared beforehand: smaller, turned and teal.");
    step("restore", restore(square), "It returns to the state it saved at the start.");
    step("animateWith", animateWith(square, { pathArc: PI }).shift([-3.6, 0, 0]), "It swings to the left along an arc.");
    step("shrinkToCenter", shrinkToCenter(square), "It shrinks to its center and leaves.");
    stage.wait(0.6);
  },
};

const fades: Specimen = {
  id: "transform-fades",
  area: "transform",
  title: "Crossfading what cannot morph",
  description:
    "On the left, the word circle fades into a circle as each takes the place and the size of the other. On the right, a row of three squares fades piece by piece into a row of four dots.",
  shows: ["FadeTransform", "fadeTransformPieces"],
  construct(stage) {
    const word = new Text("circle", { fontSize: 64, color: ORANGE }).moveTo([-3.4, 0.4, 0]);
    const circle = new Circle({ radius: 1.1, color: ORANGE, fillOpacity: 0.4 }).moveTo([-3.4, 0.4, 0]);
    const squares = new VGroup(...[BLUE, TEAL, PURPLE].map((color) => new Square({ sideLength: 0.8, color, fillOpacity: 0.5 })))
      .arrange(RIGHT, { buff: 0.35 })
      .moveTo([3.4, 0.4, 0]);
    const dots = new VGroup(...[SKY, SKY, SKY, SKY].map((color) => new Dot({ radius: 0.25, color })))
      .arrange(RIGHT, { buff: 0.45 })
      .moveTo([3.4, 0.4, 0]);

    stage.nextSection("Text into a shape");
    stage.play(fadeIn(word), fadeIn(squares), fadeIn(apiName("FadeTransform", [-3.4, -1.6, 0])), fadeIn(apiName("fadeTransformPieces", [3.4, -1.6, 0])), { runTime: 0.8 });
    stage.play(new FadeTransform(word, circle), { runTime: 1.5, caption: "The word fades out as the circle fades in, each stretched to the other's place." });
    stage.nextSection("Piece by piece");
    stage.play(fadeTransformPieces(squares, dots), { runTime: 1.5, caption: "The three squares fade piece by piece into four dots." });
    stage.wait(1.2);
  },
};

const places: Specimen = {
  id: "transform-places",
  area: "transform",
  title: "Spiraling in and trading places",
  description:
    "A circle, a square and a triangle spiral in to a row. The circle and the triangle swap places along arcs, and then all three move one place along, the last to the first.",
  shows: ["spiralIn", "swap", "cyclicReplace"],
  construct(stage) {
    const circle = new Circle({ radius: 0.6, color: BLUE, fillOpacity: 0.5 }).moveTo([-1.9, 0, 0]);
    const square = new Square({ sideLength: 1.1, color: ORANGE, fillOpacity: 0.5 });
    const triangle = new Triangle({ radius: 0.7, color: TEAL, fillOpacity: 0.5 }).moveTo([1.9, 0, 0]);
    const row: Mobject = new VGroup(circle, square, triangle);
    const label = apiName("spiralIn", [0, 3.4, 0]);

    stage.nextSection("Spiral in");
    stage.play(spiralIn(row, { scaleFactor: 0.4 }), fadeIn(label), { runTime: 2, caption: "The three shapes spiral in from outside and settle in a row." });
    stage.wait(0.3);
    stage.nextSection("Swap");
    stage.play(swap(circle, triangle), new Transform(label, apiName("swap", [0, 3.4, 0])), { runTime: 1.5, caption: "The circle and the triangle swap places along arcs." });
    stage.wait(0.3);
    stage.nextSection("Cyclic replace");
    stage.play(cyclicReplace(triangle, square, circle), new Transform(label, apiName("cyclicReplace", [0, 3.4, 0])), {
      runTime: 1.5,
      caption: "Each shape moves to the place of the next, and the last to the first.",
    });
    stage.wait(1);
  },
};

/** The specimens of the area "transform". */
export const transform: readonly Specimen[] = [shapes, arcs, functions, changes, fades, places];

