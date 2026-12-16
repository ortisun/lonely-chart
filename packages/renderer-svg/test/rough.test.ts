// The drawn look of a canvas (design 14): the lines a hand draws and the fills of lines are the
// same each time, keep close to their outline, and do not shimmer when a box grows.
import { describe, expect, test } from "vitest";

import { type Outline, type RoughPoint, hatchOf, hatchPath, outlineOf, roughPath } from "../src/index.ts";

/** The points a path passes through, and those its handles stand at. */
const pointsOf = (path: string): RoughPoint[] => {
  const numbers = (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return Array.from({ length: numbers.length / 2 }, (_, at) => [numbers[2 * at] as number, numbers[2 * at + 1] as number] as const);
};
const strokes = (path: string): number => (path.match(/M /g) ?? []).length;

describe("an outline drawn by hand", () => {
  const box = outlineOf("rectangle", 400, 200, 0);

  test("is the same each time for one name, and another for another", () => {
    expect(roughPath(box, "idea", "artist")).toBe(roughPath(box, "idea", "artist"));
    expect(roughPath(box, "idea", "artist")).not.toBe(roughPath(box, "choice", "artist"));
  });

  test("strokes each side twice, once when it is dashed, and a round shape in one stroke a pass", () => {
    expect(strokes(roughPath(box, "idea", "artist"))).toBe(8);
    expect(strokes(roughPath(box, "idea", "artist", { once: true }))).toBe(4);
    expect(strokes(roughPath(outlineOf("ellipse", 400, 200, 0), "idea", "artist"))).toBe(2);
    expect(strokes(roughPath(outlineOf("rectangle", 400, 200, 12), "idea", "artist"))).toBe(2);
    expect(strokes(roughPath(outlineOf("diamond", 400, 280, 12), "idea", "artist"))).toBe(2);
    // An elbow lifts the pen at its corner.
    expect(strokes(roughPath({ points: [[0, 0], [100, 0], [100, 100]], closed: false }, "asks", "artist"))).toBe(4);
  });

  test("stays near the outline, a cartoonist's hand further than an artist's", () => {
    const furthest = (hand: "artist" | "cartoonist"): number => {
      const line: Outline = { points: [[0, 0], [400, 0]], closed: false };
      return Math.max(...pointsOf(roughPath(line, "asks", hand)).map(([, y]) => Math.abs(y)));
    };
    expect(furthest("artist")).toBeGreaterThan(0.2);
    expect(furthest("artist")).toBeLessThan(4);
    expect(furthest("cartoonist")).toBeGreaterThan(furthest("artist"));
    expect(furthest("cartoonist")).toBeLessThan(9);
  });

  test("turns a short round corner beside a long side without running past it", () => {
    const points = pointsOf(roughPath(outlineOf("rectangle", 1200, 200, 12), "idea", "artist"));
    expect(Math.min(...points.map(([x]) => x))).toBeGreaterThan(-4);
    expect(Math.max(...points.map(([x]) => x))).toBeLessThan(1204);
    // At the height of the top side, the line keeps off the corner the box does not have.
    const top = points.filter(([, y]) => y < 1.5);
    expect(Math.min(...top.map(([x]) => x))).toBeGreaterThan(3);
  });

  test("keeps the ends of a connector on its boxes", () => {
    const points = pointsOf(roughPath({ points: [[10, 20], [310, 120]], closed: false }, "asks", "cartoonist", { pinned: true, once: true }));
    expect([points[0], points.at(-1)]).toEqual([[10, 20], [310, 120]]);
  });

  test("bends in the same places when the box grows, so a resize does not shimmer", () => {
    const at = (width: number) => pointsOf(roughPath(outlineOf("rectangle", width, 200, 0), "idea", "artist"));
    const [before, after] = [at(400), at(404)];
    expect(after).toHaveLength(before.length);
    before.forEach(([x, y], index) => {
      const [nx, ny] = after[index] as RoughPoint;
      expect(Math.hypot(nx - x, ny - y)).toBeLessThan(4.5);
    });
  });

  test("draws nothing for an outline of one point", () => {
    expect(roughPath({ points: [[5, 5], [5, 5]], closed: false }, "dot", "artist")).toBe("");
  });
});

describe("a fill of lines", () => {
  const { gap } = hatchOf(2);

  test("crosses the box one way, or both ways, and stays inside its outline", () => {
    const box = outlineOf("rectangle", 400, 200, 0);
    const one = hatchPath(box, "idea", "hachure", gap, null);
    expect(strokes(one)).toBeGreaterThan(20);
    expect(strokes(hatchPath(box, "idea", "cross-hatch", gap, null))).toBeGreaterThan(1.5 * strokes(one));
    for (const [x, y] of pointsOf(one)) {
      expect(x).toBeGreaterThanOrEqual(-0.01);
      expect(x).toBeLessThanOrEqual(400.01);
      expect(y).toBeGreaterThanOrEqual(-0.01);
      expect(y).toBeLessThanOrEqual(200.01);
    }
    // Inside an ellipse too, whose corners stay empty.
    for (const [x, y] of pointsOf(hatchPath(outlineOf("ellipse", 400, 200, 0), "idea", "hachure", gap, null))) {
      expect(((x - 200) / 200) ** 2 + ((y - 100) / 100) ** 2).toBeLessThan(1.01);
    }
  });

  test("draws a bounded number of lines, however large the box is", () => {
    expect(strokes(hatchPath(outlineOf("rectangle", 40000, 40000, 0), "idea", "hachure", gap, "artist"))).toBeLessThanOrEqual(161);
  });

  test("is the same each time, with a hand too", () => {
    const fill = () => hatchPath(outlineOf("diamond", 400, 280, 12), "idea", "cross-hatch", gap, "cartoonist");
    expect(fill()).toBe(fill());
  });
});
