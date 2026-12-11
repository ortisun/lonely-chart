// The specimens of vector fields: arrows of a field that turns into another, and stream lines
// that follow a field of cells and flow along it.
import {
  ACCENT,
  ArrowVectorField,
  type FieldFunction,
  BLUE,
  Group,
  PI,
  RIGHT,
  StreamLine,
  StreamLines,
  Text,
  UP,
  YELLOW,
  create,
  streamLinesFlow,
  transform,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

const arrows: Specimen = {
  id: "fields-arrows",
  area: "fields",
  title: "Arrows of a vector field",
  description:
    "An ArrowVectorField draws an arrow at each point of a grid, its length and paint growing with the strength of the field. A field that turns around the center becomes a saddle that pulls in along y and pushes out along x.",
  shows: ["ArrowVectorField"],
  construct(stage) {
    const ranges = { xRange: [-6, 6, 0.5] as const, yRange: [-3, 2.5, 0.5] as const };
    const turning = new ArrowVectorField(([x, y]) => [-0.4 * y, 0.4 * x, 0], ranges);
    const saddle = new ArrowVectorField(([x, y]) => [0.4 * x, -0.6 * y, 0], ranges);
    const name = new Text("ArrowVectorField", { fontSize: 40, family: "mono" });
    const turningName = new Text("(x, y) → (−y, x)", { fontSize: 36, family: "mono", color: ACCENT });
    new Group(name, turningName).arrange(RIGHT, { buff: 0.8 }).toEdge(UP, 0.25);
    const saddleName = new Text("(x, y) → (x, −y)", { fontSize: 36, family: "mono", color: ACCENT }).moveTo(turningName.getCenter());

    stage.nextSection("A turning field");
    stage.play(create(turning), write(name), write(turningName), { runTime: 2, caption: "Each arrow shows the field at its foot: here it turns around the center." });
    stage.wait(0.8);

    stage.nextSection("A saddle");
    stage.play(transform(turning, saddle), transform(turningName, saddleName), { runTime: 2, caption: "The field changes into a saddle: in along y, out along x." });
    stage.wait(1);
  },
};

const streamLines: Specimen = {
  id: "fields-stream-lines",
  area: "fields",
  title: "Stream lines that flow",
  description:
    "In a field of four by two turning cells, one StreamLine follows the field from where it starts. Then StreamLines draws a line from every point of a grid, and streamLinesFlow sends a bright part along each line, at the speed of the field.",
  shows: ["StreamLine", "StreamLines", "streamLinesFlow"],
  construct(stage) {
    // Cells three units wide: every line stays inside its cell, so the drawing stays inside the frame.
    const k = PI / 3;
    const field: FieldFunction = ([x, y]) => [Math.sin(k * x) * Math.cos(k * y), -Math.cos(k * x) * Math.sin(k * y), 0];
    const lines = new StreamLines(field, {
      xRange: [-5.5, 5.5, 0.5],
      yRange: [-2.5, 2.5, 0.5],
      virtualTime: 6,
      strokeWidth: 2,
      colors: [BLUE, YELLOW],
      maxColorSchemeValue: 1,
    });
    const every: StreamLine[] = lines.getStreamLines();
    const one = (every[Math.floor(every.length / 3)] as StreamLine).copy().setStroke(ACCENT, { width: 6 });
    const oneName = new Text("StreamLine", { fontSize: 40, family: "mono" }).toEdge(UP, 0.3);
    const linesName = new Text("StreamLines", { fontSize: 40, family: "mono" }).toEdge(UP, 0.3);
    const flowName = new Text("streamLinesFlow", { fontSize: 40, family: "mono" }).toEdge(UP, 0.3);

    stage.nextSection("One line");
    stage.play(create(one), write(oneName), { runTime: 1.5, caption: "One stream line follows the field from its starting point, around its cell." });

    stage.nextSection("Every line");
    stage.play(create(lines), transform(oneName, linesName), { runTime: 2, caption: "A line from every point of a grid: the cells of the field appear." });

    stage.nextSection("The flow");
    stage.play(streamLinesFlow(lines, { runTime: 4, flowSpeed: 1.5 }), transform(oneName, flowName), {
      caption: "A bright part runs along each line at the speed of the field, fast near the walls of the cells and slow at their centers.",
    });
    stage.wait(0.5);
  },
};

/** The specimens of the area "fields". */
export const fields: readonly Specimen[] = [arrows, streamLines];
