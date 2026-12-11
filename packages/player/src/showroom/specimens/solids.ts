// The specimens of solids: the round solids in a row, the boxes, the regular polyhedra beside
// a pyramid of one's own, a surface colored by its height, and a point in space reached by an
// arrow. Each is lit by one light over the viewer's left shoulder, and each keeps its faces
// few, because a solid is the slowest thing to draw.
import {
  Arrow3D,
  BLUE,
  Cone,
  Cube,
  Cylinder,
  DEGREES,
  Dodecahedron,
  Dot3D,
  Icosahedron,
  Line3D,
  ORANGE,
  OUT,
  Octahedron,
  PURPLE,
  Polyhedron,
  Prism,
  SKY,
  Sphere,
  Surface,
  TEAL,
  Tetrahedron,
  Text,
  ThreeDAxes,
  Torus,
  VERMILION,
  YELLOW,
  create,
  fadeIn,
  growFromCenter,
  growFromPoint,
  laggedStart,
  rotate,
  transform,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The name of a solid in the mono face, fixed in the frame under the place of the solid. */
const nameUnder = (name: string, x: number, y = -2.2): Text => new Text(name, { fontSize: 32, family: "mono", color: BLUE }).moveTo([x, y, 0]).fixInFrame();

const round: Specimen = {
  id: "solids-round",
  area: "solids",
  title: "The round solids",
  description: "A sphere, a cylinder, a cone and a torus stand in a row, each lit from over the viewer's left shoulder, and each tips an eighth of a turn toward the viewer.",
  shows: ["Sphere", "Cylinder", "Cone", "Torus"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -90 * DEGREES });
    const sphere = new Sphere({ radius: 0.9, center: [-4.5, 0, 0], resolution: [16, 8] }).setColor(BLUE);
    const cylinder = new Cylinder({ radius: 0.7, height: 1.6, resolution: [1, 16] }).shift([-1.5, 0, 0]).setColor(TEAL);
    const cone = new Cone({ baseRadius: 0.8, height: 1.7, showBase: true, resolution: [1, 16] }).shift([1.5, 0, 0.85]).setColor(ORANGE);
    const torus = new Torus({ majorRadius: 0.85, minorRadius: 0.3, resolution: [16, 8] }).shift([4.5, 0, 0]).setColor(VERMILION);
    const solids = [sphere, cylinder, cone, torus];
    const names = [nameUnder("Sphere", -4.5), nameUnder("Cylinder", -1.5), nameUnder("Cone", 1.5), nameUnder("Torus", 4.5)];

    stage.nextSection("Solids");
    stage.play(laggedStart(solids.map((solid) => growFromCenter(solid)), { lagRatio: 0.25 }), ...names.map((name) => fadeIn(name)), {
      runTime: 2,
      caption: "A sphere, a cylinder, a cone and a torus. The light comes from over your left shoulder.",
    });
    stage.wait(0.5);

    stage.nextSection("Turn");
    stage.play(...solids.map((solid) => rotate(solid, Math.PI / 4, { axis: [1, 0, 0] })), {
      runTime: 2,
      caption: "Each one tips an eighth of a turn toward you, and its shading follows the light.",
    });
    stage.wait(1);
  },
};

const boxes: Specimen = {
  id: "solids-boxes",
  area: "solids",
  title: "A cube and a box",
  description: "A cube with sides of two and a box three wide, one and a half high and one deep turn about their upright axes, so each of their six faces is lit in turn.",
  shows: ["Cube", "Prism"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 65 * DEGREES, theta: -80 * DEGREES });
    const cube = new Cube({ sideLength: 1.8, fillColor: BLUE, fillOpacity: 0.85 }).rotate(25 * DEGREES, { axis: OUT }).shift([-2.6, 0, 0]);
    const prism = new Prism({ dimensions: [2.6, 1.4, 1], fillColor: ORANGE, fillOpacity: 0.85 }).rotate(-20 * DEGREES, { axis: OUT }).shift([2.4, 0, 0]);
    const names = [nameUnder("Cube", -2.6), nameUnder("Prism", 2.4)];

    stage.nextSection("Boxes");
    stage.play(growFromCenter(cube), growFromCenter(prism), ...names.map((name) => fadeIn(name)), { runTime: 1.5, caption: "A cube and a box of three different sides." });

    stage.nextSection("Turn");
    stage.play(rotate(cube, Math.PI / 2, { axis: OUT }), rotate(prism, -Math.PI / 2, { axis: OUT }), {
      runTime: 3,
      caption: "Both turn about their upright axes; a face is brighter the more it faces the light.",
    });
    stage.wait(1);
  },
};

const polyhedra: Specimen = {
  id: "solids-polyhedra",
  area: "solids",
  title: "The regular polyhedra, and one of your own",
  description:
    "A tetrahedron, an octahedron, an icosahedron and a dodecahedron stand in a row beside a square pyramid given by its five corners and five faces. All five turn a third of a turn.",
  shows: ["Tetrahedron", "Octahedron", "Icosahedron", "Dodecahedron", "Polyhedron"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -90 * DEGREES });
    const style = (fillColor: typeof BLUE) => ({ faceStyle: { fillColor, fillOpacity: 0.7, strokeColor: fillColor, strokeWidth: 1 } });
    const pyramid = new Polyhedron(
      [
        [0.7, 0.7, -0.6],
        [-0.7, 0.7, -0.6],
        [-0.7, -0.7, -0.6],
        [0.7, -0.7, -0.6],
        [0, 0, 0.8],
      ],
      [
        [0, 1, 2, 3],
        [0, 1, 4],
        [1, 2, 4],
        [2, 3, 4],
        [3, 0, 4],
      ],
      style(YELLOW),
    );
    const xs = [-5.2, -2.6, 0, 2.6, 5.2];
    const solids = [
      new Tetrahedron(1.5, style(BLUE)),
      new Octahedron(1.3, style(TEAL)),
      new Icosahedron(1, style(ORANGE)),
      new Dodecahedron(0.7, style(PURPLE)),
      pyramid,
    ];
    solids.forEach((solid, at) => solid.shift([xs[at] as number, 0, 0]));
    const names = ["Tetrahedron", "Octahedron", "Icosahedron", "Dodecahedron", "Polyhedron"].map((name, at) => nameUnder(name, xs[at] as number, at % 2 === 0 ? -2 : -2.6));

    stage.nextSection("Polyhedra");
    stage.play(laggedStart(solids.map((solid) => growFromCenter(solid)), { lagRatio: 0.2 }), ...names.map((name) => fadeIn(name)), {
      runTime: 2.2,
      caption: "Four regular solids of 4, 8, 20 and 12 faces, and a pyramid given by its corners and its faces.",
    });
    stage.wait(0.4);

    stage.nextSection("Turn");
    stage.play(...solids.map((solid) => rotate(solid, (2 * Math.PI) / 3, { axis: OUT })), {
      runTime: 3,
      caption: "All five turn a third of a turn, and each face takes the light as it comes around.",
    });
    stage.wait(0.8);
  },
};

const surface: Specimen = {
  id: "solids-surface",
  area: "solids",
  title: "A surface, colored by its height",
  description:
    "A saddle, the surface of z = (x² - y²) / 4, is drawn as a checkerboard of flat faces, then colored by height: blue at its low ends, yellow at its high ends.",
  shows: ["Surface"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 65 * DEGREES, theta: -50 * DEGREES });
    const saddle = new Surface((u, v) => [u, v, (u * u - v * v) / 4], { uRange: [-2.2, 2.2], vRange: [-2.2, 2.2], resolution: 14 });
    const colored = saddle.copy().setFillByValue([BLUE, TEAL, YELLOW]);
    const label = new Text("Surface.setFillByValue", { fontSize: 36, family: "mono", color: BLUE }).moveTo([0, 3.1, 0]).fixInFrame();

    stage.nextSection("Saddle");
    stage.play(create(saddle), { runTime: 2, caption: "A saddle: a grid of flat faces, as a checkerboard of two blues." });
    stage.wait(0.4);

    stage.nextSection("By height");
    stage.play(transform(saddle, colored), fadeIn(label), { runTime: 1.5, caption: "Each face takes a color by its height: blue low, yellow high." });
    stage.wait(1);
  },
};

const space: Specimen = {
  id: "solids-space",
  area: "solids",
  title: "A point in space",
  description:
    "Three axes in space. A small sphere marks the point (2, 1.5, 1.5), a thin line drops from it to the floor, and an arrow with a lit cone for a tip reaches it from the origin.",
  shows: ["ThreeDAxes", "Dot3D", "Line3D", "Arrow3D"],
  construct(stage) {
    stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -50 * DEGREES });
    const axes = new ThreeDAxes({ xRange: [-3, 3, 1], yRange: [-3, 3, 1], zRange: [-1, 3, 1], xLength: 8, yLength: 8, zLength: 4 }).shift([0, 0, -0.6]);
    const point = axes.c2p(2, 1.5, 1.5);
    const floor = axes.c2p(2, 1.5, 0);
    const dot = new Dot3D({ point, radius: 0.14, color: ORANGE });
    const drop = new Line3D(point, floor, { color: SKY });
    const arrow = new Arrow3D(axes.getOrigin(), point, { color: TEAL });
    const names = [
      new Text("ThreeDAxes", { fontSize: 32, family: "mono", color: BLUE }).moveTo([-5, 3.1, 0]).fixInFrame(),
      new Text("Dot3D  Line3D  Arrow3D", { fontSize: 32, family: "mono", color: BLUE }).moveTo([3.4, 3.1, 0]).fixInFrame(),
    ];

    stage.nextSection("Axes");
    stage.play(create(axes), fadeIn(names[0] as Text), { runTime: 1.5, caption: "Three axes in space: x, y, and z going up." });

    stage.nextSection("The point");
    stage.play(growFromCenter(dot), create(drop), fadeIn(names[1] as Text), { runTime: 1, caption: "A small sphere marks a point, and a line drops from it to the floor." });
    stage.play(growFromPoint(arrow, axes.getOrigin()), { runTime: 1.2, caption: "An arrow reaches the point from the origin; its tip is a lit cone." });
    stage.wait(1);
  },
};

/** The specimens of the area "solids". */
export const solids: readonly Specimen[] = [round, boxes, polyhedra, surface, space];
