// Updaters: an object that is set from another at every frame follows it, wherever the time
// is sought.
import { ACCENT, BLUE, DOWN, Dot, FOREGROUND, Line, MUTED, ORIGIN, Text, UP, VMobject, create, fadeIn, moveAlongPath, rate } from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

export const follow: GalleryEntry = {
  id: "follow",
  title: "One object follows another",
  description: "A dot travels along a wave. A label stays over the dot and a line joins the dot to a fixed point below, both redrawn from the dot at every frame.",
  construct(stage) {
    const wave = new VMobject({ color: MUTED, strokeWidth: 2 }).setPointsSmoothly([
      [-5, 0, 0],
      [-3, 1.5, 0],
      [-1, -0.5, 0],
      [1, 1.8, 0],
      [3, -0.2, 0],
      [5, 1, 0],
    ]);
    const anchor = new Dot({ point: [0, -2.5, 0], color: FOREGROUND });
    const anchorLabel = new Text("fixed", { fontSize: 28 }).nextTo(anchor, DOWN, { buff: 0.2 });
    const dot = new Dot({ point: wave.getStart(), color: ACCENT, radius: 0.14 });
    const label = new Text("moving", { fontSize: 28, color: ACCENT });
    label.addUpdater((text) => text.nextTo(dot, UP, { buff: 0.2 }));
    const tether = new Line(ORIGIN, UP, { color: BLUE, strokeWidth: 3 });
    tether.addUpdater((line) => line.putStartAndEndOn(anchor.getCenter(), dot.getCenter()));

    stage.nextSection("Set up");
    stage.play(create(wave), fadeIn(anchor), fadeIn(anchorLabel), { caption: "A wave, and a fixed point under it." });
    stage.add(tether, dot, label);
    stage.wait(0.5, { caption: "A dot at the start of the wave, with a label over it and a line to the fixed point." });

    stage.nextSection("Travel");
    stage.play(moveAlongPath(dot, wave, { runTime: 5, rateFunc: rate.linear }), {
      caption: "The dot travels along the wave. The label and the line are set from the dot at every frame, so they follow it.",
    });
    stage.wait(0.5);

    stage.nextSection("Come back");
    stage.play(dot.animate.moveTo(wave.getStart()), { runTime: 2, caption: "The dot goes straight back, and they still follow." });
    stage.wait(0.5);
  },
};
