// The tokens become CSS variables, and the style sheet of the controls reads only those: no
// raw color, size or duration, and no variable that no token gives.
import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import dark from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { cssOfThemes, cssValue, declarations, variableOf } from "../src/tokens.ts";

const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("the tokens as CSS variables", () => {
  test("name each token by its path and write its value by its type", () => {
    expect(variableOf("color.text.default")).toBe("--lc-color-text-default");
    expect(cssValue({ value: 14, unit: "px" }, "dimension")).toBe("14px");
    expect(cssValue(["system-ui", "Segoe UI"], "fontFamily")).toBe('system-ui, "Segoe UI"');
    expect(cssValue([0.2, 0, 0, 1], "cubicBezier")).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(cssValue({ color: "#00000000", offsetX: { value: 0, unit: "px" }, offsetY: { value: 4, unit: "px" }, blur: { value: 16, unit: "px" }, spread: { value: 0, unit: "px" } }, "shadow")).toBe("0px 4px 16px 0px #00000000");
    expect(() => cssValue("14px", "dimension")).toThrow(/number and a unit/);
    expect(declarations({ color: { $type: "color", canvas: { $value: "#f6f6f3" } } })).toEqual([["--lc-color-canvas", "#f6f6f3"]]);
  });

  test("give the light theme by default and the dark one when asked, and tokens.css is up to date", () => {
    const css = cssOfThemes(light, dark);
    expect(css).toContain(":root,\n.lc-light {\n  color-scheme: light;\n  --lc-color-canvas: #f6f6f3;");
    expect(css).toContain("@media (prefers-color-scheme: dark) {\n  :root:not(.lc-light) {");
    expect(readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8")).toBe(css);
    expect(() => cssOfThemes(light, { color: {} })).toThrow(/same tokens/);
  });

  test("the style sheet reads only variables that a token gives", () => {
    const given = new Set(declarations(light).map(([name]) => name));
    const read = [...styles.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((match) => match[1] as string);
    expect(read.length).toBeGreaterThan(50);
    for (const name of read) expect(given, `${name} is no token`).toContain(name);
  });

  test("the style sheet writes no raw color, size or duration", () => {
    const outside = styles.replace(/var\(--[a-z0-9-]+\)/g, "");
    expect(outside.match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
    // What stays is arithmetic of the layout: none, half, the whole window across or down, one turn.
    const measures = (outside.match(/\b\d+(\.\d+)?(px|ms|s|rem|em|%|vw|vh|turn)\b/g) ?? []).filter((found) => !["50%", "100vw", "100vh", "1turn"].includes(found));
    expect(measures).toEqual([]);
  });
});
