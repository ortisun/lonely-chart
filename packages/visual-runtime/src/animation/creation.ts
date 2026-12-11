// Animations that bring an object to the stage by drawing it, or take it off by undoing the
// drawing: create, write, and showing the members of a group one by one.
import { type RateFunction, doubleSmooth, linear, reversed } from "../math/rate.ts";
import type { Mobject } from "../mobject/mobject.ts";
import { Text } from "../mobject/text.ts";
import { VMobject } from "../mobject/vmobject.ts";
import { Animation, type AnimationOptions, clamp01 } from "./animation.ts";

/** Draws the path of each shape from its start to its end. */
export class Create extends Animation {
  constructor(mobject: Mobject, options: AnimationOptions = {}) {
    super(mobject, { lagRatio: 1, ...options });
    this.introducer = true;
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number): void {
    if (member instanceof VMobject && starting instanceof VMobject) member.pointwiseBecomePartial(starting, 0, alpha);
    else if (member instanceof Text && starting instanceof Text) member.drawn = starting.drawn * alpha;
  }
}

/**
 * Draw an object stroke by stroke, one inner object after the other.
 *
 * @example
 * stage.play(create(circle, { runTime: 2 }));
 */
export function create(mobject: Mobject, options: AnimationOptions = {}): Animation {
  return new Create(mobject, options);
}

/** Undo the drawing of an object, and take it off the stage. */
export function uncreate(mobject: Mobject, options: AnimationOptions = {}): Animation {
  const animation = new Create(mobject, { ...options, rateFunc: reversed(options.rateFunc ?? ((t: number) => t)) });
  animation.introducer = false;
  animation.remover = true;
  return animation;
}

/** Draws the outline of each shape, then fills it. */
export class DrawBorderThenFill extends Animation {
  private readonly outlineWidth: number;

  constructor(mobject: Mobject, options: AnimationOptions & { readonly strokeWidth?: number } = {}) {
    super(mobject, { runTime: 2, rateFunc: doubleSmooth, ...options });
    this.outlineWidth = options.strokeWidth ?? 2;
    this.introducer = true;
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number): void {
    if (member instanceof Text && starting instanceof Text) {
      member.drawn = starting.drawn * alpha;
      return;
    }
    if (!(member instanceof VMobject) || !(starting instanceof VMobject)) return;
    const half = alpha < 0.5 ? alpha * 2 : (alpha - 0.5) * 2;
    const stroked = starting.strokeWidth > 0 && starting.strokeOpacity > 0;
    if (alpha < 0.5) {
      // The first half draws the outline, in the color the shape will have.
      member.pointwiseBecomePartial(starting, 0, half);
      member.fillOpacity = 0;
      member.strokePaint = stroked ? starting.strokePaint : starting.fillPaint;
      member.strokeWidth = stroked ? starting.strokeWidth : this.outlineWidth;
      member.strokeOpacity = stroked ? starting.strokeOpacity : 1;
      return;
    }
    // The second half fills the shape and takes the outline to the stroke the shape has.
    member.points = starting.points;
    member.fillPaint = starting.fillPaint;
    member.fillOpacity = starting.fillOpacity * half;
    member.strokePaint = stroked ? starting.strokePaint : starting.fillPaint;
    member.strokeWidth = stroked ? starting.strokeWidth : this.outlineWidth * (1 - half);
    member.strokeOpacity = stroked ? starting.strokeOpacity : 1 - half;
  }
}

/** Draw the outline of an object, then fill it. */
export function drawBorderThenFill(mobject: Mobject, options: AnimationOptions & { readonly strokeWidth?: number } = {}): Animation {
  return new DrawBorderThenFill(mobject, options);
}

function leaves(mobject: Mobject): number {
  return Math.max(1, mobject.familyWithPoints().length);
}

/**
 * Write an object as a hand would: each letter or shape is outlined and then filled, a
 * little after the one before.
 *
 * @example
 * stage.play(write(new Text("Hello")));
 */
export function write(mobject: Mobject, options: AnimationOptions = {}): Animation {
  const count = leaves(mobject);
  return new DrawBorderThenFill(mobject, {
    runTime: count < 15 ? 1 : 2,
    lagRatio: Math.min(4 / count, 0.2),
    rateFunc: linear,
    ...options,
  });
}

/** Undo the writing of an object, and take it off the stage. */
export function unwrite(mobject: Mobject, options: AnimationOptions = {}): Animation {
  const animation = write(mobject, { ...options, rateFunc: reversed(options.rateFunc ?? linear) });
  animation.introducer = false;
  animation.remover = true;
  return animation;
}

/** Shows the inner objects of a group up to a number that grows. */
export class ShowIncreasingSubsets extends Animation {
  /** The inner objects of the group when the animation began. */
  protected all: readonly Mobject[] = [];
  /** How a progress becomes a number of objects. */
  protected readonly round: (value: number) => number;

  constructor(group: Mobject, options: AnimationOptions & { readonly intFunc?: (value: number) => number } = {}) {
    super(group, { rateFunc: linear, ...options });
    this.round = options.intFunc ?? Math.floor;
    this.introducer = true;
  }

  override begin(): void {
    this.all = this.mobject.submobjects;
    this.interpolate(0);
  }

  override interpolate(alpha: number): void {
    const count = this.all.length;
    this.show(Math.max(0, Math.min(count, this.round(this.rateFunc(clamp01(alpha)) * count))));
  }

  /** Leave on the group the inner objects that a number of them shows. */
  protected show(index: number): void {
    this.mobject.submobjects = this.all.slice(0, index);
  }

  override finish(): void {
    this.mobject.submobjects = this.all;
  }
}

/** Show the inner objects of a group one more at a time. */
export function showIncreasingSubsets(group: Mobject, options: AnimationOptions = {}): Animation {
  return new ShowIncreasingSubsets(group, options);
}

class ShowOneByOne extends ShowIncreasingSubsets {
  constructor(group: Mobject, options: AnimationOptions = {}) {
    super(group, { ...options, intFunc: Math.ceil });
  }

  protected override show(index: number): void {
    this.mobject.submobjects = index === 0 ? [] : this.all.slice(index - 1, index);
  }

  /** The last member stays alone, as in Manim: the group does not get its members back. */
  override finish(): void {
    this.show(this.all.length);
  }
}

/**
 * Show the inner objects of a group one at a time, each in place of the one before. At the
 * end the last one stays alone, as in Manim.
 *
 * @example
 * stage.play(showSubmobjectsOneByOne(new VGroup(circle, square, star)), { runTime: 3 });
 * // then only the star is on the stage
 */
export function showSubmobjectsOneByOne(group: Mobject, options: AnimationOptions = {}): Animation {
  return new ShowOneByOne(group, options);
}

/** Shows the characters of a text one more at a time, with no fading between them. */
class LetterByLetter extends Animation {
  constructor(mobject: Mobject, options: AnimationOptions = {}) {
    super(mobject, { lagRatio: 1, rateFunc: linear, ...options });
    this.introducer = true;
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number): void {
    if (!(member instanceof Text) || !(starting instanceof Text)) return;
    const count = Math.max(1, [...starting.text].length);
    member.drawn = Math.round(alpha * count) / count;
  }
}

/** The seconds a character takes when a text is typed and no time is given. */
export const SECONDS_PER_CHARACTER = 0.06;

function characters(mobject: Mobject): number {
  return mobject
    .getFamily()
    .filter((member): member is Text => member instanceof Text)
    .reduce((total, text) => total + [...text.text].length, 0);
}

/**
 * Show a text one character at a time, as it is typed.
 *
 * @example
 * stage.play(addTextLetterByLetter(new Text("npm test", { family: "mono" })));
 */
export function addTextLetterByLetter(mobject: Mobject, options: AnimationOptions = {}): Animation {
  return new LetterByLetter(mobject, { runTime: Math.max(0.1, characters(mobject) * SECONDS_PER_CHARACTER), ...options });
}

/** Take a text away one character at a time, and take it off the stage. */
export function removeTextLetterByLetter(mobject: Mobject, options: AnimationOptions = {}): Animation {
  const rate: RateFunction = reversed(options.rateFunc ?? linear);
  const animation = new LetterByLetter(mobject, { runTime: Math.max(0.1, characters(mobject) * SECONDS_PER_CHARACTER), ...options, rateFunc: rate });
  animation.introducer = false;
  animation.remover = true;
  return animation;
}
