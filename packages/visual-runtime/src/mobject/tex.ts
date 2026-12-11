// Formulas typeset with TeX, as Manim's MathTex and Tex. The TeX renderer of the recording
// (MathJax, by default) gives the outline of every glyph, and each glyph becomes a filled
// shape, so a formula is drawn, colored and morphed like any other shape.
//
// A formula given as several strings keeps each string as a part that can be found, colored
// and matched with the parts of another formula. The parts are told apart by wrapping each
// in `\class{lcpart-N}{...}` and reading the class back from the SVG, rather than by typesetting
// each part alone and counting its glyphs (what older Manim did): a part alone can typeset to
// more or fewer glyphs than inside the whole (`\frac{`, a `\left(` without its `\right`), and a
// class marks exactly the glyphs the part made. MathJax sets the class on the node itself when
// the part is one token, so the spacing of `+` or of `\sum` is the spacing it has unwrapped. A
// part whose braces do not balance, such as `"\frac{"`, is wrapped token by token: every token
// it owns gets its class, and a construct that spans several parts (`\frac`, `\left ... \right`)
// takes the class of the part that opens it.
import { renderTex } from "../environment.ts";
import type { Points } from "../math/bezier.ts";
import { DOWN, FRAME_WIDTH, LEFT, MED_LARGE_BUFF, MED_SMALL_BUFF, RIGHT, UP, type Vec3 } from "../math/vec.ts";
import { FOREGROUND, MUTED, type Paint } from "../paint.ts";
import { Line } from "./geometry.ts";
import type { Mobject } from "./mobject.ts";
import { DEFAULT_FONT_SIZE } from "./text.ts";
import { VMobject } from "./vmobject.ts";

/** The prefix of the class that marks the glyphs of a part. */
const PART_CLASS = "lcpart-";

/**
 * One glyph of a formula: a letter, a symbol, a piece of a delimiter or a rule, as a filled
 * shape with no stroke.
 *
 * @example
 * const x = new MathTex("x^2").getGlyphs()[0];
 * x.texId; // "𝑥", the same in every formula that has an italic x
 */
export class TexGlyph extends VMobject {
  /**
   * What the glyph is, the same in every formula: its character, whose code point carries the
   * variant (an italic x is U+1D465), or `"rule"` for a bar. A copy keeps it, so a glyph is
   * matched with the same letter of another formula after any change of place or size.
   */
  texId: string;

  constructor(points: Points, texId: string, color: Paint = FOREGROUND) {
    super({ fillColor: color, fillOpacity: 1, strokeColor: color, strokeWidth: 0 });
    this.points = points;
    this.texId = texId;
  }
}

/**
 * One part of a {@link MathTex}: the glyphs that one of its strings made.
 *
 * @example
 * const sum = new MathTex("a", "+", "b");
 * sum.getPartByTex("+")?.texString; // "+"
 */
export class TexPart extends VMobject {
  /** The TeX string the part was made from. */
  texString: string;

  constructor(texString: string, glyphs: TexGlyph[]) {
    super();
    this.texString = texString;
    this.add(...glyphs);
  }

  /** The glyphs of the part, in the order the formula is read. */
  getGlyphs(): TexGlyph[] {
    return this.submobjects.filter((member): member is TexGlyph => member instanceof TexGlyph);
  }
}

/** How a formula is made. */
export interface TexOptions {
  /** The size of the font: one em is `fontSize / 100` scene units. 48 by default. */
  readonly fontSize?: number;
  /** The paint of the glyphs: the foreground of the theme by default. */
  readonly color?: Paint;
}

/** How a formula of several parts is made. */
export interface MathTexOptions extends TexOptions {
  /**
   * Substrings that become parts of their own wherever they appear, so that they can be found,
   * colored and matched: `["x"]` makes every x a part.
   */
  readonly substringsToIsolate?: readonly string[];
  /** Paints for substrings, which are isolated as parts: `{ x: BLUE, y: ORANGE }`. */
  readonly texToColorMap?: Readonly<Record<string, Paint>>;
  /** What is put between two strings when they are joined: a space for math, nothing for text. */
  readonly argSeparator?: string;
  /** Typeset in display style, as a formula on a line of its own: true for math, false for text. */
  readonly display?: boolean;
}

/** What finding a part by its TeX accepts. */
export interface TexMatchOptions {
  /** Match a part whose TeX contains the given TeX, not only one equal to it: true by default. */
  readonly substring?: boolean;
}

/** The size of one em, in scene units, for a size of font. */
function emOf(fontSize: number): number {
  if (!Number.isFinite(fontSize) || fontSize <= 0) throw new Error(`fontSize is ${fontSize}: give a number above 0, such as 48.`);
  return fontSize / 100;
}

/**
 * A formula of one TeX string, whose inner objects are its glyphs.
 *
 * @example
 * const euler = new SingleStringMathTex("e^{i\\pi} + 1 = 0");
 * stage.play(write(euler));
 *
 * @throws Error when no TeX renderer was given to `record`, or the TeX cannot be read.
 */
export class SingleStringMathTex extends VMobject {
  /** The TeX the formula was made from. */
  texString: string;
  /** The size of the font the formula was made with. */
  fontSize: number;

  constructor(texString: string, options: TexOptions & { readonly display?: boolean } = {}) {
    super();
    this.texString = texString;
    this.fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
    const em = emOf(this.fontSize);
    const typeset = renderTex(texString, options.display ?? true);
    this.add(...typeset.glyphs.filter((glyph) => glyph.points.length > 0).map((glyph) => toGlyph(glyph.points, glyph.identity, em, options.color)));
    this.center();
  }

  /** The glyphs of the formula, in the order it is read. */
  getGlyphs(): TexGlyph[] {
    return this.getFamily().filter((member): member is TexGlyph => member instanceof TexGlyph);
  }
}

function toGlyph(points: Points, identity: string, em: number, color: Paint | undefined): TexGlyph {
  return new TexGlyph(
    points.map((point): Vec3 => [point[0] * em, point[1] * em, 0]),
    identity,
    color ?? FOREGROUND,
  );
}

/**
 * A formula of one or more TeX strings, each an inner part that can be found, colored and
 * matched with the parts of another formula. A string can be split further with
 * `substringsToIsolate`, or with Manim's double braces: `"{{ a^2 }} + {{ b^2 }}"`.
 *
 * @example
 * const pythagoras = new MathTex("a^2", "+", "b^2", "=", "c^2");
 * pythagoras.setColorByTex("c^2", ACCENT);
 * stage.play(write(pythagoras));
 *
 * @throws Error when no TeX renderer was given to `record`, when the TeX cannot be read, and
 * when the parts cannot be told apart.
 */
export class MathTex extends VMobject {
  /** The strings of the parts, after splitting. */
  texStrings: readonly string[];
  /** The whole TeX, the strings joined. */
  texString: string;
  /** The size of the font the formula was made with. */
  fontSize: number;

  constructor(...args: Array<string | MathTexOptions>) {
    super();
    const strings = args.filter((arg): arg is string => typeof arg === "string");
    const options: MathTexOptions = Object.assign({}, ...args.filter((arg) => typeof arg !== "string"));
    if (strings.length === 0) throw new Error("A formula needs at least one TeX string: new MathTex(\"x^2\").");
    // Tex passes this hidden option: its strings are text, with math between dollars.
    const textMode = (options as { readonly textMode?: boolean }).textMode === true;
    const isolate = [...(options.substringsToIsolate ?? []), ...Object.keys(options.texToColorMap ?? {})];
    this.texStrings = splitTexStrings(strings, isolate);
    const separator = options.argSeparator ?? (textMode ? "" : " ");
    this.texString = this.texStrings.join(separator);
    this.fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
    const em = emOf(this.fontSize);
    const glyphs = typesetParts(this.texStrings, separator, options.display ?? !textMode, textMode);
    this.add(...this.texStrings.map((tex, at) => new TexPart(tex, (glyphs[at] ?? []).map((glyph) => toGlyph(glyph.points, glyph.identity, em, options.color)))));
    this.center();
    if (options.texToColorMap) this.setColorByTexToColorMap(options.texToColorMap);
  }

  /** The parts of the formula, one for each string, in order. */
  getParts(): TexPart[] {
    return this.submobjects.filter((member): member is TexPart => member instanceof TexPart);
  }

  /** The glyphs of the formula, in the order it is read. */
  getGlyphs(): TexGlyph[] {
    return this.getFamily().filter((member): member is TexGlyph => member instanceof TexGlyph);
  }

  /**
   * The parts whose TeX contains a TeX, or equals it with `substring: false`, as one group.
   *
   * @example
   * new MathTex("x", "+", "x^2").getPartsByTex("x").submobjects.length; // 2
   */
  getPartsByTex(tex: string, options: TexMatchOptions = {}): VMobject {
    const group = new VMobject();
    group.add(...this.getParts().filter((part) => matchesTex(part.texString, tex, options)));
    return group;
  }

  /** The first part whose TeX contains a TeX, or equals it with `substring: false`, or null. */
  getPartByTex(tex: string, options: TexMatchOptions = {}): TexPart | null {
    return this.getParts().find((part) => matchesTex(part.texString, tex, options)) ?? null;
  }

  /**
   * Paint the parts whose TeX contains a TeX.
   *
   * @example
   * new MathTex("x", "=", "2").setColorByTex("x", BLUE);
   */
  setColorByTex(tex: string, paint: Paint, options: TexMatchOptions = {}): this {
    for (const part of this.getParts()) {
      if (matchesTex(part.texString, tex, options)) part.setColor(paint);
    }
    return this;
  }

  /** Paint parts by their TeX: `{ x: BLUE, y: ORANGE }`. */
  setColorByTexToColorMap(map: Readonly<Record<string, Paint>>, options: TexMatchOptions = {}): this {
    for (const [tex, paint] of Object.entries(map)) this.setColorByTex(tex, paint, options);
    return this;
  }

  /**
   * The index of a part among the parts of the formula.
   *
   * @throws Error when the object is not a part of this formula.
   */
  indexOfPart(part: Mobject): number {
    const index = this.getParts().indexOf(part as TexPart);
    if (index < 0) throw new Error("The object is not a part of this formula: take it from getParts or getPartByTex of the same formula.");
    return index;
  }

  /**
   * The index of the first part whose TeX contains a TeX.
   *
   * @throws Error when no part has that TeX.
   */
  indexOfPartByTex(tex: string, options: TexMatchOptions = {}): number {
    const part = this.getPartByTex(tex, options);
    if (!part) throw new Error(`No part of the formula "${this.texString}" has the TeX "${tex}": isolate it with substringsToIsolate.`);
    return this.indexOfPart(part);
  }
}

/**
 * Text typeset by TeX, with math between dollars: `new Tex("The area is $\\pi r^2$.")`. Each
 * string is a part, as in {@link MathTex}. For text alone, the native {@link Text} is lighter.
 *
 * @example
 * const caption = new Tex("Euler's identity: ", "$e^{i\\pi} + 1 = 0$");
 *
 * @throws Error when no TeX renderer was given to `record`, or the TeX cannot be read.
 */
export class Tex extends MathTex {
  constructor(...args: Array<string | MathTexOptions>) {
    super(...args, { textMode: true } as MathTexOptions);
  }
}

/** How a title is made. */
export interface TitleOptions extends MathTexOptions {
  /** Draw a line under the title: true by default. */
  readonly includeUnderline?: boolean;
  /** Make the line as wide as the title, not as the frame less one unit on each side: false by default. */
  readonly matchUnderlineWidthToText?: boolean;
  /** The gap between the title and its line: 0.25 by default. */
  readonly underlineBuff?: number;
}

/**
 * A title at the top of the frame, typeset by TeX, with a line under it.
 *
 * @example
 * stage.add(new Title("The ", "Fourier", " transform"));
 */
export class Title extends Tex {
  /** The line under the title, or null without one. */
  underline: Line | null = null;

  constructor(...args: Array<string | TitleOptions>) {
    super(...args);
    const options: TitleOptions = Object.assign({}, ...args.filter((arg) => typeof arg !== "string"));
    this.toEdge(UP);
    if (options.includeUnderline ?? true) {
      const line = new Line(LEFT, RIGHT, { color: MUTED, strokeWidth: 2 });
      line.nextTo(this, DOWN, { buff: options.underlineBuff ?? MED_SMALL_BUFF });
      if (options.matchUnderlineWidthToText) line.matchWidth(this);
      else line.setWidth(FRAME_WIDTH - 2);
      this.underline = line;
      this.add(line);
    }
  }
}

/**
 * A list of items typeset by TeX, each after a bullet, one under the other.
 *
 * @example
 * const list = new BulletedList("One clock", "One model", "Many stories");
 * stage.play(write(list));
 * list.fadeAllBut(1);
 */
export class BulletedList extends VMobject {
  constructor(...args: Array<string | (TexOptions & { readonly buff?: number })>) {
    super();
    const items = args.filter((arg): arg is string => typeof arg === "string");
    const options: TexOptions & { buff?: number } = Object.assign({}, ...args.filter((arg) => typeof arg !== "string"));
    const style: MathTexOptions = {
      ...(options.fontSize === undefined ? {} : { fontSize: options.fontSize }),
      ...(options.color === undefined ? {} : { color: options.color }),
    };
    this.add(...items.map((item) => new Tex("$\\bullet$\\enspace ", item, style)));
    this.arrange(DOWN, { buff: options.buff ?? MED_LARGE_BUFF * 0.5, alignedEdge: LEFT });
  }

  /** The items, each a {@link Tex} whose second part is the text of the item. */
  getItems(): Tex[] {
    return this.submobjects.filter((member): member is Tex => member instanceof Tex);
  }

  /** The first item whose text contains a TeX, or null. */
  getPartByTex(tex: string, options: TexMatchOptions = {}): Tex | null {
    return this.getItems().find((item) => matchesTex(item.texStrings.slice(1).join(""), tex, options)) ?? null;
  }

  /**
   * Make every item but one fainter, to show which one is spoken of.
   *
   * @throws Error when no item has the index or the TeX.
   */
  fadeAllBut(indexOrTex: number | string, opacity = 0.5): this {
    const items = this.getItems();
    const kept = typeof indexOrTex === "number" ? items[indexOrTex] : this.getPartByTex(indexOrTex);
    if (!kept) throw new Error(`The list has no item ${typeof indexOrTex === "number" ? `at index ${indexOrTex}` : `with the TeX "${indexOrTex}"`}.`);
    for (const item of items) item.setOpacity(item === kept ? 1 : opacity);
    return this;
  }
}

function matchesTex(partTex: string, tex: string, options: TexMatchOptions): boolean {
  return (options.substring ?? true) ? partTex.includes(tex) : partTex.trim() === tex.trim();
}

// ----- Splitting the strings into parts -----

/**
 * The strings of the parts: each string split at Manim's double braces and at the substrings
 * to isolate. A piece made by splitting that holds only spaces is left out.
 */
function splitTexStrings(strings: readonly string[], isolate: readonly string[]): string[] {
  const result: string[] = [];
  const wanted = [...new Set(isolate.filter((item) => item !== ""))].sort((a, b) => b.length - a.length);
  const pattern = wanted.length > 0 ? new RegExp(`(${wanted.map((item) => item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`) : null;
  for (const string of strings) {
    const pieces = splitDoubleBraces(string);
    if (pieces.length === 1 && !pattern) {
      result.push(string);
      continue;
    }
    for (const piece of pieces) {
      const split = pattern ? piece.split(pattern) : [piece];
      for (const item of split) if (item.trim() !== "") result.push(item);
    }
  }
  return result;
}

/**
 * A string split at Manim's double braces, `{{ a }} + {{ b }}`: a `{{` opens a part only at the
 * start of the string or after a space, so `\frac{{{n}}}{k}` and `a^{{2}}` are left alone.
 */
function splitDoubleBraces(tex: string): string[] {
  const pieces: string[] = [];
  let start = 0;
  let at = 0;
  while (at < tex.length) {
    if (tex.startsWith("{{", at) && (at === 0 || /\s/.test(tex[at - 1] as string))) {
      // Find the `}}` that closes it, counting the braces between.
      let depth = 0;
      let end = -1;
      for (let scan = at + 2; scan < tex.length; scan += 1) {
        const character = tex[scan];
        if (character === "\\") {
          scan += 1;
          continue;
        }
        if (character === "{") depth += 1;
        else if (character === "}") {
          if (depth === 0 && tex[scan + 1] === "}") {
            end = scan;
            break;
          }
          depth -= 1;
        }
      }
      if (end < 0) break;
      pieces.push(tex.slice(start, at), tex.slice(at + 2, end));
      at = end + 2;
      start = at;
      continue;
    }
    at += 1;
  }
  pieces.push(tex.slice(start));
  return pieces.filter((piece) => piece.trim() !== "");
}

// ----- Telling the parts apart -----

interface Token {
  readonly text: string;
  /** The part the token belongs to, or null for the space put between two parts. */
  readonly part: number | null;
}

/** Commands whose arguments are typeset as math, by their number of arguments. */
const MATH_ARGUMENTS: Readonly<Record<string, number>> = {
  frac: 2, dfrac: 2, tfrac: 2, cfrac: 2, binom: 2, dbinom: 2, tbinom: 2, genfrac: 6, overset: 2, underset: 2, stackrel: 2,
  sqrt: 1, overline: 1, underline: 1, overbrace: 1, underbrace: 1, overleftarrow: 1, overrightarrow: 1, overleftrightarrow: 1,
  underleftarrow: 1, underrightarrow: 1, widehat: 1, widetilde: 1, hat: 1, check: 1, tilde: 1, acute: 1, grave: 1, dot: 1,
  ddot: 1, dddot: 1, breve: 1, bar: 1, vec: 1, mathring: 1, mathrm: 1, mathit: 1, mathbf: 1, mathsf: 1, mathtt: 1,
  mathcal: 1, mathbb: 1, mathfrak: 1, mathscr: 1, mathnormal: 1, boldsymbol: 1, bm: 1, pmb: 1, operatorname: 1, mathop: 1,
  mathbin: 1, mathrel: 1, mathord: 1, mathopen: 1, mathclose: 1, mathpunct: 1, mathinner: 1, phantom: 1, hphantom: 1,
  vphantom: 1, smash: 1, boxed: 1, cancel: 1, bcancel: 1, xcancel: 1, cancelto: 2, xrightarrow: 1, xleftarrow: 1,
  displaylines: 1, substack: 1, big: 1, Big: 1, bigg: 1, Bigg: 1, bigl: 1, Bigl: 1, biggl: 1, Biggl: 1, bigr: 1, Bigr: 1,
  biggr: 1, Biggr: 1, bigm: 1, Bigm: 1, biggm: 1, Biggm: 1,
};

/** Commands with an optional argument in brackets before the others. */
const OPTIONAL_ARGUMENT = new Set(["sqrt", "xrightarrow", "xleftarrow"]);

/** Commands whose arguments are not math (text, names, sizes), kept whole with the command. */
const RAW_ARGUMENTS: Readonly<Record<string, number>> = {
  text: 1, textrm: 1, textit: 1, textbf: 1, textsf: 1, texttt: 1, textup: 1, textnormal: 1, mbox: 1, hbox: 1, emph: 1,
  class: 2, cssId: 2, style: 2, href: 2, data: 2, label: 1, tag: 1, ref: 1, eqref: 1, hspace: 1, mspace: 1, rule: 2,
};

/** Commands that set what follows, take no argument, or only space: never wrapped. */
const STRUCTURE = new Set([
  "\\\\", "\\cr", "\\hline", "\\hdashline", "\\newline", "\\displaystyle", "\\textstyle", "\\scriptstyle", "\\scriptscriptstyle",
  "\\limits", "\\nolimits", "\\over", "\\atop", "\\choose", "\\brace", "\\brack", "\\above", "\\nonumber", "\\notag", "\\middle",
  "\\quad", "\\qquad", "\\,", "\\:", "\\;", "\\!", "\\ ", "\\>", "\\enspace", "\\thinspace", "\\medspace", "\\thickspace",
  "\\negthinspace", "\\negmedspace", "\\negthickspace", "\\allowbreak", "\\nobreak",
  "\\tiny", "\\small", "\\normalsize", "\\large", "\\Large", "\\LARGE", "\\huge", "\\Huge", "\\rm", "\\it", "\\bf", "\\cal",
  "&", "'", "^", "_", "~",
]);

/** Commands followed by a size. */
const DIMENSIONED = new Set(["\\kern", "\\mkern", "\\hskip", "\\mskip"]);

function tokenize(source: string, ownerOf: (offset: number) => number | null): Token[] {
  const tokens: Token[] = [];
  let at = 0;
  while (at < source.length) {
    let end: number;
    const character = source[at] as string;
    if (character === "\\") {
      const word = /^\\[a-zA-Z]+/.exec(source.slice(at));
      end = word ? at + word[0].length : at + 1 + (source.codePointAt(at + 1) !== undefined && source.codePointAt(at + 1)! > 0xffff ? 2 : 1);
    } else if (character === "%") {
      const newline = source.indexOf("\n", at);
      end = newline < 0 ? source.length : newline + 1;
    } else if (/\s/.test(character)) {
      end = at + 1;
      while (end < source.length && /\s/.test(source[end] as string)) end += 1;
    } else {
      end = at + (source.codePointAt(at)! > 0xffff ? 2 : 1);
    }
    const text = source.slice(Math.min(at, source.length), Math.min(end, source.length));
    tokens.push({ text, part: /^\s|^%/.test(text) ? null : ownerOf(at) });
    at = end;
  }
  return tokens;
}

const blank = (token: Token | undefined): boolean => token !== undefined && (/^\s/.test(token.text) || token.text.startsWith("%"));

/** The TeX of the parts with each part's glyphs wrapped in its class. */
function wrapParts(tokens: readonly Token[]): string {
  const raw = (from: number, to: number): string => tokens.slice(from, to).map((token) => token.text).join("");
  const skipBlank = (from: number): number => {
    let at = from;
    while (blank(tokens[at])) at += 1;
    return at;
  };
  /** The index after the token that closes the group opened at `from`. */
  const closeOf = (from: number, open: string, close: string): number => {
    let depth = 0;
    for (let at = from; at < tokens.length; at += 1) {
      const text = (tokens[at] as Token).text;
      if (text === open) depth += 1;
      else if (text === close) {
        depth -= 1;
        if (depth === 0) return at + 1;
      }
    }
    return tokens.length;
  };
  /** The end of an argument: a group in braces, or one token. */
  const argumentEnd = (from: number): number => {
    const token = tokens[from];
    if (!token) return from;
    if (token.text === "{") return closeOf(from, "{", "}");
    return from + 1;
  };
  /** The end of the item that starts at `from`: a group, a command with its arguments, or a token. */
  const itemEnd = (from: number): number => {
    const token = tokens[from] as Token;
    const text = token.text;
    if (text === "{") return closeOf(from, "{", "}");
    if (text === "\\left") {
      let depth = 0;
      for (let at = from; at < tokens.length; at += 1) {
        const inner = (tokens[at] as Token).text;
        if (inner === "\\left") depth += 1;
        else if (inner === "\\right") {
          depth -= 1;
          if (depth === 0) return argumentEnd(skipBlank(at + 1));
        }
      }
      return tokens.length;
    }
    if (text === "\\begin") {
      const nameEnd = argumentEnd(skipBlank(from + 1));
      const name = raw(skipBlank(from + 1), nameEnd);
      let depth = 0;
      for (let at = from; at < tokens.length; at += 1) {
        const inner = (tokens[at] as Token).text;
        if (inner === "\\begin" || inner === "\\end") {
          const argEnd = argumentEnd(skipBlank(at + 1));
          if (raw(skipBlank(at + 1), argEnd) !== name) continue;
          depth += inner === "\\begin" ? 1 : -1;
          if (depth === 0) return argEnd;
        }
      }
      return tokens.length;
    }
    const command = text.startsWith("\\") ? text.slice(1) : "";
    const count = MATH_ARGUMENTS[command] ?? RAW_ARGUMENTS[command] ?? 0;
    let at = from + 1;
    if (OPTIONAL_ARGUMENT.has(command) && tokens[skipBlank(at)]?.text === "[") at = closeOf(skipBlank(at), "[", "]");
    for (let argument = 0; argument < count; argument += 1) at = argumentEnd(skipBlank(at));
    return at;
  };
  const partsIn = (from: number, to: number): Set<number> => {
    const parts = new Set<number>();
    for (let at = from; at < to; at += 1) {
      const part = (tokens[at] as Token).part;
      if (part !== null) parts.add(part);
    }
    return parts;
  };
  const wrap = (part: number | null, text: string): string => (part === null ? text : `\\class{${PART_CLASS}${part}}{${text}}`);
  /** An argument of a command or a script, always in braces. */
  const argument = (from: number, to: number): string => {
    if (tokens[from]?.text === "{") return `{${sequence(from + 1, to - 1)}}`;
    return `{${sequence(from, to)}}`;
  };
  const item = (from: number, to: number): string => {
    const parts = partsIn(from, to);
    const head = tokens[from] as Token;
    if (parts.size <= 1) return wrap(parts.size === 1 ? ([...parts][0] as number) : null, raw(from, to));
    if (head.text === "{") return `{${sequence(from + 1, to - 1)}}`;
    const command = head.text.slice(1);
    if (head.text === "\\left") {
      // The delimiters take the class of the part that opens them; what is between keeps its own.
      const rightAt = (() => {
        for (let at = to - 1; at > from; at -= 1) if ((tokens[at] as Token).text === "\\right") return at;
        return to;
      })();
      const open = argumentEnd(skipBlank(from + 1));
      return wrap(head.part, `${raw(from, open)}${sequence(open, rightAt)}${raw(rightAt, to)}`);
    }
    if (head.text === "\\begin") {
      let open = argumentEnd(skipBlank(from + 1));
      // The columns of an array are a raw argument.
      if (/^\{(array|subarray|alignat\*?|alignedat)\}$/.test(raw(skipBlank(from + 1), open).replace(/\s/g, "")) && tokens[skipBlank(open)]?.text === "{") {
        open = argumentEnd(skipBlank(open));
      }
      let endAt = to;
      for (let at = to - 1; at > from; at -= 1) {
        if ((tokens[at] as Token).text === "\\end") {
          endAt = at;
          break;
        }
      }
      return wrap(head.part, `${raw(from, open)}${sequence(open, endAt)}${raw(endAt, to)}`);
    }
    if (command in MATH_ARGUMENTS) {
      let at = from + 1;
      let text = head.text;
      if (OPTIONAL_ARGUMENT.has(command) && tokens[skipBlank(at)]?.text === "[") {
        const start = skipBlank(at);
        const end = closeOf(start, "[", "]");
        text += `[${sequence(start + 1, end - 1)}]`;
        at = end;
      }
      while (at < to) {
        const start = skipBlank(at);
        if (start >= to) break;
        const end = argumentEnd(start);
        text += argument(start, end);
        at = end;
      }
      return wrap(head.part, text);
    }
    // Text, names and sizes cannot be split: the whole goes to the part of the command.
    return wrap(head.part, raw(from, to));
  };
  const sequence = (from: number, to: number): string => {
    let out = "";
    let at = from;
    while (at < to) {
      const token = tokens[at] as Token;
      if (blank(token) || token.text === "}") {
        out += token.text;
        at += 1;
        continue;
      }
      if (token.text === "^" || token.text === "_") {
        out += token.text;
        const start = skipBlank(at + 1);
        if (start >= to) {
          at = start;
          continue;
        }
        const end = Math.min(to, itemEnd(start));
        out += argument(start, end);
        at = end;
        continue;
      }
      if (DIMENSIONED.has(token.text)) {
        // A kern is followed by a size, such as `2mu`, which is not math.
        let end = at + 1;
        while (end < to && /^(\s+|[-+\d.,])$/.test((tokens[end] as Token).text)) end += 1;
        const unit = tokens.slice(end, end + 2).map((unitToken) => unitToken.text).join("");
        if (/^(em|ex|mu|pt|px|cm|mm|in|pc|bp|dd|cc|sp)$/.test(unit)) end += 2;
        out += raw(at, end);
        at = end;
        continue;
      }
      if (STRUCTURE.has(token.text)) {
        out += token.text;
        at += 1;
        continue;
      }
      const end = Math.min(to, itemEnd(at));
      out += item(at, Math.max(end, at + 1));
      at = Math.max(end, at + 1);
    }
    return out;
  };
  return sequence(0, tokens.length);
}

/** The outlines of a glyph as the renderer gives them. */
interface Outline {
  readonly points: Points;
  readonly identity: string;
}

/**
 * The glyphs of each part, in order.
 *
 * @throws Error when the TeX cannot be read, or when the parts cannot be told apart.
 */
function typesetParts(strings: readonly string[], separator: string, display: boolean, textMode: boolean): Outline[][] {
  const source = (tex: string): string => (textMode ? `\\text{${tex}}` : tex);
  const plain = strings.map(source).join(separator);
  if (strings.length === 1) {
    const typeset = renderTex(plain, display);
    return [typeset.glyphs.filter((glyph) => glyph.points.length > 0)];
  }
  let wrapped: string;
  if (textMode) {
    wrapped = strings.map((tex, at) => `\\class{${PART_CLASS}${at}}{${source(tex)}}`).join(separator);
  } else {
    const starts: number[] = [];
    let offset = 0;
    for (const tex of strings) {
      starts.push(offset);
      offset += tex.length + separator.length;
    }
    const ownerOf = (position: number): number | null => {
      for (let at = strings.length - 1; at >= 0; at -= 1) {
        const start = starts[at] as number;
        if (position >= start) return position < start + (strings[at] as string).length ? at : null;
      }
      return null;
    };
    wrapped = wrapParts(tokenize(plain, ownerOf));
  }
  let typeset;
  try {
    typeset = renderTex(wrapped, display);
  } catch (error) {
    // The TeX itself may be wrong: say so with the TeX that was given.
    renderTex(plain, display);
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`The parts of the formula "${plain}" cannot be told apart (${reason}): split the formula at other places, or give it as one string.`);
  }
  const glyphs = typeset.glyphs.filter((glyph) => glyph.points.length > 0);
  const owners = glyphs.map((glyph) => {
    for (let at = glyph.classes.length - 1; at >= 0; at -= 1) {
      const name = glyph.classes[at] as string;
      if (name.startsWith(PART_CLASS)) return Number(name.slice(PART_CLASS.length));
    }
    return null;
  });
  // A glyph that no part marks (the bar of an `\over`, a prime) goes with the glyph before it,
  // or after it at the start.
  const resolved = owners.map((owner, at) => {
    if (owner !== null) return owner;
    for (let back = at - 1; back >= 0; back -= 1) if (owners[back] !== null) return owners[back] as number;
    for (let ahead = at + 1; ahead < owners.length; ahead += 1) if (owners[ahead] !== null) return owners[ahead] as number;
    return 0;
  });
  const parts: Outline[][] = strings.map(() => []);
  glyphs.forEach((glyph, at) => parts[resolved[at] as number]?.push(glyph));
  return parts;
}
