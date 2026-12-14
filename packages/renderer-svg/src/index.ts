// The SVG renderer: draws the frames of the visual runtime into one <svg> element. It keeps
// the three rules the renderer spike measured (docs/verification/2026-12-11-the-renderer-spike.md):
// a label too small to read is not drawn, a node outside the camera is not drawn, and a node
// moves by one `transform`. It writes text as text, never as markup (the threat model).
import { bracketPath, innerInset, notation, pagePath } from "./bpmn.ts";
import { badgeEdge, badgeInk, type Frame, documentPaint, imageAddress, type Mark, MARK_MARGIN, markPlate, keptColors, keptPlate, mixPaint, type NodeFrame, type Paint, resolvePaint, SPOTLIGHT_DIM } from "@lonely-chart/visual-runtime";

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
 * How far the round handle that turns a box stands above the middle of its outline, in pixels
 * on screen, joined to it by a thin stem. It is round where the eight others are square, so
 * its shape says that it does something else.
 */
export const ROTATE_HANDLE_PIXELS = 24;

/** The four ports of a box, at the middles of its sides, from which a drag connects it (design 10, decision 17). */
export const PORTS = ["n", "e", "s", "w"] as const;

/** A port of a box: the side it stands on. */
export type Port = (typeof PORTS)[number];

/** The width of a port on screen, in pixels: a dot, round like the handle that turns. */
export const PORT_PIXELS = 10;

/** The width, in pixels, of the circle around a port that answers the pointer. */
export const PORT_TARGET_PIXELS = 20;

/** How far a port stands outside the outline of its box, in pixels, beyond its handles. */
export const PORT_OFFSET_PIXELS = 14;

/**
 * What {@link Renderer.setConnecting} draws: the ports of the box `from`, and while a drag
 * goes on, a line from its `port` to the point `to` and the box `target` outlined as the
 * place to drop.
 */
export interface Connecting {
  readonly from: string;
  readonly port?: Port | null;
  readonly to?: readonly [number, number] | null;
  readonly target?: string | null;
}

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

/** Which handles {@link Renderer.setHandles} draws: the eight that resize, the one that turns. */
export interface HandleKinds {
  readonly resize?: boolean;
  readonly rotate?: boolean;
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
   * `rotate`, a round handle {@link ROTATE_HANDLE_PIXELS} above the outline, `data-handle`
   * set to `rotate`. Both kinds by default. The handles turn with a turned box, which gets no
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
   * pointer in a circle of {@link PORT_TARGET_PIXELS}; with `port` and `to`, a dashed line
   * from that port to the point; with `target`, a thick outline around that box, the place
   * to drop. The box's handles are not drawn while it shows its ports. Nothing with null.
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

interface Drawn {
  readonly group: SVGGElement;
  shape: SVGElement | null;
  shapeKind: string;
  /** The dashed lifeline under a participant of a sequence diagram. */
  lifeline: SVGPolylineElement | null;
  /**
   * The notation of BPMN over the shape: the inner line of a double outline, then the
   * outlined, filled and cut layers of its markers; null until a box needs them.
   */
  notation: SVGPathElement[] | null;
  labels: SVGTextElement[];
  last: string;
}

/** A circle as four cubic curves, which the PDF export reads where it reads no arc. */
const CIRCLE = "M 2 5 C 2 3.067 3.567 1.5 5.5 1.5 C 7.433 1.5 9 3.067 9 5 C 9 6.933 7.433 8.5 5.5 8.5 C 3.567 8.5 2 6.933 2 5 Z";

/**
 * The tips of a connector, each a path so that every exporter reads it the same way: an arrow,
 * an open arrow for an asynchronous message, and a cross (design 23), and the ends a drawing
 * adds (design 30). A hollow tip is filled with the ground and outlined in the line's color,
 * so the line does not show through it. Each serves both ends: `auto-start-reverse` turns a
 * tip at the start of a line to face away from it.
 */
const TIPS: ReadonlyArray<{ id: string; head: string; d: string; refX: string; hollow?: true }> = [
  { id: "lc-arrow", head: "arrow", d: "M 0 0 L 10 5 L 0 10 z", refX: "9" },
  { id: "lc-open", head: "open", d: "M 0 0 L 10 5 L 0 10 L 0 8 L 7 5 L 0 2 z", refX: "9" },
  { id: "lc-cross", head: "cross", d: "M 1 0 L 5 4 L 9 0 L 10 1 L 6 5 L 10 9 L 9 10 L 5 6 L 1 10 L 0 9 L 4 5 L 0 1 z", refX: "5" },
  // A block: a wider triangle than the arrow, as Draw.io draws `block` beside `classic`.
  { id: "lc-triangle", head: "triangle", d: "M 0 0 L 10 5 L 0 10 L 1 5 z", refX: "9" },
  { id: "lc-hollow-triangle", head: "hollow-triangle", d: "M 1 1 L 9 5 L 1 9 z", refX: "9", hollow: true },
  { id: "lc-diamond", head: "diamond", d: "M 0 5 L 5 1.5 L 10 5 L 5 8.5 z", refX: "10" },
  { id: "lc-hollow-diamond", head: "hollow-diamond", d: "M 1 5 L 5 2 L 9 5 L 5 8 z", refX: "9", hollow: true },
  { id: "lc-circle", head: "circle", d: CIRCLE, refX: "9" },
  { id: "lc-hollow-circle", head: "hollow-circle", d: CIRCLE, refX: "9", hollow: true },
  { id: "lc-bar", head: "bar", d: "M 7 0 L 8.5 0 L 8.5 10 L 7 10 z", refX: "8" },
  { id: "lc-slash", head: "slash", d: "M 4 10 L 8.5 0 L 10 0.7 L 5.5 10.7 z", refX: "7" },
];

/** The dashes of a dashed connector and of a lifeline, in scene units. */
export const DASH = "10 6";

/** The dots of a dotted connector, in scene units, drawn with round ends. */
export const DOTS = "0.1 8";

/** Make a renderer that draws into an `<svg>` element, which it owns from now on. */
export function createRenderer(svg: SVGSVGElement, initial: Theme): Renderer {
  let theme = initial;
  const document = svg.ownerDocument;
  const make = <K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] =>
    document.createElementNS(SVG, name);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("role", "img");
  const defs = make("defs");
  const tips: SVGPathElement[] = [];
  for (const kind of TIPS) {
    const marker = make("marker");
    marker.setAttribute("id", kind.id);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", kind.refX);
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "6");
    marker.setAttribute("markerHeight", "6");
    marker.setAttribute("orient", "auto-start-reverse");
    const tip = make("path");
    tip.setAttribute("d", kind.d);
    tip.setAttribute("fill", kind.hollow ? theme.canvas : theme.connector);
    if (kind.hollow) {
      tip.setAttribute("stroke", theme.connector);
      tip.setAttribute("stroke-width", "1.2");
    }
    marker.append(tip);
    defs.append(marker);
    tips.push(tip);
  }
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
  svg.append(defs, background, gridLayer, layer, markLayer, selectionLayer, guideLayer, ring, handleLayer, connectLayer);
  let guides: Guides | null = null;
  let connecting: Connecting | null = null;
  let cursor: string | null = null;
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
    TIPS.forEach((kind, at) => {
      if (kind.hollow) setAttribute(tips[at] as SVGPathElement, "fill", ground);
    });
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
        entry = { group, shape: null, shapeKind: "", lifeline: null, notation: null, labels: [], last: "" };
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
    placeRing(frame);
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
    const offset = gap + PORT_OFFSET_PIXELS * unit;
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
        ports.append(area, dot);
      }
      connectLayer.append(target, line, ports);
    }
    const [targetBox, line, ports] = [...connectLayer.children] as [SVGRectElement, SVGLineElement, SVGGElement];
    setAttribute(ports, "transform", turn(node));
    PORTS.forEach((port, at) => {
      const [x, y] = local[port];
      for (const [circle, radius] of [
        [ports.children[at * 2], (PORT_TARGET_PIXELS / 2) * unit],
        [ports.children[at * 2 + 1], (PORT_PIXELS / 2) * unit],
      ] as const) {
        if (!circle) continue;
        setAttribute(circle, "cx", String(round(x)));
        setAttribute(circle, "cy", String(round(y)));
        setAttribute(circle, "r", String(round(radius)));
      }
      const dot = ports.children[at * 2 + 1];
      if (dot) {
        setAttribute(dot, "fill", theme.canvas);
        setAttribute(dot, "stroke", theme.selection);
      }
    });
    // The line leaves the port where it stands on screen, the box turned or not.
    const pressed = connecting.port ? local[connecting.port] : null;
    if (pressed && connecting.to) {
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
  }

  function placeHandles(frame: Frame, scale: number, gap: number): void {
    // A box that shows its ports shows no handles, which would stand in their way.
    const node = handled === null || handled === connecting?.from ? undefined : frame.nodes.find((candidate) => candidate.key === handled);
    const squares = handleKinds.resize !== false && node !== undefined && !node.rotate;
    const turning = handleKinds.rotate !== false;
    if (!node || node.points.length > 0 || !inside(node, frame.camera) || (!squares && !turning)) {
      handleLayer.replaceChildren();
      handleLayer.removeAttribute("transform");
      delete handleLayer.dataset["shape"];
      return;
    }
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
      const y = top - ROTATE_HANDLE_PIXELS * unit;
      setAttribute(stem, "x1", String(round(middleX)));
      setAttribute(stem, "y1", String(round(top - (squares ? side / 2 : 0))));
      setAttribute(stem, "x2", String(round(middleX)));
      setAttribute(stem, "y2", String(round(y + side / 2)));
      setAttribute(stem, "stroke", theme.selection);
      for (const [circle, radius] of [
        [area, target / 2],
        [dot, side / 2],
      ] as const) {
        setAttribute(circle, "cx", String(round(middleX)));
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
    setAttribute(group, "opacity", String(round(node.opacity)));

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
      if (kind === "rectangle" || kind === "rounded" || kind === "note") {
        setAttribute(shape, "width", String(node.width));
        setAttribute(shape, "height", String(node.height));
        // A rounded box of a Mermaid file is a pill, and one of a drawing has the corners its
        // tool gives it; a note has square corners and the canvas behind it, so it reads as a
        // remark and not as a part.
        const radius =
          kind === "rounded"
            ? Math.min(node.width, node.height) * (node.rounding ?? 0.5)
            : kind === "note"
              ? 0
              : node.rounding === 0
                ? 0
                : theme.radius;
        setAttribute(shape, "rx", radius > 0 ? String(round(radius)) : "");
        setAttribute(shape, "fill", fill ?? (kind === "note" ? theme.canvas : theme.nodeFill));
      } else if (kind === "diamond") {
        const w = round(node.width);
        const h = round(node.height);
        setAttribute(shape, "d", `M ${round(w / 2)} 0 L ${w} ${round(h / 2)} L ${round(w / 2)} ${h} L 0 ${round(h / 2)} Z`);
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
        setAttribute(shape, "stroke-dasharray", node.line === "dashed" ? DASH : node.line === "dotted" ? DOTS : "");
        setAttribute(shape, "stroke-linecap", node.line === "dotted" ? "round" : "");
        const tip = TIPS.find((each) => each.head === (node.head ?? "arrow"));
        setAttribute(shape, "marker-end", node.shape === "connector" && tip ? `url(#${tip.id})` : "");
        const tail = TIPS.find((each) => each.head === node.tail);
        setAttribute(shape, "marker-start", node.shape === "connector" && tail ? `url(#${tail.id})` : "");
      }
      if (!connector) {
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
      notate(entry, node, kind, stroke, fill ?? theme.nodeFill, strokeWidth, kept);
    }
    lifeline(entry, node);
    labels(entry, node, scale);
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
    const fitted = under
      ? outsideLabel(node)
      : node.titleSide !== undefined
        ? {
            size: Math.min(OUTSIDE_LABEL_SIZE + 4, labelSize(sideways ? { ...node, width: node.height, height: BPMN_BAND } : node)),
            lines: node.labels.flatMap((label) => label.text.split("\n")),
          }
        : node.wrap && !connector
          ? wrappedLabel(node)
          : undefined;
    const size = fitted?.size ?? labelSize(node);
    const readable = scale === 0 || size * scale >= SMALLEST_LABEL_PIXELS;
    const kept = readable ? node.labels.filter((label) => label.text !== "") : [];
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
    // The label of an asset stands under its drawing, which fills the box; the label of a
    // container of a drawing at its top; the label of a line of a drawing where the drawing
    // puts it, on the line, over a halo of the ground.
    const [cx, cy] = connector
      ? (node.labelAt ?? (node.line !== undefined ? linkLabelAt(node) : middle(node)))
      : under
        ? [(node.labelAt?.[0] ?? 0) - node.x, (node.labelAt?.[1] ?? 0) - node.y]
        : node.shape === "asset"
          ? [node.width / 2, node.height + size * 0.8]
          : sideways
            ? [BPMN_BAND / 2, node.height / 2]
            : node.titled
              ? // A transaction's title stands under its inner line.
                [node.width / 2, size * 0.9 + (node.border === "double" ? innerInset(node) : 0)]
              : [node.width / 2, node.height / 2];
    const above = connector && !node.labelAt;
    wanted.forEach((label, at) => {
      const element = entry.labels[at] as SVGTextElement;
      setAttribute(element, "x", String(round(sideways ? cx + label.shift : cx)));
      setAttribute(element, "y", String(round(sideways ? cy : (above ? cy - 18 : cy) + label.shift)));
      // A title along the left side reads from bottom to top.
      setAttribute(element, "transform", sideways ? `rotate(-90 ${round(cx + label.shift)} ${round(cy)})` : "");
      setAttribute(element, "stroke", node.labelAt && !under ? ground : "");
      setAttribute(element, "stroke-width", node.labelAt && !under ? "8" : "");
      setAttribute(element, "paint-order", node.labelAt && !under ? "stroke" : "");
      setAttribute(element, "font-size", String(round(size)));
      setAttribute(element, "font-family", theme.fontFamily);
      // A dimmed label turns to the muted color at full opacity, which keeps it at 4.5:1 or
      // more in both themes; a connector's label is muted already.
      setAttribute(element, "fill", connector ? theme.muted : paint(mixPaint(theme.text, theme.muted, node.dimmed)));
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
      TIPS.forEach((kind, at) => {
        const tip = tips[at] as SVGPathElement;
        tip.setAttribute("fill", kind.hollow ? theme.canvas : theme.connector);
        if (kind.hollow) tip.setAttribute("stroke", theme.connector);
      });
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
      ring.remove();
      handleLayer.remove();
      connectLayer.remove();
      drawn.clear();
      drawnMarks.clear();
    },
  };
}

/**
 * The size of the label of a node, in scene units: 22 on a connector; otherwise a part of the
 * node's height, shrunk until the longest label fits its width, at letters of about 0.56 of
 * their size wide. The studio's field of text takes the same size, so typing looks as drawn.
 *
 * @example
 * labelSize({ shape: "rectangle", width: 400, height: 100, labels: [{ text: "4 Transport", opacity: 1 }] }); // 38
 */
export function labelSize(node: Pick<NodeFrame, "shape" | "width" | "height" | "labels">): number {
  if (node.shape === "connector" || node.shape === "line") return 22;
  const longest = Math.max(1, ...node.labels.map((label) => label.text.length));
  // Under an asset, a label may be twice as wide as the drawing.
  if (node.shape === "asset") return Math.max(12, Math.min(22, (node.width * 1.8) / (longest * 0.56)));
  return Math.min(
    node.shape === "text" ? node.height * 0.6 : Math.max(12, Math.min(node.height * 0.38, 40)),
    // The middle of a diamond or an ellipse is narrower than its box.
    (node.width * (node.shape === "diamond" ? 0.55 : node.shape === "ellipse" ? 0.75 : 0.9)) / (longest * 0.56),
  );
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
    colors,
    nodeStrokeWidth: dimension("stroke.node"),
    focusStrokeWidth: dimension("stroke.focus"),
    connectorStrokeWidth: dimension("stroke.connector"),
    radius: dimension("radius.node"),
  };
}

export { MARKER_WORDS, type Notation, bracketPath, innerInset, notation, pagePath } from "./bpmn.ts";
export { type ExportText, MAX_PNG_PIXELS, PNG_SCALE, exportSvg, pngOf, svgFile } from "./export.ts";
export { POINTS_PER_UNIT, type PdfOptions, PdfRefusal, pdfFromSvg } from "./pdf.ts";
