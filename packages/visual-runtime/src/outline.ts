import type { Step } from "@lonely-chart/contracts";

import { compose } from "./frame.ts";
import type { PlanIndex } from "./plan.ts";
import { type Position, type StateOptions, stateAt } from "./state.ts";
import { sceneTitle } from "./story.ts";

/**
 * What a screen reader reads beside the canvas (design 2, decision 8): the scene, what is
 * shown, and what the scene has done so far.
 */
export interface Outline {
  readonly scene: string;
  readonly shown: readonly string[];
  readonly changes: readonly string[];
}

/** The outline of a story at a position. */
export function outlineAt(index: PlanIndex, position: Position, options: StateOptions = {}): Outline {
  const story = index.story(position.story);
  const scene = index.scene(story, position.path.at(-1) as string);
  const state = stateAt(index, position, options);
  const frame = compose(index, state);
  const shown: string[] = [];
  for (const node of frame.nodes) {
    // A node a spotlight dims is still shown; one that is still appearing is not yet.
    const present = (state.shown[node.key] ?? 0) * (state.opacity[node.key] ?? 1);
    if (present < 0.5 || node.shape === "connector") continue;
    const name = nameOf(index, node.key) ?? node.labels.at(-1)?.text;
    if (name && !shown.includes(name)) shown.push(name);
  }
  const view = state.view;
  const changes = scene.steps
    .filter((step) => step.startMs <= position.timeMs)
    .map((step) => describe(index, step, view));
  return { scene: sceneTitle(scene), shown, changes };
}

/** The title of an entity, or the text of an appearance of its own, by key. */
export function nameOf(index: PlanIndex, key: string): string | undefined {
  const entity = index.entity(key);
  if (entity) return entity.title ?? entity.id;
  const relation = index.relation(key);
  if (relation) {
    const end = (id: string) => index.entity(id)?.title ?? id;
    return `${end(relation.from)} ${relation.label ?? "leads to"} ${end(relation.to)}`;
  }
  const slash = key.indexOf("/");
  if (slash > 0) {
    const appearance = index.appearance(key.slice(0, slash), key.slice(slash + 1));
    const written = appearance?.properties["text"];
    return typeof written === "string" && written !== "" ? written : undefined;
  }
  return undefined;
}

function names(index: PlanIndex, targets: readonly string[], view: string | null): string {
  const found = targets.map((target) => nameOf(index, index.resolve(target, view)) ?? target);
  return [...new Set(found)].join(", ");
}

function describe(index: PlanIndex, step: Step, view: string | null): string {
  switch (step.action) {
    case "reveal":
      return `Shows ${names(index, step.targets, view)}.`;
    case "hide":
      return `Hides ${names(index, step.targets, view)}.`;
    case "spotlight":
      return `Points at ${names(index, step.targets, view)}.`;
    case "fade":
      return `Fades ${names(index, step.targets, view)}.`;
    case "move":
      return `Moves ${names(index, step.targets, view)}.`;
    case "zoom":
      return step.targets.length === 0 ? "Shows the whole view." : `Zooms to ${names(index, step.targets, view)}.`;
    case "set-state": {
      const entity = index.resolve(step.target, view);
      return `${nameOf(index, entity) ?? step.target} becomes ${index.stateText(entity, step.state)}.`;
    }
    case "set":
      return `Sets ${step.signal} to ${step.to}.`;
    case "transition":
      return `Changes to the view ${step.to}.`;
  }
}
