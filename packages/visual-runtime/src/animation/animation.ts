// The animation: a change of one object over a time, as Manim's Animation. An animation
// keeps what it needs when it begins, and from then on the state it gives at a share of its
// time depends on nothing else. That is what lets a timeline show any moment without
// playing the ones before it (the architecture, rule 3).
import { type RateFunction, smooth } from "../math/rate.ts";
import type { Mobject } from "../mobject/mobject.ts";

/** What every animation accepts. */
export interface AnimationOptions {
  /** How long the animation lasts, in seconds: 1 by default. */
  readonly runTime?: number;
  /** How its progress follows its time: `smooth` by default. */
  readonly rateFunc?: RateFunction;
  /**
   * How much later each inner object starts than the one before, as a share of the time one
   * takes: 0 moves them together, 1 one after the other.
   */
  readonly lagRatio?: number;
}

/** What an animation may do to the stage it plays on. */
export interface StageLike {
  /** Put objects on the stage. */
  add(...mobjects: Mobject[]): unknown;
  /** Take objects off the stage. */
  remove(...mobjects: Mobject[]): unknown;
}

/** The value held between 0 and 1. */
export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * A change of one object over a time. A new kind of animation extends this class and says,
 * in `interpolateSubmobject`, what each member of the object's family looks like at a
 * progress from 0 to 1, given its copy from when the animation began.
 */
export abstract class Animation {
  /** The object the animation changes. */
  readonly mobject: Mobject;
  /** How long the animation lasts, in seconds. */
  runTime: number;
  /** How its progress follows its time. */
  rateFunc: RateFunction;
  /** How much later each inner object starts than the one before. */
  lagRatio: number;
  /** True for an animation that brings its object to the stage. */
  introducer = false;
  /** True for an animation that takes its object off the stage when it ends. */
  remover = false;
  /** The object as it was when the animation began. */
  protected starting: Mobject | null = null;
  private wasSuspended = false;

  constructor(mobject: Mobject, options: AnimationOptions = {}) {
    this.mobject = mobject;
    this.runTime = options.runTime ?? 1;
    this.rateFunc = options.rateFunc ?? smooth;
    this.lagRatio = options.lagRatio ?? 0;
  }

  /** Prepare the stage: the object of the animation is put on it. */
  setup(stage: StageLike): void {
    stage.add(this.mobject);
  }

  /** Keep the state the animation starts from, and show the object at its start. */
  begin(): void {
    this.wasSuspended = this.mobject.updatingSuspended;
    this.starting = this.mobject.copy();
    this.mobject.suspendUpdating();
    this.interpolate(0);
  }

  /** Show the object at a share of the time of the animation, from 0 to 1. */
  interpolate(alpha: number): void {
    const starting = this.starting;
    if (!starting) throw new Error("The animation has not begun: play it on a stage.");
    const family = this.mobject.getFamily();
    const startingFamily = starting.getFamily();
    const count = family.length;
    const fullLength = (count - 1) * this.lagRatio + 1;
    const value = clamp01(alpha) * fullLength;
    family.forEach((member, index) => {
      const sub = this.rateFunc(clamp01(value - index * this.lagRatio));
      this.interpolateSubmobject(member, startingFamily[index] as Mobject, sub, index);
    });
  }

  /** Set one member of the family at a progress, given its copy from the start. */
  protected interpolateSubmobject(_member: Mobject, _starting: Mobject, _alpha: number, _index: number): void {}

  /** Show the object at the end of the animation, and let its updaters run again. */
  finish(): void {
    this.interpolate(1);
    if (!this.wasSuspended) this.mobject.resumeUpdating();
  }

  /** Leave the stage as it must be after the animation: a remover takes its object off. */
  cleanUp(stage: StageLike): void {
    if (this.remover) stage.remove(this.mobject);
  }
}

/** Something `play` accepts: an animation, or what `mobject.animate` built. */
export interface AnimationBuilder {
  /** Marks a builder made by `mobject.animate`. */
  readonly isAnimateBuilder: true;
  /** The animation built so far. */
  build(): Animation;
}

/** The animation of something `play` accepts. */
export function toAnimation(given: Animation | AnimationBuilder | object): Animation {
  if (given instanceof Animation) return given;
  const builder = given as Partial<AnimationBuilder>;
  if (builder.isAnimateBuilder === true && typeof builder.build === "function") return builder.build();
  throw new Error("play takes animations: pass an animation such as create(circle), or mobject.animate.");
}
