// F6 and Shift F6 between the regions of the studio.
import { describe, expect, test } from "vitest";

import { nextRegion } from "../src/regions.ts";

describe("the next region", () => {
  test("goes forward with F6 and back with Shift F6, wrapping", () => {
    expect([0, 1, 2].map((at) => nextRegion(3, at, false))).toEqual([1, 2, 0]);
    expect([0, 1, 2].map((at) => nextRegion(3, at, true))).toEqual([2, 0, 1]);
  });

  test("enters at the first or the last from outside every region, and nowhere without one", () => {
    expect(nextRegion(3, -1, false)).toBe(0);
    expect(nextRegion(3, -1, true)).toBe(2);
    expect(nextRegion(0, -1, false)).toBe(-1);
  });
});
