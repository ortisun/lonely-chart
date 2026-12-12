// The storyboard (design 10, decisions 20 and 21; design 2, build step 7): the scenes of a
// story as a filmstrip of cards, in the order the story plays them. A card says the scene's
// number, its name, its view, how many steps it shows, how long it lasts and how many problems
// it has. Choosing a card shows its scene on the canvas; Space picks a card up, the arrows move
// it and Space puts it down, as one move of the scene in the document. This module holds no
// state: it says what each card shows, what a move writes and what is said.
import type { Operation, Plan, Reported } from "@lonely-chart/contracts";
import { sceneTitle } from "@lonely-chart/visual-runtime";

/** A scene of the storyboard. */
export interface SceneCard {
  readonly id: string;
  /** The path of the scene, as a transaction names it. */
  readonly path: string;
  /** Its place in the story, counted from 1. */
  readonly number: number;
  readonly title: string;
  readonly view: string | null;
  /** How many steps the scene shows: its actions, without the waits, which are time. */
  readonly steps: number;
  readonly durationMs: number;
  readonly errors: number;
  readonly warnings: number;
  /** How many choices the viewer is offered at its end. */
  readonly choices: number;
}

/** What the storyboard shows: the story, the other stories it can show, and the cards. */
export interface Storyboard {
  readonly story: string;
  readonly title: string;
  readonly stories: readonly { readonly id: string; readonly title: string }[];
  readonly cards: readonly SceneCard[];
}

/**
 * The storyboard of a story of the plan, with the problems of each scene counted from the
 * diagnostics whose path falls inside it; null when the plan has no story.
 *
 * @example
 * storyboardOf(plan, "main", []).cards[0]; // { id: "seven-layers", number: 1, title: "Seven layers", view: "stack", steps: 8, ... }
 */
export function storyboardOf(plan: Plan, storyId: string | null, diagnostics: readonly Reported[]): Storyboard | null {
  const story = plan.stories.find((each) => each.id === storyId) ?? plan.stories[0];
  if (!story) return null;
  const cards = story.scenes.map((scene, at): SceneCard => {
    const path = `stories/${story.id}/scenes/${scene.id}`;
    const inside = diagnostics.filter((diagnostic) => diagnostic.path === path || diagnostic.path?.startsWith(`${path}/`));
    return {
      id: scene.id,
      path,
      number: at + 1,
      title: sceneTitle(scene),
      view: scene.view ?? null,
      steps: scene.steps.length,
      durationMs: scene.durationMs,
      errors: inside.filter((diagnostic) => diagnostic.severity === "error").length,
      warnings: inside.filter((diagnostic) => diagnostic.severity === "warning").length,
      choices: scene.choices.length,
    };
  });
  return {
    story: story.id,
    title: story.title ?? sceneTitle({ id: story.id, title: null }),
    stories: plan.stories.map((each) => ({ id: each.id, title: each.title ?? sceneTitle({ id: each.id, title: null }) })),
    cards,
  };
}

/**
 * A duration as a person reads it on a card: seconds with one decimal, or milliseconds below
 * one second, the unit held to its number by a no-break space so that a narrow card never
 * parts them.
 *
 * @example
 * durationLabel(4200); // "4.2\u00a0s"
 * durationLabel(400); // "400\u00a0ms"
 */
export function durationLabel(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}\u00a0ms`;
  return `${(Math.round(ms / 100) / 10).toFixed(1)}\u00a0s`;
}

/** What a card says under its name: its view, its steps, its length and its choices. */
export function cardDetails(card: SceneCard): string {
  const parts = [
    card.view ? `view ${card.view}` : null,
    `${card.steps} ${card.steps === 1 ? "step" : "steps"}`,
    durationLabel(card.durationMs),
    card.choices > 0 ? `${card.choices} ${card.choices === 1 ? "choice" : "choices"}` : null,
  ];
  return parts.filter((part) => part !== null).join(" · ");
}

/** The accessible name of a card: its number, its name, its details and its problems. */
export function cardLabel(card: SceneCard, count: number): string {
  const problems = [card.errors > 0 ? `${card.errors} ${card.errors === 1 ? "error" : "errors"}` : null, card.warnings > 0 ? `${card.warnings} ${card.warnings === 1 ? "warning" : "warnings"}` : null].filter(Boolean);
  return `Scene ${card.number} of ${count}, ${card.title}, ${cardDetails(card)}${problems.length > 0 ? `, ${problems.join(" and ")}` : ""}`;
}

/** The order of the cards with one moved from its place to another, counted from 0. */
export function reordered<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return copy;
  copy.splice(Math.max(0, Math.min(copy.length, to)), 0, moved);
  return copy;
}

/**
 * The operation that moves a scene to a place of its story, counted from 0 in the order after
 * the move; nothing when it stays.
 *
 * @example
 * reorderOperations("main", ["a", "b", "c"], "a", 2); // [{ op: "move", path: "stories/main/scenes/a", to: "stories/main/scenes", position: 3 }]
 */
export function reorderOperations(story: string, order: readonly string[], scene: string, to: number): readonly Operation[] {
  const from = order.indexOf(scene);
  if (from < 0 || from === to) return [];
  return [{ op: "move", path: `stories/${story}/scenes/${scene}`, to: `stories/${story}/scenes`, position: to + 1 }];
}

/** What is said while a card is moved by the keyboard. */
export const spokenReorder = {
  picked: (card: SceneCard, count: number) => `Picked up ${card.title}, scene ${card.number} of ${count}. The arrows move it, Space puts it down, Escape cancels.`,
  moved: (card: SceneCard, at: number, count: number) => `${card.title}, now scene ${at + 1} of ${count}.`,
  dropped: (card: SceneCard, at: number, count: number) => `Moved ${card.title} to scene ${at + 1} of ${count}.`,
  cancelled: (card: SceneCard) => `${card.title} stays where it was.`,
};
