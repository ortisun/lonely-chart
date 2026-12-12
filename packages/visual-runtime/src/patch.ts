import type { Appearance, Document, Model, PatchChange, Plan, Scene, Story, View } from "@lonely-chart/contracts";

/**
 * Apply the patch of a transaction to a plan (design 10, contract 4). Each change replaces one
 * whole part, found by its identifier: the document, the model, a view by its `id`, an
 * appearance by its `name` in its view, a story by its `id`, a scene by its `id` in its story,
 * or the whole plan. Gives a new plan that shares every part the patch did not touch, so a
 * renderer can tell what changed by identity; the plan given is not changed.
 *
 * Throws when a change names a part the plan does not have, which means the patch was made
 * against another plan: showing a plan that is wrong would be worse than stopping.
 *
 * @example
 * const after = applyPatch(plan, [{ change: "appearance", view: "v", appearance: { ...pod, at: [100, 80] } }]);
 */
export function applyPatch(plan: Plan | null, patch: readonly PatchChange[]): Plan {
  let current = plan;
  for (const change of patch) {
    if (change.change === "plan") {
      current = change.plan as unknown as Plan;
      continue;
    }
    if (!current) throw new Error("The patch changes a part of a plan, but there is no plan yet.");
    current = applyChange(current, change);
  }
  if (!current) throw new Error("The patch changes a part of a plan, but there is no plan yet.");
  return current;
}

function applyChange(plan: Plan, change: Exclude<PatchChange, { change: "plan" }>): Plan {
  switch (change.change) {
    case "document":
      return { ...plan, document: change.document as unknown as Document };
    case "model":
      return { ...plan, model: change.model as unknown as Model };
    case "view": {
      const view = change.view as unknown as View;
      return { ...plan, views: replace(plan.views, (v) => v.id === view.id, view, `the view \`${view.id}\``) };
    }
    case "appearance": {
      const appearance = change.appearance as unknown as Appearance;
      const view = find(plan.views, (v) => v.id === change.view, `the view \`${change.view}\``);
      const appearances = replace(
        view.appearances,
        (a) => a.name === appearance.name,
        appearance,
        `the appearance \`${appearance.name}\` in the view \`${change.view}\``,
      );
      return { ...plan, views: replace(plan.views, (v) => v === view, { ...view, appearances }, "") };
    }
    case "story": {
      const story = change.story as unknown as Story;
      return { ...plan, stories: replace(plan.stories, (s) => s.id === story.id, story, `the story \`${story.id}\``) };
    }
    case "scene": {
      const scene = change.scene as unknown as Scene;
      const story = find(plan.stories, (s) => s.id === change.story, `the story \`${change.story}\``);
      const scenes = replace(
        story.scenes,
        (s) => s.id === scene.id,
        scene,
        `the scene \`${scene.id}\` in the story \`${change.story}\``,
      );
      return { ...plan, stories: replace(plan.stories, (s) => s === story, { ...story, scenes }, "") };
    }
  }
}

function find<T>(items: readonly T[], matches: (item: T) => boolean, what: string): T {
  const found = items.find(matches);
  if (found === undefined) throw new Error(`The patch names ${what}, which the plan does not have.`);
  return found;
}

function replace<T>(items: readonly T[], matches: (item: T) => boolean, by: T, what: string): T[] {
  const at = items.findIndex(matches);
  if (at < 0) throw new Error(`The patch names ${what}, which the plan does not have.`);
  const copy = [...items];
  copy[at] = by;
  return copy;
}
