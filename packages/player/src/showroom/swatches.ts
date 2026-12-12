// The colors of a theme as the showroom shows them: each color token with its value and its
// contrast against the canvas, measured as WCAG 2.2 measures it, so a reader sees which colors
// may carry a line or a label.
import { COLOR_WORDS, SPOTLIGHT_DIM, contrast, luminance } from "@lonely-chart/visual-runtime";

import { TOKENS, type ThemeName } from "../theme.ts";

/** A color token of a theme. */
export interface Swatch {
  /** The path of the token, such as `color.category.blue`. */
  readonly token: string;
  /** Its value, a color in hexadecimal. */
  readonly value: string;
  /** Its contrast against `color.canvas`, from 1 to 21. */
  readonly contrast: number;
  /** The word a document writes for it, such as `muted`, or null when a document cannot name it. */
  readonly word: string | null;
}

/** The luminance and the contrast of WCAG 2.2, which the renderer also uses for a mark. */
export { contrast, luminance };

/**
 * Every color token of a theme, in the order of its file, with its contrast against the
 * canvas and the word a document writes for it.
 */
export function swatches(name: ThemeName): Swatch[] {
  const color = (TOKENS[name] as { color: Record<string, unknown> }).color;
  const canvas = (color["canvas"] as { $value: string }).$value;
  const words = new Map(Object.entries(COLOR_WORDS).map(([word, path]) => [`color.${path}`, word]));
  const found: Swatch[] = [];
  const walk = (group: Record<string, unknown>, path: string): void => {
    for (const [key, value] of Object.entries(group)) {
      if (key.startsWith("$")) continue;
      const token = value as { $value?: unknown };
      if (typeof token.$value === "string") {
        const named = `${path}.${key}`;
        found.push({ token: named, value: token.$value, contrast: contrast(token.$value, canvas), word: words.get(named) ?? null });
      }
      else walk(value as Record<string, unknown>, `${path}.${key}`);
    }
  };
  walk(color, "color");
  return found;
}

/** A color in hexadecimal laid at an opacity over another, as the browser composes them. */
function over(top: string, under: string, alpha: number): string {
  const channels = (hex: string) => [0, 2, 4].map((at) => Number.parseInt(hex.replace("#", "").slice(at, at + 2), 16));
  const [a, b] = [channels(top), channels(under)];
  return `#${a.map((value, at) => Math.round(value * alpha + (b[at] as number) * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The contrast of a label behind a spotlight: the muted text of the theme against the fill
 * of a node dimmed by `SPOTLIGHT_DIM` over the canvas. A spotlight dims the shape and turns
 * the label to the muted color, so this is the lowest contrast a label of a node reaches.
 *
 * @example
 * dimmedLabel("light"); // 6.32, above the 4.5 that WCAG 2.2 asks of text
 */
export function dimmedLabel(name: ThemeName): number {
  const color = (TOKENS[name] as { color: Record<string, Record<string, { $value: string }> | { $value: string }> }).color;
  const value = (path: string): string => {
    const [group, key] = path.split(".") as [string, string | undefined];
    const found = color[group] as Record<string, { $value: string }> & { $value: string };
    return key === undefined ? found.$value : (found[key] as { $value: string }).$value;
  };
  return contrast(value("text.muted"), over(value("node.fill"), value("canvas"), 1 - SPOTLIGHT_DIM));
}
