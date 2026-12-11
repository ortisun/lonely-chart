// Rate functions: how far an animation is, from 0 to 1, at each share of its time. The named
// curves of Manim are written here from their formulas; the standard easings come from
// d3-ease, which implements the same equations.
import {
  easeBackIn,
  easeBackInOut,
  easeBackOut,
  easeBounceIn,
  easeBounceInOut,
  easeBounceOut,
  easeCircleIn,
  easeCircleInOut,
  easeCircleOut,
  easeCubicIn,
  easeCubicInOut,
  easeCubicOut,
  easeElasticIn,
  easeElasticInOut,
  easeElasticOut,
  easeExpIn,
  easeExpInOut,
  easeExpOut,
  easeQuadIn,
  easeQuadInOut,
  easeQuadOut,
  easeSinIn,
  easeSinInOut,
  easeSinOut,
} from "d3-ease";

/** The progress of an animation at a share of its time, both from 0 to 1. */
export type RateFunction = (t: number) => number;

const clamp = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

/** The same speed from start to end, for continuous things such as a clock. */
export const linear: RateFunction = (t) => clamp(t);

/**
 * Slow at both ends, the default of every animation: a sigmoid stretched to start at 0 and
 * end at 1. `smooth(0.5)` is `0.5`.
 */
export const smooth: RateFunction = (t) => smoothWith(t, 10);

function smoothWith(t: number, inflection: number): number {
  const u = clamp(t);
  const error = sigmoid(-inflection / 2);
  return Math.min(Math.max((sigmoid(inflection * (u - 0.5)) - error) / (1 - 2 * error), 0), 1);
}

/** The polynomial `3t² - 2t³`. */
export const smoothstep: RateFunction = (t) => {
  const u = clamp(t);
  return 3 * u * u - 2 * u * u * u;
};

/** The polynomial `6t⁵ - 15t⁴ + 10t³`, with no acceleration at the ends. */
export const smootherstep: RateFunction = (t) => {
  const u = clamp(t);
  return 6 * u ** 5 - 15 * u ** 4 + 10 * u ** 3;
};

/** Starts slowly and ends at full speed: the first half of {@link smooth}. */
export const rushInto: RateFunction = (t) => 2 * smoothWith(clamp(t) / 2, 10);

/** Starts at full speed and ends slowly: the second half of {@link smooth}. */
export const rushFrom: RateFunction = (t) => 2 * smoothWith(clamp(t) / 2 + 0.5, 10) - 1;

/** A quarter of a circle: fast at first, then slow. */
export const slowInto: RateFunction = (t) => {
  const u = clamp(t);
  return Math.sqrt(1 - (1 - u) * (1 - u));
};

/** Two smooth halves, with a rest in the middle. */
export const doubleSmooth: RateFunction = (t) => {
  const u = clamp(t);
  return u < 0.5 ? 0.5 * smooth(2 * u) : 0.5 * (1 + smooth(2 * u - 1));
};

/** Goes to 1 at the middle and comes back to 0. `thereAndBack(1)` is `0`. */
export const thereAndBack: RateFunction = (t) => {
  const u = clamp(t);
  return smooth(u < 0.5 ? 2 * u : 2 * (1 - u));
};

/**
 * Goes to 1, stays there for a share of the time, and comes back.
 *
 * @example
 * play(indicate(term, { rateFunc: thereAndBackWithPause(0.5) }));
 */
export function thereAndBackWithPause(pauseRatio = 1 / 3): RateFunction {
  const a = 2 / (1 - pauseRatio);
  return (t) => {
    const u = clamp(t);
    if (u < 0.5 - pauseRatio / 2) return smooth(a * u);
    if (u < 0.5 + pauseRatio / 2) return 1;
    return smooth(a - a * u);
  };
}

/** Pulls back before it goes, by a Bézier curve of the sixth degree. */
export function runningStart(pullFactor = -0.5): RateFunction {
  const weights = [0, 0, pullFactor, pullFactor, 1, 1, 1];
  const binomial = [1, 6, 15, 20, 15, 6, 1];
  return (t) => {
    const u = clamp(t);
    let value = 0;
    for (let index = 0; index < 7; index += 1) {
      value += (binomial[index] as number) * (weights[index] as number) * u ** index * (1 - u) ** (6 - index);
    }
    return value;
  };
}

/** A rate function that stops at a proportion of the way, 0.7 by default. */
export function notQuiteThere(rate: RateFunction = smooth, proportion = 0.7): RateFunction {
  return (t) => proportion * rate(t);
}

/** Swings past zero and back a number of times, ending at 0. */
export function wiggle(wiggles = 2): RateFunction {
  return (t) => thereAndBack(t) * Math.sin(wiggles * Math.PI * clamp(t));
}

/**
 * A rate function played between two shares of the time, and held before and after.
 *
 * @example
 * squish(smooth, 0.25, 0.75)(0.5); // 0.5, and 0 until a quarter of the time
 */
export function squish(rate: RateFunction, from = 0.4, to = 0.6): RateFunction {
  return (t) => {
    if (from === to) return t < from ? rate(0) : rate(1);
    if (t < from) return rate(0);
    if (t > to) return rate(1);
    return rate((t - from) / (to - from));
  };
}

/** Reaches 1 at four fifths of the time and stays. */
export const lingering: RateFunction = squish(linear, 0, 0.8);

/** Approaches 1 by halves: `1 - e^(-t / halfLife)`. */
export function exponentialDecay(halfLife = 0.1): RateFunction {
  return (t) => 1 - Math.exp(-clamp(t) / halfLife);
}

/** A rate function played backward: it starts at 1 and ends at 0. */
export function reversed(rate: RateFunction): RateFunction {
  return (t) => rate(1 - t);
}

const eased = (ease: (t: number) => number): RateFunction => (t) => ease(clamp(t));

/** Sine easing that starts slowly. */
export const easeInSine = eased(easeSinIn);
/** Sine easing that ends slowly. */
export const easeOutSine = eased(easeSinOut);
/** Sine easing, slow at both ends. */
export const easeInOutSine = eased(easeSinInOut);
/** Quadratic easing that starts slowly. */
export const easeInQuad = eased(easeQuadIn);
/** Quadratic easing that ends slowly. */
export const easeOutQuad = eased(easeQuadOut);
/** Quadratic easing, slow at both ends. */
export const easeInOutQuad = eased(easeQuadInOut);
/** Cubic easing that starts slowly. */
export const easeInCubic = eased(easeCubicIn);
/** Cubic easing that ends slowly. */
export const easeOutCubic = eased(easeCubicOut);
/** Cubic easing, slow at both ends. */
export const easeInOutCubic = eased(easeCubicInOut);
/** Exponential easing that starts slowly. */
export const easeInExpo = eased(easeExpIn);
/** Exponential easing that ends slowly. */
export const easeOutExpo = eased(easeExpOut);
/** Exponential easing, slow at both ends. */
export const easeInOutExpo = eased(easeExpInOut);
/** Circular easing that starts slowly. */
export const easeInCirc = eased(easeCircleIn);
/** Circular easing that ends slowly. */
export const easeOutCirc = eased(easeCircleOut);
/** Circular easing, slow at both ends. */
export const easeInOutCirc = eased(easeCircleInOut);
/** Pulls back before it goes. */
export const easeInBack = eased(easeBackIn);
/** Goes past the end and settles. */
export const easeOutBack = eased(easeBackOut);
/** Pulls back, goes past the end and settles. */
export const easeInOutBack = eased(easeBackInOut);
/** Springs before it goes. */
export const easeInElastic = eased(easeElasticIn);
/** Springs around the end. */
export const easeOutElastic = eased(easeElasticOut);
/** Springs at both ends. */
export const easeInOutElastic = eased(easeElasticInOut);
/** Bounces before it goes. */
export const easeInBounce = eased(easeBounceIn);
/** Bounces on the end. */
export const easeOutBounce = eased(easeBounceOut);
/** Bounces at both ends. */
export const easeInOutBounce = eased(easeBounceInOut);
