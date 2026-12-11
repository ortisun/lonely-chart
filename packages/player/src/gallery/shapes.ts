// The first timeline anyone writes with the engine: a square is drawn, turns into a circle,
// is filled, and leaves.
import { BLUE, Circle, DOWN, ORANGE, PI, Square, Text, UP, create, fadeOut, transform, write } from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

export const shapes: GalleryEntry = {
  id: "shapes",
  title: "From a square to a circle",
  description: "A square is drawn, turns into a circle, is filled, and fades away.",
  construct(stage) {
    const title = new Text("From a square to a circle", { fontSize: 40 }).toEdge(UP);
    const square = new Square({ sideLength: 3, color: BLUE }).rotate(PI / 4);
    const circle = new Circle({ radius: 1.6, color: ORANGE, fillOpacity: 0.35 });

    stage.nextSection("Draw");
    stage.play(write(title), { caption: "A title is written." });
    stage.play(create(square), { caption: "A square is drawn along its outline." });
    stage.wait(0.5);

    stage.nextSection("Transform");
    stage.play(transform(square, circle), { runTime: 1.5, caption: "The square turns into a circle, and takes its color." });
    stage.wait(0.5);

    stage.nextSection("Leave");
    stage.play(fadeOut(square, { shift: DOWN }), fadeOut(title, { shift: UP }), { caption: "The circle and the title leave." });
  },
};
