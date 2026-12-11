// The stage and the timeline. A stage is what a recording writes on: objects are put on it,
// `play` runs animations and `wait` lets time pass, as a scene of Manim. Each `play` and
// each `wait` is recorded as a step that keeps the state of every object when it starts.
// The timeline that results gives the frame at any time by putting the objects back to the
// state of the step and applying its animations at that time: nothing before is replayed.
import { Animation, type AnimationBuilder, clamp01, toAnimation } from "../animation/animation.ts";
import { animateBuilder } from "../animation/transform.ts";
import { type Recording, type TexRenderer, type TextMeasure, estimateText, withRecording } from "../environment.ts";
import type { Frame } from "../frame.ts";
import type { Mark } from "../marks.ts";
import type { RateFunction } from "../math/rate.ts";
import { type Frozen, type Mobject, setAnimateFactory } from "../mobject/mobject.ts";
import type { Paint } from "../paint.ts";
import { CameraFrame, VIEW_HEIGHT, VIEW_WIDTH, flatProjection } from "./camera.ts";

/** What `play` accepts after its animations. */
export interface PlayOptions {
  /** A time for every animation of the call, in seconds. */
  readonly runTime?: number;
  /** A rate function for every animation of the call. */
  readonly rateFunc?: RateFunction;
  /** Words shown and read while the step plays. */
  readonly caption?: string;
}

/** The state of everything at the start of a step. */
interface Snapshot {
  readonly order: readonly Mobject[];
  readonly states: ReadonlyMap<Mobject, Frozen>;
  readonly background: Paint | null;
}

/** One `play` or one `wait` of a recording. */
export interface Step {
  /** When the step starts, in milliseconds. */
  readonly startMs: number;
  /** How long it lasts, in milliseconds. */
  readonly durationMs: number;
  /** The number of animations it plays: 0 for a wait. */
  readonly animations: number;
}

interface RecordedStep extends Step {
  readonly snapshot: Snapshot;
  readonly playing: readonly Animation[];
}

/** A named part of a timeline, which a viewer can jump to. */
export interface Section {
  readonly name: string;
  readonly startMs: number;
}

/** Words shown and read during a part of a timeline. */
export interface Caption {
  readonly text: string;
  readonly startMs: number;
  readonly endMs: number;
}

/**
 * An object whose look at a time depends on what happened before that time, such as the
 * path a moving point has left behind. A frame is made from the state of one step alone,
 * so such an object is given its past once, when the recording ends: the stage shows it
 * every moment of the timeline in order, and the object keeps what it needs.
 */
export interface Traced {
  /**
   * Keep what the object needs from the whole timeline.
   *
   * @param visit Puts every object in its state at a time, in milliseconds, and says
   * whether this object is on the stage then.
   * @param durationMs How long the timeline lasts.
   */
  trace(visit: (timeMs: number) => boolean, durationMs: number): void;
}

/** What a recording may be given. */
export interface RecordOptions {
  /**
   * How the width of a text is measured. Without it the width is estimated from the
   * characters, the same on every machine; a page gives a measure made with a canvas.
   */
  readonly measureText?: TextMeasure;
  /**
   * What typesets TeX for `MathTex` and `Tex`. Without it a formula is an error; braces,
   * matrices and tables of native text need none.
   */
  readonly tex?: TexRenderer;
}

/** What `frameAt` may be given. */
export interface TimelineFrameOptions {
  /**
   * Show no motion: each step that animates is shown as it ends, and a step that waits as
   * it starts, so the frame changes only between steps.
   */
  readonly reducedMotion?: boolean;
}

/**
 * Where a recording puts its objects and plays its animations.
 *
 * @example
 * const timeline = record((stage) => {
 *   const circle = new Circle({ color: BLUE });
 *   stage.play(create(circle));
 *   stage.play(circle.animate.shift(RIGHT));
 *   stage.wait(0.5);
 * });
 */
export class Stage {
  /** The camera, whose frame is moved and scaled to pan and zoom. */
  readonly camera: CameraFrame;
  /** The paint of the canvas, or null for the canvas of the theme. */
  background: Paint | null = null;
  private order: Mobject[] = [];
  private readonly keys = new Map<Mobject, string>();
  private readonly names = new Set<string>();
  private counter = 0;
  private readonly steps: RecordedStep[] = [];
  private readonly sections: Section[] = [];
  private readonly captions: Caption[] = [];
  private readonly last = new Map<Mobject, Frozen>();

  constructor(private readonly recording: Recording) {
    this.camera = new CameraFrame();
  }

  /** The time of the recording, in seconds. */
  get time(): number {
    return this.recording.time;
  }

  /** The objects on the stage, in the order they are drawn. */
  get mobjects(): readonly Mobject[] {
    return this.order;
  }

  /**
   * Put objects on the stage, over the ones already there. An object already on the stage,
   * alone or inside another, stays where it is.
   *
   * @throws Error when two objects on the stage have the same name.
   */
  add(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      if (this.order.some((root) => root === mobject || root.getFamily().includes(mobject))) continue;
      // An object that holds ones already on the stage takes them in.
      const family = new Set(mobject.getFamily());
      this.order = this.order.filter((root) => !family.has(root));
      this.order.push(mobject);
      this.keyOf(mobject);
    }
    return this;
  }

  private keyOf(mobject: Mobject): string {
    const known = this.keys.get(mobject);
    if (known !== undefined) return known;
    let key: string;
    if (mobject.name !== null) {
      if (this.names.has(mobject.name)) throw new Error(`Two objects on the stage are named "${mobject.name}": a name is the key of one object.`);
      key = mobject.name;
    } else {
      key = `m${this.counter}`;
      this.counter += 1;
    }
    this.names.add(key);
    this.keys.set(mobject, key);
    return key;
  }

  /**
   * Take objects off the stage. An object inside a group leaves, and the rest of the group
   * stays.
   */
  remove(...mobjects: Mobject[]): this {
    for (const mobject of mobjects) {
      const next: Mobject[] = [];
      for (const root of this.order) {
        if (root === mobject) continue;
        if (!root.getFamily().includes(mobject)) {
          next.push(root);
          continue;
        }
        next.push(...this.without(root, mobject, this.keyOf(root)));
      }
      this.order = next;
    }
    return this;
  }

  /** The parts of an object that are left when one of its members leaves. */
  private without(root: Mobject, leaving: Mobject, key: string): Mobject[] {
    if (root === leaving) return [];
    if (!root.getFamily().includes(leaving)) {
      if (!this.keys.has(root)) this.keys.set(root, key);
      return [root];
    }
    return root.submobjects.flatMap((inner, at) => this.without(inner, leaving, `${key}/${at}`));
  }

  /** Take everything off the stage. */
  clear(): this {
    this.order = [];
    return this;
  }

  /** Draw objects over everything else. */
  bringToFront(...mobjects: Mobject[]): this {
    this.add(...mobjects);
    this.order = [...this.order.filter((root) => !mobjects.includes(root)), ...mobjects.filter((mobject) => this.order.includes(mobject))];
    return this;
  }

  /** Draw objects under everything else. */
  sendToBack(...mobjects: Mobject[]): this {
    this.add(...mobjects);
    this.order = [...mobjects.filter((mobject) => this.order.includes(mobject)), ...this.order.filter((root) => !mobjects.includes(root))];
    return this;
  }

  private snapshot(): Snapshot {
    const states = new Map<Mobject, Frozen>();
    for (const mobject of this.recording.universe) {
      const before = this.last.get(mobject);
      const state = before && mobject.matches(before) ? before : mobject.freeze();
      this.last.set(mobject, state);
      states.set(mobject, state);
    }
    return { order: [...this.order], states, background: this.background };
  }

  private push(durationSeconds: number, playing: readonly Animation[], caption: string | undefined): void {
    const startMs = this.recording.time * 1000;
    const durationMs = durationSeconds * 1000;
    this.steps.push({ startMs, durationMs, animations: playing.length, snapshot: this.snapshot(), playing });
    if (caption !== undefined && caption !== "") this.captions.push({ text: caption, startMs, endMs: startMs + durationMs });
  }

  /**
   * Play animations together, and move the time by the longest of them.
   *
   * @example
   * stage.play(create(circle), fadeIn(label), { runTime: 2 });
   *
   * @throws Error when no animation is given.
   */
  play(...given: ReadonlyArray<Animation | AnimationBuilder | PlayOptions>): this {
    const options = given.filter((item): item is PlayOptions => !(item instanceof Animation) && (item as Partial<AnimationBuilder>).isAnimateBuilder !== true);
    const animations = given.filter((item) => !options.includes(item as PlayOptions)).map((item) => toAnimation(item));
    if (animations.length === 0) throw new Error("play needs an animation: use wait to let time pass.");
    const all: PlayOptions = Object.assign({}, ...options);
    for (const animation of animations) {
      if (all.runTime !== undefined) animation.runTime = all.runTime;
      if (all.rateFunc !== undefined) animation.rateFunc = all.rateFunc;
    }
    for (const animation of animations) animation.setup(this);
    for (const animation of animations) animation.begin();
    const duration = Math.max(...animations.map((animation) => animation.runTime));
    this.push(duration, animations, all.caption);
    for (const animation of animations) animation.finish();
    for (const animation of animations) animation.cleanUp(this);
    this.recording.time += duration;
    this.update();
    return this;
  }

  /**
   * Let time pass, one second by default. Updaters keep running.
   *
   * @throws Error when the time is negative.
   */
  wait(seconds = 1, options: { readonly caption?: string } = {}): this {
    if (seconds < 0) throw new Error("wait takes a time of 0 or more seconds.");
    // The words of the step before stay while nothing new is said: a viewer reads them
    // during the pause that follows what they describe.
    const startMs = this.recording.time * 1000;
    const before = this.captions.at(-1);
    if (options.caption === undefined && before && before.endMs === startMs) {
      this.captions[this.captions.length - 1] = { ...before, endMs: startMs + seconds * 1000 };
    }
    this.push(seconds, [], options.caption);
    this.recording.time += seconds;
    this.update();
    return this;
  }

  private update(): void {
    this.camera.update(this.recording.time);
    for (const mobject of this.order) mobject.update(this.recording.time);
  }

  /** Start a named part of the timeline here, which a viewer can jump to. */
  nextSection(name: string): this {
    this.sections.push({ name, startMs: this.recording.time * 1000 });
    return this;
  }

  /** Show words from now, for a time in seconds, read by a screen reader as they appear. */
  caption(text: string, seconds: number): this {
    const startMs = this.recording.time * 1000;
    this.captions.push({ text, startMs, endMs: startMs + seconds * 1000 });
    return this;
  }

  /** End the recording and give its timeline. Called by {@link record}. */
  finish(): Timeline {
    const timeline = new Timeline(this.steps, this.snapshot(), this.recording.time * 1000, this.sections, this.captions, this.camera, this.keys);
    for (const mobject of this.recording.universe) {
      const traced = mobject as Mobject & Partial<Traced>;
      if (typeof traced.trace !== "function") continue;
      traced.trace((timeMs) => timeline.seek(timeMs).some((root) => root === mobject || root.getFamily().includes(mobject)), timeline.durationMs);
    }
    return timeline;
  }
}

/**
 * A recording that can be shown at any time. The frame at a time is always the same, so a
 * timeline is played, sought, reversed and tested like a story (the architecture, rule 3).
 */
export class Timeline {
  /** The steps of the recording, in order. */
  readonly steps: readonly Step[];

  /** Made by {@link record}. */
  constructor(
    private readonly recorded: readonly RecordedStep[],
    private readonly end: Snapshot,
    /** How long the timeline lasts, in milliseconds. */
    readonly durationMs: number,
    /** The named parts of the timeline. */
    readonly sections: readonly Section[],
    /** The words shown during the timeline. */
    readonly captions: readonly Caption[],
    private readonly camera: CameraFrame,
    private readonly keys: ReadonlyMap<Mobject, string>,
  ) {
    this.steps = recorded.map(({ startMs, durationMs: duration, animations }) => ({ startMs, durationMs: duration, animations }));
  }

  /** The index of the step that plays at a time, or the number of steps at the end. */
  stepAt(timeMs: number): number {
    if (timeMs >= this.durationMs) return this.recorded.length;
    let low = 0;
    let high = this.recorded.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((this.recorded[middle] as RecordedStep).startMs <= timeMs) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  /** The words shown at a time, or null. */
  captionAt(timeMs: number): string | null {
    for (let at = this.captions.length - 1; at >= 0; at -= 1) {
      const caption = this.captions[at] as Caption;
      if (timeMs >= caption.startMs && timeMs < caption.endMs) return caption.text;
    }
    return null;
  }

  /** The time a viewer who asked for reduced motion is shown instead of a time. */
  reducedTime(timeMs: number): number {
    const step = this.recorded[this.stepAt(timeMs)];
    if (!step) return this.durationMs;
    return step.animations > 0 ? step.startMs + step.durationMs : step.startMs;
  }

  private restore(snapshot: Snapshot): void {
    for (const [mobject, state] of snapshot.states) mobject.thaw(state);
  }

  /**
   * The frame at a time, in milliseconds from the start. The same time gives the same frame,
   * whatever was asked before.
   *
   * @example
   * const frame = timeline.frameAt(1500);
   * renderer.render(frame);
   */
  frameAt(timeMs: number, options: TimelineFrameOptions = {}): Frame {
    let time = Math.max(0, Math.min(this.durationMs, timeMs));
    if (options.reducedMotion) time = this.reducedTime(time);
    const snapshot = this.evaluate(time);
    return {
      view: null,
      camera: { x: 0, y: 0, width: VIEW_WIDTH, height: VIEW_HEIGHT },
      background: snapshot.background,
      nodes: [],
      marks: this.compose(snapshot.order),
    };
  }

  /**
   * Put every object of the recording in its state at a time, in milliseconds, and give the
   * objects on the stage then, in the order they are drawn. The objects are the ones the
   * recording made, so what is read from them after this call is what the frame shows.
   *
   * @example
   * timeline.seek(1500);
   * dot.getCenter(); // where the dot is one second and a half into the timeline
   */
  seek(timeMs: number): readonly Mobject[] {
    return this.evaluate(Math.max(0, Math.min(this.durationMs, timeMs))).order;
  }

  private evaluate(time: number): Snapshot {
    const step = this.recorded[this.stepAt(time)];
    const snapshot = step ? step.snapshot : this.end;
    this.restore(snapshot);
    if (step) {
      const seconds = (time - step.startMs) / 1000;
      for (const animation of step.playing) {
        animation.interpolate(animation.runTime <= 0 ? 1 : clamp01(seconds / animation.runTime));
      }
    }
    this.camera.update(time / 1000);
    for (const mobject of snapshot.order) mobject.update(time / 1000);
    return snapshot;
  }

  private compose(order: readonly Mobject[]): Mark[] {
    const projection = this.camera.projection();
    const fixed = flatProjection();
    const solid = this.camera.isSolid();
    const entries: Array<{ mobject: Mobject; key: string; index: number; depth: number }> = [];
    const walk = (mobject: Mobject, key: string): void => {
      entries.push({ mobject, key, index: entries.length, depth: solid && !mobject.fixedInFrame ? mobject.depth(projection) : 0 });
      mobject.submobjects.forEach((inner, at) => walk(inner, this.keys.get(inner) ?? `${key}/${at}`));
    };
    for (const root of order) walk(root, this.keys.get(root) ?? "?");
    entries.sort((a, b) => {
      // What is fixed in the frame is drawn over the scene; then the index, then the depth.
      const fixedOrder = Number(a.mobject.fixedInFrame) - Number(b.mobject.fixedInFrame);
      if (fixedOrder !== 0) return fixedOrder;
      if (a.mobject.zIndex !== b.mobject.zIndex) return a.mobject.zIndex - b.mobject.zIndex;
      if (solid && Math.abs(a.depth - b.depth) > 1e-9) return a.depth - b.depth;
      return a.index - b.index;
    });
    const marks: Mark[] = [];
    const seen = new Set<string>();
    for (const entry of entries) {
      const mark = entry.mobject.toMark(entry.mobject.fixedInFrame ? fixed : projection, entry.key);
      if (!mark) continue;
      // Two marks never share a key: a second one says where it is in the list.
      if (seen.has(mark.key)) {
        marks.push({ ...mark, key: `${mark.key}~${marks.length}` });
      } else {
        seen.add(mark.key);
        marks.push(mark);
      }
    }
    return marks;
  }
}

/**
 * Record a timeline: run a function that puts objects on a stage and plays animations.
 *
 * @example
 * const timeline = record((stage) => {
 *   const square = new Square();
 *   stage.play(create(square));
 *   stage.play(transform(square, new Circle()));
 * });
 * timeline.durationMs; // 2000
 */
export function record(construct: (stage: Stage) => void, options: RecordOptions = {}): Timeline {
  const recording: Recording = { universe: [], measureText: options.measureText ?? estimateText, time: 0, ...(options.tex ? { tex: options.tex } : {}) };
  setAnimateFactory(animateBuilder);
  return withRecording(recording, () => {
    const stage = new Stage(recording);
    construct(stage);
    return stage.finish();
  });
}
