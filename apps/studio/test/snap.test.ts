// Snapping a move: to the edges and centers of other boxes within six pixels, to a gap equal to
// one between two other boxes, otherwise to the grid of 20 units; never with Ctrl or Cmd.
import { describe, expect, test } from "vitest";

import { GRID, boundsOf, snapMove } from "../src/snap.ts";

const box = (x: number, y: number, width = 100, height = 50) => ({ x, y, width, height });

describe("a snapped move", () => {
  test("puts an edge on the edge of another box within the threshold, with a guide", () => {
    const snapped = snapMove(box(0, 0), [box(304, 200, 300)], 302, 7, 12, false);
    expect([snapped.dx, snapped.dy]).toEqual([304, 0]);
    expect(snapped.guides).toEqual([{ kind: "line", x1: 304, y1: 0, x2: 304, y2: 250 }]);
    expect(snapped.grid).toBe(true);
  });

  test("puts a center on a center", () => {
    // The moving box's center at 157 meets the other's center at 150, 7 units away.
    const snapped = snapMove(box(0, 0, 100, 40), [box(100, 300)], 107, 500, 12, false);
    // Its left, center and right then share the other's: three guides.
    expect(snapped.dx).toBe(100);
    expect(snapped.guides).toEqual([
      { kind: "line", x1: 100, y1: 300, x2: 100, y2: 540 },
      { kind: "line", x1: 150, y1: 300, x2: 150, y2: 540 },
      { kind: "line", x1: 200, y1: 300, x2: 200, y2: 540 },
    ]);
  });

  test("goes to the grid when nothing is near, and nowhere but the pointer with Ctrl", () => {
    const snapped = snapMove(box(3, 3), [box(900, 900)], 51, 28, 12, false);
    expect([snapped.dx, snapped.dy]).toEqual([57, 37]);
    expect((3 + snapped.dx) % GRID).toBe(0);
    expect(snapped.guides).toEqual([]);
    expect(snapMove(box(3, 3), [box(304, 0)], 302, 7, 12, true)).toEqual({ dx: 302, dy: 7, guides: [], grid: false });
  });

  test("repeats the gap between two boxes of its row, after them or between them", () => {
    // A at 0..100 and B at 140..240 leave 40; what moves lands 40 after B, at 280.
    const row = [box(0, 0), box(140, 0)];
    const after = snapMove(box(600, 0), row, -315, 0, 12, false);
    expect(after.dx).toBe(-320);
    expect(after.guides).toContainEqual({ kind: "gap", x1: 100, y1: 25, x2: 140, y2: 25 });
    expect(after.guides).toContainEqual({ kind: "gap", x1: 240, y1: 25, x2: 280, y2: 25 });
    // Its top, middle and bottom share theirs too: one line each, across the row.
    expect(after.guides.filter((guide) => guide.kind === "line")).toEqual([
      { kind: "line", x1: 0, y1: 0, x2: 380, y2: 0 },
      { kind: "line", x1: 0, y1: 25, x2: 380, y2: 25 },
      { kind: "line", x1: 0, y1: 50, x2: 380, y2: 50 },
    ]);
    // A at 0..100 and B at 300..400: a box of 100 stands in the middle at 150, 50 from each.
    const middle = snapMove(box(600, 0), [box(0, 0), box(300, 0)], -445, 0, 12, false);
    expect(middle.dx).toBe(-450);
    expect(middle.guides.filter((guide) => guide.kind === "gap")).toEqual([
      { kind: "gap", x1: 100, y1: 25, x2: 150, y2: 25 },
      { kind: "gap", x1: 250, y1: 25, x2: 300, y2: 25 },
    ]);
  });

  test("counts a gap between neighbors only, so a stack of equal gaps shows the nearest", () => {
    // A column of three boxes 30 apart; what moves lands 30 under the last.
    const column = [box(0, 0, 100, 100), box(0, 130, 100, 100), box(0, 260, 100, 100)];
    const snapped = snapMove(box(0, 900, 100, 100), column, 0, -515, 12, false);
    expect(snapped.dy).toBe(-510);
    expect(snapped.guides.filter((guide) => guide.kind === "gap")).toEqual([
      { kind: "gap", x1: 50, y1: 230, x2: 50, y2: 260 },
      { kind: "gap", x1: 50, y1: 360, x2: 50, y2: 390 },
    ]);
  });

  test("measures the bounds of several boxes", () => {
    expect(boundsOf([box(0, 0, 10, 10), box(20, 5, 10, 10)])).toEqual({ x: 0, y: 0, width: 30, height: 15 });
    expect(boundsOf([])).toBeNull();
  });
});
