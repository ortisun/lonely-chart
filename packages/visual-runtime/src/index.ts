// The visual runtime: from a plan, a position in a story and a time, the frame to draw. It
// holds no clock: the player owns the one clock and asks for frames (the architecture,
// rule 3).
export { clamp01, ease, lerp } from "./easing.ts";
export { DEFAULT_SIZE, type Frame, type Label, type NodeFrame, compose, frameAt } from "./frame.ts";
export {
  type EntityDetails,
  type Exploration,
  type RelatedEntity,
  type ViewChoice,
  detailsOf,
  drillTo,
  exploreFrame,
  exploreState,
  explorable,
  startExploring,
  storyView,
  viewTitle,
  viewsOf,
} from "./explore.ts";
export { type CanvasObject, type Direction, describeObject, nearest, objectsAt, objectsIn } from "./navigation.ts";
export { type Outline, outlineAt } from "./outline.ts";
export {
  DEFAULT_VIEW_SIZE,
  PLAN_VERSION,
  PlanIndex,
  PlanVersionError,
  type Point,
  type Rect,
  keyOf,
} from "./plan.ts";
export {
  type Position,
  SPOTLIGHT_DIM,
  type StateOptions,
  type WorldState,
  initialState,
  progressOf,
  stateAt,
} from "./state.ts";
export { onlyNext, pathTo, sceneTitle } from "./story.ts";

// The animation engine: objects with points, animations and timelines, after Manim. A
// timeline gives frames of marks, drawn by the same renderer as the frames of a story.
export { Animation, type AnimationBuilder, type AnimationOptions, type StageLike, toAnimation } from "./animation/animation.ts";
export { AnimationGroup, Succession, animationGroup, laggedStart, laggedStartMap, succession } from "./animation/composition.ts";
export {
  Create,
  DrawBorderThenFill,
  SECONDS_PER_CHARACTER,
  ShowIncreasingSubsets,
  addTextLetterByLetter,
  create,
  drawBorderThenFill,
  removeTextLetterByLetter,
  showIncreasingSubsets,
  showSubmobjectsOneByOne,
  uncreate,
  unwrite,
  write,
} from "./animation/creation.ts";
export {
  type FadeOptions,
  type RotateOptions,
  fadeIn,
  fadeOut,
  growArrow,
  growFromCenter,
  growFromEdge,
  growFromPoint,
  homotopy,
  maintainPositionRelativeTo,
  moveAlongPath,
  rotate,
  rotating,
  spinInFromNothing,
  updateFromAlphaFunc,
  updateFromFunc,
} from "./animation/fading.ts";
export {
  FadeTransform,
  ReplacementTransform,
  Transform,
  type TransformOptions,
  animateWith,
  applyComplexFunction,
  applyFunction,
  applyMatrix,
  applyPointwiseFunction,
  clockwiseTransform,
  counterclockwiseTransform,
  fadeToColor,
  fadeTransform,
  moveToTarget,
  pathAlongArc,
  replacementTransform,
  restore,
  scaleInPlace,
  shrinkToCenter,
  transform,
  transformFromCopy,
} from "./animation/transform.ts";
export { type FontSpec, type TextMeasure, estimateText } from "./environment.ts";
export type { Affine, ImageMark, Mark, PathMark, Projection, TextMark } from "./marks.ts";
export * as bezier from "./math/bezier.ts";
export { MAX_SVG_COMMANDS, PathBuilder, type Points, parseSvgPath, svgPathData } from "./math/bezier.ts";
export * as rate from "./math/rate.ts";
export type { RateFunction } from "./math/rate.ts";
export * as vec from "./math/vec.ts";
export {
  DEGREES,
  DL,
  DOWN,
  DR,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  IN,
  LARGE_BUFF,
  LEFT,
  MED_LARGE_BUFF,
  MED_SMALL_BUFF,
  type Matrix3,
  ORIGIN,
  OUT,
  PI,
  RIGHT,
  SMALL_BUFF,
  TAU,
  UL,
  UP,
  UR,
  type Vec3,
  matrix3,
} from "./math/vec.ts";
export {
  Angle,
  Annulus,
  AnnularSector,
  Arc,
  ArcBetweenPoints,
  type ArcOptions,
  Arrow,
  type ArrowOptions,
  BackgroundRectangle,
  Circle,
  Cross,
  CubicBezier,
  CurvedArrow,
  DEFAULT_DOT_RADIUS,
  DEFAULT_TIP_LENGTH,
  DashedLine,
  Dot,
  DoubleArrow,
  Elbow,
  Ellipse,
  FullScreenRectangle,
  Line,
  type LineOptions,
  Polygon,
  Rectangle,
  RegularPolygon,
  RightAngle,
  RoundedRectangle,
  ScreenRectangle,
  Sector,
  Square,
  Star,
  SurroundingRectangle,
  TangentLine,
  Triangle,
  Underline,
  Vector,
} from "./mobject/geometry.ts";
export { type AboutOptions, type Animate, type Clock, type Frozen, Group, Mobject, type PathFunction, type Updater } from "./mobject/mobject.ts";
export { DEFAULT_FONT_SIZE, Paragraph, Text, type TextOptions } from "./mobject/text.ts";
export { DEFAULT_STROKE_WIDTH, type StyleOptions, VGroup, VMobject, boundaryPoint, pointOf } from "./mobject/vmobject.ts";
export {
  ACCENT,
  BACKGROUND,
  BLUE,
  FOREGROUND,
  GRAY,
  MUTED,
  ORANGE,
  PURPLE,
  type Paint,
  SKY,
  TEAL,
  VERMILION,
  YELLOW,
  mixPaint,
  resolvePaint,
  token,
  tokenOf,
} from "./paint.ts";
export { CameraFrame, type Orientation, VIEW_HEIGHT, VIEW_WIDTH, flatProjection } from "./timeline/camera.ts";
export {
  type Caption,
  type PlayOptions,
  type RecordOptions,
  type Section,
  Stage,
  type Step,
  type Traced,
  Timeline,
  type TimelineFrameOptions,
  record,
} from "./timeline/stage.ts";
export { TRACE_SAMPLES_PER_SECOND, TracedPath } from "./mobject/traced.ts";
