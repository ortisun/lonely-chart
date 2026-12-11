// Animations of a number that is shown: the number follows a function of the progress, or
// goes straight to a value. The text at a progress is written from the state the number
// began in and from the progress alone, so any moment can be shown without the ones before.
import { DecimalNumber } from "../mobject/numbers.ts";
import { Animation, type AnimationOptions, clamp01 } from "./animation.ts";

/**
 * Sets a number that is shown to a function of the progress of the animation.
 *
 * @example
 * stage.play(new ChangingDecimal(number, (alpha) => 10 * alpha));
 */
export class ChangingDecimal extends Animation {
  /** The number the animation rewrites. */
  readonly number: DecimalNumber;
  private readonly valueAt: (alpha: number) => number;

  /** @throws Error when the object is not a {@link DecimalNumber}. */
  constructor(number: DecimalNumber, valueAt: (alpha: number) => number, options: AnimationOptions = {}) {
    if (!(number instanceof DecimalNumber)) {
      throw new Error("changingDecimal takes a DecimalNumber or an Integer: to animate another number, use a ValueTracker and an updater.");
    }
    super(number, options);
    this.number = number;
    this.valueAt = valueAt;
  }

  /** The number at a progress from 0 to 1, after the rate function. */
  protected numberAt(alpha: number): number {
    return this.valueAt(alpha);
  }

  override interpolate(alpha: number): void {
    if (!this.starting) throw new Error("The animation has not begun: play it on a stage.");
    this.number.become(this.starting).setValue(this.numberAt(this.rateFunc(clamp01(alpha))));
  }
}

class ChangeDecimalToValue extends ChangingDecimal {
  private from = 0;

  constructor(
    number: DecimalNumber,
    private readonly to: number,
    options: AnimationOptions,
  ) {
    super(number, () => to, options);
  }

  override begin(): void {
    // The number it starts from is the one shown when the animation begins, not when it was made.
    this.from = this.number.values["value"] ?? 0;
    super.begin();
  }

  protected override numberAt(alpha: number): number {
    return this.from + (this.to - this.from) * alpha;
  }
}

/**
 * Show a number that follows a function of the progress, from 0 to 1.
 *
 * @example
 * stage.play(changingDecimal(number, (alpha) => 100 * alpha ** 2, { runTime: 2 }));
 *
 * @throws Error when the object is not a {@link DecimalNumber}.
 */
export function changingDecimal(number: DecimalNumber, valueAt: (alpha: number) => number, options: AnimationOptions = {}): Animation {
  return new ChangingDecimal(number, valueAt, options);
}

/**
 * Count a number that is shown from what it is to a value.
 *
 * @example
 * const count = new Integer(0);
 * stage.add(count);
 * stage.play(changeDecimalToValue(count, 250));
 *
 * @throws Error when the object is not a {@link DecimalNumber}.
 */
export function changeDecimalToValue(number: DecimalNumber, value: number, options: AnimationOptions = {}): Animation {
  return new ChangeDecimalToValue(number, value, options);
}
