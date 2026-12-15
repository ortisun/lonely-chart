// The colors of the style panel: the grid holds every hue of the palette with its five
// shades, each a word the compiler takes, and a shade whose tooltip says it is light for a
// line or dark for words is exactly one that measures so against the tokens of a theme.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plan } from "@lonely-chart/contracts";
import { describe, expect, test } from "vitest";

import { DARK_UNDER_WORDS, FAINT_FOR_A_LINE, FILL_COLORS, HUES, QUICK_FILLS, QUICK_STROKES, SHADES, STROKE_COLORS, usedColors } from "../src/colors.ts";

const repository = resolve(import.meta.dirname, "../../..");
const words = Object.keys(JSON.parse(readFileSync(resolve(repository, "libraries/themes/colors.json"), "utf8")) as Record<string, string>);
type Tokens = { color: Record<string, Record<string, { $value: string }> | { $value: string }> };
const themes = ["light", "dark"].map((theme) => JSON.parse(readFileSync(resolve(repository, `libraries/themes/${theme}/tokens.json`), "utf8")) as Tokens);

/** The relative luminance of a color of six digits (WCAG 2.2). */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The value of a token of `tokens.color`, by its path, such as `category.blue`. */
function value(tokens: Tokens, path: string): string {
  const [group, name] = path.split(".") as [string, string | undefined];
  const found = tokens.color[group] as Record<string, { $value: string }> & { $value: string };
  return name ? (found[name] as { $value: string }).$value : found.$value;
}

describe("the colors of the style panel", () => {
  test("offer every hue in five shades, each a word of the theme", () => {
    const hues = STROKE_COLORS.filter((family) => family.shades);
    expect(hues.map((family) => family.option.value)).toEqual(HUES.map(([hue]) => hue));
    expect(FILL_COLORS.filter((family) => family.shades).map((family) => family.option.value)).toEqual(HUES.map(([hue]) => `pale-${hue}`));
    const offered = [...STROKE_COLORS, ...FILL_COLORS].flatMap((family) => [family.option.value, ...(family.shades ?? []).map((shade) => shade.value)]);
    for (const word of offered.filter((each) => each !== "default")) expect(words).toContain(word);
    expect(STROKE_COLORS.length).toBeLessThanOrEqual(15);
    expect([QUICK_STROKES.length, QUICK_FILLS.length]).toEqual([5, 5]);
    expect(hues[6]?.shades?.map((shade) => shade.label.split(",")[0])).toEqual(["Faint blue", "Pale blue", "Soft blue", "Blue", "Deep blue"]);
  });

  test("say a shade is light for a line, or dark for words, exactly when a theme measures it so", () => {
    for (const [prefix] of SHADES) {
      const path = (hue: string) => (prefix === "" ? `category.${hue}` : `${prefix.slice(0, -1)}.${hue}`);
      const faint = themes.some((tokens) => HUES.some(([hue]) => contrast(value(tokens, path(hue)), value(tokens, "canvas")) < 3));
      const dark = themes.some((tokens) => HUES.some(([hue]) => contrast(value(tokens, path(hue)), value(tokens, "text.default")) < 4.5));
      expect([prefix, FAINT_FOR_A_LINE.has(prefix)]).toEqual([prefix, faint]);
      expect([prefix, DARK_UNDER_WORDS.has(prefix)]).toEqual([prefix, dark]);
    }
    const strokes = STROKE_COLORS.find((family) => family.option.value === "blue")?.shades?.map((shade) => shade.label);
    expect(strokes?.[0]).toBe("Faint blue, light for a line: under 3:1 on the canvas");
    expect(strokes?.[4]).toBe("Deep blue");
    const fills = FILL_COLORS.find((family) => family.option.value === "pale-blue")?.shades?.map((shade) => shade.label);
    expect(fills?.[1]).toBe("Pale blue");
    expect(fills?.[4]).toBe("Deep blue, dark for words: under 4.5:1 with the text");
  });

  test("list the hexadecimal colors a document uses, most used first", () => {
    const appearance = (properties: Record<string, unknown>) => ({ name: "a", properties }) as Plan["views"][number]["appearances"][number];
    const plan = {
      views: [
        { id: "a", kind: "canvas", properties: {}, appearances: [appearance({ stroke: "#C0392B" }), appearance({ stroke: "#1f6feb" }), appearance({ stroke: "#1f6feb", fill: "#fafafa" }), appearance({ stroke: "blue" })] },
        { id: "b", kind: "mermaid", properties: {}, appearances: [appearance({ stroke: "#000000" })] },
      ],
    } as unknown as Plan;
    expect(usedColors(plan, "stroke")).toEqual(["#1f6feb", "#c0392b"]);
    expect(usedColors(plan, "fill")).toEqual(["#fafafa"]);
    expect(usedColors(null, "fill")).toEqual([]);
  });
});
