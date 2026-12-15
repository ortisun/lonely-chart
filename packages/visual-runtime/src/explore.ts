import { type EvidenceLine, evidenceOf } from "./evidence.ts";
import { compose, type Frame, type FrameOptions } from "./frame.ts";
import { type HandMotion, storyHooks, titleOfView } from "./hand.ts";
import { calloutCamera, hookOf } from "./hooks.ts";
import { nameOf } from "./outline.ts";
import type { PlanIndex } from "./plan.ts";
import { type DiveState, type Position, type StateOptions, type WorldState, lerpRect, stateAt, wholeView } from "./state.ts";

/**
 * Where a viewer who left the story is (design 2, contract 2, the state Exploring): the
 * entity they selected and the view they look at it in. The story's position is not part of
 * it: exploring leaves the position as it was, so returning shows the frame the viewer left.
 */
export interface Exploration {
  /**
   * The identifier of the selected entity, or null when the viewer opened a hook by hand
   * without selecting one (design 30, decision 16).
   */
  readonly entity: string | null;
  /** The view on screen. */
  readonly view: string | null;
  /** The hook of the view whose callout is open, absent or null when none is. */
  readonly callout?: string | null;
  /**
   * The views dived from to reach the view on screen, the nearest last: those of the story
   * when the viewer left it inside a dive, then those the viewer took by hand. Absent is none.
   */
  readonly dives?: readonly DiveState[];
}

/** An entity at the other end of a relation of the selected one. */
export interface RelatedEntity {
  /** The identifier of the relation. */
  readonly relation: string;
  /** The relation in words, as the outline reads it: "TCP/IP transport layer covers Transport". */
  readonly sentence: string;
  /** The entity at its other end, and that entity's title. */
  readonly entity: string;
  readonly title: string;
}

/** A view that shows an entity. */
export interface ViewChoice {
  readonly id: string;
  /** Its `title` property, or its identifier in words: `hosts` reads "Hosts". */
  readonly title: string;
}

/** What the player tells about a selected entity, at a position of the story. */
export interface EntityDetails {
  readonly entity: string;
  readonly title: string;
  readonly description: string | null;
  /** The text of its component's state at the position, or null without a component. */
  readonly state: string | null;
  /** Its relations, in the order of the model, from it or to it. */
  readonly relations: readonly RelatedEntity[];
  /** The views that show it, in the order of the document. */
  readonly views: readonly ViewChoice[];
  /** The records of evidence it cites, in the order it cites them, empty when it cites none. */
  readonly evidence: readonly EvidenceLine[];
}

/** How much of its emphasis a neighbor of the selection keeps: present, but not pointed at. */
const NEIGHBOR = 0.5;

/** Whether a key of a frame names an entity, which a viewer can select. */
export function explorable(index: PlanIndex, key: string): boolean {
  return index.entity(key.replace(/~before$/, "")) !== undefined;
}

/** The views that show an entity, in the order of the document. */
export function viewsOf(index: PlanIndex, entity: string): ViewChoice[] {
  return index.plan.views
    .filter((view) => view.appearances.some((appearance) => appearance.entity === entity))
    .map((view) => ({ id: view.id, title: viewTitle(index, view.id) }));
}

/** The title of a view: its `title` property, or its identifier in words. */
export function viewTitle(index: PlanIndex, view: string): string {
  return titleOfView(index, view);
}

/** The view the story shows at a position: during a change of view, the one being entered. */
export function storyView(index: PlanIndex, position: Position, options: StateOptions = {}): string | null {
  const state = stateAt(index, position, options);
  return state.transition ? state.transition.to : state.view;
}

/**
 * Leave the story to explore an entity. The view stays the story's when it shows the entity;
 * otherwise it is the first view that does.
 *
 * @example
 * startExploring(osi, position, "transport"); // { entity: "transport", view: "hosts" }
 *
 * @throws Error when the plan has no such entity.
 */
export function startExploring(index: PlanIndex, position: Position, entity: string, options: StateOptions = {}): Exploration {
  return drillTo(index, { ...storyHooks(index, position, options), entity }, entity);
}

/**
 * Select another entity while exploring, such as the other end of a relation. The view stays
 * when it shows the entity; otherwise it is the first view that does, and when no view shows
 * it the view stays and only the details change.
 *
 * @throws Error when the plan has no such entity.
 */
export function drillTo(index: PlanIndex, from: Exploration, entity: string): Exploration {
  if (!index.entity(entity)) throw new Error(`The plan has no entity \`${entity}\` to explore.`);
  const views = viewsOf(index, entity);
  const keep = views.some((view) => view.id === from.view);
  // Another view is reached by a jump, not by a dive: no dive and no callout go with it.
  if (keep || views.length === 0) return { ...from, entity };
  return { entity, view: (views[0] as ViewChoice).id };
}

/**
 * The world while exploring. In the view the story shows, what the story shows stays, with the
 * selection and its neighbors added; in another view, the whole view is shown, with the states
 * of components the story has reached. The camera frames the whole view, or the region and the
 * callout of the hook the viewer opened. The selection is pointed at, the relations it takes
 * part in too, its neighbors keep half their emphasis, and the rest is dimmed as a spotlight
 * dims it; with no selection, nothing is dimmed.
 *
 * With `motion`, the state is on its way from `motion.from` to `exploration`: a callout
 * growing out of its region or shrinking back, or a dive or a rise between two views
 * (design 30, decision 16).
 */
export function exploreState(
  index: PlanIndex,
  position: Position,
  exploration: Exploration,
  options: StateOptions = {},
  motion?: HandMotion,
): WorldState {
  const base = stateAt(index, position, options);
  const settled = settledState(index, base, exploration, options);
  if (!motion || motion.progress >= 1) return settled;
  const from = settledState(index, base, motion.from, options);
  const progress = Math.max(0, motion.progress);
  if (motion.from.view === exploration.view) {
    const whole = wholeView(index, exploration.view);
    const camera = lerpRect(from.camera ?? whole, settled.camera ?? whole, progress);
    const reduced = options.reducedMotion === true;
    if (exploration.callout && exploration.callout !== motion.from.callout && settled.callout) {
      // A callout grows out of its region; with reduced motion the camera is there at once.
      return { ...settled, camera: reduced ? settled.camera : camera, callout: { ...settled.callout, progress, reduced } };
    }
    if (motion.from.callout && !exploration.callout && from.callout) {
      // It shrinks back into its region, and the camera returns to the whole view.
      return { ...settled, camera, callout: { ...from.callout, progress: 1 - progress, reduced } };
    }
    return settled;
  }
  return between(index, motion.from, exploration, from, settled, progress, options);
}

/** The frame while exploring: {@link exploreState}, drawn. */
export function exploreFrame(
  index: PlanIndex,
  position: Position,
  exploration: Exploration,
  options: FrameOptions = {},
  motion?: HandMotion,
): Frame {
  return compose(index, exploreState(index, position, exploration, options, motion), options);
}

/** The state of exploring once every motion has ended. */
function settledState(index: PlanIndex, base: WorldState, exploration: Exploration, options: StateOptions): WorldState {
  const view = exploration.view;
  const keys = index.keysOf(view);
  const own = base.transition === null && base.view === view;
  const shown: Record<string, number> = own ? { ...base.shown } : Object.fromEntries(keys.map((key) => [key, 1]));
  const opacity: Record<string, number> = own ? { ...base.opacity } : {};
  const hook = exploration.callout ? hookOf(index, view, exploration.callout) : undefined;
  const callout = view && hook?.callout ? { view, hook: hook.id, progress: 1, reduced: options.reducedMotion === true } : null;
  const common: WorldState = {
    ...base,
    view,
    shown,
    opacity,
    emphasis: {},
    dim: 0,
    camera: callout && hook ? calloutCamera(hook, wholeView(index, view)) : null,
    transition: null,
    highlight: [],
    callout,
    dives: exploration.dives ?? [],
  };
  const selected = exploration.entity;
  if (selected === null) return common;
  const emphasis: Record<string, number> = Object.fromEntries(keys.map((key) => [key, 0]));
  const raise = (key: string, amount: number) => {
    if (!keys.includes(key)) return;
    shown[key] = 1;
    opacity[key] = Math.max(opacity[key] ?? 1, 0.5);
    emphasis[key] = Math.max(emphasis[key] ?? 0, amount);
  };
  raise(selected, 1);
  for (const relation of index.plan.model.relations) {
    if (relation.from !== selected && relation.to !== selected) continue;
    const other = relation.from === selected ? relation.to : relation.from;
    if (!keys.includes(other)) continue;
    raise(other, NEIGHBOR);
    raise(relation.id, 1);
  }
  return { ...common, emphasis, dim: 1 };
}

/**
 * The state of a dive or a rise the viewer took, as the story's transition of the same
 * effect draws it: from the view left, through the region of the hook. A rise past several
 * levels shrinks through the region of the first dive it undoes. With reduced motion, or
 * with no region known, it is a crossfade.
 */
function between(
  index: PlanIndex,
  from: Exploration,
  to: Exploration,
  fromState: WorldState,
  toState: WorldState,
  progress: number,
  options: StateOptions,
): WorldState {
  const before = from.dives ?? [];
  const after = to.dives ?? [];
  const diving = after.length > before.length;
  const dive = diving ? after.at(-1) : before[after.length];
  const anchor = dive?.anchor ?? null;
  const effect = options.reducedMotion === true || anchor === null ? "crossfade" : diving ? "dive" : "rise";
  const toKeys = new Set(index.keysOf(to.view));
  const matched = index.keysOf(from.view).filter((key) => toKeys.has(key) && index.entity(key) !== undefined);
  const shown = { ...fromState.shown };
  for (const [key, value] of Object.entries(toState.shown)) shown[key] = Math.max(shown[key] ?? 0, value);
  return {
    ...fromState,
    shown,
    opacity: { ...toState.opacity, ...fromState.opacity },
    emphasis: {},
    dim: 0,
    callout: null,
    highlight: [],
    camera: fromState.camera,
    transition: { from: from.view, to: to.view as string, effect, matched, progress, anchor },
    // A rise reads the dive it undoes last, for the camera it returns to.
    dives: diving ? before : before.slice(0, after.length + 1),
  };
}

/**
 * What the player tells about an entity at a position: its title, description, the text of
 * its state, its relations, the views that show it and the evidence it cites.
 *
 * @example
 * detailsOf(osi, position, "transport").relations[0]?.sentence; // "TCP/IP transport layer covers Transport"
 *
 * @throws Error when the plan has no such entity.
 */
export function detailsOf(index: PlanIndex, position: Position, entity: string, options: StateOptions = {}): EntityDetails {
  const found = index.entity(entity);
  if (!found) throw new Error(`The plan has no entity \`${entity}\` to explore.`);
  let state: string | null = null;
  if (index.component(found.component)) {
    const change = stateAt(index, position, options).states[entity];
    const name = change ? change.to : index.initialState(entity);
    state = name === undefined ? null : index.stateText(entity, name);
  }
  const relations: RelatedEntity[] = [];
  for (const relation of index.plan.model.relations) {
    if (relation.from !== entity && relation.to !== entity) continue;
    const other = relation.from === entity ? relation.to : relation.from;
    relations.push({
      relation: relation.id,
      sentence: nameOf(index, relation.id) ?? relation.id,
      entity: other,
      title: nameOf(index, other) ?? other,
    });
  }
  return {
    entity,
    title: found.title ?? found.id,
    description: found.description ? found.description : null,
    state,
    relations,
    views: viewsOf(index, entity),
    evidence: evidenceOf(index, found.evidence),
  };
}
