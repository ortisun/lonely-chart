// Matrices, as Manim's Matrix: entries in rows and columns between two brackets. An entry is
// a native text by default, which needs no TeX renderer, a formula when the option asks for
// TeX, or any object. The brackets are filled outlines of the height of the entries, whose
// strokes keep their thickness at any height, like the braces.
//
// The matrix keeps its entries in one group, row after row, and its numbers of rows and
// columns: the rows and the columns are read from that group when asked, so a copy of the
// matrix answers with its own entries.
import { type Points, cornersPath } from "../math/bezier.ts";
import { DR, LEFT, MED_SMALL_BUFF, RIGHT, type Vec3 } from "../math/vec.ts";
import { FOREGROUND, type Paint } from "../paint.ts";
import { braceOutline } from "./brace.ts";
import { Mobject } from "./mobject.ts";
import { DecimalNumber, Integer } from "./numbers.ts";
import { MathTex } from "./tex.ts";
import { DEFAULT_FONT_SIZE, Text } from "./text.ts";
import { VGroup, VMobject } from "./vmobject.ts";

/** The thickness of the stroke of a bracket, in scene units. */
const BRACKET_THICKNESS = 0.035;
/** The length of the short strokes of a square bracket. */
const BRACKET_SERIF = 0.12;
/** How far a parenthesis bows. */
const PAREN_BOW = 0.14;

/** A bracket: square, round, a bar, curly, or none. */
export type BracketKind = "[" | "]" | "(" | ")" | "|" | "{" | "}" | "";

/**
 * The outline of a bracket of a height, its left side at x = 0 and its middle at y = 0. An
 * opening bracket opens to the right; a closing one, mirrored, to the left.
 *
 * @example
 * new VMobject({ fillOpacity: 1, strokeWidth: 0 }).setPoints(bracketOutline("(", 2));
 *
 * @throws Error when the bracket is not one of {@link BracketKind}.
 */
export function bracketOutline(kind: BracketKind, height: number): Points {
  const h = Math.max(height, 0.1) / 2;
  const t = BRACKET_THICKNESS;
  let points: Points;
  switch (kind) {
    case "":
      return [];
    case "[":
    case "]":
      points = cornersPath([
        [0, h, 0],
        [0, -h, 0],
        [BRACKET_SERIF, -h, 0],
        [BRACKET_SERIF, -h + t, 0],
        [t, -h + t, 0],
        [t, h - t, 0],
        [BRACKET_SERIF, h - t, 0],
        [BRACKET_SERIF, h, 0],
        [0, h, 0],
      ]);
      break;
    case "|":
      points = cornersPath([
        [0, h, 0],
        [0, -h, 0],
        [t, -h, 0],
        [t, h, 0],
        [0, h, 0],
      ]);
      break;
    case "(":
    case ")": {
      // Two cubic curves, the outer one bowing to x = 0 and the inner one to the thickness,
      // so the stroke is thick in the middle and thin at the ends.
      const end = BRACKET_THICKNESS * 0.4;
      const outer = (-PAREN_BOW) / 3;
      const inner = (8 * t - 2 * (PAREN_BOW + end)) / 6;
      points = [
        [PAREN_BOW, h, 0],
        [outer, h * 0.45, 0],
        [outer, -h * 0.45, 0],
        [PAREN_BOW, -h, 0],
        [PAREN_BOW, -h, 0],
        [PAREN_BOW + end / 3, -h, 0],
        [PAREN_BOW + (2 * end) / 3, -h, 0],
        [PAREN_BOW + end, -h, 0],
        [PAREN_BOW + end, -h, 0],
        [inner, -h * 0.45, 0],
        [inner, h * 0.45, 0],
        [PAREN_BOW + end, h, 0],
        [PAREN_BOW + end, h, 0],
        [PAREN_BOW + (2 * end) / 3, h, 0],
        [PAREN_BOW + end / 3, h, 0],
        [PAREN_BOW, h, 0],
      ];
      break;
    }
    case "{":
    case "}": {
      // A brace along the height, its tip to the left: the brace of a side turned a quarter.
      const brace = braceOutline(2 * h, 2).points.map((point): Vec3 => [point[1], h - point[0], 0]);
      const minX = Math.min(...brace.map((point) => point[0]));
      points = brace.map((point): Vec3 => [point[0] - minX, point[1], 0]);
      break;
    }
    default:
      throw new Error(`"${String(kind)}" is not a bracket: give one of [ ] ( ) | { } or "" for none.`);
  }
  // The box of a shape holds the handles of its curves too: the leftmost point goes to x = 0.
  const minX = Math.min(...points.map((point) => point[0]));
  const maxX = Math.max(...points.map((point) => point[0]));
  const closing = kind === "]" || kind === ")" || kind === "}";
  return points.map((point): Vec3 => [closing ? maxX - point[0] : point[0] - minX, point[1], 0]);
}

/** A bracket as a filled shape. */
function bracket(kind: BracketKind, height: number, paint: Paint): VMobject {
  const shape = new VMobject({ fillColor: paint, fillOpacity: 1, strokeColor: paint, strokeWidth: 0 });
  shape.points = bracketOutline(kind, height);
  return shape;
}

/** An entry of a matrix as it is given: a number, a string, or any object. */
export type MatrixEntry = number | string | Mobject;

/** How the entries that are not objects are made. */
export type ElementToMobject = "text" | "tex" | ((entry: number | string) => Mobject);

/** How a matrix is made. */
export interface MatrixOptions {
  /** The distance between the rows, from one alignment corner to the next: 0.8 by default. */
  readonly vBuff?: number;
  /**
   * The distance between the columns, from one alignment corner to the next: 1.3 by default,
   * or the widest entry and a gap of 0.5 when an entry is wider.
   */
  readonly hBuff?: number;
  /** The gap between the entries and a bracket, across: 0.25 by default. */
  readonly bracketHBuff?: number;
  /** How far a bracket reaches above and below the entries: 0.25 by default. */
  readonly bracketVBuff?: number;
  /** The bracket on the left: `"["` by default. */
  readonly leftBracket?: BracketKind;
  /** The bracket on the right: `"]"` by default. */
  readonly rightBracket?: BracketKind;
  /**
   * How an entry that is a number or a string becomes an object: a native `"text"` by default,
   * `"tex"` for a formula of TeX (the recording needs a TeX renderer), or a function.
   */
  readonly elementToMobject?: ElementToMobject;
  /** The corner of each entry that is put on the grid: `DR` by default, which lines up numbers on the right. */
  readonly elementAlignmentCorner?: Vec3;
  /** The size of the text of the entries: 48 by default. */
  readonly fontSize?: number;
  /** The paint of the entries and of the brackets: the foreground of the theme by default. */
  readonly color?: Paint;
}

/** The characters of a number of a matrix, with a true minus sign for native text. */
function numberText(value: number, tex: boolean): string {
  if (!Number.isFinite(value)) throw new Error(`An entry of a matrix is ${value}: give finite numbers.`);
  const written = String(value);
  return tex ? written : written.replace("-", "−");
}

/**
 * Entries in rows and columns between two brackets.
 *
 * @example
 * const m = new Matrix([[1, -2], [3, 4]]);
 * m.setColumnColors(BLUE, ORANGE);
 * stage.play(write(m));
 *
 * @throws Error when the rows do not all have the same length, or the matrix has no entry.
 */
export class Matrix extends VMobject {
  /** The entries, row after row. */
  elements: VMobject;
  /** The two brackets, left and right. */
  brackets: VMobject;
  /** The number of rows. */
  rowCount: number;
  /** The number of columns. */
  columnCount: number;

  constructor(rows: ReadonlyArray<ReadonlyArray<MatrixEntry>>, options: MatrixOptions = {}) {
    super();
    const columns = rows[0]?.length ?? 0;
    if (rows.length === 0 || columns === 0) throw new Error("A matrix needs at least one row with one entry: new Matrix([[1, 2], [3, 4]]).");
    rows.forEach((row, at) => {
      if (row.length !== columns) throw new Error(`Row ${at + 1} of the matrix has ${row.length} entries and the first has ${columns}: give rows of one length.`);
    });
    this.rowCount = rows.length;
    this.columnCount = columns;
    const entries = rows.map((row) => row.map((entry) => (entry instanceof Mobject ? entry : this.makeEntry(entry, options))));
    const flat = entries.flat();
    const corner = options.elementAlignmentCorner ?? DR;
    const vBuff = options.vBuff ?? 0.8;
    const widest = Math.max(...flat.map((entry) => entry.getWidth()));
    const hBuff = options.hBuff ?? Math.max(1.3, widest + 0.5);
    entries.forEach((row, i) =>
      row.forEach((entry, j) => {
        entry.moveTo([j * hBuff, -i * vBuff, 0], corner);
      }),
    );
    this.elements = new VGroup(...flat);
    this.elements.center();
    const paint = options.color ?? FOREGROUND;
    const height = this.elements.getHeight() + 2 * (options.bracketVBuff ?? MED_SMALL_BUFF);
    const left = bracket(options.leftBracket ?? "[", height, paint);
    const right = bracket(options.rightBracket ?? "]", height, paint);
    const gap = options.bracketHBuff ?? MED_SMALL_BUFF;
    if (left.points.length > 0) left.nextTo(this.elements, LEFT, { buff: gap });
    if (right.points.length > 0) right.nextTo(this.elements, RIGHT, { buff: gap });
    this.brackets = new VGroup(left, right);
    this.add(this.elements, this.brackets);
  }

  /** Make an entry that is a number or a string into an object. */
  protected makeEntry(entry: number | string, options: MatrixOptions): Mobject {
    const how = options.elementToMobject ?? "text";
    if (typeof how === "function") return how(entry);
    const fontSize = options.fontSize ?? DEFAULT_FONT_SIZE;
    const style = { fontSize, ...(options.color === undefined ? {} : { color: options.color }) };
    if (how === "tex") return new MathTex(typeof entry === "number" ? numberText(entry, true) : entry, style);
    return new Text(typeof entry === "number" ? numberText(entry, false) : entry, style);
  }

  /** The entries as rows of objects. */
  getMobMatrix(): Mobject[][] {
    const flat = this.elements.submobjects;
    return Array.from({ length: this.rowCount }, (_, i) => flat.slice(i * this.columnCount, (i + 1) * this.columnCount));
  }

  /** The entries, row after row, as one group. */
  getEntries(): VMobject {
    return new VGroup(...this.elements.submobjects);
  }

  /** The rows, each a group of its entries. */
  getRows(): VMobject[] {
    return this.getMobMatrix().map((row) => new VGroup(...row));
  }

  /** The columns, each a group of its entries. */
  getColumns(): VMobject[] {
    const rows = this.getMobMatrix();
    return Array.from({ length: this.columnCount }, (_, j) => new VGroup(...rows.map((row) => row[j] as Mobject)));
  }

  /** The two brackets, left and right, as one group. */
  getBrackets(): VMobject {
    return new VGroup(...this.brackets.submobjects);
  }

  /** Paint each column with a paint, in order; columns past the last paint keep theirs. */
  setColumnColors(...paints: Paint[]): this {
    this.getColumns().forEach((column, at) => {
      const paint = paints[at];
      if (paint !== undefined) column.setColor(paint);
    });
    return this;
  }

  /** Paint each row with a paint, in order; rows past the last paint keep theirs. */
  setRowColors(...paints: Paint[]): this {
    this.getRows().forEach((row, at) => {
      const paint = paints[at];
      if (paint !== undefined) row.setColor(paint);
    });
    return this;
  }
}

/**
 * A matrix of whole numbers, each a native {@link Integer} that can be counted to another
 * value, or a formula of TeX with `elementToMobject: "tex"`.
 *
 * @example
 * new IntegerMatrix([[1, 0], [0, 1]]);
 *
 * @throws Error when an entry is not a finite number.
 */
export class IntegerMatrix extends Matrix {
  constructor(rows: ReadonlyArray<ReadonlyArray<number>>, options: MatrixOptions = {}) {
    super(rows, options);
  }

  protected override makeEntry(entry: number | string, options: MatrixOptions): Mobject {
    if (options.elementToMobject !== undefined) return super.makeEntry(typeof entry === "number" ? Math.round(entry) : entry, options);
    return new Integer(Number(entry), {
      fontSize: options.fontSize ?? DEFAULT_FONT_SIZE,
      groupWithCommas: false,
      ...(options.color === undefined ? {} : { color: options.color }),
    });
  }
}

/** How a matrix of decimal numbers is made. */
export interface DecimalMatrixOptions extends MatrixOptions {
  /** The digits after the point: 1 by default. */
  readonly numDecimalPlaces?: number;
}

/**
 * A matrix of decimal numbers, each a native {@link DecimalNumber}, with one digit after the
 * point by default.
 *
 * @example
 * new DecimalMatrix([[3.14159, 2.71828]], { numDecimalPlaces: 2 });
 *
 * @throws Error when an entry is not a finite number.
 */
export class DecimalMatrix extends Matrix {
  constructor(rows: ReadonlyArray<ReadonlyArray<number>>, options: DecimalMatrixOptions = {}) {
    super(rows, options);
  }

  protected override makeEntry(entry: number | string, options: DecimalMatrixOptions): Mobject {
    const places = options.numDecimalPlaces ?? 1;
    if (options.elementToMobject !== undefined) return super.makeEntry(typeof entry === "number" ? Number(entry).toFixed(places) : entry, options);
    return new DecimalNumber(Number(entry), {
      numDecimalPlaces: places,
      groupWithCommas: false,
      fontSize: options.fontSize ?? DEFAULT_FONT_SIZE,
      ...(options.color === undefined ? {} : { color: options.color }),
    });
  }
}

/**
 * A matrix of objects of any kind.
 *
 * @example
 * new MobjectMatrix([[new Circle({ radius: 0.3 }), new Square({ sideLength: 0.5 })]]);
 */
export class MobjectMatrix extends Matrix {
  constructor(rows: ReadonlyArray<ReadonlyArray<Mobject>>, options: MatrixOptions = {}) {
    super(rows, options);
  }
}
