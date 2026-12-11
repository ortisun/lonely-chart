// The specimens of creation: a shape drawn along its outline and one outlined then filled, a
// text written by hand and a command typed letter by letter, and the members of a group shown
// one more at a time or one at a time. Each animation is named in the mono face beside what
// it does, and each is undone by its twin.
import {
  BLUE,
  Circle,
  MUTED,
  ORANGE,
  PURPLE,
  RIGHT,
  RegularPolygon,
  SKY,
  Square,
  Star,
  TEAL,
  Text,
  Triangle,
  VERMILION,
  VGroup,
  type Vec3,
  YELLOW,
  addTextLetterByLetter,
  create,
  drawBorderThenFill,
  fadeIn,
  removeTextLetterByLetter,
  showIncreasingSubsets,
  showSubmobjectsOneByOne,
  transform,
  uncreate,
  unwrite,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The name of an animation in the mono face, centered at a point. */
const apiName = (name: string, at: Vec3): Text => new Text(name, { fontSize: 32, family: "mono", color: MUTED }).moveTo(at);

const outlines: Specimen = {
  id: "creation-outlines",
  area: "creation",
  title: "Drawing an outline, filling a shape, and erasing",
  description:
    "A circle is drawn along its outline, and a star is outlined and then filled. Then the circle is erased along its outline, the end of its path first, and the star stays.",
  shows: ["Create", "DrawBorderThenFill", "uncreate"],
  construct(stage) {
    const circle = new Circle({ radius: 1.5, color: BLUE, fillOpacity: 0.3 }).moveTo([-3.2, 0.4, 0]);
    const star = new Star(5, { outerRadius: 1.7, innerRadius: 0.75, color: ORANGE, fillOpacity: 0.6 }).moveTo([3.2, 0.4, 0]);
    const createName = apiName("create", [-3.2, -1.9, 0]);
    const fillName = apiName("drawBorderThenFill", [3.2, -1.9, 0]);
    const uncreateName = apiName("uncreate", [-3.2, -1.9, 0]);

    stage.nextSection("Create");
    stage.play(create(circle), fadeIn(createName), { runTime: 1.5, caption: "The circle is drawn along its outline, from its start to its end." });
    stage.nextSection("Draw border then fill");
    stage.play(drawBorderThenFill(star), fadeIn(fillName), { caption: "The star is outlined first, and then its inside fills." });
    stage.wait(0.6);
    stage.nextSection("Uncreate");
    stage.play(transform(createName, uncreateName), { runTime: 0.6 });
    stage.play(uncreate(circle), { runTime: 1.5, caption: "The circle is erased along its outline, the end first." });
    stage.wait(0.8);
  },
};

const writing: Specimen = {
  id: "creation-writing",
  area: "creation",
  title: "Writing and typing text",
  description:
    "A sentence is written as a hand would, letter by letter outlined and filled, and a command is typed one character at a time. Then the command is deleted character by character and the sentence is unwritten.",
  shows: ["write", "addTextLetterByLetter", "removeTextLetterByLetter", "unwrite"],
  construct(stage) {
    const sentence = new Text("One model, many stories", { fontSize: 64 }).moveTo([0, 1.2, 0]);
    const command = new Text("$ lonely-chart build --html", { fontSize: 44, family: "mono", color: TEAL }).moveTo([0, -1.7, 0]);
    const writeName = apiName("write", [0, 2.5, 0]);
    const typeName = apiName("addTextLetterByLetter", [0, -0.5, 0]);
    const unwriteName = apiName("unwrite", [0, 2.5, 0]);
    const removeName = apiName("removeTextLetterByLetter", [0, -0.5, 0]);

    stage.nextSection("Write");
    stage.play(write(sentence), fadeIn(writeName), { runTime: 2, caption: "A sentence is written by hand, each letter outlined and then filled." });
    stage.nextSection("Type");
    stage.play(addTextLetterByLetter(command), fadeIn(typeName), { caption: "A command is typed one character at a time." });
    stage.wait(0.8);
    stage.nextSection("Take away");
    stage.play(transform(writeName, unwriteName), transform(typeName, removeName), { runTime: 0.6 });
    stage.play(removeTextLetterByLetter(command), { caption: "The command is deleted one character at a time." });
    stage.play(unwrite(sentence), { runTime: 1.5, caption: "The sentence is unwritten, its last letter first." });
    stage.wait(0.6);
  },
};

const subsets: Specimen = {
  id: "creation-subsets",
  area: "creation",
  title: "The members of a group, one by one",
  description:
    "A row of eight squares appears one more square at a time. Below it, five shapes in a row appear one at a time, each in place of the one before.",
  shows: ["ShowIncreasingSubsets", "showSubmobjectsOneByOne"],
  construct(stage) {
    const colors = [BLUE, ORANGE, TEAL, PURPLE, SKY, YELLOW, VERMILION, BLUE];
    const row = new VGroup(...colors.map((color) => new Square({ sideLength: 0.9, color, fillOpacity: 0.5 }))).arrange(RIGHT, { buff: 0.35 }).moveTo([0, 1.6, 0]);
    const shapes = new VGroup(
      new Circle({ radius: 0.6, color: BLUE, fillOpacity: 0.5 }),
      new Triangle({ radius: 0.7, color: ORANGE, fillOpacity: 0.5 }),
      new Square({ sideLength: 1.1, color: TEAL, fillOpacity: 0.5 }),
      new RegularPolygon(5, { radius: 0.7, color: PURPLE, fillOpacity: 0.5 }),
      new Star(5, { outerRadius: 0.75, innerRadius: 0.32, color: YELLOW, fillOpacity: 0.5 }),
    )
      .arrange(RIGHT, { buff: 0.8 })
      .moveTo([0, -1.4, 0]);
    const increasingName = apiName("showIncreasingSubsets", [0, 0.55, 0]);
    const oneByOneName = apiName("showSubmobjectsOneByOne", [0, -2.65, 0]);

    stage.nextSection("Increasing subsets");
    stage.play(showIncreasingSubsets(row), fadeIn(increasingName), { runTime: 2, caption: "The squares of the row appear one more at a time." });
    stage.wait(0.4);
    stage.nextSection("One by one");
    stage.play(showSubmobjectsOneByOne(shapes), fadeIn(oneByOneName), { runTime: 2.5, caption: "The shapes appear one at a time, each in place of the one before." });
    stage.wait(1);
  },
};

/** The specimens of the area "creation". */
export const creation: readonly Specimen[] = [outlines, writing, subsets];
