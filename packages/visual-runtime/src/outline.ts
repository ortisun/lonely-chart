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
    // A part of a Mermaid file's backdrop is shown from the first frame (design 23).
    const present = node.backdrop ? node.opacity : (state.shown[node.key] ?? 0) * (state.opacity[node.key] ?? 1);
    // A frame is not read: its members are, each in its place.
    if (present < 0.5 || node.shape === "connector" || node.shape === "frame") continue;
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
    const view = key.slice(0, slash);
    const appearance = index.appearance(view, key.slice(slash + 1));
    // A part of a Mermaid file is read by its label in the file (design 23).
    const written = appearance?.properties["text"] ?? appearance?.part?.text;
    if (typeof written === "string" && written !== "") return written;
    // A group is read as its members, which is what a viewer sees of it.
    const members = memberNames(index, key);
    return members.length > 0 ? members.join(", ") : undefined;
  }
  return undefined;
}

/**
 * The members of `key` when it is a group without a text of its own, read as a viewer sees
 * it; `undefined` for anything else.
 */
function groupMembers(index: PlanIndex, key: string): string[] | undefined {
  const slash = key.indexOf("/");
  if (slash <= 0) return undefined;
  const view = key.slice(0, slash);
  const written = index.appearance(view, key.slice(slash + 1))?.properties["text"];
  if (typeof written === "string" && written !== "") return undefined;
  const members = index.members(view, key);
  return members.length > 0 ? members : undefined;
}

/**
 * The names of a group's members, a group inside it read as its members in turn, each name
 * once; empty when a member has no name to read.
 */
function memberNames(index: PlanIndex, key: string, seen = new Set<string>()): string[] {
  if (seen.has(key)) return [];
  seen.add(key);
  const found: string[] = [];
  for (const member of groupMembers(index, key) ?? []) {
    const named = groupMembers(index, member) ? memberNames(index, member, seen) : [nameOf(index, member)];
    if (named.length === 0 || named.some((name) => name === undefined)) return [];
    found.push(...(named as string[]));
  }
  return [...new Set(found)];
}

function names(index: PlanIndex, targets: readonly string[], view: string | null): string {
  // A group in a list is read as its members in the same list, so a member that two groups
  // share is named once.
  const found = targets.flatMap((target) => {
    const key = index.resolve(target, view);
    const members = groupMembers(index, key) ? memberNames(index, key) : [];
    return members.length > 0 ? members : [nameOf(index, key) ?? target];
  });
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
    case "pan":
      return `Pans to ${names(index, step.targets, view)}.`;
    case "set-state": {
      const entity = index.resolve(step.target, view);
      return `${nameOf(index, entity) ?? step.target} becomes ${index.stateText(entity, step.state)}.`;
    }
    case "set":
      return `Sets ${step.signal} to ${step.to}.`;
    case "transition":
      if (step.effect === "dive") return `Dives into ${viewTitle(index, step.to)}.`;
      if (step.effect === "rise") return `Rises to ${viewTitle(index, step.to)}.`;
      return `Changes to the view ${step.to}.`;
    case "open-hook": {
      const hook = index.view(step.view)?.hooks?.find((each) => each.id === step.hook);
      return `Opens ${hook?.caption ?? (hook ? viewTitle(index, hook.target) : step.hook)}.`;
    }
    case "close-hook": {
      const hook = index.view(step.view)?.hooks?.find((each) => each.id === step.hook);
      return `Closes ${hook?.caption ?? (hook ? viewTitle(index, hook.target) : step.hook)}.`;
    }
  }
}

/** The title of a view, or its identifier when it writes none. */
function viewTitle(index: PlanIndex, view: string): string {
  const title = index.view(view)?.properties["title"];
  return typeof title === "string" ? title : view;
}
