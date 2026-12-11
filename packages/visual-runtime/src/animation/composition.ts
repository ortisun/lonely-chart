// Animations made of animations: together, one a little after the other, or in turn.
import { linear } from "../math/rate.ts";
import { Mobject } from "../mobject/mobject.ts";
import { Animation, type AnimationBuilder, type AnimationOptions, type StageLike, clamp01, toAnimation } from "./animation.ts";

/** Plays animations together, each starting a share of the one before's time after it. */
export class AnimationGroup extends Animation {
  /** The animations of the group, in the order they start. */
  readonly animations: readonly Animation[];
  /** When each animation starts, in seconds from the start of the group. */
  protected starts: number[] = [];
  /** How long the group lasts at the speed of its animations. */
  protected span = 0;

  constructor(animations: ReadonlyArray<Animation | AnimationBuilder>, options: AnimationOptions = {}) {
    super(new Mobject(), { rateFunc: linear, ...options });
    this.animations = animations.map((animation) => toAnimation(animation));
    let start = 0;
    for (const animation of this.animations) {
      this.starts.push(start);
      this.span = Math.max(this.span, start + animation.runTime);
      start += animation.runTime * this.lagRatio;
    }
    this.runTime = options.runTime ?? this.span;
  }

  override setup(stage: StageLike): void {
    for (const animation of this.animations) animation.setup(stage);
  }

  override begin(): void {
    for (const animation of this.animations) animation.begin();
  }

  /** The share of its own time that an animation of the group has played. */
  protected progress(index: number, alpha: number): number {
    const animation = this.animations[index] as Animation;
    const time = this.rateFunc(clamp01(alpha)) * this.span;
    const start = this.starts[index] as number;
    if (animation.runTime <= 0) return time >= start ? 1 : 0;
    return clamp01((time - start) / animation.runTime);
  }

  override interpolate(alpha: number): void {
    this.animations.forEach((animation, index) => animation.interpolate(this.progress(index, alpha)));
  }

  override finish(): void {
    for (const animation of this.animations) animation.finish();
  }

  override cleanUp(stage: StageLike): void {
    for (const animation of this.animations) animation.cleanUp(stage);
  }
}

/**
 * Play animations as one, together unless a lag is given.
 *
 * @example
 * stage.play(animationGroup([create(circle), fadeIn(label)], { lagRatio: 0.5 }));
 */
export function animationGroup(animations: ReadonlyArray<Animation | AnimationBuilder>, options: AnimationOptions = {}): Animation {
  return new AnimationGroup(animations, options);
}

/**
 * Play animations each a little after the one before: 5 percent of its time by default.
 *
 * @example
 * stage.play(laggedStart(dots.submobjects.map((dot) => growFromCenter(dot)), { lagRatio: 0.1 }));
 */
export function laggedStart(animations: ReadonlyArray<Animation | AnimationBuilder>, options: AnimationOptions = {}): Animation {
  return new AnimationGroup(animations, { lagRatio: 0.05, ...options });
}

/** Play one animation for each inner object of a group, each a little after the one before. */
export function laggedStartMap(make: (mobject: Mobject) => Animation | AnimationBuilder, group: Mobject, options: AnimationOptions = {}): Animation {
  return laggedStart(group.submobjects.map(make), options);
}

/** Plays animations in turn: each begins from the state the one before it ends in. */
export class Succession extends AnimationGroup {
  constructor(animations: ReadonlyArray<Animation | AnimationBuilder>, options: AnimationOptions = {}) {
    super(animations, { ...options, lagRatio: 1 });
  }

  override begin(): void {
    // Each animation begins from the end of the one before; then every object is put back
    // to where its animation starts, the last one first.
    for (const animation of this.animations) {
      animation.begin();
      animation.interpolate(1);
    }
    for (const animation of [...this.animations].reverse()) animation.interpolate(0);
  }

  override interpolate(alpha: number): void {
    const time = this.rateFunc(clamp01(alpha)) * this.span;
    const started = this.animations.map((_, index) => index === 0 || time >= (this.starts[index] as number));
    // An animation that has not started leaves its object where it starts.
    for (let index = this.animations.length - 1; index >= 0; index -= 1) {
      if (!started[index]) (this.animations[index] as Animation).interpolate(0);
    }
    this.animations.forEach((animation, index) => {
      if (started[index]) animation.interpolate(this.progress(index, alpha));
    });
  }
}

/**
 * Play animations one after the other, as one animation.
 *
 * @example
 * stage.play(succession([create(square), square.animate.shift(RIGHT)]));
 */
export function succession(animations: ReadonlyArray<Animation | AnimationBuilder>, options: AnimationOptions = {}): Animation {
  return new Succession(animations, options);
}
