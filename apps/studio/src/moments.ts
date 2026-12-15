// The moments of a scene (design 10, decision 21): the inspector's "In this scene" lists the
// actions of the scene on the canvas, each with when it starts and how long it lasts, and the
// moment after each one is a time the canvas can show. This module holds no state: it reads
// the steps of the plan, each naming the action of the text that wrote it, and says them in
// words.
import type { Plan, Step } from "@lonely-chart/contracts";

/** An action of a scene, and the moment after it. */
export interface Moment {
  /** The path of the action in the document, as a transaction names it. */
  readonly source: string;
  /** The name of the action, such as `move`: under it, `describe` gives the action's keys. */
  readonly action: string;
  /** What the action does, in words: "Reveal Application". */
  readonly label: string;
  readonly startMs: number;
  readonly durationMs: number;
  /** The moment after it, in milliseconds from the start of the scene. */
  readonly endMs: number;
}

/** The name a person reads for a target: the title of its entity, the label of its relation, or its last word. */
function nameOf(plan: Plan, key: string): string {
  const last = key.split("/").pop() ?? key;
  const entity = plan.model.entities.find((each) => each.id === last);
  if (entity) return entity.title ?? last;
  const relation = plan.model.relations.find((each) => each.id === last);
  if (relation) return relation.label ?? last;
  const words = last.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Names joined as a person says them: "A", "A and B", "A, B and C", "A, B and 4 more". */
function listed(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length > 3) return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * What a step does, in words.
 *
 * @example
 * actionLabel(plan, { action: "reveal", targets: ["application"], ... }); // "Reveal Application"
 * actionLabel(plan, { action: "move", targets: ["message"], to: [560, 270], ... }); // "Move Message to 560, 270"
 */
export function actionLabel(plan: Plan, step: Step): string {
  const names = "targets" in step ? listed(step.targets.map((key) => nameOf(plan, key))) : "";
  switch (step.action) {
    case "reveal":
      return `Reveal ${names}`;
    case "hide":
      return `Hide ${names}`;
    case "spotlight":
      return `Spotlight ${names}`;
    case "fade":
      return `Fade ${names} to ${Math.round(step.to * 100)}%`;
    case "move":
      return `Move ${names} to ${step.to[0]}, ${step.to[1]}`;
    case "zoom":
      return step.targets.length === 0 ? "Zoom out to the whole view" : `Zoom to ${names}`;
    case "pan":
      return `Pan to ${names}`;
    case "transition":
      if (step.effect === "dive") return `Dive into the view ${step.to}`;
      if (step.effect === "rise") return `Rise back to the view ${step.to}`;
      return `Change to the view ${step.to}, by ${step.effect}`;
    case "open-hook":
      return `Open the hook ${step.hook}`;
    case "close-hook":
      return `Close the hook ${step.hook}`;
    case "set-state":
      return `Set ${nameOf(plan, step.target)} to the state ${step.state}`;
    case "set":
      return `Set ${step.signal} to ${step.to}`;
  }
}

/**
 * The actions of a scene as moments, in the order of the timeline; an action the plan staged
 * without text has no source and is left out.
 *
 * @example
 * momentsOf(plan, { story: "main", scene: "seven-layers" })[1]; // { source: "stories/main/scenes/seven-layers/actions/#2", action: "reveal", label: "Reveal Application", startMs: 500, durationMs: 400, endMs: 900 }
 */
export function momentsOf(plan: Plan, place: { readonly story: string; readonly scene: string } | null): Moment[] {
  if (!place) return [];
  const scene = plan.stories.find((story) => story.id === place.story)?.scenes.find((each) => each.id === place.scene);
  return (scene?.steps ?? []).flatMap((step) =>
    step.source ? [{ source: step.source, action: step.action, label: actionLabel(plan, step), startMs: step.startMs, durationMs: step.durationMs, endMs: step.startMs + step.durationMs }] : [],
  );
}

/**
 * When a moment starts and how long it lasts, as its row says them.
 *
 * @example
 * timingLabel({ startMs: 500, durationMs: 400 }); // "at 0.5 s · 400 ms"
 */
export function timingLabel(moment: Pick<Moment, "startMs" | "durationMs">): string {
  const seconds = (ms: number) => `${(Math.round(ms / 100) / 10).toFixed(1)} s`;
  const length = moment.durationMs < 1000 ? `${moment.durationMs} ms` : seconds(moment.durationMs);
  return `at ${seconds(moment.startMs)} · ${length}`;
}

/** What is said when the canvas moves to a moment, or back to the end of the scene. */
export function spokenMoment(moment: Moment | null): string {
  return moment ? `The canvas shows the moment after ${moment.label}, at ${(Math.round(moment.endMs / 100) / 10).toFixed(1)} seconds.` : "The canvas shows the end of the scene.";
}
