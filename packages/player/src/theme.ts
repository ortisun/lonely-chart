// The themes of the page: the light theme by default, the dark one when the system asks for
// a dark appearance. Both are token files of `libraries/themes/`, and the page reads them only
// through the CSS variables set here and through the renderer's theme.
import { type Theme, themeFromTokens } from "@lonely-chart/renderer-svg";

import dark from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };

/** The names of the themes the page offers. */
export type ThemeName = "light" | "dark";

/** The tokens of each theme, as the files of `libraries/themes/` hold them. */
export const TOKENS: Readonly<Record<ThemeName, unknown>> = { light, dark };

/** The media query that says the system asks for a dark appearance. */
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** The CSS variables of the page and the token each one reads. */
export const PAGE_VARIABLES: ReadonlyArray<readonly [string, string]> = [
  ["--lc-canvas", "color.canvas"],
  ["--lc-panel", "color.panel"],
  ["--lc-border", "color.border"],
  ["--lc-text", "color.text.default"],
  ["--lc-muted", "color.text.muted"],
  ["--lc-on-accent", "color.text.on-accent"],
  ["--lc-accent", "color.accent"],
  ["--lc-focus", "color.focus"],
  ["--lc-hover", "color.hover"],
  ["--lc-selected", "color.selected"],
  ["--lc-danger", "color.status.danger"],
  ["--lc-warning", "color.status.warning"],
  ["--lc-success", "color.status.success"],
  ["--lc-presentation-black", "color.presentation.black"],
  ["--lc-presentation-white", "color.presentation.white"],
];

/**
 * The theme the system asks for: dark when the media query matches, otherwise light.
 *
 * @example
 * preferredTheme((query) => ({ matches: query === DARK_QUERY })); // "dark"
 */
export function preferredTheme(match: (query: string) => { matches: boolean }): ThemeName {
  return match(DARK_QUERY).matches ? "dark" : "light";
}

/**
 * The values of the CSS variables of the page for a theme, and the `color-scheme` that lets
 * the browser draw its own controls, such as the slider and the list of speeds, to match.
 *
 * @example
 * pageStyle("dark")["--lc-canvas"]; // "#15181e"
 * pageStyle("dark")["color-scheme"]; // "dark"
 *
 * @throws Error when the theme lacks a token the page reads.
 */
export function pageStyle(name: ThemeName): Record<string, string> {
  const style: Record<string, string> = { "color-scheme": name, "--lc-font": rendererTheme(name).fontFamily };
  for (const [variable, path] of PAGE_VARIABLES) {
    let value: unknown = TOKENS[name];
    for (const part of path.split(".")) value = (value as Record<string, unknown> | undefined)?.[part];
    const found = (value as { $value?: unknown } | undefined)?.$value;
    if (typeof found !== "string") throw new Error(`The ${name} theme has no token \`${path}\`.`);
    style[variable] = found;
  }
  return style;
}

/**
 * The theme an address names with `?theme=light` or `?theme=dark`, or null when it names
 * none. The page of timelines reads it, so that a picture of a timeline can be taken in a
 * chosen theme whatever the system asks for.
 *
 * @example
 * themeOfAddress("?timeline=shapes&theme=dark"); // "dark"
 * themeOfAddress("?theme=sepia"); // null
 */
export function themeOfAddress(search: string): ThemeName | null {
  const named = new URLSearchParams(search).get("theme");
  return named === "light" || named === "dark" ? named : null;
}

/**
 * Whether an address asks for the player that goes inside another page, with `?embed`. The
 * value is not read, so `?embed` and `?embed=1` say the same.
 *
 * @example
 * embeddedOfAddress("?embed&theme=dark"); // true
 * embeddedOfAddress("?theme=dark"); // false
 */
export function embeddedOfAddress(search: string): boolean {
  return new URLSearchParams(search).has("embed");
}

/** The theme the renderer draws the canvas with. */
export function rendererTheme(name: ThemeName): Theme {
  return themeFromTokens(TOKENS[name]);
}
