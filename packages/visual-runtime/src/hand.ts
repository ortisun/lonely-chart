// Hooks opened by hand (design 30, decision 16): a viewer who paused the story opens the hook
// of a mark, closes the innermost thing with Escape, and rises along the breadcrumb. Opening a
// hook by hand enters exploring, so the story's position never moves: every function here
// gives an exploration, and `exploreState` draws it, with a motion between two of them.
import type { Hook, HookKind } from "@lonely-chart/contracts";

import type { Exploration } from "./explore.ts";
import { hookOf, rectOf } from "./hooks.ts";
import { type PlanIndex, type Rect, text } from "./plan.ts";
import { type DiveState, type Position, type StateOptions, stateAt } from "./state.ts";

/** How long a callout opened by hand takes to grow out of its region, in milliseconds. */
export const HAND_CALLOUT_MS = 800;

/** How long a dive or a rise taken by hand lasts, in milliseconds. */
export const HAND_DIVE_MS = 1200;

/** How long any motion by hand lasts with reduced motion: a fade, in milliseconds. */
export const HAND_REDUCED_MS = 200;

/**
 * A motion between two explorations, which the player plays on its own clock: `from` is
 * where the viewer was, and `progress` how far the motion went, eased, from 0 to 1.
 */
export interface HandMotion {
  readonly from: Exploration;
  readonly progress: number;
}

/** A hook of the view on screen, as its mark and the outline offer it. */
export interface HookChoice {
  /** The hook's identifier, which `open` names. */
  readonly id: string;
  readonly kind: HookKind;
  /** The region it hangs on, in the units of its view. */
  readonly region: Rect;
  /** What the mark is called, by its kind: "Image: The refund page", "Zoom into: Process". */
  readonly label: string;
  /** What it opens in words: its caption, or the title of the view it opens. */
  readonly title: string;
}

/** A step of the breadcrumb: a view, and its title. */
export interface Crumb {
  readonly view: string;
  readonly title: string;
}

/**
 * The hooks of a view in reading order, top to bottom, then left to right, each with the
 * words of its mark.
 *
 * @example
 * hooksIn(index, "journey").map((hook) => hook.label);
 * // ["Diagram: The refund policy", "Zoom into: Process"]
 */
export function hooksIn(index: PlanIndex, view: string | null): HookChoice[] {
  const hooks = index.view(view)?.hooks ?? [];
  return hooks
    .map((hook) => {
      const title = hookTitle(index, hook);
      return { id: hook.id, kind: hook.kind, region: rectOf(hook.region), label: `${KIND_WORDS[hook.kind]}: ${title}`, title };
    })
    .sort((a, b) => a.region.y - b.region.y || a.region.x - b.region.x);
}

/** The words that start the name of a mark, by the kind of its hook. */
const KIND_WORDS: Record<HookKind, string> = { image: "Image", view: "Diagram", dive: "Zoom into" };

/** What a hook opens in words: its caption, or the title of the view it opens. */
function hookTitle(index: PlanIndex, hook: Hook): string {
  if (hook.caption) return hook.caption;
  return hook.kind === "image" ? hook.target : titleOfView(index, hook.target);
}

/** The title of a view: its `title` property, or its identifier in words. */
export function titleOfView(index: PlanIndex, view: string): string {
  const written = text(index.view(view)?.properties["title"]);
  if (written) return written;
  const words = view.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * What the story shows at a position, as a place to explore from: its view, the callout it
 * has open there, and the dives it took to reach it. During a dive or a rise it is where the
 * motion ends.
 */
export function storyHooks(index: PlanIndex, position: Position, options: StateOptions = {}): Exploration {
  const state = stateAt(index, position, options);
  const transition = state.transition;
  let view = state.view;
  let dives: readonly DiveState[] = state.dives;
  if (transition) {
    view = transition.to;
    if (transition.effect === "dive" && state.view) dives = [...dives, { view: state.view, camera: state.camera, anchor: transition.anchor }];
    else if (transition.effect === "rise") dives = dives.slice(0, -1);
    else dives = [];
  }
  const callout = !transition && state.callout && state.callout.view === view && state.callout.progress > 0 ? state.callout.hook : null;
  return { entity: null, view, ...(callout ? { callout } : {}), ...(dives.length > 0 ? { dives } : {}) };
}

/**
 * Open a hook of the view on screen: an image or a view in its callout, which gives way to
 * any other callout, or a dive into its view, which keeps the view left so that a rise
 * returns to it. A dive leaves the selection behind, with the view it was made in.
 *
 * @example
 * openHook(index, { entity: null, view: "journey" }, "into-the-process");
 * // { entity: null, view: "process", dives: [{ view: "journey", camera: null, anchor: {...} }] }
 *
 * @throws Error when the view has no hook of that name.
 */
export function openHook(index: PlanIndex, from: Exploration, id: string): Exploration {
  const hook = hookOf(index, from.view, id);
  if (!hook || !from.view) throw new Error(`The view \`${from.view ?? ""}\` has no hook \`${id}\` to open.`);
  if (hook.kind !== "dive") return { ...from, callout: hook.id };
  const dive: DiveState = { view: from.view, camera: null, anchor: rectOf(hook.region) };
  return { entity: null, view: hook.target, dives: [...(from.dives ?? []), dive] };
}

/**
 * Close the innermost thing the viewer has open: the callout, then the last dive, which
 * rises to the view it left. Null when nothing is open, where Escape leaves exploring.
 */
export function closeInnermost(from: Exploration): Exploration | null {
  if (from.callout) return { ...from, callout: null };
  const dives = from.dives ?? [];
  if (dives.length === 0) return null;
  return riseTo(from, dives.length - 1);
}

/**
 * Rise to a level of the breadcrumb: 0 is the view the first dive left. The selection and
 * any callout stay with the view they were made in.
 *
 * @throws Error when the level is not one the viewer dived from.
 */
export function riseTo(from: Exploration, level: number): Exploration {
  const dives = from.dives ?? [];
  const target = dives[level];
  if (!target || !Number.isInteger(level)) throw new Error(`There is no view to rise to at level ${level}.`);
  const kept = dives.slice(0, level);
  return { entity: null, view: target.view, ...(kept.length > 0 ? { dives: kept } : {}) };
}

/**
 * The breadcrumb of a view entered by dives: each view dived from, then the view on screen,
 * with their titles. Empty when no dive led there, so the player shows no breadcrumb.
 *
 * @example
 * trail(index, "process.SubProcess_return", [{ view: "process", ... }]);
 * // [{ view: "process", title: "Process" }, { view: "process.SubProcess_return", title: "Check the return" }]
 */
export function trail(index: PlanIndex, view: string | null, dives: readonly DiveState[]): Crumb[] {
  if (dives.length === 0 || !view) return [];
  return [...dives.map((dive) => dive.view), view].map((id) => ({ view: id, title: titleOfView(index, id) }));
}

/**
 * How long the player plays the motion from one exploration to another: a callout's,
 * a dive's or a rise's, the reduced fade, or 0 when nothing moves.
 */
export function handDuration(from: Exploration, to: Exploration, options: StateOptions = {}): number {
  const moves = from.view !== to.view || (from.callout ?? null) !== (to.callout ?? null);
  if (!moves) return 0;
  if (options.reducedMotion === true) return HAND_REDUCED_MS;
  return from.view !== to.view ? HAND_DIVE_MS : HAND_CALLOUT_MS;
}
