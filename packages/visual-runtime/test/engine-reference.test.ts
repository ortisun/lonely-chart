// The examples and the names of the reference of the engine, docs/reference/engine.md: each
// example gives what the page says, and each method the page lists exists.
import { beforeAll, describe, expect, test } from "vitest";
import * as engine from "../src/index.ts";
import {
  Axes,
  Circle,
  DEGREES,
  Graph,
  Group,
  MathTex,
  Sphere,
  Square,
  Stage,
  type TexRenderer,
  Text,
  ThreeDAxes,
  VMobject,
  circumscribe,
  create,
  formatNumber,
  indicate,
  mixPaint,
  moveCamera,
  rate,
  record,
  resolvePaint,
  token,
  transformMatchingTex,
} from "../src/index.ts";
import * as mathjax from "../src/tex/mathjax.ts";
import { createMathJaxRenderer } from "../src/tex/mathjax.ts";

/** The names of a list that the engine does not export. */
const missingOf = (names: readonly string[]): string[] => names.filter((name) => (engine as unknown as Record<string, unknown>)[name] === undefined);

/** The methods of a list that an object does not have. */
const lacking = (object: object, names: readonly string[]): string[] => names.filter((name) => typeof (object as Record<string, unknown>)[name] !== "function");

let tex: TexRenderer;

beforeAll(async () => {
  tex = await createMathJaxRenderer();
});

describe("the reference of the engine", () => {
  test("the example of the recording gives what the page says", () => {
    const timeline = record((stage) => {
      stage.play(create(new Square()), { caption: "A square is drawn." });
      stage.wait(0.5);
    });
    expect(timeline.durationMs).toBe(1500);
    expect(timeline.captionAt(1200)).toBe("A square is drawn.");
  });

  test("the examples of rate functions and paints give what the page says", () => {
    expect(rate.smooth(0.5)).toBeCloseTo(0.5, 12);
    expect(rate.thereAndBack(0.5)).toBeCloseTo(1, 12);
    expect(mixPaint("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(resolvePaint(token("canvas"), { canvas: "#f6f6f3" })).toBe("#f6f6f3");
  });

  test("every method the page lists exists", () => {
    const stage = Stage.prototype as unknown as Record<string, unknown>;
    for (const name of ["add", "remove", "play", "wait", "nextSection", "caption", "bringToFront", "sendToBack", "clear"]) {
      expect(typeof stage[name], `Stage.${name}`).toBe("function");
    }
    let stageSeen: Stage | null = null;
    const timeline = record((s) => {
      stageSeen = s;
      s.wait(0);
    });
    const seen = stageSeen as unknown as Record<string, unknown>;
    for (const name of ["camera", "background", "mobjects", "time"]) expect(name in seen, `Stage.${name}`).toBe(true);
    for (const name of ["durationMs", "steps", "sections", "captions", "frameAt", "seek", "stepAt", "captionAt", "reducedTime"]) {
      expect(name in timeline, `Timeline.${name}`).toBe(true);
    }
    const mobject = new Circle() as unknown as Record<string, unknown>;
    const methods = [
      "add", "addToBack", "remove", "getFamily", "copy", "become",
      "getCenter", "getTop", "getBottom", "getLeft", "getRight", "getCorner", "getCriticalPoint", "getWidth", "getHeight", "getDepth", "getX", "getY", "getZ", "getStart", "getEnd", "getBoundingBox",
      "shift", "moveTo", "center", "nextTo", "alignTo", "toEdge", "toCorner", "setX", "setY", "setZ",
      "scale", "rotate", "flip", "stretch", "setWidth", "setHeight", "matchWidth", "matchHeight", "applyFunction", "applyMatrix", "applyComplexFunction",
      "arrange", "arrangeInGrid", "setColor", "setOpacity", "fade", "setZIndex", "fixInFrame",
      "saveState", "restore", "generateTarget", "getValue", "setValue",
      "addUpdater", "removeUpdater", "clearUpdaters", "suspendUpdating", "resumeUpdating",
      "setPoints", "setPointsAsCorners", "setPointsSmoothly", "appendPoints", "addLineTo", "closePath", "pointFromProportion", "getArcLength", "reversePoints", "putStartAndEndOn", "setStyle", "setFill", "setStroke", "setDash", "matchStyle",
    ];
    for (const name of methods) expect(typeof mobject[name], `${name}`).toBe("function");
    expect(new Circle()).toBeInstanceOf(VMobject);
    expect(typeof (new Text("a") as unknown as Record<string, unknown>).setText).toBe("function");
    expect(new Group()).toBeDefined();
  });

  test("every function and constant the page names is exported", () => {
    const exported = engine as unknown as Record<string, unknown>;
    const names = [
      "create", "uncreate", "drawBorderThenFill", "write", "unwrite", "showIncreasingSubsets", "showSubmobjectsOneByOne", "addTextLetterByLetter", "removeTextLetterByLetter",
      "fadeIn", "fadeOut", "growFromPoint", "growFromCenter", "growFromEdge", "growArrow", "spinInFromNothing",
      "transform", "replacementTransform", "transformFromCopy", "clockwiseTransform", "counterclockwiseTransform", "fadeTransform", "moveToTarget", "restore", "applyFunction", "applyPointwiseFunction", "applyMatrix", "applyComplexFunction", "fadeToColor", "scaleInPlace", "shrinkToCenter",
      "rotate", "rotating", "moveAlongPath", "homotopy", "maintainPositionRelativeTo", "updateFromFunc", "updateFromAlphaFunc",
      "animationGroup", "laggedStart", "laggedStartMap", "succession", "animateWith",
      "Animation", "Transform", "ReplacementTransform", "Create", "DrawBorderThenFill", "ShowIncreasingSubsets", "AnimationGroup", "Succession", "FadeTransform",
      "SECONDS_PER_CHARACTER", "DEFAULT_DOT_RADIUS", "DEFAULT_TIP_LENGTH", "DEFAULT_STROKE_WIDTH", "DEFAULT_FONT_SIZE",
      "BLUE", "ORANGE", "TEAL", "VERMILION", "PURPLE", "SKY", "YELLOW", "GRAY", "FOREGROUND", "BACKGROUND", "MUTED", "ACCENT", "tokenOf",
      "ORIGIN", "UP", "DOWN", "LEFT", "RIGHT", "OUT", "IN", "UL", "UR", "DL", "DR", "PI", "TAU", "DEGREES", "FRAME_HEIGHT", "FRAME_WIDTH",
      "SMALL_BUFF", "MED_SMALL_BUFF", "MED_LARGE_BUFF", "LARGE_BUFF", "vec", "bezier", "svgPathData", "parseSvgPath", "MAX_SVG_COMMANDS",
      "CameraFrame", "flatProjection", "VIEW_WIDTH", "VIEW_HEIGHT", "TracedPath", "Paragraph", "VGroup",
    ];
    const missing = names.filter((name) => exported[name] === undefined);
    expect(missing).toEqual([]);
    const rates = rate as unknown as Record<string, unknown>;
    const rateNames = ["linear", "smooth", "smoothstep", "smootherstep", "rushInto", "rushFrom", "slowInto", "doubleSmooth", "thereAndBack", "lingering", "thereAndBackWithPause", "runningStart", "notQuiteThere", "wiggle", "squish", "exponentialDecay", "reversed", "easeInOutCubic", "easeOutBounce"];
    expect(rateNames.filter((name) => typeof rates[name] !== "function")).toEqual([]);
  });

  test("the defaults the page states are the defaults", () => {
    expect(engine.DEFAULT_DOT_RADIUS).toBe(0.08);
    expect(engine.DEFAULT_TIP_LENGTH).toBe(0.35);
    expect(engine.DEFAULT_STROKE_WIDTH).toBe(4);
    expect(engine.DEFAULT_FONT_SIZE).toBe(48);
    expect(engine.SECONDS_PER_CHARACTER).toBe(0.06);
    expect(engine.FRAME_HEIGHT).toBe(8);
    expect(engine.FRAME_WIDTH).toBeCloseTo(14.22, 2);
    expect([engine.SMALL_BUFF, engine.MED_SMALL_BUFF, engine.MED_LARGE_BUFF, engine.LARGE_BUFF]).toEqual([0.1, 0.25, 0.5, 1]);
    expect(engine.MAX_SVG_COMMANDS).toBe(100_000);
  });
});

describe("the reference of the coordinates and plots", () => {
  test("every name the page lists is exported", () => {
    expect(
      missingOf([
        "ValueTracker", "ComplexValueTracker", "formatNumber", "MINUS_SIGN", "DecimalNumber", "Integer", "Variable",
        "ParametricFunction", "FunctionGraph", "ImplicitFunction", "smoothPath", "MAX_CURVE_SAMPLES",
        "NumberLine", "UnitInterval", "AXIS_FONT_SIZE", "MAX_TICKS", "decimalPlacesOf", "Axes", "LineGraph", "SecantSlopeGroup", "MAX_RIEMANN_RECTANGLES",
        "ThreeDAxes", "NumberPlane", "ComplexPlane", "PolarPlane", "BarChart", "CATEGORICAL_PAINTS",
        "ArrowVectorField", "StreamLines", "StreamLine", "seededRandom", "MAX_FIELD_SAMPLES",
        "changingDecimal", "ChangingDecimal", "changeDecimalToValue", "streamLinesFlow", "StreamLinesFlow", "MIN_FLOW_PERIOD",
      ]),
    ).toEqual([]);
    expect(lacking(new engine.ComplexValueTracker(), ["getValue", "setValue", "incrementValue", "getComplex", "setComplex", "incrementComplex"])).toEqual([]);
    expect(lacking(new engine.NumberLine(), ["n2p", "numberToPoint", "p2n", "pointToNumber", "numberToProportion", "proportionToNumber", "getScale", "getOriginValue", "getLength", "getUnitVector", "getUnitSize", "getTickRange", "getTickStep", "getTick", "getNumberMobject", "addNumbers", "addLabels"])).toEqual([]);
    const axesMethods = [
      "c2p", "coordsToPoint", "p2c", "pointToCoords", "pr2pt", "polarToPoint", "pt2pr", "pointToPolar", "getAxes", "getAxis", "getXAxis", "getYAxis", "getXUnitSize", "getYUnitSize", "getOrigin",
      "getXAxisLabel", "getYAxisLabel", "getAxisLabels", "addCoordinates", "getCoordinateLabels", "getGraphLabel", "getTLabel",
      "plot", "plotParametricCurve", "plotPolarGraph", "plotImplicitCurve", "plotLineGraph", "plotDerivativeGraph", "plotAntiderivativeGraph",
      "i2gp", "inputToGraphPoint", "i2gc", "inputToGraphCoords", "slopeOfTangent", "angleOfTangent", "getVerticalLine", "getHorizontalLine", "getLinesToPoint", "getVerticalLinesToGraph",
      "getArea", "getRiemannRectangles", "getSecantSlopeGroup",
    ];
    expect(lacking(new Axes(), axesMethods)).toEqual([]);
    expect(lacking(new ThreeDAxes(), ["getZAxis", "getZAxisLabel"])).toEqual([]);
    expect(lacking(new engine.NumberPlane(), ["getVector", "prepareForNonlinearTransform"])).toEqual([]);
    expect(lacking(new engine.PolarPlane(), ["getAzimuthLabelText", "getRadianLabel", "addCoordinates", "getVector", "prepareForNonlinearTransform"])).toEqual([]);
    expect(lacking(new engine.BarChart([1, 2]), ["changeBarValues", "getBarLabels"])).toEqual([]);
    expect(lacking(new engine.ParametricFunction((t) => [t, 0, 0]), ["getFunction", "getPointFromFunction"])).toEqual([]);
    expect(lacking(new engine.ArrowVectorField(([x, y]) => [-y, x, 0], { xRange: [-1, 1, 1], yRange: [-1, 1, 1] }), ["getVector", "fitToCoordinateSystem"])).toEqual([]);
  });

  test("the example gives what the page says", () => {
    const axes = new Axes({ xRange: [-3, 3, 1], yRange: [-1, 9, 1], xLength: 6, yLength: 5 });
    const point = axes.c2p(2, 4);
    point.forEach((value, at) => expect(value).toBeCloseTo([2, 0, 0][at] as number, 9));
    const parabola = axes.plot((x) => x * x);
    axes.i2gp(2, parabola).forEach((value, at) => expect(value).toBeCloseTo([2, 0, 0][at] as number, 9));
    axes.p2c([2, 0, 0]).forEach((value, at) => expect(value).toBeCloseTo([2, 4][at] as number, 9));
    expect(formatNumber(-1234.5, { numDecimalPlaces: 1 })).toBe("−1,234.5");
  });

  test("the defaults the page states are the defaults", () => {
    const line = new engine.NumberLine();
    expect([line.xMin, line.xMax, line.xStep]).toEqual([-7, 7, 1]);
    expect(line.getLength()).toBeCloseTo(14, 9);
    expect([line.tickSize, line.fontSize, line.lineToNumberBuff, line.base, line.scaling]).toEqual([0.1, 36, 0.25, 10, "linear"]);
    const axes = new Axes();
    expect([axes.xAxis.xMin, axes.xAxis.xMax, axes.xAxis.xStep, axes.yAxis.xMin, axes.yAxis.xMax, axes.yAxis.xStep]).toEqual([-7, 7, 1, -4, 4, 1]);
    expect(axes.xAxis.getLength()).toBeCloseTo(12, 9);
    expect(axes.yAxis.getLength()).toBeCloseTo(6, 9);
    const solid = new ThreeDAxes();
    expect([solid.xAxis.xMin, solid.xAxis.xMax, solid.yAxis.xMin, solid.yAxis.xMax, solid.zAxis.xMin, solid.zAxis.xMax]).toEqual([-6, 6, -5, 5, -4, 4]);
    expect(solid.xAxis.getLength()).toBeCloseTo(10.5, 9);
    expect(solid.zAxis.getLength()).toBeCloseTo(6.5, 9);
    const unit = new engine.UnitInterval();
    expect([unit.xMin, unit.xMax, unit.xStep]).toEqual([0, 1, 0.1]);
    expect(unit.getLength()).toBeCloseTo(10, 9);
    const polar = new engine.PolarPlane();
    expect([polar.radiusMax, polar.azimuthStep, polar.azimuthUnits, polar.azimuthDirection, polar.azimuthLabelFontSize]).toEqual([4, 20, "PI radians", "CCW", 24]);
    expect(new engine.NumberPlane().fadedLineRatio).toBe(1);
    const number = new engine.DecimalNumber(1);
    expect([number.numDecimalPlaces, number.includeSign, number.groupWithCommas, number.showEllipsis, number.unit]).toEqual([2, false, true, false, ""]);
    expect(engine.MINUS_SIGN).toBe("−");
    expect(new engine.ValueTracker().getValue()).toBe(0);
    const curve = new engine.ParametricFunction((t) => [t, 0, 0]);
    expect([curve.tMin, curve.tMax, curve.tStep]).toEqual([0, 1, 0.01]);
    expect(engine.CATEGORICAL_PAINTS).toEqual([engine.BLUE, engine.ORANGE, engine.TEAL, engine.VERMILION, engine.PURPLE, engine.SKY, engine.YELLOW, engine.GRAY]);
    expect([engine.AXIS_FONT_SIZE, engine.MAX_TICKS, engine.MAX_CURVE_SAMPLES, engine.MAX_RIEMANN_RECTANGLES, engine.MAX_FIELD_SAMPLES]).toEqual([36, 1000, 100_000, 10_000, 10_000]);
    expect(engine.MIN_FLOW_PERIOD).toBeCloseTo(1 / 3, 12);
    expect(engine.decimalPlacesOf(0.25)).toBe(2);
  });
});

describe("the reference of TeX, braces, matrices and tables", () => {
  test("every name the page lists is exported", () => {
    expect(
      missingOf([
        "renderTex", "estimateText", "SingleStringMathTex", "MathTex", "Tex", "Title", "BulletedList", "TexGlyph", "TexPart",
        "Brace", "BraceBetweenPoints", "BraceLabel", "BraceText", "braceOutline",
        "Matrix", "IntegerMatrix", "DecimalMatrix", "MobjectMatrix", "bracketOutline",
        "Table", "IntegerTable", "DecimalTable", "MathTable", "MobjectTable",
        "transformMatchingTex", "transformMatchingShapes", "transformMatchingStrings", "TransformMatching", "shapeKey",
      ]),
    ).toEqual([]);
    const subpath = mathjax as unknown as Record<string, unknown>;
    expect(["createMathJaxRenderer", "DEFAULT_FONT_FILES", "MAX_TEX_LENGTH"].filter((name) => subpath[name] === undefined)).toEqual([]);
    const proto = (made: { prototype: object }): object => made.prototype;
    expect(lacking(proto(MathTex), ["getParts", "getGlyphs", "getPartsByTex", "getPartByTex", "setColorByTex", "setColorByTexToColorMap", "indexOfPart", "indexOfPartByTex"])).toEqual([]);
    expect(lacking(proto(engine.BulletedList), ["getItems", "getPartByTex", "fadeAllBut"])).toEqual([]);
    expect(lacking(new engine.Brace(new Square()), ["getTip", "getDirection", "putAtTip", "getText", "getTex"])).toEqual([]);
    expect(lacking(new engine.BraceText(new Square(), "side"), ["creationAnim", "shiftBrace", "changeLabel", "changeBraceLabel"])).toEqual([]);
    expect(lacking(new engine.Matrix([[1, 2], [3, 4]]), ["getMobMatrix", "getEntries", "getRows", "getColumns", "getBrackets", "setColumnColors", "setRowColors"])).toEqual([]);
    const tableMethods = ["getMobTable", "getRows", "getColumns", "getEntries", "getEntriesWithoutLabels", "getRowLabels", "getColLabels", "getLabels", "getHorizontalLines", "getVerticalLines", "getCell", "getHighlightedCell", "addHighlightedCell", "setColumnColors", "setRowColors", "create"];
    expect(lacking(new engine.Table([["1", "2"]]), tableMethods)).toEqual([]);
  });

  test("the example gives what the page says", () => {
    let parts = 0;
    const timeline = record(
      (stage) => {
        const before = new MathTex("x", "+", "2", "=", "5");
        const after = new MathTex("x", "=", "5", "-", "2");
        parts = before.getParts().length;
        stage.add(before);
        stage.play(transformMatchingTex(before, after));
      },
      { tex },
    );
    expect(parts).toBe(5);
    expect(timeline.durationMs).toBe(1000);
  });

  test("the defaults the page states are the defaults", () => {
    expect(mathjax.MAX_TEX_LENGTH).toBe(10_000);
    expect(mathjax.DEFAULT_FONT_FILES).toEqual(["calligraphic", "double-struck", "fraktur", "script", "math", "symbols", "arrows", "marrows", "accents", "shapes", "mshapes", "variants"]);
    let fontSize = 0;
    record(() => {
      fontSize = new MathTex("x").fontSize;
    }, { tex });
    expect(fontSize).toBe(48);
    const table = new engine.Table([["1", "2"]]);
    expect([table.hBuff, table.vBuff]).toEqual([1.3, 0.8]);
    // The tip of a brace is 0.2 below its ends, and the brace is 0.2 below the object.
    const square = new Square({ sideLength: 2 });
    const brace = new engine.Brace(square);
    expect(brace.getTip()[1]).toBeCloseTo(-1 - 0.2 - 0.2, 1);
    expect(new engine.DecimalMatrix([[1.25]]).getEntries().submobjects[0]).toMatchObject({ numDecimalPlaces: 1 });
  });
});

describe("the reference of solids and the camera in space", () => {
  test("every name the page lists is exported", () => {
    expect(
      missingOf([
        "checkOrientation", "LIGHT_SOURCE", "beginAmbientCameraRotation", "stopAmbientCameraRotation", "begin3dIllusionCameraRotation", "stop3dIllusionCameraRotation", "fixInOrientation", "unfixInOrientation", "moveCamera",
        "Surface", "Sphere", "Dot3D", "Cone", "Cylinder", "Torus", "Prism", "Cube", "ThreeDVMobject", "Line3D", "Arrow3D", "MAX_SURFACE_FACES",
        "Polyhedron", "Tetrahedron", "Octahedron", "Icosahedron", "Dodecahedron",
      ]),
    ).toEqual([]);
    expect(lacking(new engine.CameraFrame(), ["setOrientation", "getOrientation", "isSolid", "autoZoom"])).toEqual([]);
    expect(lacking(new Sphere(), ["getFaces", "setFillByCheckerboard", "setFillByValue"])).toEqual([]);
    expect(lacking(new engine.Cone(), ["getStart", "getEnd", "getDirection", "setDirection"])).toEqual([]);
    expect(lacking(new engine.Cylinder(), ["getDirection", "setDirection"])).toEqual([]);
    expect(lacking(new engine.ThreeDVMobject(), ["getUnitNormal", "getFaceCenter"])).toEqual([]);
    expect(lacking(engine.Line3D, ["parallelTo", "perpendicularTo"])).toEqual([]);
    expect(lacking(new engine.Tetrahedron(), ["getEdges"])).toEqual([]);
  });

  test("the example gives what the page says", () => {
    const timeline = record((stage) => {
      stage.camera.setOrientation({ phi: 70 * DEGREES, theta: -45 * DEGREES });
      stage.add(new ThreeDAxes(), new Sphere({ radius: 1.5 }));
      stage.play(moveCamera(stage.camera, { theta: 45 * DEGREES }, { runTime: 2 }));
    });
    expect(timeline.durationMs).toBe(2000);
    expect(new Sphere().radius).toBe(1);
  });

  test("the defaults the page states are the defaults", () => {
    expect(new engine.CameraFrame().getOrientation()).toEqual({ phi: 0, theta: -Math.PI / 2, gamma: 0, zoom: 1, focalDistance: 20 });
    expect(engine.LIGHT_SOURCE).toEqual([-7, -9, 10]);
    expect(engine.MAX_SURFACE_FACES).toBe(40_000);
    const sphere = new Sphere();
    expect([sphere.radius, sphere.resolution, sphere.uRange, sphere.vRange]).toEqual([1, [24, 12], [0, engine.TAU], [0, engine.PI]]);
    const surface = new engine.Surface((u, v) => [u, v, 0]);
    expect([surface.uRange, surface.vRange, surface.resolution]).toEqual([[0, 1], [0, 1], [32, 32]]);
    expect(new engine.Dot3D().resolution).toEqual([8, 8]);
    expect(new engine.Dot3D().radius).toBe(0.08);
    expect(new engine.Torus().resolution).toEqual([24, 24]);
    expect(new engine.Cylinder().resolution).toEqual([24, 24]);
    expect(new engine.Cone().resolution).toEqual([1, 32]);
    expect(new engine.Cylinder().getHeight()).toBeCloseTo(2, 6);
    const prism = new engine.Prism();
    expect([prism.getWidth(), prism.getHeight(), prism.getDepth()].map((size) => Math.round(size * 1e6) / 1e6)).toEqual([3, 2, 1]);
    expect(new engine.Cube().getWidth()).toBeCloseTo(2, 9);
  });
});

describe("the reference of indication, graphs and files", () => {
  test("every name the page lists is exported", () => {
    expect(
      missingOf([
        "indicate", "flash", "focusOn", "circumscribe", "flashAround", "flashUnder", "showPassingFlash", "ShowPassingFlash", "showPassingFlashWithThinningStrokeWidth",
        "wiggle", "applyWave", "blink", "broadcast", "MAX_FLASHES_PER_SECOND", "swap", "cyclicReplace", "fadeTransformPieces", "spiralIn",
        "Graph", "DiGraph", "computeLayout", "completeGraph", "cycleGraph", "pathGraph", "gridGraph", "balancedTree",
        "SvgMobject", "SvgPath", "MAX_SVG_BYTES", "MAX_SVG_ELEMENTS", "MAX_SVG_DEPTH", "ImageMobject", "imageAddress", "MAX_IMAGE_ADDRESS",
        "LabeledDot", "AnnotationDot", "BoxedLabel", "LabeledLine", "LabeledArrow",
        "ArrowTip", "arrowTriangleFilledTip", "arrowTriangleTip", "arrowCircleFilledTip", "arrowCircleTip", "arrowSquareFilledTip", "arrowSquareTip", "stealthTip", "setArrowTip", "unitTipPoints", "placeTipPoints",
        "Polygram", "Cutout", "ConvexHull", "ArcPolygon", "CurvesAsSubmobjects", "VDict",
      ]),
    ).toEqual([]);
    const graph = new Graph([1, 2], [[1, 2]]);
    expect(lacking(graph, ["vertex", "edge", "hasVertex", "hasEdge", "addVertices", "removeVertices", "addEdges", "removeEdges", "changeLayout", "updateEdges"])).toEqual([]);
    expect(["vertices", "edges"].every((name) => name in graph)).toBe(true);
    expect(lacking(engine.stealthTip(), ["getTipPoint", "getBase", "getVector", "getTipAngle", "getLength"])).toEqual([]);
    expect(lacking(new engine.Polygram([[[0, 0, 0], [1, 0, 0], [0, 1, 0]]]), ["getVertices", "getVertexGroups"])).toEqual([]);
    expect(lacking(new engine.VDict(), ["get", "has", "addKeyValuePair", "removeKey"])).toEqual([]);
  });

  test("the example gives what the page says", () => {
    let edges = 0;
    const timeline = record((stage) => {
      const graph = new Graph([1, 2, 3], [[1, 2], [2, 3]], { layout: "circular", labels: true });
      edges = graph.edges.length;
      stage.add(graph);
      stage.play(indicate(graph.vertex(1)));
      stage.play(circumscribe(graph));
    });
    expect(edges).toBe(2);
    expect(timeline.durationMs).toBe(2000);
  });

  test("the defaults the page states are the defaults", () => {
    expect([engine.MAX_FLASHES_PER_SECOND, engine.MAX_SVG_BYTES, engine.MAX_SVG_ELEMENTS, engine.MAX_SVG_DEPTH, engine.MAX_IMAGE_ADDRESS]).toEqual([3, 1024 * 1024, 10_000, 64, 8 * 1024 * 1024]);
    expect(engine.arrowTriangleFilledTip().getLength()).toBeCloseTo(engine.DEFAULT_TIP_LENGTH, 9);
    expect(engine.stealthTip().getLength()).toBeCloseTo(engine.DEFAULT_TIP_LENGTH / 2, 9);
    expect(new engine.SvgPath("M0 0 L1 1").getHeight()).toBeCloseTo(2, 9);
    expect(new engine.AnnotationDot().getWidth()).toBeCloseTo(2 * engine.DEFAULT_DOT_RADIUS * 1.3, 2);
    const durations = record((stage) => {
      const square = new Square();
      stage.add(square);
      stage.play(engine.focusOn(square));
      stage.play(engine.wiggle(square));
      stage.play(engine.applyWave(square));
      stage.play(engine.broadcast(new Circle()));
      stage.play(engine.blink(square));
    }).steps.map((step) => step.durationMs);
    expect(durations).toEqual([2000, 2000, 2000, 3000, 1500]);
  });
});
