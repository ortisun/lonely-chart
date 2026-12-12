// What a golden presentation uses of the language, as the showroom lists it under its tile:
// a view the compiler laid out, the groups of its views, the actions of its scenes, the effects of its transitions, and its
// checkpoints and choices. A story shows its capabilities by playing them; the list says which
// ones to look for.
import type { Plan } from "@lonely-chart/contracts";

/** The words of each action, in the order the showroom lists them. */
const ACTIONS: readonly (readonly [string, string])[] = [
  ["reveal", "reveal"],
  ["hide", "hide"],
  ["fade", "fade"],
  ["spotlight", "spotlight"],
  ["move", "move"],
  ["zoom", "zoom"],
  ["pan", "pan"],
  ["set-state", "states of a component"],
  ["set", "signals"],
];

/**
 * The capabilities a plan uses, in a fixed order: `automatic layout` when the compiler placed
 * a box of a view, `groups` when a view has one, then each
 * action its scenes use, then each effect of its transitions, then `checkpoints` and
 * `choices` when a scene has them.
 *
 * @example
 * storyFeatures(osiPlan);
 * // ["groups", "reveal", "spotlight", "move", "zoom", "pan", "states of a component", "morph", "checkpoints"]
 */
export function storyFeatures(plan: Plan): string[] {
  const steps = plan.stories.flatMap((story) => story.scenes.flatMap((scene) => scene.steps));
  const scenes = plan.stories.flatMap((story) => story.scenes);
  const actions = new Set(steps.map((step) => step.action));
  const effects = new Set(steps.flatMap((step) => (step.action === "transition" ? [step.effect] : [])));
  return [
    ...(plan.views.some((view) => view.appearances.some((appearance) => appearance.placed)) ? ["automatic layout"] : []),
    ...(plan.views.some((view) => view.appearances.some((appearance) => appearance.members)) ? ["groups"] : []),
    ...ACTIONS.filter(([action]) => actions.has(action as never)).map(([, words]) => words),
    ...(["morph", "crossfade", "zoom", "cut"] as const).filter((effect) => effects.has(effect)).map((effect) => (effect === "zoom" ? "zoom between views" : effect)),
    ...(scenes.some((scene) => scene.checkpoints.length > 0) ? ["checkpoints"] : []),
    ...(scenes.some((scene) => scene.choices.length > 0) ? ["choices"] : []),
  ];
}
