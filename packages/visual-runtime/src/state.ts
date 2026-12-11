import type { Effect, Scene, Step, Story } from "@lonely-chart/contracts";

import { clamp01, ease, lerp } from "./easing.ts";
import { type PlanIndex, type Point, type Rect, keyOf, point } from "./plan.ts";

/**
 * How much of its opacity a spotlight takes from what it does not name. Half keeps a dimmed
 * label at 3.24:1 against its node over the canvas, above the 3:1 that large text needs (WCAG 2.2, 1.4.3).
 */
export const SPOTLIGHT_DIM = 0.5;

/** A change of view that has started and not ended. */
export interface TransitionState {
  readonly from: string | null;
  readonly to: string;
  readonly effect: Effect;
  readonly matched: readonly string[];
  /** The eased progress, above 0 and below 1. */
  readonly progress: number;
}

/** A change of a component's state, from one state to the next. */
export interface ComponentStateChange {
  readonly from: string;
  readonly to: string;
  /** The eased progress, from 0 to 1. */
  readonly progress: number;
}

/**
 * Everything a story has changed at one moment. It holds no time: the same plan, path and
 * time always give the same state (the architecture, rule 3).
 */
export interface WorldState {
  /** The view on screen, or the view being left during a transition. */
  view: string | null;
  /** How far each key is revealed, from 0 (hidden) to 1 (shown). Absent is hidden. */
  shown: Record<string, number>;
  /** The opacity each key was faded to. Absent is 1. */
  opacity: Record<string, number>;
  /** Where a key was moved to in a view, under `<view>|<key>`. */
  moved: Record<string, Point>;
  /** The state of each entity with a component whose state changed. */
  states: Record<string, ComponentStateChange>;
  /** How much each key stands out in a spotlight, from 0 to 1. Absent is 1. */
  emphasis: Record<string, number>;
  /** How far the spotlight dims what it does not name, from 0 to 1. */
  dim: number;
  /** The region the camera frames, or the whole view when null. */
  camera: Rect | null;
  transition: TransitionState | null;
  /** The keys a reduced transition highlights, while the full transition would play. */
  highlight: readonly string[];
  /** The value of each signal that a `set` changed, as written. */
  signals: Record<string, string>;
}

/** How a state is computed: `reducedMotion` plays the reduced form of every step. */
export interface StateOptions {
  /** Play each transition in its reduced form (design 2, decision 7). */
  readonly reducedMotion?: boolean;
}

/** Where a viewer is: the scenes they went through, the last one current, and its time. */
export interface Position {
  readonly story: string;
  /** Scene identifiers in the order the viewer went through them. Never empty. */
  readonly path: readonly string[];
  /** Milliseconds from the start of the current scene. */
  readonly timeMs: number;
}

const ends = new WeakMap<PlanIndex, Map<string, WorldState>>();

/** The state of a story at a position. */
export function stateAt(index: PlanIndex, position: Position, options: StateOptions = {}): WorldState {
  const story = index.story(position.story);
  const sceneId = position.path.at(-1);
  if (sceneId === undefined) {
    throw new Error("A position needs at least one scene in its path.");
  }
  const scene = index.scene(story, sceneId);
  const state = clone(entryState(index, story, position.path, options));
  enterScene(index, state, scene);
  for (const step of scene.steps) {
    apply(index, state, step, position.timeMs, options);
  }
  settle(state);
  return state;
}

/** The state when the last scene of a path starts, before its first step. */
function entryState(index: PlanIndex, story: Story, path: readonly string[], options: StateOptions): WorldState {
  if (path.length === 1) {
    return initialState(index, story);
  }
  const current = index.scene(story, path.at(-1) as string);
  const before = path.slice(0, -1);
  if (current.fromCheckpoint) {
    // It starts from the end of the named scene as this path last reached it, so a branch
    // taken since leaves no trace.
    const at = before.lastIndexOf(current.fromCheckpoint);
    if (at >= 0) {
      return endState(index, story, before.slice(0, at + 1), options);
    }
  }
  return endState(index, story, before, options);
}

/** The state at the end of the last scene of a path, kept for the next frames. */
function endState(index: PlanIndex, story: Story, path: readonly string[], options: StateOptions): WorldState {
  let cache = ends.get(index);
  if (!cache) {
    cache = new Map();
    ends.set(index, cache);
  }
  const key = `${story.id}|${options.reducedMotion ? "reduced" : "full"}|${path.join(">")}`;
  let state = cache.get(key);
  if (!state) {
    const scene = index.scene(story, path.at(-1) as string);
    state = stateAt(index, { story: story.id, path, timeMs: scene.durationMs }, options);
    cache.set(key, state);
  }
  return state;
}

/** The state before the first scene: nothing shown, every component in its initial state. */
export function initialState(index: PlanIndex, story: Story): WorldState {
  return {
    view: story.scenes[0]?.view ?? index.plan.views[0]?.id ?? null,
    shown: {},
    opacity: {},
    moved: {},
    states: {},
    emphasis: {},
    dim: 0,
    camera: null,
    transition: null,
    highlight: [],
    signals: {},
  };
}

/** A scene that names its view starts in it, cut from whatever was on screen. */
function enterScene(index: PlanIndex, state: WorldState, scene: Scene): void {
  if (scene.view && scene.view !== state.view && index.view(scene.view)) {
    state.view = scene.view;
    state.transition = null;
    state.camera = null;
    state.dim = 0;
    state.emphasis = {};
  }
  state.highlight = [];
}

/** The progress of a step at a time: 0 before it starts, 1 after it ends. */
export function progressOf(step: Pick<Step, "startMs" | "durationMs" | "easing">, timeMs: number, durationMs = step.durationMs): number {
  if (timeMs < step.startMs) return 0;
  if (durationMs <= 0) return 1;
  return ease(step.easing, clamp01((timeMs - step.startMs) / durationMs));
}

/** Apply one step at a time. A step that has not started changes nothing. */
function apply(index: PlanIndex, state: WorldState, step: Step, timeMs: number, options: StateOptions): void {
  if (step.action === "transition") {
    transition(index, state, step, timeMs, options);
    return;
  }
  const progress = progressOf(step, timeMs);
  if (progress <= 0) return;
  const view = state.transition?.to ?? state.view;
  switch (step.action) {
    case "reveal":
    case "hide": {
      const target = step.action === "reveal" ? 1 : 0;
      for (const key of keys(index, step.targets, view)) {
        state.shown[key] = lerp(state.shown[key] ?? 0, target, progress);
      }
      return;
    }
    case "fade":
      for (const key of keys(index, step.targets, view)) {
        state.opacity[key] = lerp(state.opacity[key] ?? 1, step.to, progress);
      }
      return;
    case "spotlight": {
      const named = new Set(keys(index, step.targets, view));
      for (const key of new Set([...index.keysOf(view), ...Object.keys(state.emphasis), ...named])) {
        state.emphasis[key] = lerp(state.emphasis[key] ?? 1, named.has(key) ? 1 : 0, progress);
      }
      state.dim = lerp(state.dim, 1, progress);
      return;
    }
    case "move":
      for (const key of keys(index, step.targets, view)) {
        const slot = `${view}|${key}`;
        const from = state.moved[slot] ?? placeOf(index, view, key) ?? step.to;
        state.moved[slot] = [lerp(from[0], step.to[0], progress), lerp(from[1], step.to[1], progress)];
      }
      return;
    case "zoom": {
      const whole = wholeView(index, view);
      const target = boundsOf(index, state, view, keys(index, step.targets, view)) ?? whole;
      const from = state.camera ?? whole;
      state.camera = lerpRect(from, fit(target, whole), progress);
      return;
    }
    case "set-state": {
      const entity = index.resolve(step.target, view);
      const before = state.states[entity];
      const from = before ? before.to : (index.initialState(entity) ?? step.state);
      state.states[entity] = { from, to: step.state, progress };
      return;
    }
    case "set":
      state.signals[step.signal] = step.to;
      return;
  }
}

function transition(
  index: PlanIndex,
  state: WorldState,
  step: Extract<Step, { action: "transition" }>,
  timeMs: number,
  options: StateOptions,
): void {
  const reduced = options.reducedMotion === true;
  const effect = reduced ? step.reduced.effect : step.effect;
  const duration = reduced ? step.reduced.durationMs : step.durationMs;
  const progress = progressOf(step, timeMs, duration);
  if (progress <= 0 || !index.view(step.to)) return;
  if (reduced && timeMs < step.startMs + step.durationMs) {
    // The viewer still sees what becomes what, for as long as the morph would have played.
    state.highlight = step.reduced.highlight;
  }
  // The spotlight and the camera of the old view end with it.
  state.dim = lerp(state.dim, 0, progress);
  for (const key of Object.keys(state.emphasis)) {
    state.emphasis[key] = lerp(state.emphasis[key] ?? 1, 1, progress);
  }
  if (progress >= 1) {
    state.view = step.to;
    state.transition = null;
    state.camera = null;
    state.emphasis = {};
    state.dim = 0;
    return;
  }
  state.transition = { from: state.view, to: step.to, effect, matched: step.matched, progress };
}

/** A transition at its end is no longer a transition. */
function settle(state: WorldState): void {
  if (state.transition && state.transition.progress >= 1) {
    state.view = state.transition.to;
    state.transition = null;
  }
}

function keys(index: PlanIndex, targets: readonly string[], view: string | null): string[] {
  return targets.map((target) => index.resolve(target, view));
}

/** Where a key is placed in a view, as written. */
export function placeOf(index: PlanIndex, view: string | null, key: string): Point | undefined {
  const found = index.view(view);
  const appearance = found?.appearances.find((a) => keyOf(found.id, a) === key);
  return point(appearance?.properties["at"]);
}

/** The region of a whole view. */
export function wholeView(index: PlanIndex, view: string | null): Rect {
  const [width, height] = index.size(view);
  return { x: 0, y: 0, width, height };
}

/** The smallest region that holds the given keys in a view, with a margin of 10%. */
function boundsOf(index: PlanIndex, state: WorldState, view: string | null, wanted: readonly string[]): Rect | undefined {
  const found = index.view(view);
  if (!found || wanted.length === 0) return undefined;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const appearance of found.appearances) {
    const key = keyOf(found.id, appearance);
    if (!wanted.includes(key)) continue;
    const at = state.moved[`${found.id}|${key}`] ?? point(appearance.properties["at"]);
    const size = point(appearance.properties["size"]) ?? [0, 0];
    if (!at) continue;
    left = Math.min(left, at[0]);
    top = Math.min(top, at[1]);
    right = Math.max(right, at[0] + size[0]);
    bottom = Math.max(bottom, at[1] + size[1]);
  }
  if (!Number.isFinite(left)) return undefined;
  const marginX = (right - left) * 0.1;
  const marginY = (bottom - top) * 0.1;
  return { x: left - marginX, y: top - marginY, width: right - left + 2 * marginX, height: bottom - top + 2 * marginY };
}

/** Grow a region to the shape of the view, around its center, so the frame is not stretched. */
function fit(region: Rect, view: Rect): Rect {
  const aspect = view.width / view.height;
  let { width, height } = region;
  if (width / height > aspect) {
    height = width / aspect;
  } else {
    width = height * aspect;
  }
  return {
    x: region.x + region.width / 2 - width / 2,
    y: region.y + region.height / 2 - height / 2,
    width,
    height,
  };
}

/** The rectangle at `progress` between two rectangles, each side interpolated. */
export function lerpRect(from: Rect, to: Rect, progress: number): Rect {
  return {
    x: lerp(from.x, to.x, progress),
    y: lerp(from.y, to.y, progress),
    width: lerp(from.width, to.width, progress),
    height: lerp(from.height, to.height, progress),
  };
}

function clone(state: WorldState): WorldState {
  return {
    ...state,
    shown: { ...state.shown },
    opacity: { ...state.opacity },
    moved: { ...state.moved },
    states: { ...state.states },
    emphasis: { ...state.emphasis },
    signals: { ...state.signals },
  };
}
