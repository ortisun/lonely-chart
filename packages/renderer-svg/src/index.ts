// The SVG renderer: draws the frames of the visual runtime into one <svg> element. It keeps
// the three rules the renderer spike measured (docs/verification/2026-12-11-the-renderer-spike.md):
// a label too small to read is not drawn, a node outside the camera is not drawn, and a node
// moves by one `transform`. It writes text as text, never as markup (the threat model).
import type { Frame, NodeFrame } from "@lonely-chart/visual-runtime";

const SVG = "http://www.w3.org/2000/svg";

/** The values of the theme that the renderer draws with, read from its tokens. */
export interface Theme {
  readonly canvas: string;
  readonly text: string;
  readonly muted: string;
  readonly nodeFill: string;
  readonly nodeStroke: string;
  readonly connector: string;
  readonly focus: string;
  readonly fontFamily: string;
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
  /** The number of node elements on screen, for tests and measurements. */
  readonly drawn: number;
  /** Remove everything the renderer added. */
  dispose(): void;
}

interface Drawn {
  readonly group: SVGGElement;
  shape: SVGElement | null;
  shapeKind: string;
  labels: SVGTextElement[];
  last: string;
}

/** Make a renderer that draws into an `<svg>` element, which it owns from now on. */
export function createRenderer(svg: SVGSVGElement, initial: Theme): Renderer {
  let theme = initial;
  const document = svg.ownerDocument;
  const make = <K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] =>
    document.createElementNS(SVG, name);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("role", "img");
  const defs = make("defs");
  const marker = make("marker");
  marker.setAttribute("id", "lc-arrow");
  marker.setAttribute("viewBox", "0 0 10 10");
  marker.setAttribute("refX", "9");
  marker.setAttribute("refY", "5");
  marker.setAttribute("markerWidth", "6");
  marker.setAttribute("markerHeight", "6");
  marker.setAttribute("orient", "auto-start-reverse");
  const tip = make("path");
  tip.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
  tip.setAttribute("fill", theme.connector);
  marker.append(tip);
  defs.append(marker);
  const background = make("rect");
  background.setAttribute("x", "-100000");
  background.setAttribute("y", "-100000");
  background.setAttribute("width", "200000");
  background.setAttribute("height", "200000");
  const layer = make("g");
  const ring = make("rect");
  ring.dataset["cursor"] = "";
  ring.setAttribute("fill", "none");
  ring.setAttribute("stroke-dasharray", "10 6");
  ring.setAttribute("vector-effect", "non-scaling-stroke");
  ring.setAttribute("pointer-events", "none");
  ring.setAttribute("display", "none");
  svg.append(defs, background, layer, ring);
  let cursor: string | null = null;

  const drawn = new Map<string, Drawn>();
  let pixelWidth = 0;
  let count = 0;

  function render(frame: Frame): void {
    const camera = frame.camera;
    svg.setAttribute("viewBox", `${camera.x} ${camera.y} ${camera.width} ${camera.height}`);
    background.setAttribute("fill", frame.background ?? theme.canvas);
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
        entry = { group, shape: null, shapeKind: "", labels: [], last: "" };
        drawn.set(node.key, entry);
      }
      update(entry, node, scale);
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
    placeRing(frame);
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
    const signature = JSON.stringify([node, scale > 0 ? Math.round(scale * 1000) : 0]);
    if (signature === entry.last) return;
    entry.last = signature;
    const group = entry.group;
    const connector = node.shape === "connector" || node.shape === "line";
    const transform = connector
      ? ""
      : `translate(${node.x} ${node.y})${node.rotate ? ` rotate(${node.rotate} ${node.width / 2} ${node.height / 2})` : ""}`;
    setAttribute(group, "transform", transform);
    setAttribute(group, "opacity", String(round(node.opacity)));

    const kind = node.shape === "line" ? "connector" : node.shape;
    if (entry.shapeKind !== kind) {
      entry.shape?.remove();
      entry.shape = kind === "rectangle" ? make("rect") : kind === "ellipse" ? make("ellipse") : kind === "connector" ? make("polyline") : null;
      entry.shapeKind = kind;
      if (entry.shape) group.prepend(entry.shape);
    }
    const stroke = node.focus ? theme.focus : (node.stroke ?? (connector ? theme.connector : theme.nodeStroke));
    const strokeWidth = node.focus
      ? theme.focusStrokeWidth
      : (node.strokeWidth ?? (connector ? theme.connectorStrokeWidth : theme.nodeStrokeWidth));
    const shape = entry.shape;
    if (shape) {
      setAttribute(shape, "stroke", stroke);
      setAttribute(shape, "stroke-width", String(strokeWidth));
      if (kind === "rectangle") {
        setAttribute(shape, "width", String(node.width));
        setAttribute(shape, "height", String(node.height));
        setAttribute(shape, "rx", String(theme.radius));
        setAttribute(shape, "fill", node.fill ?? theme.nodeFill);
      } else if (kind === "ellipse") {
        setAttribute(shape, "cx", String(node.width / 2));
        setAttribute(shape, "cy", String(node.height / 2));
        setAttribute(shape, "rx", String(node.width / 2));
        setAttribute(shape, "ry", String(node.height / 2));
        setAttribute(shape, "fill", node.fill ?? theme.nodeFill);
      } else {
        setAttribute(shape, "points", node.points.map(([x, y]) => `${round(x)},${round(y)}`).join(" "));
        setAttribute(shape, "fill", "none");
        if (node.shape === "connector") setAttribute(shape, "marker-end", "url(#lc-arrow)");
      }
    }
    labels(entry, node, scale);
  }

  function labels(entry: Drawn, node: NodeFrame, scale: number): void {
    const connector = node.shape === "connector" || node.shape === "line";
    const longest = Math.max(1, ...node.labels.map((label) => label.text.length));
    // Letters of about 0.56 of their size wide: shrink a label until it fits its node.
    const size = connector
      ? 22
      : Math.min(node.shape === "text" ? node.height * 0.6 : Math.max(12, Math.min(node.height * 0.38, 40)), (node.width * 0.9) / (longest * 0.56));
    const readable = scale === 0 || size * scale >= SMALLEST_LABEL_PIXELS;
    const wanted = readable ? node.labels.filter((label) => label.text !== "") : [];
    while (entry.labels.length > wanted.length) entry.labels.pop()?.remove();
    while (entry.labels.length < wanted.length) {
      const label = make("text");
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "central");
      entry.group.append(label);
      entry.labels.push(label);
    }
    const [cx, cy] = connector ? middle(node) : [node.width / 2, node.height / 2];
    wanted.forEach((label, at) => {
      const element = entry.labels[at] as SVGTextElement;
      setAttribute(element, "x", String(round(cx)));
      setAttribute(element, "y", String(round(connector ? cy - 18 : cy)));
      setAttribute(element, "font-size", String(round(size)));
      setAttribute(element, "font-family", theme.fontFamily);
      setAttribute(element, "fill", connector ? theme.muted : theme.text);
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
      tip.setAttribute("fill", theme.connector);
      for (const entry of drawn.values()) entry.last = "";
    },
    setCursor(key: string | null): void {
      cursor = key;
    },
    get drawn(): number {
      return count;
    },
    dispose(): void {
      defs.remove();
      background.remove();
      layer.remove();
      ring.remove();
      drawn.clear();
    },
  };
}

/** True when any part of a node is inside the region on screen. */
function inside(node: NodeFrame, camera: Frame["camera"]): boolean {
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
    node.y + node.height + reach >= camera.y &&
    node.y - reach <= camera.y + camera.height
  );
}

/** The middle of a connector, where its label goes. */
function middle(node: NodeFrame): [number, number] {
  const first = node.points[0] ?? [0, 0];
  const last = node.points.at(-1) ?? first;
  const corner = node.points.length === 3 ? (node.points[1] as readonly [number, number]) : undefined;
  return corner ? [corner[0], corner[1]] : [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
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
  const family = (read("font.family.sans") as string[]).map((name) => (name.includes(" ") ? `'${name}'` : name)).join(", ");
  return {
    canvas: color("color.canvas"),
    text: color("color.text.default"),
    muted: color("color.text.muted"),
    nodeFill: color("color.node.fill"),
    nodeStroke: color("color.node.stroke"),
    connector: color("color.connector"),
    focus: color("color.focus"),
    fontFamily: family,
    nodeStrokeWidth: dimension("stroke.node"),
    focusStrokeWidth: dimension("stroke.focus"),
    connectorStrokeWidth: dimension("stroke.connector"),
    radius: dimension("radius.node"),
  };
}
