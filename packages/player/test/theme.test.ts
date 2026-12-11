import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { DARK_QUERY, PAGE_VARIABLES, TOKENS, type ThemeName, pageStyle, preferredTheme, rendererTheme, themeOfAddress } from "../src/theme.ts";

const NAMES: ThemeName[] = ["light", "dark"];

/** The paths of every token of a theme, such as `color.text.default`. */
function paths(node: unknown, prefix = ""): string[] {
  if (typeof node !== "object" || node === null) return [];
  if ("$value" in node) return [prefix];
  return Object.entries(node)
    .filter(([key]) => !key.startsWith("$"))
    .flatMap(([key, value]) => paths(value, prefix === "" ? key : `${prefix}.${key}`));
}

function token(name: ThemeName, path: string): string {
  let value: unknown = TOKENS[name];
  for (const part of path.split(".")) value = (value as Record<string, unknown>)[part];
  return (value as { $value: string }).$value;
}

/** The relative luminance of WCAG 2.2. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Half of one color over another, as a node at half opacity over the canvas, rounded down. */
function half(over: string, under: string): string {
  return `#${[1, 3, 5]
    .map((at) => Math.floor((Number.parseInt(over.slice(at, at + 2), 16) + Number.parseInt(under.slice(at, at + 2), 16)) / 2))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The rows of the contrast table of a theme in `libraries/themes/README.md`. */
function rows(name: ThemeName): string[][] {
  const readme = readFileSync(new URL("../../../libraries/themes/README.md", import.meta.url), "utf8");
  const heading = `### ${name[0]?.toUpperCase()}${name.slice(1)}\n`;
  const section = readme.slice(readme.indexOf(heading) + heading.length).split("\n## ")[0]?.split("\n### ")[0] ?? "";
  return section
    .split("\n")
    .filter((line) => line.startsWith("| ") && !line.startsWith("| Pair"))
    .map((line) => line.split(" | ").map((cell) => cell.replace(/^\| | \|$/g, "")));
}

describe("the themes", () => {
  test("have the same tokens, and every token the page and the renderer read", () => {
    expect(paths(TOKENS.dark)).toEqual(paths(TOKENS.light));
    for (const name of NAMES) {
      expect(() => rendererTheme(name)).not.toThrow();
      expect(Object.keys(pageStyle(name))).toHaveLength(PAGE_VARIABLES.length + 2);
    }
  });

  test.each(NAMES)("the %s theme has the contrast its README records, and each pair passes", (name) => {
    const found = rows(name);
    expect(found.length).toBeGreaterThanOrEqual(13);
    for (const [pair = "", ratio = "", needs = ""] of found) {
      const named = /^`([a-z.-]+)` on `([a-z.-]+)`$/.exec(pair);
      let actual: number;
      if (named) {
        actual = contrast(token(name, named[1] as string), token(name, named[2] as string));
      } else {
        // The label a spotlight dims: the text and the node at half opacity over the canvas.
        const text = half(token(name, "color.text.default"), token(name, "color.canvas"));
        const under = half(token(name, "color.node.fill"), token(name, "color.canvas"));
        expect(pair).toContain(`\`${text}\` on \`${under}\``);
        actual = contrast(text, under);
      }
      expect(ratio, pair).toBe(`${actual.toFixed(2)}:1`);
      expect(actual, pair).toBeGreaterThanOrEqual(Number.parseFloat(needs));
    }
  });

  test("the system's preference chooses the theme, and the page gets its tokens", () => {
    expect(preferredTheme((query) => ({ matches: query === DARK_QUERY }))).toBe("dark");
    expect(preferredTheme(() => ({ matches: false }))).toBe("light");
    expect(pageStyle("dark")["--lc-canvas"]).toBe("#15181e");
    expect(pageStyle("dark")["color-scheme"]).toBe("dark");
    expect(pageStyle("light")["--lc-canvas"]).toBe("#f6f6f3");
    expect(rendererTheme("dark").canvas).toBe("#15181e");
  });
});

describe("a theme named in the address", () => {
  test("is light or dark, and anything else names none", () => {
    expect(themeOfAddress("?theme=dark")).toBe("dark");
    expect(themeOfAddress("?timeline=shapes&theme=light")).toBe("light");
    expect(themeOfAddress("?theme=sepia")).toBeNull();
    expect(themeOfAddress("")).toBeNull();
  });
});
