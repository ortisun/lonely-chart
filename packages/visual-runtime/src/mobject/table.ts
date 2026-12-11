// Tables, as Manim's Table: entries in a grid, with labels for the rows and the columns and
// thin lines between the cells. An entry is a native text by default, which needs no TeX
// renderer; `MathTable` makes formulas. Positions are counted from 1, row first, labels
// included, as in Manim: `getCell([1, 1])` is the top-left cell.
//
// The table keeps its cells in one group, row after row, with an empty object where the top
// left corner has no entry, so the cell at a position is found by arithmetic; the rows, the
// columns and the outline of a cell are read from the objects as they are now.
import type { Animation } from "../animation/animation.ts";
import { AnimationGroup } from "../animation/composition.ts";
import { create, write } from "../animation/creation.ts";
import { ACCENT, FOREGROUND, MUTED, type Paint } from "../paint.ts";
import { Line, Polygon } from "./geometry.ts";
import { type AboutOptions, Mobject } from "./mobject.ts";
import type { ElementToMobject } from "./matrix.ts";
import { DecimalNumber, Integer } from "./numbers.ts";
import { MathTex } from "./tex.ts";
import { DEFAULT_FONT_SIZE, Text } from "./text.ts";
import { type StyleOptions, VGroup, VMobject } from "./vmobject.ts";

/** An entry of a table as it is given: a number, a string, or any object. */
export type TableEntry = number | string | Mobject;

/** A position in a table: `[row, column]`, counted from 1, labels included. */
export type TablePosition = readonly [number, number];

/** How a table is made. */
export interface TableOptions {
  /** A label before each row. */
  readonly rowLabels?: readonly TableEntry[];
  /** A label above each column. */
  readonly colLabels?: readonly TableEntry[];
  /** The entry of the top left corner, when there are labels for both. */
  readonly topLeftEntry?: TableEntry;
  /** The gap between two rows: 0.8 by default. */
  readonly vBuff?: number;
  /** The gap between two columns: 1.3 by default. */
  readonly hBuff?: number;
  /** Draw the lines around the table as well as between the cells: false by default. */
  readonly includeOuterLines?: boolean;
  /**
   * How an entry that is a number or a string becomes an object: a native `"text"` by default,
   * `"tex"` for a formula of TeX (the recording needs a TeX renderer), or a function.
   */
  readonly elementToMobject?: ElementToMobject;
  /** The size of the text of the entries: 48 by default. */
  readonly fontSize?: number;
  /** The paint of the entries: the foreground of the theme by default. */
  readonly color?: Paint;
  /** The look of the lines: thin and muted by default, as guides are. */
  readonly lineConfig?: StyleOptions;
}

/**
 * Entries in a grid with labels and lines between the cells.
 *
 * @example
 * const table = new Table([["1", "2"], ["3", "4"]], { rowLabels: ["a", "b"], colLabels: ["x", "y"] });
 * table.addHighlightedCell([2, 2]);
 * stage.play(table.create());
 *
 * @throws Error when the rows do not all have the same length, the table has no entry, or the
 * labels do not match the rows and the columns.
 */
export class Table extends VMobject {
  /** Every cell, row after row, labels included; an empty object stands for a missing corner. */
  elements: VMobject;
  /** The lines between the rows, and around the table when asked. */
  horizontalLines: VMobject;
  /** The lines between the columns, and around the table when asked. */
  verticalLines: VMobject;
  /** The number of rows, the row of labels included. */
  rowCount: number;
  /** The number of columns, the column of labels included. */
  columnCount: number;
  /** True when the first column holds the labels of the rows. */
  hasRowLabels: boolean;
  /** True when the first row holds the labels of the columns. */
  hasColLabels: boolean;
  /** The gap between two columns, which grows and shrinks with the table. */
  hBuff: number;
  /** The gap between two rows, which grows and shrinks with the table. */
  vBuff: number;
  /** The empty object of the top left corner, or null when the corner has an entry or no labels meet. */
  placeholder: Mobject | null = null;

  constructor(rows: ReadonlyArray<ReadonlyArray<TableEntry>>, options: TableOptions = {}) {
    super();
    const columns = rows[0]?.length ?? 0;
    if (rows.length === 0 || columns === 0) throw new Error('A table needs at least one row with one entry: new Table([["a", "b"]]).');
    rows.forEach((row, at) => {
      if (row.length !== columns) throw new Error(`Row ${at + 1} of the table has ${row.length} entries and the first has ${columns}: give rows of one length.`);
    });
    if (options.rowLabels && options.rowLabels.length !== rows.length) {
      throw new Error(`The table has ${rows.length} rows and ${options.rowLabels.length} row labels: give one label for each row.`);
    }
    if (options.colLabels && options.colLabels.length !== columns) {
      throw new Error(`The table has ${columns} columns and ${options.colLabels.length} column labels: give one label for each column.`);
    }
    this.hBuff = options.hBuff ?? 1.3;
    this.vBuff = options.vBuff ?? 0.8;
    this.hasRowLabels = options.rowLabels !== undefined;
    this.hasColLabels = options.colLabels !== undefined;
    const make = (entry: TableEntry): Mobject => (entry instanceof Mobject ? entry : this.makeEntry(entry, options));
    const grid: Mobject[][] = rows.map((row, at) => [...(options.rowLabels ? [make(options.rowLabels[at] as TableEntry)] : []), ...row.map(make)]);
    if (options.colLabels) {
      const labels = options.colLabels.map(make);
      if (options.rowLabels) {
        let corner: Mobject;
        if (options.topLeftEntry === undefined) {
          corner = new VMobject();
          this.placeholder = corner;
        } else {
          corner = make(options.topLeftEntry);
        }
        grid.unshift([corner, ...labels]);
      } else {
        grid.unshift(labels);
      }
    }
    this.rowCount = grid.length;
    this.columnCount = grid[0]?.length ?? 0;
    // Each column is as wide as its widest entry and each row as high as its highest; an entry
    // is centered in its cell.
    const widths = Array.from({ length: this.columnCount }, (_, j) => Math.max(0, ...grid.map((row) => (row[j] as Mobject).getWidth())));
    const heights = grid.map((row) => Math.max(0, ...row.map((entry) => entry.getHeight())));
    let y = 0;
    grid.forEach((row, i) => {
      let x = 0;
      const height = heights[i] as number;
      row.forEach((entry, j) => {
        const width = widths[j] as number;
        if (entry.familyWithPoints().length > 0) entry.moveTo([x + width / 2, y - height / 2, 0]);
        x += width + this.hBuff;
      });
      y -= height + this.vBuff;
    });
    this.elements = new VGroup(...grid.flat());
    this.add(this.elements);
    this.center();
    const lineStyle: StyleOptions = { color: MUTED, strokeWidth: 2, ...options.lineConfig };
    this.horizontalLines = new VGroup(...this.makeHorizontalLines(options.includeOuterLines ?? false, lineStyle));
    this.verticalLines = new VGroup(...this.makeVerticalLines(options.includeOuterLines ?? false, lineStyle));
    // The lines are guides: drawn behind the entries.
    this.addToBack(this.horizontalLines, this.verticalLines);
  }

  /** Make an entry that is a number or a string into an object. */
  protected makeEntry(entry: number | string, options: TableOptions): Mobject {
    const how = options.elementToMobject ?? "text";
    if (typeof how === "function") return how(entry);
    const style = { fontSize: options.fontSize ?? DEFAULT_FONT_SIZE, ...(options.color === undefined ? {} : { color: options.color }) };
    if (how === "tex") return new MathTex(String(entry), style);
    return new Text(typeof entry === "number" ? String(entry).replace("-", "−") : entry, style);
  }

  private makeHorizontalLines(outer: boolean, style: StyleOptions): Line[] {
    const rows = this.getRows();
    const left = this.elements.getLeft()[0] - this.hBuff / 2;
    const right = this.elements.getRight()[0] + this.hBuff / 2;
    const at = (y: number): Line => new Line([left, y, 0], [right, y, 0], style);
    const lines: Line[] = [];
    if (outer) lines.push(at((rows[0] as VMobject).getTop()[1] + this.vBuff / 2));
    for (let k = 0; k < rows.length - 1; k += 1) {
      const below = (rows[k] as VMobject).getBottom()[1];
      const above = (rows[k + 1] as VMobject).getTop()[1];
      lines.push(at((below + above) / 2));
    }
    if (outer) lines.push(at((rows.at(-1) as VMobject).getBottom()[1] - this.vBuff / 2));
    return lines;
  }

  private makeVerticalLines(outer: boolean, style: StyleOptions): Line[] {
    const columns = this.getColumns();
    const top = this.elements.getTop()[1] + this.vBuff / 2;
    const bottom = this.elements.getBottom()[1] - this.vBuff / 2;
    const at = (x: number): Line => new Line([x, top, 0], [x, bottom, 0], style);
    const lines: Line[] = [];
    if (outer) lines.push(at((columns[0] as VMobject).getLeft()[0] - this.hBuff / 2));
    for (let k = 0; k < columns.length - 1; k += 1) {
      const right = (columns[k] as VMobject).getRight()[0];
      const left = (columns[k + 1] as VMobject).getLeft()[0];
      lines.push(at((right + left) / 2));
    }
    if (outer) lines.push(at((columns.at(-1) as VMobject).getRight()[0] + this.hBuff / 2));
    return lines;
  }

  /** The cells as rows of objects, labels included. */
  getMobTable(): Mobject[][] {
    const flat = this.elements.submobjects;
    return Array.from({ length: this.rowCount }, (_, i) => flat.slice(i * this.columnCount, (i + 1) * this.columnCount));
  }

  /** The rows, each a group of its cells, labels included. */
  getRows(): VMobject[] {
    return this.getMobTable().map((row) => new VGroup(...row.filter((cell) => cell !== this.placeholder)));
  }

  /** The columns, each a group of its cells, labels included. */
  getColumns(): VMobject[] {
    const rows = this.getMobTable();
    return Array.from({ length: this.columnCount }, (_, j) => new VGroup(...rows.map((row) => row[j] as Mobject).filter((cell) => cell !== this.placeholder)));
  }

  private checkPosition([row, column]: TablePosition): void {
    if (!Number.isInteger(row) || !Number.isInteger(column) || row < 1 || column < 1 || row > this.rowCount || column > this.columnCount) {
      throw new Error(`The table has no cell at [${row}, ${column}]: rows go from 1 to ${this.rowCount} and columns from 1 to ${this.columnCount}, labels included.`);
    }
  }

  /** Every entry, labels included, row after row, as one group. */
  getEntries(): VMobject;
  /**
   * The entry at a position, labels included.
   *
   * @throws Error when the table has no cell there.
   */
  getEntries(position: TablePosition): Mobject;
  getEntries(position?: TablePosition): Mobject {
    if (position === undefined) return new VGroup(...this.elements.submobjects.filter((cell) => cell !== this.placeholder));
    this.checkPosition(position);
    return this.getMobTable()[position[0] - 1]?.[position[1] - 1] as Mobject;
  }

  /** The entries that are not labels, row after row, as one group. */
  getEntriesWithoutLabels(): VMobject {
    const rows = this.getMobTable().slice(this.hasColLabels ? 1 : 0);
    return new VGroup(...rows.flatMap((row) => row.slice(this.hasRowLabels ? 1 : 0)));
  }

  /** The labels of the rows, as one group. */
  getRowLabels(): VMobject {
    if (!this.hasRowLabels) return new VGroup();
    return new VGroup(...this.getMobTable().slice(this.hasColLabels ? 1 : 0).map((row) => row[0] as Mobject));
  }

  /** The labels of the columns, as one group. */
  getColLabels(): VMobject {
    if (!this.hasColLabels) return new VGroup();
    return new VGroup(...(this.getMobTable()[0] ?? []).slice(this.hasRowLabels ? 1 : 0));
  }

  /** The labels of the rows and of the columns, and the corner, as one group. */
  getLabels(): VMobject {
    const corner = this.hasRowLabels && this.hasColLabels && !this.placeholder ? [this.getMobTable()[0]?.[0] as Mobject] : [];
    return new VGroup(...corner, ...this.getRowLabels().submobjects, ...this.getColLabels().submobjects);
  }

  /** The lines between the rows, and around the table when asked, as one group. */
  getHorizontalLines(): VMobject {
    return new VGroup(...this.horizontalLines.submobjects);
  }

  /** The lines between the columns, and around the table when asked, as one group. */
  getVerticalLines(): VMobject {
    return new VGroup(...this.verticalLines.submobjects);
  }

  /**
   * The outline of the cell at a position, as a rectangle that reaches halfway to the next
   * cells.
   *
   * @throws Error when the table has no cell there.
   */
  getCell(position: TablePosition = [1, 1], style: StyleOptions = {}): Polygon {
    this.checkPosition(position);
    const row = this.getRows()[position[0] - 1] as VMobject;
    const column = this.getColumns()[position[1] - 1] as VMobject;
    const left = column.getLeft()[0] - this.hBuff / 2;
    const right = column.getRight()[0] + this.hBuff / 2;
    const top = row.getTop()[1] + this.vBuff / 2;
    const bottom = row.getBottom()[1] - this.vBuff / 2;
    return new Polygon(
      [
        [left, top, 0],
        [right, top, 0],
        [right, bottom, 0],
        [left, bottom, 0],
      ],
      { color: FOREGROUND, ...style },
    );
  }

  /** A filled rectangle behind the cell at a position, in the accent of the theme by default. */
  getHighlightedCell(position: TablePosition = [1, 1], options: { readonly color?: Paint; readonly fillOpacity?: number } = {}): Polygon {
    const paint = options.color ?? ACCENT;
    return this.getCell(position, { fillColor: paint, fillOpacity: options.fillOpacity ?? 0.25, strokeWidth: 0, strokeColor: paint });
  }

  /**
   * Put a filled rectangle behind the cell at a position.
   *
   * @example
   * table.addHighlightedCell([2, 3], { color: YELLOW });
   *
   * @throws Error when the table has no cell there.
   */
  addHighlightedCell(position: TablePosition = [1, 1], options: { readonly color?: Paint; readonly fillOpacity?: number } = {}): this {
    return this.addToBack(this.getHighlightedCell(position, options));
  }

  /** Paint each column with a paint, in order, labels included. */
  setColumnColors(...paints: Paint[]): this {
    this.getColumns().forEach((column, at) => {
      const paint = paints[at];
      if (paint !== undefined) column.setColor(paint);
    });
    return this;
  }

  /** Paint each row with a paint, in order, labels included. */
  setRowColors(...paints: Paint[]): this {
    this.getRows().forEach((row, at) => {
      const paint = paints[at];
      if (paint !== undefined) row.setColor(paint);
    });
    return this;
  }

  /** Scale the table, and the gaps between its cells with it, so that its cells keep their outlines. */
  override scale(factor: number, options: AboutOptions = {}): this {
    this.hBuff *= factor;
    this.vBuff *= factor;
    return super.scale(factor, options);
  }

  /**
   * The animation that draws the table: the lines, then the entries, then the labels, one after
   * the other.
   *
   * @example
   * stage.play(table.create());
   */
  create(options: { readonly lagRatio?: number; readonly runTime?: number } = {}): Animation {
    const animations: Animation[] = [create(new VGroup(...this.verticalLines.submobjects, ...this.horizontalLines.submobjects))];
    const entries = this.getEntriesWithoutLabels();
    if (entries.submobjects.length > 0) animations.push(write(entries));
    const labels = this.getLabels();
    if (labels.submobjects.length > 0) animations.push(write(labels));
    return new AnimationGroup(animations, { lagRatio: options.lagRatio ?? 1, ...(options.runTime === undefined ? {} : { runTime: options.runTime }) });
  }
}

/**
 * A table of whole numbers, each a native {@link Integer}.
 *
 * @example
 * new IntegerTable([[1, 2], [3, 4]], { colLabels: ["x", "y"] });
 */
export class IntegerTable extends Table {
  protected override makeEntry(entry: number | string, options: TableOptions): Mobject {
    if (typeof entry === "string" || options.elementToMobject !== undefined) return super.makeEntry(entry, options);
    return new Integer(entry, { fontSize: options.fontSize ?? DEFAULT_FONT_SIZE, groupWithCommas: false, ...(options.color === undefined ? {} : { color: options.color }) });
  }
}

/** How a table of decimal numbers is made. */
export interface DecimalTableOptions extends TableOptions {
  /** The digits after the point: 1 by default. */
  readonly numDecimalPlaces?: number;
}

/**
 * A table of decimal numbers, each a native {@link DecimalNumber}, with one digit after the
 * point by default.
 *
 * @example
 * new DecimalTable([[0.25, 0.5], [0.75, 1]], { numDecimalPlaces: 2 });
 */
export class DecimalTable extends Table {
  constructor(rows: ReadonlyArray<ReadonlyArray<TableEntry>>, options: DecimalTableOptions = {}) {
    super(rows, options);
  }

  protected override makeEntry(entry: number | string, options: DecimalTableOptions): Mobject {
    if (typeof entry === "string" || options.elementToMobject !== undefined) return super.makeEntry(entry, options);
    return new DecimalNumber(entry, {
      numDecimalPlaces: options.numDecimalPlaces ?? 1,
      groupWithCommas: false,
      fontSize: options.fontSize ?? DEFAULT_FONT_SIZE,
      ...(options.color === undefined ? {} : { color: options.color }),
    });
  }
}

/**
 * A table of formulas of TeX. The recording needs a TeX renderer.
 *
 * @example
 * new MathTable([["x^2", "2x"], ["\\sin x", "\\cos x"]], { colLabels: ["f", "f'"] });
 *
 * @throws Error when the recording has no TeX renderer.
 */
export class MathTable extends Table {
  constructor(rows: ReadonlyArray<ReadonlyArray<TableEntry>>, options: TableOptions = {}) {
    super(rows, { elementToMobject: "tex", ...options });
  }
}

/**
 * A table of objects of any kind.
 *
 * @example
 * new MobjectTable([[new Circle({ radius: 0.3 }), new Square({ sideLength: 0.5 })]]);
 */
export class MobjectTable extends Table {
  constructor(rows: ReadonlyArray<ReadonlyArray<Mobject>>, options: TableOptions = {}) {
    super(rows, options);
  }
}
