// The specimens of text and groups: a line of text in each style the theme offers, a paragraph
// in three alignments, and groups arranged in a row and in a grid.
import { BLUE, DOWN, Group, LEFT, ORANGE, Paragraph, RIGHT, Square, TEAL, Text, UP, VGroup, fadeIn, transform, write } from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

const styles: Specimen = {
  id: "text-styles",
  area: "text",
  title: "Text in the fonts of the theme",
  description: "Four lines of text: the regular face, bold, italic and the monospaced face, each in a color of the theme.",
  shows: ["Text"],
  construct(stage) {
    const lines = [
      new Text("A line of text", { fontSize: 56 }),
      new Text("Bold for what matters", { fontSize: 56, weight: "bold", color: BLUE }),
      new Text("Italic for a term", { fontSize: 56, italic: true, color: ORANGE }),
      new Text("mono for code()", { fontSize: 56, family: "mono", color: TEAL }),
    ];
    new Group(...lines).arrange(DOWN, { buff: 0.45, alignedEdge: LEFT });

    stage.nextSection("Write");
    for (const [index, line] of lines.entries()) {
      stage.play(write(line), index === 0 ? { runTime: 0.8, caption: "Each line is written in a style of the theme." } : { runTime: 0.8 });
    }
    stage.wait(1);
  },
};

const paragraph: Specimen = {
  id: "text-paragraph",
  area: "text",
  title: "A paragraph in three alignments",
  description: "A paragraph of three lines is written aligned to the left, then aligned to the center and to the right.",
  shows: ["Paragraph"],
  construct(stage) {
    const words = ["One model, many views,", "and a story that", "walks through them."];
    const left = new Paragraph(words, { fontSize: 52, alignment: "left" });
    const center = new Paragraph(words, { fontSize: 52, alignment: "center" });
    const right = new Paragraph(words, { fontSize: 52, alignment: "right" });

    stage.nextSection("Left");
    stage.play(fadeIn(left), { caption: "A paragraph keeps its lines aligned to the left." });
    stage.wait(0.6);
    stage.nextSection("Center and right");
    stage.play(transform(left, center), { caption: "The same lines, centered." });
    stage.wait(0.4);
    stage.play(transform(left, right), { caption: "And aligned to the right." });
    stage.wait(0.6);
  },
};

const groups: Specimen = {
  id: "text-groups",
  area: "text",
  title: "Groups in a row and in a grid",
  description: "Six squares are arranged in a row, then rearranged into a grid of two rows and three columns.",
  shows: ["Group", "VGroup"],
  construct(stage) {
    const squares = new VGroup(...[BLUE, ORANGE, TEAL, BLUE, ORANGE, TEAL].map((color) => new Square({ sideLength: 1.2, color, fillOpacity: 0.4 })));
    squares.arrange(RIGHT, { buff: 0.4 });
    const label = new Text("VGroup.arrange", { fontSize: 40, family: "mono" }).toEdge(UP);
    const grid = squares.copy().arrangeInGrid({ rows: 2, cols: 3, buff: 0.4 });
    const gridLabel = new Text("VGroup.arrangeInGrid", { fontSize: 40, family: "mono" }).toEdge(UP);

    stage.nextSection("Row");
    stage.play(fadeIn(squares), write(label), { caption: "A group arranges its members in a row." });
    stage.wait(0.6);
    stage.nextSection("Grid");
    stage.play(transform(squares, grid), transform(label, gridLabel), { runTime: 1.2, caption: "The same group, rearranged into a grid." });
    stage.wait(0.8);
  },
};

/** The specimens of the area "text". */
export const text: readonly Specimen[] = [styles, paragraph, groups];
