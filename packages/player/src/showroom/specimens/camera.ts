// The specimens of the camera in space: a camera moved from one direction to another, a
// camera that turns by itself, the small swing that gives a still solid depth, and labels
// that keep facing the camera while it moves.
import {
  BLUE,
  Cube,
  DEGREES,
  ORANGE,
  Octahedron,
  Sphere,
  TEAL,
  Text,
  ThreeDAxes,
  Torus,
  VERMILION,
  begin3dIllusionCameraRotation,
  beginAmbientCameraRotation,
  create,
  fadeIn,
  fixInOrientation,
  growFromCenter,
  moveCamera,
  rate,
  stop3dIllusionCameraRotation,
  stopAmbientCameraRotation,
  transform,
  unfixInOrientation,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The call a section shows, in the mono face at the top of the frame, fixed in the frame. */
const callLabel = (call: string): Text => new Text(call, { fontSize: 32, family: "mono", color: BLUE }).moveTo([0, 3.2, 0]).fixInFrame();

/** Small axes in space for the camera to look at. */
const smallAxes = (): ThreeDAxes => new ThreeDAxes({ xRange: [-3, 3, 1], yRange: [-3, 3, 1], zRange: [-2, 2, 1], xLength: 6, yLength: 6, zLength: 4 });

const move: Specimen = {
  id: "camera-move",
  area: "camera",
  title: "Moving the camera",
  description:
    "A cube and a sphere seen from straight above. The camera rises to look from the side, goes around them, then comes close to the sphere and goes back to where it started.",
  shows: ["moveCamera"],
  construct(stage) {
    const axes = smallAxes();
    const cube = new Cube({ sideLength: 1.4, fillColor: ORANGE, fillOpacity: 0.85 }).shift([-1.2, 0, 0.7]);
    const sphere = new Sphere({ radius: 0.8, center: [1.6, 1, 0.8], resolution: [16, 8] }).setColor(TEAL);
    const labels = [
      callLabel("moveCamera({ phi: 70°, theta: -60° })"),
      callLabel("moveCamera({ theta: 30° })"),
      callLabel("moveCamera({ zoom: 1.8, frameCenter: sphere })"),
      callLabel("moveCamera({ theta: 300° }, { shortestPath: true })"),
    ];

    stage.nextSection("From above");
    stage.play(create(axes), growFromCenter(cube), growFromCenter(sphere), { runTime: 1.2, caption: "A cube and a sphere, seen from straight above." });

    stage.nextSection("Rise");
    stage.play(moveCamera(stage.camera, { phi: 70 * DEGREES, theta: -60 * DEGREES }, { runTime: 2, rateFunc: rate.smooth }), fadeIn(labels[0] as Text), {
      caption: "The camera rises to look at them from the side.",
    });

    stage.nextSection("Around");
    stage.play(moveCamera(stage.camera, { theta: 30 * DEGREES }, { runTime: 2 }), transform(labels[0] as Text, labels[1] as Text), {
      caption: "It goes a quarter of the way around them.",
    });

    stage.nextSection("Close");
    stage.play(moveCamera(stage.camera, { zoom: 1.8, frameCenter: sphere }, { runTime: 1.5 }), transform(labels[0] as Text, labels[2] as Text), {
      caption: "It comes close to the sphere, which moves to the middle of the frame.",
    });
    stage.wait(0.5);
    stage.play(moveCamera(stage.camera, { theta: 300 * DEGREES, zoom: 1, frameCenter: [0, 0, 0] }, { runTime: 1.5, shortestPath: true }), transform(labels[0] as Text, labels[3] as Text), {
      caption: "It goes back to where it started, turning the short way, a quarter turn back rather than three quarters on.",
    });
    stage.wait(0.5);
  },
};

const ambient: Specimen = {
  id: "camera-ambient",
  area: "camera",
  title: "A camera that turns by itself",
  description:
    "A torus on axes in space. The camera starts turning around it by itself and goes on while the timeline waits; it stops, then tilts down a little by itself, and stops again.",
  shows: ["beginAmbientCameraRotation", "stopAmbientCameraRotation"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 65 * DEGREES, theta: -60 * DEGREES });
    const axes = smallAxes();
    const torus = new Torus({ majorRadius: 1.6, minorRadius: 0.45, resolution: [20, 10] }).setColor(BLUE);
    const around = callLabel("beginAmbientCameraRotation(camera, { rate: 0.5 })");
    const tilt = callLabel('beginAmbientCameraRotation(camera, { about: "phi" })');

    stage.nextSection("Torus");
    stage.play(create(axes), growFromCenter(torus), fadeIn(around), { runTime: 1.2, caption: "A torus lying on axes in space." });

    stage.nextSection("Around");
    beginAmbientCameraRotation(stage.camera, { rate: 0.5 });
    stage.wait(4, { caption: "The camera turns around it by itself, half a radian a second, while the timeline waits." });
    stopAmbientCameraRotation(stage.camera);

    stage.nextSection("Tilt");
    stage.play(transform(around, tilt), { runTime: 0.6 });
    beginAmbientCameraRotation(stage.camera, { about: "phi", rate: -0.15 });
    stage.wait(2.5, { caption: "Now it turns phi instead, and rises to look more from above." });
    stopAmbientCameraRotation(stage.camera, "phi");
    stage.wait(1, { caption: "Stopped, the camera stays where the rotation left it." });
  },
};

const illusion: Specimen = {
  id: "camera-illusion",
  area: "camera",
  title: "The illusion of depth",
  description:
    "An octahedron standing still. The camera swings a little to each side and up and back around the direction it looks from, which makes the solid seem to stand out of the screen, then stops.",
  shows: ["begin3dIllusionCameraRotation", "stop3dIllusionCameraRotation"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -60 * DEGREES });
    const axes = smallAxes();
    const solid = new Octahedron(2.4, { faceStyle: { fillColor: VERMILION, fillOpacity: 0.75, strokeColor: VERMILION, strokeWidth: 1 } });
    const label = callLabel("begin3dIllusionCameraRotation(camera, { rate: 1.5 })");

    stage.nextSection("Still");
    stage.play(create(axes), growFromCenter(solid), fadeIn(label), { runTime: 1.2, caption: "An octahedron, standing still." });
    stage.wait(0.5);

    stage.nextSection("Swing");
    begin3dIllusionCameraRotation(stage.camera, { rate: 1.5 });
    stage.wait((2 * Math.PI) / 1.5, { caption: "The camera swings a little to each side and back, once, and the solid seems to stand out of the screen." });
    stop3dIllusionCameraRotation(stage.camera);
    stage.wait(1, { caption: "The swing stops, and the camera stays where it is." });
  },
};

const facing: Specimen = {
  id: "camera-facing",
  area: "camera",
  title: "Labels that face the camera",
  description:
    "Axes in space with the letters x, y and z at their ends. While the camera goes around, the letters turn to keep facing it. Let go, they turn with the scene and are seen at a slant.",
  shows: ["fixInOrientation", "unfixInOrientation"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -60 * DEGREES });
    const axes = smallAxes();
    const letters = [
      new Text("x", { fontSize: 56, italic: true, color: ORANGE }).moveTo([3.5, 0, 0]),
      new Text("y", { fontSize: 56, italic: true, color: TEAL }).moveTo([0, 3.5, 0]),
      new Text("z", { fontSize: 56, italic: true, color: VERMILION }).moveTo([0, 0, 2.8]),
    ];
    for (const letter of letters) fixInOrientation(letter, stage.camera);
    const fixed = callLabel("fixInOrientation(label, camera)");
    const unfixed = callLabel("unfixInOrientation(label)");

    stage.nextSection("Labels");
    stage.play(create(axes), ...letters.map((letter) => fadeIn(letter)), fadeIn(fixed), { runTime: 1.2, caption: "Axes in space, each with its letter at its end." });

    stage.nextSection("Facing");
    stage.play(moveCamera(stage.camera, { theta: 30 * DEGREES }, { runTime: 2.5, rateFunc: rate.smooth }), {
      caption: "The camera goes around, and each letter turns to keep facing it, staying at its place.",
    });

    stage.nextSection("Let go");
    for (const letter of letters) unfixInOrientation(letter);
    stage.play(transform(fixed, unfixed), { runTime: 0.6 });
    stage.play(moveCamera(stage.camera, { theta: -15 * DEGREES }, { runTime: 2.5, rateFunc: rate.smooth }), {
      caption: "Let go, the letters turn with the scene, and the camera sees them at a slant.",
    });
    stage.wait(1);
  },
};

/** The specimens of the area "camera". */
export const camera: readonly Specimen[] = [move, ambient, illusion, facing];
