// Animations that bring an object in or take it out by its opacity, by growing it from a
// point, or by turning or moving it: the ones a scene uses most.
import { linear } from "../math/rate.ts";
import { ORIGIN, OUT, type Vec3, scale, sub } from "../math/vec.ts";
import type { AboutOptions, Mobject } from "../mobject/mobject.ts";
import type { VMobject } from "../mobject/vmobject.ts";
import { Animation, type AnimationOptions, type StageLike } from "./animation.ts";
import { Transform, type TransformOptions } from "./transform.ts";

/** What a fade accepts. */
export interface FadeOptions extends TransformOptions {
  /** The way the object travels while it fades, as a vector. */
  readonly shift?: Vec3;
  /** The size the object fades from, or to, as a factor of its own. */
  readonly scale?: number;
  /** The place the object fades from, or to. */
  readonly targetPosition?: Vec3 | Mobject;
}

function placed(copy: Mobject, options: FadeOptions, direction: 1 | -1): Mobject {
  if (options.targetPosition) copy.moveTo(options.targetPosition);
  if (options.shift) copy.shift(scale(options.shift, direction));
  if (options.scale !== undefined) copy.scale(options.scale);
  return copy.fade(1);
}

class FadeIn extends Transform {
  constructor(mobject: Mobject, options: FadeOptions) {
    super(mobject, mobject.copy(), options);
    this.introducer = true;
    this.from = placed(mobject.copy(), options, -1);
  }

  private readonly from: Mobject;

  override begin(): void {
    this.mobject.become(this.from);
    super.begin();
  }
}

/**
 * Bring an object in by its opacity, from a place or a size if given.
 *
 * @example
 * stage.play(fadeIn(label, { shift: UP }));
 */
export function fadeIn(mobject: Mobject, options: FadeOptions = {}): Animation {
  return new FadeIn(mobject, options);
}

class FadeOut extends Transform {
  private before: Mobject | null = null;

  constructor(mobject: Mobject, options: FadeOptions) {
    super(mobject, placed(mobject.copy(), options, 1), options);
    this.remover = true;
  }

  override begin(): void {
    this.before = this.mobject.copy();
    super.begin();
  }

  override cleanUp(stage: StageLike): void {
    super.cleanUp(stage);
    // Off the stage, the object is whole again, so that it can be brought back.
    if (this.before) this.mobject.become(this.before);
  }
}

/**
 * Take an object out by its opacity, toward a place or a size if given, and off the stage.
 *
 * @example
 * stage.play(fadeOut(label, { shift: DOWN }));
 */
export function fadeOut(mobject: Mobject, options: FadeOptions = {}): Animation {
  return new FadeOut(mobject, options);
}

class Grow extends Transform {
  private readonly from: Mobject;

  constructor(mobject: Mobject, point: Vec3, options: TransformOptions) {
    super(mobject, mobject.copy(), options);
    this.introducer = true;
    this.from = mobject.copy().scale(0, { aboutPoint: point });
  }

  override begin(): void {
    this.mobject.become(this.from);
    super.begin();
  }
}

/** Grow an object from a point to its size. */
export function growFromPoint(mobject: Mobject, point: Vec3, options: TransformOptions = {}): Animation {
  return new Grow(mobject, point, options);
}

/**
 * Grow an object from its center.
 *
 * @example
 * stage.play(growFromCenter(dot));
 */
export function growFromCenter(mobject: Mobject, options: TransformOptions = {}): Animation {
  return new Grow(mobject, mobject.getCenter(), options);
}

/** Grow an object from one of its sides, given as a direction. */
export function growFromEdge(mobject: Mobject, edge: Vec3, options: TransformOptions = {}): Animation {
  return new Grow(mobject, mobject.getCriticalPoint(edge), options);
}

/** Grow an arrow from its start. */
export function growArrow(arrow: VMobject, options: TransformOptions = {}): Animation {
  return new Grow(arrow, arrow.getStart(), options);
}

/** Grow an object from its center while it turns half a turn. */
export function spinInFromNothing(mobject: Mobject, options: TransformOptions = {}): Animation {
  return new Grow(mobject, mobject.getCenter(), { pathArc: Math.PI, ...options });
}

/** What a rotation accepts. */
export interface RotateOptions extends AnimationOptions, AboutOptions {
  /** The axis of the rotation: out of the screen by default. */
  readonly axis?: Vec3;
}

class Rotate extends Animation {
  constructor(
    mobject: Mobject,
    private readonly angle: number,
    private readonly options: RotateOptions,
  ) {
    super(mobject, options);
  }

  override interpolate(alpha: number): void {
    if (!this.starting) throw new Error("The animation has not begun: play it on a stage.");
    const t = this.rateFunc(alpha < 0 ? 0 : alpha > 1 ? 1 : alpha);
    const about = this.options.aboutPoint ?? this.starting.getCriticalPoint(this.options.aboutEdge ?? ORIGIN);
    this.mobject.become(this.starting).rotate(t * this.angle, { axis: this.options.axis ?? OUT, aboutPoint: about });
  }
}

/**
 * Turn an object by an angle, along the arc of the rotation.
 *
 * @example
 * stage.play(rotate(square, PI / 2, { aboutPoint: ORIGIN }));
 */
export function rotate(mobject: Mobject, angle: number = Math.PI, options: RotateOptions = {}): Animation {
  return new Rotate(mobject, angle, options);
}

/** Turn an object at a constant speed: a whole turn in five seconds by default. */
export function rotating(mobject: Mobject, options: RotateOptions & { readonly angle?: number } = {}): Animation {
  return new Rotate(mobject, options.angle ?? 2 * Math.PI, { runTime: 5, rateFunc: linear, ...options });
}

class MoveAlongPath extends Animation {
  constructor(
    mobject: Mobject,
    private readonly path: VMobject,
    options: AnimationOptions,
  ) {
    super(mobject, options);
  }

  private fixed: VMobject | null = null;

  override begin(): void {
    this.fixed = this.path.copy();
    super.begin();
  }

  override interpolate(alpha: number): void {
    if (!this.starting || !this.fixed) throw new Error("The animation has not begun: play it on a stage.");
    const t = this.rateFunc(alpha < 0 ? 0 : alpha > 1 ? 1 : alpha);
    this.mobject.become(this.starting).moveTo(this.fixed.pointFromProportion(t));
  }
}

/**
 * Move the center of an object along a path.
 *
 * @example
 * stage.play(moveAlongPath(dot, orbit, { rateFunc: linear }));
 */
export function moveAlongPath(mobject: Mobject, path: VMobject, options: AnimationOptions = {}): Animation {
  return new MoveAlongPath(mobject, path, options);
}

class FromFunction extends Animation {
  constructor(
    mobject: Mobject,
    private readonly change: (mobject: Mobject, alpha: number) => void,
    options: AnimationOptions,
    private readonly reset: boolean,
  ) {
    super(mobject, options);
  }

  override interpolate(alpha: number): void {
    if (!this.starting) throw new Error("The animation has not begun: play it on a stage.");
    if (this.reset) this.mobject.become(this.starting);
    this.change(this.mobject, this.rateFunc(alpha < 0 ? 0 : alpha > 1 ? 1 : alpha));
  }
}

/**
 * Move every point of an object by a function of the point and of the progress, from the
 * state the object starts in.
 *
 * @example
 * stage.play(homotopy(([x, y, z], t) => [x, y + t * Math.sin(x), z], plane));
 */
export function homotopy(change: (point: Vec3, alpha: number) => Vec3, mobject: Mobject, options: AnimationOptions = {}): Animation {
  return new FromFunction(mobject, (target, alpha) => target.applyFunction((point) => change(point, alpha)), { runTime: 3, ...options }, true);
}

/**
 * Set an object at every frame of the animation by a function of the object, which starts
 * each time from the state the object began in.
 */
export function updateFromFunc<T extends Mobject>(mobject: T, update: (mobject: T) => void, options: AnimationOptions = {}): Animation {
  return new FromFunction(mobject, (target) => update(target as T), options, true);
}

/**
 * Set an object at every frame by a function of the object and of the progress.
 *
 * @example
 * stage.play(updateFromAlphaFunc(dot, (m, alpha) => m.setOpacity(alpha)));
 */
export function updateFromAlphaFunc<T extends Mobject>(mobject: T, update: (mobject: T, alpha: number) => void, options: AnimationOptions = {}): Animation {
  return new FromFunction(mobject, (target, alpha) => update(target as T, alpha), options, true);
}

/** Keep an object at the same distance from another while that one moves. */
export function maintainPositionRelativeTo(mobject: Mobject, tracked: Mobject, options: AnimationOptions = {}): Animation {
  const offset = sub(mobject.getCenter(), tracked.getCenter());
  return new FromFunction(mobject, (target) => target.moveTo([tracked.getX() + offset[0], tracked.getY() + offset[1], tracked.getZ() + offset[2]]), options, false);
}
