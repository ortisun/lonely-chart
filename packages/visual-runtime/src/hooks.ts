// The hooks of a view in the player (design 30, decisions 11, 14 and 15): the callout that
// draws another view whole beside a region, and the dive that enters a view out of a region
// and the rise that returns to it. Each is drawn from the plan and the state alone: the same
// plan, path and time give the same frame (the architecture, rule 3).
import type { Hook } from "@lonely-chart/contracts";

import { clamp01, lerp } from "./easing.ts";
import type { Mark, PathMark, TextMark } from "./marks.ts";
import { token } from "./paint.ts";
import type { PlanIndex, Point, Rect } from "./plan.ts";

/** The room around the region and its callout that the camera keeps, in scene units. */
export const CALLOUT_MARGIN = 60;

/** The room between the panel of a callout and the view drawn in it, in scene units. */
export const CALLOUT_PADDING = 16;

/** The room between a region and its outline, in scene units. */
export const REGION_PADDING = 12;

/** The size of the caption of a callout, in scene units. */
export const CAPTION_SIZE = 28;

/** The width of the outline of a region and of the leader line, in scene units. */
export const HOOK_STROKE = 4;

/**
 * A placement of a node drawn from another view: scaled by `scale` from the origin of its
 * own view, then moved by `dx` and `dy`.
 */
export type Placement = readonly [scale: number, dx: number, dy: number];

/** The hook of a view by its name, or undefined when the view has none of that name. */
export function hookOf(index: PlanIndex, view: string | null, id: string): Hook | undefined {
  return index.view(view)?.hooks?.find((hook) => hook.id === id);
}

/** A rectangle of the plan, `[x, y, width, height]`, as a region. */
export function rectOf(value: readonly [number, number, number, number]): Rect {
  return { x: value[0], y: value[1], width: value[2], height: value[3] };
}

/** The smallest region that holds both. */
export function unionRect(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
}

/** A region grown by `margin` on every side. */
export function grow(region: Rect, margin: number): Rect {
  return { x: region.x - margin, y: region.y - margin, width: region.width + 2 * margin, height: region.height + 2 * margin };
}

/** A region grown around its center to the proportions of `shape`, so nothing is stretched. */
export function toShape(region: Rect, shape: Rect): Rect {
  const aspect = shape.width / shape.height;
  let { width, height } = region;
  if (width / height > aspect) height = width / aspect;
  else width = height * aspect;
  return { x: region.x + region.width / 2 - width / 2, y: region.y + region.height / 2 - height / 2, width, height };
}

/** The placement that draws the region `from` over the region `to`, of the same proportions. */
export function placing(from: Rect, to: Rect): Placement {
  const scale = to.width / from.width;
  return [scale, to.x - from.x * scale, to.y - from.y * scale];
}

/** A region of the view a placement draws from, where the placement draws it. */
export function placeRect(placement: Placement, region: Rect): Rect {
  const [scale, dx, dy] = placement;
  return { x: region.x * scale + dx, y: region.y * scale + dy, width: region.width * scale, height: region.height * scale };
}

/** One placement after another: `inner` first, then `outer`. */
export function compound(outer: Placement, inner: Placement | undefined): Placement {
  if (!inner) return outer;
  return [outer[0] * inner[0], outer[0] * inner[1] + outer[1], outer[0] * inner[2] + outer[2]];
}

/**
 * Where the camera stands while a callout is open: the region and the callout together,
 * with a margin, at the proportions of the view.
 */
export function calloutCamera(hook: Hook, whole: Rect): Rect {
  const region = rectOf(hook.region);
  if (!hook.callout) return toShape(grow(region, CALLOUT_MARGIN), whole);
  // The panel around the callout, and the line of its caption under it.
  const panel = grow(rectOf(hook.callout), CALLOUT_PADDING);
  const below = hook.caption ? CAPTION_SIZE * 1.6 : 0;
  const both = unionRect(region, { ...panel, height: panel.height + below });
  return toShape(grow(both, CALLOUT_MARGIN), whole);
}

/**
 * The camera between two regions at a progress, as a zoom: the size changes by the same
 * factor in each equal step of time, and the middle moves in step with the size, so a dive
 * neither rushes at its end nor drifts away from its region.
 */
export function zoomRect(from: Rect, to: Rect, progress: number): Rect {
  const p = clamp01(progress);
  if (from.width <= 0 || to.width <= 0 || Math.abs(from.width - to.width) < 1e-9) {
    return {
      x: lerp(from.x, to.x, p),
      y: lerp(from.y, to.y, p),
      width: lerp(from.width, to.width, p),
      height: lerp(from.height, to.height, p),
    };
  }
  const width = from.width * (to.width / from.width) ** p;
  const height = from.height * (to.height / from.height) ** p;
  // The share of the change of size already made, which the middle follows.
  const done = (from.width - width) / (from.width - to.width);
  const middle: Point = [
    lerp(from.x + from.width / 2, to.x + to.width / 2, done),
    lerp(from.y + from.height / 2, to.y + to.height / 2, done),
  ];
  return { x: middle[0] - width / 2, y: middle[1] - height / 2, width, height };
}

/**
 * The outline of a region, the leader line from it to its callout where the callout stands
 * now, `box`, and the caption under it, at an opacity.
 */
export function hookMarks(hook: Hook, opacity: number, box?: Rect): Mark[] {
  const region = grow(rectOf(hook.region), REGION_PADDING);
  const marks: Mark[] = [regionMark(`hook/${hook.id}/region`, rectOf(hook.region), opacity)];
  const place = box ?? (hook.callout ? rectOf(hook.callout) : undefined);
  if (place) {
    const callout = grow(place, CALLOUT_PADDING);
    const start = nearest(region, middleOf(callout));
    const end = nearest(callout, middleOf(region));
    marks.push(path(`hook/${hook.id}/leader`, `M${start[0]} ${start[1]}L${end[0]} ${end[1]}`, opacity));
    if (hook.caption) marks.push(caption(hook, callout, opacity));
  }
  return marks;
}

/** A share of a progress between two points of it, from 0 to 1. */
export function within(progress: number, start: number, end: number): number {
  return clamp01((progress - start) / (end - start));
}

/** The outline of a region in `color.focus`, a little outside it, at an opacity. */
export function regionMark(key: string, region: Rect, opacity: number): PathMark {
  return path(key, roundedRect(grow(region, REGION_PADDING), REGION_PADDING), opacity);
}

function path(key: string, d: string, opacity: number): PathMark {
  return {
    kind: "path",
    key,
    d,
    fill: token("focus"),
    fillOpacity: 0,
    stroke: token("focus"),
    strokeOpacity: opacity,
    strokeWidth: HOOK_STROKE,
    dash: null,
  };
}

/**
 * The size of a caption under a panel of a width: {@link CAPTION_SIZE}, or smaller when its
 * words would be wider than the panel, as in the sheet of a small stage. A letter of the bold
 * sans face is taken as half its size wide, a little more than it is on average.
 *
 * @example
 * captionSize("The refund policy", 960); // 28
 * captionSize("The refund page, as the customer fills it in", 280); // about 12.7
 */
export function captionSize(words: string, width: number): number {
  return Math.min(CAPTION_SIZE, width / (0.5 * Math.max(1, words.length)));
}

function caption(hook: Hook, panel: Rect, opacity: number): TextMark {
  const words = hook.caption ?? "";
  const size = captionSize(words, panel.width);
  return {
    kind: "text",
    key: `hook/${hook.id}/caption`,
    text: words,
    // Under the panel, one line below it: a text mark stands on the middle of its baseline.
    matrix: [1, 0, 0, 1, panel.x + panel.width / 2, panel.y + panel.height + size * 1.25],
    fontSize: size,
    family: "sans",
    weight: "bold",
    italic: false,
    fill: token("text.default"),
    opacity,
    drawn: 1,
  };
}

/** The words a callout shows in place of an image whose bytes the page does not have. */
export const IMAGE_MISSING = "The image is not with this plan.";

/**
 * The image of a hook of kind `image` in its callout: the picture at `box` from the address
 * the page gave for its path, or, with no address, the words {@link IMAGE_MISSING} in the
 * middle of the box.
 */
export function imageMark(hook: Hook, box: Rect, address: string | undefined, opacity: number): Mark {
  if (address !== undefined) {
    return {
      kind: "image",
      key: `hook/${hook.id}/image`,
      href: address,
      matrix: [1, 0, 0, 1, box.x, box.y],
      width: box.width,
      height: box.height,
      opacity,
      alt: hook.caption ?? "",
    };
  }
  return {
    kind: "text",
    key: `hook/${hook.id}/missing`,
    text: IMAGE_MISSING,
    matrix: [1, 0, 0, 1, box.x + box.width / 2, box.y + box.height / 2],
    fontSize: Math.min(CAPTION_SIZE, box.width / 20),
    family: "sans",
    weight: "normal",
    italic: false,
    fill: token("text.muted"),
    opacity,
    drawn: 1,
  };
}

function middleOf(region: Rect): Point {
  return [region.x + region.width / 2, region.y + region.height / 2];
}

/** The point of a region nearest a point outside it. */
function nearest(region: Rect, point: Point): Point {
  return [
    Math.min(Math.max(point[0], region.x), region.x + region.width),
    Math.min(Math.max(point[1], region.y), region.y + region.height),
  ];
}

/** A rounded rectangle in the commands the PDF export reads: M, L, H, V, C and Z. */
function roundedRect(region: Rect, radius: number): string {
  const { x, y, width: w, height: h } = region;
  const r = Math.min(radius, w / 2, h / 2);
  // The control points of a quarter of a circle drawn by one cubic curve.
  const k = r * (1 - 0.5523);
  return (
    `M${x + r} ${y}H${x + w - r}C${x + w - k} ${y} ${x + w} ${y + k} ${x + w} ${y + r}` +
    `V${y + h - r}C${x + w} ${y + h - k} ${x + w - k} ${y + h} ${x + w - r} ${y + h}` +
    `H${x + r}C${x + k} ${y + h} ${x} ${y + h - k} ${x} ${y + h - r}` +
    `V${y + r}C${x} ${y + k} ${x + k} ${y} ${x + r} ${y}Z`
  );
}
