// The SVG renderer: draws the frames of the visual runtime into one <svg> element. It keeps
// the three rules the renderer spike measured (docs/verification/2026-12-11-the-renderer-spike.md):
// a label too small to read is not drawn, a node outside the camera is not drawn, and a node
// moves by one `transform`. It writes text as text, never as markup (the threat model).
import { bracketPath, innerInset, notation, pagePath } from "./bpmn.ts";
import { type Outline, hatchOf, hatchPath, outlineOf, roughPath } from "./rough.ts";
import { badgeEdge, badgeInk, type Frame, documentPaint, imageAddress, type Mark, MARK_MARGIN, markPlate, keptColors, keptPlate, mixPaint, type NodeFrame, type Paint, type Rect, resolvePaint, SPOTLIGHT_DIM } from "@lonely-chart/visual-runtime";

const SVG = "http://www.w3.org/2000/svg";

/** The values of the theme that the renderer draws with, read from its tokens. */
export interface Theme {
  readonly canvas: string;
  readonly text: string;
  readonly muted: string;
  readonly nodeFill: string;
  readonly nodeStroke: string;
  readonly connector: string;
  /** The focus ring of the player, dashed outside the node. */
  readonly focus: string;
  /** The thick border of a spotlight, the token `color.spotlight`. */
  readonly spotlight: string;
  /** The thin outline of what is selected in the studio, the token `color.selection`. */
  readonly selection: string;
  /** The guides of alignment and equal gaps while something moves in the studio, the token `color.guide`. */
  readonly guide: string;
  readonly fontFamily: string;
  /** The monospaced family, for text a timeline draws as code. */
  readonly monoFamily: string;
  /** Handwriting, for the words a canvas writes in `font-family: hand-drawn`. */
  readonly handFamily: string;
  /** Every color token of the theme by its path under `color`, which resolves a paint. */
  readonly colors: Readonly<Record<string, string>>;
  readonly nodeStrokeWidth: number;
  readonly focusStrokeWidth: number;
  readonly connectorStrokeWidth: number;
  readonly radius: number;
}

/** A label whose letters would be smaller than this many pixels on screen is not drawn. */
export const SMALLEST_LABEL_PIXELS = 6;

/**
 * How far the ring of the keyboard cursor stands outside its node, in scene units. The ring is
 * dashed and outside the node, so it differs from a spotlight's solid stroke by its shape, not
 * by its color alone.
 */
export const CURSOR_GAP = 8;

/**
 * How far the outline of a selection stands outside its node, in pixels on screen (design 10,
 * decision 10). The outline is one pixel wide and square, so it differs from a spotlight's
 * thick border and from the cursor's dashed, rounded ring by its weight and shape.
 */
export const SELECTION_GAP_PIXELS = 4;

/** The side of a square handle of a selection, in pixels on screen (design 10, decision 10). */
export const HANDLE_PIXELS = 8;

/**
 * The side of the square a handle answers the pointer in, in pixels on screen: larger than the
 * handle, so it is a target of 24 pixels (WCAG 2.5.8) while it looks small.
 */
export const HANDLE_TARGET_PIXELS = 24;

/** The eight handles of a box, by the compass point each stands at, clockwise from the top left. */
export const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

/** A handle of a box: the compass point it stands at. */
export type Handle = (typeof HANDLES)[number];

/**
 * How far the round handle that turns a box stands up and to the right of the top right corner
 * of its outline, in pixels on screen along each axis, joined to the corner by a thin stem, as
 * draw.io places it. It is round where the eight others are square, so its shape says that it
 * does something else, and it stands off the middles of the sides, where the ports are.
 */
export const ROTATE_HANDLE_PIXELS = 24;

/** The four ports of a box, at the middles of its sides, from which a drag connects it (design 10, decision 17). */
export const PORTS = ["n", "e", "s", "w"] as const;

/** A port of a box: the side it stands on. */
export type Port = (typeof PORTS)[number];

/**
 * The width of a port on screen, in pixels: a dot filled with the color of the selection, round
 * like the handle that turns, which stands out as the blue arrows of draw.io do.
 */
export const PORT_PIXELS = 16;

/** The width, in pixels, of the circle around a port that answers the pointer. */
export const PORT_TARGET_PIXELS = 20;

/** How far a port stands outside the outline of its box, in pixels, when the box shows no handles. */
export const PORT_OFFSET_PIXELS = 14;

/**
 * How far a port stands outside the outline of a box that also shows its handles, in pixels:
 * beyond the target of the handle in the middle of the side, so that the box under the pointer
 * can be resized and connected at once, as a shape selected in draw.io shows its handles and
 * its arrows together.
 */
export const PORT_OFFSET_HANDLED_PIXELS = 28;

/**
 * What {@link Renderer.setConnecting} draws: the ports of the box `from`, and while a drag
 * goes on, a line from its `port` to the point `to` and the box `target` outlined as the
 * place to drop. Given a `route`, the line is that route, the connector as it will be drawn,
 * in place of the straight line; the target shows the middles of its four sides, the one of
 * `side` filled, as the end is fixed there; and a `ghost` is drawn as a dashed box, where a
 * drop on no box adds a copy.
 */
export interface Connecting {
  readonly from: string;
  readonly port?: Port | null;
  readonly to?: readonly [number, number] | null;
  readonly target?: string | null;
  /** The points of the connector a drop would make, in scene units. */
  readonly route?: readonly (readonly [number, number])[] | null;
  /** The side of `target` the end is fixed to, or null when its route chooses; absent, the target shows no side. */
  readonly side?: "top" | "right" | "bottom" | "left" | null;
  /** Where a drop on no box would add a copy, in scene units. */
  readonly ghost?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null;
}

/** The diameter, in pixels on screen, of the middle of a side of the box a connector is dragged to. */
export const SIDE_POINT_PIXELS = 8;

/** The diameter, in pixels on screen, of the middle of the side the end of a connector is fixed to. */
export const SIDE_POINT_CHOSEN_PIXELS = 12;

/**
 * A guide while something moves in the studio, in scene units: a `line` of alignment through
 * edges or centers that coincide, or a `gap`, a segment with a tick at each end, one of two
 * equal gaps.
 */
export interface Guide {
  readonly kind: "line" | "gap";
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

/** What {@link Renderer.setGuides} draws: the dots of a grid every `grid` scene units, and guides. */
export interface Guides {
  readonly grid?: number | null;
  readonly lines?: readonly Guide[];
}

/** The size of a dot of the grid, and the half length of the tick at each end of a gap, in pixels. */
export const GRID_DOT_PIXELS = 1.5;
export const GAP_TICK_PIXELS = 4;

/** The opacity of the tint inside the rectangle of a selection by area, so the boxes under it stay readable. */
export const MARQUEE_FILL_OPACITY = 0.08;

/** Which handles {@link Renderer.setHandles} draws: the eight that resize, the one that turns, and those of the route of a connector. */
export interface HandleKinds {
  readonly resize?: boolean;
  readonly rotate?: boolean;
  /** For a connector: a handle on each end and on each bend, and one halfway between each two, which adds a bend. */
  readonly route?: boolean;
}

/**
 * The width of a handle of the route of a connector on screen, in pixels: an end, drawn in the
 * color of the canvas with the outline of the selection, as Excalidraw draws the ends of a
 * selected arrow, and a bend, filled with the color of the selection, as draw.io fills a
 * waypoint, so the two differ by their fill as well as by their place.
 */
export const ROUTE_HANDLE_PIXELS = 10;

/**
 * The width of the handle that adds a bend, halfway between two points of a route, in pixels:
 * smaller and fainter than an end or a bend, as Excalidraw draws the middle of a segment.
 */
export const INSERT_HANDLE_PIXELS = 8;

/** The opacity of the handle that adds a bend, until the pointer is on it. */
export const INSERT_HANDLE_OPACITY = 0.6;

/** Where the handles of the route of a connector stand, in scene units. */
export interface RouteHandles {
  /** Its start and its end. */
  readonly ends: readonly [readonly [number, number], readonly [number, number]];
  /** Its bends, in the order it passes through them. */
  readonly bends: readonly (readonly [number, number])[];
  /** Halfway along the line between each two of its ends and bends: the handle before the bend of the same index adds a bend there. */
  readonly inserts: readonly (readonly [number, number])[];
}

/**
 * Where the handles of the route of a connector stand: on its two ends, on each bend, and
 * halfway along the line it draws between each two of those, so each handle stands on the line.
 *
 * @example
 * routeHandles({ ...connector, points: [[0, 0], [100, 0], [100, 100]], bends: [[100, 0]] });
 * // { ends: [[0, 0], [100, 100]], bends: [[100, 0]], inserts: [[50, 0], [100, 50]] }
 */
export function routeHandles(node: Pick<NodeFrame, "points" | "bends">): RouteHandles {
  const points = node.points;
  const first = points[0] ?? [0, 0];
  const last = points.at(-1) ?? first;
  const bends = node.bends ?? [];
  const control = [first, ...bends, last];
  const inserts: (readonly [number, number])[] = [];
  let from = 0;
  for (let index = 0; index + 1 < control.length; index += 1) {
    const target = control[index + 1] as readonly [number, number];
    // The point of the line nearest the next end or bend, after the one before it.
    let to = index + 2 === control.length ? points.length - 1 : from;
    if (index + 2 < control.length) {
      let best = Infinity;
      for (let at = from; at < points.length; at += 1) {
        const point = points[at] as readonly [number, number];
        const away = Math.hypot(point[0] - target[0], point[1] - target[1]);
        if (away < best) {
          best = away;
          to = at;
        }
      }
    }
    const piece = points.slice(from, to + 1);
    const start = control[index] as readonly [number, number];
    inserts.push(piece.length >= 2 ? halfway(piece) : [(start[0] + target[0]) / 2, (start[1] + target[1]) / 2]);
    from = to;
  }
  return { ends: [first, last], bends, inserts };
}


const HANDLE_CURSORS: Readonly<Record<Handle, string>> = {
  nw: "nwse-resize",
  n: "ns-resize",
  ne: "nesw-resize",
  e: "ew-resize",
  se: "nwse-resize",
  s: "ns-resize",
  sw: "nesw-resize",
  w: "ew-resize",
};

/** A renderer that draws frames into one SVG element, keeping its elements between frames. */
export interface Renderer {
  /** Draw a frame. Nodes are matched to the elements of the last frame by their key. */
  render(frame: Frame): void;
  /** The size of the element on screen, in pixels, which decides which labels are readable. */
  setViewport(width: number, height: number): void;
  /**
   * Draw with another theme from the next frame on. Every node is drawn again by the next
   * {@link Renderer.render}, so render the current frame after it.
   *
   * @example
   * renderer.setTheme(themeFromTokens(darkTokens));
   * renderer.render(frame); // the same frame, in the dark theme
   */
  setTheme(theme: Theme): void;
  /**
   * Draw the ring of the keyboard cursor around the node with this key from the next frame on,
   * or no ring with null. A frame without that node draws no ring.
   *
   * @example
   * renderer.setCursor("transport");
   * renderer.render(frame); // a dashed ring around Transport
   */
  setCursor(key: string | null): void;
  /**
   * Outline the nodes with these keys from the next frame on, as the studio shows what is
   * selected; an empty list outlines nothing. A key the frame does not have is skipped.
   *
   * @example
   * renderer.setSelection(["transport"]);
   * renderer.render(frame); // a thin square outline 4 pixels outside Transport
   */
  setSelection(keys: readonly string[]): void;
  /**
   * Draw the handles of the box with this key from the next frame on, or none with null:
   * with `resize`, the eight square handles of design 10, decision 10, each an element with
   * `data-handle` set to its compass point (`nw`, `n`, ... `w`) that answers the pointer in a
   * square of {@link HANDLE_TARGET_PIXELS} and shows the cursor of its direction; with
   * `rotate`, a round handle {@link ROTATE_HANDLE_PIXELS} up and to the right of the top
   * right corner, `data-handle` set to `rotate`. Both kinds by default. The handles turn with a turned box, which gets no
   * square handles; a line or a connector gets none.
   *
   * @example
   * renderer.setSelection(["transport"]);
   * renderer.setHandles("transport");
   * renderer.render(frame); // the outline of Transport with eight square handles and a round one
   */
  setHandles(key: string | null, kinds?: HandleKinds): void;
  /**
   * Draw the four ports of a box from the next frame on, {@link PORT_OFFSET_PIXELS} outside
   * the middles of its outline, each a dot with `data-port` set to its side that answers the
   * pointer in a circle of {@link PORT_TARGET_PIXELS}, or {@link PORT_OFFSET_HANDLED_PIXELS}
   * outside when the box also shows its handles; with `port` and `to`, a dashed line from that
   * port to the point; with `target`, a thick outline around that box, the place to drop. Nothing with null.
   *
   * @example
   * renderer.setConnecting({ from: "sender", port: "e", to: [1200, 540], target: "receiver" });
   * renderer.render(frame); // the ports of Sender, a line from its right to the point, Receiver outlined
   */
  setConnecting(state: Connecting | null): void;
  /**
   * Draw, from the next frame on, the grid of a drag behind the nodes, a dot of
   * {@link GRID_DOT_PIXELS} every `grid` scene units across the camera, and the guides over
   * them in `color.guide`, lines one pixel wide and gaps with a tick of
   * {@link GAP_TICK_PIXELS} at each end; nothing with null. The guides take no pointer.
   *
   * @example
   * renderer.setGuides({ grid: 20, lines: [{ kind: "line", x1: 760, y1: 100, x2: 760, y2: 980 }] });
   * renderer.render(frame); // dots every 20 units behind the boxes, a guide down their left edges
   */
  setGuides(state: Guides | null): void;
  /**
   * Draw, from the next frame on, the rectangle of a selection by area, in scene units: a
   * dashed outline of one pixel in `color.selection` over a tint of it, as Excalidraw and
   * draw.io draw the rubber band of a drag over the empty canvas; nothing with null. It takes
   * no pointer.
   *
   * @example
   * renderer.setMarquee({ x: 100, y: 100, width: 600, height: 300 });
   * renderer.render(frame); // a dashed, tinted rectangle over the boxes it would select
   */
  setMarquee(area: Rect | null): void;
  /**
   * Leave out, from the next frame on, the words of the node `key`, while an editor types them
   * in a field over it, as Excalidraw shows only the words being typed; all words with null.
   *
   * @example
   * renderer.setHiddenWords("transport");
   * renderer.render(frame); // Transport drawn without its words
   */
  setHiddenWords(key: string | null): void;
  /** The number of node elements on screen, for tests and measurements. */
  readonly drawn: number;
  /** Remove everything the renderer added. */
  dispose(): void;
}

interface DrawnMark {
  readonly element: SVGElement;
  readonly kind: Mark["kind"];
  last: string;
}

/** How wide on screen, in pixels, the band along a connector or a line is that takes the pointer. */
export const LINE_HIT_WIDTH = 12;

interface Drawn {
  readonly group: SVGGElement;
  shape: SVGElement | null;
  shapeKind: string;
  /** The dashed lifeline under a participant of a sequence diagram. */
  lifeline: SVGPolylineElement | null;
  /**
   * What takes the pointer, painted nowhere: the rectangle over the box of an asset, so a press
   * inside a drawing of lines selects it, or a wide line along a connector, so a press near its
   * thin line does.
   */
  hit: SVGElement | null;
  /**
   * The notation of BPMN over the shape: the inner line of a double outline, then the
   * outlined, filled and cut layers of its markers; null until a box needs them.
   */
  notation: SVGPathElement[] | null;
  /**
   * The drawn look of a box or a line (design 14), over its shape, which keeps the ground and
   * takes the pointer: the lines of its fill, then its outline by hand; null until one needs them.
   */
  drawn: { readonly hatch: SVGPathElement; readonly line: SVGPathElement } | null;
  labels: SVGTextElement[];
  last: string;
}

/**
 * The small triangle inside a port, pointing away from its box: its tip `size` beyond the
 * middle of the port, its base `size` before it.
 *
 * @example
 * portArrow("e", 100, 50, 4); // "M 96 46 L 104 50 L 96 54 Z"
 */
export function portArrow(port: Port, x: number, y: number, size: number): string {
  const [dx, dy] = port === "e" ? [1, 0] : port === "w" ? [-1, 0] : port === "s" ? [0, 1] : [0, -1];
  const r = (value: number) => Math.round(value * 100) / 100;
  const [backX, backY] = [x - dx * size, y - dy * size];
  return `M ${r(backX - dy * size)} ${r(backY - dx * size)} L ${r(x + dx * size)} ${r(y + dy * size)} L ${r(backX + dy * size)} ${r(backY + dx * size)} Z`;
}

/**
 * The outline of a diamond of `width` by `height` with round corners, as Excalidraw draws
 * one: each corner cut at `radius` along both of its sides, or at a quarter of a side when
 * that is shorter, and joined by a quadratic curve through the corner.
 *
 * @example
 * roundDiamond(400, 280, 12); // "M 190.169 6.882 Q 200 0 209.831 6.882 L 390.169 133.118 Q 400 140 ..."
 */
export function roundDiamond(width: number, height: number, radius: number): string {
  const corners: readonly (readonly [number, number])[] = [
    [width / 2, 0],
    [width, height / 2],
    [width / 2, height],
    [0, height / 2],
  ];
  const side = Math.hypot(width / 2, height / 2);
  const cut = side > 0 ? Math.min(radius, side / 4) / side : 0;
  const toward = (from: readonly [number, number], to: readonly [number, number]): string =>
    `${round(from[0] + (to[0] - from[0]) * cut)} ${round(from[1] + (to[1] - from[1]) * cut)}`;
  let path = "";
  corners.forEach((corner, at) => {
    const before = corners[(at + 3) % 4] as readonly [number, number];
    const after = corners[(at + 1) % 4] as readonly [number, number];
    path += `${at === 0 ? "M" : "L"} ${toward(corner, before)} Q ${round(corner[0])} ${round(corner[1])} ${toward(corner, after)} `;
  });
  return `${path}Z`;
}

/** A circle of radius 4.5 in the box of a tip, in four cubic curves, which every exporter reads. */
const CIRCLE = "M 9.5 5 C 9.5 7.485 7.485 9.5 5 9.5 C 2.515 9.5 0.5 7.485 0.5 5 C 0.5 2.515 2.515 0.5 5 0.5 C 7.485 0.5 9.5 2.515 9.5 5 z";

/** The width of the stroke of a tip drawn in outline or in lines, in the units of its box of 10: about the width of its line. */
export const TIP_LINE = 1.2;

/**
 * How a tip is painted: `ink`, filled in the color of its line; `outline`, stroked in it and
 * filled with the canvas, which hides the line under it, as the hollow arrowheads of
 * Excalidraw; `lines`, stroked only, as a bar or a crow's foot.
 */
export type TipPaint = "ink" | "outline" | "lines";

/**
 * The tips of a connector in a box of 10 by 10 whose middle line meets the end of the line at
 * `refX`: an arrow, an open arrow for an asynchronous message and a cross (design 23), then
 * the arrowheads of Excalidraw, a triangle, a bar, a circle and a diamond, filled or in
 * outline, and the crow's feet of an entity diagram.
 */
export const TIPS: ReadonlyArray<{ readonly id: string; readonly head: string; readonly d: string; readonly refX: string; readonly paint: TipPaint }> = [
  { id: "lc-arrow", head: "arrow", d: "M 0 0 L 10 5 L 0 10 L 3 5 z", refX: "9", paint: "ink" },
  { id: "lc-open", head: "open", d: "M 0 0 L 10 5 L 0 10 L 0 8 L 7 5 L 0 2 z", refX: "9", paint: "ink" },
  { id: "lc-triangle", head: "triangle", d: "M 0 0.5 L 10 5 L 0 9.5 z", refX: "9", paint: "ink" },
  { id: "lc-triangle-outline", head: "triangle-outline", d: "M 0.6 1.2 L 9 5 L 0.6 8.8 z", refX: "9", paint: "outline" },
  { id: "lc-bar", head: "bar", d: "M 8 0 L 9.5 0 L 9.5 10 L 8 10 z", refX: "9.5", paint: "ink" },
  { id: "lc-circle", head: "circle", d: CIRCLE, refX: "9.5", paint: "ink" },
  { id: "lc-circle-outline", head: "circle-outline", d: CIRCLE, refX: "9.5", paint: "outline" },
  { id: "lc-diamond", head: "diamond", d: "M 0 5 L 5 1.5 L 10 5 L 5 8.5 z", refX: "10", paint: "ink" },
  { id: "lc-diamond-outline", head: "diamond-outline", d: "M 0.6 5 L 5 1.9 L 9.4 5 L 5 8.1 z", refX: "9.4", paint: "outline" },
  { id: "lc-crowfoot-one", head: "crowfoot-one", d: "M 6 0.5 L 6 9.5", refX: "10", paint: "lines" },
  { id: "lc-crowfoot-many", head: "crowfoot-many", d: "M 2 5 L 10 0.5 M 2 5 L 10 5 M 2 5 L 10 9.5", refX: "10", paint: "lines" },
  { id: "lc-crowfoot-one-or-many", head: "crowfoot-one-or-many", d: "M 1.5 0.5 L 1.5 9.5 M 4 5 L 10 0.5 M 4 5 L 10 5 M 4 5 L 10 9.5", refX: "10", paint: "lines" },
  { id: "lc-cross", head: "cross", d: "M 1 0 L 5 4 L 9 0 L 10 1 L 6 5 L 10 9 L 9 10 L 5 6 L 1 10 L 0 9 L 4 5 L 0 1 z", refX: "5", paint: "ink" },
  // The ends a drawing of Draw.io or Excalidraw gives (design 30).
  { id: "lc-hollow-triangle", head: "hollow-triangle", d: "M 0.6 1.2 L 9 5 L 0.6 8.8 z", refX: "9", paint: "outline" },
  { id: "lc-hollow-diamond", head: "hollow-diamond", d: "M 0.6 5 L 5 1.9 L 9.4 5 L 5 8.1 z", refX: "9.4", paint: "outline" },
  { id: "lc-hollow-circle", head: "hollow-circle", d: CIRCLE, refX: "9.5", paint: "outline" },
  { id: "lc-slash", head: "slash", d: "M 4 10 L 8.5 0 L 10 0.7 L 5.5 10.7 z", refX: "7", paint: "ink" },
];

/**
 * The length of the tip of a connector, in widths of its line: 8, so the arrowhead of a
 * connector of 3 units is 24 units long and reads at the size a whole view is shown, as the
 * arrowheads of Excalidraw and draw.io stand several times wider than their line.
 */
export const TIP_STROKES = 8;

/**
 * The dots of a dotted connector or line, in scene units: dashes of no length, which the round
 * end of the line draws as dots.
 */
export const DOTS = "0 9";

/** The dashes of a dashed connector and of a lifeline, in scene units. */
export const DASH = "10 6";

/** Make a renderer that draws into an `<svg>` element, which it owns from now on. */
export function createRenderer(svg: SVGSVGElement, initial: Theme): Renderer {
  let theme = initial;
  const document = svg.ownerDocument;
  const make = <K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] =>
    document.createElementNS(SVG, name);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("role", "img");
  const defs = make("defs");
  // The tips in the color of a connector, made when a connector first needs them: those of
  // the theme's connector are `lc-<head>`, those of a color a connector writes
  // `lc-<head>-<color>`, so a tip is the color of its line, as in Excalidraw.
  const tips = new Map<string, { readonly path: SVGPathElement; readonly paint: TipPaint; readonly color: string | null }>();
  const paintTip = (tip: { readonly path: SVGPathElement; readonly paint: TipPaint; readonly color: string | null }): void => {
    const ink = tip.color ?? theme.connector;
    tip.path.setAttribute("fill", tip.paint === "ink" ? ink : tip.paint === "outline" ? theme.canvas : "none");
    if (tip.paint === "ink") return;
    tip.path.setAttribute("stroke", ink);
    tip.path.setAttribute("stroke-width", String(TIP_LINE));
    tip.path.setAttribute("stroke-linejoin", "round");
  };
  const tipOf = (kind: (typeof TIPS)[number], color: string | null): string => {
    const id = color === null ? kind.id : `${kind.id}-${color.replace(/[^\w]/g, "").toLowerCase()}`;
    if (tips.has(id)) return id;
    const marker = make("marker");
    marker.setAttribute("id", id);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", kind.refX);
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", String(TIP_STROKES));
    marker.setAttribute("markerHeight", String(TIP_STROKES));
    marker.setAttribute("orient", "auto-start-reverse");
    const path = make("path");
    path.setAttribute("d", kind.d);
    marker.append(path);
    defs.append(marker);
    const tip = { path, paint: kind.paint, color };
    paintTip(tip);
    tips.set(id, tip);
    return id;
  };
  for (const kind of TIPS.filter((each) => ["arrow", "open", "cross"].includes(each.head))) tipOf(kind, null);
  const background = make("rect");
  background.setAttribute("x", "-100000");
  background.setAttribute("y", "-100000");
  background.setAttribute("width", "200000");
  background.setAttribute("height", "200000");
  // The grid of a drag, behind the nodes: a pattern of dots in a rectangle over the camera.
  const gridPattern = make("pattern");
  gridPattern.setAttribute("id", "lc-grid");
  gridPattern.setAttribute("patternUnits", "userSpaceOnUse");
  const gridDot = make("circle");
  gridPattern.append(gridDot);
  defs.append(gridPattern);
  const gridLayer = make("rect");
  gridLayer.dataset["grid"] = "";
  gridLayer.setAttribute("pointer-events", "none");
  gridLayer.setAttribute("fill", "url(#lc-grid)");
  gridLayer.setAttribute("display", "none");
  const layer = make("g");
  // The marks of a timeline are drawn over the nodes of a story.
  const markLayer = make("g");
  markLayer.setAttribute("stroke-linejoin", "round");
  const ring = make("rect");
  ring.dataset["cursor"] = "";
  ring.setAttribute("fill", "none");
  ring.setAttribute("stroke-dasharray", "10 6");
  ring.setAttribute("vector-effect", "non-scaling-stroke");
  ring.setAttribute("pointer-events", "none");
  ring.setAttribute("display", "none");
  const selectionLayer = make("g");
  selectionLayer.dataset["selection"] = "";
  selectionLayer.setAttribute("fill", "none");
  selectionLayer.setAttribute("pointer-events", "none");
  // The handles take the pointer, so they are drawn over everything, apart from the outline.
  const handleLayer = make("g");
  handleLayer.dataset["handles"] = "";
  // The ports and the line of a connection, over the handles: they take the pointer too.
  const connectLayer = make("g");
  connectLayer.dataset["connect"] = "";
  // The guides of a drag, over the outline of what moves.
  const guideLayer = make("g");
  guideLayer.dataset["guides"] = "";
  guideLayer.setAttribute("pointer-events", "none");
  // The rectangle of a selection by area, drawn while the pointer drags over the empty canvas.
  const marqueeBox = make("rect");
  marqueeBox.dataset["marquee"] = "";
  marqueeBox.setAttribute("pointer-events", "none");
  marqueeBox.setAttribute("stroke-width", "1");
  marqueeBox.setAttribute("stroke-dasharray", "4 3");
  marqueeBox.setAttribute("fill-opacity", String(MARQUEE_FILL_OPACITY));
  marqueeBox.setAttribute("vector-effect", "non-scaling-stroke");
  marqueeBox.setAttribute("display", "none");
  svg.append(defs, background, gridLayer, layer, markLayer, selectionLayer, guideLayer, marqueeBox, ring, handleLayer, connectLayer);
  let guides: Guides | null = null;
  let marquee: Rect | null = null;
  let connecting: Connecting | null = null;
  // The box whose handles the last frame drew, whose ports then stand beyond them.
  let handlesOn: string | null = null;
  let cursor: string | null = null;
  let hiddenWords: string | null = null;
  let selected: readonly string[] = [];
  let handled: string | null = null;
  let handleKinds: HandleKinds = { resize: true, rotate: true };

  const drawn = new Map<string, Drawn>();
  const drawnMarks = new Map<string, DrawnMark>();
  const paint = (value: Paint): string => resolvePaint(value, theme.colors);
  let pixelWidth = 0;
  let count = 0;
  // The color behind the nodes of the frame being drawn, which a product mark is measured against.
  let ground = theme.canvas;

  function render(frame: Frame): void {
    const camera = frame.camera;
    svg.setAttribute("viewBox", `${camera.x} ${camera.y} ${camera.width} ${camera.height}`);
    ground = frame.background === null ? theme.canvas : paint(frame.background);
    background.setAttribute("fill", ground);
    // A tip in outline is filled with the ground, so the line does not show through it.
    for (const tip of tips.values()) if (tip.paint === "outline") setAttribute(tip.path, "fill", ground);
    // Pixels for one scene unit; 0 when the size on screen is not known, and then every
    // label is drawn.
    const scale = pixelWidth > 0 ? pixelWidth / camera.width : 0;
    const seen = new Set<string>();
    let previous: Element | null = null;
    count = 0;
    for (const node of frame.nodes) {
      if (!inside(node, camera)) continue;
      seen.add(node.key);
      let entry = drawn.get(node.key);
      if (!entry) {
        const group = make("g");
        group.dataset["key"] = node.key;
        entry = { group, shape: null, shapeKind: "", lifeline: null, hit: null, notation: null, drawn: null, labels: [], last: "" };
        drawn.set(node.key, entry);
      }
      // A node of another view is drawn at the scale of its placement, which decides, as
      // for any node, whether its labels are large enough to draw.
      update(entry, node, node.place ? scale * node.place[0] : scale);
      // Keep the order of the frame, moving an element only when it is out of place.
      const wanted: Element | null = previous ? previous.nextElementSibling : layer.firstElementChild;
      if (wanted !== entry.group) {
        layer.insertBefore(entry.group, wanted);
      }
      previous = entry.group;
      count += 1;
    }
    for (const [key, entry] of drawn) {
      if (!seen.has(key)) {
        entry.group.remove();
        drawn.delete(key);
      }
    }
    renderMarks(frame.marks);
    placeSelection(frame, scale);
    placeGuides(frame, scale);
    placeMarquee();
    placeRing(frame);
  }

  function placeMarquee(): void {
    if (!marquee) {
      setAttribute(marqueeBox, "display", "none");
      return;
    }
    setAttribute(marqueeBox, "display", "inline");
    setAttribute(marqueeBox, "x", String(round(marquee.x)));
    setAttribute(marqueeBox, "y", String(round(marquee.y)));
    setAttribute(marqueeBox, "width", String(round(marquee.width)));
    setAttribute(marqueeBox, "height", String(round(marquee.height)));
    setAttribute(marqueeBox, "stroke", theme.selection);
    setAttribute(marqueeBox, "fill", theme.selection);
  }

  function placeGuides(frame: Frame, scale: number): void {
    const unit = 1 / (scale > 0 ? scale : 1);
    const grid = guides?.grid ?? null;
    if (grid && grid > 0) {
      const camera = frame.camera;
      setAttribute(gridPattern, "width", String(grid));
      setAttribute(gridPattern, "height", String(grid));
      setAttribute(gridDot, "cx", "0");
      setAttribute(gridDot, "cy", "0");
      setAttribute(gridDot, "r", String(round((GRID_DOT_PIXELS / 2) * unit)));
      setAttribute(gridDot, "fill", theme.muted);
      setAttribute(gridLayer, "x", String(round(camera.x)));
      setAttribute(gridLayer, "y", String(round(camera.y)));
      setAttribute(gridLayer, "width", String(round(camera.width)));
      setAttribute(gridLayer, "height", String(round(camera.height)));
      setAttribute(gridLayer, "opacity", "0.5");
      setAttribute(gridLayer, "display", "inline");
    } else {
      setAttribute(gridLayer, "display", "none");
    }
    const lines = guides?.lines ?? [];
    const tick = GAP_TICK_PIXELS * unit;
    const parts: [number, number, number, number, string][] = [];
    for (const guide of lines) {
      parts.push([guide.x1, guide.y1, guide.x2, guide.y2, guide.kind]);
      if (guide.kind === "gap") {
        // A tick across each end of the gap.
        const upright = guide.x1 === guide.x2;
        for (const [x, y] of [
          [guide.x1, guide.y1],
          [guide.x2, guide.y2],
        ] as const) {
          parts.push(upright ? [x - tick, y, x + tick, y, "tick"] : [x, y - tick, x, y + tick, "tick"]);
        }
      }
    }
    parts.forEach(([x1, y1, x2, y2, kind], at) => {
      const line = (guideLayer.children[at] as SVGLineElement | undefined) ?? guideLayer.appendChild(make("line"));
      setAttribute(line, "x1", String(round(x1)));
      setAttribute(line, "y1", String(round(y1)));
      setAttribute(line, "x2", String(round(x2)));
      setAttribute(line, "y2", String(round(y2)));
      setAttribute(line, "stroke", theme.guide);
      setAttribute(line, "stroke-width", "1");
      setAttribute(line, "vector-effect", "non-scaling-stroke");
      line.dataset["guide"] = kind;
    });
    while (guideLayer.children.length > parts.length) guideLayer.lastElementChild?.remove();
  }

  function placeSelection(frame: Frame, scale: number): void {
    // Scene units for the gap on screen; without a size on screen, one unit a pixel.
    const gap = SELECTION_GAP_PIXELS / (scale > 0 ? scale : 1);
    const outlines: SVGRectElement[] = [];
    for (const key of selected) {
      const node = frame.nodes.find((candidate) => candidate.key === key);
      if (!node || !inside(node, frame.camera)) continue;
      const box = boundsOf(node);
      const outline = (selectionLayer.children[outlines.length] as SVGRectElement | undefined) ?? selectionLayer.appendChild(make("rect"));
      setAttribute(outline, "x", String(round(box.x - gap)));
      setAttribute(outline, "y", String(round(box.y - gap)));
      setAttribute(outline, "width", String(round(box.width + 2 * gap)));
      setAttribute(outline, "height", String(round(box.height + 2 * gap)));
      setAttribute(outline, "stroke", theme.selection);
      setAttribute(outline, "stroke-width", "1");
      setAttribute(outline, "vector-effect", "non-scaling-stroke");
      setAttribute(outline, "pointer-events", "none");
      setAttribute(outline, "transform", turn(node));
      outlines.push(outline);
    }
    while (selectionLayer.children.length > outlines.length) selectionLayer.lastElementChild?.remove();
    placeHandles(frame, scale, gap);
    placeConnecting(frame, scale, gap);
  }

  function placeConnecting(frame: Frame, scale: number, gap: number): void {
    const node = connecting ? frame.nodes.find((candidate) => candidate.key === connecting?.from) : undefined;
    if (!connecting || !node || node.points.length > 0) {
      connectLayer.replaceChildren();
      return;
    }
    const unit = 1 / (scale > 0 ? scale : 1);
    const offset = gap + (handlesOn === node.key ? PORT_OFFSET_HANDLED_PIXELS : PORT_OFFSET_PIXELS) * unit;
    const center: [number, number] = [node.x + node.width / 2, node.y + node.height / 2];
    const local: Readonly<Record<Port, readonly [number, number]>> = {
      n: [center[0], node.y - offset],
      e: [node.x + node.width + offset, center[1]],
      s: [center[0], node.y + node.height + offset],
      w: [node.x - offset, center[1]],
    };
    if (connectLayer.childElementCount === 0) {
      const target = make("rect");
      target.dataset["dropTarget"] = "";
      target.setAttribute("fill", "none");
      target.setAttribute("stroke-width", "3");
      target.setAttribute("vector-effect", "non-scaling-stroke");
      target.setAttribute("pointer-events", "none");
      const line = make("line");
      line.dataset["connectLine"] = "";
      line.setAttribute("stroke-width", "2");
      line.setAttribute("stroke-dasharray", "6 4");
      line.setAttribute("vector-effect", "non-scaling-stroke");
      line.setAttribute("pointer-events", "none");
      const ports = make("g");
      for (const port of PORTS) {
        const area = make("circle");
        area.dataset["port"] = port;
        area.setAttribute("fill", "transparent");
        area.setAttribute("pointer-events", "all");
        area.setAttribute("cursor", "crosshair");
        const dot = make("circle");
        dot.dataset["port"] = port;
        dot.setAttribute("stroke-width", "1.5");
        dot.setAttribute("vector-effect", "non-scaling-stroke");
        dot.setAttribute("pointer-events", "all");
        dot.setAttribute("cursor", "crosshair");
        // An arrow inside the dot points away from the box, as draw.io's arrows do: a click
        // there adds a connected copy that way, a drag connects.
        const arrow = make("path");
        arrow.dataset["portArrow"] = port;
        arrow.setAttribute("pointer-events", "none");
        ports.append(area, dot, arrow);
      }
      const route = make("polyline");
      route.dataset["connectRoute"] = "";
      route.setAttribute("fill", "none");
      route.setAttribute("stroke-width", "2");
      route.setAttribute("stroke-dasharray", "6 4");
      route.setAttribute("stroke-linejoin", "round");
      route.setAttribute("vector-effect", "non-scaling-stroke");
      route.setAttribute("pointer-events", "none");
      const ghost = make("rect");
      ghost.dataset["dropGhost"] = "";
      ghost.setAttribute("stroke-width", "1.5");
      ghost.setAttribute("stroke-dasharray", "6 4");
      ghost.setAttribute("vector-effect", "non-scaling-stroke");
      ghost.setAttribute("pointer-events", "none");
      const sides = make("g");
      for (const side of ["top", "right", "bottom", "left"] as const) {
        const point = make("circle");
        point.dataset["sidePoint"] = side;
        point.setAttribute("stroke-width", "1.5");
        point.setAttribute("vector-effect", "non-scaling-stroke");
        point.setAttribute("pointer-events", "none");
        sides.append(point);
      }
      // The route runs under the ports, so that their arrows stay clear.
      connectLayer.append(target, line, route, ghost, ports, sides);
    }
    const [targetBox, line, routeLine, ghostBox, ports, sidePoints] = [...connectLayer.children] as [SVGRectElement, SVGLineElement, SVGPolylineElement, SVGRectElement, SVGGElement, SVGGElement];
    setAttribute(ports, "transform", turn(node));
    // An end of a connector dragged onto this box: its ports would cover the tip.
    setAttribute(ports, "display", connecting.target === connecting.from ? "none" : "inline");
    PORTS.forEach((port, at) => {
      const [x, y] = local[port];
      for (const [circle, radius] of [
        [ports.children[at * 3], (PORT_TARGET_PIXELS / 2) * unit],
        [ports.children[at * 3 + 1], (PORT_PIXELS / 2) * unit],
      ] as const) {
        if (!circle) continue;
        setAttribute(circle, "cx", String(round(x)));
        setAttribute(circle, "cy", String(round(y)));
        setAttribute(circle, "r", String(round(radius)));
      }
      const dot = ports.children[at * 3 + 1];
      if (dot) {
        setAttribute(dot, "fill", theme.selection);
        setAttribute(dot, "stroke", theme.canvas);
      }
      const arrow = ports.children[at * 3 + 2];
      if (arrow) {
        setAttribute(arrow, "d", portArrow(port, x, y, (PORT_PIXELS / 4) * unit));
        setAttribute(arrow, "fill", theme.canvas);
      }
    });
    // The line leaves the port where it stands on screen, the box turned or not.
    const pressed = connecting.port ? local[connecting.port] : null;
    const route = connecting.route && connecting.route.length >= 2 ? connecting.route : null;
    if (route) {
      setAttribute(routeLine, "points", route.map(([x, y]) => `${round(x)},${round(y)}`).join(" "));
      setAttribute(routeLine, "stroke", theme.selection);
      setAttribute(routeLine, "display", "inline");
    } else {
      setAttribute(routeLine, "display", "none");
    }
    const ghost = connecting.ghost ?? null;
    if (ghost) {
      setAttribute(ghostBox, "x", String(round(ghost.x)));
      setAttribute(ghostBox, "y", String(round(ghost.y)));
      setAttribute(ghostBox, "width", String(round(ghost.width)));
      setAttribute(ghostBox, "height", String(round(ghost.height)));
      setAttribute(ghostBox, "stroke", theme.selection);
      setAttribute(ghostBox, "fill", theme.selection);
      setAttribute(ghostBox, "fill-opacity", "0.08");
      setAttribute(ghostBox, "display", "inline");
    } else {
      setAttribute(ghostBox, "display", "none");
    }
    if (pressed && connecting.to && !route) {
      const [from] = turned([pressed], node);
      setAttribute(line, "x1", String(round(from?.[0] ?? 0)));
      setAttribute(line, "y1", String(round(from?.[1] ?? 0)));
      setAttribute(line, "x2", String(round(connecting.to[0])));
      setAttribute(line, "y2", String(round(connecting.to[1])));
      setAttribute(line, "stroke", theme.selection);
      setAttribute(line, "display", "inline");
    } else {
      setAttribute(line, "display", "none");
    }
    const target = connecting.target ? frame.nodes.find((candidate) => candidate.key === connecting?.target) : undefined;
    if (target && target.points.length === 0) {
      const box = boundsOf(target);
      setAttribute(targetBox, "x", String(round(box.x - gap)));
      setAttribute(targetBox, "y", String(round(box.y - gap)));
      setAttribute(targetBox, "width", String(round(box.width + 2 * gap)));
      setAttribute(targetBox, "height", String(round(box.height + 2 * gap)));
      setAttribute(targetBox, "transform", turn(target));
      setAttribute(targetBox, "stroke", theme.selection);
      setAttribute(targetBox, "display", "inline");
    } else {
      setAttribute(targetBox, "display", "none");
    }
    // While a connector is dragged to a box, the middles of its sides show where the end can be
    // fixed, as draw.io shows its connection points; the one it is fixed to is filled.
    const showSides = target !== undefined && target.points.length === 0 && connecting.side !== undefined;
    const middles = target ? sideMiddles(boundsOf(target)) : null;
    for (const point of [...sidePoints.children] as SVGCircleElement[]) {
      const side = point.dataset["sidePoint"] as keyof NonNullable<typeof middles>;
      const at = middles?.[side];
      if (!showSides || !at) {
        setAttribute(point, "display", "none");
        continue;
      }
      const chosen = connecting.side === side;
      setAttribute(point, "cx", String(round(at[0])));
      setAttribute(point, "cy", String(round(at[1])));
      setAttribute(point, "r", String(round(((chosen ? SIDE_POINT_CHOSEN_PIXELS : SIDE_POINT_PIXELS) / 2) * unit)));
      setAttribute(point, "fill", chosen ? theme.selection : theme.canvas);
      setAttribute(point, "stroke", theme.selection);
      setAttribute(point, "data-chosen", chosen ? "true" : "false");
      setAttribute(point, "display", "inline");
    }
    setAttribute(sidePoints, "transform", target ? turn(target) : "");
  }

  // The middles of the four sides of a box, in scene units.
  function sideMiddles(box: { x: number; y: number; width: number; height: number }): Readonly<Record<"top" | "right" | "bottom" | "left", readonly [number, number]>> {
    return {
      top: [box.x + box.width / 2, box.y],
      right: [box.x + box.width, box.y + box.height / 2],
      bottom: [box.x + box.width / 2, box.y + box.height],
      left: [box.x, box.y + box.height / 2],
    };
  }

  // The handles of the route of a connector: each a transparent circle of the size of a target
  // that takes the pointer, and over it the dot that shows, both marked with what they hold.
  function placeRouteHandles(node: NodeFrame, scale: number): void {
    const unit = 1 / (scale > 0 ? scale : 1);
    const { ends, bends, inserts } = routeHandles(node);
    const grips: { mark: string; value: string; at: readonly [number, number]; size: number; fill: string; opacity: number; label: string }[] = [
      ...inserts.map((at, index) => ({ mark: "insert", value: String(index), at, size: INSERT_HANDLE_PIXELS, fill: theme.canvas, opacity: INSERT_HANDLE_OPACITY, label: "Add a bend" })),
      ...bends.map((at, index) => ({ mark: "bend", value: String(index), at, size: ROUTE_HANDLE_PIXELS, fill: theme.selection, opacity: 1, label: `Bend ${index + 1}` })),
      { mark: "end", value: "from", at: ends[0], size: ROUTE_HANDLE_PIXELS, fill: theme.canvas, opacity: 1, label: "Start" },
      { mark: "end", value: "to", at: ends[1], size: ROUTE_HANDLE_PIXELS, fill: theme.canvas, opacity: 1, label: "End" },
    ];
    const shape = `route:${grips.map((grip) => grip.mark[0]).join("")}`;
    if (handleLayer.dataset["shape"] !== shape) {
      handleLayer.replaceChildren();
      handleLayer.dataset["shape"] = shape;
      for (const grip of grips) {
        const area = make("circle");
        const dot = make("circle");
        for (const circle of [area, dot]) {
          circle.dataset[grip.mark] = grip.value;
          circle.setAttribute("pointer-events", "all");
          circle.setAttribute("cursor", grip.mark === "insert" ? "copy" : "move");
        }
        area.setAttribute("fill", "transparent");
        const title = make("title");
        title.textContent = grip.label;
        area.append(title);
        dot.setAttribute("stroke-width", "1");
        dot.setAttribute("vector-effect", "non-scaling-stroke");
        handleLayer.append(area, dot);
      }
    }
    handleLayer.removeAttribute("transform");
    grips.forEach((grip, index) => {
      const area = handleLayer.children[index * 2] as SVGCircleElement;
      const dot = handleLayer.children[index * 2 + 1] as SVGCircleElement;
      for (const [circle, radius] of [
        [area, (HANDLE_TARGET_PIXELS / 2) * unit],
        [dot, (grip.size / 2) * unit],
      ] as const) {
        setAttribute(circle, "cx", String(round(grip.at[0])));
        setAttribute(circle, "cy", String(round(grip.at[1])));
        setAttribute(circle, "r", String(round(radius)));
      }
      setAttribute(dot, "fill", grip.fill);
      setAttribute(dot, "stroke", theme.selection);
      setAttribute(dot, "opacity", String(grip.opacity));
    });
  }

  function placeHandles(frame: Frame, scale: number, gap: number): void {
    // A box shows its handles under the pointer too, its ports standing further out.
    const node = handled === null ? undefined : frame.nodes.find((candidate) => candidate.key === handled);
    const squares = handleKinds.resize !== false && node !== undefined && !node.rotate;
    const turning = handleKinds.rotate !== false;
    handlesOn = null;
    if (node && node.shape === "connector" && handleKinds.route === true && node.points.length >= 2) {
      placeRouteHandles(node, scale);
      return;
    }
    if (!node || node.points.length > 0 || !inside(node, frame.camera) || (!squares && !turning)) {
      handleLayer.replaceChildren();
      handleLayer.removeAttribute("transform");
      delete handleLayer.dataset["shape"];
      return;
    }
    handlesOn = node.key;
    const unit = 1 / (scale > 0 ? scale : 1);
    const side = HANDLE_PIXELS * unit;
    const target = HANDLE_TARGET_PIXELS * unit;
    const left = node.x - gap;
    const top = node.y - gap;
    const right = node.x + node.width + gap;
    const bottom = node.y + node.height + gap;
    const middleX = (left + right) / 2;
    const middleY = (top + bottom) / 2;
    const places: Readonly<Record<Handle, readonly [number, number]>> = {
      nw: [left, top],
      n: [middleX, top],
      ne: [right, top],
      e: [right, middleY],
      se: [right, bottom],
      s: [middleX, bottom],
      sw: [left, bottom],
      w: [left, middleY],
    };
    const shape = `${squares ? "squares" : ""}${turning ? "round" : ""}`;
    if (handleLayer.dataset["shape"] !== shape) {
      handleLayer.replaceChildren();
      handleLayer.dataset["shape"] = shape;
      if (squares) {
        for (const handle of HANDLES) {
          const area = make("rect");
          area.dataset["handle"] = handle;
          area.setAttribute("fill", "transparent");
          area.setAttribute("pointer-events", "all");
          area.setAttribute("cursor", HANDLE_CURSORS[handle]);
          const square = make("rect");
          square.dataset["handle"] = handle;
          square.setAttribute("stroke-width", "1");
          square.setAttribute("vector-effect", "non-scaling-stroke");
          square.setAttribute("pointer-events", "all");
          square.setAttribute("cursor", HANDLE_CURSORS[handle]);
          handleLayer.append(area, square);
        }
      }
      if (turning) {
        const stem = make("line");
        stem.dataset["stem"] = "";
        stem.setAttribute("stroke-width", "1");
        stem.setAttribute("vector-effect", "non-scaling-stroke");
        stem.setAttribute("pointer-events", "none");
        const area = make("circle");
        area.dataset["handle"] = "rotate";
        area.setAttribute("fill", "transparent");
        area.setAttribute("pointer-events", "all");
        area.setAttribute("cursor", "grab");
        const dot = make("circle");
        dot.dataset["handle"] = "rotate";
        dot.setAttribute("stroke-width", "1");
        dot.setAttribute("vector-effect", "non-scaling-stroke");
        dot.setAttribute("pointer-events", "all");
        dot.setAttribute("cursor", "grab");
        handleLayer.append(stem, area, dot);
      }
    }
    setAttribute(handleLayer, "transform", turn(node));
    if (squares) {
      HANDLES.forEach((handle, at) => {
        const [x, y] = places[handle];
        const area = handleLayer.children[at * 2] as SVGRectElement;
        const square = handleLayer.children[at * 2 + 1] as SVGRectElement;
        setAttribute(area, "x", String(round(x - target / 2)));
        setAttribute(area, "y", String(round(y - target / 2)));
        setAttribute(area, "width", String(round(target)));
        setAttribute(area, "height", String(round(target)));
        setAttribute(square, "x", String(round(x - side / 2)));
        setAttribute(square, "y", String(round(y - side / 2)));
        setAttribute(square, "width", String(round(side)));
        setAttribute(square, "height", String(round(side)));
        setAttribute(square, "fill", theme.canvas);
        setAttribute(square, "stroke", theme.selection);
      });
    }
    if (turning) {
      const first = squares ? HANDLES.length * 2 : 0;
      const stem = handleLayer.children[first] as SVGLineElement;
      const area = handleLayer.children[first + 1] as SVGCircleElement;
      const dot = handleLayer.children[first + 2] as SVGCircleElement;
      const x = right + ROTATE_HANDLE_PIXELS * unit;
      const y = top - ROTATE_HANDLE_PIXELS * unit;
      const away = squares ? side / 2 : 0;
      setAttribute(stem, "x1", String(round(right + away)));
      setAttribute(stem, "y1", String(round(top - away)));
      setAttribute(stem, "x2", String(round(x - (side / 2) * Math.SQRT1_2)));
      setAttribute(stem, "y2", String(round(y + (side / 2) * Math.SQRT1_2)));
      setAttribute(stem, "stroke", theme.selection);
      for (const [circle, radius] of [
        [area, target / 2],
        [dot, side / 2],
      ] as const) {
        setAttribute(circle, "cx", String(round(x)));
        setAttribute(circle, "cy", String(round(y)));
        setAttribute(circle, "r", String(round(radius)));
      }
      setAttribute(dot, "fill", theme.canvas);
      setAttribute(dot, "stroke", theme.selection);
    }
  }

  function renderMarks(marks: readonly Mark[]): void {
    const seen = new Set<string>();
    let previous: Element | null = null;
    for (const mark of marks) {
      seen.add(mark.key);
      let entry = drawnMarks.get(mark.key);
      if (!entry || entry.kind !== mark.kind) {
        entry?.element.remove();
        const element = make(mark.kind);
        element.dataset["key"] = mark.key;
        if (mark.kind === "text") {
          element.setAttribute("text-anchor", "middle");
          // Spaces at the ends of a line are part of it.
          element.setAttribute("xml:space", "preserve");
        }
        entry = { element, kind: mark.kind, last: "" };
        drawnMarks.set(mark.key, entry);
      }
      const signature = JSON.stringify(mark);
      if (signature !== entry.last) {
        entry.last = signature;
        if (mark.kind === "path") drawPath(entry.element, mark);
        else if (mark.kind === "text") drawText(entry.element as SVGTextElement, mark);
        else drawImage(entry.element, mark);
      }
      const wanted: Element | null = previous ? previous.nextElementSibling : markLayer.firstElementChild;
      if (wanted !== entry.element) markLayer.insertBefore(entry.element, wanted);
      previous = entry.element;
      count += 1;
    }
    for (const [key, entry] of drawnMarks) {
      if (!seen.has(key)) {
        entry.element.remove();
        drawnMarks.delete(key);
      }
    }
  }

  function drawPath(element: SVGElement, mark: Extract<Mark, { kind: "path" }>): void {
    const stroked = mark.strokeWidth > 0 && mark.strokeOpacity > 0;
    setAttribute(element, "d", mark.d);
    setAttribute(element, "fill", mark.fillOpacity > 0 ? paint(mark.fill) : "none");
    setAttribute(element, "fill-opacity", mark.fillOpacity > 0 && mark.fillOpacity < 1 ? String(mark.fillOpacity) : "");
    setAttribute(element, "stroke", stroked ? paint(mark.stroke) : "");
    setAttribute(element, "stroke-opacity", stroked && mark.strokeOpacity < 1 ? String(mark.strokeOpacity) : "");
    setAttribute(element, "stroke-width", stroked ? String(mark.strokeWidth) : "");
    setAttribute(element, "stroke-dasharray", stroked && mark.dash ? `${mark.dash[0]} ${mark.dash[1]}` : "");
  }

  function drawText(element: SVGTextElement, mark: Extract<Mark, { kind: "text" }>): void {
    setAttribute(element, "transform", `matrix(${mark.matrix.join(" ")})`);
    setAttribute(element, "font-size", String(mark.fontSize));
    setAttribute(element, "font-family", mark.family === "mono" ? theme.monoFamily : theme.fontFamily);
    setAttribute(element, "font-weight", mark.weight === "bold" ? "bold" : "");
    setAttribute(element, "font-style", mark.italic ? "italic" : "");
    setAttribute(element, "fill", paint(mark.fill));
    setAttribute(element, "opacity", mark.opacity < 1 ? String(mark.opacity) : "");
    // Text, never markup. A text that is being written keeps its hidden letters in place,
    // so the ones shown do not move as the rest appears.
    if (mark.drawn >= 1) {
      if (element.childElementCount > 0 || element.textContent !== mark.text) element.textContent = mark.text;
      return;
    }
    const characters = [...mark.text];
    const shown = mark.drawn * characters.length;
    const whole = Math.floor(shown);
    const parts: Array<[string, number]> = [
      [characters.slice(0, whole).join(""), 1],
      [characters[whole] ?? "", shown - whole],
      [characters.slice(whole + 1).join(""), 0],
    ];
    element.textContent = "";
    for (const [text, opacity] of parts) {
      if (text === "") continue;
      const span = make("tspan");
      span.textContent = text;
      if (opacity < 1) span.setAttribute("fill-opacity", String(round(opacity)));
      element.append(span);
    }
  }

  function drawImage(element: SVGElement, mark: Extract<Mark, { kind: "image" }>): void {
    // A picture comes from the page itself or is carried in its address: nothing is fetched
    // from another place because a frame asked for it (the architecture, rule 5). A frame may
    // be made by any code, so the renderer holds each new address to the rule of the engine,
    // imageAddress, and does not trust the object that made the mark.
    if (element.getAttribute("href") !== mark.href) {
      try {
        imageAddress(mark.href);
      } catch (refusal) {
        throw new Error(`The image "${mark.key}" has an address the renderer does not draw: ${(refusal as Error).message}`);
      }
    }
    setAttribute(element, "href", mark.href);
    setAttribute(element, "width", String(mark.width));
    setAttribute(element, "height", String(mark.height));
    setAttribute(element, "transform", `matrix(${mark.matrix.join(" ")})`);
    setAttribute(element, "preserveAspectRatio", "none");
    setAttribute(element, "opacity", mark.opacity < 1 ? String(mark.opacity) : "");
  }

  function placeRing(frame: Frame): void {
    const node = cursor === null ? undefined : frame.nodes.find((candidate) => candidate.key === cursor);
    if (!node || node.shape === "connector" || node.shape === "line" || !inside(node, frame.camera)) {
      setAttribute(ring, "display", "none");
      return;
    }
    setAttribute(ring, "display", "");
    setAttribute(ring, "x", String(round(node.x - CURSOR_GAP)));
    setAttribute(ring, "y", String(round(node.y - CURSOR_GAP)));
    setAttribute(ring, "width", String(round(node.width + 2 * CURSOR_GAP)));
    setAttribute(ring, "height", String(round(node.height + 2 * CURSOR_GAP)));
    setAttribute(ring, "rx", String(theme.radius + CURSOR_GAP));
    setAttribute(ring, "stroke", theme.focus);
    setAttribute(ring, "stroke-width", String(theme.focusStrokeWidth));
  }

  function update(entry: Drawn, node: NodeFrame, scale: number): void {
    // The drawing of an asset is named by `asset` in the signature: its paths never change.
    const signature = JSON.stringify([node, scale > 0 ? Math.round(scale * 1000) : 0], (key, value: unknown) => (key === "drawing" ? undefined : value));
    if (signature === entry.last) return;
    entry.last = signature;
    const group = entry.group;
    const connector = node.shape === "connector" || node.shape === "line";
    const own = connector
      ? ""
      : `translate(${node.x} ${node.y})${node.rotate ? ` rotate(${node.rotate} ${node.width / 2} ${node.height / 2})` : ""}`;
    // A node of another view, in a callout or a dive, is placed by its own matrix first.
    const placed = node.place ? `matrix(${node.place[0]} 0 0 ${node.place[0]} ${node.place[1]} ${node.place[2]})` : "";
    const transform = [placed, own].filter((part) => part !== "").join(" ");
    setAttribute(group, "transform", transform);
    // The opacity a canvas writes multiplies how far the node is revealed, so a thing drawn at
    // 0 is still in the scene, where an editor can select it.
    setAttribute(group, "opacity", String(round(node.opacity * (node.alpha ?? 1))));
    // A ghost is a node the moment does not show, drawn faint for an editor to select.
    setAttribute(group, "data-ghost", node.ghost ? "true" : "");

    const kind = node.shape === "line" ? "connector" : node.shape;
    if (entry.shapeKind !== kind) {
      entry.shape?.remove();
      entry.shape =
        kind === "rectangle" || kind === "rounded" || kind === "note" || kind === "frame"
          ? make("rect")
          : kind === "ellipse" || kind === "circle"
            ? make("ellipse")
            : kind === "diamond" || kind === "cylinder" || kind === "page" || kind === "bracket"
              ? make("path")
              : kind === "connector"
                ? make("polyline")
                : kind === "asset"
                  ? make("g")
                  : null;
      entry.shapeKind = kind;
      if (entry.shape) group.prepend(entry.shape);
    }
    // The frame of a group draws in the line of a connector, so it reads as a boundary around
    // nodes and not as a node of its own.
    const quiet = connector || kind === "frame" || kind === "note" || kind === "bracket";
    // A color the document wrote is a hexadecimal, drawn as written, or a word of the theme,
    // drawn in the color of the current theme.
    const written = (color: string | null): string | null => (color === null ? null : paint(documentPaint(color)));
    const fill = written(node.fill);
    const stroke = node.focus ? theme.spotlight : (written(node.stroke) ?? (quiet ? theme.connector : theme.nodeStroke));
    const thick = node.line === "thick" ? 2 : 1;
    // A BPMN end event and a call activity have a thick outline, as the notation draws them.
    const bordered = node.border === "thick" ? 2.5 : 1;
    const strokeWidth = node.focus
      ? theme.focusStrokeWidth
      : (node.strokeWidth ?? (quiet ? theme.connectorStrokeWidth * thick : theme.nodeStrokeWidth) * bordered);
    const shape = entry.shape;
    if (shape) {
      setAttribute(shape, "stroke", stroke);
      setAttribute(shape, "stroke-width", String(strokeWidth));
      if (kind !== "asset" && !connector) {
        // The line of a box: dashes for something planned, dots for something outside, as the
        // style panel offers; round ends make the dots round.
        setAttribute(shape, "stroke-dasharray", node.line === "dashed" ? DASH : node.line === "dotted" ? DOTS : "");
        setAttribute(shape, "stroke-linecap", node.line === "dotted" ? "round" : "");
      }
      if (kind === "rectangle" || kind === "rounded" || kind === "note") {
        setAttribute(shape, "width", String(node.width));
        setAttribute(shape, "height", String(node.height));
        // A rounded box of a Mermaid file is a pill, and one of a drawing has the corners its
        // tool gives it; a note, a box with sharp edges and a rectangle of BPMN have square
        // corners, and a note the canvas behind it, so it reads as a remark and not as a part.
        const radius =
          kind === "rounded"
            ? Math.min(node.width, node.height) * (node.rounding ?? 0.5)
            : kind === "note" || node.edges === "sharp" || node.rounding === 0
              ? 0
              : theme.radius;
        setAttribute(shape, "rx", radius > 0 ? String(round(radius)) : "");
        setAttribute(shape, "fill", fill ?? (kind === "note" ? theme.canvas : theme.nodeFill));
      } else if (kind === "diamond") {
        const w = round(node.width);
        const h = round(node.height);
        setAttribute(shape, "d", node.edges === "round" ? roundDiamond(w, h, theme.radius) : `M ${round(w / 2)} 0 L ${w} ${round(h / 2)} L ${round(w / 2)} ${h} L 0 ${round(h / 2)} Z`);
        setAttribute(shape, "fill", fill ?? theme.nodeFill);
      } else if (kind === "cylinder") {
        setAttribute(shape, "d", cylinderPath(node.width, node.height));
        setAttribute(shape, "fill", fill ?? theme.nodeFill);
      } else if (kind === "page") {
        setAttribute(shape, "d", pagePath(node.width, node.height));
        setAttribute(shape, "fill", fill ?? theme.nodeFill);
      } else if (kind === "bracket") {
        setAttribute(shape, "d", bracketPath(node.width, node.height));
        setAttribute(shape, "fill", "none");
      } else if (kind === "circle") {
        const radius = Math.min(node.width, node.height) / 2;
        setAttribute(shape, "cx", String(node.width / 2));
        setAttribute(shape, "cy", String(node.height / 2));
        setAttribute(shape, "rx", String(radius));
        setAttribute(shape, "ry", String(radius));
        setAttribute(shape, "fill", fill ?? theme.nodeFill);
      } else if (kind === "frame") {
        setAttribute(shape, "width", String(node.width));
        setAttribute(shape, "height", String(node.height));
        // A pool or a lane of BPMN has square corners.
        setAttribute(shape, "rx", node.titleSide === "left" ? "" : String(theme.radius * 2));
        // A frame is drawn over the members written before it, so it fills nothing by default.
        setAttribute(shape, "fill", fill ?? "none");
      } else if (kind === "asset") {
        drawAsset(shape, node, stroke);
      } else if (kind === "ellipse") {
        setAttribute(shape, "cx", String(node.width / 2));
        setAttribute(shape, "cy", String(node.height / 2));
        setAttribute(shape, "rx", String(node.width / 2));
        setAttribute(shape, "ry", String(node.height / 2));
        setAttribute(shape, "fill", fill ?? theme.nodeFill);
      } else {
        setAttribute(shape, "points", node.points.map(([x, y]) => `${round(x)},${round(y)}`).join(" "));
        setAttribute(shape, "fill", "none");
        // Round joins and ends, so the turns of an elbow read as one line.
        setAttribute(shape, "stroke-linejoin", "round");
        setAttribute(shape, "stroke-linecap", "round");
        setAttribute(shape, "stroke-dasharray", node.line === "dashed" ? DASH : node.line === "dotted" ? DOTS : "");
        // A connector ends with an arrow unless it says otherwise; a line, with nothing.
        const head = TIPS.find((each) => each.head === (node.head ?? (node.shape === "connector" ? "arrow" : "none")));
        const tail = TIPS.find((each) => each.head === (node.tail ?? "none"));
        // The tip takes the color of its line: the theme's own tips for the theme's color.
        const ink = stroke === theme.connector ? null : stroke;
        setAttribute(shape, "marker-end", head ? `url(#${tipOf(head, ink)})` : "");
        setAttribute(shape, "marker-start", tail ? `url(#${tipOf(tail, ink)})` : "");
      }
      if (!connector && node.border !== undefined) {
        // A BPMN box that does not interrupt, an event subprocess or a group has a dashed or a
        // dotted outline.
        const dashed = node.border === "dashed" || node.border === "dashed-double";
        setAttribute(shape, "stroke-dasharray", dashed ? DASH : node.border === "dotted" ? DOTS : "");
        setAttribute(shape, "stroke-linecap", node.border === "dotted" ? "round" : "");
      }
      // A spotlight dims the shape of what it does not name, and leaves its label to the
      // color. Set last, so that the attributes keep one order however the shape was reached.
      const kept = round(1 - SPOTLIGHT_DIM * node.dimmed);
      setAttribute(shape, "opacity", kept < 1 ? String(kept) : "");
      sketch(entry, node, kind, stroke, fill, strokeWidth, kept);
      notate(entry, node, kind, stroke, fill ?? theme.nodeFill, strokeWidth, kept);
    }
    lifeline(entry, node);
    hit(entry, node, kind);
    labels(entry, node, scale);
  }

  /**
   * The rectangle over the whole box of an asset, painted nowhere but answering the pointer:
   * a drawing of lines, such as the rectangle of the shapes, is otherwise a target only where
   * its strokes pass, and a press inside it would select nothing, where Excalidraw and draw.io
   * select a shape by its inside too.
   */
  function hit(entry: Drawn, node: NodeFrame, kind: string): void {
    const wanted = kind === "asset" ? "rect" : kind === "connector" ? "polyline" : null;
    if (entry.hit && entry.hit.localName !== wanted) {
      entry.hit.remove();
      entry.hit = null;
    }
    if (!wanted) return;
    if (!entry.hit) {
      entry.hit = make(wanted);
      entry.hit.dataset["hit"] = "";
      entry.hit.setAttribute("fill", "none");
      entry.hit.setAttribute("stroke", "none");
      if (wanted === "rect") {
        entry.hit.setAttribute("pointer-events", "all");
      } else {
        // As wide on screen at every zoom, as Excalidraw takes a press near a line.
        entry.hit.setAttribute("pointer-events", "stroke");
        entry.hit.setAttribute("stroke-width", String(LINE_HIT_WIDTH));
        entry.hit.setAttribute("vector-effect", "non-scaling-stroke");
        entry.hit.setAttribute("stroke-linecap", "round");
        entry.hit.setAttribute("stroke-linejoin", "round");
      }
      entry.group.append(entry.hit);
    }
    if (wanted === "rect") {
      setAttribute(entry.hit, "width", String(node.width));
      setAttribute(entry.hit, "height", String(node.height));
    } else {
      setAttribute(entry.hit, "points", node.points.map(([x, y]) => `${round(x)},${round(y)}`).join(" "));
    }
  }

  /**
   * The drawing of an asset, fitted into the box with its proportions kept and centered
   * (decision record 35): one path for each path of the drawing, in the color of the stroke,
   * filled where the drawing fills. Its coordinates are moved into the box rather than scaled
   * by a transform, so its lines keep their width at any size, as the file draws them.
   *
   * The mark of a product is drawn in its owner's color whatever the stroke or the theme, and
   * stands on a plate of the theme's text color when its color has less than 3:1 against the
   * canvas (decision record 38). The plate is the group's first child, hidden when not needed.
   * A drawing that keeps its colors, such as the icon of a service of a cloud, paints each path
   * in its own, and its plate is measured by the color it shows most (decision record 46).
   */
  function drawAsset(group: SVGElement, node: NodeFrame, stroke: string): void {
    // A badge and a drawing hold different children: start again when the kind changes.
    const kind = node.badge ? "badge" : "drawing";
    if (group.dataset["kind"] !== kind) {
      group.replaceChildren();
      group.dataset["kind"] = kind;
    }
    if (node.badge) {
      drawBadge(group, node);
      return;
    }
    const drawing = node.drawing;
    const paths = drawing?.paths ?? [];
    if (group.firstElementChild?.tagName !== "rect") group.prepend(make("rect"));
    const plate = group.firstElementChild as SVGElement;
    while (group.childElementCount > paths.length + 1) group.lastElementChild?.remove();
    while (group.childElementCount < paths.length + 1) group.append(make("path"));
    setAttribute(group, "fill", "none");
    setAttribute(group, "stroke-linecap", "round");
    setAttribute(group, "stroke-linejoin", "round");
    if (!drawing) {
      setAttribute(plate, "display", "none");
      return;
    }
    const [vx, vy, vw, vh] = drawing.view_box;
    const mark = node.productMark;
    // A mark keeps its clear space inside the box, plate or not, so it does not spill over
    // the box that selection and layout read, and keeps its size when the theme changes.
    const room = mark ? 2 * MARK_MARGIN * Math.max(vw, vh) : 0;
    const scale = Math.min(node.width / (vw + room), node.height / (vh + room));
    const left = (node.width - vw * scale) / 2;
    const top = (node.height - vh * scale) / 2;
    const dx = left - vx * scale;
    const dy = top - vy * scale;
    // A mark is drawn as its owner draws it: no width but its own either.
    const width = String((mark ? null : node.strokeWidth) ?? drawing.stroke_width);
    const color = mark ? mark.color : stroke;
    const kept = keptColors(paths);
    const behind = !mark ? null : kept.length > 0 ? keptPlate(kept, mark.color, [ground], [theme.text, theme.canvas]) : markPlate(mark.color, [ground], [theme.text, theme.canvas]);
    // The spotlight cannot recolor a mark, so it rings the mark's clear space instead.
    const ringed = mark !== undefined && node.focus;
    if (behind === null && !ringed) {
      setAttribute(plate, "display", "none");
    } else {
      const margin = MARK_MARGIN * Math.max(vw, vh) * scale;
      setAttribute(plate, "display", "");
      setAttribute(plate, "x", String(round(left - margin)));
      setAttribute(plate, "y", String(round(top - margin)));
      setAttribute(plate, "width", String(round(vw * scale + 2 * margin)));
      setAttribute(plate, "height", String(round(vh * scale + 2 * margin)));
      setAttribute(plate, "rx", String(theme.radius));
      setAttribute(plate, "fill", behind ?? "none");
      setAttribute(plate, "stroke", ringed ? theme.spotlight : "none");
      setAttribute(plate, "stroke-width", ringed ? String(theme.focusStrokeWidth) : "");
    }
    paths.forEach((path, at) => {
      const element = group.children[at + 1] as SVGElement;
      setAttribute(element, "d", fitted(path.d, node.asset ?? "", scale, dx, dy));
      // A drawing that keeps its colors paints each path as its file does (decision record
      // 46); its strokes are as wide as the file draws them at this size.
      setAttribute(element, "fill", path.filled ? (path.fill ?? color) : "none");
      setAttribute(element, "stroke", path.stroked ? (path.stroke ?? color) : "none");
      setAttribute(element, "stroke-width", path.stroke_width != null ? String(round(path.stroke_width * scale)) : width);
      setAttribute(element, "fill-opacity", path.filled && path.fill_opacity != null ? String(path.fill_opacity) : "");
      setAttribute(element, "stroke-opacity", path.stroked && path.stroke_opacity != null ? String(path.stroke_opacity) : "");
      setAttribute(element, "fill-rule", path.even_odd ? "evenodd" : "");
    });
  }

  /**
   * A badge (decision record 41): a rounded box in the frame of the badge's drawing, fitted
   * into the box with its proportions kept and centered, filled with the product's color, and
   * the product's name in the middle, in black or white, whichever reads on that color. A badge
   * without a color is drawn as a box of the theme. It takes an outline of the theme's line
   * where its color would not stand out from the canvas, and the spotlight's ring when focused.
   */
  function drawBadge(group: SVGElement, node: NodeFrame): void {
    const badge = node.badge;
    if (!badge) return;
    if (group.childElementCount !== 2) group.replaceChildren(make("rect"), make("text"));
    const box = group.children[0] as SVGElement;
    const name = group.children[1] as SVGElement;
    const [, , vw, vh] = node.drawing?.view_box ?? [0, 0, node.width, node.height];
    const scale = Math.min(node.width / vw, node.height / vh);
    const width = vw * scale;
    const height = vh * scale;
    const left = (node.width - width) / 2;
    const top = (node.height - height) / 2;
    const color = badge.color ?? theme.nodeFill;
    const edge = node.focus ? theme.spotlight : badge.color && !badgeEdge(badge.color, [ground]) ? "none" : theme.nodeStroke;
    setAttribute(box, "x", String(round(left)));
    setAttribute(box, "y", String(round(top)));
    setAttribute(box, "width", String(round(width)));
    setAttribute(box, "height", String(round(height)));
    setAttribute(box, "rx", String(round(height / 2)));
    setAttribute(box, "fill", color);
    setAttribute(box, "stroke", edge);
    setAttribute(box, "stroke-width", edge === "none" ? "" : String(node.focus ? theme.focusStrokeWidth : theme.nodeStrokeWidth));
    // The name fills half the height, or less when it is long: about 0.6 of the size for each
    // character, with a margin of 0.4 of the height on each side.
    const characters = Math.max(1, [...badge.name].length);
    const size = Math.max(1, Math.min(height * 0.5, (width - 0.8 * height) / (characters * 0.6)));
    setAttribute(name, "x", String(round(left + width / 2)));
    setAttribute(name, "y", String(round(top + height / 2)));
    // The baseline a third of an em under the middle centers capitals and small letters, in
    // the SVG and in the PDF, which reads `dy` but not `dominant-baseline`.
    setAttribute(name, "dy", "0.35em");
    setAttribute(name, "text-anchor", "middle");
    setAttribute(name, "font-size", String(round(size)));
    setAttribute(name, "font-family", theme.fontFamily);
    setAttribute(name, "font-weight", "bold");
    setAttribute(name, "fill", badge.color ? badgeInk(badge.color) : theme.text);
    // The group carries the stroke of the appearance, which the name must not take.
    setAttribute(name, "stroke", "none");
    // Text, never markup.
    if (name.textContent !== badge.name) name.textContent = badge.name;
  }

  /** The lifeline of a participant: a dashed line down from the middle of its box. */
  /**
   * The notation of BPMN on a box (design 30): the inner line of a double outline, and its
   * markers, outlined and filled in the color of its line.
   */
  function notate(entry: Drawn, node: NodeFrame, kind: string, stroke: string, fill: string, strokeWidth: number, kept: number): void {
    const wanted = (node.markers?.length ?? 0) > 0 || node.border === "double" || node.border === "dashed-double";
    if (!wanted && entry.notation === null) return;
    if (entry.notation === null) {
      const layers = [make("path"), make("path"), make("path"), make("path")] as SVGPathElement[];
      entry.shape?.after(...layers);
      entry.notation = layers;
    }
    const [inner, outline, solid, cut] = entry.notation as [SVGPathElement, SVGPathElement, SVGPathElement, SVGPathElement];
    const radius = kind === "rounded" ? Math.min(node.width, node.height) * (node.rounding ?? 0.5) : kind === "frame" && node.titleSide !== "left" ? theme.radius * 2 : 0;
    const paths = wanted
      ? notation({ shape: kind, width: node.width, height: node.height, border: node.border, markers: node.markers, radius })
      : { inner: "", outline: "", solid: "", cut: "" };
    const line = String(Math.max(1, Math.min(strokeWidth, 3)));
    setAttribute(inner, "d", paths.inner);
    setAttribute(inner, "fill", "none");
    setAttribute(inner, "stroke", stroke);
    setAttribute(inner, "stroke-width", line);
    setAttribute(inner, "stroke-dasharray", node.border === "dashed-double" ? DASH : "");
    setAttribute(outline, "d", paths.outline);
    setAttribute(outline, "fill", "none");
    setAttribute(outline, "stroke", stroke);
    setAttribute(outline, "stroke-width", line);
    setAttribute(outline, "stroke-linejoin", "round");
    setAttribute(solid, "d", paths.solid);
    setAttribute(solid, "fill", stroke);
    setAttribute(cut, "d", paths.cut);
    setAttribute(cut, "fill", "none");
    setAttribute(cut, "stroke", fill);
    setAttribute(cut, "stroke-width", line);
    for (const layer of entry.notation) setAttribute(layer, "opacity", kept < 1 ? String(kept) : "");
  }

  /**
   * The drawn look of a box or a line (design 14): its fill as lines over the ground of a box,
   * which still hides what is behind, and its outline as a hand draws it, in place of the
   * shape's own. A clean, plain thing has neither, so it is drawn as before.
   */
  function sketch(entry: Drawn, node: NodeFrame, kind: string, stroke: string, fill: string | null, strokeWidth: number, kept: number): void {
    const hatched = node.hatch !== undefined && fill !== null;
    if (!node.hand && !hatched) {
      entry.drawn?.hatch.remove();
      entry.drawn?.line.remove();
      entry.drawn = null;
      return;
    }
    if (!entry.drawn || entry.drawn.line.previousElementSibling !== entry.drawn.hatch || entry.drawn.hatch.previousElementSibling !== entry.shape) {
      entry.drawn ??= { hatch: make("path") as SVGPathElement, line: make("path") as SVGPathElement };
      entry.shape?.after(entry.drawn.hatch, entry.drawn.line);
    }
    const { hatch, line } = entry.drawn;
    const shape = entry.shape as SVGElement;
    const outline: Outline =
      kind === "connector"
        ? { points: node.points, closed: false }
        : outlineOf(kind === "diamond" || kind === "ellipse" ? kind : "rectangle", node.width, node.height, node.edges === "sharp" ? 0 : theme.radius);
    const { gap, width } = hatchOf(strokeWidth);
    setAttribute(hatch, "d", hatched ? hatchPath(outline, node.key, node.hatch as "hachure" | "cross-hatch", gap, node.hand ?? null) : "");
    setAttribute(hatch, "fill", "none");
    setAttribute(hatch, "stroke", hatched ? fill : "none");
    setAttribute(hatch, "stroke-width", String(round(width)));
    setAttribute(hatch, "stroke-linecap", "round");
    setAttribute(hatch, "opacity", kept < 1 ? String(kept) : "");
    if (hatched) setAttribute(shape, "fill", theme.nodeFill);
    const dash = node.line === "dashed" ? DASH : node.line === "dotted" ? DOTS : "";
    // The outline is drawn over the lines of the fill, as on paper, so a clean one moves here too.
    const clean = `M ${outline.points.map(([x, y]) => `${round(x)} ${round(y)}`).join(" L ")} Z`;
    setAttribute(line, "d", node.hand ? roughPath(outline, node.key, node.hand, { pinned: kind === "connector", once: dash !== "" }) : clean);
    setAttribute(line, "fill", "none");
    setAttribute(line, "stroke", stroke);
    setAttribute(line, "stroke-width", String(strokeWidth));
    setAttribute(line, "stroke-dasharray", dash);
    setAttribute(line, "stroke-linecap", "round");
    setAttribute(line, "stroke-linejoin", "round");
    setAttribute(line, "opacity", kept < 1 ? String(kept) : "");
    // The shape keeps the tips of a connector, whose color is their own, and no line.
    setAttribute(shape, "stroke", "none");
  }

  function lifeline(entry: Drawn, node: NodeFrame): void {
    const length = node.lifeline ?? 0;
    if (length <= 0) {
      entry.lifeline?.remove();
      entry.lifeline = null;
      return;
    }
    if (!entry.lifeline) {
      entry.lifeline = make("polyline");
      entry.lifeline.setAttribute("fill", "none");
      if (entry.shape) entry.shape.after(entry.lifeline);
      else entry.group.prepend(entry.lifeline);
    }
    const middle = round(node.width / 2);
    setAttribute(entry.lifeline, "points", `${middle},${round(node.height)} ${middle},${round(node.height + length)}`);
    setAttribute(entry.lifeline, "stroke", theme.connector);
    setAttribute(entry.lifeline, "stroke-width", String(theme.connectorStrokeWidth));
    setAttribute(entry.lifeline, "stroke-dasharray", DASH);
    const kept = round(1 - SPOTLIGHT_DIM * node.dimmed);
    setAttribute(entry.lifeline, "opacity", kept < 1 ? String(kept) : "");
  }

  function labels(entry: Drawn, node: NodeFrame, scale: number): void {
    const connector = node.shape === "connector" || node.shape === "line";
    // A label of a drawing keeps its lines, and a box of a drawing wraps its label to its
    // width (design 30): each line is a text of its own, so that every export reads it.
    const broken = node.wrap === true || node.labelAt !== undefined;
    // The label of a BPMN event, gateway or data stands under it, wrapped as a modeler wraps
    // it; the title of a pool or a lane along its left side.
    const under = !connector && node.labelAt !== undefined;
    const sideways = node.titleSide === "left";
    const fitted = fittedLabel(node);
    const size = fitted?.size ?? labelSize(node);
    const readable = scale === 0 || size * scale >= SMALLEST_LABEL_PIXELS;
    const kept = readable && node.key !== hiddenWords ? node.labels.filter((label) => label.text !== "") : [];
    const wanted = kept.flatMap((label) => {
      const lines = fitted && kept.length === 1 ? fitted.lines : broken ? label.text.split("\n") : [label.text];
      return lines.map((text, row) => ({ text, opacity: label.opacity, shift: (row - (lines.length - 1) / 2) * size * LINE_HEIGHT }));
    });
    while (entry.labels.length > wanted.length) entry.labels.pop()?.remove();
    while (entry.labels.length < wanted.length) {
      const label = make("text");
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "central");
      entry.group.append(label);
      entry.labels.push(label);
    }
    const { x: cx, y: cy, anchor } = labelPlace(node, size);
    wanted.forEach((label, at) => {
      const element = entry.labels[at] as SVGTextElement;
      setAttribute(element, "text-anchor", anchor);
      setAttribute(element, "x", String(round(sideways ? cx + label.shift : cx)));
      setAttribute(element, "y", String(round(sideways ? cy : cy + label.shift)));
      // A title along the left side reads from bottom to top.
      setAttribute(element, "transform", sideways ? `rotate(-90 ${round(cx + label.shift)} ${round(cy)})` : "");
      setAttribute(element, "stroke", node.labelAt && !under ? ground : "");
      setAttribute(element, "stroke-width", node.labelAt && !under ? "8" : "");
      setAttribute(element, "paint-order", node.labelAt && !under ? "stroke" : "");
      setAttribute(element, "font-size", String(round(size)));
      setAttribute(element, "font-family", node.font === "hand" ? theme.handFamily : node.font === "code" ? theme.monoFamily : theme.fontFamily);
      // A dimmed label turns to the muted color at full opacity, which keeps it at 4.5:1 or
      // more in both themes; a connector's label is muted already.
      // The words of a text take the color its stroke writes, as the stroke of a text of
      // Excalidraw colors its letters; a large text keeps 3:1 in every color of the theme.
      const ink = node.shape === "text" && node.stroke ? documentPaint(node.stroke) : null;
      setAttribute(element, "fill", connector ? theme.muted : paint(ink ? mixPaint(ink, theme.muted, node.dimmed) : mixPaint(theme.text, theme.muted, node.dimmed)));
      setAttribute(element, "opacity", String(round(label.opacity)));
      // Text, never markup.
      if (element.textContent !== label.text) element.textContent = label.text;
    });
  }

  return {
    render,
    setViewport(width: number, height: number): void {
      pixelWidth = width;
      svg.setAttribute("width", String(width));
      svg.setAttribute("height", String(height));
    },
    setTheme(next: Theme): void {
      theme = next;
      for (const tip of tips.values()) paintTip(tip);
      for (const entry of drawn.values()) entry.last = "";
      for (const entry of drawnMarks.values()) entry.last = "";
    },
    setCursor(key: string | null): void {
      cursor = key;
    },
    setSelection(keys: readonly string[]): void {
      selected = [...keys];
    },
    setHandles(key: string | null, kinds: HandleKinds = { resize: true, rotate: true }): void {
      handled = key;
      handleKinds = kinds;
    },
    setConnecting(state: Connecting | null): void {
      connecting = state;
    },
    setGuides(state: Guides | null): void {
      guides = state;
    },
    setMarquee(area: Rect | null): void {
      marquee = area;
    },
    setHiddenWords(key: string | null): void {
      // The nodes whose words come or go draw again, though their frames are the same.
      for (const changed of [hiddenWords, key]) {
        const entry = changed === null ? undefined : drawn.get(changed);
        if (entry) entry.last = "";
      }
      hiddenWords = key;
    },
    get drawn(): number {
      return count;
    },
    dispose(): void {
      defs.remove();
      background.remove();
      gridLayer.remove();
      layer.remove();
      guideLayer.remove();
      markLayer.remove();
      selectionLayer.remove();
      marqueeBox.remove();
      ring.remove();
      handleLayer.remove();
      connectLayer.remove();
      drawn.clear();
      drawnMarks.clear();
    },
  };
}

/**
 * The width a box of shape `text` and of `height` needs to draw `words` at its full size, six
 * tenths of its height or the `fontSize` it writes, by the same measure {@link labelSize} fits
 * words with: a character is 0.56 of the size wide, and the words fill nine tenths of the box.
 * The studio widens a text to it, as a text of Excalidraw grows while it is typed.
 *
 * @example
 * textWidth("A browser asks a server", 80); // 687
 * textWidth("A browser asks a server", 80, 24); // 344
 */
export function textWidth(words: string, height: number, fontSize?: number, font?: NodeFrame["font"]): number {
  return Math.ceil((words.length * letterWidth(font) * (fontSize ?? height * 0.6)) / 0.9);
}

/**
 * How wide a letter of a family is taken to be, as a share of its size: the mean of the
 * theme's text and of handwriting, and the one width of every letter of code.
 *
 * @example
 * letterWidth("code"); // 0.61
 */
export function letterWidth(font?: NodeFrame["font"]): number {
  return font === "code" ? 0.61 : 0.56;
}

/**
 * The size of the label of a node, in scene units: 22 on a connector; the `fontSize` its canvas
 * writes; otherwise a part of the node's height, shrunk until the longest label fits its width, at letters of about 0.56 of
 * their size wide. The studio's field of text takes the same size, so typing looks as drawn.
 *
 * @example
 * labelSize({ shape: "rectangle", width: 400, height: 100, labels: [{ text: "4 Transport", opacity: 1 }] }); // 38
 * labelSize({ shape: "rectangle", width: 400, height: 100, labels: [], fontSize: 56 }); // 56
 */
export function labelSize(node: Pick<NodeFrame, "shape" | "width" | "height" | "labels" | "fontSize" | "font">): number {
  if (node.shape === "connector" || node.shape === "line") return 22;
  // A size the document wrote is kept, as the author chose it.
  if (node.fontSize) return node.fontSize;
  const longest = Math.max(1, ...node.labels.map((label) => label.text.length));
  const letter = letterWidth(node.font);
  // Under an asset, a label may be twice as wide as the drawing.
  if (node.shape === "asset") return Math.max(12, Math.min(22, (node.width * 1.8) / (longest * letter)));
  return Math.min(
    node.shape === "text" ? node.height * 0.6 : Math.max(12, Math.min(node.height * 0.38, 40)),
    // The middle of a diamond or an ellipse is narrower than its box.
    (node.width * (node.shape === "diamond" ? 0.55 : node.shape === "ellipse" ? 0.75 : 0.9)) / (longest * letter),
  );
}

/**
 * How far the words of a box stand from its sides when they are aligned to one, in scene units:
 * half their size, at least {@link TEXT_INSET}, as draw.io keeps text off the border.
 */
export const TEXT_INSET = 8;

/**
 * Where the words of a box stand, in the box's own units, and the anchor of their text: the
 * middle by default; a side, with `text-align` or `vertical-align`, at an inset of half their
 * size. The words of an asset stand under its drawing by default, above it with `top`, and on
 * it with `middle`.
 *
 * @example
 * wordsAt({ shape: "rectangle", width: 400, height: 100, textAlign: "left", verticalAlign: "top" }, 20);
 * // { x: 10, y: 20, anchor: "start" }
 */
export function wordsAt(node: Pick<NodeFrame, "shape" | "width" | "height" | "textAlign" | "verticalAlign">, size: number): { readonly x: number; readonly y: number; readonly anchor: "start" | "middle" | "end" } {
  const inset = Math.max(TEXT_INSET, size / 2);
  const asset = node.shape === "asset";
  const across = node.textAlign ?? "center";
  const x = across === "left" ? (asset ? 0 : inset) : across === "right" ? node.width - (asset ? 0 : inset) : node.width / 2;
  const anchor = across === "left" ? "start" : across === "right" ? "end" : "middle";
  const down = node.verticalAlign ?? (asset ? "bottom" : "middle");
  const y = asset
    ? down === "top"
      ? -size * 0.8
      : down === "middle"
        ? node.height / 2
        : node.height + size * 0.8
    : down === "top"
      ? inset + size / 2
      : down === "bottom"
        ? node.height - inset - size / 2
        : node.height / 2;
  return { x, y, anchor };
}

/**
 * The outline of a cylinder, a store of a drawing, in a box of `width` by `height`: a body
 * whose top and bottom are halves of an ellipse, and the front half of its top drawn again,
 * so the lid reads as seen from above. Each half of an ellipse is two cubic curves, which
 * every exporter reads.
 *
 * @example
 * cylinderPath(120, 90);
 * // "M 0 15 C 0 6.716 26.862 0 60 0 C 93.138 0 120 6.716 120 15 L 120 75 C 120 83.285 93.138 90 60 90
 * //  C 26.862 90 0 83.285 0 75 Z M 0 15 C 0 23.285 26.862 30 60 30 C 93.138 30 120 23.285 120 15"
 */
export function cylinderPath(width: number, height: number): string {
  const w = round(width);
  const h = round(height);
  const rx = w / 2;
  const ry = round(Math.min(h / 6, w / 4));
  // The share of a radius at which a cubic curve's handles draw a quarter of an ellipse.
  const k = 0.5523;
  const half = (y: number, down: number): string =>
    `C 0 ${round(y - down * k * ry)} ${round(rx - k * rx)} ${round(y - down * ry)} ${round(rx)} ${round(y - down * ry)} ` +
    `C ${round(rx + k * rx)} ${round(y - down * ry)} ${w} ${round(y - down * k * ry)} ${w} ${y}`;
  const bottom = `C ${w} ${round(h - ry + k * ry)} ${round(rx + k * rx)} ${h} ${round(rx)} ${h} C ${round(rx - k * rx)} ${h} 0 ${round(h - ry + k * ry)} 0 ${h - ry}`;
  return `M 0 ${ry} ${half(ry, 1)} L ${w} ${h - ry} ${bottom} Z M 0 ${ry} ${half(ry, -1)}`;
}

/** The height of a line of a label of several lines, as a share of its size. */
export const LINE_HEIGHT = 1.2;

/** The size of a label that stands under a BPMN event, gateway or data, in scene units. */
export const OUTSIDE_LABEL_SIZE = 20;

/**
 * How wide the band is along the left side of a BPMN pool or lane that holds its title: a
 * modeler's 30, at the twice the size a BPMN view is drawn.
 */
export const BPMN_BAND = 60;

/**
 * The label under a BPMN event, gateway or data, in lines of at most 16 letters, as a
 * modeler wraps it into a box of 90 by its text.
 */
export function outsideLabel(node: Pick<NodeFrame, "labels">): { size: number; lines: string[] } {
  const text = node.labels.find((label) => label.text !== "")?.text ?? "";
  return { size: OUTSIDE_LABEL_SIZE, lines: text.split("\n").flatMap((paragraph) => wrapWords(paragraph, 16)) };
}

/**
 * The label of a box of a drawing, wrapped to the box as its tool wraps it (design 30): its
 * own lines kept, each broken between words to the width the shape leaves, at the largest
 * size from 28 down to 12 scene units whose lines fit its height. 28 units is a little more
 * than Draw.io's 12 pixels at twice the size a drawing is drawn at, so a label reads
 * from across a room. Past 12 the lines overflow rather than shrink.
 *
 * @example
 * wrappedLabel({ shape: "note", width: 320, height: 160, labels: [{ text: "Only paid orders are refunded.", opacity: 1 }] });
 * // { size: 28, lines: ["Only paid orders", "are refunded."] }
 */
export function wrappedLabel(node: Pick<NodeFrame, "shape" | "width" | "height" | "labels">): { size: number; lines: string[] } {
  const text = node.labels.find((label) => label.text !== "")?.text ?? "";
  // The middle of a diamond or an ellipse is narrower and lower than its box.
  const across = node.width * (node.shape === "diamond" ? 0.55 : node.shape === "ellipse" ? 0.75 : 0.9);
  const down = node.height * (node.shape === "diamond" ? 0.55 : node.shape === "ellipse" ? 0.75 : node.shape === "cylinder" ? 0.6 : 0.85);
  let lines: string[] = [];
  for (let size = 28; size >= 12; size -= 1) {
    const most = Math.max(1, Math.floor(across / (size * 0.56)));
    lines = text.split("\n").flatMap((paragraph) => wrapWords(paragraph, most));
    const longest = Math.max(0, ...lines.map((line) => line.length));
    if (lines.length * size * LINE_HEIGHT <= down && longest <= most) return { size, lines };
  }
  return { size: 12, lines };
}

/** The words of `text` in lines of at most `most` letters; a longer word has a line alone. */
function wrapWords(text: string, most: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ").filter((each) => each !== "")) {
    if (line === "") line = word;
    else if (line.length + 1 + word.length <= most) line = `${line} ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "" || lines.length === 0) lines.push(line);
  return lines;
}

/** The path data of a drawing in the absolute commands `M`, `L`, `C` and `Z`, the only ones a plan holds. */
const DRAWING_PATH = /^[MLCZ0-9.\s-]*$/;
/** The longest path data the renderer draws for one asset, as the compiler bounds it. */
const MOST_DRAWING_BYTES = 128 * 1024;

/**
 * The path data of a drawing moved into a box: each pair of numbers scaled and shifted. A
 * plan may be made by any code, so data that is not of the form the compiler writes is
 * refused, as an image's address is.
 *
 * @example
 * fitted("M0 0 L10 10 Z", "shapes.box", 2, 5, 0); // "M5 0 L25 20 Z"
 */
export function fitted(d: string, asset: string, scale: number, dx: number, dy: number): string {
  if (d.length > MOST_DRAWING_BYTES || !DRAWING_PATH.test(d)) {
    throw new Error(`The drawing of the asset "${asset}" holds path data the renderer does not draw: only the commands M, L, C and Z, with numbers.`);
  }
  let x = true;
  return d.replace(/-?\d*\.?\d+/g, (number) => {
    const value = x ? Number(number) * scale + dx : Number(number) * scale + dy;
    x = !x;
    return String(round(value));
  });
}

/** Points of a box's own frame where they stand on screen, turned with the box around its center. */
function turned(points: readonly (readonly [number, number])[], node: NodeFrame): [number, number][] {
  if (!node.rotate) return points.map(([x, y]) => [x, y]);
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const angle = (node.rotate * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return points.map(([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
}

/** The transform that turns an outline or handles with a turned box, around its center; empty for a box that is not turned. */
function turn(node: NodeFrame): string {
  return node.rotate ? `rotate(${node.rotate} ${round(node.x + node.width / 2)} ${round(node.y + node.height / 2)})` : "";
}

/** True when any part of a node is inside the region on screen. */
function inside(node: NodeFrame, camera: Frame["camera"]): boolean {
  if (node.place) {
    // A node of another view is tested in the units of its own view, where its places are.
    const [scale, dx, dy] = node.place;
    if (scale <= 0) return false;
    const own = { x: (camera.x - dx) / scale, y: (camera.y - dy) / scale, width: camera.width / scale, height: camera.height / scale };
    const { place: _, ...unplaced } = node;
    return inside(unplaced, own);
  }
  if (node.points.length > 0) {
    const xs = node.points.map((p) => p[0]);
    const ys = node.points.map((p) => p[1]);
    return Math.max(...xs) >= camera.x && Math.min(...xs) <= camera.x + camera.width && Math.max(...ys) >= camera.y && Math.min(...ys) <= camera.y + camera.height;
  }
  // A rotated node is kept by the circle around it.
  const reach = node.rotate ? Math.hypot(node.width, node.height) / 2 : 0;
  return (
    node.x + node.width + reach >= camera.x &&
    node.x - reach <= camera.x + camera.width &&
    node.y + node.height + (node.lifeline ?? 0) + reach >= camera.y &&
    node.y - reach <= camera.y + camera.height
  );
}

/** The box a node covers: its own, or around the points of a line or a connector. */
function boundsOf(node: NodeFrame): { x: number; y: number; width: number; height: number } {
  if (node.points.length === 0) return { x: node.x, y: node.y, width: node.width, height: node.height };
  const xs = node.points.map((p) => p[0]);
  const ys = node.points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** How far the label of a connector that runs up or down stands to the right of it, in scene units. */
const LABEL_BESIDE = 12;

/** The size and the lines of a label its notation or its drawing wraps; undefined for a label drawn as it is written. */
function fittedLabel(node: NodeFrame): { readonly size: number; readonly lines: readonly string[] } | undefined {
  const connector = node.shape === "connector" || node.shape === "line";
  if (!connector && node.labelAt !== undefined) return outsideLabel(node);
  if (node.titleSide !== undefined) {
    return {
      size: Math.min(OUTSIDE_LABEL_SIZE + 4, labelSize(node.titleSide === "left" ? { ...node, width: node.height, height: BPMN_BAND } : node)),
      lines: node.labels.flatMap((label) => label.text.split("\n")),
    };
  }
  return node.wrap && !connector ? wrappedLabel(node) : undefined;
}

/**
 * Where the middle line of a label of `node` stands, at `size`: from the corner of a box, or
 * from the origin of the scene for a connector or a line, whose points are the scene's.
 */
function labelPlace(node: NodeFrame, size: number): { readonly x: number; readonly y: number; readonly anchor: "start" | "middle" | "end" } {
  if (node.shape === "connector" || node.shape === "line") {
    // The label of a line of a drawing stands where the drawing puts it, on the line, over a
    // halo of the ground.
    const [x, y] = node.labelAt ?? (node.link ? linkLabelAt(node) : middle(node));
    if (node.labelAt) return { x, y, anchor: "middle" };
    // The label of a connector of a canvas stands above a line that runs across, and beside
    // one that runs up or down, so that the line never crosses its words.
    return !node.link && steep(node) ? { x: x + LABEL_BESIDE, y, anchor: "start" } : { x, y: y - 18, anchor: "middle" };
  }
  if (node.labelAt) return { x: node.labelAt[0] - node.x, y: node.labelAt[1] - node.y, anchor: "middle" };
  if (node.titleSide === "left") return { x: BPMN_BAND / 2, y: node.height / 2, anchor: "middle" };
  // The label of a container of a drawing stands at its top, and a transaction's title under
  // its inner line.
  if (node.titled) return { x: node.width / 2, y: size * 0.9 + (node.border === "double" ? innerInset(node) : 0), anchor: "middle" };
  // The words of a box stand where its `text-align` and `vertical-align` say, the middle by
  // default, and those of an asset under its drawing, which fills the box.
  return wordsAt(node, size);
}

/**
 * The rectangle the words of `node` cover, in scene units, before the node is turned: the
 * words of a drawing or of a BPMN event stand outside its box, and the label of a connector
 * beside its line. The width of a letter is taken as 0.56 of its size. Null without words.
 *
 * @example
 * labelRegion({ ...node, shape: "asset", x: 0, y: 0, width: 60, height: 60, labels: [{ text: "Orders", opacity: 1 }] });
 * // a rectangle under the drawing, its `y` over 60
 */
export function labelRegion(node: NodeFrame): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null {
  const kept = node.labels.filter((label) => label.text !== "");
  if (kept.length === 0) return null;
  const fitted = fittedLabel(node);
  const size = fitted?.size ?? labelSize(node);
  const lines = fitted && kept.length === 1 ? fitted.lines : kept.flatMap((label) => label.text.split("\n"));
  const long = Math.max(...lines.map((line) => line.length)) * size * letterWidth(node.font);
  const tall = lines.length * size * LINE_HEIGHT;
  const place = labelPlace(node, size);
  const sideways = node.titleSide === "left";
  const [width, height] = sideways ? [tall, long] : [long, tall];
  const left = place.anchor === "start" ? place.x : place.anchor === "end" ? place.x - width : place.x - width / 2;
  const free = node.shape === "connector" || node.shape === "line";
  return { x: (free ? 0 : node.x) + left, y: (free ? 0 : node.y) + place.y - height / 2, width, height };
}

/**
 * True when a connector runs more up or down than across where its label stands: the segment
 * halfway along it, or the whole line when it is straight. A connector with one corner has its
 * label at the corner, which stands above it.
 */
function steep(node: NodeFrame): boolean {
  const points = node.points;
  if (points.length === 3 || points.length < 2) return false;
  const lengths = points.slice(1).map((point, i) => Math.hypot(point[0] - (points[i] as readonly [number, number])[0], point[1] - (points[i] as readonly [number, number])[1]));
  let left = lengths.reduce((sum, length) => sum + length, 0) / 2;
  for (const [i, length] of lengths.entries()) {
    if (left <= length) {
      const [a, b] = [points[i] as readonly [number, number], points[i + 1] as readonly [number, number]];
      return Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
    }
    left -= length;
  }
  return false;
}

/** The middle of a connector, where its label goes. */
function middle(node: NodeFrame): [number, number] {
  const first = node.points[0] ?? [0, 0];
  const last = node.points.at(-1) ?? first;
  const corner = node.points.length === 3 ? (node.points[1] as readonly [number, number]) : undefined;
  if (corner) return [corner[0], corner[1]];
  if (node.points.length <= 2) return [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
  return halfway(node.points);
}

/**
 * Where the label of a link of a Mermaid file stands (design 23): halfway along a straight
 * one; over the first segment of a loop to the same box; otherwise over the last segment,
 * which runs straight into the box it names, as Mermaid places an edge's label.
 */
function linkLabelAt(node: NodeFrame): [number, number] {
  const points = node.points;
  if (points.length <= 2) return middle(node);
  const first = points[0] as readonly [number, number];
  const last = points.at(-1) as readonly [number, number];
  const [a, b] = first[0] === last[0] ? [first, points[1] as readonly [number, number]] : [points.at(-2) as readonly [number, number], last];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/** The point halfway along a line of several segments, for the label of a routed connector. */
function halfway(points: readonly (readonly [number, number])[]): [number, number] {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point[0] - (points[i] as readonly [number, number])[0], point[1] - (points[i] as readonly [number, number])[1]));
  let left = lengths.reduce((sum, length) => sum + length, 0) / 2;
  for (const [i, length] of lengths.entries()) {
    const [a, b] = [points[i] as readonly [number, number], points[i + 1] as readonly [number, number]];
    if (left <= length && length > 0) return [a[0] + ((b[0] - a[0]) * left) / length, a[1] + ((b[1] - a[1]) * left) / length];
    left -= length;
  }
  const end = points.at(-1) as readonly [number, number];
  return [end[0], end[1]];
}

function setAttribute(element: Element, name: string, value: string): void {
  if (value === "") {
    element.removeAttribute(name);
  } else if (element.getAttribute(name) !== value) {
    element.setAttribute(name, value);
  }
}

/** Three decimals are enough for a frame, and keep the attributes short. */
function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** The theme from the tokens of a theme in the format of the Design Tokens Community Group. */
export function themeFromTokens(tokens: unknown): Theme {
  const read = (path: string): unknown => {
    let value: unknown = tokens;
    for (const part of path.split(".")) {
      value = (value as Record<string, unknown> | undefined)?.[part];
    }
    const found = (value as { $value?: unknown } | undefined)?.$value;
    if (found === undefined) throw new Error(`The theme has no token \`${path}\`.`);
    return found;
  };
  const color = (path: string) => read(path) as string;
  const dimension = (path: string) => (read(path) as { value: number }).value;
  const families = (path: string): string => (read(path) as string[]).map((name) => (name.includes(" ") ? `'${name}'` : name)).join(", ");
  const family = families("font.family.sans");
  const colors: Record<string, string> = {};
  const collect = (node: unknown, prefix: string): void => {
    if (typeof node !== "object" || node === null) return;
    const value = (node as { $value?: unknown }).$value;
    if (typeof value === "string") {
      colors[prefix] = value;
      return;
    }
    for (const [key, inner] of Object.entries(node)) {
      if (!key.startsWith("$")) collect(inner, prefix === "" ? key : `${prefix}.${key}`);
    }
  };
  collect((tokens as { color?: unknown } | undefined)?.color, "");
  return {
    canvas: color("color.canvas"),
    text: color("color.text.default"),
    muted: color("color.text.muted"),
    nodeFill: color("color.node.fill"),
    nodeStroke: color("color.node.stroke"),
    connector: color("color.connector"),
    focus: color("color.focus"),
    spotlight: color("color.spotlight"),
    selection: color("color.selection"),
    guide: color("color.guide"),
    fontFamily: family,
    monoFamily: families("font.family.mono"),
    handFamily: families("font.family.hand"),
    colors,
    nodeStrokeWidth: dimension("stroke.node"),
    focusStrokeWidth: dimension("stroke.focus"),
    connectorStrokeWidth: dimension("stroke.connector"),
    radius: dimension("radius.node"),
  };
}

export { MARKER_WORDS, type Notation, bracketPath, innerInset, notation, pagePath } from "./bpmn.ts";
export { type Hand, type Hatch, type Outline, type RoughPoint, hatchOf, hatchPath, outlineOf, roughPath } from "./rough.ts";
export { type ExportText, MAX_PNG_PIXELS, PNG_SCALE, exportSvg, pngOf, svgFile } from "./export.ts";
export { POINTS_PER_UNIT, type PdfOptions, PdfRefusal, pdfFromSvg } from "./pdf.ts";
