// Animations that point at something: a tint, a burst of lines, a frame drawn around an
// object, a wave, a blink. None of them leaves a trace: the object ends as it began, and
// what the animation brought to the stage (the lines of a flash, the frame of a
// circumscribe) is put there in `setup` and taken away in `cleanUp`. Each one keeps what it
// needs in `begin`, so the frame at a time is the same after seeking anywhere. Their color
// is the accent of the theme, the color that points at something.
import { type Points, arcPath, cornersPath, partial } from "../math/bezier.ts";
import { type RateFunction, smooth, thereAndBack, wiggle as wiggleRate } from "../math/rate.ts";
import { FRAME_HEIGHT, FRAME_WIDTH, ORIGIN, OUT, SMALL_BUFF, TAU, UP, type Vec3, add, apply, lerp, normalize, rotationMatrix, scale, sub } from "../math/vec.ts";
import { Group, Mobject } from "../mobject/mobject.ts";
import { DEFAULT_STROKE_WIDTH, VGroup, VMobject } from "../mobject/vmobject.ts";
import { ACCENT, type Paint } from "../paint.ts";
import { Animation, type AnimationOptions, type StageLike, clamp01 } from "./animation.ts";

/**
 * The most times in a second that anything may flash. More than three flashes in a second
 * can cause a seizure (WCAG 2.2, success criterion 2.3.1), so {@link blink} refuses a faster
 * rhythm.
 */
export const MAX_FLASHES_PER_SECOND = 3;

/** The center of an object as it is now, or a point given as coordinates. */
function placeOf(at: Vec3 | Mobject): Vec3 {
  return at instanceof Mobject ? at.getCenter() : at;
}

/** What {@link indicate} accepts. */
export interface IndicateOptions extends AnimationOptions {
  /** The size the object grows to, as a factor of its own: 1.2 by default. */
  readonly scaleFactor?: number;
  /** The paint the object is tinted with: the accent by default. */
  readonly color?: Paint;
}

class Indicate extends Animation {
  private targetFamily: Mobject[] = [];

  constructor(
    mobject: Mobject,
    private readonly factor: number,
    private readonly paint: Paint,
    options: AnimationOptions,
  ) {
    super(mobject, { rateFunc: thereAndBack, ...options });
  }

  override begin(): void {
    this.targetFamily = this.mobject.copy().clearUpdaters().scale(this.factor).setColor(this.paint).getFamily();
    super.begin();
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number, index: number): void {
    // At rest the object is exactly as it began, with no paint of the tint left in it.
    member.interpolate(starting, alpha <= 0 ? starting : (this.targetFamily[index] as Mobject), alpha);
  }
}

/**
 * Point at an object: it grows a little and takes the accent color, then comes back.
 *
 * @example
 * stage.play(indicate(term));
 * stage.play(indicate(term, { scaleFactor: 1.5, color: ORANGE }));
 */
export function indicate(mobject: Mobject, options: IndicateOptions = {}): Animation {
  return new Indicate(mobject, options.scaleFactor ?? 1.2, options.color ?? ACCENT, options);
}

/** What {@link showPassingFlash} accepts. */
export interface PassingFlashOptions extends AnimationOptions {
  /** The length of the window that travels, as a share of the path: 0.1 by default. */
  readonly timeWidth?: number;
}

/**
 * Shows a window of each path of an object, which travels from the start of the path to its
 * end. The object comes to the stage for the time of the animation and leaves it whole.
 *
 * @example
 * stage.play(new ShowPassingFlash(wire.copy().setColor(ACCENT), { timeWidth: 0.3 }));
 */
export class ShowPassingFlash extends Animation {
  /** The length of the window, as a share of the path. */
  protected readonly timeWidth: number;

  /** @throws Error when the object holds something that has no path, such as a text. */
  constructor(mobject: Mobject, options: PassingFlashOptions = {}) {
    super(mobject, options);
    this.timeWidth = options.timeWidth ?? 0.1;
    this.introducer = true;
    this.remover = true;
    for (const member of mobject.getFamily()) {
      if (member.points.length > 0 && !(member instanceof VMobject)) {
        throw new Error(
          `A passing flash shows a part of a path, and the object holds a ${member.constructor.name}, which has no path: use indicate or circumscribe to point at it.`,
        );
      }
    }
  }

  /** The length of the window of one member of the family, by its index. */
  protected timeWidthOf(_index: number): number {
    return this.timeWidth;
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number, index: number): void {
    if (!(member instanceof VMobject) || !(starting instanceof VMobject)) return;
    const width = this.timeWidthOf(index);
    const upper = alpha * (1 + width);
    member.pointwiseBecomePartial(starting, Math.max(upper - width, 0), Math.min(upper, 1));
  }

  override cleanUp(stage: StageLike): void {
    super.cleanUp(stage);
    // Off the stage, the object has its whole path again.
    const before = this.starting?.getFamily() ?? [];
    this.mobject.getFamily().forEach((member, at) => {
      const whole = before[at];
      if (whole) member.points = whole.points;
    });
  }
}

/**
 * Show a short window of a path that travels along it, as a spark along a wire. The object
 * leaves the stage when the animation ends.
 *
 * @example
 * stage.play(showPassingFlash(wire.copy().setColor(ACCENT), { timeWidth: 0.2 }));
 *
 * @throws Error when the object holds something that has no path, such as a text.
 */
export function showPassingFlash(mobject: Mobject, options: PassingFlashOptions = {}): Animation {
  return new ShowPassingFlash(mobject, options);
}

/** What {@link showPassingFlashWithThinningStrokeWidth} accepts. */
export interface ThinningFlashOptions extends PassingFlashOptions {
  /** The number of copies of the path, each with its own width: 10 by default. */
  readonly nSegments?: number;
}

class ThinningFlash extends ShowPassingFlash {
  constructor(
    copies: Mobject,
    private readonly widths: readonly number[],
    options: PassingFlashOptions,
  ) {
    super(copies, options);
  }

  protected override timeWidthOf(index: number): number {
    return this.widths[index] ?? this.timeWidth;
  }
}

/**
 * A passing flash whose stroke is thick at its head and thins along its tail: copies of the
 * path, from no width to the width of the path, travel together, and the thinner a copy the
 * longer its window. As in Manim, the thickest copy has a window of length 0 and the thinnest
 * a stroke of width 0, so the two ends of the flash fade to nothing.
 *
 * @example
 * stage.play(showPassingFlashWithThinningStrokeWidth(curve, { timeWidth: 0.3 }));
 *
 * @throws Error when `nSegments` is less than 2, or the object holds something with no path.
 */
export function showPassingFlashWithThinningStrokeWidth(vmobject: VMobject, options: ThinningFlashOptions = {}): Animation {
  const segments = options.nSegments ?? 10;
  if (!Number.isInteger(segments) || segments < 2) {
    throw new Error(`A thinning flash is made of 2 or more copies of the path, and nSegments is ${segments}.`);
  }
  const longest = options.timeWidth ?? 0.1;
  const widths: number[] = [0];
  const copies: VMobject[] = [];
  for (let at = 0; at < segments; at += 1) {
    const share = at / (segments - 1);
    const copy = vmobject.copy().clearUpdaters();
    copy.setStroke(undefined, { width: vmobject.strokeWidth * share }).setFill(undefined, 0);
    copies.push(copy);
    for (let member = 0; member < copy.getFamily().length; member += 1) widths.push(longest * (1 - share));
  }
  return new ThinningFlash(new VGroup(...copies), widths, options);
}

/** What {@link flash} accepts. */
export interface FlashOptions extends AnimationOptions {
  /** The length of each line, in scene units: 0.2 by default. */
  readonly lineLength?: number;
  /** The number of lines: 12 by default. */
  readonly numLines?: number;
  /** The distance from the point to the start of each line: 0.1 by default. */
  readonly flashRadius?: number;
  /** The width of the lines, in hundredths of a scene unit: 3 by default. */
  readonly lineStrokeWidth?: number;
  /** The paint of the lines: the accent by default. */
  readonly color?: Paint;
  /** The length of the window that travels along each line, as a share of it: 1 by default. */
  readonly timeWidth?: number;
}

class Flash extends ShowPassingFlash {
  private readonly lineLength: number;
  private readonly radius: number;

  constructor(
    private readonly at: Vec3 | Mobject,
    lines: VGroup,
    options: FlashOptions,
  ) {
    super(lines, { timeWidth: 1, ...options });
    this.lineLength = options.lineLength ?? 0.2;
    this.radius = options.flashRadius ?? 0.1;
  }

  override begin(): void {
    // The lines burst from where the point is when the animation starts.
    const center = placeOf(this.at);
    const lines = this.mobject.submobjects;
    lines.forEach((line, index) => {
      const angle = (index * TAU) / lines.length;
      const direction: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
      line.points = cornersPath([add(center, scale(direction, this.radius)), add(center, scale(direction, this.radius + this.lineLength))]);
    });
    super.begin();
  }
}

/**
 * Short lines burst from a point, or from the center of an object, and are gone.
 *
 * @example
 * stage.play(flash(dot));
 * stage.play(flash([1, 2, 0], { numLines: 8, lineLength: 0.4 }));
 *
 * @throws Error when `numLines` is not a whole number of 1 or more.
 */
export function flash(point: Vec3 | Mobject, options: FlashOptions = {}): Animation {
  const count = options.numLines ?? 12;
  if (!Number.isInteger(count) || count < 1) throw new Error(`A flash has 1 line or more, and numLines is ${count}.`);
  const style = { color: options.color ?? ACCENT, strokeWidth: options.lineStrokeWidth ?? 3 };
  const lines = new VGroup(...Array.from({ length: count }, () => new VMobject(style)));
  return new Flash(point, lines, options);
}

/** What {@link focusOn} accepts. */
export interface FocusOnOptions extends AnimationOptions {
  /** The opacity the disc reaches as it closes: 0.2 by default. */
  readonly opacity?: number;
  /** The paint of the disc: the accent by default. */
  readonly color?: Paint;
}

class FocusOn extends Animation {
  private disc: Points = [];
  private focus: Vec3 = ORIGIN;

  constructor(
    private readonly at: Vec3 | Mobject,
    private readonly opacity: number,
    color: Paint,
    options: AnimationOptions,
  ) {
    super(new VMobject({ fillColor: color, fillOpacity: 0, strokeWidth: 0 }), { runTime: 2, ...options });
    this.introducer = true;
    this.remover = true;
  }

  override begin(): void {
    this.focus = placeOf(this.at);
    // A disc wide enough to cover the frame from its center.
    this.disc = arcPath(0, TAU, FRAME_WIDTH / 2 + FRAME_HEIGHT / 2);
    super.begin();
  }

  override interpolate(alpha: number): void {
    const t = this.rateFunc(clamp01(alpha));
    const disc = this.mobject as VMobject;
    disc.points = this.disc.map((point) => lerp(point, this.focus, t));
    disc.fillOpacity = this.opacity * t;
  }
}

/**
 * A faint disc as wide as the frame shrinks onto a point, or onto the center of an object,
 * and is gone: the eye follows it.
 *
 * @example
 * stage.play(focusOn(dot));
 */
export function focusOn(focusPoint: Vec3 | Mobject, options: FocusOnOptions = {}): Animation {
  return new FocusOn(focusPoint, options.opacity ?? 0.2, options.color ?? ACCENT, options);
}

/** The path of a frame around an object, as the object is when the animation starts. */
type FrameShape = (mobject: Mobject, buff: number) => Points;

const rectangleAround: FrameShape = (mobject, buff) => {
  const { min, max } = mobject.getBoundingBox();
  const z = (min[2] + max[2]) / 2;
  const corners: Vec3[] = [
    [max[0] + buff, max[1] + buff, z],
    [min[0] - buff, max[1] + buff, z],
    [min[0] - buff, min[1] - buff, z],
    [max[0] + buff, min[1] - buff, z],
  ];
  return cornersPath([...corners, corners[0] as Vec3]);
};

const circleAround: FrameShape = (mobject, buff) => arcPath(0, TAU, Math.hypot(mobject.getWidth(), mobject.getHeight()) / 2 + buff, mobject.getCenter());

const lineUnder: FrameShape = (mobject, buff) => {
  const { min, max } = mobject.getBoundingBox();
  const z = (min[2] + max[2]) / 2;
  return cornersPath([
    [min[0], min[1] - buff, z],
    [max[0], min[1] - buff, z],
  ]);
};

/** How a frame comes and goes. */
interface FrameMode {
  readonly fadeIn: boolean;
  readonly fadeOut: boolean;
}

/** What a frame drawn around an object accepts. */
export interface FrameFlashOptions extends AnimationOptions {
  /** The length of the window that travels along the frame, as a share of it. */
  readonly timeWidth?: number;
  /** The gap between the object and the frame, in scene units: 0.1 by default. */
  readonly buff?: number;
  /** The paint of the frame: the accent by default. */
  readonly color?: Paint;
  /** The width of the frame, in hundredths of a scene unit: 4 by default. */
  readonly strokeWidth?: number;
}

class FrameFlash extends Animation {
  private path: Points = [];
  private readonly buff: number;

  constructor(
    private readonly around: Mobject,
    private readonly shape: FrameShape,
    private readonly mode: FrameMode,
    private readonly timeWidth: number,
    options: FrameFlashOptions,
  ) {
    super(new VMobject({ color: options.color ?? ACCENT, strokeWidth: options.strokeWidth ?? DEFAULT_STROKE_WIDTH }), options);
    this.buff = options.buff ?? SMALL_BUFF;
    this.introducer = true;
    this.remover = true;
  }

  override begin(): void {
    const path = this.shape(this.around, this.buff);
    // A frame that fades in is then undone from its end, so it is drawn the other way.
    this.path = this.mode.fadeIn && !this.mode.fadeOut ? [...path].reverse() : path;
    super.begin();
  }

  override interpolate(alpha: number): void {
    const frame = this.mobject as VMobject;
    const a = clamp01(alpha);
    const { fadeIn, fadeOut } = this.mode;
    if (!fadeIn && !fadeOut) {
      const upper = this.rateFunc(a) * (1 + this.timeWidth);
      frame.points = partial(this.path, Math.max(upper - this.timeWidth, 0), Math.min(upper, 1));
      frame.strokeOpacity = 1;
      return;
    }
    // Two halves: the frame comes over the first and goes over the second.
    if (a < 0.5) {
      const coming = this.rateFunc(2 * a);
      frame.points = fadeIn ? this.path : partial(this.path, 0, coming);
      frame.strokeOpacity = fadeIn ? coming : 1;
    } else {
      const going = this.rateFunc(2 * a - 1);
      frame.points = fadeOut ? this.path : partial(this.path, 0, 1 - going);
      frame.strokeOpacity = fadeOut ? 1 - going : 1;
    }
  }
}

/** What {@link circumscribe} accepts. */
export interface CircumscribeOptions extends FrameFlashOptions {
  /** The frame: a rectangle by default. */
  readonly shape?: "rectangle" | "circle";
  /** Bring the frame in by its opacity instead of drawing it. */
  readonly fadeIn?: boolean;
  /** Take the frame out by its opacity instead of undoing it. */
  readonly fadeOut?: boolean;
}

/**
 * Draw a rectangle or a circle around an object and take it away. By default a window of the
 * frame travels around the object; with `fadeIn` or `fadeOut` the frame comes or goes by its
 * opacity, and is drawn or undone on the other half.
 *
 * @example
 * stage.play(circumscribe(term));
 * stage.play(circumscribe(term, { shape: "circle", fadeOut: true }));
 *
 * @throws Error when `shape` is neither `"rectangle"` nor `"circle"`.
 */
export function circumscribe(mobject: Mobject, options: CircumscribeOptions = {}): Animation {
  const shape: string = options.shape ?? "rectangle";
  if (shape !== "rectangle" && shape !== "circle") {
    throw new Error(`circumscribe draws a "rectangle" or a "circle" around an object, and shape is "${shape}".`);
  }
  const mode = { fadeIn: options.fadeIn ?? false, fadeOut: options.fadeOut ?? false };
  return new FrameFlash(mobject, shape === "circle" ? circleAround : rectangleAround, mode, options.timeWidth ?? 0.3, options);
}

/**
 * A flash travels once around an object, along the rectangle that surrounds it: the whole
 * rectangle is seen at the middle of the animation. After 3Blue1Brown's `FlashAround`.
 *
 * @example
 * stage.play(flashAround(formula));
 */
export function flashAround(mobject: Mobject, options: FrameFlashOptions = {}): Animation {
  return new FrameFlash(mobject, rectangleAround, { fadeIn: false, fadeOut: false }, options.timeWidth ?? 1, options);
}

/**
 * A flash travels under an object, from its left to its right. After 3Blue1Brown's
 * `FlashUnder`.
 *
 * @example
 * stage.play(flashUnder(word));
 */
export function flashUnder(mobject: Mobject, options: FrameFlashOptions = {}): Animation {
  return new FrameFlash(mobject, lineUnder, { fadeIn: false, fadeOut: false }, options.timeWidth ?? 1, options);
}

/** What {@link wiggle} accepts. */
export interface WiggleOptions extends AnimationOptions {
  /** The size the object grows to at the middle, as a factor of its own: 1.1 by default. */
  readonly scaleValue?: number;
  /** The farthest the object turns to each side, in radians: a hundredth of a turn by default. */
  readonly rotationAngle?: number;
  /** The number of times it swings: 6 by default. */
  readonly nWiggles?: number;
  /** The point the object grows about: its center by default. */
  readonly scaleAboutPoint?: Vec3;
  /** The point the object turns about: its center by default. */
  readonly rotateAboutPoint?: Vec3;
}

class Wiggle extends Animation {
  private readonly swing: RateFunction;
  private scaleAbout: Vec3 = ORIGIN;
  private rotateAbout: Vec3 = ORIGIN;

  constructor(
    mobject: Mobject,
    private readonly options: WiggleOptions,
  ) {
    super(mobject, { runTime: 2, ...options });
    this.swing = wiggleRate(options.nWiggles ?? 6);
  }

  override begin(): void {
    this.scaleAbout = this.options.scaleAboutPoint ?? this.mobject.getCenter();
    this.rotateAbout = this.options.rotateAboutPoint ?? this.mobject.getCenter();
    super.begin();
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number): void {
    if (starting.points.length === 0) return;
    const factor = 1 + ((this.options.scaleValue ?? 1.1) - 1) * thereAndBack(alpha);
    const angle = this.swing(alpha) * (this.options.rotationAngle ?? 0.01 * TAU);
    if (factor === 1 && angle === 0) {
      member.points = starting.points;
      return;
    }
    const turn = rotationMatrix(angle, OUT);
    member.points = starting.points.map((point) => add(apply(turn, sub(add(scale(sub(point, this.scaleAbout), factor), this.scaleAbout), this.rotateAbout)), this.rotateAbout));
  }
}

/**
 * Shake an object: it grows a little and swings from side to side, then is as it was.
 *
 * @example
 * stage.play(wiggle(warning));
 */
export function wiggle(mobject: Mobject, options: WiggleOptions = {}): Animation {
  return new Wiggle(mobject, options);
}

/** What {@link applyWave} accepts. */
export interface ApplyWaveOptions extends AnimationOptions {
  /** The way the wave pushes the points: up by default. */
  readonly direction?: Vec3;
  /** The height of the wave, in scene units: 0.2 by default. */
  readonly amplitude?: number;
  /** The shape of the rise of the wave: `smooth` by default. */
  readonly waveFunc?: RateFunction;
  /** The length of the wave, as a share of the width of the object: 1 by default. */
  readonly timeWidth?: number;
  /** The number of crests, each on the other side of the one before: 1 by default. */
  readonly ripples?: number;
}

class ApplyWave extends Animation {
  private readonly push: Vec3;
  private readonly rise: RateFunction;
  private readonly width: number;
  private readonly ripples: number;
  private left = 0;
  private right = 0;

  constructor(mobject: Mobject, options: ApplyWaveOptions) {
    super(mobject, { runTime: 2, ...options });
    this.push = scale(normalize(options.direction ?? UP, UP), options.amplitude ?? 0.2);
    this.rise = options.waveFunc ?? smooth;
    this.width = options.timeWidth ?? 1;
    this.ripples = options.ripples ?? 1;
    if (!(this.width > 0)) throw new Error(`A wave has a length: timeWidth is more than 0, and it is ${this.width}.`);
    if (!Number.isInteger(this.ripples) || this.ripples < 1) throw new Error(`A wave has 1 ripple or more, and ripples is ${this.ripples}.`);
  }

  override begin(): void {
    this.left = this.mobject.getLeft()[0];
    this.right = this.mobject.getRight()[0];
    super.begin();
  }

  /** The height of the wave, from -1 to 1, at a place along it from 0 to 1. */
  private wave(place: number): number {
    let t = 1 - place;
    if (t >= 1 || t <= 0) return 0;
    const phases = this.ripples * 2;
    const phase = Math.floor(t * phases);
    if (phase === 0) return this.rise(t * phases);
    if (phase === phases - 1) {
      // The last half crest falls back to rest, on the side its number gives it.
      t -= phase / phases;
      return (1 - this.rise(t * phases)) * (2 * (this.ripples % 2) - 1);
    }
    // Between two crests the wave goes from one side to the other in one move.
    const pair = Math.floor((phase - 1) / 2);
    t -= (2 * pair + 1) / phases;
    return (1 - 2 * this.rise(t * this.ripples)) * (1 - 2 * (pair % 2));
  }

  protected override interpolateSubmobject(member: Mobject, starting: Mobject, alpha: number): void {
    if (starting.points.length === 0) return;
    if (alpha <= 0 || alpha >= 1) {
      member.points = starting.points;
      return;
    }
    const upper = alpha * (1 + this.width);
    const lower = upper - this.width;
    const span = this.right - this.left;
    member.points = starting.points.map((point) => {
      const along = span > 1e-12 ? (point[0] - this.left) / span : 0.5;
      return add(point, scale(this.push, this.wave((along - lower) / this.width)));
    });
  }
}

/**
 * Send a wave through an object, from its left to its right: each point is pushed aside as
 * the wave passes and comes back.
 *
 * @example
 * stage.play(applyWave(title));
 * stage.play(applyWave(title, { direction: RIGHT, ripples: 3, amplitude: 0.1 }));
 *
 * @throws Error when `timeWidth` is not more than 0, or `ripples` is not a whole number of 1
 * or more.
 */
export function applyWave(mobject: Mobject, options: ApplyWaveOptions = {}): Animation {
  return new ApplyWave(mobject, options);
}

/** What {@link blink} accepts. A blink has no rate function: its rhythm is its times. */
export interface BlinkOptions {
  /** The time the object is seen in each blink, in seconds: 0.5 by default. */
  readonly timeOn?: number;
  /** The time the object is hidden in each blink, in seconds: 0.5 by default. */
  readonly timeOff?: number;
  /** The number of blinks: 1 by default. */
  readonly blinks?: number;
  /** Leave the object hidden, and off the stage, when the animation ends. */
  readonly hideAtEnd?: boolean;
}

class Blink extends Animation {
  private hiddenFamily: Mobject[] = [];
  /** The time the animation takes when nothing stretches it, in seconds. */
  private readonly natural: number;

  constructor(
    mobject: Mobject,
    private readonly timeOn: number,
    private readonly timeOff: number,
    private readonly blinks: number,
    private readonly hideAtEnd: boolean,
  ) {
    const natural = blinks * (timeOn + timeOff) + (hideAtEnd ? 0 : timeOn);
    super(mobject, { runTime: natural });
    this.natural = natural;
    this.remover = hideAtEnd;
    this.check();
  }

  /** Refuse a rhythm of more than three flashes a second, at the time the animation runs in. */
  private check(): void {
    const period = (this.timeOn + this.timeOff) * (this.runTime / this.natural);
    if (period * MAX_FLASHES_PER_SECOND < 1 - 1e-9) {
      throw new Error(
        `This blink would flash ${(1 / period).toFixed(1)} times a second, and nothing may flash more than ${MAX_FLASHES_PER_SECOND} times a second (WCAG 2.3.1): give a timeOn and a timeOff that add to a third of a second or more, and a run time that keeps them so.`,
      );
    }
  }

  override begin(): void {
    // The time of the animation may have been set by `play` since it was made.
    this.check();
    this.hiddenFamily = this.mobject.copy().clearUpdaters().fade(1).getFamily();
    super.begin();
  }

  override interpolate(alpha: number): void {
    const starting = this.starting;
    if (!starting) throw new Error("The animation has not begun: play it on a stage.");
    const time = clamp01(alpha) * this.natural;
    const cycle = this.timeOn + this.timeOff;
    const index = Math.floor(time / cycle + 1e-9);
    const hidden = index < this.blinks ? time - index * cycle >= this.timeOn - 1e-9 : this.hideAtEnd;
    const before = starting.getFamily();
    this.mobject.getFamily().forEach((member, at) => {
      member.interpolate(before[at] as Mobject, hidden ? (this.hiddenFamily[at] as Mobject) : (before[at] as Mobject), hidden ? 1 : 0);
    });
  }

  override cleanUp(stage: StageLike): void {
    super.cleanUp(stage);
    // Off the stage, the object is whole again, so that it can be brought back.
    if (this.remover && this.starting) this.mobject.become(this.starting);
  }
}

/**
 * Hide an object and show it again, a number of times. The rhythm is given by `timeOn` and
 * `timeOff`, and no rate function bends it, so that the limit of three flashes a second
 * holds whatever plays the animation.
 *
 * @example
 * stage.play(blink(cursor, { blinks: 3 }));
 *
 * @throws Error when the object would flash more than three times a second (WCAG 2.3.1),
 * when a time is negative or both are 0, or when `blinks` is not a whole number of 1 or more.
 */
export function blink(mobject: Mobject, options: BlinkOptions = {}): Animation {
  const timeOn = options.timeOn ?? 0.5;
  const timeOff = options.timeOff ?? 0.5;
  const blinks = options.blinks ?? 1;
  if (!(timeOn >= 0) || !(timeOff >= 0) || timeOn + timeOff <= 0) {
    throw new Error(`A blink takes time: timeOn and timeOff are 0 or more seconds and not both 0, and they are ${timeOn} and ${timeOff}.`);
  }
  if (!Number.isInteger(blinks) || blinks < 1) throw new Error(`An object blinks 1 time or more, and blinks is ${blinks}.`);
  return new Blink(mobject, timeOn, timeOff, blinks, options.hideAtEnd ?? false);
}

/** What {@link broadcast} accepts. */
export interface BroadcastOptions extends AnimationOptions {
  /** The point the copies grow from: the center of the object by default. */
  readonly focalPoint?: Vec3;
  /** The number of copies: 5 by default. */
  readonly nMobs?: number;
  /** The opacity a copy starts with: 1 by default. */
  readonly initialOpacity?: number;
  /** The opacity a copy ends with: 0 by default. */
  readonly finalOpacity?: number;
  /** The width a copy starts with, in scene units: 0 by default. */
  readonly initialWidth?: number;
}

class Broadcast extends Animation {
  private starts: Mobject[][] = [];
  private ends: Mobject[][] = [];

  constructor(
    copies: Group,
    private readonly options: BroadcastOptions,
  ) {
    super(copies, { runTime: 3, lagRatio: 0.2, ...options });
    this.introducer = true;
    this.remover = true;
  }

  override begin(): void {
    const copies = this.mobject.submobjects;
    const focal = this.options.focalPoint ?? this.mobject.getCenter();
    const width = this.options.initialWidth ?? 0;
    this.ends = copies.map((copy) =>
      copy
        .copy()
        .moveTo(focal)
        .setOpacity(this.options.finalOpacity ?? 0)
        .getFamily(),
    );
    this.starts = copies.map((copy) => {
      const start = copy.copy().moveTo(focal);
      const current = start.getWidth();
      start.scale(current > 1e-12 ? width / current : 0);
      return start.setOpacity(this.options.initialOpacity ?? 1).getFamily();
    });
    super.begin();
  }

  override interpolate(alpha: number): void {
    const copies = this.mobject.submobjects;
    const value = clamp01(alpha) * (1 + (copies.length - 1) * this.lagRatio);
    copies.forEach((copy, index) => {
      const progress = clamp01(value - index * this.lagRatio);
      const starts = this.starts[index] as Mobject[];
      const ends = this.ends[index] as Mobject[];
      copy.getFamily().forEach((member, at) => {
        // A copy that has not left the point yet is not drawn.
        if (progress <= 0) member.points = [];
        else member.interpolate(starts[at] as Mobject, ends[at] as Mobject, this.rateFunc(progress));
      });
    });
  }
}

/**
 * Copies of an object grow from a point one after the other and fade as they grow, as rings
 * around a signal. The object itself is only the model: the copies come to the stage and
 * leave it.
 *
 * @example
 * stage.play(broadcast(new Circle({ radius: 2, color: ACCENT }), { focalPoint: antenna.getCenter() }));
 *
 * @throws Error when `nMobs` is not a whole number of 1 or more.
 */
export function broadcast(mobject: Mobject, options: BroadcastOptions = {}): Animation {
  const count = options.nMobs ?? 5;
  if (!Number.isInteger(count) || count < 1) throw new Error(`A broadcast sends 1 copy or more, and nMobs is ${count}.`);
  return new Broadcast(new Group(...Array.from({ length: count }, () => mobject.copy().clearUpdaters())), options);
}
