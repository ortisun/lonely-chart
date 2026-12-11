// What a timeline needs from outside while it is recorded: a way to measure text, a way to
// typeset TeX, and the list of the objects made, so that the state of each can be kept at
// every step. It is set for the time of one recording and read by the objects as they are
// made. TeX is a port: the runtime names what it needs, and an adapter outside it (MathJax,
// in `tex/mathjax.ts`) provides it, so a page that draws no formula loads no TeX engine.
import type { Affine } from "./marks.ts";
import type { Points } from "./math/bezier.ts";
import type { Mobject } from "./mobject/mobject.ts";

/** A font as the engine names it: a family of the theme, a weight and a slant. */
export interface FontSpec {
  readonly family: "sans" | "mono";
  readonly weight: "normal" | "bold";
  readonly italic: boolean;
}

/** The width of a line of text, in ems of its font. */
export type TextMeasure = (text: string, font: FontSpec) => number;

const NARROW = new Set("iljtfIr.,:;'`|![](){} ".split(""));
const WIDE = new Set("mwMW@%".split(""));

/**
 * The width of a line of text estimated from its characters, with no browser: enough to
 * place a label, and the same on every machine. A page gives a measure of its own, made
 * with a canvas, when it records a timeline.
 *
 * @example
 * estimateText("lonely", { family: "sans", weight: "normal", italic: false }); // about 2.7
 */
export const estimateText: TextMeasure = (text, font) => {
  if (font.family === "mono") return [...text].length * 0.6;
  let width = 0;
  for (const character of text) {
    if (NARROW.has(character)) width += 0.28;
    else if (WIDE.has(character)) width += 0.85;
    else if (character >= "A" && character <= "Z") width += 0.66;
    else if (character >= "0" && character <= "9") width += 0.556;
    else if (character.codePointAt(0)! > 0x2e7f) width += 1;
    else width += 0.53;
  }
  return font.weight === "bold" ? width * 1.06 : width;
};

/** One glyph of typeset TeX: a letter, a symbol, a piece of a delimiter or a rule. */
export interface TexGlyphOutline {
  /**
   * What the glyph is, the same in every formula: the character for a glyph of the font, whose
   * code point already carries the variant (an italic x is U+1D465, an upright one U+0078), or
   * `"rule"` for a bar such as the line of a fraction. Two glyphs with one identity are the same
   * letter, which is how parts of two formulas are matched.
   */
  readonly identity: string;
  /** The character of the glyph, or null for a rule or a line. */
  readonly character: string | null;
  /** The outline in ems: y goes up, the baseline is at 0 and the left side of the formula at 0. */
  readonly points: Points;
  /** The outline as SVG path data in the units of the font, before {@link transform}. */
  readonly path: string;
  /** The placement of {@link path}: from the units of the font to ems, with y up. */
  readonly transform: Affine;
  /** The classes set by `\class` on the groups around the glyph, the outermost first. */
  readonly classes: readonly string[];
}

/** A formula typeset by a {@link TexRenderer}. */
export interface TypesetTex {
  /** The glyphs, in the order the formula is read. */
  readonly glyphs: readonly TexGlyphOutline[];
  /** The width of the formula, in ems. */
  readonly width: number;
  /** How far the formula rises above its baseline, in ems. */
  readonly height: number;
  /** How far the formula goes under its baseline, in ems. */
  readonly depth: number;
}

/**
 * What typesets TeX for a recording. `render` is synchronous, so that `record` stays
 * synchronous: an adapter does its slow work (loading a TeX engine and its fonts) once, before
 * the recording, when it is made.
 */
export interface TexRenderer {
  /**
   * Typeset a TeX string, in display style or in the style of a line of text.
   *
   * @throws Error when the TeX cannot be read, quoting the TeX and what is wrong.
   */
  render(tex: string, display: boolean): TypesetTex;
}

/** The state of one recording. */
export interface Recording {
  /** Every object made since the recording started, in the order they were made. */
  readonly universe: Mobject[];
  readonly measureText: TextMeasure;
  /** What typesets TeX, when the recording was given one. */
  readonly tex?: TexRenderer;
  /** The time of the recording, in seconds, moved by `play` and `wait`. */
  time: number;
}

let recording: Recording | null = null;

/** The recording under way, or null outside one. */
export function currentRecording(): Recording | null {
  return recording;
}

/** The measure of text of the recording under way, or the estimate outside one. */
export function measureText(text: string, font: FontSpec): number {
  return (recording?.measureText ?? estimateText)(text, font);
}

/** What to write to give a recording a TeX renderer. */
const TEX_HINT =
  "give record a TeX renderer: `record(construct, { tex: await createMathJaxRenderer() })`, with createMathJaxRenderer from `@lonely-chart/visual-runtime/mathjax`.";

/**
 * Typeset TeX with the renderer of the recording under way.
 *
 * @example
 * const formula = renderTex("x^2", true);
 * formula.glyphs.length; // 2
 *
 * @throws Error when no recording is under way or the recording has no TeX renderer, and
 * when the renderer cannot read the TeX.
 */
export function renderTex(tex: string, display: boolean): TypesetTex {
  if (!recording) throw new Error(`TeX is typeset while a timeline is recorded, and none is: make the formula inside record, and ${TEX_HINT}`);
  if (!recording.tex) throw new Error(`This recording has no TeX renderer to typeset "${tex.length > 60 ? `${tex.slice(0, 60)}...` : tex}": ${TEX_HINT}`);
  return recording.tex.render(tex, display);
}

/** Tell the recording under way about a new object. Outside a recording it does nothing. */
export function register(mobject: Mobject): void {
  recording?.universe.push(mobject);
}

/**
 * Run a function as one recording. A recording does not nest: a timeline is recorded from
 * start to end before the next one starts.
 *
 * @throws Error when a recording is already under way.
 */
export function withRecording<T>(state: Recording, run: () => T): T {
  if (recording) throw new Error("A timeline is already being recorded: record one at a time.");
  recording = state;
  try {
    return run();
  } finally {
    recording = null;
  }
}
