// The colors of the style panel, as the color picker of Excalidraw offers them: a few quick
// swatches, a grid of every color, and the five shades of each hue of the palette, all words
// of the theme, so a color keeps its contrast in the light and the dark theme. A shade too
// light for a line on the canvas, or too dark for words on it, says so in its tooltip; the
// test of the colors measures it against the tokens of both themes.
import type { ChoiceOption, ColorFamily } from "@lonely-chart/design-system";
import type { Plan } from "@lonely-chart/contracts";

import { DEFAULT_COLOR } from "./style.ts";

/** The hues of the palette, in the order of the grid, with the name the panel says. */
export const HUES: readonly (readonly [hue: string, name: string])[] = [
  ["gray", "gray"],
  ["vermilion", "vermilion"],
  ["orange", "orange"],
  ["yellow", "yellow"],
  ["teal", "bluish green"],
  ["sky", "sky blue"],
  ["blue", "blue"],
  ["purple", "reddish purple"],
];

/** The five shades of a hue, lightest first: the word before the hue, and the name the panel says. */
export const SHADES: readonly (readonly [prefix: string, name: string])[] = [
  ["faint-", "Faint"],
  ["pale-", "Pale"],
  ["soft-", "Soft"],
  ["", ""],
  ["deep-", "Deep"],
];

/**
 * The shades under 3:1 against the canvas in one theme at least, so a line drawn in one is
 * hard to see (WCAG 2.2, 1.4.11), and those under 4.5:1 against the theme's text, so words on
 * a background of one are hard to read (1.4.3). The test of the colors measures them.
 */
export const FAINT_FOR_A_LINE: ReadonlySet<string> = new Set(["faint-", "pale-", "soft-"]);
export const DARK_UNDER_WORDS: ReadonlySet<string> = new Set(["", "deep-"]);

/** The swatch of a word of the theme, from its token in the style sheet of the design system. */
function swatchOf(prefix: string, hue: string): string {
  return prefix === "" ? `var(--lc-color-category-${hue})` : `var(--lc-color-${prefix.slice(0, -1)}-${hue})`;
}

/** The name of a shade, such as "Soft blue", and what its contrast asks of it. */
function labelOf(prefix: string, name: string, shade: string, use: "stroke" | "fill"): string {
  const said = shade === "" ? name.charAt(0).toUpperCase() + name.slice(1) : `${shade} ${name}`;
  if (use === "stroke" && FAINT_FOR_A_LINE.has(prefix)) return `${said}, light for a line: under 3:1 on the canvas`;
  if (use === "fill" && DARK_UNDER_WORDS.has(prefix)) return `${said}, dark for words: under 4.5:1 with the text`;
  return said;
}

/** The five shades of `hue`, lightest first, as options of a picker for `use`. */
export function shadesOf(hue: string, name: string, use: "stroke" | "fill"): ChoiceOption[] {
  return SHADES.map(([prefix, shade]) => ({ value: `${prefix}${hue}`, label: labelOf(prefix, name, shade, use), swatch: swatchOf(prefix, hue) }));
}

/** The hues as families of the grid: a stroke shows each at its own strength, a background at its pale shade, as Excalidraw shows a lighter shade for a background. */
function families(use: "stroke" | "fill"): ColorFamily[] {
  return HUES.map(([hue, name]) => {
    const shades = shadesOf(hue, name, use);
    return { option: shades[use === "stroke" ? 3 : 1] as ChoiceOption, shades };
  });
}

/** Every color of a stroke, in the order of the grid: the theme's own, its text, its muted text and its accent, then the hues. */
export const STROKE_COLORS: readonly ColorFamily[] = [
  { option: { value: DEFAULT_COLOR, label: "Default stroke", swatch: "var(--lc-color-node-stroke)" } },
  { option: { value: "foreground", label: "Foreground", swatch: "var(--lc-color-text-default)" } },
  { option: { value: "muted", label: "Muted", swatch: "var(--lc-color-text-muted)" } },
  { option: { value: "accent", label: "Accent", swatch: "var(--lc-color-accent)" } },
  ...families("stroke"),
];

/** Every color of a background, in the order of the grid: the theme's own, the canvas, then the hues. */
export const FILL_COLORS: readonly ColorFamily[] = [
  { option: { value: DEFAULT_COLOR, label: "Default background", swatch: "var(--lc-color-node-fill)" } },
  { option: { value: "background", label: "The canvas", swatch: "var(--lc-color-canvas)" } },
  ...families("fill"),
];

/** Every color of the background of a canvas: the theme's own, then the hues. */
export const CANVAS_COLORS: readonly ColorFamily[] = [
  { option: { value: DEFAULT_COLOR, label: "Default background", swatch: "var(--lc-color-canvas)" } },
  ...families("fill"),
];

/** The option of `value` among `colors`, as a swatch of the grid or a shade. */
function optionOf(colors: readonly ColorFamily[], value: string): ChoiceOption {
  for (const family of colors) {
    if (family.option.value === value) return family.option;
    const shade = family.shades?.find((each) => each.value === value);
    if (shade) return shade;
  }
  throw new Error(`No color ${value} in the palette.`);
}

/** The quick swatches of a stroke, as Excalidraw shows five: the theme's own, its text, and three hues. */
export const QUICK_STROKES: readonly ChoiceOption[] = [DEFAULT_COLOR, "foreground", "vermilion", "teal", "blue"].map((value) => optionOf(STROKE_COLORS, value));

/** The quick swatches of a background: the theme's own and four pale hues. */
export const QUICK_FILLS: readonly ChoiceOption[] = [DEFAULT_COLOR, "pale-vermilion", "pale-teal", "pale-blue", "pale-yellow"].map((value) => optionOf(FILL_COLORS, value));

/** The quick swatches of the background of a canvas. */
export const QUICK_CANVAS: readonly ChoiceOption[] = [DEFAULT_COLOR, "pale-gray", "pale-yellow", "pale-blue", "pale-teal"].map((value) => optionOf(CANVAS_COLORS, value));

/**
 * The hexadecimal colors the canvas views of `plan` write for `key`, most used first, as
 * Excalidraw offers the colors of the canvas before its palette.
 *
 * @example
 * usedColors(plan, "stroke"); // ["#1f6feb", "#c0392b"]
 */
export function usedColors(plan: Plan | null, key: "stroke" | "fill"): string[] {
  const counts = new Map<string, number>();
  for (const view of plan?.views ?? []) {
    if (view.kind !== "canvas") continue;
    for (const appearance of view.appearances) {
      const written = appearance.properties[key];
      if (typeof written !== "string" || !written.startsWith("#")) continue;
      const hex = written.toLowerCase();
      counts.set(hex, (counts.get(hex) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([hex]) => hex);
}
