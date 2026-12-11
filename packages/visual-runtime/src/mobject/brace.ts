// Braces, as Manim's Brace: a curly bracket along a side of an object, pointing away from it,
// with a label at its tip. The brace is a filled outline drawn for the length it must cover:
// its two curls at each end and at the tip keep their size and thickness, and only the
// straight parts between them grow, so a long brace is as thick as a short one. Scaling a brace
// after it is made scales it like any shape; to cover a longer object, make a new brace.
import { AnimationGroup } from "../animation/composition.ts";
import { fadeIn, growFromCenter } from "../animation/fading.ts";
import type { Animation } from "../animation/animation.ts";
import type { Points } from "../math/bezier.ts";
import { DOWN, MED_SMALL_BUFF, type Vec3, add, apply, norm, normalize, rotationMatrix, scale, sub } from "../math/vec.ts";
import { FOREGROUND, type Paint } from "../paint.ts";
import { Line } from "./geometry.ts";
import { Mobject } from "./mobject.ts";
import { MathTex } from "./tex.ts";
import { DEFAULT_FONT_SIZE, Text, type TextOptions } from "./text.ts";
import { VMobject } from "./vmobject.ts";

/** How deep the tip of a brace reaches below its ends, in scene units. */
const BRACE_DEPTH = 0.2;
/** How far below its ends the straight parts of a brace run. */
const BRACE_ARM = 0.1;
/** The thickness of the straight parts. */
const BRACE_THICKNESS = 0.05;
/** The thickness at the two ends. */
const BRACE_END = 0.015;
/** The width of one curl at sharpness 1; a curl is narrower as the sharpness grows. */
const CURL_WIDTH = 0.225;

/** How a brace is made. */
export interface BraceOptions {
  /** The side of the object the brace is on, as a direction: `DOWN` by default. */
  readonly direction?: Vec3;
  /** The gap between the object and the brace: 0.2 by default. */
  readonly buff?: number;
  /** How tight the curls are: 2 by default; a greater number makes them narrower. */
  readonly sharpness?: number;
  /** The paint of the brace: the foreground of the theme by default. */
  readonly color?: Paint;
}

/** The left half of the middle line of a brace, as three curves: an end curl, a straight part and the tip curl. */
type Half = readonly [readonly [Vec3, Vec3, Vec3, Vec3], readonly [Vec3, Vec3, Vec3, Vec3], readonly [Vec3, Vec3, Vec3, Vec3]];

/**
 * The outline of a brace from (0, 0) to (width, 0), its tip 0.2 below its middle, and the index
 * of the tip among the points. Only the straight parts grow with the width.
 *
 * @example
 * const { points, tipIndex } = braceOutline(4);
 * points[tipIndex]; // [2, -0.2, 0]
 *
 * @throws Error when the sharpness is not above 0.
 */
export function braceOutline(width: number, sharpness = 2): { readonly points: Points; readonly tipIndex: number } {
  if (!(sharpness > 0)) throw new Error(`The sharpness of a brace is ${sharpness}: give a number above 0, such as 2.`);
  const w = Math.max(width, 1e-3);
  const curl = Math.min(CURL_WIDTH / sharpness, w / 4);
  const half = w / 2;
  const line: Half = [
    [
      [0, 0, 0],
      [0, -BRACE_ARM * 0.6, 0],
      [curl * 0.35, -BRACE_ARM, 0],
      [curl, -BRACE_ARM, 0],
    ],
    [
      [curl, -BRACE_ARM, 0],
      [curl + (half - 2 * curl) / 3, -BRACE_ARM, 0],
      [curl + (2 * (half - 2 * curl)) / 3, -BRACE_ARM, 0],
      [half - curl, -BRACE_ARM, 0],
    ],
    [
      [half - curl, -BRACE_ARM, 0],
      [half - curl * 0.35, -BRACE_ARM, 0],
      [half, -BRACE_ARM - (BRACE_DEPTH - BRACE_ARM) * 0.4, 0],
      [half, -BRACE_DEPTH, 0],
    ],
  ];
  // The thickness at the start and at the end of each curve: thin at the ends, thick along the
  // arm, nothing at the tip, where the two halves meet in a point.
  const thickness: ReadonlyArray<readonly [number, number]> = [
    [BRACE_END, BRACE_THICKNESS],
    [BRACE_THICKNESS, BRACE_THICKNESS],
    [BRACE_THICKNESS, 0],
  ];
  const normalAt = (from: Vec3, to: Vec3): Vec3 => {
    const tangent = normalize(sub(to, from), [1, 0, 0]);
    return [-tangent[1], tangent[0], 0];
  };
  /** One curve moved to a side of the middle line, its points moved along the normals of its ends. */
  const offset = (curve: Half[number], [t0, t1]: readonly [number, number], side: 1 | -1): [Vec3, Vec3, Vec3, Vec3] => {
    const [p0, p1, p2, p3] = curve;
    const n0 = normalAt(p0, norm(sub(p1, p0)) > 1e-9 ? p1 : p2);
    const n3 = normalAt(norm(sub(p3, p2)) > 1e-9 ? p2 : p1, p3);
    const shifted = (point: Vec3, normal: Vec3, t: number): Vec3 => add(point, scale(normal, (side * t) / 2));
    return [shifted(p0, n0, t0), shifted(p1, n0, t0 + (t1 - t0) / 3), shifted(p2, n3, t0 + (2 * (t1 - t0)) / 3), shifted(p3, n3, t1)];
  };
  const mirror = (point: Vec3): Vec3 => [w - point[0], point[1], 0];
  const reverse = (curve: readonly Vec3[]): Vec3[] => [...curve].reverse();
  const upper = line.map((curve, at) => offset(curve, thickness[at] as [number, number], 1));
  const lower = line.map((curve, at) => offset(curve, thickness[at] as [number, number], -1));
  const points: Vec3[] = [];
  // The upper side, from the left end to the tip and on to the right end.
  for (const curve of upper) points.push(...curve);
  const tipIndex = points.length - 1;
  for (const curve of [...upper].reverse()) points.push(...reverse(curve).map(mirror));
  // The flat cap of the right end, the lower side back to the left end, and its cap.
  const rightEnd = points.at(-1) as Vec3;
  const lowerRight = mirror((lower[0] as Vec3[])[0] as Vec3);
  points.push(rightEnd, [rightEnd[0] + (lowerRight[0] - rightEnd[0]) / 3, 0, 0], [rightEnd[0] + (2 * (lowerRight[0] - rightEnd[0])) / 3, 0, 0], lowerRight);
  for (const curve of lower) points.push(...curve.map(mirror));
  for (const curve of [...lower].reverse()) points.push(...reverse(curve));
  const leftEnd = points.at(-1) as Vec3;
  const start = points[0] as Vec3;
  points.push(leftEnd, [leftEnd[0] + (start[0] - leftEnd[0]) / 3, 0, 0], [leftEnd[0] + (2 * (start[0] - leftEnd[0])) / 3, 0, 0], start);
  return { points, tipIndex };
}

/** The angle that turns a brace pointing down to point along a direction. */
function angleOf(direction: Vec3): number {
  return -Math.atan2(direction[0], direction[1]) + Math.PI;
}

/**
 * A curly brace along a side of an object, pointing away from it.
 *
 * @example
 * const brace = new Brace(segment, { direction: DOWN });
 * const label = brace.getText("length");
 * stage.play(growFromCenter(brace), fadeIn(label));
 *
 * @throws Error when the direction is zero or the sharpness is not above 0.
 */
export class Brace extends VMobject {
  /** The index of the tip among the points, which move with the brace. */
  tipIndex: number;

  constructor(mobject: Mobject, options: BraceOptions = {}) {
    super({ fillColor: options.color ?? FOREGROUND, fillOpacity: 1, strokeColor: options.color ?? FOREGROUND, strokeWidth: 0 });
    const direction = options.direction ?? DOWN;
    if (norm(direction) < 1e-9) throw new Error("A brace needs a direction that is not zero, such as DOWN.");
    const angle = angleOf(direction);
    // The object is measured as if turned so that the brace points down: nothing is changed.
    const back = rotationMatrix(-angle);
    const turned = mobject.familyWithPoints().flatMap((member) => member.points.map((point) => apply(back, point)));
    if (turned.length === 0) throw new Error("A brace is put along an object with points: this one has none.");
    const minX = Math.min(...turned.map((point) => point[0]));
    const maxX = Math.max(...turned.map((point) => point[0]));
    const minY = Math.min(...turned.map((point) => point[1]));
    const { points, tipIndex } = braceOutline(maxX - minX, options.sharpness ?? 2);
    const forth = rotationMatrix(angle);
    const buff = options.buff ?? 0.2;
    this.points = points.map((point) => apply(forth, [minX + point[0], minY - buff + point[1], 0]));
    this.tipIndex = tipIndex;
  }

  /** The point of the tip of the brace. */
  getTip(): Vec3 {
    return this.points[this.tipIndex] ?? this.getCenter();
  }

  /** The direction the brace points to, from its center to its tip, of length 1. */
  getDirection(): Vec3 {
    return normalize(sub(this.getTip(), this.getCenter()), DOWN);
  }

  /**
   * Put an object at the tip of the brace, beside it, or centered beyond it with
   * `useNextTo: false`.
   *
   * @example
   * brace.putAtTip(new Text("n"));
   */
  putAtTip(mobject: Mobject, options: { readonly useNextTo?: boolean; readonly buff?: number } = {}): this {
    const buff = options.buff ?? MED_SMALL_BUFF;
    const direction = this.getDirection();
    if (options.useNextTo ?? true) {
      mobject.nextTo(this.getTip(), [Math.round(direction[0]), Math.round(direction[1]), 0], { buff });
    } else {
      mobject.moveTo(this.getTip());
      mobject.shift(scale(direction, mobject.getWidth() / 2 + buff));
    }
    return this;
  }

  /**
   * A native text at the tip of the brace, which needs no TeX renderer.
   *
   * @example
   * const label = new Brace(bar).getText("width");
   */
  getText(...args: Array<string | (TextOptions & { readonly buff?: number })>): Text {
    const words = args.filter((arg): arg is string => typeof arg === "string");
    const options: TextOptions & { buff?: number } = Object.assign({}, ...args.filter((arg) => typeof arg !== "string"));
    const text = new Text(words.join(" "), options);
    this.putAtTip(text, options.buff === undefined ? {} : { buff: options.buff });
    return text;
  }

  /**
   * A formula at the tip of the brace.
   *
   * @example
   * const label = new Brace(bar).getTex("2\\pi r");
   *
   * @throws Error when the recording has no TeX renderer.
   */
  getTex(...tex: string[]): MathTex {
    const formula = new MathTex(...tex);
    this.putAtTip(formula);
    return formula;
  }
}

/** How a brace with a label is made. */
export interface BraceLabelOptions extends BraceOptions {
  /** The size of the label: 48 by default. */
  readonly fontSize?: number;
  /** The gap between the tip and the label. */
  readonly labelBuff?: number;
}

/**
 * A brace along an object with a formula at its tip, as one object.
 *
 * @example
 * const width = new BraceLabel(rectangle, "w", { direction: UP });
 * stage.play(width.creationAnim());
 *
 * @throws Error when the recording has no TeX renderer.
 */
export class BraceLabel extends VMobject {
  /** The brace. */
  brace: Brace;
  /** The label at its tip. */
  label: Mobject;
  /** The options the brace was made with, kept to make it again along another object. */
  protected readonly braceOptions: BraceLabelOptions;

  constructor(mobject: Mobject, label: string | readonly string[], options: BraceLabelOptions = {}) {
    super();
    this.braceOptions = options;
    this.brace = new Brace(mobject, options);
    this.label = this.makeLabel(typeof label === "string" ? [label] : label);
    this.brace.putAtTip(this.label, options.labelBuff === undefined ? {} : { buff: options.labelBuff });
    this.add(this.brace, this.label);
  }

  /** Make the label from its strings: a formula here, a native text in {@link BraceText}. */
  protected makeLabel(strings: readonly string[]): Mobject {
    return new MathTex(...strings, { fontSize: this.braceOptions.fontSize ?? DEFAULT_FONT_SIZE });
  }

  /** The animation that brings the brace and its label in: the brace grows, the label fades in. */
  creationAnim(): Animation {
    return new AnimationGroup([growFromCenter(this.brace), fadeIn(this.label)]);
  }

  /** Put the brace along another object, the label at its tip. */
  shiftBrace(mobject: Mobject): this {
    const brace = new Brace(mobject, this.braceOptions);
    this.remove(this.brace);
    this.brace = brace;
    this.brace.putAtTip(this.label, this.braceOptions.labelBuff === undefined ? {} : { buff: this.braceOptions.labelBuff });
    this.addToBack(brace);
    return this;
  }

  /** Replace the label by a new one made from strings. */
  changeLabel(...strings: string[]): this {
    const label = this.makeLabel(strings);
    this.brace.putAtTip(label, this.braceOptions.labelBuff === undefined ? {} : { buff: this.braceOptions.labelBuff });
    this.remove(this.label);
    this.label = label;
    this.add(label);
    return this;
  }

  /** Put the brace along another object and give it a new label. */
  changeBraceLabel(mobject: Mobject, ...strings: string[]): this {
    return this.shiftBrace(mobject).changeLabel(...strings);
  }
}

/**
 * A brace along an object with a native text at its tip, which needs no TeX renderer.
 *
 * @example
 * stage.add(new BraceText(bar, "one second"));
 */
export class BraceText extends BraceLabel {
  protected override makeLabel(strings: readonly string[]): Mobject {
    return new Text(strings.join(" "), { fontSize: this.braceOptions.fontSize ?? DEFAULT_FONT_SIZE });
  }
}

/**
 * A brace from one point to another. With no direction it is on the right-hand side of the way
 * from the first point to the second: below a line drawn from left to right.
 *
 * @example
 * new BraceBetweenPoints([-2, 0, 0], [2, 0, 0]);
 *
 * @throws Error when the two points are the same.
 */
export class BraceBetweenPoints extends Brace {
  constructor(start: Vec3, end: Vec3, options: BraceOptions = {}) {
    const along = sub(end, start);
    if (norm(along) < 1e-9) throw new Error("A brace between points needs two different points.");
    const direction = options.direction && norm(options.direction) > 1e-9 ? options.direction : ([along[1], -along[0], 0] as Vec3);
    super(new Line(start, end), { buff: 0, ...options, direction });
  }
}
