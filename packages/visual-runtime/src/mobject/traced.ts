// The path a moving point leaves behind. A frame of a timeline is made from the state of
// one step, with no memory of the frames before, so the path cannot grow frame by frame as
// in Manim. Instead the stage shows the finished recording to the path once, moment by
// moment, and the path keeps where its point was. At any time it then draws the part of
// that history up to the time, which is the same whatever was shown before.
import { currentRecording } from "../environment.ts";
import { type Points, lineCurve } from "../math/bezier.ts";
import { type Vec3, lerp } from "../math/vec.ts";
import type { Traced } from "../timeline/stage.ts";
import { type StyleOptions, VMobject } from "./vmobject.ts";

/** How many times a second the place of a traced point is kept. */
export const TRACE_SAMPLES_PER_SECOND = 60;

interface Sample {
  /** In seconds from the start of the timeline. */
  readonly time: number;
  readonly point: Vec3;
}

// The history is the same at every time, so it is kept beside the object and not in its
// fields, which the timeline puts back to the state of each step.
const histories = new WeakMap<TracedPath, readonly Sample[]>();

/**
 * The path that a point has traveled while the path is on the stage.
 *
 * @example
 * const dot = new Dot({ point: LEFT });
 * const trail = new TracedPath(() => dot.getCenter(), { color: ACCENT });
 * stage.add(trail, dot);
 * stage.play(rotate(dot, TAU, { aboutPoint: ORIGIN, runTime: 4 }));
 */
export class TracedPath extends VMobject implements Traced {
  /** Gives the place of the point when it is asked. */
  readonly tracedPoint: () => Vec3;
  /** How long a part of the path stays, in seconds, or null to keep all of it. */
  dissipatingTime: number | null;

  /**
   * @throws Error when the time a part stays is not more than 0.
   */
  constructor(tracedPoint: () => Vec3, options: StyleOptions & { readonly dissipatingTime?: number } = {}) {
    super({ strokeWidth: 2, ...options });
    if (options.dissipatingTime !== undefined && !(options.dissipatingTime > 0)) {
      throw new Error("The time a traced path keeps a part is more than 0 seconds: leave it out to keep the whole path.");
    }
    this.tracedPoint = tracedPoint;
    this.dissipatingTime = options.dissipatingTime ?? null;
    if (!currentRecording()) {
      throw new Error("A traced path is made while a timeline is recorded: make it inside record.");
    }
    this.addUpdater((path, clock) => path.showUntil(clock.time));
  }

  /** Called by the stage when the recording ends: keep where the point is at every moment. */
  trace(visit: (timeMs: number) => boolean, durationMs: number): void {
    const samples: Sample[] = [];
    const count = Math.ceil((durationMs / 1000) * TRACE_SAMPLES_PER_SECOND);
    for (let at = 0; at <= count; at += 1) {
      const time = Math.min(durationMs / 1000, at / TRACE_SAMPLES_PER_SECOND);
      if (visit(time * 1000)) samples.push({ time, point: this.tracedPoint() });
    }
    histories.set(this, samples);
  }

  /** Draw the part of the history that ends at a time, in seconds. */
  private showUntil(time: number): void {
    const samples = histories.get(this);
    // While the timeline is still being recorded, nothing is known yet of what comes.
    if (!samples) {
      this.points = [];
      return;
    }
    const from = this.dissipatingTime === null ? -Infinity : time - this.dissipatingTime;
    const gap = 1.5 / TRACE_SAMPLES_PER_SECOND;
    const points: Vec3[] = [];
    let last: Sample | null = null;
    const line = (a: Vec3, b: Vec3) => points.push(...(lineCurve(a, b) as Points));
    for (const sample of samples) {
      if (sample.time > time) {
        // The moment asked for falls between two kept moments: go part of the way.
        if (last && time > last.time && sample.time - last.time <= gap && last.time >= from) {
          line(last.point, lerp(last.point, sample.point, (time - last.time) / (sample.time - last.time)));
        }
        break;
      }
      // A moment off the stage leaves a hole, and the path starts again after it.
      if (last && sample.time - last.time <= gap && sample.time >= from) {
        const start = last.time >= from ? last.point : lerp(last.point, sample.point, (from - last.time) / (sample.time - last.time));
        line(start, sample.point);
      }
      last = sample;
    }
    this.points = points;
  }
}
