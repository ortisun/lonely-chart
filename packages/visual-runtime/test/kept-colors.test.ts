import { describe, expect, test } from "vitest";

import { contrast, keptColors, keptPlate, markPlate, VANISHING_CONTRAST } from "../src/index.ts";

const LIGHT = "#F7F7F4";
const DARK = "#16181D";
const PLATES = ["#1F2328", "#F7F7F4"];

describe("the plate of a drawing that keeps its colors", () => {
  test("is none for the orange icon of AWS on the light canvas, where the rule of a logo of one color would set one", () => {
    expect(contrast("#ED7100", LIGHT)).toBeLessThan(3);
    expect(markPlate("#ED7100", [LIGHT], PLATES)).not.toBeNull();
    expect(keptPlate(["#ED7100", "#FFFFFF"], "#ED7100", [LIGHT], PLATES)).toBeNull();
  });

  test("is set only where every color would vanish, as a black logo on the dark canvas", () => {
    expect(contrast("#181717", DARK)).toBeLessThan(VANISHING_CONTRAST);
    expect(keptPlate(["#181717"], "#181717", [DARK], PLATES)).toBe("#F7F7F4");
    // The blue of Python reads on both canvases, so its yellow needs no plate either.
    expect(keptPlate(["#3776AB", "#FFD242"], "#FFD242", [LIGHT], PLATES)).toBeNull();
    expect(keptPlate(["#3776AB", "#FFD242"], "#FFD242", [DARK], PLATES)).toBeNull();
  });

  test("reads the colors of the paths, each once, and none for a drawing in one color", () => {
    expect(keptColors([{ fill: "#ED7100" }, { fill: "#FFFFFF", stroke: "#ED7100" }, {}])).toEqual(["#ED7100", "#FFFFFF"]);
    expect(keptColors([{ fill: null, stroke: null }])).toEqual([]);
  });
});
