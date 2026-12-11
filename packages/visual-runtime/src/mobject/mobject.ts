// The object of a timeline: a tree of things with points, as Manim's Mobject. An object is
// changed by its methods, which return it so that calls chain: `square.shift(UP).scale(2)`.
// Every field holds a value that is replaced, never changed in place, which is what lets a
// timeline keep the state of every object at each step by keeping its fields.
import type { AnimationBuilder } from "../animation/animation.ts";
import { currentRecording, register } from "../environment.ts";
import type { Mark, Projection } from "../marks.ts";
import { type Points, boundingBox, interpolatePoints } from "../math/bezier.ts";
import {
  DOWN,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  LEFT,
  MED_LARGE_BUFF,
  MED_SMALL_BUFF,
  type Matrix3,
  ORIGIN,
  OUT,
  RIGHT,
  UP,
  type Vec3,
  add,
  apply,
  rotationMatrix,
  scale as scaleVec,
  sub,
} from "../math/vec.ts";
import type { Paint } from "../paint.ts";

/** The time an updater is called with, in seconds. */
export interface Clock {
  /** The time of the timeline. */
  readonly time: number;
  /** The time since the updater was added to its object. */
  readonly elapsed: number;
}

/**
 * A function that sets an object from the state of others at each frame. It must set, not
 * add: the object is put back to its recorded state before every call, so `m.moveTo(...)`
 * follows something, and `m.shift(...)` moves it once.
 */
export type Updater<T> = (mobject: T, clock: Clock) => void;

interface UpdaterEntry {
  readonly run: Updater<never>;
  readonly since: number;
}

/** How the points of an object travel during a transformation: straight, or along an arc. */
export type PathFunction = (from: Points, to: Points, alpha: number) => Points;

/** Where an object is scaled, stretched or turned about. */
export interface AboutOptions {
  /** A point that stays in place. */
  readonly aboutPoint?: Vec3;
  /** A side or a corner of the object that stays in place, as a direction. */
  readonly aboutEdge?: Vec3;
}

/** The fields of an object that are not its look: `become` leaves them alone. */
const IDENTITY_FIELDS = new Set(["submobjects", "updaters", "updatingSuspended", "name", "saved", "target"]);

/** The state of an object at one moment: its fields, as they were. */
export type Frozen = Readonly<Record<string, unknown>>;

/** What `mobject.animate` builds: set by the module of the animations. */
let animateFactory: ((mobject: Mobject) => unknown) | null = null;

/** Give the object the builder behind `animate`. Called once by the animations. */
export function setAnimateFactory(factory: (mobject: Mobject) => unknown): void {
  animateFactory = factory;
}

/**
 * The methods of an object as steps of one animation, and the animation itself: what
 * `mobject.animate` gives.
 */
export type Animate<T> = {
  [K in keyof T]: T[K] extends (...args: infer A) => unknown ? (...args: A) => Animate<T> : never;
} & AnimationBuilder;

/**
 * An object of a timeline. It has points, objects inside it, and updaters. A shape is a
 * {@link VMobject}; a `Mobject` alone is a group of anything.
 *
 * @example
 * const pair = new Mobject().add(new Circle(), new Square());
 * pair.arrange(RIGHT).toEdge(UP);
 */
export class Mobject {
  /** The points of the object, in scene units. Replaced, never changed in place. */
  points: Points = [];
  /** The objects inside this one, drawn after it. */
  submobjects: readonly Mobject[] = [];
  /** Objects with a greater index are drawn over the others. */
  zIndex = 0;
  /** A name that keeps the key of the object stable in the frames, or null. */
  name: string | null = null;
  /** Numbers the object carries and that an animation can interpolate. */
  values: Readonly<Record<string, number>> = {};
  /** True for an object that the camera does not move: a title over a solid scene. */
  fixedInFrame = false;
  /** The copy made by `saveState`, which `restore` returns to. */
  saved: Mobject | null = null;
  /** The copy made by `generateTarget`, which `moveToTarget` animates to. */
  target: Mobject | null = null;
  /** The updaters of the object, run at every frame while it is on the stage. */
  updaters: readonly UpdaterEntry[] = [];
  /** True while an animation holds the object, so its updaters wait. */
  updatingSuspended = false;

  constructor() {
    register(this);
  }

  // ----- The family -----

  /** Put objects inside this one. An object already inside is not added twice. */
  add(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      if (mobject === (this as Mobject)) throw new Error("An object cannot be added to itself.");
    }
    const fresh = mobjects.filter((mobject, at) => !this.submobjects.includes(mobject) && mobjects.indexOf(mobject) === at);
    this.submobjects = [...this.submobjects, ...fresh];
    return this;
  }

  /** Put objects inside this one, behind the ones already there. */
  addToBack(...mobjects: Mobject[]): this {
    const rest = this.submobjects.filter((mobject) => !mobjects.includes(mobject));
    this.submobjects = [...mobjects, ...rest];
    return this;
  }

  /** Take objects out of this one. */
  remove(...mobjects: Mobject[]): this {
    this.submobjects = this.submobjects.filter((mobject) => !mobjects.includes(mobject));
    return this;
  }

  /** This object and every object inside it, at any depth, parents first. */
  getFamily(): Mobject[] {
    const family: Mobject[] = [this];
    for (const mobject of this.submobjects) family.push(...mobject.getFamily());
    return family;
  }

  /** The members of the family that have points of their own. */
  familyWithPoints(): Mobject[] {
    return this.getFamily().filter((mobject) => mobject.points.length > 0);
  }

  /**
   * A copy of the object and of everything inside it. A field that refers to a member of the
   * family refers to the copy of that member.
   */
  copy(): this {
    const copies = new Map<Mobject, Mobject>();
    const clone = (mobject: Mobject): Mobject => {
      const made = Object.create(Object.getPrototypeOf(mobject) as object) as Mobject;
      Object.assign(made, mobject);
      copies.set(mobject, made);
      made.submobjects = mobject.submobjects.map(clone);
      register(made);
      return made;
    };
    const result = clone(this);
    const remap = (value: unknown): unknown => {
      if (value instanceof Mobject) return copies.get(value) ?? value;
      if (Array.isArray(value) && value.some((item) => item instanceof Mobject && copies.has(item))) {
        return value.map((item: unknown) => remap(item));
      }
      return value;
    };
    for (const made of copies.values()) {
      const fields = made as unknown as Record<string, unknown>;
      for (const key of Object.keys(fields)) {
        if (key === "submobjects" || key === "saved" || key === "target") continue;
        fields[key] = remap(fields[key]);
      }
    }
    return result as this;
  }

  // ----- The state, for the timeline -----

  /** The state of this object alone, as its fields are now. */
  freeze(): Frozen {
    return { ...(this as unknown as Record<string, unknown>) };
  }

  /** True when the object is as it was when a state was frozen. */
  matches(state: Frozen): boolean {
    const fields = this as unknown as Record<string, unknown>;
    const keys = Object.keys(fields);
    if (keys.length !== Object.keys(state).length) return false;
    for (const key of keys) {
      if (fields[key] !== state[key]) return false;
    }
    return true;
  }

  /** Put the object back to a frozen state. */
  thaw(state: Frozen): void {
    const fields = this as unknown as Record<string, unknown>;
    for (const key of Object.keys(fields)) {
      if (!(key in state)) delete fields[key];
    }
    Object.assign(this, state);
  }

  /**
   * Take the points and the look of another object, and of what is inside it. The object
   * stays itself: its name, its updaters and its place on the stage do not change.
   */
  become(other: Mobject): this {
    const mine = this as unknown as Record<string, unknown>;
    const theirs = other as unknown as Record<string, unknown>;
    for (const key of Object.keys(theirs)) {
      if (IDENTITY_FIELDS.has(key)) continue;
      const value = theirs[key];
      if (value instanceof Mobject || (Array.isArray(value) && value.some((item) => item instanceof Mobject))) continue;
      mine[key] = value;
    }
    if (this.submobjects.length === other.submobjects.length) {
      this.submobjects.forEach((mobject, at) => mobject.become(other.submobjects[at] as Mobject));
    } else {
      this.submobjects = other.submobjects.map((mobject) => mobject.copy());
    }
    return this;
  }

  /** Keep a copy of the object as it is now, for `restore`. */
  saveState(): this {
    this.saved = this.copy();
    return this;
  }

  /**
   * Return to the state kept by `saveState`.
   *
   * @throws Error when no state was saved.
   */
  restore(): this {
    if (!this.saved) throw new Error("The object has no saved state: call saveState first.");
    return this.become(this.saved);
  }

  /** Make the copy that `moveToTarget` animates to, and return it to be changed. */
  generateTarget(): this {
    this.target = this.copy();
    return this.target as this;
  }

  // ----- Numbers an animation interpolates -----

  /** A number the object carries, or 0 when it has none of that name. */
  getValue(name = "value"): number {
    return this.values[name] ?? 0;
  }

  /** Set a number the object carries. */
  setValue(value: number, name = "value"): this {
    this.values = { ...this.values, [name]: value };
    return this;
  }

  // ----- Updaters -----

  /**
   * Add a function that sets the object at every frame while it is on the stage.
   *
   * @example
   * label.addUpdater((m) => m.nextTo(dot, UP));
   */
  addUpdater(updater: Updater<this>): this {
    const since = currentRecording()?.time ?? 0;
    this.updaters = [...this.updaters, { run: updater as Updater<never>, since }];
    return this;
  }

  /** Remove an updater that was added. */
  removeUpdater(updater: Updater<this>): this {
    this.updaters = this.updaters.filter((entry) => entry.run !== updater);
    return this;
  }

  /** Remove every updater of the object and of what is inside it. */
  clearUpdaters(): this {
    for (const mobject of this.getFamily()) mobject.updaters = [];
    return this;
  }

  /** Make the updaters of the object and of what is inside it wait. */
  suspendUpdating(): this {
    for (const mobject of this.getFamily()) mobject.updatingSuspended = true;
    return this;
  }

  /** Let the updaters run again. */
  resumeUpdating(): this {
    for (const mobject of this.getFamily()) mobject.updatingSuspended = false;
    return this;
  }

  /** Run the updaters of the object and of what is inside it, at a time in seconds. */
  update(time: number): this {
    if (!this.updatingSuspended) {
      for (const entry of this.updaters) {
        (entry.run as Updater<Mobject>)(this, { time, elapsed: time - entry.since });
      }
    }
    for (const mobject of this.submobjects) mobject.update(time);
    return this;
  }

  // ----- The box around the object -----

  /** The least and the greatest coordinates of the family, or the origin for no points. */
  getBoundingBox(): { min: Vec3; max: Vec3 } {
    let min: Vec3 | null = null;
    let max: Vec3 | null = null;
    for (const mobject of this.getFamily()) {
      const box = boundingBox(mobject.points);
      if (!box) continue;
      min = min ? [Math.min(min[0], box.min[0]), Math.min(min[1], box.min[1]), Math.min(min[2], box.min[2])] : box.min;
      max = max ? [Math.max(max[0], box.max[0]), Math.max(max[1], box.max[1]), Math.max(max[2], box.max[2])] : box.max;
    }
    return { min: min ?? ORIGIN, max: max ?? ORIGIN };
  }

  /**
   * A point of the box around the object: its center for `ORIGIN`, the middle of a side for
   * `UP` or `LEFT`, a corner for `UR`.
   */
  getCriticalPoint(direction: Vec3): Vec3 {
    const { min, max } = this.getBoundingBox();
    const pick = (at: 0 | 1 | 2): number => (direction[at] < 0 ? min[at] : direction[at] > 0 ? max[at] : (min[at] + max[at]) / 2);
    return [pick(0), pick(1), pick(2)];
  }

  /** The center of the box around the object. */
  getCenter(): Vec3 {
    return this.getCriticalPoint(ORIGIN);
  }

  /** The middle of the top side. */
  getTop(): Vec3 {
    return this.getCriticalPoint(UP);
  }

  /** The middle of the bottom side. */
  getBottom(): Vec3 {
    return this.getCriticalPoint(DOWN);
  }

  /** The middle of the left side. */
  getLeft(): Vec3 {
    return this.getCriticalPoint(LEFT);
  }

  /** The middle of the right side. */
  getRight(): Vec3 {
    return this.getCriticalPoint(RIGHT);
  }

  /** A corner of the box, as `UR` or `DL`. */
  getCorner(direction: Vec3): Vec3 {
    return this.getCriticalPoint(direction);
  }

  /** The width of the box, in scene units. */
  getWidth(): number {
    const { min, max } = this.getBoundingBox();
    return max[0] - min[0];
  }

  /** The height of the box, in scene units. */
  getHeight(): number {
    const { min, max } = this.getBoundingBox();
    return max[1] - min[1];
  }

  /** The depth of the box, in scene units. */
  getDepth(): number {
    const { min, max } = this.getBoundingBox();
    return max[2] - min[2];
  }

  /** The x of the center. */
  getX(): number {
    return this.getCenter()[0];
  }

  /** The y of the center. */
  getY(): number {
    return this.getCenter()[1];
  }

  /** The z of the center. */
  getZ(): number {
    return this.getCenter()[2];
  }

  /** The first point of the object, or its center when it has none. */
  getStart(): Vec3 {
    return this.points[0] ?? this.getCenter();
  }

  /** The last point of the object, or its center when it has none. */
  getEnd(): Vec3 {
    return this.points.at(-1) ?? this.getCenter();
  }

  // ----- Moving and shaping -----

  /** Replace every point of the family by a function of it. */
  applyFunction(change: (point: Vec3) => Vec3): this {
    for (const mobject of this.getFamily()) {
      if (mobject.points.length > 0) mobject.points = mobject.points.map(change);
    }
    return this;
  }

  /** Move by one or more vectors: `shift(UP, RIGHT)`. */
  shift(...vectors: Vec3[]): this {
    const by = add(...vectors);
    return this.applyFunction((point) => add(point, by));
  }

  private about(options: AboutOptions): Vec3 {
    return options.aboutPoint ?? this.getCriticalPoint(options.aboutEdge ?? ORIGIN);
  }

  /** Make larger or smaller by a factor, about the center unless told otherwise. */
  scale(factor: number, options: AboutOptions = {}): this {
    const about = this.about(options);
    return this.applyFunction((point) => add(scaleVec(sub(point, about), factor), about));
  }

  /** Turn by an angle in radians, counterclockwise, about an axis through the center. */
  rotate(angle: number, options: AboutOptions & { readonly axis?: Vec3 } = {}): this {
    const about = this.about(options);
    const matrix = rotationMatrix(angle, options.axis ?? OUT);
    return this.applyFunction((point) => add(apply(matrix, sub(point, about)), about));
  }

  /** Mirror about an axis through the center: `flip()` swaps left and right. */
  flip(axis: Vec3 = UP, options: AboutOptions = {}): this {
    return this.rotate(Math.PI, { ...options, axis });
  }

  /** Stretch along one dimension: 0 for x, 1 for y, 2 for z. */
  stretch(factor: number, dimension: 0 | 1 | 2, options: AboutOptions = {}): this {
    const about = this.about(options);
    return this.applyFunction((point) => {
      const moved = [point[0], point[1], point[2]] as [number, number, number];
      moved[dimension] = (moved[dimension] - about[dimension]) * factor + about[dimension];
      return moved;
    });
  }

  /** Apply a matrix to every point, about the origin unless told otherwise. */
  applyMatrix(matrix: Matrix3, options: { readonly aboutPoint?: Vec3 } = {}): this {
    const about = options.aboutPoint ?? ORIGIN;
    return this.applyFunction((point) => add(apply(matrix, sub(point, about)), about));
  }

  /** Apply a function of the complex plane, where a point is `[real, imaginary]`. */
  applyComplexFunction(change: (z: readonly [number, number]) => readonly [number, number]): this {
    return this.applyFunction((point) => {
      const [re, im] = change([point[0], point[1]]);
      return [re, im, point[2]];
    });
  }

  /** Put the center, or a side, at a point or at the same point of another object. */
  moveTo(target: Vec3 | Mobject, alignedEdge: Vec3 = ORIGIN): this {
    const to = target instanceof Mobject ? target.getCriticalPoint(alignedEdge) : target;
    return this.shift(sub(to, this.getCriticalPoint(alignedEdge)));
  }

  /** Put the center at the center of the scene. */
  center(): this {
    return this.shift(scaleVec(this.getCenter(), -1));
  }

  /**
   * Put the object beside another object or a point, with a gap between them.
   *
   * @example
   * label.nextTo(circle, UP, { buff: 0.1 });
   */
  nextTo(target: Vec3 | Mobject, direction: Vec3 = RIGHT, options: { readonly buff?: number; readonly alignedEdge?: Vec3 } = {}): this {
    const buff = options.buff ?? MED_SMALL_BUFF;
    const aligned = options.alignedEdge ?? ORIGIN;
    const to = target instanceof Mobject ? target.getCriticalPoint(add(aligned, direction)) : target;
    const from = this.getCriticalPoint(sub(aligned, direction));
    return this.shift(add(sub(to, from), scaleVec(direction, buff)));
  }

  /** Line up one side with the same side of another object or with a point. */
  alignTo(target: Vec3 | Mobject, direction: Vec3 = ORIGIN): this {
    const to = target instanceof Mobject ? target.getCriticalPoint(direction) : target;
    const from = this.getCriticalPoint(direction);
    const by: [number, number, number] = [0, 0, 0];
    for (const at of [0, 1, 2] as const) {
      if (direction[at] !== 0) by[at] = to[at] - from[at];
    }
    return this.shift(by);
  }

  /** Move to a side of the frame, keeping a gap. */
  toEdge(edge: Vec3 = LEFT, buff = MED_LARGE_BUFF): this {
    const target: Vec3 = [(edge[0] * FRAME_WIDTH) / 2, (edge[1] * FRAME_HEIGHT) / 2, 0];
    const from = this.getCriticalPoint(edge);
    const by: [number, number, number] = [0, 0, 0];
    for (const at of [0, 1] as const) {
      if (edge[at] !== 0) by[at] = target[at] - from[at] - Math.sign(edge[at]) * buff;
    }
    return this.shift(by);
  }

  /** Move to a corner of the frame, keeping a gap. */
  toCorner(corner: Vec3 = [-1, -1, 0], buff = MED_LARGE_BUFF): this {
    return this.toEdge(corner, buff);
  }

  /** Set the x of the center. */
  setX(x: number): this {
    return this.shift([x - this.getX(), 0, 0]);
  }

  /** Set the y of the center. */
  setY(y: number): this {
    return this.shift([0, y - this.getY(), 0]);
  }

  /** Set the z of the center. */
  setZ(z: number): this {
    return this.shift([0, 0, z - this.getZ()]);
  }

  /** Scale to a width, keeping the proportions, or stretch to it with `stretch: true`. */
  setWidth(width: number, options: { readonly stretch?: boolean } & AboutOptions = {}): this {
    const current = this.getWidth();
    if (current === 0) return this;
    return options.stretch ? this.stretch(width / current, 0, options) : this.scale(width / current, options);
  }

  /** Scale to a height, keeping the proportions, or stretch to it with `stretch: true`. */
  setHeight(height: number, options: { readonly stretch?: boolean } & AboutOptions = {}): this {
    const current = this.getHeight();
    if (current === 0) return this;
    return options.stretch ? this.stretch(height / current, 1, options) : this.scale(height / current, options);
  }

  /** Take the width of another object, keeping the proportions. */
  matchWidth(other: Mobject): this {
    return this.setWidth(other.getWidth());
  }

  /** Take the height of another object, keeping the proportions. */
  matchHeight(other: Mobject): this {
    return this.setHeight(other.getHeight());
  }

  /**
   * Put the objects inside this one in a row or a column, each beside the one before.
   *
   * @example
   * new VGroup(a, b, c).arrange(DOWN, { buff: 0.5 });
   */
  arrange(direction: Vec3 = RIGHT, options: { readonly buff?: number; readonly alignedEdge?: Vec3; readonly center?: boolean } = {}): this {
    const place = this.getCenter();
    this.submobjects.forEach((mobject, at) => {
      const previous = this.submobjects[at - 1];
      if (previous) mobject.nextTo(previous, direction, options);
    });
    if (options.center ?? true) this.moveTo(place);
    return this;
  }

  /**
   * Put the objects inside this one in a grid, row by row, with cells of the size of the
   * largest object.
   */
  arrangeInGrid(options: { readonly rows?: number; readonly cols?: number; readonly buff?: number } = {}): this {
    const count = this.submobjects.length;
    if (count === 0) return this;
    const cols = options.cols ?? (options.rows ? Math.ceil(count / options.rows) : Math.ceil(Math.sqrt(count)));
    const buff = options.buff ?? MED_SMALL_BUFF;
    const cellWidth = Math.max(...this.submobjects.map((mobject) => mobject.getWidth())) + buff;
    const cellHeight = Math.max(...this.submobjects.map((mobject) => mobject.getHeight())) + buff;
    const place = this.getCenter();
    this.submobjects.forEach((mobject, at) => {
      mobject.moveTo([(at % cols) * cellWidth, -Math.floor(at / cols) * cellHeight, 0]);
    });
    return this.moveTo(place);
  }

  /** Draw the object over the objects with a lesser index. */
  setZIndex(zIndex: number): this {
    for (const mobject of this.getFamily()) mobject.zIndex = zIndex;
    return this;
  }

  /** Keep the object where it is on the screen when the camera moves. */
  fixInFrame(fixed = true): this {
    for (const mobject of this.getFamily()) mobject.fixedInFrame = fixed;
    return this;
  }

  // ----- The look -----

  /** Set the color of the family: of the stroke, and of the fill of what is filled. */
  setColor(paint: Paint): this {
    for (const mobject of this.getFamily()) mobject.applyColor(paint);
    return this;
  }

  /** Set the opacity of the family, from 0 to 1. */
  setOpacity(opacity: number): this {
    for (const mobject of this.getFamily()) mobject.applyOpacity(opacity);
    return this;
  }

  /** Make the family fainter: `fade(1)` hides it, `fade(0.5)` halves its opacity. */
  fade(darkness = 0.5): this {
    for (const mobject of this.getFamily()) mobject.applyFade(darkness);
    return this;
  }

  /** Set the color of this object alone. A group has none. */
  protected applyColor(_paint: Paint): void {}

  /** Set the opacity of this object alone. A group has none. */
  protected applyOpacity(_opacity: number): void {}

  /** Multiply the opacity of this object alone by `1 - darkness`. A group has none. */
  protected applyFade(_darkness: number): void {}

  // ----- Turning into another object -----

  /**
   * Set this object, without what is inside it, to the state at `alpha` between two others
   * of the same shape, as `alignData` leaves them.
   */
  interpolate(from: Mobject, to: Mobject, alpha: number, path?: PathFunction): this {
    this.points = path ? path(from.points, to.points, alpha) : interpolatePoints(from.points, to.points, alpha);
    const names = new Set([...Object.keys(from.values), ...Object.keys(to.values)]);
    if (names.size > 0) {
      const values: Record<string, number> = {};
      for (const name of names) {
        const a = from.values[name] ?? to.values[name] ?? 0;
        const b = to.values[name] ?? a;
        values[name] = a + (b - a) * alpha;
      }
      this.values = values;
    }
    this.interpolateLook(from, to, alpha);
    return this;
  }

  /** Set the look of this object alone between the looks of two others. A group has none. */
  protected interpolateLook(_from: Mobject, _to: Mobject, _alpha: number): void {}

  /**
   * Give this object and another the same tree and the same number of points in each
   * member, so that one can be interpolated into the other. Both may change.
   */
  alignData(other: Mobject): this {
    this.alignSubmobjects(other);
    const mine = this.getFamily();
    const theirs = other.getFamily();
    mine.forEach((mobject, at) => mobject.alignPoints(theirs[at] as Mobject));
    return this;
  }

  /** Give this object alone and another the same number of points. */
  alignPoints(other: Mobject): void {
    const pad = (points: Points, count: number, fallback: Vec3): Points =>
      points.length >= count ? points : [...points, ...new Array<Vec3>(count - points.length).fill(points.at(-1) ?? fallback)];
    const count = Math.max(this.points.length, other.points.length);
    if (count === 0) return;
    const mine = this.points;
    this.points = pad(mine, count, other.points[0] ?? ORIGIN);
    other.points = pad(other.points, count, mine[0] ?? ORIGIN);
  }

  private alignSubmobjects(other: Mobject): void {
    const mine = this.submobjects.length;
    const theirs = other.submobjects.length;
    if (mine === 0 && theirs > 0 && this.points.length > 0) this.pushSelfIntoSubmobjects();
    if (theirs === 0 && mine > 0 && other.points.length > 0) other.pushSelfIntoSubmobjects();
    const wanted = Math.max(this.submobjects.length, other.submobjects.length);
    this.addMoreSubmobjects(wanted, other);
    other.addMoreSubmobjects(wanted, this);
    this.submobjects.forEach((mobject, at) => mobject.alignSubmobjects(other.submobjects[at] as Mobject));
  }

  /** Make a copy of this object its only inner object, and leave it with no points. */
  private pushSelfIntoSubmobjects(): void {
    const inner = this.copy();
    inner.submobjects = [];
    inner.updaters = [];
    this.points = [];
    this.submobjects = [inner];
  }

  /** Repeat inner objects, as invisible copies, until there are as many as wanted. */
  private addMoreSubmobjects(wanted: number, other: Mobject): void {
    const have = this.submobjects.length;
    if (have >= wanted) return;
    if (have === 0) {
      // Nothing to repeat: start each missing object as a point at this object's center.
      const center = this.getCenter();
      this.submobjects = other.submobjects.slice(0, wanted).map((model) => model.copy().collapseTo(center).fade(1));
      return;
    }
    const result: Mobject[] = [];
    for (let at = 0; at < have; at += 1) {
      const original = this.submobjects[at] as Mobject;
      result.push(original);
      // Spread the copies evenly over the objects that exist.
      const copies = Math.floor(((at + 1) * wanted) / have) - Math.floor((at * wanted) / have) - 1;
      for (let made = 0; made < copies; made += 1) result.push(original.copy().fade(1));
    }
    this.submobjects = result;
  }

  /** Put every point of the family at one point. */
  private collapseTo(point: Vec3): this {
    return this.applyFunction(() => point);
  }

  // ----- Drawing -----

  /** The mark that draws this object alone, or null for an object that draws nothing. */
  toMark(_projection: Projection, _key: string): Mark | null {
    return null;
  }

  /** The depth of the object toward the viewer, which orders a solid scene. */
  depth(projection: Projection): number {
    return projection.project(this.getCenter())[2];
  }

  // ----- Animating -----

  /**
   * The methods of the object as one animation from its state now to its state after them.
   *
   * @example
   * stage.play(square.animate.shift(RIGHT).rotate(PI / 4));
   */
  get animate(): Animate<this> {
    if (!animateFactory) throw new Error("animate works while a timeline is recorded: use it inside record, or use animateWith.");
    return animateFactory(this) as Animate<this>;
  }
}

/**
 * A group of objects of any kind, moved and animated together.
 *
 * @example
 * const row = new Group(image, caption).arrange(DOWN);
 */
export class Group extends Mobject {
  constructor(...mobjects: Mobject[]) {
    super();
    this.add(...mobjects);
  }
}
