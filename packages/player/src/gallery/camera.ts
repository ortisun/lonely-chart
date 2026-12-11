// The camera is an object: its frame is moved and scaled like any other, which pans and
// zooms what is drawn.
import { BLUE, Circle, FOREGROUND, ORANGE, RIGHT, SurroundingRectangle, TEAL, Text, VERMILION, VGroup, create, fadeIn, laggedStart, rate } from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

export const camera: GalleryEntry = {
  id: "camera",
  title: "The camera moves",
  description: "Four numbered circles in a row. The camera comes close to the second one, slides to the fourth, and goes back to show all of them.",
  construct(stage) {
    const paints = [BLUE, ORANGE, TEAL, VERMILION];
    const items = paints.map((paint, at) => {
      const circle = new Circle({ radius: 0.9, color: paint, fillOpacity: 0.3 });
      const number = new Text(String(at + 1), { fontSize: 64, color: FOREGROUND, weight: "bold" }).moveTo(circle);
      const detail = new Text(["one", "two", "three", "four"][at] as string, { fontSize: 14 }).nextTo(number, [0, -1, 0], { buff: 0.1 });
      return new VGroup(circle, number, detail);
    });
    const row = new VGroup(...items).arrange(RIGHT, { buff: 0.8 });
    const second = items[1] as VGroup;
    const fourth = items[3] as VGroup;
    const whole = stage.camera.copy();

    stage.nextSection("All four");
    stage.play(laggedStart(items.map((item) => fadeIn(item, { scale: 0.6 })), { lagRatio: 0.25 }), {
      runTime: 2,
      caption: "Four circles, each with a number and a small word under it.",
    });

    stage.nextSection("Come close");
    const ring = new SurroundingRectangle(second, { color: FOREGROUND, buff: 0.2, strokeWidth: 2 });
    stage.play(create(ring), { caption: "The second one is marked." });
    stage.play(stage.camera.animate.setWidth(ring.getWidth() * 2.4).moveTo(second), {
      runTime: 2,
      caption: "The camera comes close to it. The small word can now be read, and the lines stay as thin as they were.",
    });
    stage.wait(0.5);

    stage.nextSection("Slide");
    stage.play(stage.camera.animate.moveTo(fourth), ring.animate.moveTo(fourth), {
      runTime: 2,
      rateFunc: rate.easeInOutCubic,
      caption: "The camera slides to the fourth one, and the mark goes with it.",
    });
    stage.wait(0.5);

    stage.nextSection("Go back");
    stage.play(stage.camera.animate.become(whole), ring.animate.setOpacity(0), { runTime: 2, caption: "The camera goes back, and all four are shown again." });
    stage.remove(ring);
    stage.wait(0.5);
    void row;
  },
};
