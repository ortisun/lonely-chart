// The actions the inspector's "In this scene" adds (design 10, decision 21): with a box
// selected, Show it or Hide it, Put it in the spotlight, Move it, Change its state and Zoom to
// it; with nothing selected, a wait, a zoom out and a choice. Each is one `add` to the actions of the
// scene on screen, after the moment the canvas shows, so it plays where the person is looking.
// This module holds no state: it reads the plan and writes the operation.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { PlanIndex, frameAt, keyOf, pathTo, sceneTitle } from "@lonely-chart/visual-runtime";

import { wayOnOf } from "./storyboard.ts";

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

/** What "Add a choice" writes: the operations, the scene it adds, and what is said once added. */
export interface AddedChoice {
  readonly operations: readonly Operation[];
  /** The identifier of the scene the new choice leads to. */
  readonly scene: string;
  readonly done: string;
}

/** The words of the choice "Add a choice" writes, and the title of its scene. */
export const NEW_CHOICE = "Another way";

/**
 * What "Add a choice" writes for the scene on screen (design 10, decision 21): a new scene,
 * written right after it, that returns to where the main path goes on, and a choice that leads
 * to it, beside a choice "Continue" to the way on when the scene offered none. A `next` the
 * scene writes, `nextWritten`, gives way to its choices. Refused, with the reason, at the end of
 * the story, where a choice has nowhere to come back to, and for a scene of a generated layer.
 *
 * @example
 * choiceOperations(osi, { story: "main", scene: "two-hosts" }, false).scene; // "another-way"
 */
export function choiceOperations(plan: Plan, place: Place, nextWritten: boolean): AddedChoice | { readonly refused: string } {
  const story = plan.stories.find((each) => each.id === place.story);
  const scene = story?.scenes.find((each) => each.id === place.scene);
  if (!story || !scene) return { refused: "There is no scene on the canvas to add a choice to." };
  if (generated(scene)) return { refused: GENERATED };
  const on = wayOnOf(story.scenes, scene.id);
  const back = story.scenes.find((each) => each.id === on);
  if (!on || !back) return { refused: `${sceneTitle(scene)} ends the story, so a choice would have nowhere to come back to. Add a scene after it first.` };
  const taken = new Set(story.scenes.map((each) => each.id));
  let id = "another-way";
  for (let n = 2; taken.has(id); n += 1) id = `another-way-${n}`;
  const title = id === "another-way" ? NEW_CHOICE : `${NEW_CHOICE} ${id.slice("another-way-".length)}`;
  const path = `stories/${story.id}/scenes/${scene.id}`;
  const at = story.scenes.findIndex((each) => each.id === scene.id);
  const operations: Operation[] = [];
  if (nextWritten && scene.choices.length === 0) operations.push({ op: "remove", path: `${path}/next` });
  operations.push({ op: "add", path: `stories/${story.id}/scenes`, position: at + 2, value: { source: `{id: ${id}, title: ${title}, next: ${on}, actions: [{wait: 1s}]}` } });
  operations.push(
    scene.choices.length === 0
      ? { op: "set", path: `${path}/choices`, value: { source: `[{label: Continue, scene: ${on}}, {label: ${title}, scene: ${id}}]` } }
      : { op: "add", path: `${path}/choices`, value: { source: `{label: ${title}, scene: ${id}}` } },
  );
  return {
    operations,
    scene: id,
    done: `Added the choice ${title} to ${sceneTitle(scene)}: it leads to the new scene ${title}, which returns to ${sceneTitle(back)}. Change their words in the code.`,
  };
}

/** What is said of a scene of a generated layer, whose actions are not in the author's file. */
export const GENERATED = "This scene comes from a generated layer; tell the story in a scene of your own.";

/** Whether a scene comes from a generated layer: it has steps, and no text of the file wrote any. */
export function generated(scene: { readonly steps: readonly { readonly source?: string | null }[] }): boolean {
  return scene.steps.length > 0 && scene.steps.every((step) => !step.source);
}
