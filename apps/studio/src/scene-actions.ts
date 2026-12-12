// The actions the inspector's "In this scene" adds (design 10, decision 21): with a box
// selected, Show it or Hide it, Put it in the spotlight, Move it, Change its state and Zoom to
// it; with nothing selected, a wait and a zoom out. Each is one `add` to the actions of the
// scene on screen, after the moment the canvas shows, so it plays where the person is looking.
// This module holds no state: it reads the plan and writes the operation.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { PlanIndex, frameAt, keyOf, pathTo } from "@lonely-chart/visual-runtime";

import { movable } from "./move.ts";

/** A scene of a story. */
export interface Place {
  readonly story: string;
  readonly scene: string;
}

/** An action the inspector offers to add: its button, the text of the action, and what is said once it is added. */
export interface Offered {
  readonly label: string;
  /** The item added to the scene's `actions`, as LCL. */
  readonly source: string;
  readonly done: string;
}

/** Where an action added at a moment goes: the list, the position counted from 1 (the end when null), and the words for it. */
export interface Insertion {
  readonly list: string;
  readonly position: number | null;
  readonly where: string;
}

/**
 * Where a new action goes at the moment after `moment`, the source of an action of the scene,
 * or at the end of the scene when null: after the item of `actions` that holds that action,
 * a group of `together` counting as one item.
 *
 * @example
 * insertionAt({ story: "main", scene: "seven-layers" }, "stories/main/scenes/seven-layers/actions/#5", "Reveal Transport");
 * // { list: "stories/main/scenes/seven-layers/actions", position: 6, where: "New actions go after Reveal Transport." }
 */
export function insertionAt(place: Place, moment: string | null, label: string | null): Insertion {
  const list = `stories/${place.story}/scenes/${place.scene}/actions`;
  const item = moment?.startsWith(`${list}/#`) ? Number(moment.slice(list.length + 2).split("/")[0]) : Number.NaN;
  if (!Number.isInteger(item) || item < 1) return { list, position: null, where: "New actions go at the end of the scene." };
  return { list, position: item + 1, where: `New actions go after ${label ?? "that action"}.` };
}

/** The operation that adds `offered` where `insertion` says. */
export function addOperation(insertion: Insertion, offered: Offered): Operation {
  return { op: "add", path: insertion.list, ...(insertion.position === null ? {} : { position: insertion.position }), value: { source: offered.source } };
}

/** The actions offered with nothing selected: a wait of one second and a zoom out to the whole view. */
export function sceneActions(): Offered[] {
  return [
    { label: "Wait 1 second", source: "wait: 1s", done: "Added a wait of 1 second." },
    { label: "Zoom out to the whole view", source: "zoom: {}", done: "Added Zoom out to the whole view." },
  ];
}

/**
 * The actions offered for the box `part`, the path of an appearance of the view on screen at
 * `timeMs` of the scene (its end when null): Show it when it is not seen then,
 * otherwise Hide it; Put it in the spotlight; Move it, ending where it stands, when a drag
 * could move it; Change its state, to the next state of its component, when it has one with
 * two states or more; Zoom to it. Null when `part` is not such a box.
 *
 * @example
 * offeredFor(osi, { story: "main", scene: "down-the-sender" }, "views/hosts/appearances/message", 1500).map((each) => each.label);
 * // ["Hide it", "Put it in the spotlight", "Move it", "Change its state", "Zoom to it"]
 */
export function offeredFor(plan: Plan, place: Place, part: string, timeMs: number | null): Offered[] | null {
  const story = plan.stories.find((each) => each.id === place.story);
  const scene = story?.scenes.find((each) => each.id === place.scene);
  const [root, viewId, , name] = part.split("/");
  const view = plan.views.find((each) => each.id === viewId);
  const appearance = view?.appearances.find((each) => each.name === name);
  if (!story || !scene || root !== "views" || !view || !appearance || !name || appearance.relation) return null;
  const at = timeMs ?? scene.durationMs;
  // The view on screen at that moment, which a change of view may have made another than the scene's first.
  const frame = frameAt(new PlanIndex(plan), { story: story.id, path: pathTo(story, scene.id) ?? [scene.id], timeMs: at });
  if (frame.view !== view.id) return null;
  const key = keyOf(view.id, appearance);
  const entity = appearance.entity ? plan.model.entities.find((each) => each.id === appearance.entity) : undefined;
  const title = entity?.title ?? name;
  const seen = (frame.nodes.find((node) => node.key === key)?.opacity ?? 0) > 0;
  const offered: Offered[] = [
    seen ? { label: "Hide it", source: `hide: ${name}`, done: `Added Hide ${title}.` } : { label: "Show it", source: `reveal: ${name}`, done: `Added Reveal ${title}.` },
    { label: "Put it in the spotlight", source: `spotlight: ${name}`, done: `Added Spotlight ${title}.` },
  ];
  const standing = movable(plan, view.id, story.id, scene.id, key, timeMs);
  if ("at" in standing && !appearance.members) {
    const [x, y] = standing.at;
    offered.push({ label: "Move it", source: `move: {target: ${name}, to: [${x}, ${y}]}`, done: `Added Move ${title} to ${x}, ${y}. Drag it to where the move takes it.` });
  }
  const component = entity?.component ? plan.model.components.find((each) => each.id === entity.component) : undefined;
  if (component && component.states.length > 1) {
    // The state at that moment: the last set-state of it started before then, on the way here, otherwise the initial one.
    let state = component.initial ?? component.states[0]?.name ?? "";
    for (const id of pathTo(story, scene.id) ?? [scene.id]) {
      const walked = story.scenes.find((each) => each.id === id);
      for (const step of walked?.steps ?? []) {
        if (step.action === "set-state" && step.target === key && (id !== scene.id || step.startMs < at)) state = step.state;
      }
    }
    const index = component.states.findIndex((each) => each.name === state);
    const next = component.states[(index + 1) % component.states.length]?.name ?? state;
    offered.push({ label: "Change its state", source: `set-state: {target: ${name}, state: ${next}}`, done: `Added Set ${title} to the state ${next}.` });
  }
  offered.push({ label: "Zoom to it", source: `zoom: {target: ${name}}`, done: `Added Zoom to ${title}.` });
  return offered;
}
