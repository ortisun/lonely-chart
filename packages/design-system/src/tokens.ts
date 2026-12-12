// The tokens of the themes as CSS variables. A control of the studio reads a variable, never a
// raw value, so a theme changes the studio without a change to a control (the visual design
// rules: everything visual is a token). The file `tokens.css` is written from here by
// `pnpm tokens` and checked by `pnpm tokens:check`.

/** A token as the format of the W3C Design Tokens Community Group writes it. */
interface Token {
  readonly $value: unknown;
  readonly $type?: string;
}

/** A dimension or a duration: a number and its unit. */
interface Measure {
  readonly value: number;
  readonly unit: string;
}

/**
 * The name of the CSS variable of a token: its path, with a dash for each dot.
 *
 * @example
 * variableOf("color.text.default"); // "--lc-color-text-default"
 */
export function variableOf(path: string): string {
  return `--lc-${path.replaceAll(".", "-")}`;
}

/**
 * The value of a token in CSS, by its type: a color as written, a dimension or a duration with
 * its unit, a family as a list with quoted names, a cubic Bézier as `cubic-bezier()`, and a
 * shadow as `box-shadow` writes it.
 *
 * @example
 * cssValue({ value: 14, unit: "px" }, "dimension"); // "14px"
 * cssValue(["system-ui", "Segoe UI"], "fontFamily"); // "system-ui, \"Segoe UI\""
 * cssValue([0.2, 0, 0, 1], "cubicBezier"); // "cubic-bezier(0.2, 0, 0, 1)"
 *
 * @throws Error when the value does not have the shape of its type.
 */
export function cssValue(value: unknown, type: string | undefined): string {
  const measure = (found: unknown): string => {
    const { value: number, unit } = found as Measure;
    if (typeof number !== "number" || typeof unit !== "string") throw new Error(`A ${type ?? "measure"} needs a number and a unit, and it has ${JSON.stringify(found)}.`);
    return `${number}${unit}`;
  };
  switch (type) {
    case "color":
      if (typeof value !== "string") throw new Error(`A color is a string, and it has ${JSON.stringify(value)}.`);
      return value;
    case "dimension":
    case "duration":
      return measure(value);
    case "fontFamily":
      return (value as string[]).map((name) => (/^[a-z-]+$/i.test(name) ? name : `"${name}"`)).join(", ");
    case "fontWeight":
    case "number":
      return String(value);
    case "cubicBezier":
      return `cubic-bezier(${(value as number[]).join(", ")})`;
    case "shadow": {
      const shadow = value as { color: string; offsetX: Measure; offsetY: Measure; blur: Measure; spread: Measure };
      return [shadow.offsetX, shadow.offsetY, shadow.blur, shadow.spread].map(measure).concat(shadow.color).join(" ");
    }
    default:
      throw new Error(`The type \`${String(type)}\` has no CSS value here.`);
  }
}

/**
 * Every token of a theme as a pair of a CSS variable and its value, in the order of the file.
 * A token's type is its own `$type` or the nearest group's, as the format says.
 *
 * @example
 * declarations({ color: { $type: "color", canvas: { $value: "#f6f6f3" } } });
 * // [["--lc-color-canvas", "#f6f6f3"]]
 */
export function declarations(tokens: unknown): Array<readonly [string, string]> {
  const found: Array<readonly [string, string]> = [];
  const walk = (node: Record<string, unknown>, path: string[], type: string | undefined): void => {
    const own = typeof node["$type"] === "string" ? (node["$type"] as string) : type;
    if ("$value" in node) {
      found.push([variableOf(path.join(".")), cssValue((node as unknown as Token).$value, own)]);
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith("$") || typeof value !== "object" || value === null) continue;
      walk(value as Record<string, unknown>, [...path, key], own);
    }
  };
  walk(tokens as Record<string, unknown>, [], undefined);
  return found;
}

/**
 * The style sheet of both themes: the light one on the root and on `.lc-light`, the dark one
 * on `.lc-dark` and on the root when the system asks for a dark appearance and no class forces
 * the light one.
 *
 * @throws Error when the themes do not have the same tokens.
 */
export function cssOfThemes(light: unknown, dark: unknown): string {
  const [lights, darks] = [declarations(light), declarations(dark)];
  const names = (list: Array<readonly [string, string]>) => list.map(([name]) => name).join(" ");
  if (names(lights) !== names(darks)) throw new Error("The light and dark themes must have the same tokens, in the same order.");
  const block = (selector: string, list: Array<readonly [string, string]>, scheme: string, indent = "") =>
    [`${indent}${selector} {`, `${indent}  color-scheme: ${scheme};`, ...list.map(([name, value]) => `${indent}  ${name}: ${value};`), `${indent}}`].join("\n");
  return [
    "/* Written by `pnpm tokens` from libraries/themes/. Do not edit: change the tokens. */",
    block(":root,\n.lc-light", lights, "light"),
    block(".lc-dark", darks, "dark"),
    "@media (prefers-color-scheme: dark) {",
    block(":root:not(.lc-light)", darks, "dark", "  "),
    "}",
    "",
  ].join("\n");
}
