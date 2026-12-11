// Numbers on a timeline: a tracker that carries a number other objects read, and a text that
// shows a number. Both keep the number in `values`, the numbers of an object that every
// transformation interpolates, so `tracker.animate.setValue(5)` and
// `number.animate.setValue(5)` pass through the numbers in between with no code of their own.
import { LEFT, RIGHT, type Vec3, sub } from "../math/vec.ts";
import { mixPaint } from "../paint.ts";
import { Group, Mobject } from "./mobject.ts";
import { DEFAULT_FONT_SIZE, Text, type TextOptions } from "./text.ts";

/** A complex number: `[real, imaginary]`, as `applyComplexFunction` takes it. */
export type Complex = readonly [number, number];

/** The minus sign of a number that is shown: the sign of typography, as wide as a plus. */
export const MINUS_SIGN = "−";

/**
 * A number that other objects follow. It draws nothing: an updater reads it, and an
 * animation of it moves everything that reads it.
 *
 * @example
 * const x = new ValueTracker(0);
 * dot.addUpdater((m) => m.moveTo(axes.c2p(x.getValue(), 0)));
 * stage.add(x, dot);
 * stage.play(x.animate.setValue(3)); // the dot slides along the axis
 */
export class ValueTracker extends Mobject {
  constructor(value = 0) {
    super();
    this.values = { value };
  }

  /** Add to the number. */
  incrementValue(delta: number): this {
    return this.setValue(this.getValue() + delta);
  }
}

/**
 * A complex number that other objects follow. Its real part is the value `value` and its
 * imaginary part the value `imaginary`, so both are interpolated by an animation.
 *
 * @example
 * const z = new ComplexValueTracker([1, 0]);
 * dot.addUpdater((m) => m.moveTo(plane.n2p(z.getComplex())));
 * stage.play(z.animate.setComplex([0, 1]));
 */
export class ComplexValueTracker extends ValueTracker {
  constructor(value: Complex = [0, 0]) {
    super(value[0]);
    this.values = { value: value[0], imaginary: value[1] };
  }

  /** The number, as `[real, imaginary]`. */
  getComplex(): Complex {
    return [this.getValue(), this.getValue("imaginary")];
  }

  /** Set the number from `[real, imaginary]`. */
  setComplex(value: Complex): this {
    this.values = { ...this.values, value: value[0], imaginary: value[1] };
    return this;
  }

  /** Add a complex number to the number. */
  incrementComplex(delta: Complex): this {
    const [re, im] = this.getComplex();
    return this.setComplex([re + delta[0], im + delta[1]]);
  }
}

/** How a number is written. */
export interface NumberFormat {
  /** The digits after the point: 2 by default. */
  readonly numDecimalPlaces?: number;
  /** Write a plus before a number that is not negative. */
  readonly includeSign?: boolean;
  /** Write a comma between the thousands: true by default. */
  readonly groupWithCommas?: boolean;
  /** Write an ellipsis after the digits, for a number that goes on. */
  readonly showEllipsis?: boolean;
  /** Characters written after the number, as `"°"` or `" m"`. */
  readonly unit?: string;
}

/**
 * The characters of a number: `formatNumber(-1234.5, { numDecimalPlaces: 1 })` is `"−1,234.5"`.
 * A number that rounds to zero has no minus sign.
 *
 * @throws Error when the number is not finite, or the decimal places are not a whole number
 * from 0 to 20.
 */
export function formatNumber(value: number, format: NumberFormat = {}): string {
  if (!Number.isFinite(value)) throw new Error(`A number that is shown must be finite, and this one is ${value}: check the function that gives it.`);
  const places = format.numDecimalPlaces ?? 2;
  if (!Number.isInteger(places) || places < 0 || places > 20) {
    throw new Error(`numDecimalPlaces is ${places}: give a whole number from 0 to 20.`);
  }
  const digits = Math.abs(value).toFixed(places);
  const zero = Number(digits) === 0;
  const [whole = "0", fraction] = digits.split(".");
  const grouped = (format.groupWithCommas ?? true) ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : whole;
  const sign = value < 0 && !zero ? MINUS_SIGN : format.includeSign ? "+" : "";
  return `${sign}${grouped}${fraction === undefined ? "" : `.${fraction}`}${format.showEllipsis ? "…" : ""}${format.unit ?? ""}`;
}

/** How a number that is shown is made. */
export interface DecimalNumberOptions extends TextOptions, NumberFormat {
  /**
   * The side that stays in place when the number of characters changes: `LEFT` by default,
   * `RIGHT`, or `ORIGIN` for the center. The digits of the theme are not of one width, so a
   * fixed left side is what keeps a changing number from shaking.
   */
  readonly edgeToFix?: Vec3;
}

/**
 * A text that shows a number. Setting the number rewrites the characters; an animation of
 * the number shows the numbers in between.
 *
 * @example
 * const price = new DecimalNumber(12.5, { numDecimalPlaces: 2, unit: " USD" });
 * stage.add(price);
 * stage.play(price.animate.setValue(99)); // counts up, the left side in place
 *
 * @throws Error when the number is not finite.
 */
export class DecimalNumber extends Text {
  /** The digits after the point. */
  numDecimalPlaces: number;
  /** True when a number that is not negative has a plus. */
  includeSign: boolean;
  /** True when the thousands are parted by commas. */
  groupWithCommas: boolean;
  /** True when an ellipsis follows the digits. */
  showEllipsis: boolean;
  /** The characters after the number. */
  unit: string;
  /** The side that stays in place when the characters change. */
  edgeToFix: Vec3;

  constructor(number = 0, options: DecimalNumberOptions = {}) {
    super(formatNumber(number, options), options);
    this.numDecimalPlaces = options.numDecimalPlaces ?? 2;
    this.includeSign = options.includeSign ?? false;
    this.groupWithCommas = options.groupWithCommas ?? true;
    this.showEllipsis = options.showEllipsis ?? false;
    this.unit = options.unit ?? "";
    this.edgeToFix = options.edgeToFix ?? LEFT;
    this.values = { value: number };
  }

  /** How the number is written now. */
  getFormat(): Required<NumberFormat> {
    return {
      numDecimalPlaces: this.numDecimalPlaces,
      includeSign: this.includeSign,
      groupWithCommas: this.groupWithCommas,
      showEllipsis: this.showEllipsis,
      unit: this.unit,
    };
  }

  /**
   * Set the number, and rewrite the characters with the fixed side in place.
   *
   * @throws Error when the number is not finite.
   */
  override setValue(value: number, name = "value"): this {
    super.setValue(value, name);
    if (name === "value") this.rewrite();
    return this;
  }

  /** Add to the number: 1 by default. */
  incrementValue(delta = 1): this {
    return this.setValue(this.getValue() + delta);
  }

  /** Write the characters of the number the object carries, when they are not written yet. */
  private rewrite(): void {
    const text = formatNumber(this.getValue(), this.getFormat());
    if (text !== this.text) this.place(text);
  }

  /** Write characters in the box as it is now, keeping the size of the font and the fixed side. */
  private place(text: string): void {
    const [bottomLeft, bottomRight, , topLeft] = this.points as [Vec3, Vec3, Vec3, Vec3];
    const along = sub(bottomRight, bottomLeft);
    const up = sub(topLeft, bottomLeft);
    const em = Math.hypot(up[0], up[1], up[2]);
    const old = Math.hypot(along[0], along[1], along[2]);
    const ems = Math.max(this.measure(text, this.font), 0.01);
    const width = ems * em;
    const unit: Vec3 = old > 1e-12 ? [along[0] / old, along[1] / old, along[2] / old] : RIGHT;
    // The share of the change of width that goes to the left side.
    const share = this.edgeToFix[0] < 0 ? 0 : this.edgeToFix[0] > 0 ? 1 : 0.5;
    const grow = (width - old) * share;
    const start: Vec3 = [bottomLeft[0] - unit[0] * grow, bottomLeft[1] - unit[1] * grow, bottomLeft[2] - unit[2] * grow];
    const end: Vec3 = [start[0] + unit[0] * width, start[1] + unit[1] * width, start[2] + unit[2] * width];
    this.text = text;
    this.ems = ems;
    this.points = [start, end, [end[0] + up[0], end[1] + up[1], end[2] + up[2]], [start[0] + up[0], start[1] + up[1], start[2] + up[2]]];
  }

  protected override interpolateLook(from: Mobject, to: Mobject, alpha: number): void {
    if (!(from instanceof DecimalNumber) || !(to instanceof DecimalNumber)) {
      super.interpolateLook(from, to, alpha);
      return;
    }
    // Between two numbers the text is the number in between, not one text fading into the other.
    const shown = alpha < 0.5 ? from : to;
    this.fillPaint = mixPaint(from.fillPaint, to.fillPaint, alpha);
    this.fillOpacity = from.fillOpacity + (to.fillOpacity - from.fillOpacity) * alpha;
    this.drawn = from.drawn + (to.drawn - from.drawn) * alpha;
    this.family = shown.family;
    this.weight = shown.weight;
    this.italic = shown.italic;
    this.numDecimalPlaces = shown.numDecimalPlaces;
    this.includeSign = shown.includeSign;
    this.groupWithCommas = shown.groupWithCommas;
    this.showEllipsis = shown.showEllipsis;
    this.unit = shown.unit;
    this.edgeToFix = shown.edgeToFix;
    // The box between the two is as wide as neither text: it is set again for the characters.
    this.place(formatNumber(this.getValue(), this.getFormat()));
  }
}

/**
 * A text that shows a whole number.
 *
 * @example
 * const count = new Integer(0);
 * stage.play(count.animate.setValue(120)); // 0, 1, 2 ... 120
 */
export class Integer extends DecimalNumber {
  constructor(number = 0, options: DecimalNumberOptions = {}) {
    super(number, { numDecimalPlaces: 0, ...options });
  }

  /** The number, rounded to the nearest whole one. */
  override getValue(name = "value"): number {
    const value = super.getValue(name);
    return name === "value" ? Math.round(value) : value;
  }
}

/** How a variable is made. */
export interface VariableOptions extends DecimalNumberOptions {
  /** Show the number as a whole number. */
  readonly integer?: boolean;
}

/**
 * A label, an equals sign and a number that follows a tracker: `x = 0.50`.
 *
 * @example
 * const x = new Variable(0.5, "x", { numDecimalPlaces: 2 });
 * stage.add(x);
 * stage.play(x.tracker.animate.setValue(2)); // the number follows the tracker
 */
export class Variable extends Group {
  /** The name of the variable. */
  label: Text;
  /** The equals sign between the name and the number. */
  equals: Text;
  /** The number shown. */
  value: DecimalNumber;
  /** The number the variable follows. Animate it to change the variable. */
  tracker: ValueTracker;

  constructor(value: number, label: string | Text, options: VariableOptions = {}) {
    super();
    this.label = typeof label === "string" ? new Text(label, options) : label;
    this.equals = new Text("=", options);
    this.value = options.integer ? new Integer(value, options) : new DecimalNumber(value, options);
    this.tracker = new ValueTracker(value);
    this.add(this.label, this.equals, this.value);
    this.arrange(RIGHT, { buff: ((options.fontSize ?? DEFAULT_FONT_SIZE) / 100) * 0.3 });
    // The tracker is inside the variable, so a copy of the variable follows its own copy.
    this.add(this.tracker);
    this.addUpdater((variable) => {
      variable.value.setValue(variable.tracker.getValue());
    });
  }

  /** The number of the tracker. */
  override getValue(name = "value"): number {
    return name === "value" ? this.tracker.getValue() : super.getValue(name);
  }

  /** Set the tracker and the number shown: `variable.animate.setValue(2)` counts to 2. */
  override setValue(value: number, name = "value"): this {
    if (name !== "value") return super.setValue(value, name);
    this.tracker.setValue(value);
    this.value.setValue(value);
    return this;
  }
}
