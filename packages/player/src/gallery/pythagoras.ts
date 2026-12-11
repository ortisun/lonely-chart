// The theorem of Pythagoras by rearrangement: four equal right triangles in a square leave
// the square on the hypotenuse; moved, the same four leave the squares on the two legs.
import {
  BLUE,
  FOREGROUND,
  ORANGE,
  Polygon,
  Square,
  TEAL,
  Text,
  UP,
  type Vec3,
  create,
  fadeIn,
  fadeOut,
  laggedStart,
  write,
} from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

export const pythagoras: GalleryEntry = {
  id: "pythagoras",
  title: "The theorem of Pythagoras",
  description:
    "Four equal right triangles sit in the corners of a square and leave a tilted square, c squared. Three of them slide, and what is left is two squares, a squared and b squared. The area left is the same.",
  construct(stage) {
    const a = 1.5;
    const b = 2.5;
    const side = a + b;
    // The large square, a little under the middle of the frame to leave room for the title.
    const at = (x: number, y: number): Vec3 => [x - side / 2, y - side / 2 - 0.4, 0];
    const triangle = (...corners: Array<[number, number]>) =>
      new Polygon(
        corners.map(([x, y]) => at(x, y)),
        { color: BLUE, fillOpacity: 0.45, strokeWidth: 3 },
      );

    const title = new Text("a² + b² = c²", { fontSize: 56 }).toEdge(UP, 0.4);
    const frame = new Square({ sideLength: side, color: FOREGROUND, strokeWidth: 3 }).moveTo(at(side / 2, side / 2));
    const first = triangle([0, 0], [a, 0], [0, b]);
    const second = triangle([side, 0], [a, 0], [side, a]);
    const third = triangle([side, side], [side, a], [b, side]);
    const fourth = triangle([0, side], [b, side], [0, b]);
    const label = (text: string, x: number, y: number, color: typeof ORANGE) => new Text(text, { fontSize: 44, color, weight: "bold" }).moveTo(at(x, y));
    const cSquared = label("c²", side / 2, side / 2, ORANGE);
    const aSquared = label("a²", a / 2, a / 2, TEAL);
    const bSquared = label("b²", a + b / 2, a + b / 2, TEAL);

    stage.nextSection("Four triangles");
    stage.play(create(frame), { caption: "A square with a side of a plus b." });
    stage.play(laggedStart([first, second, third, fourth].map((shape) => fadeIn(shape, { scale: 0.8 })), { lagRatio: 0.3 }), {
      runTime: 2,
      caption: "Four equal right triangles, with legs a and b, sit in its corners.",
    });
    stage.play(write(cSquared), { caption: "They leave a tilted square whose side is the hypotenuse: c squared." });
    stage.wait(1);

    stage.nextSection("Rearrange");
    stage.play(fadeOut(cSquared), { runTime: 0.5 });
    stage.play(first.animate.shift([0, a, 0]), fourth.animate.shift([a, -b, 0]), third.animate.shift([-b, 0, 0]), {
      runTime: 2,
      caption: "Three triangles slide. None of them changes, so the area they leave does not change.",
    });
    stage.play(write(aSquared), write(bSquared), { caption: "Now they leave two squares: a squared and b squared." });
    stage.wait(0.5);

    stage.nextSection("Conclusion");
    stage.play(write(title), { caption: "So a squared plus b squared is c squared." });
    stage.wait(1.5);
  },
};
