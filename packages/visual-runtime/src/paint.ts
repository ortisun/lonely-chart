// Paints: the colors of the engine. A paint is a CSS color, a reference to a token of the
// theme, or a mix of two paints. The runtime never knows the theme: a frame carries paints,
// and the renderer resolves them with the tokens it draws with, so the same frame is drawn
// in the light and in the dark theme (docs/architecture/runtime-and-player.md).
import { rgb } from "d3-color";

import colorWords from "../../../libraries/themes/colors.json" with { type: "json" };

/** A CSS color such as `#1d5bd1`, a token reference made by {@link token}, or a mix of two. */
export type Paint = string | { readonly mix: readonly [Paint, Paint, number] };

const PREFIX = "token:";

/**
 * A paint that reads a color token of the theme by its path under `color`.
 *
 * @example
 * token("category.blue"); // the blue of the categorical palette, in either theme
 */
export function token(path: string): Paint {
  return `${PREFIX}${path}`;
}

/** The path of the token a paint refers to, or null for a color or a mix. */
export function tokenOf(paint: Paint): string | null {
  return typeof paint === "string" && paint.startsWith(PREFIX) ? paint.slice(PREFIX.length) : null;
}

/**
 * The words a document may write for a color, each with the path under `color` of the token
 * it names. The compiler accepts exactly these words (`LCL-S014` refuses another), and
 * `libraries/themes/colors.json` holds them for both.
 */
export const COLOR_WORDS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(colorWords).filter(([word]) => !word.startsWith("$")),
);

/**
 * The paint of a color a document wrote: the token of a word of {@link COLOR_WORDS}, or the
 * color as written, such as a hexadecimal.
 *
 * @example
 * documentPaint("muted"); // token("text.muted"), drawn in the muted gray of the current theme
 * documentPaint("#1F6FEB"); // "#1F6FEB"
 */
export function documentPaint(color: string): Paint {
  const path = Object.hasOwn(COLOR_WORDS, color) ? COLOR_WORDS[color] : undefined;
  return path === undefined ? color : token(path);
}

/** The color of text and of a stroke that names none: `color.text.default`. */
export const FOREGROUND = token("text.default");
/** The color of the canvas: `color.canvas`. */
export const BACKGROUND = token("canvas");
/** The color of secondary text and of guides: `color.text.muted`. */
export const MUTED = token("text.muted");
/** The color that points at something: `color.accent`. */
export const ACCENT = token("accent");
/** The categorical palette, after Okabe and Ito, with 3 to 1 on the canvas in both themes. */
export const BLUE = token("category.blue");
/** Orange of the categorical palette. */
export const ORANGE = token("category.orange");
/** Bluish green of the categorical palette. */
export const TEAL = token("category.teal");
/** Vermilion of the categorical palette. */
export const VERMILION = token("category.vermilion");
/** Reddish purple of the categorical palette. */
export const PURPLE = token("category.purple");
/** Sky blue of the categorical palette. */
export const SKY = token("category.sky");
/** Yellow of the categorical palette. */
export const YELLOW = token("category.yellow");
/** Gray of the categorical palette, for what is context and not content. */
export const GRAY = token("category.gray");

function channels(color: string): [number, number, number] | null {
  const parsed = rgb(color);
  return Number.isNaN(parsed.r) ? null : [parsed.r, parsed.g, parsed.b];
}

function hex(r: number, g: number, b: number): string {
  const part = (value: number): string =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

function same(a: Paint, b: Paint): boolean {
  if (typeof a === "string" || typeof b === "string") return a === b;
  return a.mix[2] === b.mix[2] && same(a.mix[0], b.mix[0]) && same(a.mix[1], b.mix[1]);
}

/**
 * The paint at `t` between two paints. Two CSS colors give a CSS color; a token stays a
 * token inside a mix, so that the theme can still change it.
 *
 * @example
 * mixPaint("#000000", "#ffffff", 0.5); // "#808080"
 * mixPaint(BLUE, ORANGE, 0.5); // { mix: [BLUE, ORANGE, 0.5] }
 */
export function mixPaint(a: Paint, b: Paint, t: number): Paint {
  if (t <= 0 || same(a, b)) return a;
  if (t >= 1) return b;
  if (typeof a === "string" && typeof b === "string" && tokenOf(a) === null && tokenOf(b) === null) {
    const ca = channels(a);
    const cb = channels(b);
    if (ca && cb) return hex(ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t);
  }
  return { mix: [a, b, Math.round(t * 1e4) / 1e4] };
}

/**
 * The CSS color of a paint, with the color tokens of a theme by their path under `color`.
 *
 * @example
 * resolvePaint(token("canvas"), { canvas: "#f6f6f3" }); // "#f6f6f3"
 *
 * @throws Error when the paint names a token the theme does not have, or a color that CSS
 * does not read.
 */
export function resolvePaint(paint: Paint, colors: Readonly<Record<string, string>>): string {
  if (typeof paint === "string") {
    const path = tokenOf(paint);
    if (path === null) return paint;
    const found = colors[path];
    if (found === undefined) throw new Error(`The theme has no color token \`${path}\`.`);
    return found;
  }
  const [a, b, t] = paint.mix;
  const ca = channels(resolvePaint(a, colors));
  const cb = channels(resolvePaint(b, colors));
  if (!ca || !cb) throw new Error("A paint of a mix is not a color that CSS reads.");
  return hex(ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t);
}

/**
 * The relative luminance of a color in hexadecimal, as WCAG 2.2 defines it.
 *
 * @example
 * luminance("#ffffff"); // 1
 */
export function luminance(hex: string): number {
  const digits = hex.replace("#", "");
  const channels = [0, 2, 4].map((at) => Number.parseInt(digits.slice(at, at + 2), 16) / 255);
  const [r, g, b] = channels.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The contrast of two colors in hexadecimal, from 1 to 21, as WCAG 2.2 measures it.
 *
 * @example
 * contrast("#000000", "#ffffff"); // 21
 */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The contrast a mark needs against what is behind it, as a shape that carries meaning (WCAG 1.4.11). */
export const MARK_CONTRAST = 3;

/**
 * How the mark of a product stands on what is behind it (decision record 38). A mark is drawn
 * in its owner's color and is never recolored; when that color has less than 3:1 against any
 * of the colors `behind` it (the background of the view, or the surface of a tile and the
 * same tile under the pointer), it stands on a plate. The plate is the color of `plates`
 * with the most contrast against the mark: the theme's text and canvas colors, one of which
 * is far from any color. Gives the plate, or null when the mark needs none.
 *
 * @example
 * markPlate("#231F20", ["#ffffff"], ["#1f2328", "#ffffff"]); // null: black stands out on white
 * markPlate("#231F20", ["#0d1117"], ["#e6edf3", "#0d1117"]); // "#e6edf3": black on a dark canvas
 * markPlate("#231F20", ["#1a1a1a"], ["#1f2328", "#f6f6f3"]); // "#f6f6f3": a dark view in the light theme
 */
export function markPlate(color: string, behind: readonly string[], plates: readonly string[]): string | null {
  if (behind.every((ground) => contrast(color, ground) >= MARK_CONTRAST)) return null;
  let best: string | null = null;
  for (const plate of plates) if (best === null || contrast(color, plate) > contrast(color, best)) best = plate;
  return best;
}

/**
 * The contrast under which a color vanishes into what is behind it. A drawing that keeps its
 * colors, such as the icon of a service of a cloud, carries its own contrasts inside, drawn by
 * its owner for a white page or a dark one; it stands on a plate only where every one of its
 * colors would vanish (decision record 46).
 */
export const VANISHING_CONTRAST = 1.5;

/**
 * The plate a drawing that keeps its colors stands on, or null when it needs none: a plate
 * only when none of its `colors` has 1.5:1 against every color `behind` it, so that a black
 * logo shows on the dark canvas while an orange icon of AWS stands on the light one as its
 * owner draws it. The plate is the one of `plates` with the most contrast against `main`, the
 * color the drawing shows most.
 *
 * @example
 * keptPlate(["#ED7100", "#FFFFFF"], "#ED7100", ["#F5F5F0"], ["#1C1C1C", "#F5F5F0"]); // null
 * keptPlate(["#181717"], "#181717", ["#16181D"], ["#E6E6E6", "#16181D"]); // "#E6E6E6"
 */
export function keptPlate(colors: readonly string[], main: string, behind: readonly string[], plates: readonly string[]): string | null {
  if (colors.some((color) => behind.every((ground) => contrast(color, ground) >= VANISHING_CONTRAST))) return null;
  let best: string | null = null;
  for (const plate of plates) if (best === null || contrast(main, plate) > contrast(main, best)) best = plate;
  return best;
}

/** The colors a drawing that keeps its colors paints with, each once, or none for a drawing in one color. */
export function keptColors(paths: readonly { fill?: string | null; stroke?: string | null }[]): string[] {
  const found = new Set<string>();
  for (const path of paths) {
    if (path.fill) found.add(path.fill);
    if (path.stroke) found.add(path.stroke);
  }
  return [...found];
}

/** The contrast the name on a badge needs against the badge's color, as text (WCAG 1.4.3). */
export const BADGE_CONTRAST = 4.5;

/**
 * The color a badge writes its product's name in on the badge's color (decision record 41):
 * white or black, whichever has the more contrast. One of the two always has 4.58:1 or more
 * against any color, so the name always reads, whatever color the product's owner chose.
 *
 * @example
 * badgeInk("#4169E1"); // "#FFFFFF": white on the blue of PostgreSQL
 * badgeInk("#FFD21E"); // "#000000": black on the yellow of Hugging Face
 */
export function badgeInk(color: string): string {
  return contrast(color, "#FFFFFF") >= contrast(color, "#000000") ? "#FFFFFF" : "#000000";
}

/**
 * True when a badge of this color needs an outline to stand out from what is behind it: when
 * its color has less than 3:1 against any of the colors `behind` it, as a shape (WCAG 1.4.11).
 * The name inside reads either way; the outline shows where the badge ends.
 *
 * @example
 * badgeEdge("#231F20", ["#0d1117"]); // true: the near-black of Kafka on a dark canvas
 * badgeEdge("#4169E1", ["#ffffff"]); // false
 */
export function badgeEdge(color: string, behind: readonly string[]): boolean {
  return behind.some((ground) => contrast(color, ground) < MARK_CONTRAST);
}

/**
 * The clear space around the mark of a product, as a share of its longer side: an eighth, the
 * space most owners ask for. The renderer always keeps it inside the box, with or without a
 * plate, so a mark keeps its size when the theme changes.
 */
export const MARK_MARGIN = 1 / 8;
