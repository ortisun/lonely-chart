/**
 * The notation of BPMN the renderer draws on a box of a BPMN view (design 30, decision 5):
 * the markers of events, gateways, tasks, activities and data, and the inner line of a
 * double outline. Every glyph is written in a square of side 1 and placed on its box, as
 * moves, lines and cubic curves, which the SVG, PNG and PDF exports all read.
 *
 * A glyph has three layers: `outline`, stroked in the line's color; `solid`, filled in the
 * line's color, as a throwing event's marker or a gateway's; and `cut`, stroked in the box's
 * fill over the solid, as the flap of a filled envelope.
 */

/** The paths of the notation of one box, in the box's own units, from its top-left corner. */
export interface Notation {
  readonly inner: string;
  readonly outline: string;
  readonly solid: string;
  readonly cut: string;
}

interface Glyph {
  readonly outline?: string;
  readonly solid?: string;
  readonly cut?: string;
}

/** The control distance of a quarter of a circle drawn as one cubic curve, for a radius of 1. */
const KAPPA = 0.5523;

/** A circle as four cubic curves, clockwise on the screen, or the other way when `reversed`. */
function circle(cx: number, cy: number, r: number, reversed = false): string {
  const k = r * KAPPA;
  if (reversed) {
    return `M ${cx + r} ${cy} C ${cx + r} ${cy - k} ${cx + k} ${cy - r} ${cx} ${cy - r} C ${cx - k} ${cy - r} ${cx - r} ${cy - k} ${cx - r} ${cy} C ${cx - r} ${cy + k} ${cx - k} ${cy + r} ${cx} ${cy + r} C ${cx + k} ${cy + r} ${cx + r} ${cy + k} ${cx + r} ${cy} Z`;
  }
  return `M ${cx + r} ${cy} C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} Z`;
}

/** A closed polygon through `points`. */
function polygon(points: readonly (readonly [number, number])[]): string {
  return `${points.map(([x, y], at) => `${at === 0 ? "M" : "L"} ${x} ${y}`).join(" ")} Z`;
}

/** A regular polygon of `sides` around a middle, its first corner at the top. */
function regular(sides: number, cx: number, cy: number, r: number): string {
  return polygon(
    Array.from({ length: sides }, (_, at) => {
      const angle = -Math.PI / 2 + (at * 2 * Math.PI) / sides;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
    }),
  );
}

/**
 * A bar through the middle of the square at `degrees`, of `length` and `width`. Every bar
 * turns the same way round, so bars that cross fill as one shape.
 */
function bar(degrees: number, length: number, width: number): string {
  const angle = (degrees * Math.PI) / 180;
  const [ux, uy] = [Math.cos(angle) * (length / 2), Math.sin(angle) * (length / 2)];
  const [vx, vy] = [-Math.sin(angle) * (width / 2), Math.cos(angle) * (width / 2)];
  return polygon([
    [0.5 + ux + vx, 0.5 + uy + vy],
    [0.5 + ux - vx, 0.5 + uy - vy],
    [0.5 - ux - vx, 0.5 - uy - vy],
    [0.5 - ux + vx, 0.5 - uy + vy],
  ]);
}

/** A rectangle from one corner to the other. */
function rectangle(x1: number, y1: number, x2: number, y2: number): string {
  return polygon([
    [x1, y1],
    [x2, y1],
    [x2, y2],
    [x1, y2],
  ]);
}

const ENVELOPE = rectangle(0.1, 0.25, 0.9, 0.75);
const FLAP = "M 0.1 0.25 L 0.5 0.52 L 0.9 0.25";
const LIGHTNING = polygon([
  [0.15, 0.85],
  [0.35, 0.2],
  [0.6, 0.55],
  [0.85, 0.15],
  [0.65, 0.8],
  [0.4, 0.45],
]);
const CHEVRON = polygon([
  [0.5, 0.1],
  [0.82, 0.88],
  [0.5, 0.6],
  [0.18, 0.88],
]);
const REWIND = `${polygon([
  [0.48, 0.2],
  [0.48, 0.8],
  [0.1, 0.5],
])} ${polygon([
  [0.88, 0.2],
  [0.88, 0.8],
  [0.5, 0.5],
])}`;
const LINK = polygon([
  [0.1, 0.35],
  [0.55, 0.35],
  [0.55, 0.15],
  [0.9, 0.5],
  [0.55, 0.85],
  [0.55, 0.65],
  [0.1, 0.65],
]);
const TRIANGLE = polygon([
  [0.5, 0.12],
  [0.88, 0.82],
  [0.12, 0.82],
]);
const PENTAGON = regular(5, 0.5, 0.54, 0.4);
const CROSS = `${bar(45, 0.8, 0.16)} ${bar(135, 0.8, 0.16)}`;
const PLUS = `${bar(0, 0.8, 0.16)} ${bar(90, 0.8, 0.16)}`;
const GEAR = `${polygon(
  Array.from({ length: 16 }, (_, at) => {
    const angle = (at * Math.PI) / 8;
    const r = at % 2 === 0 ? 0.46 : 0.34;
    return [0.5 + r * Math.cos(angle), 0.5 + r * Math.sin(angle)] as const;
  }),
)} ${circle(0.5, 0.5, 0.14)}`;

/** Each marker, in its square. */
const GLYPHS: Readonly<Record<string, Glyph>> = {
  "message-catch": { outline: `${ENVELOPE} ${FLAP}` },
  "message-throw": { solid: ENVELOPE, cut: FLAP },
  "timer-catch": { outline: `${circle(0.5, 0.5, 0.42)} M 0.5 0.5 L 0.5 0.2 M 0.5 0.5 L 0.72 0.5` },
  "error-catch": { outline: LIGHTNING },
  "error-throw": { solid: LIGHTNING },
  "escalation-catch": { outline: CHEVRON },
  "escalation-throw": { solid: CHEVRON },
  "cancel-catch": { outline: CROSS },
  "cancel-throw": { solid: CROSS },
  "compensate-catch": { outline: REWIND },
  "compensate-throw": { solid: REWIND },
  "conditional-catch": {
    outline: `${rectangle(0.22, 0.12, 0.78, 0.88)} M 0.32 0.32 L 0.68 0.32 M 0.32 0.5 L 0.68 0.5 M 0.32 0.68 L 0.68 0.68`,
  },
  "link-catch": { outline: LINK },
  "link-throw": { solid: LINK },
  "signal-catch": { outline: TRIANGLE },
  "signal-throw": { solid: TRIANGLE },
  "terminate-throw": { solid: circle(0.5, 0.5, 0.36) },
  "multiple-catch": { outline: PENTAGON },
  "multiple-throw": { solid: PENTAGON },
  "parallel-multiple-catch": {
    outline: polygon([
      [0.4, 0.1],
      [0.6, 0.1],
      [0.6, 0.4],
      [0.9, 0.4],
      [0.9, 0.6],
      [0.6, 0.6],
      [0.6, 0.9],
      [0.4, 0.9],
      [0.4, 0.6],
      [0.1, 0.6],
      [0.1, 0.4],
      [0.4, 0.4],
    ]),
  },
  exclusive: { solid: CROSS },
  parallel: { solid: PLUS },
  inclusive: { solid: `${circle(0.5, 0.5, 0.38)} ${circle(0.5, 0.5, 0.27, true)}` },
  "event-based": { outline: `${circle(0.5, 0.5, 0.44)} ${circle(0.5, 0.5, 0.36)} ${regular(5, 0.5, 0.52, 0.2)}` },
  complex: { solid: `${PLUS} ${CROSS}` },
  "user-task": { outline: `${circle(0.5, 0.3, 0.18)} M 0.12 0.95 C 0.12 0.58 0.88 0.58 0.88 0.95 Z` },
  "service-task": { outline: GEAR },
  "send-task": { solid: ENVELOPE, cut: FLAP },
  "receive-task": { outline: `${ENVELOPE} ${FLAP}` },
  "manual-task": {
    outline: `${rectangle(0.1, 0.45, 0.55, 0.9)} M 0.55 0.52 L 0.92 0.52 M 0.55 0.66 L 0.95 0.66 M 0.55 0.8 L 0.88 0.8 M 0.3 0.45 L 0.5 0.15 L 0.6 0.2 L 0.45 0.45`,
  },
  "business-rule-task": {
    outline: `${rectangle(0.1, 0.2, 0.9, 0.8)} M 0.1 0.6 L 0.9 0.6 M 0.35 0.4 L 0.35 0.8`,
    solid: rectangle(0.1, 0.2, 0.9, 0.4),
  },
  "script-task": {
    outline:
      "M 0.3 0.1 L 0.85 0.1 C 0.65 0.35 0.9 0.65 0.7 0.9 L 0.15 0.9 C 0.35 0.65 0.1 0.35 0.3 0.1 Z M 0.33 0.3 L 0.68 0.3 M 0.38 0.5 L 0.73 0.5 M 0.33 0.7 L 0.68 0.7",
  },
  loop: {
    outline:
      "M 0.28 0.78 C 0.08 0.6 0.12 0.24 0.4 0.15 C 0.68 0.06 0.92 0.3 0.86 0.56 C 0.82 0.72 0.7 0.82 0.56 0.85 M 0.28 0.78 L 0.3 0.58 M 0.28 0.78 L 0.1 0.72",
  },
  "parallel-instances": { solid: `${rectangle(0.18, 0.1, 0.3, 0.9)} ${rectangle(0.44, 0.1, 0.56, 0.9)} ${rectangle(0.7, 0.1, 0.82, 0.9)}` },
  "sequential-instances": { solid: `${rectangle(0.1, 0.18, 0.9, 0.3)} ${rectangle(0.1, 0.44, 0.9, 0.56)} ${rectangle(0.1, 0.7, 0.9, 0.82)}` },
  compensation: { outline: REWIND },
  collapsed: { outline: `${rectangle(0.1, 0.1, 0.9, 0.9)} M 0.5 0.25 L 0.5 0.75 M 0.25 0.5 L 0.75 0.5` },
  "ad-hoc": { outline: "M 0.1 0.58 C 0.25 0.3 0.4 0.3 0.5 0.5 C 0.6 0.7 0.75 0.7 0.9 0.42" },
  "data-input": { outline: LINK },
  "data-output": { solid: LINK },
};

/** The markers a task's kind or a data object's flow draws at the top-left corner. */
const CORNER = new Set(["user-task", "service-task", "send-task", "receive-task", "manual-task", "business-rule-task", "script-task", "data-input", "data-output"]);

/** The words of the markers this renderer draws. */
export const MARKER_WORDS: readonly string[] = Object.keys(GLYPHS);

/** A path written in the square of side 1, moved to `x` and `y` at `size`. */
function place(path: string, x: number, y: number, size: number): string {
  const tokens = path.trim().split(/\s+/);
  const out: string[] = [];
  let pair = 0;
  for (const token of tokens) {
    if (/^[A-Za-z]$/.test(token)) {
      out.push(token);
      pair = 0;
      continue;
    }
    const value = Number(token);
    out.push(String(Math.round((pair % 2 === 0 ? x + value * size : y + value * size) * 100) / 100));
    pair += 1;
  }
  return out.join(" ");
}

/** The shape of a box, as the notation needs to place its marks. */
export interface Box {
  readonly shape: string;
  readonly width: number;
  readonly height: number;
  readonly border?: string | undefined;
  readonly markers?: readonly string[] | undefined;
  /** The radius of the box's corners, for the inner line of a double outline. */
  readonly radius: number;
}

/**
 * The paths of the notation of `box`: a marker in the middle of an event or a gateway, a
 * task's kind at its top-left corner, an activity's markers in a row at its bottom, and the
 * inner line of a double outline.
 *
 * @example
 * notation({ shape: "circle", width: 72, height: 72, border: "double", markers: ["timer-catch"], radius: 0 }).inner;
 * // a circle of radius 30, 6 inside the outline
 */
export function notation(box: Box): Notation {
  const layers = { outline: [] as string[], solid: [] as string[], cut: [] as string[] };
  const add = (glyph: Glyph, x: number, y: number, size: number): void => {
    if (glyph.outline) layers.outline.push(place(glyph.outline, x, y, size));
    if (glyph.solid) layers.solid.push(place(glyph.solid, x, y, size));
    if (glyph.cut) layers.cut.push(place(glyph.cut, x, y, size));
  };
  const short = Math.min(box.width, box.height);
  const markers = (box.markers ?? []).filter((marker) => Object.hasOwn(GLYPHS, marker));
  if (box.shape === "circle" || box.shape === "diamond") {
    const size = short * (box.shape === "circle" ? 0.55 : 0.5);
    for (const marker of markers) add(GLYPHS[marker] as Glyph, (box.width - size) / 2, (box.height - size) / 2, size);
  } else {
    const corner = markers.filter((marker) => CORNER.has(marker));
    const bottom = markers.filter((marker) => !CORNER.has(marker));
    const size = Math.max(14, Math.min(36, short * (box.shape === "page" ? 0.3 : 0.17)));
    const pad = size * 0.4;
    for (const marker of corner) add(GLYPHS[marker] as Glyph, pad, pad, size);
    const gap = size * 0.3;
    const row = bottom.length * size + Math.max(0, bottom.length - 1) * gap;
    bottom.forEach((marker, at) => add(GLYPHS[marker] as Glyph, (box.width - row) / 2 + at * (size + gap), box.height - size - pad * 0.6, size));
  }
  let inner = "";
  if (box.border === "double" || box.border === "dashed-double") {
    const inset = innerInset(box);
    inner =
      box.shape === "circle"
        ? circle(box.width / 2, box.height / 2, Math.max(1, short / 2 - inset))
        : roundedRectangle(inset, inset, box.width - 2 * inset, box.height - 2 * inset, Math.max(0, box.radius - inset));
  }
  const round = (path: string): string => path.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value) * 100) / 100));
  return {
    inner: round(inner),
    outline: layers.outline.join(" "),
    solid: layers.solid.join(" "),
    cut: layers.cut.join(" "),
  };
}

/** How far inside a double outline its inner line stands. */
export function innerInset(box: { readonly width: number; readonly height: number }): number {
  return Math.max(4, Math.min(box.width, box.height) * 0.08);
}

/** A rectangle with corners of `r`, each a cubic curve. */
function roundedRectangle(x: number, y: number, w: number, h: number, r: number): string {
  if (r <= 0) return rectangle(x, y, x + w, y + h);
  const k = r * (1 - KAPPA);
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `C ${x + w - k} ${y} ${x + w} ${y + k} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h - r}`,
    `C ${x + w} ${y + h - k} ${x + w - k} ${y + h} ${x + w - r} ${y + h}`,
    `L ${x + r} ${y + h}`,
    `C ${x + k} ${y + h} ${x} ${y + h - k} ${x} ${y + h - r}`,
    `L ${x} ${y + r}`,
    `C ${x} ${y + k} ${x + k} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

/**
 * The outline of a page with its top-right corner folded, a BPMN data object, in a box of
 * `width` by `height`.
 */
export function pagePath(width: number, height: number): string {
  const fold = Math.min(width, height) * 0.25;
  const w = Math.round(width * 100) / 100;
  const h = Math.round(height * 100) / 100;
  const f = Math.round(fold * 100) / 100;
  return `M 0 0 L ${w - f} 0 L ${w} ${f} L ${w} ${h} L 0 ${h} Z M ${w - f} 0 L ${w - f} ${f} L ${w} ${f}`;
}

/** An open bracket at the left of a box, a BPMN text annotation. */
export function bracketPath(width: number, height: number): string {
  const arm = Math.min(20, width * 0.15);
  return `M ${Math.round(arm * 100) / 100} 0 L 0 0 L 0 ${Math.round(height * 100) / 100} L ${Math.round(arm * 100) / 100} ${Math.round(height * 100) / 100}`;
}
