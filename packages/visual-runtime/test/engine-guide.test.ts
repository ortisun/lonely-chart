// The examples of the guide "Animate with a timeline" (docs/guide/engine/animate-with-a-timeline.md),
// run as they are written there, with the output the page shows. A change that breaks one of
// them breaks the page, and this test says so.
import { beforeAll, describe, expect, test } from "vitest";

import { BLUE, Circle, DOWN, Dot, MathTex, ORANGE, Square, type TexRenderer, Text, UP, create, fadeOut, rate, record, transform, transformMatchingTex, write } from "../src/index.ts";
import { createMathJaxRenderer } from "../src/tex/mathjax.ts";

describe("the guide to timelines", () => {
  test("records the first timeline, with its steps, its section and its words", () => {
    const timeline = record((stage) => {
      const square = new Square({ color: BLUE });
      square.name = "shape";
      stage.nextSection("Draw");
      stage.play(create(square), { caption: "A square is drawn." });
      stage.play(transform(square, new Circle({ color: ORANGE, fillOpacity: 0.5 })), { caption: "It turns into a circle." });
      stage.wait(0.5);
      stage.play(fadeOut(square, { shift: DOWN }));
    });
    expect(timeline.durationMs).toBe(3500);
    expect(timeline.steps).toEqual([
      { startMs: 0, durationMs: 1000, animations: 1 },
      { startMs: 1000, durationMs: 1000, animations: 1 },
      { startMs: 2000, durationMs: 500, animations: 0 },
      { startMs: 2500, durationMs: 1000, animations: 1 },
    ]);
    expect(timeline.sections).toEqual([{ name: "Draw", startMs: 0 }]);
    expect(timeline.captionAt(2200)).toBe("It turns into a circle.");
    const mark = timeline.frameAt(1500).marks[0];
    expect(mark).toMatchObject({
      kind: "path",
      key: "shape",
      fill: "token:category.orange",
      fillOpacity: 0.25,
      stroke: { mix: ["token:category.blue", "token:category.orange", 0.5] },
      strokeOpacity: 1,
      strokeWidth: 5.4,
      dash: null,
    });
    expect(mark?.kind === "path" && mark.d.startsWith("M1095 472.5C1050 435.22 974.78 405 892.5 405C855.22 450 825")).toBe(true);
    expect(timeline.frameAt(3500).marks).toEqual([]);
  });

  test("an updater keeps a label over a moving dot", () => {
    const timeline = record((stage) => {
      const dot = new Dot();
      dot.name = "dot";
      const label = new Text("here", { fontSize: 36 });
      label.name = "label";
      label.addUpdater((text) => text.nextTo(dot, UP));
      stage.add(dot, label);
      stage.play(dot.animate.shift([3, 0, 0]), { rateFunc: rate.linear });
    });
    expect(timeline.frameAt(500).marks.find((mark) => mark.key === "label")).toEqual({
      kind: "text",
      key: "label",
      text: "here",
      matrix: [0.486, 0, 0, 0.486, 1162.5, 483.3],
      fontSize: 100,
      family: "sans",
      weight: "normal",
      italic: false,
      fill: "token:text.default",
      opacity: 1,
      drawn: 1,
    });
  });

  test("gives the errors the guide lists", () => {
    expect(() => record((stage) => stage.play(transform(new Text("a"), new Circle())))).toThrow(
      "A text cannot turn into a shape, nor a shape into a text: use fadeTransform, or TeX for letters that morph.",
    );
    expect(() => record((stage) => stage.play())).toThrow("play needs an animation: use wait to let time pass.");
    expect(() => record((stage) => stage.wait(-1))).toThrow("wait takes a time of 0 or more seconds.");
    expect(() => new Text("two\nlines")).toThrow("A Text holds one line: use Paragraph for several lines.");
  });
});

// The examples of "Coming from Manim" (docs/guide/engine/coming-from-manim.md).
describe("the guide for a person coming from Manim", () => {
  test("the scene of both languages lasts four seconds", () => {
    const timeline = record((stage) => {
      const square = new Square({ color: BLUE });
      const circle = new Circle({ color: ORANGE, fillOpacity: 0.25 });
      stage.play(create(square));
      stage.play(transform(square, circle), { runTime: 2 });
      stage.wait();
    });
    expect(timeline.durationMs).toBe(4000);
  });

  test("replacing the points keeps the earlier frames, and changing them in place does not", () => {
    const frameOf = (inPlace: boolean): string => {
      const timeline = record((stage) => {
        const square = new Square();
        square.name = "square";
        stage.add(square);
        stage.wait(1);
        // @ts-expect-error The points are read only: the page shows why.
        if (inPlace) square.points[0] = [2, 2, 0];
        else square.setPoints([[2, 2, 0], ...square.points.slice(1)]);
        stage.wait(1);
      });
      return JSON.stringify(timeline.frameAt(500).marks);
    };
    const untouched = JSON.stringify(record((stage) => {
      const square = new Square();
      square.name = "square";
      stage.add(square);
      stage.wait(1);
    }).frameAt(500).marks);
    expect(frameOf(false)).toBe(untouched);
    expect(frameOf(true)).not.toBe(untouched);
  });

  test("an updater told the time puts the dot where the time says, whatever was shown before", () => {
    const timeline = record((stage) => {
      const dot = new Dot();
      dot.addUpdater((m, { elapsed }) => m.moveTo([elapsed - 3, 0, 0]));
      stage.add(dot);
      stage.wait(6);
    });
    const at = (ms: number): number => timeline.seek(ms)[0]!.getX();
    expect(at(4500)).toBeCloseTo(1.5, 9);
    expect(at(1000)).toBeCloseTo(-2, 9);
    expect(at(4500)).toBeCloseTo(1.5, 9);
  });

  test("a text does not morph into a shape, and the error says what to use", () => {
    expect(() => record((stage) => stage.play(transform(new Text("a"), new Circle())))).toThrow(
      "A text cannot turn into a shape, nor a shape into a text: use fadeTransform, or TeX for letters that morph.",
    );
  });
});

describe("the guide's formula", () => {
  let tex: TexRenderer;
  beforeAll(async () => {
    tex = await createMathJaxRenderer();
  });

  test("a square of a sum, expanded, lasts three seconds and ends as one formula of nine glyphs", () => {
    const timeline = record(
      (stage) => {
        const colors = { a: BLUE, b: ORANGE };
        const square = new MathTex("(", "a", "+", "b", ")^2", { texToColorMap: colors });
        const expanded = new MathTex("a^2", "+", "2", "a", "b", "+", "b^2", { texToColorMap: colors });
        stage.play(write(square));
        stage.play(transformMatchingTex(square, expanded), { runTime: 2 });
      },
      { tex },
    );
    expect(timeline.durationMs).toBe(3000);
    expect(timeline.frameAt(3000).marks.length).toBe(9);
    // The color map isolates each a and b, so a^2 is two parts: 9 parts and 9 glyphs.
    const shown = timeline.seek(3000);
    expect(shown.length).toBe(1);
    expect(shown[0]?.getFamily().length).toBe(19);
  });

  test("a formula made without a renderer says what to give record", () => {
    expect(() => record((stage) => stage.add(new MathTex("x^2")))).toThrow(
      'This recording has no TeX renderer to typeset "x^2": give record a TeX renderer: `record(construct, { tex: await createMathJaxRenderer() })`, with createMathJaxRenderer from `@lonely-chart/visual-runtime/mathjax`.',
    );
  });
});
