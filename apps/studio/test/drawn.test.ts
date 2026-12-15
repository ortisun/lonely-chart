import type { Plan } from "@lonely-chart/contracts";
import { describe, expect, test } from "vitest";

import { boxAddition } from "../src/adding.ts";
import { lineAddition, simplified, sketchAddition, snapAngle } from "../src/drawn.ts";
import { areaBetween } from "../src/marquee.ts";
import { alongOneAxis } from "../src/canvas.tsx";
import { LOCK_KEY, shapeOfTool, TOOLS, toolHint, toolOfKey } from "../src/tools.ts";

const plan = {
  views: [{ id: "board", kind: "canvas", properties: {}, appearances: [{ name: "line", properties: {} }] }],
  model: { entities: [{ id: "order" }], relations: [] },
  stories: [],
} as unknown as Plan;

describe("the tools of the toolbar", () => {
  test("come in Excalidraw's order, each with its letter and its number, and the lock is Q", () => {
    expect(TOOLS.map((each) => each.label)).toEqual(["Hand", "Selection", "Rectangle", "Diamond", "Ellipse", "Arrow", "Line", "Draw", "Text", "Frame", "Eraser", "Space"]);
    expect(TOOLS.map((each) => each.keys.join(""))).toEqual(["H", "V1", "R2", "D3", "O4", "A5", "L6", "P7", "T8", "F", "E0", "S"]);
    expect(LOCK_KEY).toBe("Q");
    expect(toolOfKey("d")).toBe("diamond");
    expect(toolOfKey("0")).toBe("eraser");
    expect(toolOfKey("q")).toBeNull();
  });

  test("each says how it is used, and the tools of boxes write their shape", () => {
    for (const offer of TOOLS) expect(toolHint(offer.tool)).toMatch(new RegExp(`^${offer.label}: `));
    expect([shapeOfTool("box"), shapeOfTool("diamond"), shapeOfTool("ellipse"), shapeOfTool("line")]).toEqual(["rectangle", "diamond", "ellipse", null]);
  });
});

describe("a box of a shape", () => {
  test("writes the shape of its tool", () => {
    const made = boxAddition(plan, { view: "board", scene: null, entitiesWritten: true, center: [500, 300], size: [200, 200], shape: "diamond" });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations[1]).toMatchObject({ value: { source: "{entity: box, shape: diamond, at: [400, 200], size: [200, 200]}" } });
  });

  test("drawn with Shift is square, from the press toward the pointer", () => {
    expect(areaBetween([100, 100], [180, 140], true)).toEqual({ x: 100, y: 100, width: 80, height: 80 });
    expect(areaBetween([100, 100], [40, 130], true)).toEqual({ x: 40, y: 100, width: 60, height: 60 });
  });
});

describe("a straight line", () => {
  test("writes its from and to in whole units, named after the lines there are", () => {
    const made = lineAddition(plan, { view: "board", scene: { story: "main", scene: "one" } }, [100.4, 100], [400, 99.6]);
    if ("refused" in made) throw new Error(made.refused);
    expect(made.name).toBe("line-2");
    expect(made.operations).toEqual([
      { op: "add", path: "views/board/appearances", value: { source: "{id: line-2, shape: line, from: [100, 100], to: [400, 100]}" } },
      { op: "add", path: "stories/main/scenes/one/actions", value: { source: "reveal: line-2" } },
    ]);
  });

  test("is refused when it is a click, or in a view that is not a canvas", () => {
    expect(lineAddition(plan, { view: "board", scene: null }, [100, 100], [101, 101])).toEqual({ refused: "Drag from where the line starts to where it ends." });
    expect("refused" in lineAddition(plan, { view: "nowhere", scene: null }, [0, 0], [100, 0])).toBe(true);
  });

  test("with Shift keeps its angle to steps of 15 degrees and its length", () => {
    expect(snapAngle([0, 0], [100, 8])).toEqual([100, 0]);
    expect(snapAngle([0, 0], [70, 72])).toEqual([71, 71]);
    expect(snapAngle([10, 10], [10, -90])).toEqual([10, -90]);
  });
});

describe("a line drawn by hand", () => {
  test("writes its points from the top left corner of their box", () => {
    const made = sketchAddition(plan, { view: "board", scene: null }, [[100, 100], [110.2, 120], [130, 105], [130, 105]]);
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations[0]).toMatchObject({ value: { source: "{id: sketch, shape: line, at: [100, 100], points: [[0, 0], [10, 20], [30, 5]]}" } });
    expect(made.done).toBe("Added a line drawn by hand, of 3 points.");
  });

  test("keeps the turns of its stroke and leaves the points on a straight stretch", () => {
    expect(simplified([[0, 0], [5, 0.2], [10, 0], [10, 10]], 1)).toEqual([[0, 0], [10, 0], [10, 10]]);
    expect(simplified([[0, 0], [5, 3], [10, 0]], 1)).toEqual([[0, 0], [5, 3], [10, 0]]);
    expect(sketchAddition(plan, { view: "board", scene: null }, [[3, 3], [3.2, 3.1]])).toEqual({ refused: "Drag to draw a line by hand." });
  });
});

describe("a move with Shift", () => {
  test("keeps to the axis the pointer went further along", () => {
    expect(alongOneAxis(40, 6)).toEqual([40, 0]);
    expect(alongOneAxis(-3, -50)).toEqual([0, -50]);
  });
});
