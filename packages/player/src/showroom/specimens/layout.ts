// The specimens of braces, matrices and tables: the four braces around one rectangle, the four
// kinds of matrix side by side, a table drawn line by line with a cell picked out, and the
// four kinds of table that make their entries for you.
import {
  BLUE,
  Brace,
  BraceBetweenPoints,
  BraceLabel,
  BraceText,
  Circle,
  DOWN,
  DecimalMatrix,
  DecimalTable,
  Dot,
  IntegerMatrix,
  IntegerTable,
  MathTable,
  Matrix,
  MobjectMatrix,
  MobjectTable,
  ORANGE,
  RIGHT,
  Rectangle,
  Square,
  Star,
  TEAL,
  Table,
  Text,
  Triangle,
  UP,
  VERMILION,
  VGroup,
  create,
  fadeIn,
  laggedStart,
  transform,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The name of the API a section shows, in the mono face at the top of the frame. */
const apiLabel = (name: string): Text => new Text(name, { fontSize: 36, family: "mono", color: BLUE }).toEdge(UP, 0.5);

/** A thing of a grid with its name in the mono face under it. */
const labeled = (thing: VGroup | Matrix | Table, name: string): VGroup =>
  new VGroup(thing, new Text(name, { fontSize: 32, family: "mono", color: BLUE })).arrange(DOWN, { buff: 0.35 });

const braces: Specimen = {
  id: "layout-braces",
  area: "layout",
  title: "Four braces around a rectangle",
  description:
    "A rectangle four wide and two high. A plain brace marks its bottom side, a brace with a formula names its width, a brace with a text names its height, and a brace between two of its corners spans its diagonal.",
  tex: true,
  shows: ["Brace", "BraceLabel", "BraceText", "BraceBetweenPoints"],
  construct(stage) {
    const rectangle = new Rectangle({ width: 4, height: 2, color: TEAL, fillOpacity: 0.15 }).shift([-0.8, -0.4, 0]);
    const corners = { bottomLeft: rectangle.getCorner([-1, -1, 0]), topRight: rectangle.getCorner([1, 1, 0]) };
    const below = new Brace(rectangle, { direction: DOWN });
    const above = new BraceLabel(rectangle, "w = 4", { direction: UP, color: ORANGE });
    const side = new BraceText(rectangle, "height 2", { direction: RIGHT, fontSize: 40 });
    const ends = new VGroup(new Dot({ point: corners.topRight, color: VERMILION }), new Dot({ point: corners.bottomLeft, color: VERMILION }));
    const across = new BraceBetweenPoints(corners.topRight, corners.bottomLeft, { color: VERMILION });
    const acrossLabel = new Text("diagonal", { fontSize: 36, color: VERMILION });
    across.putAtTip(acrossLabel);
    const labels = [apiLabel("Brace"), apiLabel("BraceLabel"), apiLabel("BraceText"), apiLabel("BraceBetweenPoints")];

    stage.nextSection("Brace");
    stage.play(create(rectangle), fadeIn(labels[0] as Text), { runTime: 1, caption: "A rectangle, and a plain brace along its bottom side." });
    stage.play(create(below), { runTime: 0.8 });

    stage.nextSection("Labels");
    stage.play(above.creationAnim(), transform(labels[0] as Text, labels[1] as Text), { runTime: 1.2, caption: "A brace above it, with a formula at its tip." });
    stage.play(side.creationAnim(), transform(labels[0] as Text, labels[2] as Text), { runTime: 1.2, caption: "A brace on its right, with a line of text at its tip." });

    stage.nextSection("Between points");
    stage.play(fadeIn(ends), transform(labels[0] as Text, labels[3] as Text), { runTime: 1, caption: "Two points: the top right corner and the bottom left one." });
    stage.play(create(across), fadeIn(acrossLabel), { runTime: 1, caption: "A brace between the two points spans the diagonal, on the right-hand side of the way." });
    stage.wait(1);
  },
};

const matrices: Specimen = {
  id: "layout-matrices",
  area: "layout",
  title: "Four kinds of matrix",
  description:
    "Four matrices of two rows and two columns: one of letters, one of integers, one of decimal numbers and one of shapes. Then the columns of the matrix of letters take two colors.",
  shows: ["Matrix", "IntegerMatrix", "DecimalMatrix", "MobjectMatrix"],
  construct(stage) {
    const letters = new Matrix([["a", "b"], ["c", "d"]]);
    const integers = new IntegerMatrix([[1, -2], [3, 4]]);
    const decimals = new DecimalMatrix([[0.5, 1.25], [-2, 3.14]], { numDecimalPlaces: 2 });
    const shapes = new MobjectMatrix([
      [new Circle({ radius: 0.3, color: BLUE, fillOpacity: 0.4 }), new Square({ sideLength: 0.55, color: ORANGE, fillOpacity: 0.4 })],
      [new Triangle({ radius: 0.35, color: TEAL, fillOpacity: 0.4 }), new Star(5, { outerRadius: 0.32, color: VERMILION, fillOpacity: 0.4 })],
    ]);
    const cells = [labeled(letters, "Matrix"), labeled(integers, "IntegerMatrix"), labeled(decimals, "DecimalMatrix"), labeled(shapes, "MobjectMatrix")];
    new VGroup(...cells).arrangeInGrid({ rows: 2, cols: 2, buff: 0.7 });

    stage.nextSection("Matrices");
    stage.play(laggedStart(cells.map((cell) => fadeIn(cell, { shift: [0, 0.3, 0] })), { lagRatio: 0.3 }), {
      runTime: 2.4,
      caption: "Letters, integers, decimal numbers and shapes, each set between two brackets.",
    });
    stage.wait(0.5);

    stage.nextSection("Colors");
    stage.play(transform(letters, letters.copy().setColumnColors(BLUE, ORANGE)), { runTime: 1, caption: "The columns of the first matrix take a color each." });
    stage.wait(1);
  },
};

const table: Specimen = {
  id: "layout-table",
  area: "layout",
  title: "A table drawn line by line",
  description:
    "A table of three shapes with their sides and corners is drawn: first the lines, then the entries, then the labels of the columns. Then the cell that says a hexagon has six sides is picked out.",
  shows: ["Table"],
  construct(stage) {
    const shapes = new Table(
      [
        ["Triangle", "3", "3"],
        ["Square", "4", "4"],
        ["Hexagon", "6", "6"],
      ],
      { colLabels: ["Shape", "Sides", "Corners"], fontSize: 44 },
    ).shift([0, -0.3, 0]);
    const label = apiLabel("Table.create");
    const picked = apiLabel("Table.getHighlightedCell");
    const highlight = shapes.getHighlightedCell([4, 2], { color: ORANGE });

    stage.nextSection("Draw");
    stage.play(shapes.create(), fadeIn(label), { runTime: 3, caption: "The lines are drawn first, then the entries, then the labels of the columns." });
    stage.wait(0.5);

    stage.nextSection("Pick a cell");
    stage.play(fadeIn(highlight), transform(label, picked), { runTime: 1, caption: "One cell is picked out: a hexagon has six sides." });
    stage.wait(1);
  },
};

const tables: Specimen = {
  id: "layout-table-kinds",
  area: "layout",
  title: "Four kinds of table",
  description:
    "Four small tables, each making its entries a different way: integers, decimal numbers, formulas typeset by TeX, and shapes.",
  tex: true,
  shows: ["IntegerTable", "DecimalTable", "MathTable", "MobjectTable"],
  construct(stage) {
    const integers = new IntegerTable([[1, 2], [3, 4]], { fontSize: 48, hBuff: 1.1, vBuff: 0.6 });
    const decimals = new DecimalTable([[0.5, 1.5], [2.5, 3.5]], { fontSize: 48, hBuff: 1.1, vBuff: 0.6 });
    const formulas = new MathTable([["x^2", "2x"], ["\\sin x", "\\cos x"]], { fontSize: 48, hBuff: 1.1, vBuff: 0.6 });
    const objects = new MobjectTable(
      [
        [new Circle({ radius: 0.25, color: BLUE, fillOpacity: 0.4 }), new Square({ sideLength: 0.45, color: ORANGE, fillOpacity: 0.4 })],
        [new Triangle({ radius: 0.3, color: TEAL, fillOpacity: 0.4 }), new Dot({ radius: 0.12, color: VERMILION })],
      ],
      { hBuff: 1.1, vBuff: 0.6 },
    );
    const cells = [labeled(integers, "IntegerTable"), labeled(decimals, "DecimalTable"), labeled(formulas, "MathTable"), labeled(objects, "MobjectTable")];
    new VGroup(...cells).arrangeInGrid({ rows: 2, cols: 2, buff: 0.8 });

    stage.nextSection("Tables");
    stage.play(laggedStart(cells.map((cell) => fadeIn(cell, { shift: [0, 0.3, 0] })), { lagRatio: 0.3 }), {
      runTime: 2.4,
      caption: "Integers, decimal numbers, formulas and shapes, each in a table of two rows and two columns.",
    });
    stage.wait(0.5);

    stage.nextSection("Highlight");
    stage.play(fadeIn(formulas.getHighlightedCell([1, 1], { color: TEAL })), { runTime: 1, caption: "The cell of x squared is picked out." });
    stage.wait(1);
  },
};

/** The specimens of the area "layout". */
export const layout: readonly Specimen[] = [braces, matrices, table, tables];
