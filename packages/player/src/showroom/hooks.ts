// The tile of hooks opened by hand in the showroom's section Hooks (design 30, decision 16):
// where a viewer ends who, from the start of a story, dives through the first dive of each
// view as deep as the hooks go, with the breadcrumb and the words of the marks of the first
// view, as the player's marks and outline give them, and what the outline says when the
// story itself dives, in the same words as the breadcrumb.
import type { Plan } from "@lonely-chart/contracts";
import { type Exploration, type PlanIndex, type Position, hooksIn, openHook, outlineAt, pathTo, storyHooks, trail } from "@lonely-chart/visual-runtime";

/** Where a viewer ends who dives by hand, and what the player shows them on the way. */
export interface HandTour {
  /** The start of the story, where the viewer paused. */
  readonly position: Position;
  /** Where the dives end. */
  readonly exploration: Exploration;
  /** The titles of the breadcrumb there. */
  readonly breadcrumb: readonly string[];
  /** The words of the marks of the first view. */
  readonly marks: readonly string[];
  /** What the outline says of the dives and rises of the first scene of the story that has one. */
  readonly said: readonly string[];
}

/** The most dives the tour takes, the depth a chain of dives may have (design 30, decision 14). */
const MAX_DIVES = 3;

/**
 * The tour of hooks by hand of a plan: from the start of its first story, the first dive of
 * each view, as deep as they go. Undefined when the first view has no dive.
 *
 * @example
 * handTour(index)?.breadcrumb; // ["Journey", "Process", "Check the return"] for fixture 134
 */
export function handTour(index: PlanIndex): HandTour | undefined {
  const first = index.plan.stories[0];
  const scene = first?.scenes[0];
  if (!first || !scene || !hasDive(index.plan)) return undefined;
  const position: Position = { story: first.id, path: [scene.id], timeMs: 0 };
  const start = storyHooks(index, position);
  let here = start;
  for (let depth = 0; depth < MAX_DIVES; depth += 1) {
    const dive = hooksIn(index, here.view).find((hook) => hook.kind === "dive");
    if (!dive) break;
    here = openHook(index, here, dive.id);
  }
  return {
    position,
    exploration: here,
    breadcrumb: trail(index, here.view, here.dives ?? []).map((crumb) => crumb.title),
    marks: hooksIn(index, start.view).map((hook) => hook.label),
    said: storySaid(index, first.id),
  };
}

/** The outline's sentences of the dives and rises of the first scene of a story that has one. */
function storySaid(index: PlanIndex, story: string): string[] {
  const found = index.story(story);
  const scene = found?.scenes.find((each) => each.steps.some((step) => step.action === "transition" && (step.effect === "dive" || step.effect === "rise")));
  const path = found && scene ? pathTo(found, scene.id) : undefined;
  if (!scene || !path) return [];
  return outlineAt(index, { story, path, timeMs: scene.durationMs }).changes.filter((sentence) => sentence.startsWith("Dives into ") || sentence.startsWith("Rises to "));
}

/** Whether the first view of a plan's first story has a hook that dives. */
export function hasDive(plan: Plan): boolean {
  const view = plan.stories[0]?.scenes[0]?.view ?? plan.views[0]?.id;
  return plan.views.find((each) => each.id === view)?.hooks?.some((hook) => hook.kind === "dive") ?? false;
}
