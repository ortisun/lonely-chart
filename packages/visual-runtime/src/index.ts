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
