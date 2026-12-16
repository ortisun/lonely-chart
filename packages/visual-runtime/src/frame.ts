import type { Appearance, Badge, Drawing, Mark as ProductMark, PropertyValue } from "@lonely-chart/contracts";

import { lerp } from "./easing.ts";
import { bound, holdsBinding, signalReader } from "./expression.ts";
import {
  CALLOUT_MARGIN,
  CALLOUT_PADDING,
  CAPTION_SIZE,
  type Placement,
  compound,
  grow,
  hookMarks,
  imageMark,
  regionMark,
  hookOf,
  placeRect,
  placing,
  rectOf,
  toShape,
  within,
  zoomRect,
} from "./hooks.ts";
import type { Mark } from "./marks.ts";
import { documentPaint, type Paint } from "./paint.ts";
import { type PlanIndex, type Point, type Rect, appearanceAt, appearanceSize, keyOf, number, point, text } from "./plan.ts";
import { type Box, type Side, crosses, isSide, outline, routeAround, shortened, sideMiddle, throughBends } from "./route.ts";
import {
  type Position,
  type StateOptions,
  type TransitionState,
  type WorldState,
  lerpRect,
  stateAt,
  wholeView,
} from "./state.ts";

/** The size of an appearance that names none, in scene units. */
export const DEFAULT_SIZE: Point = [200, 80];

/**
 * How far the frame of a group stands from its members, in scene units. A token of the theme
 * may take its place once themes carry the spacing of the canvas (design 6, question 3).
 */
export const FRAME_PADDING = 20;

/** One line of text of a node, with its own opacity so that two states can crossfade. */
export interface Label {
  readonly text: string;
  readonly opacity: number;
}

/**
 * How the line of a connector, of a `line` shape or of a box is drawn: solid; dashed, as the
 * `line` of a canvas or a reply or a dotted edge of a Mermaid file asks; dotted, as the `line`
 * of a canvas or a line of a drawing whose dashes are dots asks; or thick, as a thick edge of a
 * Mermaid file (designs 23 and 30).
 */
export type LineStyle = "solid" | "dashed" | "dotted" | "thick";

/** How the outline of a box of a BPMN view is drawn (design 30, contract 2). */
export type BorderStyle = "thin" | "thick" | "double" | "dashed" | "dotted" | "dashed-double";

/** The outlines a box may have, in the words of the plan. */
export const BORDER_STYLES: readonly BorderStyle[] = ["thin", "thick", "double", "dashed", "dotted", "dashed-double"];

/**
 * What an end of a connector is drawn with (designs 23 and 30), as the `head` and `tail` of a
 * canvas name them: the ends of a Mermaid file, `arrow`, `open` and `cross`, the arrowheads of
 * the style panel, and the ends a drawing adds, each filled or hollow where it has both forms.
 */
export type HeadStyle =
  | "arrow"
  | "open"
  | "triangle"
  | "triangle-outline"
  | "hollow-triangle"
  | "bar"
  | "slash"
  | "circle"
  | "circle-outline"
  | "hollow-circle"
  | "diamond"
  | "diamond-outline"
  | "hollow-diamond"
  | "crowfoot-one"
  | "crowfoot-many"
  | "crowfoot-one-or-many"
  | "cross"
  | "none";

/**
 * Every {@link HeadStyle}. The style panel offers the first fourteen, in this order; the
 * hollow ends and the slash are the words a drawing of Draw.io or Excalidraw gives (design 30).
 */
export const HEAD_STYLES: readonly HeadStyle[] = [
  "none",
  "arrow",
  "open",
  "triangle",
  "triangle-outline",
  "bar",
  "circle",
  "circle-outline",
  "diamond",
  "diamond-outline",
  "crowfoot-one",
  "crowfoot-many",
  "crowfoot-one-or-many",
  "cross",
  "hollow-triangle",
  "hollow-diamond",
  "hollow-circle",
  "slash",
];

/** One thing to draw. Its key stays the same from frame to frame while it is on screen. */
export interface NodeFrame {
  readonly key: string;
  /**
   * A `frame` is the rectangle drawn around the members of a group, or a container of a
   * drawing. `rounded`, `diamond` and `note` are boxes of a Mermaid file (design 23), and
   * `cylinder` a store of a drawing (design 30).
   */
  readonly shape:
    | "rectangle"
    | "rounded"
    | "ellipse"
    | "diamond"
    | "note"
    | "cylinder"
    | "circle"
    | "page"
    | "bracket"
    | "text"
    | "line"
    | "connector"
    | "frame"
    | "asset";
  /** The corner of the node, in scene units. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** For a line or a connector, the points it passes through, in scene units. */
  readonly points: readonly Point[];
  /**
   * For a connector whose appearance writes `via`, its bends in scene units, each also a point
   * of {@link NodeFrame.points}, so that an editor draws a handle on each.
   */
  readonly bends?: readonly Point[];
  /** Degrees, clockwise. */
  readonly rotate: number;
  readonly labels: readonly Label[];
  /** From 0 to 1: how far it is revealed and faded. A node at 0 is not drawn. */
  readonly opacity: number;
  /**
   * From 0 to 1: the `opacity` its canvas writes, in percent there, which the renderer
   * multiplies with {@link NodeFrame.opacity}. Kept apart, so a thing drawn at 0 is still on
   * the canvas and can be selected, as in Excalidraw. Absent at 100.
   */
  readonly alpha?: number;
  /**
   * The corners of a rectangle or a diamond of a canvas: a diamond of a canvas is `round`
   * unless it writes `edges: sharp`, and a rectangle is round when this is absent. Absent for
   * a box of a Mermaid file, which keeps its own corners, a diamond's sharp.
   */
  readonly edges?: "sharp" | "round";
  /** The fill of a box of a canvas drawn as lines, one way or both ways; absent for a plain color. */
  readonly hatch?: "hachure" | "cross-hatch";
  /** How far the lines of a box or a connector of a canvas stray, as a hand draws them; absent when they are clean. */
  readonly hand?: "artist" | "cartoonist";
  /** The family of the words, handwriting or letters of one width; absent for the theme's text. */
  readonly font?: "hand" | "code";
  /**
   * From 0 to 1: how far a spotlight that does not name it dims it. The renderer takes
   * `SPOTLIGHT_DIM` of the shape's opacity at 1, and draws the label in the muted color of
   * the theme, so that a dimmed label stays readable.
   */
  readonly dimmed: number;
  /** True when a spotlight or a reduced transition points at it. */
  readonly focus: boolean;
  /** A fill, a stroke and a stroke width the document wrote, or null for the theme's. */
  readonly fill: string | null;
  readonly stroke: string | null;
  readonly strokeWidth: number | null;
  /** How its line is drawn, for a connector, a line or a box of a canvas; solid when absent. */
  readonly line?: LineStyle;
  /** The size of its words in scene units, when its canvas writes `font-size`; the renderer fits them to the box when absent. */
  readonly fontSize?: number;
  /** For a connector or a line, what its end is drawn with; an arrow for a connector and nothing for a line when absent. */
  readonly head?: HeadStyle;
  /** For a connector or a line, what its start is drawn with; nothing when absent. */
  readonly tail?: HeadStyle;
  /** Where the words of a box stand across it; in its middle when absent. */
  readonly textAlign?: "left" | "center" | "right";
  /** Where the words of a box stand up and down; in its middle when absent, under a drawing of an asset. */
  readonly verticalAlign?: "top" | "middle" | "bottom";
  /** True for an edge or a message of a Mermaid file or a line of a drawing, whose label stands where its file places it. */
  readonly link?: boolean;
  /**
   * For a connector of a drawing, the middle of its label, where the drawing puts it, in
   * scene units; absent when the label stands over the middle of the line.
   */
  readonly labelAt?: Point;
  /** For a container of a drawing, true: its label stands at its top, over what it holds. */
  readonly titled?: boolean;
  /**
   * For a frame of a BPMN view, where its title stands: `left`, along its left side, as a
   * pool or a lane writes it, or `top`, at the size of the diagram's other labels. Absent for
   * a frame of another drawing, titled at its top.
   */
  readonly titleSide?: "left" | "top";
  /**
   * For a box whose notation gives its outline a meaning, as BPMN does: a start event is
   * `thin`, an end event `thick`, an intermediate event `double` (design 30). Absent for the
   * theme's outline.
   */
  readonly border?: BorderStyle;
  /** The markers of BPMN the box carries, such as `message-catch` or `user-task`. */
  readonly markers?: readonly string[];
  /**
   * For a `rounded` box of a drawing, the radius of its corners as a share of its shorter
   * side, as the drawing's tool rounds it; absent for a rounded box of a Mermaid file, which
   * is a pill. For a `rectangle` of a BPMN view, 0: square corners.
   */
  readonly rounding?: number;
  /**
   * For a box of a drawing, true: its label keeps its lines and wraps to its width, as the
   * drawing's tool draws it, rather than shrinking to one line.
   */
  readonly wrap?: boolean;
  /** For a participant of a sequence diagram, the length of its dashed lifeline under it. */
  readonly lifeline?: number;
  /**
   * For a node of another view drawn into this one, in a callout or during a dive or a rise
   * (design 30): every place and size of the node is in its own view, and the renderer
   * scales it by the first number from the origin and moves it by the other two.
   */
  readonly place?: Placement;
  /** True for a part of a Mermaid file that no appearance of the document names: always shown. */
  readonly backdrop?: boolean;
  /**
   * For an `asset`, its name as the document writes it, and its drawing, which the renderer
   * fits into the box with its proportions kept (decision record 35).
   */
  readonly asset?: string;
  readonly drawing?: Drawing;
  /**
   * For the mark of a product, its owner and its color, which the renderer draws as written
   * and never in the theme's color (decision record 38).
   */
  readonly productMark?: ProductMark;
  /**
   * For a badge, the product's name and its color, which the renderer draws in the frame of
   * the drawing, a rounded box of the color with the name in black or white (decision record 41).
   */
  readonly badge?: Badge;
  /**
   * True for a node that the moment has not revealed, or has faded out, drawn faint by an
   * editor that asked {@link FrameOptions.ghost} for it, so that it can still be selected.
   */
  readonly ghost?: boolean;
}

/** How {@link frameAt} composes a frame. */
export interface FrameOptions extends StateOptions {
  /**
   * The opacity at which a node of the view that the moment does not show is drawn, marked
   * {@link NodeFrame.ghost}; such a node is left out when absent, as the player leaves it.
   * The studio asks for it, so that a box revealed in a later scene can be seen, selected,
   * moved, resized and deleted at any moment (design 10, step 7). A frame in a transition
   * draws no ghost.
   */
  readonly ghost?: number;
  /**
   * The proportions of a small stage, its width over its height, when a callout is to be a
   * sheet over the lower half of the stage instead of a panel beside its region (design 30,
   * decision 16). The player gives it below 600 pixels of stage; the plan stays the same.
   */
  readonly sheet?: number;
}

/** What the renderer draws at one moment. */
export interface Frame {
  /** The view on screen, the one being entered during a transition. */
  readonly view: string | null;
  /** The region of the scene on screen, in scene units. */
  readonly camera: Rect;
  /** The paint of the canvas, or null for the canvas of the theme. */
  readonly background: Paint | null;
  /** The nodes of a story in the order they are drawn. A timeline has none. */
  readonly nodes: readonly NodeFrame[];
  /**
   * The marks in the order they are drawn, over the nodes: those of a timeline, or the
   * outline of a hook and the leader line and the caption of its callout.
   */
  readonly marks: readonly Mark[];
}

/** The frame of a story at a position: a pure function of the plan, the path and the time. */

/**
 * The background a view writes, as the renderer paints it: a word of the theme, such as
 * `pale-yellow`, becomes the token it names, so it follows the theme; a hexadecimal color stays
 * as written; null when the view writes none and the theme's canvas shows.
 */
function backgroundOf(index: PlanIndex, view: Parameters<PlanIndex["view"]>[0]): Paint | null {
  const written = text(index.view(view)?.properties["background"]);
  return written === undefined ? null : documentPaint(written);
}

export function frameAt(index: PlanIndex, position: Position, options: FrameOptions = {}): Frame {
  return compose(index, stateAt(index, position, options), options);
}

/**
 * The frame of a state. With {@link FrameOptions.ghost}, the nodes of the view it does not
 * show are drawn at that opacity and marked as ghosts, unless the state is in a transition;
 * with {@link FrameOptions.sheet}, a callout is a sheet over the lower half of the stage.
 *
 * @example
 * compose(index, state).nodes.some((node) => node.ghost); // false: the player draws what is shown
 * compose(index, state, { ghost: 0.3 }).nodes.filter((node) => node.ghost); // what a later scene reveals, faint
 */
export function compose(index: PlanIndex, state: WorldState, options: FrameOptions = {}): Frame {
  const transition = state.transition;
  if (!transition) {
    const view = state.view;
    const ghost = options.ghost;
    const sheet = options.sheet !== undefined && options.sheet > 0 ? sheetLayout(index, state, options.sheet) : undefined;
    const callout = calloutLayer(index, state, sheet);
    const nodes = [...viewNodes(index, state, view).values()];
    return {
      view,
      camera: sheet?.camera ?? state.camera ?? wholeView(index, view),
      background: backgroundOf(index, view),
      nodes: [
        ...(ghost === undefined ? nodes.filter(visible) : nodes.map((node) => (visible(node) ? node : { ...node, opacity: ghost, ghost: true }))),
        ...callout.nodes.filter(visible),
      ],
      marks: callout.marks,
    };
  }
  if ((transition.effect === "dive" || transition.effect === "rise") && transition.anchor) {
    return diveFrame(index, state, transition, transition.anchor);
  }
  const p = transition.progress;
  const before = viewNodes(index, state, transition.from);
  const after = viewNodes(index, state, transition.to);
  const nodes: NodeFrame[] = [];
  const morph = transition.effect === "morph";
  const matched = new Set(morph ? transition.matched : []);
  for (const [key, node] of before) {
    if (matched.has(key) && after.has(key)) continue;
    // A node the new view also shows is drawn twice in a crossfade: the old one gets a key
    // of its own, so the renderer keeps them apart.
    const own = after.has(key) ? `${key}~before` : key;
    nodes.push({ ...node, key: own, opacity: node.opacity * (1 - p) });
  }
  for (const [key, node] of after) {
    const old = before.get(key);
    if (matched.has(key) && old) {
      nodes.push(between(old, node, p));
    } else {
      nodes.push({ ...node, opacity: node.opacity * p });
    }
  }
  const from = state.camera ?? wholeView(index, transition.from);
  return {
    view: transition.to,
    camera: lerpRect(from, wholeView(index, transition.to), p),
    background: backgroundOf(index, transition.to),
    nodes: nodes.filter(visible),
    marks: [],
  };
}

/**
 * The callout of the hook open in a state: a panel, the view it names drawn whole in it, the
 * outline of the region, a leader line and the caption under it (design 30, decisions 13
 * and 15). It grows out of the region to its place as it opens, and shrinks back as it
 * closes; with reduced motion it fades where it stands. The view is drawn with everything
 * shown, whatever the story has revealed of it.
 */
function calloutLayer(index: PlanIndex, state: WorldState, sheet?: SheetLayout): { nodes: NodeFrame[]; marks: Mark[] } {
  const open = state.callout;
  const hook = open ? hookOf(index, open.view, open.hook) : undefined;
  if (!open || !hook?.callout || open.progress <= 0) return { nodes: [], marks: [] };
  const opacity = open.progress;
  const place = sheet?.content ?? rectOf(hook.callout);
  const box = open.reduced ? place : lerpRect(within_(rectOf(hook.region), place), place, open.progress);
  const panel = sheet ? (open.reduced ? sheet.panel : lerpRect(grow(within_(rectOf(hook.region), place), CALLOUT_PADDING), sheet.panel, open.progress)) : grow(box, CALLOUT_PADDING * (box.width / place.width));
  const nodes: NodeFrame[] = [
    {
      key: `hook/${hook.id}/panel`,
      shape: "rectangle",
      x: panel.x,
      y: panel.y,
      width: panel.width,
      height: panel.height,
      points: [],
      rotate: 0,
      labels: [],
      opacity,
      dimmed: 0,
      focus: false,
      fill: null,
      stroke: null,
      strokeWidth: null,
    },
  ];
  if (hook.kind === "image") {
    // The picture fills the callout, which has its proportions; above the region's marks.
    const image = imageMark(hook, box, index.imageAddress(hook.target), opacity);
    return { nodes, marks: [image, ...hookMarks(hook, opacity, box)] };
  }
  const placement = placing(wholeView(index, hook.target), box);
  for (const [key, node] of viewNodes(index, wholeState(index, state, hook.target), hook.target)) {
    nodes.push({
      ...node,
      key: `hook/${hook.id}/${key}`,
      place: compound(placement, node.place),
      opacity: node.opacity * opacity,
      dimmed: 0,
      focus: false,
    });
  }
  return { nodes, marks: hookMarks(hook, opacity, box) };
}

/** Where a callout drawn as a sheet stands: the camera, the sheet, and the content in it. */
interface SheetLayout {
  /** The camera, which holds the region in its upper half. */
  readonly camera: Rect;
  /** The sheet over the lower half of the camera. */
  readonly panel: Rect;
  /** The image or the view in the sheet, at its own proportions, above the caption's line. */
  readonly content: Rect;
}

/**
 * A callout as a sheet over the lower half of a small stage of proportions `aspect`: the
 * camera frames the region with a margin in its upper half, so the region stays in sight and
 * outlined, and the sheet fills the lower half. The camera moves there as the callout opens
 * and back to where it was as it closes; with reduced motion it is there at once.
 */
function sheetLayout(index: PlanIndex, state: WorldState, aspect: number): SheetLayout | undefined {
  const open = state.callout;
  const hook = open ? hookOf(index, open.view, open.hook) : undefined;
  if (!open || !hook?.callout || open.progress <= 0) return undefined;
  const upper = toShape(grow(rectOf(hook.region), CALLOUT_MARGIN), { x: 0, y: 0, width: aspect, height: 0.5 });
  const target: Rect = { ...upper, height: upper.height * 2 };
  const from = wholeView(index, state.view);
  const camera = open.reduced ? target : lerpRect(from, target, open.progress);
  const gap = target.width * 0.03;
  const panel: Rect = { x: target.x + gap, y: target.y + target.height / 2, width: target.width - 2 * gap, height: target.height / 2 - gap };
  const below = hook.caption ? CAPTION_SIZE * 1.6 : 0;
  const inner = grow(panel, -CALLOUT_PADDING);
  const content = within_({ ...inner, height: Math.max(1, inner.height - below) }, rectOf(hook.callout));
  return { camera, panel, content };
}

/** The largest region of the proportions of `shape` centered inside `region`. */
function within_(region: Rect, shape: Rect): Rect {
  const scale = Math.min(region.width / shape.width, region.height / shape.height);
  const width = shape.width * scale;
  const height = shape.height * scale;
  return { x: region.x + (region.width - width) / 2, y: region.y + (region.height - height) / 2, width, height };
}

/** A state in which every part of a view is shown where it is written, for a callout. */
function wholeState(index: PlanIndex, state: WorldState, view: string): WorldState {
  const shown: Record<string, number> = {};
  for (const key of index.keysOf(view)) shown[key] = 1;
  return { ...state, shown, opacity: {}, moved: {}, emphasis: {}, dim: 0, highlight: [], callout: null };
}

/**
 * A dive or a rise (design 30, decision 14), drawn in the units of the view the dive starts
 * from and the rise returns to. The view dived into is placed over the region of its hook at
 * its own proportions; the camera zooms from where it was to that place, where the view
 * fills the screen as it will when the dive ends. A rise plays the same in reverse.
 */
function diveFrame(index: PlanIndex, state: WorldState, transition: TransitionState, anchor: Rect): Frame {
  const rising = transition.effect === "rise";
  const parent = rising ? transition.to : transition.from;
  const child = rising ? transition.from : transition.to;
  const childWhole = wholeView(index, child);
  const inside = toShape(anchor, childWhole);
  const placement = placing(childWhole, inside);
  const depth = rising ? 1 - transition.progress : transition.progress;
  // The view entered grows out of the region early, the parts of the view left that cover
  // the region give way to it as early, and the rest of that view fades late, so both views
  // are on screen while the camera passes from one to the other.
  const aroundOpacity = 1 - within(depth, 0.55, 1);
  const overOpacity = 1 - within(depth, 0, 0.35);
  const childOpacity = within(depth, 0.05, 0.4);
  // The spotlight belongs to the view it was set in: the view entered is drawn without it.
  const calm: WorldState = { ...state, dim: 0, emphasis: {}, highlight: [] };
  const parentNodes = viewNodes(index, rising ? calm : state, parent);
  const childNodes = viewNodes(index, rising ? state : calm, child);
  // An entity both views show moves from its place in the one to its place in the other,
  // as a morph moves it; a box only, since a line is drawn by its ends.
  const morphed = new Set(
    transition.matched.filter((key) => {
      const [a, b] = [parentNodes.get(key), childNodes.get(key)];
      return a !== undefined && b !== undefined && a.points.length === 0 && b.points.length === 0;
    }),
  );
  const nodes: NodeFrame[] = [];
  for (const [key, node] of parentNodes) {
    if (morphed.has(key)) continue;
    const own = childNodes.has(key) ? `${key}~parent` : key;
    // A container around the region is not over it: it fades with the rest.
    const over = node.shape !== "frame" && covers(node, anchor);
    nodes.push({ ...node, key: own, opacity: node.opacity * (over ? overOpacity : aroundOpacity) });
  }
  for (const [key, node] of childNodes) {
    if (morphed.has(key)) continue;
    nodes.push({ ...node, place: compound(placement, node.place), opacity: node.opacity * childOpacity });
  }
  for (const key of morphed) {
    const from = unplace(parentNodes.get(key) as NodeFrame, placement);
    const to = childNodes.get(key) as NodeFrame;
    nodes.push({ ...between(from, to, depth), place: compound(placement, to.place) });
  }
  // A rise returns the camera to where it was before the dive.
  const before = state.dives.at(-1);
  const camera = rising
    ? zoomRect(state.camera ? placeRect(placement, state.camera) : inside, before?.view === parent && before.camera ? before.camera : wholeView(index, parent), transition.progress)
    : zoomRect(state.camera ?? wholeView(index, parent), inside, transition.progress);
  // The region's outline comes in as the dive starts and stays as a frame while the camera
  // passes through it; on the way back it returns with the view above, then fades: one pulse
  // that shows where the viewer comes back to (design 30, decision 13).
  const outlineOpacity = rising
    ? aroundOpacity * (1 - within(transition.progress, 0.7, 1))
    : Math.min(aroundOpacity, within(transition.progress, 0, 0.1));
  const outline = regionMark(`dive/${child}/region`, anchor, outlineOpacity);
  return {
    view: transition.to,
    camera,
    background: text(index.view(transition.to)?.properties["background"]) ?? null,
    nodes: nodes.filter(visible),
    marks: outlineOpacity > 0.001 ? [outline] : [],
  };
}

/** A node of a view in the units of the view a placement draws, so the two can morph. */
function unplace(node: NodeFrame, placement: Placement): NodeFrame {
  const [scale, dx, dy] = placement;
  const back = (point: Point): Point => [(point[0] - dx) / scale, (point[1] - dy) / scale];
  const [x, y] = back([node.x, node.y]);
  return {
    ...node,
    x,
    y,
    width: node.width / scale,
    height: node.height / scale,
    points: node.points.map(back),
    ...(node.labelAt ? { labelAt: back(node.labelAt) } : {}),
    ...(node.lifeline !== undefined ? { lifeline: node.lifeline / scale } : {}),
  };
}

/** Whether a node lies within a region, which a dive grows a view out of. */
function covers(node: NodeFrame, region: Rect): boolean {
  if (node.points.length > 0) {
    return node.points.every(([x, y]) => x >= region.x && x <= region.x + region.width && y >= region.y && y <= region.y + region.height);
  }
  const middle: Point = [node.x + node.width / 2, node.y + node.height / 2];
  return (
    middle[0] >= region.x &&
    middle[0] <= region.x + region.width &&
    middle[1] >= region.y &&
    middle[1] <= region.y + region.height &&
    node.width <= region.width * 1.5 &&
    node.height <= region.height * 1.5
  );
}

/**
 * A text that changes fades out over the first half and the new one in over the second, so
 * that two texts are never read on top of each other.
 */
/** The opacity of the old text of a change: it disappears over the first half. */
export function outgoing(progress: number): number {
  return Math.max(0, 1 - 2 * progress);
}

/** The opacity of the new text of a change: it appears over the second half. */
export function incoming(progress: number): number {
  return Math.max(0, 2 * progress - 1);
}

function visible(node: NodeFrame): boolean {
  return node.opacity > 0.001;
}

/** A node on its way from its place in one view to its place in the next. */
function between(from: NodeFrame, to: NodeFrame, p: number): NodeFrame {
  const same = from.labels.map((l) => l.text).join("\n") === to.labels.map((l) => l.text).join("\n");
  const labels = same
    ? to.labels
    : [
        ...from.labels.map((label) => ({ ...label, opacity: label.opacity * outgoing(p) })),
        ...to.labels.map((label) => ({ ...label, opacity: label.opacity * incoming(p) })),
      ];
  return {
    ...to,
    x: lerp(from.x, to.x, p),
    y: lerp(from.y, to.y, p),
    width: lerp(from.width, to.width, p),
    height: lerp(from.height, to.height, p),
    rotate: lerp(from.rotate, to.rotate, p),
    // The label of a line of a drawing slides with it when both views place it.
    ...(from.labelAt && to.labelAt
      ? { labelAt: [lerp(from.labelAt[0], to.labelAt[0], p), lerp(from.labelAt[1], to.labelAt[1], p)] as Point }
      : {}),
    // A lifeline grows from nothing, or shrinks to nothing, when only one view draws it.
    ...(from.lifeline !== undefined || to.lifeline !== undefined
      ? { lifeline: lerp(from.lifeline ?? 0, to.lifeline ?? 0, p) }
      : {}),
    opacity: lerp(from.opacity, to.opacity, p),
    ...(from.alpha !== undefined || to.alpha !== undefined ? { alpha: lerp(from.alpha ?? 1, to.alpha ?? 1, p) } : {}),
    dimmed: lerp(from.dimmed, to.dimmed, p),
    focus: p < 0.5 ? from.focus : to.focus,
    labels,
  };
}

/**
 * The appearances of a view with each binding of their properties worked out from the
 * signals of the state (design 9, decision 3). A property whose value is not a finite number
 * is left out, so the part is drawn as if it did not write it. An appearance with no binding
 * is the same object.
 */
function boundAppearances(index: PlanIndex, state: WorldState, appearances: readonly Appearance[]): readonly Appearance[] {
  if (!appearances.some((appearance) => Object.values(appearance.properties).some(holdsBinding))) return appearances;
  const read = signalReader(index.plan.model.signals ?? [], state.signals);
  return appearances.map((appearance) => {
    if (!Object.values(appearance.properties).some(holdsBinding)) return appearance;
    const properties: Record<string, PropertyValue> = {};
    for (const [key, value] of Object.entries(appearance.properties)) {
      const worked = bound(value, read);
      if (worked !== undefined) properties[key] = worked;
    }
    return { ...appearance, properties };
  });
}

/** The nodes of one view in a state, by key, in the order they are drawn. */
function viewNodes(index: PlanIndex, state: WorldState, viewId: string | null): Map<string, NodeFrame> {
  const nodes = new Map<string, NodeFrame>();
  const view = index.view(viewId);
  if (!view) return nodes;
  const relations: Appearance[] = [];
  const shapes = new Map<string, NodeFrame>();
  const appearances = boundAppearances(index, state, view.appearances);
  for (const appearance of appearances) {
    if (appearance.members || (appearance.relation && !appearance.entity) || isLink(appearance)) continue;
    const key = keyOf(view.id, appearance);
    shapes.set(key, shapeNode(index, state, view.id, key, appearance));
  }
  // Every node is drawn at its place in the list of appearances: a frame under the members
  // written after it, over the ones written before (design 6, section 8, change d).
  for (const appearance of appearances) {
    const key = keyOf(view.id, appearance);
    if (appearance.members) {
      const frame = frameNode(index, state, view.id, key, appearance, shapes);
      if (frame) nodes.set(key, frame);
    } else if ((appearance.relation && !appearance.entity) || isLink(appearance)) {
      relations.push(appearance);
    } else {
      nodes.set(key, shapes.get(key) as NodeFrame);
    }
  }
  // The key of each appearance by its name, for a link of a Mermaid file, which names the two
  // appearances it joins.
  const named = new Map(appearances.map((appearance) => [appearance.name, keyOf(view.id, appearance)]));
  // A connector is drawn after the shapes it joins, between their places in this frame: along
  // the route automatic layout gave it while both boxes stand where the layout put them,
  // otherwise from edge to edge.
  for (const appearance of relations) {
    const key = keyOf(view.id, appearance);
    if (isLink(appearance)) {
      const link = linkNode(state, view.id, key, appearance, named, nodes);
      if (link) nodes.set(key, link);
      continue;
    }
    const relation = index.relation(appearance.relation as string);
    const from = relation && nodes.get(relation.from);
    const to = relation && nodes.get(relation.to);
    if (!relation || !from || !to) continue;
    const runs = text(appearance.properties["connector"]);
    const elbow = runs === "elbow" || runs === "curved";
    const via = bendsOf(appearance.properties["via"]);
    const fromSide = sideOf(appearance.properties["from-side"]);
    const toSide = sideOf(appearance.properties["to-side"]);
    const shaped = via !== null || fromSide !== null || toSide !== null;
    const still = (end: string) => state.moved[`${view.id}|${end}`] === undefined;
    const route = !shaped && appearance.route && still(relation.from) && still(relation.to) ? appearance.route : undefined;
    const around = elbow ? [...shapes.values()].filter((node) => node.key !== relation.from && node.key !== relation.to && obstructs(node)) : [];
    const routed = route ? route.map(([x, y]) => [x, y] as Point) : connect(from, to, elbow, { via, fromSide, toSide, around });
    nodes.set(key, {
      key,
      shape: "connector",
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      points: runs === "curved" ? curved(routed) : routed,
      ...(via ? { bends: via } : {}),
      rotate: 0,
      labels: relation.label ? [{ text: relation.label, opacity: 1 }] : [],
      opacity: presence(state, key),
      dimmed: dimming(state, key),
      focus: focused(state, key),
      fill: null,
      stroke: text(appearance.properties["stroke"]) ?? null,
      strokeWidth: number(appearance.properties["stroke-width"]) ?? null,
      ...ends(appearance),
      ...alphaOf(appearance),
      ...handOf(appearance),
      ...fontOf(appearance),
    });
  }
  return nodes;
}

/** True for an appearance that draws an edge or a message of a Mermaid file. */
function isLink(appearance: Appearance): boolean {
  const kind = appearance.part?.kind;
  return kind === "edge" || kind === "message";
}

/**
 * A link of a Mermaid file: between the two boxes it joins, along its route while both stand
 * where the layout put them, otherwise from edge to edge. A link of the backdrop is as present
 * as the less present of its two ends, so it never points at a box that is not there.
 */
function linkNode(
  state: WorldState,
  view: string,
  key: string,
  appearance: Appearance,
  named: ReadonlyMap<string, string>,
  nodes: ReadonlyMap<string, NodeFrame>,
): NodeFrame | undefined {
  const part = appearance.part;
  if (!part) return undefined;
  const joins = part.joins;
  if (!joins) return freeLink(state, key, appearance);
  const fromKey = named.get(joins[0]);
  const toKey = named.get(joins[1]);
  const from = fromKey ? nodes.get(fromKey) : undefined;
  const to = toKey ? nodes.get(toKey) : undefined;
  if (!from || !to || !fromKey || !toKey) return undefined;
  const still = (end: string) => state.moved[`${view}|${end}`] === undefined;
  const route = appearance.route && still(fromKey) && still(toKey) ? appearance.route : undefined;
  const properties = appearance.properties;
  return {
    key,
    shape: "connector",
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    points: route ? route.map(([x, y]) => [x, y] as Point) : connect(from, to, false),
    rotate: 0,
    labels: part.text ? [{ text: part.text, opacity: 1 }] : [],
    opacity: part.backdrop ? Math.min(from.opacity, to.opacity) : presence(state, key),
    dimmed: dimming(state, key),
    focus: focused(state, key),
    fill: null,
    stroke: text(properties["stroke"]) ?? null,
    strokeWidth: number(properties["stroke-width"]) ?? null,
    ...linkStyle(part),
    ...(part.backdrop ? { backdrop: true } : {}),
  };
}

/**
 * A line of a drawing with an end that joins no box: drawn along the route its file gives,
 * which no move changes, since it follows no box.
 */
function freeLink(state: WorldState, key: string, appearance: Appearance): NodeFrame | undefined {
  const part = appearance.part;
  if (!part || !appearance.route) return undefined;
  const properties = appearance.properties;
  return {
    key,
    shape: "connector",
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    points: appearance.route.map(([x, y]) => [x, y] as Point),
    rotate: 0,
    labels: part.text ? [{ text: part.text, opacity: 1 }] : [],
    opacity: part.backdrop ? 1 : presence(state, key),
    dimmed: dimming(state, key),
    focus: focused(state, key),
    fill: null,
    stroke: text(properties["stroke"]) ?? null,
    strokeWidth: number(properties["stroke-width"]) ?? null,
    ...linkStyle(part),
    ...(part.backdrop ? { backdrop: true } : {}),
  };
}

/** How a link of a file is drawn: its line, its two ends, and where its label stands. */
function linkStyle(part: NonNullable<Appearance["part"]>): Pick<NodeFrame, "line" | "head" | "tail" | "labelAt" | "link"> {
  const tail = headStyle(part.tail ?? "none");
  return {
    link: true,
    line: lineStyle(part.line),
    head: headStyle(part.head),
    ...(tail !== "none" ? { tail } : {}),
    ...(part.label
      ? { labelAt: [part.label.at[0] + part.label.size[0] / 2, part.label.at[1] + part.label.size[1] / 2] as Point }
      : {}),
  };
}

function borderStyle(word: string): BorderStyle {
  return BORDER_STYLES.find((style) => style === word) ?? "thin";
}

function lineStyle(word: string | null | undefined): LineStyle {
  return word === "dashed" || word === "dotted" || word === "thick" ? word : "solid";
}

/** The `text-align` and `vertical-align` a box of a canvas writes, each only when written and known. */
function aligned(appearance: Appearance): Pick<NodeFrame, "textAlign" | "verticalAlign"> {
  const across = text(appearance.properties["text-align"]);
  const down = text(appearance.properties["vertical-align"]);
  return {
    ...(across === "left" || across === "center" || across === "right" ? { textAlign: across } : {}),
    ...(down === "top" || down === "middle" || down === "bottom" ? { verticalAlign: down } : {}),
  };
}

/**
 * The `opacity` a canvas writes, from 0 to 100 percent, as the fraction the renderer draws
 * with; nothing when it is absent, 100 or not a number.
 *
 * @example
 * alphaOf({ properties: { opacity: 40 } } as Appearance); // { alpha: 0.4 }
 */
function alphaOf(appearance: Appearance): Pick<NodeFrame, "alpha"> {
  const percent = number(appearance.properties["opacity"]);
  if (percent === undefined || percent === null || !Number.isFinite(percent) || percent >= 100) return {};
  return { alpha: Math.max(0, percent) / 100 };
}

/**
 * The corners of a rectangle or a diamond of a canvas, as Excalidraw draws them: a diamond is
 * round unless it writes `edges: sharp`, and a rectangle, round already, says only that it is
 * sharp. Nothing for another shape.
 */
function edgesOf(shape: string | null | undefined, edges: string | null | undefined): Pick<NodeFrame, "edges"> {
  if (shape === "diamond") return { edges: edges === "sharp" ? "sharp" : "round" };
  if ((shape === undefined || shape === null || shape === "rectangle") && edges === "sharp") return { edges: "sharp" };
  return {};
}

/** The `sloppiness` a canvas writes, when its lines are drawn by hand; nothing for an architect's, which are clean. */
function handOf(appearance: Appearance): Pick<NodeFrame, "hand"> {
  const word = text(appearance.properties["sloppiness"]);
  return word === "artist" || word === "cartoonist" ? { hand: word } : {};
}

/** The `fill-style` a canvas writes, when the fill is lines; nothing for a plain one, or without a `fill` to draw. */
function hatchOf(appearance: Appearance): Pick<NodeFrame, "hatch"> {
  const word = text(appearance.properties["fill-style"]);
  return (word === "hachure" || word === "cross-hatch") && text(appearance.properties["fill"]) ? { hatch: word } : {};
}

/**
 * The `font-family` a canvas writes, other than the theme's text.
 *
 * @example
 * fontOf({ properties: { "font-family": "hand-drawn" } } as Appearance); // { font: "hand" }
 */
function fontOf(appearance: Appearance): Pick<NodeFrame, "font"> {
  const word = text(appearance.properties["font-family"]);
  return word === "hand-drawn" ? { font: "hand" } : word === "code" ? { font: "code" } : {};
}

/** The `line` and `font-size` a canvas writes on a box, each only when written and usable. */
function boxStyle(appearance: Appearance): Pick<NodeFrame, "line" | "fontSize"> {
  const line = text(appearance.properties["line"]);
  const size = number(appearance.properties["font-size"]);
  return {
    ...(line ? { line: lineStyle(line) } : {}),
    ...(size !== undefined && size !== null && size > 0 ? { fontSize: size } : {}),
  };
}

/** The `line`, `head` and `tail` a canvas writes on a connector or a line, each only when written. */
function ends(appearance: Appearance): Pick<NodeFrame, "line" | "head" | "tail"> {
  const properties = appearance.properties;
  const line = text(properties["line"]);
  const head = text(properties["head"]);
  const tail = text(properties["tail"]);
  return {
    ...(line ? { line: lineStyle(line) } : {}),
    ...(head ? { head: headStyle(head) } : {}),
    ...(tail ? { tail: headStyle(tail) } : {}),
  };
}

function headStyle(word: string | null | undefined): HeadStyle {
  return HEAD_STYLES.find((style) => style === word) ?? "arrow";
}

/**
 * The corners of a rounded box of a Draw.io view: 15% of its shorter side, Draw.io's
 * `RECTANGLE_ROUNDING_FACTOR` for a box whose style sets no `arcSize`.
 */
export const DRAWIO_ROUNDING = 0.15;

/**
 * The corners of a rounded box of an Excalidraw view: a quarter of its shorter side, as
 * Excalidraw rounds a box of up to 128 pixels; a larger box keeps corners of 32 there.
 */
export const EXCALIDRAW_ROUNDING = 0.25;

/**
 * The corners of a rounded box of a BPMN view, an activity: an eighth of its shorter side,
 * as bpmn-js rounds a task of 100 by 80 with corners of 10.
 */
export const BPMN_ROUNDING = 0.125;

/** The corners of a rounded box for each kind of view drawn from a drawing (design 30). */
const ROUNDING: Readonly<Record<string, number>> = { drawio: DRAWIO_ROUNDING, excalidraw: EXCALIDRAW_ROUNDING, bpmn: BPMN_ROUNDING };

/** The corners of a rounded box of `view`, or undefined for a view not drawn from a drawing. */
function roundingOf(index: PlanIndex, view: string): number | undefined {
  const kind = index.view(view)?.kind;
  return kind !== undefined && Object.hasOwn(ROUNDING, kind) ? ROUNDING[kind] : undefined;
}

/** True for a view drawn from a drawing (design 30). */
function drawn(index: PlanIndex, view: string): boolean {
  return roundingOf(index, view) !== undefined;
}

/** The shape a box of a Mermaid file or of a drawing is drawn with. */
function partShape(word: string | null | undefined): NodeFrame["shape"] {
  return word === "rounded" ||
    word === "ellipse" ||
    word === "diamond" ||
    word === "note" ||
    word === "cylinder" ||
    word === "circle" ||
    word === "page" ||
    word === "bracket" ||
    word === "text" ||
    word === "frame"
    ? word
    : "rectangle";
}

function shapeNode(index: PlanIndex, state: WorldState, view: string, key: string, appearance: Appearance): NodeFrame {
  const properties = appearance.properties;
  const part = appearance.part;
  if (part) {
    const at = state.moved[`${view}|${key}`] ?? appearanceAt(appearance) ?? [0, 0];
    const size = appearanceSize(appearance) ?? DEFAULT_SIZE;
    return {
      key,
      shape: partShape(part.shape),
      x: at[0],
      y: at[1],
      width: size[0],
      height: size[1],
      points: [],
      rotate: 0,
      labels: labelsOf(index, state, appearance),
      // A part of the backdrop is drawn from the first frame: no action reaches it.
      opacity: part.backdrop ? 1 : presence(state, key),
      dimmed: dimming(state, key),
      focus: focused(state, key),
      fill: null,
      stroke: null,
      strokeWidth: null,
      ...(typeof part.lifeline === "number" ? { lifeline: part.lifeline } : {}),
      ...(part.shape === "frame" ? { titled: true } : {}),
      ...(part.shape === "frame" && (part.title === "left" || part.title === "top") ? { titleSide: part.title } : {}),
      ...(drawn(index, view) && part.shape !== "frame" ? { wrap: true } : {}),
      // The label of a BPMN event, gateway or data stands under it, where the diagram puts it.
      ...(part.label ? { labelAt: [part.label.at[0] + part.label.size[0] / 2, part.label.at[1] + part.label.size[1] / 2] as Point } : {}),
      ...(part.border ? { border: borderStyle(part.border) } : {}),
      ...(part.markers && part.markers.length > 0 ? { markers: part.markers } : {}),
      ...(part.shape === "rounded" && drawn(index, view) ? { rounding: roundingOf(index, view) as number } : {}),
      // A rectangle of BPMN, a pool drawn closed, has square corners.
      ...(part.shape === "rectangle" && index.view(view)?.kind === "bpmn" ? { rounding: 0 } : {}),
      ...(part.backdrop ? { backdrop: true } : {}),
    };
  }
  const shape = text(properties["shape"]);
  const asset = index.asset(text(properties["asset"]));
  const at = state.moved[`${view}|${key}`] ?? appearanceAt(appearance) ?? [0, 0];
  const size = appearanceSize(appearance) ?? DEFAULT_SIZE;
  const from = point(properties["from"]);
  const to = point(properties["to"]);
  // A line byHand by hand: its points from its `at`, and its box the box around them.
  const byHand = shape === "line" ? handPoints(properties["points"], at) : null;
  const bounds = byHand ? boundsOfPoints(byHand) : null;
  return {
    key,
    shape: asset ? "asset" : shape === "ellipse" || shape === "diamond" || shape === "text" || shape === "line" ? shape : "rectangle",
    x: bounds ? bounds.x : at[0],
    y: bounds ? bounds.y : at[1],
    width: bounds ? bounds.width : size[0],
    height: bounds ? bounds.height : size[1],
    points: byHand ?? (shape === "line" && from && to ? [from, to] : []),
    rotate: number(properties["rotate"]) ?? 0,
    labels: labelsOf(index, state, appearance),
    opacity: presence(state, key),
      dimmed: dimming(state, key),
    focus: focused(state, key),
    fill: text(properties["fill"]) ?? null,
    stroke: text(properties["stroke"]) ?? null,
    strokeWidth: number(properties["stroke-width"]) ?? null,
    ...(shape === "line" ? ends(appearance) : { ...aligned(appearance), ...boxStyle(appearance) }),
    ...alphaOf(appearance),
    ...edgesOf(asset ? "asset" : shape, text(properties["edges"])),
    ...(asset || shape === "text" ? {} : handOf(appearance)),
    ...(asset || shape === "text" || shape === "line" ? {} : hatchOf(appearance)),
    ...(shape === "line" ? {} : fontOf(appearance)),
    ...(asset ? { asset: asset.id, drawing: asset.drawing, ...(asset.mark ? { productMark: asset.mark } : {}), ...(asset.badge ? { badge: asset.badge } : {}) } : {}),
  };
}

/**
 * The points of a line drawn by hand, in scene units: each `[x, y]` of `points` from `at`.
 * Null when `points` holds fewer than two points of two numbers.
 *
 * @example
 * handPoints([[0, 0], [12, 4]], [100, 50]); // [[100, 50], [112, 54]]
 */
export function handPoints(points: PropertyValue | undefined, at: Point): Point[] | null {
  if (!Array.isArray(points) || points.length < 2) return null;
  const placed: Point[] = [];
  for (const each of points) {
    const one = point(each);
    if (!one) return null;
    placed.push([at[0] + one[0], at[1] + one[1]]);
  }
  return placed;
}

/** The box around points, in scene units. */
function boundsOfPoints(points: readonly Point[]): { x: number; y: number; width: number; height: number } {
  const xs = points.map((each) => each[0]);
  const ys = points.map((each) => each[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * The frame of a group that has a shape: a rectangle around the bounds of its members, through
 * the groups it holds, where they are in this frame. A group without a shape draws nothing. The
 * frame is never drawn while every member is hidden, as a connector is not drawn while an end
 * is hidden.
 *
 * A container, a group with its own `at` and `size` (design 11, decision 1), always draws its
 * frame, where it is written or where a move took it, whatever its members do, shows its
 * `text` as its title at its top left, and is drawn as soon as it is revealed, empty or not.
 */
function frameNode(
  index: PlanIndex,
  state: WorldState,
  view: string,
  key: string,
  appearance: Appearance,
  shapes: ReadonlyMap<string, NodeFrame>,
): NodeFrame | undefined {
  const properties = appearance.properties;
  const own = appearanceAt(appearance);
  const ownSize = appearanceSize(appearance);
  // The keys in the order the frame of a group always had, which the golden snapshots keep.
  const style = {
    dimmed: dimming(state, key),
    focus: focused(state, key),
    fill: text(properties["fill"]) ?? null,
    stroke: text(properties["stroke"]) ?? null,
    strokeWidth: number(properties["stroke-width"]) ?? null,
  };
  if (own && ownSize) {
    const [x, y] = state.moved[`${view}|${key}`] ?? own;
    const title = text(properties["text"]);
    return {
      key,
      shape: "frame",
      x,
      y,
      width: ownSize[0],
      height: ownSize[1],
      points: [],
      rotate: 0,
      labels: title ? [{ text: title, opacity: 1 }] : [],
      opacity: presence(state, key),
      textAlign: "left",
      verticalAlign: "top",
      ...style,
    };
  }
  if (text(properties["shape"]) === undefined) return undefined;
  const members = leaves(index, view, key);
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  let shown = 0;
  for (const member of members) {
    const node = shapes.get(member);
    if (!node) continue;
    left = Math.min(left, node.x);
    top = Math.min(top, node.y);
    right = Math.max(right, node.x + node.width);
    bottom = Math.max(bottom, node.y + node.height);
    shown = Math.max(shown, state.shown[member] ?? 0);
  }
  if (!Number.isFinite(left)) return undefined;
  return {
    key,
    shape: "frame",
    x: left - FRAME_PADDING,
    y: top - FRAME_PADDING,
    width: right - left + 2 * FRAME_PADDING,
    height: bottom - top + 2 * FRAME_PADDING,
    points: [],
    rotate: 0,
    labels: [],
    opacity: Math.min(presence(state, key), shown),
    ...style,
  };
}

/** The members of a group that are not groups, through the groups it holds, each once. */
function leaves(index: PlanIndex, view: string, key: string, seen: Set<string> = new Set()): string[] {
  const found: string[] = [];
  for (const member of index.members(view, key)) {
    if (seen.has(member)) continue;
    seen.add(member);
    const inner = index.members(view, member);
    found.push(...(inner.length > 0 ? leaves(index, view, member, seen) : [member]));
  }
  return found;
}

/** How present a key is: revealed and faded. A spotlight dims it apart, by {@link dimming}. */
function presence(state: WorldState, key: string): number {
  const shown = state.shown[key] ?? 0;
  const faded = state.opacity[key] ?? 1;
  return shown * faded;
}

/** How far a spotlight that does not name a key dims it, from 0 to 1. */
function dimming(state: WorldState, key: string): number {
  const emphasis = state.emphasis[key] ?? 1;
  return state.dim * (1 - emphasis);
}

function focused(state: WorldState, key: string): boolean {
  return (state.dim > 0.5 && (state.emphasis[key] ?? 1) > 0.5) || state.highlight.includes(key);
}

/** The text of an appearance: its component's state, its own text, or its entity's title. */
/**
 * The label of a thing of a component in a state: the text its appearance writes, when it
 * writes one, then the text of the state, so that several things of one component can be
 * told apart.
 *
 * @example
 * stateLabel("web-2", "Running"); // "web-2: Running"
 * stateLabel(null, "DATA"); // "DATA"
 */
export function stateLabel(written: string | null | undefined, state: string): string {
  return written ? `${written}: ${state}` : state;
}

function labelsOf(index: PlanIndex, state: WorldState, appearance: Appearance): Label[] {
  const entity = appearance.entity;
  const component = entity ? index.component(index.entity(entity)?.component) : undefined;
  // The label of a part of a Mermaid file is the file's own wording (design 23).
  const written = text(appearance.properties["text"]) ?? appearance.part?.text ?? undefined;
  if (entity && component) {
    const named = (name: string): string => stateLabel(written, index.stateText(entity, name));
    const change = state.states[entity];
    if (!change) {
      const initial = index.initialState(entity);
      return initial ? [{ text: named(initial), opacity: 1 }] : [];
    }
    if (change.progress >= 1 || change.from === change.to) {
      return [{ text: named(change.to), opacity: 1 }];
    }
    return [
      { text: named(change.from), opacity: outgoing(change.progress) },
      { text: named(change.to), opacity: incoming(change.progress) },
    ];
  }
  const label = written ?? (entity ? (index.entity(entity)?.title ?? undefined) : undefined);
  return label ? [{ text: label, opacity: 1 }] : [];
}

export { CONNECTOR_END_GAP } from "./route.ts";

/**
 * How much two boxes side by side must share of their height, or two boxes one above the
 * other of their width, in scene units, for an elbow between them to run as one straight
 * segment through the middle of what they share, as draw.io routes an orthogonal edge.
 */
export const ELBOW_STRAIGHT_OVERLAP = 24;

/** What shapes a connector beyond its two boxes: its bends, its fixed sides, and the boxes an elbow goes around. */
export interface ConnectOptions {
  /** The bends it passes through, in scene units, or null for none. */
  readonly via?: readonly Point[] | null;
  /** The side of `from` it leaves, or null for the one its route chooses. */
  readonly fromSide?: Side | null;
  /** The side of `to` it enters, or null for the one its route chooses. */
  readonly toSide?: Side | null;
  /** The other boxes of its view, which an elbow goes around rather than through, and which an elbow through bends leaves and enters by sides that keep it out of them. */
  readonly around?: readonly Box[];
}

/**
 * The points of a connector between two boxes. A straight one runs between the outlines of
 * the two shapes along the line between their centers: the outline of an ellipse or a diamond,
 * not of the box around it. An elbow runs orthogonally, as draw.io and Excalidraw draw an
 * elbow arrow: it leaves the middle of the side that faces the other box and enters the middle
 * of the facing side, in one straight segment when the boxes share enough of their height or
 * width, otherwise in three, turning halfway between them; boxes that overlap on both axes are
 * joined by one turn. An elbow that this way would cross one of the boxes `around` goes
 * around them instead ({@link routeAround}). With bends, the connector passes through each
 * ({@link throughBends}); with a fixed side, it leaves or enters the middle of that side, an
 * elbow as it runs by itself when it already meets that middle, otherwise on the way of least
 * length and turns. The end stops {@link CONNECTOR_END_GAP} short of
 * the outline.
 *
 * @example
 * connect({ x: 0, y: 0, width: 100, height: 60 }, { x: 300, y: 200, width: 100, height: 60 }, true);
 * // [[100, 30], [200, 30], [200, 230], [294, 230]]
 */
export function connect(from: Box, to: Box, elbow: boolean, options: ConnectOptions = {}): Point[] {
  const { via = null, fromSide = null, toSide = null, around = [] } = options;
  if (via && via.length > 0) return shortened(throughBends(from, to, via, elbow, fromSide, toSide, around));
  const a: Point = [from.x + from.width / 2, from.y + from.height / 2];
  const b: Point = [to.x + to.width / 2, to.y + to.height / 2];
  if (!elbow) {
    const start = fromSide ? sideMiddle(from, fromSide) : null;
    const end = toSide ? sideMiddle(to, toSide) : null;
    return shortened([start ?? outline(from, end ?? b), end ?? outline(to, start ?? a)]);
  }
  if (fromSide || toSide) {
    // Sides fixed where the elbow runs by itself change nothing: it still turns halfway, not
    // close to the box, where its tip would have no room.
    const plain = elbowBetween(from, to, a, b);
    if (meets(plain[0], from, fromSide) && meets(plain.at(-1), to, toSide) && !crosses(plain, around)) return shortened(plain);
    const routed = routeAround(from, to, around, fromSide ? [fromSide] : undefined, toSide ? [toSide] : undefined);
    if (routed) return shortened(routed);
  }
  const plain = elbowBetween(from, to, a, b);
  if (around.length > 0 && crosses(plain, around)) {
    const routed = routeAround(from, to, around);
    if (routed) return shortened(routed);
  }
  return shortened(plain);
}

/** Whether an end of a route stands at the middle of the side fixed for it, or no side is. */
function meets(end: Point | undefined, box: Box, side: Side | null): boolean {
  if (!side) return true;
  const middle = sideMiddle(box, side);
  return end !== undefined && end[0] === middle[0] && end[1] === middle[1];
}

/** The elbow of {@link connect} between two boxes, before its end is shortened. */
function elbowBetween(from: Box, to: Box, a: Point, b: Point): Point[] {
  const one = sides(from);
  const other = sides(to);
  const across = Math.max(other.left - one.right, one.left - other.right);
  const down = Math.max(other.top - one.bottom, one.top - other.bottom);
  if (across > 0 && across >= down) {
    const rightward = other.left >= one.right;
    const startX = rightward ? one.right : one.left;
    const endX = rightward ? other.left : other.right;
    const top = Math.max(one.top, other.top);
    const bottom = Math.min(one.bottom, other.bottom);
    if (bottom - top >= ELBOW_STRAIGHT_OVERLAP) {
      const y = (top + bottom) / 2;
      return ([[startX, y], [endX, y]]);
    }
    const middle = (startX + endX) / 2;
    return ([[startX, a[1]], [middle, a[1]], [middle, b[1]], [endX, b[1]]]);
  }
  if (down > 0) {
    const downward = other.top >= one.bottom;
    const startY = downward ? one.bottom : one.top;
    const endY = downward ? other.top : other.bottom;
    const left = Math.max(one.left, other.left);
    const right = Math.min(one.right, other.right);
    if (right - left >= ELBOW_STRAIGHT_OVERLAP) {
      const x = (left + right) / 2;
      return ([[x, startY], [x, endY]]);
    }
    const middle = (startY + endY) / 2;
    return ([[a[0], startY], [a[0], middle], [b[0], middle], [b[0], endY]]);
  }
  const corner: Point = [b[0], a[1]];
  return ([outline(from, corner), corner, outline(to, corner)]);
}

/** How many straight pieces draw a curve of {@link curved}: enough to look smooth at any zoom of a view. */
export const CURVE_PIECES = 24;

/**
 * The points of a curve through the turns of a route, as Excalidraw draws a curved arrow: two
 * points stay a straight line; three bend through the middle one as a quadratic curve; four,
 * the elbow from one side to another, become one cubic curve that leaves and enters as the
 * elbow does; more round each turn from the middle of one piece to the middle of the next.
 * The curve is given as {@link CURVE_PIECES} straight pieces a turn, so a polyline, every
 * exporter and the tip of the arrow read it as they read any connector.
 *
 * @example
 * curved([[0, 0], [50, 0], [50, 100], [100, 100]]).length; // 25: from [0, 0] to [100, 100]
 */
export function curved(points: readonly Point[]): Point[] {
  if (points.length < 3) return [...points];
  const at = (t: number, controls: readonly Point[]): Point => {
    // De Casteljau: the point at t of the Bézier curve of these controls.
    let row = controls.map((point) => [...point] as Point);
    while (row.length > 1) row = row.slice(1).map((point, index) => [row[index]![0] + (point[0] - row[index]![0]) * t, row[index]![1] + (point[1] - row[index]![1]) * t] as Point);
    return row[0]!;
  };
  const sampled = (controls: readonly Point[]): Point[] => Array.from({ length: CURVE_PIECES + 1 }, (_, index) => at(index / CURVE_PIECES, controls));
  if (points.length <= 4) return sampled(points);
  const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const out: Point[] = [points[0]!];
  for (let index = 1; index < points.length - 1; index += 1) {
    const start = index === 1 ? points[0]! : middle(points[index - 1]!, points[index]!);
    const end = index === points.length - 2 ? points.at(-1)! : middle(points[index]!, points[index + 1]!);
    out.push(...sampled([start, points[index]!, end]).slice(1));
  }
  return out;
}

/** The four sides of a box, in scene units. */
function sides(box: Box): { left: number; right: number; top: number; bottom: number } {
  return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height };
}


/** The bends a connector's `via` writes, in scene units, or null when it writes none or a point of no two numbers. */
function bendsOf(value: PropertyValue | undefined): Point[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const bends: Point[] = [];
  for (const each of value) {
    const one = point(each);
    if (!one) return null;
    bends.push([one[0], one[1]]);
  }
  return bends;
}

/** The side a connector's `from-side` or `to-side` names, or null. */
function sideOf(value: PropertyValue | undefined): Side | null {
  const word = text(value);
  return isSide(word) ? word : null;
}

/** Whether an elbow goes around a node of its view: a box, and not a line, a connector or the frame of a group. */
function obstructs(node: NodeFrame): boolean {
  return node.shape !== "line" && node.shape !== "connector" && node.shape !== "frame" && node.width > 0 && node.height > 0;
}
