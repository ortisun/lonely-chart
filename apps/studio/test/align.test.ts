// Align and distribute: how far each box moves, on the box around those selected.
import { describe, expect, test } from "vitest";

import { arrange, spokenArrangement } from "../src/align.ts";

const box = (key: string, x: number, y: number, width = 100, height = 50) => ({ key, x, y, width, height });
const three = [box("a", 0, 0, 100, 50), box("b", 140, 60, 60, 80), box("c", 500, 20, 100, 100)];

describe("an arrangement", () => {
  test("aligns edges and centers on the box around the selection, leaving out what stays", () => {
    expect(arrange(three, "left")).toEqual([
      { key: "b", dx: -140, dy: 0 },
      { key: "c", dx: -500, dy: 0 },
    ]);
    expect(arrange(three, "right")).toEqual([
      { key: "a", dx: 500, dy: 0 },
      { key: "b", dx: 400, dy: 0 },
    ]);
    // Across, the box around them runs from 0 to 600: its center is 300.
    expect(arrange(three, "center")).toEqual([
      { key: "a", dx: 250, dy: 0 },
      { key: "b", dx: 130, dy: 0 },
      { key: "c", dx: -250, dy: 0 },
    ]);
    expect(arrange(three, "top")).toEqual([
      { key: "b", dx: 0, dy: -60 },
      { key: "c", dx: 0, dy: -20 },
    ]);
    // b's bottom, at 140, is the lowest: it stays.
    expect(arrange(three, "bottom")).toEqual([
      { key: "a", dx: 0, dy: 90 },
      { key: "c", dx: 0, dy: 20 },
    ]);
    expect(arrange(three, "middle")).toEqual([
      { key: "a", dx: 0, dy: 45 },
      { key: "b", dx: 0, dy: -30 },
    ]);
  });

  test("spaces three boxes or more evenly, keeping the two at the ends", () => {
    // Widths 100, 60 and 100 over 0 to 600 leave 340: two gaps of 170, so b goes to 270.
    expect(arrange(three, "across")).toEqual([{ key: "b", dx: 130, dy: 0 }]);
    // Down, in the order of their places, x, z and y: heights of 300 over 0 to 400 leave two gaps of 50, so z goes to 150.
    const column = [box("x", 0, 0, 50, 100), box("y", 0, 300, 50, 100), box("z", 0, 130, 50, 100)];
    expect(arrange(column, "down")).toEqual([{ key: "z", dx: 0, dy: 20 }]);
  });

  test("is refused with too few boxes, and is said with the titles", () => {
    expect(arrange([box("a", 0, 0)], "left")).toEqual({ refused: "Select two boxes or more to align them." });
    expect(arrange(three.slice(0, 2), "across")).toEqual({ refused: "Select three boxes or more to space them evenly." });
    expect(spokenArrangement("left", ["Transport", "Session"])).toBe("Aligned the left edges of Transport and Session.");
    expect(spokenArrangement("across", ["A", "B", "C"])).toBe("Spaced A, B and C evenly across.");
  });
});
