// Transformations: one object turns into another by moving every point of its path to a
// point of the other's. This is the heart of Manim: because every shape is a path of cubic
// curves, any shape can become any other.
import type { Points } from "../math/bezier.ts";
import { type Matrix3, ORIGIN, OUT, type Vec3, add, cross, rotatePoint, scale, sub } from "../math/vec.ts";
import { type Animate, Group, Mobject, type PathFunction, setAnimateFactory } from "../mobject/mobject.ts";
import { Text } from "../mobject/text.ts";
import type { Paint } from "../paint.ts";
import { Animation, type AnimationBuilder, type AnimationOptions, type StageLike } from "./animation.ts";

/** What a transformation accepts. */
export interface TransformOptions extends AnimationOptions {
  /** Move the points along arcs that turn by this angle, in radians, instead of straight. */
  readonly pathArc?: number;
  /** The axis of those arcs: out of the screen by default. */
  readonly pathArcAxis?: Vec3;
}

/** The way of points that travel along arcs of an angle about an axis. */
export function pathAlongArc(angle: number, axis: Vec3 = OUT): PathFunction {
  return (from: Points, to: Points, alpha: number): Points => {
    if (alpha <= 0) return from;
    if (alpha >= 1) return to;
    const result = new Array<Vec3>(Math.min(from.length, to.length));
    for (let at = 0; at < result.length; at += 1) {
      const a = from[at] as Vec3;
      const b = to[at] as Vec3;
      const half = scale(sub(b, a), 0.5);
      const center = add(a, half, scale(cross(axis, half), 1 / Math.tan(angle / 2)));
      result[at] = rotatePoint(a, alpha * angle, axis, center);
    }
    return result;
  };
}

/**
 * Turns an object into the shape, the place and the look of another. The object stays on
 * the stage as itself; the other is only the model.
 */
export class Transform extends Animation {
  /** The object the animation ends as. */
  readonly target: Mobject;
  /** True when the target takes the place of the object on the stage at the end. */
  protected replace = false;
  private targetFamily: Mobject[] = [];
  private readonly path: PathFunction | undefined;

  constructor(mobject: Mobject, target: Mobject, options: TransformOptions = {}) {
    super(mobject, options);
    this.target = target;
    this.path = options.pathArc ? pathAlongArc(options.pathArc, options.pathArcAxis ?? OUT) : undefined;
  }

  override begin(): void {
    const copy = this.target.copy().clearUpdaters();
    this.mobject.alignData(copy);
    this.targetFamily = copy.getFamily();
    for (const [at, member] of this.mobject.getFamily().entries()) {
      const other = this.targetFamily[at] as Mobject;
      const text = member instanceof Text;
      if (text !== other instanceof Text && member.points.length > 0 && other.points.length > 0) {
        throw new Error("A text cannot turn into a shape, nor a shape into a text: use fadeTransform, or TeX for letters that morph.");
      }
    }
    super.begin();
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number, index: number): void {
    member.interpolate(starting, this.targetFamily[index] as Mobject, alpha, this.path);
  }

  override cleanUp(stage: StageLike): void {
    super.cleanUp(stage);
    if (this.replace) {
      stage.remove(this.mobject);
      stage.add(this.target);
    }
  }
}

/** A transformation after which the target is on the stage in place of the object. */
export class ReplacementTransform extends Transform {
  protected override replace = true;
}

/**
 * Turn an object into another. The object stays on the stage, with the look of the other.
 *
 * @example
 * stage.play(transform(square, circle));
 */
export function transform(mobject: Mobject, target: Mobject, options: TransformOptions = {}): Transform {
  return new Transform(mobject, target, options);
}

/**
 * Turn an object into another, and leave the other on the stage in its place.
 *
 * @example
 * stage.play(replacementTransform(square, circle));
 * stage.play(circle.animate.shift(UP)); // the circle is the one on the stage now
 */
export function replacementTransform(mobject: Mobject, target: Mobject, options: TransformOptions = {}): Transform {
  return new ReplacementTransform(mobject, target, options);
}

/** A copy of an object turns into another, and the object stays where it is. */
export function transformFromCopy(mobject: Mobject, target: Mobject, options: TransformOptions = {}): Transform {
  return new ReplacementTransform(mobject.copy().clearUpdaters(), target, options);
}

/** Turn an object into another along arcs that turn clockwise. */
export function clockwiseTransform(mobject: Mobject, target: Mobject, options: TransformOptions = {}): Transform {
  return new Transform(mobject, target, { pathArc: -Math.PI, ...options });
}

/** Turn an object into another along arcs that turn counterclockwise. */
export function counterclockwiseTransform(mobject: Mobject, target: Mobject, options: TransformOptions = {}): Transform {
  return new Transform(mobject, target, { pathArc: Math.PI, ...options });
}

/**
 * Move an object to the copy made by `generateTarget`.
 *
 * @throws Error when the object has no target.
 */
export function moveToTarget(mobject: Mobject, options: TransformOptions = {}): Transform {
  if (!mobject.target) throw new Error("The object has no target: call generateTarget first.");
  return new Transform(mobject, mobject.target, options);
}

/**
 * Return an object to the state kept by `saveState`.
 *
 * @throws Error when the object has no saved state.
 */
export function restore(mobject: Mobject, options: TransformOptions = {}): Transform {
  if (!mobject.saved) throw new Error("The object has no saved state: call saveState first.");
  return new Transform(mobject, mobject.saved, options);
}

/**
 * Animate an object to what a function makes of a copy of it.
 *
 * @example
 * stage.play(applyFunction((m) => m.scale(2).setColor(ORANGE), square));
 */
export function applyFunction<T extends Mobject>(change: (mobject: T) => Mobject, mobject: T, options: TransformOptions = {}): Transform {
  return new Transform(mobject, change(mobject.copy().clearUpdaters()), options);
}

/** Move every point of an object to a function of it. */
export function applyPointwiseFunction(change: (point: Vec3) => Vec3, mobject: Mobject, options: TransformOptions = {}): Transform {
  return applyFunction((copy) => copy.applyFunction(change), mobject, options);
}

/**
 * Apply a matrix to an object, about the origin: a linear transformation shown as it acts.
 *
 * @example
 * stage.play(applyMatrix(matrix3([[1, 1], [0, 1]]), plane)); // a shear
 */
export function applyMatrix(matrix: Matrix3, mobject: Mobject, options: TransformOptions & { readonly aboutPoint?: Vec3 } = {}): Transform {
  return applyFunction((copy) => copy.applyMatrix(matrix, { aboutPoint: options.aboutPoint ?? ORIGIN }), mobject, options);
}

/** Apply a function of the complex plane to an object. */
export function applyComplexFunction(change: (z: readonly [number, number]) => readonly [number, number], mobject: Mobject, options: TransformOptions = {}): Transform {
  return applyFunction((copy) => copy.applyComplexFunction(change), mobject, options);
}

/** Change the color of an object. */
export function fadeToColor(mobject: Mobject, paint: Paint, options: TransformOptions = {}): Transform {
  return applyFunction((copy) => copy.setColor(paint), mobject, options);
}

/** Scale an object where it is. */
export function scaleInPlace(mobject: Mobject, factor: number, options: TransformOptions = {}): Transform {
  return applyFunction((copy) => copy.scale(factor), mobject, options);
}

/** Shrink an object to its center and take it off the stage. */
export function shrinkToCenter(mobject: Mobject, options: TransformOptions = {}): Transform {
  const animation = applyFunction((copy) => copy.scale(0), mobject, options);
  animation.remover = true;
  return animation;
}

/**
 * The animation `mobject.animate` builds: to the state after the methods called on it. A
 * recording gives it to the objects when it starts, so that no module does work when it is
 * loaded and a page that plays only stories does not carry the animations.
 */
export function animateBuilder(mobject: Mobject): unknown {
  const target = mobject.copy().clearUpdaters();
  let options: TransformOptions = {};
  const builder: AnimationBuilder = {
    isAnimateBuilder: true,
    build: () => new Transform(mobject, target, options),
  };
  const proxy: unknown = new Proxy(function animate() {}, {
    get(_, property: string | symbol): unknown {
      if (property === "isAnimateBuilder") return true;
      if (property === "build") return builder.build;
      const method = (target as unknown as Record<string | symbol, unknown>)[property];
      if (typeof method !== "function") {
        throw new Error(`animate has no method \`${String(property)}\`: only the methods of the object can be animated.`);
      }
      return (...args: unknown[]): unknown => {
        (method as (...given: unknown[]) => unknown).apply(target, args);
        return proxy;
      };
    },
    apply(_, __, args: unknown[]): unknown {
      options = (args[0] ?? {}) as TransformOptions;
      return proxy;
    },
  });
  return proxy;
}

/**
 * The builder of `mobject.animate` with options: `animateWith(square, { runTime: 2 }).shift(UP)`.
 */
export function animateWith<T extends Mobject>(mobject: T, options: TransformOptions): Animate<T> {
  setAnimateFactory(animateBuilder);
  return (mobject.animate as unknown as (given: TransformOptions) => Animate<T>)(options);
}

/**
 * One object fades out as it takes the place and the size of another, which fades in: the
 * way to turn a text into a shape, or anything into something it cannot morph into.
 *
 * @example
 * stage.play(fadeTransform(label, formula));
 */
export function fadeTransform(mobject: Mobject, target: Mobject, options: AnimationOptions & { readonly stretch?: boolean } = {}): Animation {
  return new FadeTransform(mobject, target, options);
}

/** The animation behind {@link fadeTransform}. */
export class FadeTransform extends Animation {
  private readonly from: Mobject;
  private readonly to: Mobject;
  private readonly stretch: boolean;
  private fromEnd: Mobject | null = null;
  private toStart: Mobject | null = null;
  private fromStart: Mobject | null = null;
  private toEnd: Mobject | null = null;

  constructor(mobject: Mobject, target: Mobject, options: AnimationOptions & { readonly stretch?: boolean } = {}) {
    super(new Group(mobject, target), options);
    this.from = mobject;
    this.to = target;
    this.stretch = options.stretch ?? true;
  }

  override setup(stage: StageLike): void {
    stage.add(this.from, this.to);
  }

  private fit(shape: Mobject, onto: Mobject): Mobject {
    if (this.stretch) {
      if (shape.getWidth() > 1e-9) shape.stretch(Math.max(onto.getWidth(), 1e-3) / shape.getWidth(), 0);
      if (shape.getHeight() > 1e-9) shape.stretch(Math.max(onto.getHeight(), 1e-3) / shape.getHeight(), 1);
    } else if (shape.getHeight() > 1e-9) {
      shape.scale(Math.max(onto.getHeight(), 1e-3) / shape.getHeight());
    }
    return shape.moveTo(onto);
  }

  override begin(): void {
    this.fromStart = this.from.copy();
    this.toEnd = this.to.copy();
    this.fromEnd = this.fit(this.from.copy(), this.to).fade(1);
    this.toStart = this.fit(this.to.copy(), this.from).fade(1);
    this.interpolate(0);
  }

  override interpolate(alpha: number): void {
    const t = this.rateFunc(alpha < 0 ? 0 : alpha > 1 ? 1 : alpha);
    const pairs: Array<[Mobject, Mobject | null, Mobject | null]> = [
      [this.from, this.fromStart, this.fromEnd],
      [this.to, this.toStart, this.toEnd],
    ];
    for (const [live, start, end] of pairs) {
      if (!start || !end) throw new Error("The animation has not begun: play it on a stage.");
      const family = live.getFamily();
      const starts = start.getFamily();
      const ends = end.getFamily();
      family.forEach((member, at) => member.interpolate(starts[at] as Mobject, ends[at] as Mobject, t));
    }
  }

  override finish(): void {
    this.interpolate(1);
  }

  override cleanUp(stage: StageLike): void {
    stage.remove(this.from);
    if (this.fromStart) this.from.become(this.fromStart);
  }
}
