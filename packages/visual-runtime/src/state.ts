import type { Effect, Scene, Step, Story } from "@lonely-chart/contracts";
import { evaluate, isBinding, signalReader } from "./expression.ts";

import { clamp01, ease, lerp } from "./easing.ts";
import { calloutCamera, hookOf, rectOf } from "./hooks.ts";
import { type PlanIndex, type Point, type Rect, appearanceAt, appearanceSize, keyOf } from "./plan.ts";

/**
 * How much of its opacity a spotlight takes from the shape of what it does not name. The
 * label is not dimmed by opacity: it turns to the muted color of the theme, which keeps it at
 * 6.32:1 or more on a dimmed node in the light theme and 7.23:1 in the dark one (WCAG 2.2, 1.4.3).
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
  /**
   * For a dive or a rise, the region of the hook, in the view the dive starts from and the
   * rise returns to; null for another transition.
   */
  readonly anchor: Rect | null;
}

/** The callout of a hook, open or opening or closing (design 30, decision 15). */
export interface CalloutState {
  /** The view the hook belongs to. */
  readonly view: string;
  /** The hook. */
  readonly hook: string;
  /** How far it is open, from 0 to 1. */
  readonly progress: number;
  /**
   * True when it opened with reduced motion: it fades in and out where it stands, rather
   * than growing out of its region (design 2, decision 7).
   */
  readonly reduced: boolean;
}

/**
 * A view the story or the viewer dived from, with the camera it had then, to which a rise
 * returns, and the region of the hook it dived through.
 */
export interface DiveState {
  /** The view the dive started from. */
  readonly view: string;
  /** Its camera when the dive started; null for the whole view. */
  readonly camera: Rect | null;
  /** The region of the hook in that view, which a rise shrinks back into; null when unknown. */
  readonly anchor: Rect | null;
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
  /** The value of each signal that a `set` changed, at this moment. */
  signals: Record<string, number>;
  /**
   * The callout of a hook on screen, or null. A scene starts with none, unless it opens
   * again the one the scene before left open.
   */
  callout: CalloutState | null;
  /** The views the story dived from to reach the view on screen, the nearest last. */
  dives: readonly DiveState[];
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
  const context: SceneContext = { steps: scene.steps, entry: clone(state), options, moves: new Map() };
  for (const step of scene.steps) {
    apply(index, state, step, position.timeMs, context);
  }
  settle(state);
  return state;
}

/**
 * What a step needs of its scene besides the state at the time asked: where things were
 * when it started, for a move of a group, and where they are when it ends, for a zoom and a
 * pan (design 6, section 8).
 */
interface SceneContext {
  readonly steps: readonly Step[];
  /** The state when the scene starts, before its first step. */
  readonly entry: WorldState;
  readonly options: StateOptions;
  /** The places at a time, already computed, by time. */
  readonly moves: Map<number, WorldState>;
}

/**
 * The state of the moves and the views of a scene at a time, with nothing else applied:
 * where each thing is at that time. A move of a group reads it at its start, which never
 * reaches that move again, so the recursion ends.
 */
function placesAt(index: PlanIndex, context: SceneContext, timeMs: number): WorldState {
  const known = context.moves.get(timeMs);
  if (known) return known;
  const state = clone(context.entry);
  for (const step of context.steps) {
    if (step.action === "move" || step.action === "transition") apply(index, state, step, timeMs, context);
  }
  settle(state);
  context.moves.set(timeMs, state);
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
    callout: null,
    dives: [],
  };
}

/**
 * A scene that names its view starts in it, cut from whatever was on screen, out of every
 * dive. A callout left open by the scene before closes, unless this scene opens it again
 * (design 30, decision 13); the camera stays where it is.
 */
function enterScene(index: PlanIndex, state: WorldState, scene: Scene): void {
  const open = state.callout;
  if (open && !scene.steps.some((step) => step.action === "open-hook" && step.view === open.view && step.hook === open.hook)) {
    state.callout = null;
  }
  if (scene.view && scene.view !== state.view && index.view(scene.view)) {
    state.callout = null;
    state.dives = [];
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
function apply(index: PlanIndex, state: WorldState, step: Step, timeMs: number, context: SceneContext): void {
  if (step.action === "transition") {
    transition(index, state, step, timeMs, context.options);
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
      for (const [key, to] of destinations(index, context, step, view)) {
        const slot = `${view}|${key}`;
        const from = state.moved[slot] ?? placeOf(index, view, key) ?? to;
        state.moved[slot] = [lerp(from[0], to[0], progress), lerp(from[1], to[1], progress)];
      }
      return;
    case "zoom": {
      const whole = wholeView(index, view);
      const atEnd = placesAt(index, context, step.startMs + step.durationMs);
      const target = boundsOf(index, atEnd, view, keys(index, step.targets, view)) ?? whole;
      const from = state.camera ?? whole;
      // The frame keeps inside the view, as a pan does, so a pan after it moves only along.
      const framed = fit(target, whole);
      const kept = centered(framed, [framed.x + framed.width / 2, framed.y + framed.height / 2], whole);
      state.camera = lerpRect(from, kept, progress);
      return;
    }
    case "pan": {
      // With the whole view shown there is no camera to move (LCL-L002 warns of it).
      if (!state.camera) return;
      const atEnd = placesAt(index, context, step.startMs + step.durationMs);
      const target = boundsOf(index, atEnd, view, keys(index, step.targets, view));
      if (!target) return;
      const from = state.camera;
      const middle: Point = [target.x + target.width / 2, target.y + target.height / 2];
      state.camera = lerpRect(from, centered(from, middle, wholeView(index, view)), progress);
      return;
    }
    case "set-state": {
      const entity = index.resolve(step.target, view);
      const before = state.states[entity];
      const from = before ? before.to : (index.initialState(entity) ?? step.state);
      state.states[entity] = { from, to: step.state, progress };
      return;
    }
    case "open-hook": {
      const hook = hookOf(index, step.view, step.hook);
      if (!hook?.callout) return;
      const whole = wholeView(index, view);
      const open = state.callout;
      const same = open !== null && open.view === step.view && open.hook === step.hook;
      const reduced = context.options.reducedMotion === true;
      // The camera frames the region and the callout together; with reduced motion it is
      // there at once, and only the callout fades in. Another callout gives way to this one.
      const framed = calloutCamera(hook, whole);
      state.camera = reduced ? framed : lerpRect(state.camera ?? whole, framed, progress);
      state.callout = { view: step.view, hook: step.hook, progress: lerp(same ? open.progress : 0, 1, progress), reduced };
      return;
    }
    case "close-hook": {
      // The callout shrinks back into its region; the camera stays where it is.
      const open = state.callout;
      if (!open || open.view !== step.view || open.hook !== step.hook) return;
      state.callout = progress >= 1 ? null : { ...open, progress: lerp(open.progress, 0, progress) };
      return;
    }
    case "set": {
      // The signal moves from the value it has to the value of `to`, which reads the signals
      // as the steps before it in the scene leave them.
      const read = signalReader(index.plan.model.signals ?? [], state.signals);
      const from = read(step.signal);
      const to = typeof step.to === "number" ? step.to : isBinding(step.to) ? evaluate(step.to.tree, read) : Number.NaN;
      state.signals[step.signal] = lerp(Number.isFinite(from) ? from : to, to, progress);
      return;
    }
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
  // A callout gives way to the change of view.
  state.callout = null;
  // The spotlight and the camera of the old view end with it.
  state.dim = lerp(state.dim, 0, progress);
  for (const key of Object.keys(state.emphasis)) {
    state.emphasis[key] = lerp(state.emphasis[key] ?? 1, 1, progress);
  }
  if (progress >= 1) {
    // A dive keeps the view it left and its camera, a rise returns to them, and any other
    // transition leaves every dive (design 30, decision 13).
    let camera: Rect | null = null;
    if (step.effect === "dive" && state.view) {
      state.dives = [...state.dives, { view: state.view, camera: state.camera, anchor: step.anchor ? rectOf(step.anchor) : null }];
    } else if (step.effect === "rise") {
      camera = state.dives.at(-1)?.camera ?? null;
      state.dives = state.dives.slice(0, -1);
    } else {
      state.dives = [];
    }
    state.view = step.to;
    state.transition = null;
    state.camera = camera;
    state.emphasis = {};
    state.dim = 0;
    return;
  }
  const anchor = step.anchor ? rectOf(step.anchor) : null;
  state.transition = { from: state.view, to: step.to, effect, matched: step.matched, progress, anchor };
}

/** A transition at its end is no longer a transition. */
function settle(state: WorldState): void {
  if (state.transition && state.transition.progress >= 1) {
    state.view = state.transition.to;
    state.transition = null;
  }
}

/**
 * The keys an action on targets acts on: each target, and for a group, the group itself, for
 * its frame, and its members, through the groups it holds (design 6, decision 2).
 */
export function keys(index: PlanIndex, targets: readonly string[], view: string | null): string[] {
  const found: string[] = [];
  const add = (key: string): void => {
    if (found.includes(key)) return;
    found.push(key);
    for (const member of index.members(view, key)) add(member);
  };
  for (const target of targets) add(index.resolve(target, view));
  return found;
}

/**
 * Where a move takes each key it moves. A target moves to `to`; a group moves as one, so
 * that the top-left corner of its members' bounds when the move starts goes to `to`, and
 * each member keeps its place in the group (design 6, section 8, change b).
 */
function destinations(
  index: PlanIndex,
  context: SceneContext,
  step: Extract<Step, { action: "move" }>,
  view: string | null,
): Map<string, Point> {
  const found = new Map<string, Point>();
  for (const target of step.targets) {
    const key = index.resolve(target, view);
    if (index.members(view, key).length === 0) {
      found.set(key, step.to);
      continue;
    }
    // The group, the groups it holds and their members; only what has a place moves.
    const members = keys(index, [target], view);
    const atStart = placesAt(index, context, step.startMs);
    const corner = cornerOf(index, atStart, view, members);
    if (!corner) continue;
    for (const member of members) {
      const at = atStart.moved[`${view}|${member}`] ?? placeOf(index, view, member);
      if (at) found.set(member, [at[0] + step.to[0] - corner[0], at[1] + step.to[1] - corner[1]]);
    }
  }
  return found;
}

/** The top-left corner of the places of some keys in a state, or nothing when none has a place. */
function cornerOf(index: PlanIndex, state: WorldState, view: string | null, wanted: readonly string[]): Point | undefined {
  let left = Infinity;
  let top = Infinity;
  for (const key of wanted) {
    const at = state.moved[`${view}|${key}`] ?? placeOf(index, view, key);
    if (!at) continue;
    left = Math.min(left, at[0]);
    top = Math.min(top, at[1]);
  }
  return Number.isFinite(left) ? [left, top] : undefined;
}

/** A camera of the same size whose middle is at `middle`, kept inside the view. */
function centered(camera: Rect, middle: Point, view: Rect): Rect {
  const along = (start: number, length: number, size: number, at: number): number =>
    size >= length ? start + (length - size) / 2 : Math.min(Math.max(at - size / 2, start), start + length - size);
  return {
    x: along(view.x, view.width, camera.width, middle[0]),
    y: along(view.y, view.height, camera.height, middle[1]),
    width: camera.width,
    height: camera.height,
  };
}

/** Where a key is placed in a view: as written, otherwise where automatic layout put it. */
export function placeOf(index: PlanIndex, view: string | null, key: string): Point | undefined {
  const found = index.view(view);
  const appearance = found?.appearances.find((a) => keyOf(found.id, a) === key);
  return appearance ? appearanceAt(appearance) : undefined;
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
    const at = state.moved[`${found.id}|${key}`] ?? appearanceAt(appearance);
    const size = appearanceSize(appearance) ?? [0, 0];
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
