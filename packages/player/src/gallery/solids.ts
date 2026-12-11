// Solids: a sphere, a torus and a cone lit by a point of light, seen by a camera that turns
// around them, with a title that stays in the frame.
import {
  BLUE,
  Cone,
  DEGREES,
  ORANGE,
  Sphere,
  TEAL,
  Text,
  ThreeDAxes,
  Torus,
  UP,
  beginAmbientCameraRotation,
  create,
  fadeIn,
  growFromCenter,
  moveCamera,
  rate,
  stopAmbientCameraRotation,
} from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

export const solids: GalleryEntry = {
  id: "solids",
  title: "Solids, and a camera that turns",
  description:
    "Axes in space, then a sphere, a torus and a cone, each lit from over the viewer's left shoulder so its shape reads. The camera rises, turns around them once, and comes back.",
  construct(stage) {
    stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -60 * DEGREES });
    const axes = new ThreeDAxes({ xRange: [-4, 4, 1], yRange: [-4, 4, 1], zRange: [-2, 3, 1], xLength: 8, yLength: 8, zLength: 5 });
    axes.name = "axes";
    const sphere = new Sphere({ radius: 1, center: [-2.5, 0, 1] }).setColor(BLUE);
    sphere.name = "sphere";
    const torus = new Torus({ majorRadius: 1.1, minorRadius: 0.35 }).shift([1.5, 1.5, 0.4]).setColor(ORANGE);
    torus.name = "torus";
    const cone = new Cone({ baseRadius: 0.9, height: 2, showBase: true }).shift([1.5, -2, 0]).setColor(TEAL);
    cone.name = "cone";
    const title = new Text("Solids", { fontSize: 48 }).toEdge(UP, 0.4).fixInFrame();
    title.name = "title";

    stage.nextSection("Space");
    stage.play(create(axes), fadeIn(title), { runTime: 1.5, caption: "Three axes, seen from above and to the side." });

    stage.nextSection("Solids");
    stage.play(growFromCenter(sphere), growFromCenter(torus), growFromCenter(cone), {
      runTime: 1.5,
      caption: "A sphere, a torus and a cone. The light comes from over your left shoulder, so each face is as bright as it faces it.",
    });
    stage.wait(0.5);

    stage.nextSection("Around");
    beginAmbientCameraRotation(stage.camera, { rate: (2 * Math.PI) / 6 });
    stage.wait(6, { caption: "The camera turns once around them. The faces that turn away are hidden, and the light stays where it is." });
    stopAmbientCameraRotation(stage.camera);

    stage.nextSection("Back");
    stage.play(moveCamera(stage.camera, { phi: 70 * DEGREES, theta: -60 * DEGREES }, { runTime: 1.5, rateFunc: rate.smooth, shortestPath: true }), {
      caption: "The camera comes back to where it started.",
    });
    stage.wait(0.5);
  },
};
