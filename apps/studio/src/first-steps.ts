// The first steps of a blank canvas (design 10, decision 22): a checklist that ticks itself
// from the document, never from what was clicked, so a step done in the code is ticked as one
// done on the canvas, and an undo unticks it. Three steps teach the three ideas of a story: a
// thing, a relation between two things, and a scene in which something arrives. The list is
// offered only to a document that was blank when it was first opened, and is kept per
// document in the browser: open, folded to one line, or closed once every step is done. This
// module holds no state of its own: it reads the plan and the kept value.
import type { Plan } from "@lonely-chart/contracts";

/** One step of the checklist. */
export interface FirstStep {
  readonly id: "thing" | "connection" | "scene";
  /** The step, as the list says it. */
  readonly label: string;
  /** How to do it in the studio, shown under the next step not yet done. */
  readonly how: string;
  readonly done: boolean;
}

/** How the checklist shows for a document: open, folded to one line, or closed for good. */
export type FirstStepsState = "open" | "folded" | "closed";

/** The key of `localStorage` that keeps the state of the checklist of each document, by its path. */
export const FIRST_STEPS_PREFERENCE = "lonely-chart:studio:first-steps";

/** How many documents the kept value remembers; the oldest is forgotten past it. */
export const FIRST_STEPS_KEPT = 50;

/**
 * The three steps, each ticked from the plan: a canvas view shows an entity; a view draws a
 * relation; a scene after the first scene of its story reveals something.
 *
 * @example
 * firstSteps(blank).map((step) => step.done); // [false, false, false]
 * firstSteps(osi).every((step) => step.done); // true
 */
export function firstSteps(plan: Plan): FirstStep[] {
  const shown = plan.views.flatMap((view) => (view.kind === "canvas" ? view.appearances : []));
  const thing = shown.some((appearance) => Boolean(appearance.entity));
  const connection = plan.views.some((view) => view.appearances.some((appearance) => Boolean(appearance.relation)));
  const scene = plan.stories.some((story) => story.scenes.slice(1).some((each) => each.steps.some((step) => step.action === "reveal")));
  return [
    { id: "thing", label: "Add your first thing", how: "Choose Box in the tools over the canvas, or press R, and click where it goes. Enter names it.", done: thing },
    { id: "connection", label: "Connect it to another", how: "Add a second box, select the first, press A and choose the second.", done: connection },
    { id: "scene", label: "Make it appear in a scene", how: "Press Add a scene in the storyboard, then add a box: it arrives in the new scene.", done: scene },
  ];
}

/**
 * Whether a plan is a blank canvas: no view shows anything yet. Only a document blank when it
 * is first opened is offered the checklist.
 *
 * @example
 * isBlank(blank); // true
 */
export function isBlank(plan: Plan): boolean {
  return plan.views.every((view) => view.appearances.length === 0);
}

/** The kept states, by the path of their document, oldest first. */
type Kept = Record<string, FirstStepsState>;

/** The kept states, or none when the value cannot be read. */
function readKept(storage: Pick<Storage, "getItem"> | null | undefined): Kept {
  try {
    const kept = JSON.parse(storage?.getItem(FIRST_STEPS_PREFERENCE) ?? "null") as unknown;
    if (!kept || typeof kept !== "object" || Array.isArray(kept)) return {};
    return Object.fromEntries(Object.entries(kept).filter((entry): entry is [string, FirstStepsState] => entry[1] === "open" || entry[1] === "folded" || entry[1] === "closed"));
  } catch {
    return {};
  }
}

/**
 * The state kept for the document at `path`, or null when none is kept.
 *
 * @example
 * keptFirstSteps(localStorage, "tea.lcl"); // "folded"
 */
export function keptFirstSteps(storage: Pick<Storage, "getItem"> | null | undefined, path: string): FirstStepsState | null {
  return readKept(storage)[path] ?? null;
}

/**
 * Keep `state` for the document at `path`, forgetting the oldest document past
 * {@link FIRST_STEPS_KEPT}. A storage that refuses the write is ignored: the checklist then
 * shows as it would on a first visit.
 */
export function keepFirstSteps(storage: Pick<Storage, "getItem" | "setItem"> | null | undefined, path: string, state: FirstStepsState): void {
  const kept = readKept(storage);
  delete kept[path];
  kept[path] = state;
  const entries = Object.entries(kept).slice(-FIRST_STEPS_KEPT);
  try {
    storage?.setItem(FIRST_STEPS_PREFERENCE, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // A full or refused storage keeps nothing.
  }
}
