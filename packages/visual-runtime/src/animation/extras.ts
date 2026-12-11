// Four smaller animations of Manim: objects that take each other's places, pieces that fade
// into the pieces of another object, and shapes that spiral in. Each keeps the places it
// moves between when it begins, not when it is made, so that it can follow another
// animation in a succession.
import { OUT, TAU, type Vec3, add, rotatePoint, scale, sub } from "../math/vec.ts";
import { Group, Mobject, type PathFunction } from "../mobject/mobject.ts";
import { Animation, type AnimationOptions, type StageLike, clamp01 } from "./animation.ts";
import { type TransformOptions, pathAlongArc } from "./transform.ts";

class CyclicReplace extends Animation {
  private endFamily: Mobject[] = [];
  private readonly path: PathFunction | undefined;

  constructor(
    private readonly members: readonly Mobject[],
    options: TransformOptions,
  ) {
    super(new Group(...members), options);
    const arc = options.pathArc ?? TAU / 4;
    this.path = Math.abs(arc) > 1e-9 ? pathAlongArc(arc, options.pathArcAxis ?? OUT) : undefined;
  }

  override setup(stage: StageLike): void {
    // The objects stay on the stage as themselves: the group is only how they are moved.
    stage.add(...this.members);
  }

  override begin(): void {
    const end = this.mobject.copy().clearUpdaters();
    end.submobjects.forEach((member, at) => {
      member.moveTo(this.members[(at + 1) % this.members.length] as Mobject);
    });
    this.endFamily = end.getFamily();
    super.begin();
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number, index: number): void {
    member.interpolate(starting, this.endFamily[index] as Mobject, alpha, this.path);
  }
}

/**
 * Each object moves to the place of the next one, and the last to the place of the first,
 * along arcs of a quarter turn. Options, if any, come last.
 *
 * @example
 * stage.play(cyclicReplace(a, b, c));
 * stage.play(cyclicReplace(a, b, c, { pathArc: PI / 2, runTime: 2 }));
 *
 * @throws Error when fewer than two objects are given.
 */
export function cyclicReplace(...given: Array<Mobject | TransformOptions>): Animation {
  const mobjects = given.filter((item): item is Mobject => item instanceof Mobject);
  const options: TransformOptions = Object.assign({}, ...given.filter((item) => !(item instanceof Mobject)));
  if (mobjects.length < 2) throw new Error(`cyclicReplace moves 2 objects or more to each other's places, and it was given ${mobjects.length}.`);
  return new CyclicReplace(mobjects, options);
}

/**
 * Two objects take each other's places, along arcs of a quarter turn.
 *
 * @example
 * stage.play(swap(left, right));
 */
export function swap(first: Mobject, second: Mobject, options: TransformOptions = {}): Animation {
  return new CyclicReplace([first, second], options);
}

/** The parts of an object that fade one by one: what is inside it, or the object itself. */
function pieces(mobject: Mobject): readonly Mobject[] {
  return mobject.submobjects.length > 0 ? mobject.submobjects : [mobject];
}

class FadeTransformPieces extends Animation {
  private fromStart: Mobject | null = null;
  private fromEnd: Mobject | null = null;
  private toStart: Mobject | null = null;
  private toEnd: Mobject | null = null;

  constructor(
    private readonly from: Mobject,
    private readonly to: Mobject,
    private readonly stretch: boolean,
    options: AnimationOptions,
  ) {
    super(new Group(from, to), options);
  }

  override setup(stage: StageLike): void {
    stage.add(this.from, this.to);
  }

  /** A copy of an object whose pieces each sit, unseen, on the piece of another that they pair with. */
  private ghost(shape: Mobject, onto: Mobject): Mobject {
    const copy = shape.copy().clearUpdaters();
    const mine = pieces(copy);
    const theirs = pieces(onto);
    mine.forEach((piece, at) => {
      const other = theirs[Math.min(theirs.length - 1, Math.floor((at * theirs.length) / mine.length))] as Mobject;
      if (this.stretch) {
        if (piece.getWidth() > 1e-9) piece.stretch(Math.max(other.getWidth(), 1e-3) / piece.getWidth(), 0);
        if (piece.getHeight() > 1e-9) piece.stretch(Math.max(other.getHeight(), 1e-3) / piece.getHeight(), 1);
      } else if (piece.getHeight() > 1e-9) {
        piece.scale(Math.max(other.getHeight(), 1e-3) / piece.getHeight());
      }
      piece.moveTo(other);
    });
    return copy.fade(1);
  }

  override begin(): void {
    this.fromStart = this.from.copy();
    this.toEnd = this.to.copy();
    this.fromEnd = this.ghost(this.from, this.to);
    this.toStart = this.ghost(this.to, this.from);
    this.interpolate(0);
  }

  override interpolate(alpha: number): void {
    const t = this.rateFunc(clamp01(alpha));
    const pairs: Array<[Mobject, Mobject | null, Mobject | null]> = [
      [this.from, this.fromStart, this.fromEnd],
      [this.to, this.toStart, this.toEnd],
    ];
    for (const [live, start, end] of pairs) {
      if (!start || !end) throw new Error("The animation has not begun: play it on a stage.");
      const starts = start.getFamily();
      const ends = end.getFamily();
      live.getFamily().forEach((member, at) => member.interpolate(starts[at] as Mobject, ends[at] as Mobject, t));
    }
  }

  override finish(): void {
    this.interpolate(1);
  }

  override cleanUp(stage: StageLike): void {
    stage.remove(this.from);
    // Off the stage, the object is whole again, so that it can be brought back.
    if (this.fromStart) this.from.become(this.fromStart);
  }
}

/**
 * One object fades into another piece by piece: each inner object of the first fades out as
 * it takes the place and the size of an inner object of the second, which fades in. When
 * the two do not have the same number of pieces, several pieces share one. The second
 * object is on the stage at the end, and the first is not.
 *
 * @example
 * stage.play(fadeTransformPieces(oldRow, newRow));
 */
export function fadeTransformPieces(mobject: Mobject, target: Mobject, options: AnimationOptions & { readonly stretch?: boolean } = {}): Animation {
  return new FadeTransformPieces(mobject, target, options.stretch ?? true, options);
}

/** What {@link spiralIn} accepts. */
export interface SpiralInOptions extends AnimationOptions {
  /** How far each shape starts from its place, as a factor of its distance to the center: 8 by default. */
  readonly scaleFactor?: number;
  /** The share of the time over which the shapes fade in: 0.3 by default. */
  readonly fadeInFraction?: number;
}

class SpiralIn extends Animation {
  private center: Vec3 = [0, 0, 0];
  private hiddenFamily: Mobject[] = [];
  /** For each member of the family, the center of the piece it belongs to, or null for the group. */
  private homes: Array<Vec3 | null> = [];

  constructor(
    mobject: Mobject,
    private readonly factor: number,
    private readonly fraction: number,
    options: AnimationOptions,
  ) {
    super(mobject, options);
    this.introducer = true;
  }

  override begin(): void {
    this.center = this.mobject.getCenter();
    this.hiddenFamily = this.mobject.copy().clearUpdaters().fade(1).getFamily();
    const inner = this.mobject.submobjects.length > 0;
    this.homes = inner ? [null] : [];
    for (const piece of pieces(this.mobject)) {
      const home = piece.getCenter();
      for (let member = 0; member < piece.getFamily().length; member += 1) this.homes.push(home);
    }
    super.begin();
  }

  override interpolate(alpha: number): void {
    const starting = this.starting;
    if (!starting) throw new Error("The animation has not begun: play it on a stage.");
    const t = this.rateFunc(clamp01(alpha));
    const shown = this.fraction > 0 ? Math.min(1, t / this.fraction) : 1;
    const before = starting.getFamily();
    this.mobject.getFamily().forEach((member, at) => {
      const whole = before[at] as Mobject;
      // The look goes from unseen to its own over the first share of the time.
      member.interpolate(this.hiddenFamily[at] as Mobject, whole, shown);
      const home = this.homes[at];
      if (!home || whole.points.length === 0 || t >= 1) {
        member.points = whole.points;
        return;
      }
      // The piece comes from far out and turns once about the center, without turning itself.
      const out = add(home, scale(sub(home, this.center), this.factor * (1 - t)));
      const by = sub(rotatePoint(out, TAU * t, OUT, this.center), home);
      member.points = whole.points.map((point) => add(point, by));
    });
  }
}

/**
 * Bring the inner objects of a group in along a spiral: each comes from far out, turns once
 * about the center of the group and fades in on the way. An object with nothing inside it
 * only fades in, since it is its own center.
 *
 * @example
 * stage.play(spiralIn(new VGroup(pi, circle, square)));
 *
 * @throws Error when `fadeInFraction` is not between 0 and 1, or `scaleFactor` is negative.
 */
export function spiralIn(shapes: Mobject, options: SpiralInOptions = {}): Animation {
  const fraction = options.fadeInFraction ?? 0.3;
  const factor = options.scaleFactor ?? 8;
  if (!(fraction >= 0 && fraction <= 1)) throw new Error(`fadeInFraction is a share of the time, from 0 to 1, and it is ${fraction}.`);
  if (!(factor >= 0)) throw new Error(`scaleFactor says how far the shapes start, as 0 or more times their distance to the center, and it is ${factor}.`);
  return new SpiralIn(shapes, factor, fraction, options);
}
