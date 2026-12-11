// The specimens of motion and updaters: fading in and out, the five ways to grow an object,
// turning, moving along a path with objects that follow, moving every point by a function,
// and objects set from the clock while time passes.
import {
  ACCENT,
  Arrow,
  BLUE,
  Circle,
  DOWN,
  Dot,
  FOREGROUND,
  LEFT,
  Line,
  MUTED,
  ORANGE,
  ORIGIN,
  PI,
  PURPLE,
  Rectangle,
  Square,
  Star,
  TAU,
  TEAL,
  Text,
  TracedPath,
  Triangle,
  UP,
  VERMILION,
  VGroup,
  VMobject,
  type Vec3,
  YELLOW,
  fadeIn,
  fadeOut,
  growArrow,
  growFromCenter,
  growFromEdge,
  growFromPoint,
  homotopy,
  maintainPositionRelativeTo,
  moveAlongPath,
  rate,
  rotate,
  rotating,
  spinInFromNothing,
  transform,
  updateFromAlphaFunc,
  updateFromFunc,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** A label in the monospaced face that names a call of the engine. */
const api = (words: string, color = MUTED) => new Text(words, { fontSize: 32, family: "mono", color });

const fades: Specimen = {
  id: "motion-fade",
  area: "motion",
  title: "Fading in and out",
  description: "Three shapes fade in, one rising from below, one growing from a smaller size and one coming from the center, then fade out downward.",
  shows: ["fadeIn", "fadeOut"],
  construct(stage) {
    const circle = new Circle({ radius: 1, color: BLUE, fillOpacity: 0.4 }).shift([-4.2, 0, 0]);
    const square = new Square({ sideLength: 2, color: ORANGE, fillOpacity: 0.4 });
    const triangle = new Triangle({ color: TEAL, fillOpacity: 0.4 }).scale(1.2).shift([4.2, 0, 0]);
    const labels = [
      api("shift: UP").nextTo(circle, DOWN, { buff: 0.5 }),
      api("scale: 0.4").nextTo(square, DOWN, { buff: 0.5 }),
      api("targetPosition").nextTo(triangle, DOWN, { buff: 0.5 }),
    ];
    const title = api("fadeIn(m, options)", FOREGROUND).scale(1.25).toEdge(UP);
    const outTitle = api("fadeOut(m, { shift: DOWN })", FOREGROUND).scale(1.25).toEdge(UP);

    stage.nextSection("In");
    stage.play(write(title), fadeIn(labels[0] as Text), fadeIn(labels[1] as Text), fadeIn(labels[2] as Text), { runTime: 0.8 });
    stage.play(fadeIn(circle, { shift: UP }), { caption: "The circle fades in as it rises into its place." });
    stage.play(fadeIn(square, { scale: 0.4 }), { caption: "The square fades in as it grows from a smaller size." });
    stage.play(fadeIn(triangle, { targetPosition: ORIGIN }), { caption: "The triangle fades in as it travels from the center." });
    stage.wait(0.6);

    stage.nextSection("Out");
    stage.play(transform(title, outTitle), fadeOut(circle, { shift: DOWN }), fadeOut(square, { shift: DOWN }), fadeOut(triangle, { shift: DOWN }), {
      runTime: 1.2,
      caption: "All three fade out as they sink, and leave the stage.",
    });
    stage.wait(0.8);
  },
};

const growing: Specimen = {
  id: "motion-grow",
  area: "motion",
  title: "Five ways to grow an object",
  description: "A circle grows from its center, a square from a point, a bar from its base, an arrow from its start, and a star spins in from nothing.",
  shows: ["growFromCenter", "growFromPoint", "growFromEdge", "growArrow", "spinInFromNothing"],
  construct(stage) {
    const circle = new Circle({ radius: 0.8, color: BLUE, fillOpacity: 0.4 }).moveTo([-4.4, 1.8, 0]);
    const square = new Square({ sideLength: 1.5, color: ORANGE, fillOpacity: 0.4 }).moveTo([0, 1.8, 0]);
    const point: Vec3 = [-1.6, 1.3, 0];
    const marker = new Dot({ point, color: ACCENT, radius: 0.1 });
    const bar = new Rectangle({ width: 0.9, height: 1.8, color: TEAL, fillOpacity: 0.5 }).moveTo([4.4, 1.8, 0]);
    const arrow = new Arrow([-4, -1.3, 0], [-0.6, -1.3, 0], { buff: 0, color: VERMILION });
    const star = new Star(5, { outerRadius: 0.9, innerRadius: 0.4, color: PURPLE, fillOpacity: 0.5 }).moveTo([2.4, -1.3, 0]);
    const labels = new VGroup(
      api("growFromCenter").nextTo(circle, DOWN, { buff: 0.35 }),
      api("growFromPoint").nextTo(square, DOWN, { buff: 0.35 }),
      api("growFromEdge(m, DOWN)").nextTo(bar, DOWN, { buff: 0.35 }),
      api("growArrow").nextTo(arrow, DOWN, { buff: 0.55 }),
      api("spinInFromNothing").nextTo(star, DOWN, { buff: 0.35 }),
    );

    stage.nextSection("Grow");
    stage.play(fadeIn(labels), fadeIn(marker), { runTime: 0.6 });
    stage.play(growFromCenter(circle), { caption: "The circle grows from its center." });
    stage.play(growFromPoint(square, point), { caption: "The square grows from the marked point beside it." });
    stage.play(growFromEdge(bar, DOWN), { caption: "The bar grows up from its base." });
    stage.play(growArrow(arrow), { caption: "The arrow grows from its start to its tip." });
    stage.play(spinInFromNothing(star), { runTime: 1.2, caption: "The star spins in from nothing at its center." });
    stage.wait(0.8);
  },
};

const turning: Specimen = {
  id: "motion-rotate",
  area: "motion",
  title: "Turning by an angle, and turning steadily",
  description: "A square rolls to the right on its corners by two quarter turns, then a star turns at a constant speed for four seconds.",
  shows: ["rotate", "rotating"],
  construct(stage) {
    const floor = new Line([-6.2, -1, 0], [-0.8, -1, 0], { color: MUTED, strokeWidth: 2 });
    const square = new Square({ sideLength: 1.2, color: BLUE, fillOpacity: 0.4 }).moveTo([-5.2, -0.4, 0]);
    const rollLabel = api("rotate(m, -PI / 2, { aboutPoint })").moveTo([-3.3, -1.8, 0]);
    const star = new Star(6, { outerRadius: 1.6, innerRadius: 0.8, color: ORANGE, fillOpacity: 0.4 }).moveTo([3.6, 0.2, 0]);
    const spinLabel = api("rotating(m, { runTime: 4 })").moveTo([3.6, -2.2, 0]);

    stage.nextSection("rotate");
    stage.play(fadeIn(floor), fadeIn(square), fadeIn(rollLabel), fadeIn(star), fadeIn(spinLabel), { runTime: 0.6 });
    stage.play(rotate(square, -PI / 2, { aboutPoint: square.getCorner([1, -1, 0]) }), { caption: "The square turns a quarter turn about its lower right corner." });
    stage.play(rotate(square, -PI / 2, { aboutPoint: [-3.4, -1, 0] }), { caption: "And again: it rolls along the floor, moving along the arc of each turn." });

    stage.nextSection("rotating");
    stage.play(rotating(star, { runTime: 4 }), { caption: "The star turns at a constant speed, one whole turn in four seconds." });
    stage.wait(0.5);
  },
};

const following: Specimen = {
  id: "motion-follow",
  area: "motion",
  title: "Moving along a path, with objects that follow",
  description: "A dot travels along a curve. Its label keeps the same distance from it, and a line from a fixed point is set from the dot at every frame.",
  shows: ["moveAlongPath", "maintainPositionRelativeTo", "updateFromFunc"],
  construct(stage) {
    const path = new VMobject({ color: MUTED, strokeWidth: 2 }).setPointsSmoothly([
      [-5.5, -0.6, 0],
      [-3, 1, 0],
      [-0.5, -1, 0],
      [2, 0.9, 0],
      [5.5, -0.5, 0],
    ]);
    const dot = new Dot({ point: path.getStart(), color: ACCENT, radius: 0.14 });
    const label = new Text("dot", { fontSize: 32, family: "mono", color: ACCENT }).nextTo(dot, UP, { buff: 0.3 });
    const anchor = new Dot({ point: [0, -3, 0], color: FOREGROUND });
    const tether = new Line(anchor.getCenter(), dot.getCenter(), { color: BLUE, strokeWidth: 3 });
    const legend = new VGroup(api("moveAlongPath", ACCENT), api("maintainPositionRelativeTo", ACCENT), api("updateFromFunc", BLUE))
      .arrange(DOWN, { buff: 0.15, alignedEdge: LEFT })
      .toCorner([-1, 1, 0]);

    stage.nextSection("Set up");
    stage.play(fadeIn(path), fadeIn(dot), fadeIn(label), fadeIn(anchor), fadeIn(tether), fadeIn(legend), { runTime: 0.8 });

    stage.nextSection("Travel");
    stage.play(
      moveAlongPath(dot, path, { runTime: 4, rateFunc: rate.linear }),
      maintainPositionRelativeTo(label, dot, { runTime: 4 }),
      updateFromFunc(tether, (line) => line.putStartAndEndOn(anchor.getCenter(), dot.getCenter()), { runTime: 4 }),
      { caption: "The dot travels along the curve; its label keeps its distance, and the line is set from the dot at every frame." },
    );
    stage.wait(0.6);
  },
};

const pointwise: Specimen = {
  id: "motion-functions",
  area: "motion",
  title: "Moving every point by a function",
  description: "Five lines ripple as every point moves by a function of its place and of the time, then a square grows, turns and fills by a function of the progress.",
  shows: ["homotopy", "updateFromAlphaFunc"],
  construct(stage) {
    const lines = new VGroup(
      ...([
        [-1.2, BLUE],
        [-0.6, TEAL],
        [0, ORANGE],
        [0.6, TEAL],
        [1.2, BLUE],
      ] as const).map(([y, color]) =>
        new VMobject({ color, strokeWidth: 3 }).setPointsAsCorners(
          Array.from({ length: 61 }, (_, at): Vec3 => [-5 + at / 6, y, 0]),
        ),
      ),
    );
    const waveLabel = api("homotopy((point, t) => point, m)", FOREGROUND).toEdge(UP);
    const square = new Square({ sideLength: 2, color: PURPLE, fillOpacity: 0 });
    const alphaLabel = api("updateFromAlphaFunc(m, (m, alpha) => ...)", FOREGROUND).toEdge(UP);

    stage.nextSection("homotopy");
    stage.play(fadeIn(lines), write(waveLabel), { runTime: 0.8 });
    stage.play(homotopy(([x, y, z], t) => [x, y + 0.5 * Math.sin(PI * t) * Math.sin(1.4 * x - TAU * t), z], lines, { runTime: 3 }), {
      caption: "Every point of the lines moves by a function of its place and of the time, so a wave runs through them.",
    });

    stage.nextSection("updateFromAlphaFunc");
    stage.play(fadeOut(lines), transform(waveLabel, alphaLabel), fadeIn(square), { runTime: 0.8 });
    stage.play(
      updateFromAlphaFunc(square, (m, alpha) => m.scale(0.6 + 0.8 * alpha).rotate(alpha * PI / 2).setFill(PURPLE, 0.6 * alpha), { runTime: 2 }),
      { caption: "The square is set at every frame from the progress: it grows, turns and fills as the progress goes from 0 to 1." },
    );
    stage.wait(0.6);
  },
};

const updaters: Specimen = {
  id: "motion-updaters",
  area: "motion",
  title: "Updaters on the clock, and a traced path",
  description: "A planet circles a sun and a moon circles the planet, each placed by an updater from the time of the clock, while a traced path draws where the moon has been.",
  shows: ["TracedPath"],
  construct(stage) {
    const center: Vec3 = [2, -0.4, 0];
    const sun = new Dot({ point: center, color: YELLOW, radius: 0.3 });
    const orbit = new Circle({ radius: 2.2, arcCenter: center, color: MUTED, strokeWidth: 1.5 });
    const planetAt = (time: number): Vec3 => [center[0] + 2.2 * Math.cos(0.9 * time), center[1] + 2.2 * Math.sin(0.9 * time), 0];
    const planet = new Dot({ point: planetAt(0), color: BLUE, radius: 0.16 });
    planet.addUpdater((m, clock) => m.moveTo(planetAt(clock.time)));
    const moon = new Dot({ point: [center[0] + 2.9, center[1], 0], color: ORANGE, radius: 0.1 });
    moon.addUpdater((m, clock) => {
      const [x, y] = planetAt(clock.time);
      m.moveTo([x + 0.7 * Math.cos(4 * clock.time), y + 0.7 * Math.sin(4 * clock.time), 0]);
    });
    const arm = new Line(center, planetAt(0), { color: BLUE, strokeWidth: 2 });
    arm.addUpdater((line) => line.putStartAndEndOn(center, planet.getCenter()));
    const trail = new TracedPath(() => moon.getCenter(), { color: ORANGE, strokeWidth: 3, dissipatingTime: 2.5 });
    const code = new VGroup(api("m.addUpdater((m, clock) => ...)"), api("new TracedPath(() => moon.getCenter())"))
      .arrange(DOWN, { buff: 0.15, alignedEdge: LEFT })
      .toCorner([-1, 1, 0]);

    stage.nextSection("Orbit");
    stage.add(orbit, trail, arm, sun, planet, moon, code);
    stage.wait(3, { caption: "Each updater places its dot from the time of the clock, so the planet circles the sun and the moon circles the planet." });
    stage.nextSection("Trace");
    stage.wait(4, { caption: "The traced path keeps the last seconds of where the moon has been, the same whichever way the time is sought." });
  },
};

/** The specimens of the area "motion". */
export const motion: readonly Specimen[] = [fades, growing, turning, following, pointwise, updaters];
