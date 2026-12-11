// The specimens of TeX: the three kinds of formula side by side, a title over a bulleted list,
// and the three matching transformations, which move what two formulas share.
import {
  BLUE,
  BulletedList,
  DOWN,
  MathTex,
  ORANGE,
  RIGHT,
  SingleStringMathTex,
  TEAL,
  Tex,
  Text,
  Title,
  UP,
  VGroup,
  fadeIn,
  fadeOut,
  transform,
  transformMatchingShapes,
  transformMatchingStrings,
  transformMatchingTex,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

const formulas: Specimen = {
  id: "tex-formulas",
  area: "tex",
  title: "Three kinds of formula",
  description:
    "Three formulas, each with the name of its class: a single string typeset whole, a formula of parts whose letters take colors, and a line of text with math between dollars.",
  tex: true,
  shows: ["SingleStringMathTex", "MathTex", "Tex"],
  construct(stage) {
    const single = new SingleStringMathTex("e^{i\\pi} + 1 = 0", { fontSize: 72 });
    const parts = new MathTex("a^2", "+", "b^2", "=", "c^2", { fontSize: 72, texToColorMap: { "a^2": BLUE, "b^2": ORANGE, "c^2": TEAL } });
    const line = new Tex("The area of a circle is $\\pi r^2$.", { fontSize: 60 });
    const column = new VGroup(single, parts, line).arrange(DOWN, { buff: 0.9 }).shift([1.4, 0, 0]);
    const labels = [
      new Text("SingleStringMathTex", { fontSize: 32, family: "mono", color: BLUE }),
      new Text("MathTex", { fontSize: 32, family: "mono", color: BLUE }),
      new Text("Tex", { fontSize: 32, family: "mono", color: BLUE }),
    ];
    labels.forEach((label, at) => {
      const formula = column.submobjects[at] as VGroup;
      label.moveTo([-4.6, formula.getCenter()[1], 0]);
    });

    stage.nextSection("Formulas");
    stage.play(write(single), fadeIn(labels[0] as Text), { runTime: 1.2, caption: "A single string is typeset whole, as one formula." });
    stage.play(write(parts), fadeIn(labels[1] as Text), { runTime: 1.2, caption: "A formula of parts: each part can take its own color." });
    stage.play(write(line), fadeIn(labels[2] as Text), { runTime: 1.2, caption: "A line of text, with the math between dollars." });
    stage.wait(1);
  },
};

const titleAndList: Specimen = {
  id: "tex-title-list",
  area: "tex",
  title: "A title over a bulleted list",
  description: "A title with a line under it is written at the top of the frame, a list of three items follows, and every item but the second fades.",
  tex: true,
  shows: ["Title", "BulletedList"],
  construct(stage) {
    const title = new Title("The parts of a story", { fontSize: 64 });
    const list = new BulletedList("One model of the system", "Views that show a part of it", "Steps that walk through them", { fontSize: 52 });
    list.moveTo([0, -0.6, 0]);
    const titleLabel = new Text("Title", { fontSize: 32, family: "mono", color: BLUE }).nextTo(title, DOWN, { buff: 0.5 }).toEdge(RIGHT, 0.8);
    const listLabel = new Text("BulletedList.fadeAllBut(1)", { fontSize: 32, family: "mono", color: BLUE }).toEdge(DOWN, 0.5);

    stage.nextSection("Title");
    stage.play(write(title), fadeIn(titleLabel), { runTime: 1.2, caption: "A title is typeset at the top of the frame, with a line under it." });

    stage.nextSection("List");
    stage.play(write(list), { runTime: 1.8, caption: "A bulleted list sets its items one under the other, aligned to the left." });
    stage.wait(0.4);
    const faded = list.copy().fadeAllBut(1);
    stage.play(transform(list, faded), fadeIn(listLabel), { runTime: 1, caption: "Every item but the second fades, to show which one is spoken of." });
    stage.wait(1);
  },
};

const matching: Specimen = {
  id: "tex-matching",
  area: "tex",
  title: "Matching transformations",
  description:
    "Three formulas turn into others. Matched by parts, x + 2 = 5 becomes x = 5 - 2; matched by glyphs in reading order, e to the i pi equals minus one gains its terms; matched by shapes, the letters of listen move to spell silent.",
  tex: true,
  shows: ["transformMatchingTex", "transformMatchingStrings", "transformMatchingShapes"],
  construct(stage) {
    const label = (name: string): Text => new Text(name, { fontSize: 36, family: "mono", color: BLUE }).toEdge(UP, 0.8);
    const byParts = label("transformMatchingTex");
    const byStrings = label("transformMatchingStrings");
    const byShapes = label("transformMatchingShapes");

    stage.nextSection("By parts");
    const before = new MathTex("x", "+", "2", "=", "5", { fontSize: 96, texToColorMap: { x: ORANGE } });
    const after = new MathTex("x", "=", "5", "-", "2", { fontSize: 96, texToColorMap: { x: ORANGE } });
    stage.play(write(before), fadeIn(byParts), { runTime: 1, caption: "A formula of five parts." });
    stage.play(transformMatchingTex(before, after), { runTime: 1.5, caption: "Each part moves to the part with the same TeX; the plus fades and the minus appears." });
    stage.wait(0.5);

    stage.nextSection("By strings");
    const euler = new MathTex("e^{i\\pi} = -1", { fontSize: 96 });
    const identity = new MathTex("e^{i\\pi} + 1 = 0", { fontSize: 96 });
    stage.play(transform(byParts, byStrings), fadeOut(after), fadeIn(euler), { runTime: 1, caption: "A formula written as one string, with no parts." });
    stage.play(transformMatchingStrings(euler, identity), { runTime: 1.5, caption: "Its glyphs are paired in reading order, as a diff pairs characters." });
    stage.wait(0.5);

    stage.nextSection("By shapes");
    const listen = new SingleStringMathTex("\\mathrm{listen}", { fontSize: 120, color: TEAL });
    const silent = new SingleStringMathTex("\\mathrm{silent}", { fontSize: 120, color: TEAL });
    stage.play(transform(byParts, byShapes), fadeOut(identity), fadeIn(listen), { runTime: 1, caption: "A word, each letter a shape of its own." });
    stage.play(transformMatchingShapes(listen, silent), { runTime: 1.5, caption: "Each letter moves to the same letter of the other word." });
    stage.wait(1);
  },
};

/** The specimens of the area "tex". */
export const tex: readonly Specimen[] = [formulas, titleAndList, matching];
