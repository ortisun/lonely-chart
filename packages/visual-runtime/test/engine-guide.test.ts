// The examples of the guide "Animate with a timeline" (docs/guide/engine/animate-with-a-timeline.md),
// run as they are written there, with the output the page shows. A change that breaks one of
// them breaks the page, and this test says so.
import { describe, expect, test } from "vitest";

import { BLUE, Circle, DOWN, Dot, ORANGE, Square, Text, UP, create, fadeOut, rate, record, transform } from "../src/index.ts";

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
