// Shapes that carry a label: a dot with its name inside, a dot that marks a place, and a
// line or an arrow with a label on it. The label is native text, so it is read by a screen
// reader and drawn with the fonts of the theme. A label on a line sits on a box of the color
// of the canvas, so that the line does not run through the words.
import { SMALL_BUFF, type Vec3, lerp } from "../math/vec.ts";
import { ACCENT, BACKGROUND, FOREGROUND, type Paint } from "../paint.ts";
import { Arrow, type ArrowOptions, BackgroundRectangle, DEFAULT_DOT_RADIUS, Dot, Line, type LineOptions, SurroundingRectangle } from "./geometry.ts";
import type { Mobject } from "./mobject.ts";
import { Text, type TextOptions } from "./text.ts";
import { type StyleOptions, VGroup } from "./vmobject.ts";

/** How a dot with a label inside is made. */
export interface LabeledDotOptions extends StyleOptions {
  /** The radius of the dot. By default it is as large as the label needs. */
  readonly radius?: number;
  /** The gap between the label and the rim of the dot: 0.1 by default. */
  readonly buff?: number;
  /** The place of the center of the dot. */
  readonly point?: Vec3;
  /** The size of a label given as a string: 48 by default. */
  readonly fontSize?: number;
  /** The paint of a label given as a string: the color of the canvas, to read on the dot. */
  readonly labelColor?: Paint;
}

/**
 * A dot with a label inside it. The dot is filled with the color of text and the label has
 * the color of the canvas, so the pair reads in the light and in the dark theme.
 *
 * @example
 * new LabeledDot("A");
 * new LabeledDot(new Text("42", { color: BACKGROUND, fontSize: 32 }), { color: BLUE });
 */
export class LabeledDot extends Dot {
  /** The label inside the dot. */
  label: Text;

  constructor(label: string | Text, options: LabeledDotOptions = {}) {
    const text = typeof label === "string" ? new Text(label, { color: options.labelColor ?? BACKGROUND, ...(options.fontSize === undefined ? {} : { fontSize: options.fontSize }) }) : label;
    const radius = options.radius ?? (options.buff ?? SMALL_BUFF) + Math.hypot(text.getWidth(), text.getHeight()) / 2;
    super({ ...options, radius });
    this.label = text;
    text.moveTo(this.getCenter());
    this.add(text);
  }
}

/**
 * A dot with a ring around it, which marks a place over a drawing: larger than a Dot, in the
 * accent color, with a rim in the color of text.
 *
 * @example
 * new AnnotationDot({ point: [1, 2, 0] });
 */
export class AnnotationDot extends Dot {
  constructor(options: StyleOptions & { readonly point?: Vec3; readonly radius?: number } = {}) {
    super({ strokeWidth: 5, strokeColor: FOREGROUND, fillColor: ACCENT, ...options, radius: options.radius ?? DEFAULT_DOT_RADIUS * 1.3 });
  }
}

/** How the label of a line is made. */
export interface LabelOptions {
  /** The look of a label given as a string. */
  readonly labelConfig?: TextOptions;
  /** The look of the box behind the label: the color of the canvas, with no gap, by default. */
  readonly boxConfig?: StyleOptions & { readonly buff?: number };
  /** The look of the frame around the label: a thin line in the color of text by default. */
  readonly frameConfig?: StyleOptions & { readonly buff?: number };
}

/**
 * A label on a box of the color of the canvas, with a thin frame: what sits on a labeled
 * line. Its inner objects are the box, the text and the frame, in that order. Manim names it
 * `Label`; here that name is the label of a node of a frame.
 *
 * @example
 * new BoxedLabel("12 ms", { frameConfig: { strokeWidth: 0 } });
 */
export class BoxedLabel extends VGroup {
  /** The text of the label. */
  renderedLabel: Text;
  /** The box behind the text. */
  backgroundRect: BackgroundRectangle;
  /** The frame around the text. */
  frame: SurroundingRectangle;

  constructor(label: string | Text, options: LabelOptions = {}) {
    super();
    this.renderedLabel = typeof label === "string" ? new Text(label, options.labelConfig) : label;
    this.backgroundRect = new BackgroundRectangle(this.renderedLabel, { color: BACKGROUND, buff: 0.05, fillOpacity: 1, strokeWidth: 0.5, ...options.boxConfig });
    this.frame = new SurroundingRectangle(this.renderedLabel, { color: FOREGROUND, buff: 0.05, strokeWidth: 0.5, ...options.frameConfig });
    this.add(this.backgroundRect, this.renderedLabel, this.frame);
  }
}

/** How a line with a label is made. */
export interface LabeledLineOptions extends LineOptions, LabelOptions {
  /** Where the label sits, as a share of the way from the start to the end: 0.5 by default. */
  readonly labelPosition?: number;
}

function labelAt(owner: Mobject, label: string | Text, options: LabeledLineOptions, start: Vec3, end: Vec3): BoxedLabel {
  const made = new BoxedLabel(label, options);
  made.moveTo(lerp(start, end, options.labelPosition ?? 0.5));
  owner.add(made);
  return made;
}

/**
 * A line with a label on it.
 *
 * @example
 * new LabeledLine("0.5", LEFT, RIGHT);
 * new LabeledLine("near the end", ORIGIN, [3, 1, 0], { labelPosition: 0.8, labelConfig: { fontSize: 24 } });
 */
export class LabeledLine extends Line {
  /** The label, with its box and its frame. */
  label: BoxedLabel;

  constructor(label: string | Text, start?: Vec3 | Mobject, end?: Vec3 | Mobject, options: LabeledLineOptions = {}) {
    super(start, end, options);
    // Along the path, so that the label of a line bent by pathArc sits on the line.
    const at = this.pointFromProportion(options.labelPosition ?? 0.5);
    this.label = labelAt(this, label, options, at, at);
  }
}

/**
 * An arrow with a label on it. The share of the way is measured from the start of the arrow
 * to the point of its tip.
 *
 * @example
 * new LabeledArrow("calls", client, server);
 */
export class LabeledArrow extends Arrow {
  /** The label, with its box and its frame. */
  label: BoxedLabel;

  constructor(label: string | Text, start?: Vec3 | Mobject, end?: Vec3 | Mobject, options: LabeledLineOptions & ArrowOptions = {}) {
    super(start, end, options);
    this.label = labelAt(this, label, options, this.getStart(), this.tip.points[0] ?? this.getEnd());
  }
}
