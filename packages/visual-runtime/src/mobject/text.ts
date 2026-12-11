// Text drawn by the browser with the fonts of the theme. A text keeps the four corners of
// its box as points, so it is moved, scaled and turned like any object, and the renderer
// places its line from those corners. Its letters are not paths: to morph letters, use TeX.
import { type FontSpec, type TextMeasure, currentRecording, estimateText } from "../environment.ts";
import type { Mark, Projection } from "../marks.ts";
import { DOWN, LEFT, type Vec3, lerp, sub } from "../math/vec.ts";
import { FOREGROUND, type Paint, mixPaint } from "../paint.ts";
import { Group, Mobject } from "./mobject.ts";

/** The size of text that names none: 48, which is 0.48 scene units for an em. */
export const DEFAULT_FONT_SIZE = 48;

/** The share of the height of a line that is under its baseline. */
const DESCENT = 0.25;

/** The size of the font before the matrix of a text mark, so that the matrix carries the scale. */
const MARK_FONT_SIZE = 100;

/** How a text is made. */
export interface TextOptions {
  /** One hundredth of a scene unit for each unit: 48 by default. */
  readonly fontSize?: number;
  readonly color?: Paint;
  /** The family of the theme: `sans` by default, `mono` for code. */
  readonly family?: "sans" | "mono";
  readonly weight?: "normal" | "bold";
  readonly italic?: boolean;
}

/**
 * One line of text.
 *
 * @example
 * const title = new Text("One clock", { fontSize: 64, weight: "bold" }).toEdge(UP);
 *
 * @throws Error when the text has a line break: use {@link Paragraph} for several lines.
 */
export class Text extends Mobject {
  /** The characters of the line. */
  text: string;
  /** The family of the theme the text is drawn with. */
  family: "sans" | "mono";
  /** The weight of the font. */
  weight: "normal" | "bold";
  /** True for an italic font. */
  italic: boolean;
  /** The paint of the letters. */
  fillPaint: Paint;
  /** The opacity of the letters, from 0 to 1. */
  fillOpacity = 1;
  /** The share of the characters shown, from 0 to 1. */
  drawn = 1;
  /** The width of the line in ems of its font, as it was measured. */
  ems: number;
  /**
   * The measure of text of the recording the text was made in. A text rewritten by an updater
   * while the timeline plays, outside the recording, is measured the same way.
   */
  measure: TextMeasure;

  constructor(text: string, options: TextOptions = {}) {
    super();
    if (text.includes("\n")) throw new Error("A Text holds one line: use Paragraph for several lines.");
    this.text = text;
    this.family = options.family ?? "sans";
    this.weight = options.weight ?? "normal";
    this.italic = options.italic ?? false;
    this.fillPaint = options.color ?? FOREGROUND;
    const em = (options.fontSize ?? DEFAULT_FONT_SIZE) / 100;
    this.measure = currentRecording()?.measureText ?? estimateText;
    this.ems = Math.max(this.measure(text, this.font), 0.01);
    const width = this.ems * em;
    this.points = [
      [-width / 2, -em / 2, 0],
      [width / 2, -em / 2, 0],
      [width / 2, em / 2, 0],
      [-width / 2, em / 2, 0],
    ];
  }

  /** The font of the text, as the measure of text names it. */
  get font(): FontSpec {
    return { family: this.family, weight: this.weight, italic: this.italic };
  }

  /** The size of the font now, in hundredths of a scene unit, after any scaling. */
  getFontSize(): number {
    const [bottomLeft, , , topLeft] = this.points as [Vec3, Vec3, Vec3, Vec3];
    return Math.hypot(topLeft[0] - bottomLeft[0], topLeft[1] - bottomLeft[1], topLeft[2] - bottomLeft[2]) * 100;
  }

  /**
   * Replace the characters, keeping the size of the font and the place of one side: the
   * left one by default, so a number that changes does not jump.
   */
  setText(text: string, anchor: Vec3 = LEFT): this {
    if (text.includes("\n")) throw new Error("A Text holds one line: use Paragraph for several lines.");
    const [bottomLeft, bottomRight, , topLeft] = this.points as [Vec3, Vec3, Vec3, Vec3];
    const along = sub(bottomRight, bottomLeft);
    const up = sub(topLeft, bottomLeft);
    const em = Math.hypot(up[0], up[1], up[2]);
    const old = Math.hypot(along[0], along[1], along[2]);
    this.ems = Math.max(this.measure(text, this.font), 0.01);
    const width = this.ems * em;
    const unit: Vec3 = old > 1e-12 ? [along[0] / old, along[1] / old, along[2] / old] : [1, 0, 0];
    // The share of the change of width that goes to the left side.
    const share = anchor[0] < 0 ? 0 : anchor[0] > 0 ? 1 : 0.5;
    const start: Vec3 = [
      bottomLeft[0] - unit[0] * (width - old) * share,
      bottomLeft[1] - unit[1] * (width - old) * share,
      bottomLeft[2] - unit[2] * (width - old) * share,
    ];
    const end: Vec3 = [start[0] + unit[0] * width, start[1] + unit[1] * width, start[2] + unit[2] * width];
    this.text = text;
    this.points = [start, end, [end[0] + up[0], end[1] + up[1], end[2] + up[2]], [start[0] + up[0], start[1] + up[1], start[2] + up[2]]];
    return this;
  }

  protected override applyColor(paint: Paint): void {
    this.fillPaint = paint;
  }

  protected override applyOpacity(opacity: number): void {
    this.fillOpacity = opacity;
  }

  protected override applyFade(darkness: number): void {
    this.fillOpacity *= 1 - darkness;
  }

  protected override interpolateLook(from: Mobject, to: Mobject, alpha: number): void {
    if (!(from instanceof Text) || !(to instanceof Text)) return;
    this.fillPaint = mixPaint(from.fillPaint, to.fillPaint, alpha);
    this.drawn = from.drawn + (to.drawn - from.drawn) * alpha;
    const same = from.text === to.text && from.family === to.family && from.weight === to.weight && from.italic === to.italic;
    if (same) {
      this.fillOpacity = from.fillOpacity + (to.fillOpacity - from.fillOpacity) * alpha;
      return;
    }
    // Two texts are never read on top of each other: the old one leaves over the first half
    // and the new one comes over the second.
    const shown = alpha < 0.5 ? from : to;
    this.text = shown.text;
    this.ems = shown.ems;
    this.family = shown.family;
    this.weight = shown.weight;
    this.italic = shown.italic;
    this.fillOpacity = alpha < 0.5 ? from.fillOpacity * (1 - 2 * alpha) : to.fillOpacity * (2 * alpha - 1);
  }

  override toMark(projection: Projection, key: string): Mark | null {
    if (this.fillOpacity <= 0 || this.text === "" || this.drawn <= 0 || this.points.length < 4) return null;
    const [p0, p1, , p3] = this.points.map((point) => projection.project(point)) as [Vec3, Vec3, Vec3, Vec3];
    // The line is anchored at the middle of its baseline, so a width that the browser
    // measures differently from the recording still leaves the text centered in its box.
    const origin = lerp(p0, p1, 0.5);
    const baseline: Vec3 = [origin[0] + (p3[0] - p0[0]) * DESCENT, origin[1] + (p3[1] - p0[1]) * DESCENT, 0];
    const round = (value: number): number => Math.round(value * 1e5) / 1e5;
    const width = this.ems * MARK_FONT_SIZE;
    return {
      kind: "text",
      key,
      text: this.text,
      matrix: [
        round((p1[0] - p0[0]) / width),
        round((p1[1] - p0[1]) / width),
        round((p0[0] - p3[0]) / MARK_FONT_SIZE),
        round((p0[1] - p3[1]) / MARK_FONT_SIZE),
        round(baseline[0]),
        round(baseline[1]),
      ],
      fontSize: MARK_FONT_SIZE,
      family: this.family,
      weight: this.weight,
      italic: this.italic,
      fill: this.fillPaint,
      opacity: Math.round(Math.max(0, Math.min(1, this.fillOpacity)) * 1000) / 1000,
      drawn: Math.round(Math.max(0, Math.min(1, this.drawn)) * 1000) / 1000,
    };
  }
}

/**
 * Several lines of text, one under the other.
 *
 * @example
 * new Paragraph(["The same plan,", "the same time,", "the same frame."], { alignment: "left" });
 */
export class Paragraph extends Group {
  constructor(lines: readonly string[], options: TextOptions & { readonly lineSpacing?: number; readonly alignment?: "left" | "center" | "right" } = {}) {
    super(...lines.map((text) => new Text(text, options)));
    const em = (options.fontSize ?? DEFAULT_FONT_SIZE) / 100;
    const edge: Vec3 = options.alignment === "left" ? LEFT : options.alignment === "right" ? [1, 0, 0] : [0, 0, 0];
    this.arrange(DOWN, { buff: (options.lineSpacing ?? 0.3) * em, alignedEdge: edge });
  }
}
