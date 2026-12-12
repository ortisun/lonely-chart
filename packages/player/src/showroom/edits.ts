// The edits the showroom shows: a golden presentation drawn before and after the patch of an
// edit, as the studio's canvas will redraw it. The patch has the form the compiler's session
// gives (design 10, contract 4), and `applyPatch` of the runtime applies it.
import type { PatchChange, Plan } from "@lonely-chart/contracts";
import { PlanIndex, appearanceAt, applyPatch, frameAt, keyOf } from "@lonely-chart/visual-runtime";

/** How far the drag of the showroom moves a box, in scene units. */
export const DRAG_DISTANCE = 160;

/** A drag shown in the showroom: the plan before, the patch, and the plan after it. */
export interface ShownDrag {
  /** The transaction a canvas sends for the drag, as text. */
  readonly operation: string;
  readonly patch: readonly PatchChange[];
  readonly before: Plan;
  readonly after: Plan;
  /** The story and the scene whose end both stills show. */
  readonly story: string;
  readonly scene: string;
  /** The key of the box that moves, as a frame names it. */
  readonly key: string;
}

/**
 * The drag of the first box of an entity drawn at the end of the first scene of a plan, `DRAG_DISTANCE`
 * units to the right: the patch replaces that one appearance, with its new `at`, and every
 * other part of the plan stays the same object. `null` when the first scene draws no box
 * of an entity with a place.
 *
 * @example
 * dragOfFirstBox(plan)?.operation; // "set views/<view>/appearances/<name>/at [<x + 160>, <y>]"
 */
export function dragOfFirstBox(plan: Plan): ShownDrag | null {
  const story = plan.stories[0];
  const scene = story?.scenes[0];
  if (!story || !scene) return null;
  const index = new PlanIndex(plan);
  const keys = new Set(frameAt(index, { story: story.id, path: [scene.id], timeMs: scene.durationMs }).nodes.map((node) => node.key));
  for (const view of plan.views) {
    for (const appearance of view.appearances) {
      const key = keyOf(view.id, appearance);
      const at = appearanceAt(appearance);
      if (!at || !keys.has(key) || appearance.members || !appearance.entity) continue;
      const moved: [number, number] = [at[0] + DRAG_DISTANCE, at[1]];
      const patch: PatchChange[] = [
        { change: "appearance", view: view.id, appearance: { ...appearance, properties: { ...appearance.properties, at: moved } } as never },
      ];
      return {
        operation: `set views/${view.id}/appearances/${appearance.name}/at [${moved[0]}, ${moved[1]}]`,
        patch,
        before: plan,
        after: applyPatch(plan, patch),
        story: story.id,
        scene: scene.id,
        key,
      };
    }
  }
  return null;
}
