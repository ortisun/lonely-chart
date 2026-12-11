// The examples and the names of the reference of the engine, docs/reference/engine.md: each
// example gives what the page says, and each method the page lists exists.
import { describe, expect, test } from "vitest";
import * as engine from "../src/index.ts";
import { Circle, Group, Square, Stage, Text, VMobject, create, mixPaint, rate, record, resolvePaint, token } from "../src/index.ts";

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
