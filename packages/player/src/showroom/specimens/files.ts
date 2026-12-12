// The specimens of labels, tips and files: every tip an arrow can wear, dots and lines that
// carry a label, shapes made of several outlines, a shape cut into its curves and a group
// found by name, a drawing read from SVG, and a picture.
import {
  ACCENT,
  AnnotationDot,
  ArcPolygon,
  Arrow,
  BLUE,
  BoxedLabel,
  Circle,
  ConvexHull,
  CurvesAsSubmobjects,
  Cutout,
  DOWN,
  Dot,
  DoubleArrow,
  FOREGROUND,
  Group,
  ImageMobject,
  LEFT,
  LabeledArrow,
  LabeledDot,
  LabeledLine,
  MUTED,
  ORANGE,
  PI,
  PURPLE,
  Polygram,
  RIGHT,
  Square,
  Star,
  SurroundingRectangle,
  SvgMobject,
  SvgPath,
  TEAL,
  Text,
  Triangle,
  UP,
  VDict,
  VERMILION,
  VGroup,
  type VMobject,
  type Vec3,
  YELLOW,
  arrowCircleFilledTip,
  arrowCircleTip,
  arrowSquareFilledTip,
  arrowSquareTip,
  arrowTriangleFilledTip,
  arrowTriangleTip,
  create,
  fadeIn,
  fadeOut,
  growArrow,
  growFromCenter,
  laggedStart,
  setArrowTip,
  stealthTip,
  transform,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** A label in the monospaced face that names a call of the engine. */
const api = (words: string, color = MUTED) => new Text(words, { fontSize: 32, family: "mono", color });

const tips: Specimen = {
  id: "files-tips",
  area: "files",
  title: "Every tip of an arrow",
  description: "Seven arrows, each wearing a different tip put on by setArrowTip, and a double arrow with a stealth tip at its end and an open circle at its start.",
  shows: ["setArrowTip", "arrowTriangleFilledTip", "arrowTriangleTip", "arrowCircleFilledTip", "arrowCircleTip", "arrowSquareFilledTip", "arrowSquareTip", "stealthTip"],
  construct(stage) {
    const kinds = [
      ["arrowTriangleFilledTip()", arrowTriangleFilledTip(), BLUE],
      ["arrowTriangleTip()", arrowTriangleTip(), BLUE],
      ["arrowCircleFilledTip()", arrowCircleFilledTip(), ORANGE],
      ["arrowCircleTip()", arrowCircleTip(), ORANGE],
      ["arrowSquareFilledTip()", arrowSquareFilledTip(), TEAL],
      ["arrowSquareTip()", arrowSquareTip(), TEAL],
      ["stealthTip()", stealthTip(), PURPLE],
    ] as const;
    const rowY = (row: number) => 2.4 - row * 0.78;
    const arrows: Arrow[] = kinds.map(([, tip, color], row) => setArrowTip(new Arrow([-5, rowY(row), 0], [-2, rowY(row), 0], { buff: 0, color }), tip));
    const double = new DoubleArrow([-5, rowY(7), 0], [-2, rowY(7), 0], { buff: 0, color: VERMILION });
    setArrowTip(double, stealthTip());
    setArrowTip(double, arrowCircleTip(), { atStart: true });
    arrows.push(double);
    const names = new VGroup(
      ...kinds.map(([name], row) => api(name, FOREGROUND).nextTo(arrows[row] as Arrow, RIGHT, { buff: 0.5 })),
      api("{ atStart: true }", FOREGROUND).nextTo(double, RIGHT, { buff: 0.5 }),
    );
    // The arrows and their names, centered across the frame.
    for (const placed of [...arrows, names]) placed.shift([0.9, 0, 0]);
    const title = api("setArrowTip(arrow, tip)").toEdge(UP, 0.4);

    stage.nextSection("Tips");
    stage.play(write(title), { runTime: 0.6 });
    stage.play(laggedStart(arrows.map((arrow) => growArrow(arrow)), { lagRatio: 0.15 }), laggedStart(names.submobjects.map((name) => fadeIn(name, { shift: LEFT })), { lagRatio: 0.15 }), {
      runTime: 2.4,
      caption: "Each arrow wears another tip: a filled or open triangle, circle or square, and a stealth tip.",
    });
    stage.wait(1.5, { caption: "The last arrow has a tip at each end, put on with atStart." });
  },
};

const labeled: Specimen = {
  id: "files-labeled",
  area: "files",
  title: "Dots, lines and arrows that carry a label",
  description: "Two labeled dots are joined by a labeled line, a labeled arrow points from one word to another, and an annotation dot marks a point of a circle with a boxed label.",
  shows: ["LabeledDot", "LabeledLine", "LabeledArrow", "AnnotationDot", "BoxedLabel"],
  construct(stage) {
    const a = new LabeledDot("A", { point: [-5.2, 1.8, 0], color: BLUE });
    const b = new LabeledDot("B", { point: [-1.2, 1.8, 0], color: ORANGE });
    const road = new LabeledLine("4 km", a, b, { color: MUTED, strokeWidth: 3, labelConfig: { fontSize: 32 } });
    const call = new LabeledArrow("calls", [-5.5, -1, 0], [-0.9, -1, 0], { color: TEAL, labelConfig: { fontSize: 32 } });
    const circle = new Circle({ radius: 1.3, color: PURPLE }).moveTo([3.6, 1, 0]);
    const at: Vec3 = [3.6 + 1.3 * Math.cos(PI / 4), 1 + 1.3 * Math.sin(PI / 4), 0];
    const mark = new AnnotationDot({ point: at });
    const note = new BoxedLabel("a point of the rim", { labelConfig: { fontSize: 32 } }).moveTo([3.6, -1, 0]);
    const names = new VGroup(
      api("LabeledDot, LabeledLine").moveTo([-3.2, 0.6, 0]),
      api("LabeledArrow").moveTo([-3.2, -2, 0]),
      api("AnnotationDot, BoxedLabel").moveTo([3.6, -2, 0]),
    );

    stage.nextSection("Dots and lines");
    stage.play(growFromCenter(a), growFromCenter(b), { runTime: 0.8 });
    stage.play(create(road), fadeIn(names.submobjects[0] as Text), { caption: "Two labeled dots, joined by a line with its label on a box." });
    stage.play(growArrow(call), fadeIn(names.submobjects[1] as Text), { caption: "An arrow carries its label halfway to its tip." });

    stage.nextSection("Annotation");
    stage.play(create(circle), { runTime: 0.8 });
    stage.play(growFromCenter(mark), fadeIn(note, { shift: UP }), fadeIn(names.submobjects[2] as Text), {
      caption: "An annotation dot marks a point of the circle, and a boxed label names it.",
    });
    stage.wait(1);
  },
};

const outlines: Specimen = {
  id: "files-outlines",
  area: "files",
  title: "Shapes made of several outlines",
  description: "A hexagram of two triangles, a square with two holes cut out, the convex hull around seven points, and a Reuleaux triangle made of three arcs.",
  shows: ["Polygram", "Cutout", "ConvexHull", "ArcPolygon"],
  construct(stage) {
    const y = 0.5;
    const triangle = (angle: number, radius: number, center: Vec3): Vec3[] =>
      [0, 1, 2].map((k): Vec3 => [center[0] + radius * Math.cos(angle + (k * 2 * PI) / 3), center[1] + radius * Math.sin(angle + (k * 2 * PI) / 3), 0]);
    const hexagram = new Polygram([triangle(PI / 2, 1.2, [-4.8, y, 0]), triangle(-PI / 2, 1.2, [-4.8, y, 0])], { color: PURPLE, fillOpacity: 0.4 });
    const cutout = new Cutout(
      new Square({ sideLength: 2 }).moveTo([-1.6, y, 0]),
      [new Circle({ radius: 0.4 }).moveTo([-2.05, y + 0.4, 0]), new Triangle().scale(0.4).moveTo([-1.15, y - 0.4, 0])],
      { color: ORANGE, fillOpacity: 0.8 },
    );
    const spots: Vec3[] = [
      [-1, -0.6],
      [0.2, 1],
      [1, -0.9],
      [0.1, 0.1],
      [1.1, 0.4],
      [-0.6, 0.6],
      [-0.2, -0.3],
    ].map(([x, dy]): Vec3 => [1.6 + (x as number), y + (dy as number), 0]);
    const dots = new VGroup(...spots.map((point) => new Dot({ point, color: FOREGROUND })));
    const hull = new ConvexHull(spots, { color: TEAL, fillOpacity: 0.25 });
    const reuleaux = new ArcPolygon(triangle(PI / 2, 1.1, [4.8, y - 0.15, 0]), { angle: PI / 3, color: BLUE, fillOpacity: 0.4 });
    const names = new VGroup(
      api("Polygram").moveTo([-4.8, -1.4, 0]),
      api("Cutout").moveTo([-1.6, -1.4, 0]),
      api("ConvexHull").moveTo([1.6, -1.4, 0]),
      api("ArcPolygon").moveTo([4.8, -1.4, 0]),
    );

    stage.nextSection("Outlines");
    stage.play(fadeIn(names), fadeIn(dots), { runTime: 0.6 });
    stage.play(laggedStart([create(hexagram), create(cutout), create(hull), create(reuleaux)], { lagRatio: 0.4 }), {
      runTime: 3,
      caption: "Two triangles in one path, a square with holes, the hull around the points, and three arcs that close a shape.",
    });
    stage.wait(1);
  },
};

const pieces: Specimen = {
  id: "files-pieces",
  area: "files",
  title: "A shape cut into its curves, and a group found by name",
  description: "A star is cut into its curves, which spread apart and come back; then a VDict of three shapes moves the one named circle.",
  shows: ["CurvesAsSubmobjects", "VDict"],
  construct(stage) {
    const star = new Star(5, { outerRadius: 1.5, innerRadius: 0.7, color: BLUE }).moveTo([-3.6, 0.3, 0]);
    const curves = new CurvesAsSubmobjects(star);
    curves.submobjects.forEach((piece, at) => (piece as VMobject).setStroke(at % 2 === 0 ? BLUE : ORANGE, { width: 6 }));
    const center = star.getCenter();
    const spread = curves.copy();
    for (const piece of spread.submobjects) {
      const middle = piece.getCenter();
      piece.shift([(middle[0] - center[0]) * 0.4, (middle[1] - center[1]) * 0.4, 0]);
    }
    const curvesName = api("CurvesAsSubmobjects(star)").moveTo([-3.6, -2.2, 0]);

    const parts = new VDict({
      square: new Square({ sideLength: 1.1, color: TEAL, fillOpacity: 0.4 }),
      circle: new Circle({ radius: 0.6, color: ORANGE, fillOpacity: 0.4 }),
      triangle: new Triangle({ color: PURPLE, fillOpacity: 0.4 }).scale(0.7),
    });
    parts.arrange(RIGHT, { buff: 0.5 }).moveTo([3.6, 0, 0]);
    const lifted = parts.get("circle").copy().shift([0, 1.4, 0]).setColor(ACCENT);
    const dictName = api('parts.get("circle")').moveTo([3.6, -2.2, 0]);

    stage.nextSection("Curves");
    stage.play(create(curves), fadeIn(curvesName), { runTime: 1.2, caption: "The star is cut into its curves, each an object of its own." });
    stage.play(transform(curves, spread), { caption: "The curves spread apart from the center." });
    stage.play(transform(curves, new CurvesAsSubmobjects(star).setStroke(YELLOW, { width: 6 })), { caption: "They come back together, and take one color." });

    stage.nextSection("VDict");
    stage.play(fadeIn(parts), fadeIn(dictName), { runTime: 0.8 });
    stage.play(transform(parts.get("circle"), lifted), { caption: "The shape named circle is found by its name and lifted." });
    stage.wait(1);
  },
};

/** A small drawing written as the text of an SVG file, in the color of text. */
const PAGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
  <title>A page with two lines, a check mark and a sun over a hill</title>
  <rect x="8" y="8" width="62" height="84" rx="6" fill="none" stroke="currentColor" stroke-width="1.5"/>
  <line x1="20" y1="28" x2="58" y2="28" stroke="currentColor" stroke-width="1.5"/>
  <line x1="20" y1="42" x2="58" y2="42" stroke="currentColor" stroke-width="1.5"/>
  <polyline points="22,66 32,76 54,54" fill="none" stroke="currentColor" stroke-width="2"/>
  <circle cx="96" cy="30" r="12" fill="currentColor"/>
  <path d="M78 92 Q96 58 114 92 Z" fill="currentColor"/>
</svg>`;

const svg: Specimen = {
  id: "files-svg",
  area: "files",
  title: "A drawing read from SVG",
  description: "The text of an SVG file becomes a drawing whose six shapes are objects of their own, colored one by one; then a wave is read from the data of one path.",
  shows: ["SvgMobject", "SvgPath"],
  construct(stage) {
    const page = new SvgMobject(PAGE_SVG, { height: 3 }).moveTo([-2.6, 0.4, 0]);
    const paints = [FOREGROUND, MUTED, MUTED, TEAL, YELLOW, ORANGE];
    const colored = page.copy();
    colored.submobjects.forEach((shape, at) => shape.setColor(paints[at] ?? FOREGROUND));
    const wave = new SvgPath("M0 10 C10 0 20 0 30 10 S50 20 60 10 S80 0 90 10", { width: 3.6, color: BLUE }).moveTo([3.8, 0.4, 0]);
    wave.setStroke(BLUE, { width: 6 });
    const title = new Text(page.title ?? "", { fontSize: 32, color: MUTED }).toEdge(UP, 0.4);
    const names = new VGroup(api("SvgMobject(text, { height: 3 })").moveTo([-2.6, -1.8, 0]), api('SvgPath("M0 10 C10 0 ...")').moveTo([3.8, -1.8, 0]));

    stage.nextSection("SvgMobject");
    stage.play(create(page), fadeIn(names.submobjects[0] as Text), fadeIn(title), { runTime: 1.6, caption: "The text of an SVG file is drawn, shape by shape; its title is read too." });
    stage.play(transform(page, colored), { caption: "Each shape of the file is an object, so each takes a color of its own." });

    stage.nextSection("SvgPath");
    stage.play(create(wave), fadeIn(names.submobjects[1] as Text), { caption: "The data of one SVG path becomes a curve." });
    stage.wait(1);
  },
};

/** A picture carried in its address: a sun over two hills, in shades of gray. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="gray" fill-opacity="0.15"/><circle cx="118" cy="36" r="16" fill="gray" fill-opacity="0.7"/><path d="M0 120 L50 50 L90 100 L115 70 L160 120 Z" fill="gray"/></svg>`,
)}`;

const image: Specimen = {
  id: "files-image",
  area: "files",
  title: "A picture in the scene",
  description:
    "A picture carried in a data address fades in, framed, then is scaled and turned like any other object while it keeps the words a screen reader reads. A new address given to it is checked as the first one was, so one from another host is refused.",
  shows: ["ImageMobject"],
  construct(stage) {
    const picture = new ImageMobject(PICTURE, { alt: "A sun over two hills", width: 4, height: 3 });
    const frame = new SurroundingRectangle(picture, { color: ACCENT, buff: 0.1 });
    const framed = new Group(picture, frame).moveTo([0, 0.4, 0]);
    const name = api("ImageMobject(href, { alt, width, height })").moveTo([0, -2.4, 0]);
    const alt = new Text('alt: "A sun over two hills"', { fontSize: 32, color: MUTED }).moveTo([0, -3.1, 0]);

    stage.nextSection("Picture");
    stage.play(fadeIn(picture), create(frame), fadeIn(name), { caption: "A picture is placed at a size given in scene units." });
    stage.play(fadeIn(alt), { runTime: 0.6 });

    stage.nextSection("Move");
    stage.play(framed.animate.scale(0.7).rotate(PI / 12).shift([-3, 0, 0]), { runTime: 1.4, caption: "It is scaled, turned and moved like any other object." });
    stage.play(framed.animate.scale(1 / 0.7).rotate(-PI / 12).shift([3, 0, 0]), { runTime: 1.2, caption: "And it comes back to its place." });

    // The address is checked on every assignment, not only when the picture is made.
    let answer = "accepted";
    try {
      picture.href = "https://example.com/sun.png";
    } catch {
      answer = "refused: nothing is fetched from another host";
    }
    const check = new Text(`href = "https://example.com/sun.png" → ${answer}`, { fontSize: 28, color: MUTED }).moveTo([0, -3.1, 0]);
    stage.nextSection("Address");
    stage.play(fadeOut(alt), fadeIn(check), { runTime: 0.8, caption: "A new address is checked as the first one was." });
    stage.wait(0.6);
  },
};

/** The specimens of the area "files". */
export const files: readonly Specimen[] = [tips, labeled, outlines, pieces, svg, image];
