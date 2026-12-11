import { describe, expect, test } from "vitest";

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
  type Mark,
  ORANGE,
  ORIGIN,
  PI,
  type PathMark,
  RIGHT,
  Rectangle,
  Square,
  type TextMark,
  Text,
  TracedPath,
  UP,
  VGroup,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  animationGroup,
  bezier,
  create,
  fadeIn,
  fadeOut,
  fadeTransform,
  laggedStart,
  mixPaint,
  parseSvgPath,
  rate,
  record,
  replacementTransform,
  resolvePaint,
  showIncreasingSubsets,
  showSubmobjectsOneByOne,
  rotate,
  succession,
  svgPathData,
  token,
  transform,
  uncreate,
  vec,
  write,
} from "../src/index.ts";

const path = (marks: readonly Mark[], key: string): PathMark => {
  const found = marks.find((mark) => mark.key === key);
  if (!found || found.kind !== "path") throw new Error(`no path ${key} among ${marks.map((mark) => mark.key).join(", ")}`);
  return found;
};

/** The numbers of a path's data, to compare places. */
const numbers = (d: string): number[] => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("paths of cubic curves", () => {
  test("a circle is four quarter arcs on its radius, and closes", () => {
    const points = bezier.arcPath(0, vec.TAU, 2);
    expect(bezier.curveCount(points)).toBe(4);
    for (let t = 0; t <= 1; t += 0.05) {
      expect(vec.norm(bezier.pointAtProportion(points, t))).toBeCloseTo(2, 2);
    }
    expect(bezier.isClosed(points)).toBe(true);
    expect(bezier.pathLength(points)).toBeCloseTo(vec.TAU * 2, 1);
  });

  test("a part of a path is measured by length, not by curve", () => {
    // Two lines of lengths 1 and 3: half of the length is one unit into the second line.
    const points = bezier.cornersPath([
      [0, 0, 0],
      [1, 0, 0],
      [1, 3, 0],
    ]);
    const half = bezier.partial(points, 0, 0.5);
    expect(half.at(-1)?.[0]).toBeCloseTo(1, 6);
    expect(half.at(-1)?.[1]).toBeCloseTo(1, 6);
    expect(bezier.partial(points, 0, 1)).toBe(points);
    expect(bezier.partial(points, 0.3, 0.3)).toEqual([]);
  });

  test("two paths are aligned to the same strokes and curves, keeping their shape", () => {
    const square = new Square().points;
    const circle = bezier.arcPath(0, vec.TAU);
    const twoStrokes = [...bezier.cornersPath([ORIGIN, RIGHT]), ...bezier.cornersPath([UP, [1, 1, 0]])];
    const [a, b] = bezier.alignPaths(square, twoStrokes);
    expect(a.length).toBe(b.length);
    expect(bezier.curveCount(b)).toBe(5);
    expect(bezier.pathLength(a)).toBeCloseTo(bezier.pathLength(square), 6);
    const [c, d] = bezier.alignPaths(square, circle);
    expect(c).toBe(square);
    expect(d).toBe(circle);
  });

  test("path data is written short and read back", () => {
    const triangle = bezier.cornersPath([
      [0, 0, 0],
      [10, 0, 0],
      [10, 5, 0],
      [0, 0, 0],
    ]);
    expect(svgPathData(triangle)).toBe("M0 0L10 0L10 5Z");
    expect(svgPathData(parseSvgPath("M0 0 h10 v5 z"))).toBe("M0 0L10 0L10 5Z");
    const curve = parseSvgPath("M0 0 Q5 10 10 0 T20 0");
    expect(bezier.curveCount(curve)).toBe(2);
    expect(curve.at(-1)).toEqual([20, 0, 0]);
    const arc = parseSvgPath("M0 0 A5 5 0 0 1 10 0");
    expect(bezier.pointAtProportion(arc, 0.5)[1]).toBeCloseTo(-5, 1);
  });

  test("path data from outside is refused when it cannot be read", () => {
    expect(() => parseSvgPath("M0 0 X5 5")).toThrow('the command "X"');
    expect(() => parseSvgPath("10 10")).toThrow("does not start with a command");
    expect(() => parseSvgPath("M0 0 L5")).toThrow("ends in the middle");
    expect(() => parseSvgPath(`M0 0${" l1 1".repeat(bezier.MAX_SVG_COMMANDS)}`)).toThrow("more than");
  });
});

describe("rate functions", () => {
  test("start at 0 and end at 1, or come back", () => {
    const whole = { linear: rate.linear, smooth: rate.smooth, smoothstep: rate.smoothstep, rushInto: rate.rushInto, rushFrom: rate.rushFrom, slowInto: rate.slowInto, doubleSmooth: rate.doubleSmooth, easeInOutCubic: rate.easeInOutCubic, easeOutBounce: rate.easeOutBounce };
    for (const [name, run] of Object.entries(whole)) {
      expect(run(0), name).toBeCloseTo(0, 6);
      expect(run(1), name).toBeCloseTo(1, 6);
    }
    expect(rate.smooth(0.5)).toBeCloseTo(0.5, 6);
    expect(rate.thereAndBack(0.5)).toBeCloseTo(1, 6);
    expect(rate.thereAndBack(1)).toBeCloseTo(0, 6);
    expect(rate.thereAndBackWithPause()(0.5)).toBe(1);
    expect(rate.squish(rate.linear, 0.25, 0.75)(0.5)).toBeCloseTo(0.5, 6);
    expect(rate.lingering(0.9)).toBe(1);
  });
});

describe("paints", () => {
  test("two colors mix to a color, and a token stays a token", () => {
    expect(mixPaint("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixPaint(BLUE, BLUE, 0.3)).toBe(BLUE);
    const mixed = mixPaint(BLUE, ORANGE, 0.5);
    expect(mixed).toEqual({ mix: [BLUE, ORANGE, 0.5] });
    const colors = { "category.blue": "#000000", "category.orange": "#ffffff" };
    expect(resolvePaint(mixed, colors)).toBe("#808080");
    expect(resolvePaint("#123456", colors)).toBe("#123456");
  });

  test("a token the theme lacks is an error that names it", () => {
    expect(() => resolvePaint(token("category.pink"), {})).toThrow("`category.pink`");
  });
});

describe("objects", () => {
  test("move, scale and turn about their center", () => {
    const square = new Square({ sideLength: 2 }).shift(RIGHT, UP);
    expect(square.getCenter()).toEqual([1, 1, 0]);
    square.scale(2);
    expect(square.getWidth()).toBeCloseTo(4, 9);
    expect(square.getCenter()[0]).toBeCloseTo(1, 9);
    square.rotate(PI / 4);
    expect(square.getWidth()).toBeCloseTo(4 * Math.SQRT2, 9);
    square.stretch(0.5, 0);
    expect(square.getWidth()).toBeCloseTo(2 * Math.SQRT2, 9);
  });

  test("are placed beside each other, in rows, and at the edges of the frame", () => {
    const circle = new Circle();
    const label = new Text("r").nextTo(circle, UP, { buff: 0.5 });
    expect(label.getBottom()[1]).toBeCloseTo(1.5, 9);
    const row = new VGroup(new Square(), new Square(), new Square()).arrange(RIGHT, { buff: 1 });
    expect(row.getWidth()).toBeCloseTo(8, 9);
    expect(row.getCenter()[0]).toBeCloseTo(0, 9);
    const corner = new Dot().toEdge(LEFT, 1);
    expect(corner.getLeft()[0]).toBeCloseTo(-vec.FRAME_WIDTH / 2 + 1, 9);
  });

  test("a copy is a new family, and a field that names a member names its copy", () => {
    const arrow = new Arrow(LEFT, RIGHT);
    const copy = arrow.copy();
    expect(copy).not.toBe(arrow);
    expect(copy.tip).not.toBe(arrow.tip);
    expect(copy.submobjects).toContain(copy.tip);
    copy.shift(UP);
    expect(arrow.getCenter()[1]).toBeCloseTo(0, 9);
    expect(copy.tip.getCenter()[1]).toBeCloseTo(1, 9);
  });

  test("an arrow ends in a tip that points along it, and a line stops at the sides of objects", () => {
    const arrow = new Arrow(ORIGIN, [2, 0, 0], { buff: 0 });
    expect(arrow.tip.getRight()[0]).toBeCloseTo(2, 6);
    expect(arrow.getEnd()[0]).toBeCloseTo(2 - 0.35, 6);
    const left = new Square().shift([-3, 0, 0]);
    const right = new Square().shift([3, 0, 0]);
    const line = new Line(left, right);
    expect(line.getStart()[0]).toBeCloseTo(-2, 9);
    expect(line.getEnd()[0]).toBeCloseTo(2, 9);
  });

  test("a text is one line, with a box that follows its size", () => {
    const text = new Text("lonely", { fontSize: 100 });
    expect(text.getHeight()).toBeCloseTo(1, 9);
    expect(text.getFontSize()).toBeCloseTo(100, 6);
    text.scale(0.5);
    expect(text.getFontSize()).toBeCloseTo(50, 6);
    const left = text.getLeft()[0];
    text.setText("lonely-chart");
    expect(text.getLeft()[0]).toBeCloseTo(left, 9);
    expect(() => new Text("two\nlines")).toThrow("Paragraph");
  });
});

describe("the members of a group, shown in turn", () => {
  const three = (): VGroup => new VGroup(new Circle(), new Square(), new Rectangle()).arrange(RIGHT);

  test("one by one leaves the last member alone at the end, as in Manim", () => {
    const timeline = record((stage) => stage.play(showSubmobjectsOneByOne(three()), { runTime: 3 }));
    expect([500, 1500, 2900, 3000].map((time) => timeline.frameAt(time).marks.length)).toEqual([1, 1, 1, 1]);
  });

  test("increasing subsets end with every member", () => {
    const timeline = record((stage) => stage.play(showIncreasingSubsets(three()), { runTime: 3 }));
    expect([500, 1500, 2500, 3000].map((time) => timeline.frameAt(time).marks.length)).toEqual([0, 1, 2, 3]);
  });
});

describe("a timeline", () => {
  const timeline = record((stage) => {
    const square = new Square({ color: BLUE });
    square.name = "shape";
    stage.nextSection("Draw");
    stage.play(create(square), { caption: "A square is drawn." });
    stage.nextSection("Turn into a circle");
    stage.play(transform(square, new Circle({ color: ORANGE, fillOpacity: 0.5 })));
    stage.wait(0.5);
    stage.play(fadeOut(square, { shift: DOWN }));
  });

  test("records each play and each wait as a step, with sections and captions", () => {
    expect(timeline.durationMs).toBe(3500);
    expect(timeline.steps.map((step) => [step.startMs, step.durationMs, step.animations])).toEqual([
      [0, 1000, 1],
      [1000, 1000, 1],
      [2000, 500, 0],
      [2500, 1000, 1],
    ]);
    expect(timeline.sections).toEqual([
      { name: "Draw", startMs: 0 },
      { name: "Turn into a circle", startMs: 1000 },
    ]);
    expect(timeline.captionAt(500)).toBe("A square is drawn.");
    expect(timeline.captionAt(1500)).toBeNull();
  });

  test("gives the same frame at the same time, whatever was asked before", () => {
    const times = [0, 250, 999, 1000, 1400, 2000, 2250, 2600, 3499, 3500];
    const first = times.map((time) => JSON.stringify(timeline.frameAt(time)));
    for (const time of [...times].reverse()) {
      expect(JSON.stringify(timeline.frameAt(time)), `at ${time} ms`).toBe(first[times.indexOf(time)]);
    }
    // Twice in a row, and after the end.
    expect(JSON.stringify(timeline.frameAt(1400))).toBe(first[4]);
    expect(JSON.stringify(timeline.frameAt(9999))).toBe(first[9]);
  });

  test("draws a path little by little, then all of it", () => {
    expect(timeline.frameAt(0).marks).toEqual([]);
    const half = path(timeline.frameAt(500).marks, "shape");
    const whole = path(timeline.frameAt(1000).marks, "shape");
    expect(half.d.length).toBeLessThan(whole.d.length);
    expect(whole.d.endsWith("Z")).toBe(true);
    expect(whole.stroke).toBe(BLUE);
    expect(whole.fillOpacity).toBe(0);
    // A stroke of 4 is 0.04 scene units, and a scene unit is 135 units of the frame.
    expect(whole.strokeWidth).toBeCloseTo(5.4, 6);
  });

  test("turns one shape into another through shapes in between", () => {
    const middle = path(timeline.frameAt(1500).marks, "shape");
    expect(middle.fillOpacity).toBeCloseTo(0.25, 3);
    expect(middle.stroke).toEqual({ mix: [BLUE, ORANGE, 0.5] });
    expect(middle.d).toContain("C");
    const end = path(timeline.frameAt(2000).marks, "shape");
    expect(end.stroke).toBe(ORANGE);
    expect(end.fillOpacity).toBe(0.5);
    // The circle of radius 1 around the center of the frame.
    const xs = numbers(end.d).filter((_, at) => at % 2 === 0);
    expect(Math.min(...xs)).toBeCloseTo(VIEW_WIDTH / 2 - 135, 0);
    expect(Math.max(...xs)).toBeCloseTo(VIEW_WIDTH / 2 + 135, 0);
  });

  test("an object that fades out leaves the stage at the end of its step", () => {
    const fading = path(timeline.frameAt(3000).marks, "shape");
    expect(fading.strokeOpacity).toBeCloseTo(0.5, 3);
    expect(timeline.frameAt(3500).marks).toEqual([]);
  });

  test("with reduced motion a frame changes only between steps", () => {
    const reduced = (time: number) => JSON.stringify(timeline.frameAt(time, { reducedMotion: true }));
    expect(reduced(10)).toBe(reduced(990));
    expect(reduced(10)).toBe(JSON.stringify(timeline.frameAt(1000)));
    expect(reduced(1500)).toBe(JSON.stringify(timeline.frameAt(2000)));
    expect(reduced(2200)).toBe(JSON.stringify(timeline.frameAt(2000)));
  });

  test("a frame of a timeline has the camera of a story's frame and no nodes", () => {
    const frame = timeline.frameAt(0);
    expect(frame.camera).toEqual({ x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT });
    expect(frame.nodes).toEqual([]);
    expect(frame.view).toBeNull();
  });
});

describe("animations", () => {
  test("animate plays the methods called on it as one change", () => {
    const timeline = record((stage) => {
      const dot = new Dot();
      dot.name = "dot";
      stage.add(dot);
      stage.play(dot.animate.shift([2, 0, 0]).scale(2));
      // The object itself is where the animation left it.
      expect(dot.getCenter()[0]).toBeCloseTo(2, 9);
    });
    const at = (time: number) => {
      const xs = numbers(path(timeline.frameAt(time).marks, "dot").d).filter((_, index) => index % 2 === 0);
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    };
    expect(at(0)).toBeCloseTo(VIEW_WIDTH / 2, 0);
    expect(at(500)).toBeCloseTo(VIEW_WIDTH / 2 + 135, 0);
    expect(at(1000)).toBeCloseTo(VIEW_WIDTH / 2 + 270, 0);
  });

  test("a rotation follows its arc, and a transform goes straight", () => {
    const timeline = record((stage) => {
      const dot = new Dot({ point: RIGHT });
      dot.name = "dot";
      stage.add(dot);
      stage.play(rotate(dot, PI, { aboutPoint: ORIGIN, rateFunc: rate.linear }));
    });
    const ys = numbers(path(timeline.frameAt(500).marks, "dot").d).filter((_, index) => index % 2 === 1);
    // Halfway through half a turn about the origin, the dot is one unit above it.
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(VIEW_HEIGHT / 2 - 135, 0);
  });

  test("a replacement leaves the target on the stage in place of the object", () => {
    const timeline = record((stage) => {
      const square = new Square();
      const circle = new Circle();
      square.name = "square";
      circle.name = "circle";
      stage.add(square);
      stage.play(replacementTransform(square, circle));
      expect(stage.mobjects).toEqual([circle]);
    });
    expect(timeline.frameAt(500).marks.map((mark) => mark.key)).toEqual(["square"]);
    expect(timeline.frameAt(1000).marks.map((mark) => mark.key)).toEqual(["circle"]);
  });

  test("a lagged group starts each animation after the one before", () => {
    const timeline = record((stage) => {
      const dots = [0, 1, 2].map((at) => {
        const dot = new Dot({ point: [at, 0, 0] });
        dot.name = `dot${at}`;
        return dot;
      });
      stage.play(laggedStart(dots.map((dot) => fadeIn(dot, { rateFunc: rate.linear })), { lagRatio: 0.5 }));
    });
    expect(timeline.durationMs).toBe(2000);
    const opacity = (time: number, key: string) => timeline.frameAt(time).marks.find((mark) => mark.key === key) as PathMark | undefined;
    expect(opacity(250, "dot0")?.fillOpacity).toBeCloseTo(0.25, 3);
    expect(opacity(250, "dot1")).toBeUndefined();
    expect(opacity(1000, "dot1")?.fillOpacity).toBeCloseTo(0.5, 3);
    expect(opacity(1000, "dot2")).toBeUndefined();
    expect(opacity(2000, "dot2")?.fillOpacity).toBe(1);
  });

  test("a succession begins each animation from the end of the one before", () => {
    const timeline = record((stage) => {
      const square = new Square();
      square.name = "square";
      stage.add(square);
      stage.play(succession([square.animate.shift(RIGHT), rotate(square, PI / 2), fadeOut(square)]));
      expect(stage.mobjects).toEqual([]);
    });
    expect(timeline.durationMs).toBe(3000);
    const center = (time: number) => {
      const values = numbers(path(timeline.frameAt(time).marks, "square").d);
      const xs = values.filter((_, at) => at % 2 === 0);
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    };
    expect(center(0)).toBeCloseTo(VIEW_WIDTH / 2, 0);
    expect(center(1000)).toBeCloseTo(VIEW_WIDTH / 2 + 135, 0);
    expect(center(1500)).toBeCloseTo(VIEW_WIDTH / 2 + 135, 0);
    // Sought backward after the end, the first animation is where it was.
    timeline.frameAt(2900);
    expect(center(500)).toBeCloseTo(VIEW_WIDTH / 2 + 67.5, 0);
  });

  test("animations of one play end together or apart, by their own times", () => {
    const timeline = record((stage) => {
      const a = new Dot();
      const b = new Dot({ point: UP });
      a.name = "a";
      b.name = "b";
      stage.play(animationGroup([fadeIn(a), fadeIn(b)]), fadeIn(new Dot({ point: DOWN }), { runTime: 3 }));
    });
    expect(timeline.durationMs).toBe(3000);
    expect((timeline.frameAt(2000).marks.find((mark) => mark.key === "a") as PathMark).fillOpacity).toBe(1);
  });

  test("an updater sets its object from another at every frame", () => {
    const timeline = record((stage) => {
      const dot = new Dot();
      const label = new Text("here");
      dot.name = "dot";
      label.name = "label";
      label.addUpdater((text) => text.nextTo(dot, UP));
      stage.add(dot, label);
      stage.play(dot.animate.shift([3, 0, 0]), { rateFunc: rate.linear });
      stage.wait();
    });
    const x = (time: number) => (timeline.frameAt(time).marks.find((mark) => mark.key === "label") as TextMark).matrix[4];
    expect(x(0)).toBeCloseTo(VIEW_WIDTH / 2, 3);
    expect(x(500)).toBeCloseTo(VIEW_WIDTH / 2 + 1.5 * 135, 3);
    expect(x(1500)).toBeCloseTo(VIEW_WIDTH / 2 + 3 * 135, 3);
  });

  test("a text is written letter by letter and keeps its place", () => {
    const timeline = record((stage) => {
      const text = new Text("clock", { color: ACCENT });
      text.name = "word";
      stage.play(write(text));
    });
    const mark = (time: number) => timeline.frameAt(time).marks.find((item) => item.key === "word") as TextMark | undefined;
    expect(mark(0)).toBeUndefined();
    expect(mark(500)?.drawn).toBeCloseTo(0.5, 3);
    expect(mark(1000)).toMatchObject({ drawn: 1, text: "clock", fill: ACCENT, fontSize: 100 });
    expect(mark(500)?.matrix).toEqual(mark(1000)?.matrix);
  });

  test("a text cannot morph into a shape, and the error says what to use", () => {
    expect(() => record((stage) => stage.play(transform(new Text("a"), new Circle())))).toThrow("fadeTransform");
    const timeline = record((stage) => {
      const text = new Text("a");
      const circle = new Circle();
      text.name = "text";
      circle.name = "circle";
      stage.add(text);
      stage.play(fadeTransform(text, circle));
      expect(stage.mobjects).toEqual([circle]);
    });
    expect(timeline.frameAt(500).marks.map((mark) => mark.key).sort()).toEqual(["circle", "text"]);
  });

  test("uncreate undoes a drawing and takes the object off the stage", () => {
    const timeline = record((stage) => {
      const line = new Line(LEFT, RIGHT);
      line.name = "line";
      stage.add(line);
      stage.play(uncreate(line, { rateFunc: rate.linear }));
    });
    const xs = numbers(path(timeline.frameAt(500).marks, "line").d).filter((_, at) => at % 2 === 0);
    expect(Math.max(...xs)).toBeCloseTo(VIEW_WIDTH / 2, 0);
    expect(timeline.frameAt(1000).marks).toEqual([]);
  });
});

describe("the camera and the stage", () => {
  test("the frame of the camera zooms and pans what is drawn", () => {
    const timeline = record((stage) => {
      const square = new Square({ sideLength: 2 }).shift([2, 0, 0]);
      square.name = "square";
      stage.add(square);
      stage.play(stage.camera.animate.scale(0.5).moveTo(square));
    });
    const xs = (time: number) => numbers(path(timeline.frameAt(time).marks, "square").d).filter((_, at) => at % 2 === 0);
    expect(Math.max(...xs(0)) - Math.min(...xs(0))).toBeCloseTo(270, 0);
    const end = xs(1000);
    expect(Math.max(...end) - Math.min(...end)).toBeCloseTo(540, 0);
    expect((Math.max(...end) + Math.min(...end)) / 2).toBeCloseTo(VIEW_WIDTH / 2, 0);
    // The stroke keeps its width on the screen while the camera comes closer.
    expect(path(timeline.frameAt(1000).marks, "square").strokeWidth).toBeCloseTo(10.8, 6);
  });

  test("a member that leaves a group leaves the rest of it on the stage", () => {
    const timeline = record((stage) => {
      const group = new VGroup(new Square(), new Circle(), new Rectangle());
      group.name = "group";
      stage.add(group);
      stage.remove(group.submobjects[1] as Circle);
      expect(stage.mobjects.length).toBe(2);
    });
    expect(timeline.frameAt(0).marks.map((mark) => mark.key)).toEqual(["group/0", "group/2"]);
  });

  test("objects are drawn in the order of the stage, then of their index", () => {
    const timeline = record((stage) => {
      const under = new Square();
      const over = new Circle();
      under.name = "under";
      over.name = "over";
      stage.add(over, under);
      over.setZIndex(1);
    });
    expect(timeline.frameAt(0).marks.map((mark) => mark.key)).toEqual(["under", "over"]);
  });

  test("the stage refuses what it cannot record", () => {
    expect(() => record((stage) => stage.play())).toThrow("play needs an animation");
    expect(() => record((stage) => stage.wait(-1))).toThrow("0 or more");
    expect(() =>
      record((stage) => {
        const a = new Dot();
        const b = new Dot();
        a.name = "same";
        b.name = "same";
        stage.add(a, b);
      }),
    ).toThrow('named "same"');
    expect(() => record(() => record(() => {}))).toThrow("one at a time");
  });

  test("a timeline with no step is a still picture", () => {
    const timeline = record((stage) => {
      stage.add(new Circle({ color: FOREGROUND }));
    });
    expect(timeline.durationMs).toBe(0);
    expect(timeline.frameAt(0).marks).toHaveLength(1);
  });
});

describe("what a timeline remembers", () => {
  const turning = (options: { dissipatingTime?: number } = {}) => {
    let trail!: TracedPath;
    const timeline = record((stage) => {
      const dot = new Dot({ point: RIGHT });
      trail = new TracedPath(() => dot.getCenter(), options);
      trail.name = "trail";
      stage.add(trail, dot);
      stage.play(rotate(dot, 2 * PI, { aboutPoint: ORIGIN, runTime: 4, rateFunc: rate.linear }));
    });
    return { timeline, trail };
  };

  test("a traced path is where its point has been, up to the time shown", () => {
    const { timeline, trail } = turning();
    timeline.seek(2000);
    // Half a turn of a circle of radius 1.
    expect(bezier.pathLength(trail.points)).toBeCloseTo(PI, 2);
    expect(trail.points.at(-1)?.[0]).toBeCloseTo(-1, 6);
    timeline.seek(4000);
    expect(bezier.pathLength(trail.points)).toBeCloseTo(2 * PI, 2);
    timeline.seek(0);
    expect(trail.points).toEqual([]);
  });

  test("a traced path is the same at a time whatever was shown before, between two kept moments too", () => {
    const { timeline } = turning();
    const at = (time: number) => JSON.stringify(timeline.frameAt(time));
    const first = at(1234.5);
    at(3999);
    at(10);
    expect(at(1234.5)).toBe(first);
    expect(path(timeline.frameAt(1234.5).marks, "trail").d.length).toBeGreaterThan(path(timeline.frameAt(1000).marks, "trail").d.length);
  });

  test("a traced path that dissipates keeps only its last seconds", () => {
    const { timeline, trail } = turning({ dissipatingTime: 1 });
    timeline.seek(3000);
    // One second of a turn that takes four: a quarter of the circle.
    expect(bezier.pathLength(trail.points)).toBeCloseTo(PI / 2, 2);
    expect(() => record(() => new TracedPath(() => ORIGIN, { dissipatingTime: 0 }))).toThrow("more than 0 seconds");
    expect(() => new TracedPath(() => ORIGIN)).toThrow("inside record");
  });

  test("a traced path has a hole for the time it was off the stage", () => {
    let trail!: TracedPath;
    const timeline = record((stage) => {
      const dot = new Dot({ point: LEFT });
      trail = new TracedPath(() => dot.getCenter());
      stage.add(trail, dot);
      stage.play(dot.animate.shift(RIGHT), { rateFunc: rate.linear });
      stage.remove(trail);
      stage.play(dot.animate.shift(RIGHT), { rateFunc: rate.linear });
      stage.add(trail);
      stage.play(dot.animate.shift(RIGHT), { rateFunc: rate.linear });
    });
    timeline.seek(3000);
    expect(bezier.subpaths(trail.points)).toHaveLength(2);
    expect(bezier.pathLength(trail.points)).toBeCloseTo(2, 1);
  });

  test("seek puts the objects of the recording where they are at a time", () => {
    let dot!: Dot;
    const timeline = record((stage) => {
      dot = new Dot();
      stage.add(dot);
      stage.play(dot.animate.shift([4, 0, 0]), { rateFunc: rate.linear });
    });
    expect(timeline.seek(250)).toEqual([dot]);
    expect(dot.getCenter()[0]).toBeCloseTo(1, 9);
    timeline.seek(-50);
    expect(dot.getCenter()[0]).toBeCloseTo(0, 9);
  });

  test("the words of a step stay through the wait that follows it, until other words", () => {
    const timeline = record((stage) => {
      const dot = new Dot();
      stage.play(fadeIn(dot), { caption: "A dot appears." });
      stage.wait(1);
      stage.wait(1, { caption: "It waits." });
      stage.play(fadeOut(dot));
      stage.wait(1);
    });
    expect(timeline.captionAt(1500)).toBe("A dot appears.");
    expect(timeline.captionAt(2500)).toBe("It waits.");
    expect(timeline.captionAt(3500)).toBeNull();
    expect(timeline.captionAt(4500)).toBeNull();
  });
});

describe("a text rewritten while the timeline plays", () => {
  test("is measured with the measure of its recording, not the estimate", () => {
    // Every character one em wide: far from the estimate, so the two cannot agree by chance.
    const measureText = (text: string): number => text.length;
    const timeline = record(
      (stage) => {
        const label = new Text("0");
        label.name = "label";
        label.addUpdater((m, { time }) => (m as Text).setText(String(Math.floor(time * 10))));
        stage.add(label);
        stage.wait(2);
      },
      { measureText },
    );
    timeline.frameAt(0);
    const shown = timeline.seek(1500)[0] as Text;
    expect(shown.text).toBe("15");
    expect(shown.ems).toBe(2);
  });
});
