// The specimens of geometry: the shapes of the engine laid out as a catalog, each above the
// name of its class, grouped by kind: round shapes, lines and angles, arrows, polygons, and
// the shapes that mark another object.
import {
  Angle,
  AnnularSector,
  Annulus,
  Arc,
  ArcBetweenPoints,
  Arrow,
  BLUE,
  BackgroundRectangle,
  Circle,
  Cross,
  CubicBezier,
  CurvedArrow,
  DashedLine,
  Dot,
  DoubleArrow,
  Elbow,
  Ellipse,
  FullScreenRectangle,
  GRAY,
  Line,
  MUTED,
  type Mobject,
  ORANGE,
  PI,
  PURPLE,
  Polygon,
  Rectangle,
  RegularPolygon,
  RightAngle,
  RoundedRectangle,
  SKY,
  ScreenRectangle,
  Sector,
  Square,
  Star,
  SurroundingRectangle,
  TEAL,
  TangentLine,
  Text,
  Triangle,
  Underline,
  VERMILION,
  VGroup,
  type Vec3,
  Vector,
  YELLOW,
  create,
  drawBorderThenFill,
  fadeIn,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The columns of a row of four cells, and of a row of three. */
const FOUR = [-4.95, -1.65, 1.65, 4.95];
const THREE = [-3.4, 0, 3.4];

/** How far under the center of a cell its name sits, the same for every cell of a row. */
const NAME_DROP = 1.35;

/** Put a shape in a cell, its center at a point, and its name in the mono face under it. */
function cell(shape: Mobject, name: string, at: Vec3): { shape: Mobject; label: Text } {
  shape.moveTo(at);
  return { shape, label: new Text(name, { fontSize: 32, family: "mono", color: MUTED }).moveTo([at[0], at[1] - NAME_DROP, 0]) };
}

const round: Specimen = {
  id: "geometry-round",
  area: "geometry",
  title: "Circles, arcs and rings",
  description: "Eight round shapes in two rows, each above its name: a circle, a dot, an ellipse and an arc, then an arc between two points, a sector, an annular sector and an annulus.",
  shows: ["Circle", "Dot", "Ellipse", "Arc", "ArcBetweenPoints", "Sector", "AnnularSector", "Annulus"],
  construct(stage) {
    const top = [
      cell(new Circle({ radius: 0.9, color: BLUE }), "Circle", [FOUR[0] ?? 0, 1.7, 0]),
      cell(new Dot({ radius: 0.2, color: ORANGE }), "Dot", [FOUR[1] ?? 0, 1.7, 0]),
      cell(new Ellipse({ width: 2.6, height: 1.3, color: TEAL }), "Ellipse", [FOUR[2] ?? 0, 1.7, 0]),
      cell(new Arc({ radius: 0.9, startAngle: 0, angle: (3 * PI) / 2, color: PURPLE }), "Arc", [FOUR[3] ?? 0, 1.7, 0]),
    ];
    const bottom = [
      cell(new ArcBetweenPoints([-1.2, 0, 0], [1.2, 0, 0], { angle: -PI / 2, color: SKY }), "ArcBetweenPoints", [FOUR[0] ?? 0, -1.3, 0]),
      cell(new Sector({ radius: 1, angle: PI / 3, color: YELLOW, fillOpacity: 0.5 }), "Sector", [FOUR[1] ?? 0, -1.3, 0]),
      cell(new AnnularSector({ innerRadius: 0.5, outerRadius: 1, angle: (2 * PI) / 3, color: VERMILION, fillOpacity: 0.5 }), "AnnularSector", [FOUR[2] ?? 0, -1.3, 0]),
      cell(new Annulus({ innerRadius: 0.5, outerRadius: 0.95, color: BLUE, fillOpacity: 0.5 }), "Annulus", [FOUR[3] ?? 0, -1.3, 0]),
    ];

    stage.nextSection("Circles and arcs");
    stage.play(...top.map(({ shape }) => create(shape)), ...top.map(({ label }) => fadeIn(label)), { runTime: 1.5, caption: "A circle, a dot, an ellipse and an arc are drawn along their outlines." });
    stage.wait(0.5);
    stage.nextSection("Sectors and rings");
    stage.play(...bottom.map(({ shape }) => drawBorderThenFill(shape)), ...bottom.map(({ label }) => fadeIn(label)), {
      runTime: 1.5,
      caption: "An arc between two points, a sector, an annular sector and an annulus are drawn and filled.",
    });
    stage.wait(1.5);
  },
};

const lines: Specimen = {
  id: "geometry-lines",
  area: "geometry",
  title: "Lines, curves and angles",
  description:
    "A line, a dashed line, an elbow and a cubic Bézier curve in the first row; a line tangent to a circle, the arc that marks an angle between two lines and the square that marks a right angle in the second.",
  shows: ["Line", "DashedLine", "Elbow", "CubicBezier", "TangentLine", "Angle", "RightAngle"],
  construct(stage) {
    const tangentCircle = new Circle({ radius: 0.7, color: GRAY, strokeWidth: 3 });
    const tangent = new TangentLine(tangentCircle, 0.125, { length: 2.2, color: ORANGE });

    const along = new Line([0, 0, 0], [1.8, 0, 0], { color: GRAY, strokeWidth: 3 });
    const turned = new Line([0, 0, 0], [1.8 * Math.cos(PI / 3), 1.8 * Math.sin(PI / 3), 0], { color: GRAY, strokeWidth: 3 });
    const angle = new Angle(along, turned, { radius: 0.6, color: TEAL });

    const base = new Line([0, 0, 0], [1.6, 0, 0], { color: GRAY, strokeWidth: 3 });
    const upright = new Line([0, 0, 0], [0, 1.4, 0], { color: GRAY, strokeWidth: 3 });
    const right = new RightAngle(base, upright, { length: 0.4, color: PURPLE });

    const top = [
      cell(new Line([-1.2, -0.4, 0], [1.2, 0.4, 0], { color: BLUE }), "Line", [FOUR[0] ?? 0, 1.8, 0]),
      cell(new DashedLine([-1.2, -0.4, 0], [1.2, 0.4, 0], { color: SKY }), "DashedLine", [FOUR[1] ?? 0, 1.8, 0]),
      cell(new Elbow({ width: 1, color: YELLOW }), "Elbow", [FOUR[2] ?? 0, 1.8, 0]),
      cell(new CubicBezier([-1.2, -0.5, 0], [-0.5, 1.2, 0], [0.5, -1.2, 0], [1.2, 0.5, 0], { color: VERMILION }), "CubicBezier", [FOUR[3] ?? 0, 1.8, 0]),
    ];
    const bottom = [
      cell(new VGroup(tangentCircle, tangent), "TangentLine", [THREE[0] ?? 0, -1.3, 0]),
      cell(new VGroup(along, turned, angle), "Angle", [THREE[1] ?? 0, -1.3, 0]),
      cell(new VGroup(base, upright, right), "RightAngle", [THREE[2] ?? 0, -1.3, 0]),
    ];

    stage.nextSection("Lines and curves");
    stage.play(...top.map(({ shape }) => create(shape)), ...top.map(({ label }) => fadeIn(label)), { runTime: 1.5, caption: "A line, a dashed line, an elbow and a Bézier curve are drawn." });
    stage.wait(0.5);
    stage.nextSection("Tangents and angles");
    stage.play(...bottom.map(({ shape }) => create(shape)), ...bottom.map(({ label }) => fadeIn(label)), {
      runTime: 2,
      caption: "A tangent touches a circle, an arc marks an angle, and a small square marks a right angle.",
    });
    stage.wait(1.5);
  },
};

const arrows: Specimen = {
  id: "geometry-arrows",
  area: "geometry",
  title: "Arrows and vectors",
  description: "Four kinds of arrow in a grid, each above its name: an arrow, a vector from the origin of its cell, a double arrow and a curved arrow.",
  shows: ["Arrow", "Vector", "DoubleArrow", "CurvedArrow"],
  construct(stage) {
    const shapes = [
      cell(new Arrow([-1.6, 0, 0], [1.6, 0, 0], { buff: 0, color: BLUE }), "Arrow", [-3.4, 1.6, 0]),
      cell(new Vector([2, 1, 0], { color: ORANGE }), "Vector", [3.4, 1.6, 0]),
      cell(new DoubleArrow([-1.6, 0, 0], [1.6, 0, 0], { buff: 0, color: TEAL }), "DoubleArrow", [-3.4, -1.5, 0]),
      cell(new CurvedArrow([-1.4, 0, 0], [1.4, 0, 0], { angle: -PI / 2, color: PURPLE }), "CurvedArrow", [3.4, -1.5, 0]),
    ];

    stage.nextSection("Arrows");
    stage.play(...shapes.map(({ shape }) => create(shape)), ...shapes.map(({ label }) => fadeIn(label)), { runTime: 1.5, caption: "Each arrow is drawn, and its tip comes last." });
    stage.wait(1.5);
  },
};

const polygons: Specimen = {
  id: "geometry-polygons",
  area: "geometry",
  title: "Polygons, rectangles and stars",
  description:
    "Seven shapes with straight sides, each above its name: a polygon from its vertices, a regular hexagon, a triangle and a star, then a rectangle, a square and a rectangle with rounded corners.",
  shows: ["Polygon", "RegularPolygon", "Triangle", "Star", "Rectangle", "Square", "RoundedRectangle"],
  construct(stage) {
    const top = [
      cell(
        new Polygon(
          [
            [-1, -0.8, 0],
            [1.1, -0.6, 0],
            [0.6, 0.9, 0],
            [-0.7, 0.6, 0],
          ],
          { color: BLUE, fillOpacity: 0.4 },
        ),
        "Polygon",
        [FOUR[0] ?? 0, 1.7, 0],
      ),
      cell(new RegularPolygon(6, { radius: 0.95, color: TEAL, fillOpacity: 0.4 }), "RegularPolygon", [FOUR[1] ?? 0, 1.7, 0]),
      cell(new Triangle({ radius: 1, color: ORANGE, fillOpacity: 0.4 }), "Triangle", [FOUR[2] ?? 0, 1.7, 0]),
      cell(new Star(5, { outerRadius: 1, innerRadius: 0.42, color: YELLOW, fillOpacity: 0.4 }), "Star", [FOUR[3] ?? 0, 1.7, 0]),
    ];
    const bottom = [
      cell(new Rectangle({ width: 2.4, height: 1.3, color: PURPLE, fillOpacity: 0.4 }), "Rectangle", [THREE[0] ?? 0, -1.4, 0]),
      cell(new Square({ sideLength: 1.5, color: SKY, fillOpacity: 0.4 }), "Square", [THREE[1] ?? 0, -1.4, 0]),
      cell(new RoundedRectangle({ width: 2.4, height: 1.3, cornerRadius: 0.35, color: VERMILION, fillOpacity: 0.4 }), "RoundedRectangle", [THREE[2] ?? 0, -1.4, 0]),
    ];

    stage.nextSection("Polygons");
    stage.play(...top.map(({ shape }) => drawBorderThenFill(shape)), ...top.map(({ label }) => fadeIn(label)), { runTime: 1.5, caption: "A polygon, a hexagon, a triangle and a star are drawn and filled." });
    stage.wait(0.5);
    stage.nextSection("Rectangles");
    stage.play(...bottom.map(({ shape }) => drawBorderThenFill(shape)), ...bottom.map(({ label }) => fadeIn(label)), {
      runTime: 1.5,
      caption: "A rectangle, a square and a rounded rectangle are drawn and filled.",
    });
    stage.wait(1.5);
  },
};

const marks: Specimen = {
  id: "geometry-marks",
  area: "geometry",
  title: "Shapes that mark another object",
  description:
    "A tinted rectangle covers the frame and a rectangle of the proportions of the screen sits in it. Inside, four names of classes are each marked by the shape they name: a surrounding rectangle, an underline, a cross, and a background rectangle that lifts its name off a striped ground.",
  shows: ["FullScreenRectangle", "ScreenRectangle", "SurroundingRectangle", "Underline", "Cross", "BackgroundRectangle"],
  construct(stage) {
    const backdrop = new FullScreenRectangle({ color: BLUE, fillOpacity: 0.08, strokeWidth: 0 });
    const screen = new ScreenRectangle({ height: 5, color: MUTED, strokeWidth: 3 }).moveTo([0, 0.45, 0]);
    const frames = new Text("ScreenRectangle in a FullScreenRectangle", { fontSize: 32, family: "mono", color: MUTED }).nextTo(screen, [0, -1, 0], { buff: 0.3 });

    const word = (name: string, at: Vec3): Text => new Text(name, { fontSize: 32, family: "mono" }).moveTo(at);
    const surrounded = word("SurroundingRectangle", [-2.1, 1.6, 0]);
    const underlined = word("Underline", [2.2, 1.6, 0]);
    const crossed = word("Cross", [-2.1, -0.6, 0]);
    const lifted = word("BackgroundRectangle", [2.2, -0.6, 0]);

    const surrounding = new SurroundingRectangle(surrounded, { buff: 0.15, color: ORANGE });
    const underline = new Underline(underlined, { color: TEAL });
    const cross = new Cross(crossed, { scaleFactor: 1.3 });
    const stripes = new VGroup(...Array.from({ length: 8 }, (_, at) => new Line([0.8 + 0.5 * at, -1.3, 0], [0.5 * at, 0.1, 0], { color: PURPLE, strokeWidth: 6 })));
    const background = new BackgroundRectangle(lifted, { buff: 0.12 });

    stage.nextSection("The frame");
    stage.play(fadeIn(backdrop), create(screen), fadeIn(frames), { caption: "A tinted rectangle fills the frame, and a screen rectangle sits inside it." });
    stage.nextSection("Marks");
    stage.play(write(surrounded), write(underlined), write(crossed), create(stripes), { caption: "Three names of classes are written, and stripes are drawn beside them." });
    stage.play(create(surrounding), create(underline), create(cross), fadeIn(background), write(lifted), {
      runTime: 1.5,
      caption: "Each name is marked by its shape: a frame around it, a line under it, a cross over it, a quiet ground behind it.",
    });
    stage.wait(1.5);
  },
};

/** The specimens of the area "geometry". */
export const geometry: readonly Specimen[] = [round, lines, arrows, polygons, marks];
