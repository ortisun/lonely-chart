import { readFileSync } from "node:fs";

import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { BADGE_CONTRAST, PlanIndex, badgeEdge, badgeInk, contrast, frameAt } from "@lonely-chart/visual-runtime";

/** The colors of every badge of the set, read from its manifest. */
function badgeColors(): string[] {
  const manifest = readFileSync(new URL("../../../libraries/assets/badges/manifest.yaml", import.meta.url), "utf8");
  return [...manifest.matchAll(/color: "(#[0-9A-F]{6})"/g)].map((match) => match[1] as string);
}

describe("badges", () => {
  test("write every product's name at 4.5:1 or more on its color", () => {
    const colors = badgeColors();
    expect(colors.length).toBeGreaterThan(3400);
    const weakest = Math.min(...colors.map((color) => contrast(color, badgeInk(color))));
    // One of white and black always has 4.58:1 or more against any color.
    expect(weakest).toBeGreaterThanOrEqual(BADGE_CONTRAST);
    expect(badgeInk("#4169E1")).toBe("#FFFFFF");
    expect(badgeInk("#FFD21E")).toBe("#000000");
  });

  test("outline a badge only where its color has less than 3:1 against what is behind it", () => {
    expect(badgeEdge("#231F20", ["#0d1117"])).toBe(true);
    expect(badgeEdge("#231F20", ["#f6f6f3"])).toBe(false);
    expect(badgeEdge("#4169E1", ["#ffffff", "#f6f6f3"])).toBe(false);
  });

  test("carry the badge of an asset into the frame of its node", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["name-badges"] as string) as Plan);
    const nodes = frameAt(index, { story: "main", path: ["order"], timeMs: 5000 }).nodes;
    const store = nodes.find((node) => node.key === "store");
    expect(store?.shape).toBe("asset");
    expect(store?.badge).toEqual({ name: "PostgreSQL", color: "#4169E1" });
    expect(store?.drawing?.paths).toEqual([]);
    expect(nodes.find((node) => node.key === "cloud")?.badge).toEqual({ name: "AWS" });
  });
});
