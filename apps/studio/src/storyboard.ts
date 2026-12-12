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

/**
 * The scenes one choice leads to apart from the main path (decision 20): the scene that offers
 * it, what the viewer reads, the scenes in the order they play, and the scene of the main path
 * they return to, if any.
 */
export interface Lane {
  /** The scene that offers the choice. */
  readonly from: string;
  /** What the viewer reads, such as "What if a container crashes?". */
  readonly label: string;
  readonly cards: readonly SceneCard[];
  /** The scene of the main path the lane returns to; null when it ends the story. */
  readonly then: { readonly id: string; readonly title: string } | null;
}

/** What the storyboard shows: the story, the other stories it can show, and the cards. */
export interface Storyboard {
  readonly story: string;
  readonly title: string;
  readonly stories: readonly { readonly id: string; readonly title: string }[];
  /** Every scene, in the order written; a card's number is its place here. */
  readonly cards: readonly SceneCard[];
  /** The main path, the row of cards: the scenes as the story plays them, with each choice's way on; then any scene no path reaches. */
  readonly main: readonly SceneCard[];
  /** The other ways of the choices, each a lane under the scene that offers it. */
  readonly lanes: readonly Lane[];
}

/**
 * The main path of a story and the lanes of its choices. A scene goes on to its first `next`;
 * a scene with choices goes on to the choice the others come back to (the scene every other
 * way reaches), otherwise to its last choice, and each other choice is a lane that follows its
 * scenes until it reaches the main path.
 *
 * @example
 * branchesOf(kubernetes).lanes.map((lane) => lane.label); // ["What if a container crashes?", "What if a node is lost?"]
 */
/** A scene as the storyboard follows it: where it leads and the choices it offers. */
type Leading = { readonly id: string; readonly next: readonly string[]; readonly choices: readonly { readonly label: string; readonly scene: string }[] };

/**
 * The scene the main path goes on to after the scene `id`: its first `next`, or, at a choice,
 * the scene every other choice reaches, otherwise the last choice; undefined at the end.
 *
 * @example
 * wayOnOf(kubernetes.scenes, "into-a-pod"); // "every-part-is-a-loop"
 */
export function wayOnOf(scenes: readonly Leading[], id: string): string | undefined {
  const byId = new Map(scenes.map((scene) => [scene.id, scene]));
  const reach = (start: string): Set<string> => {
    const seen = new Set<string>();
    const queue = [start];
    while (queue.length > 0) {
      const each = queue.shift() ?? "";
      if (seen.has(each) || !byId.has(each)) continue;
      seen.add(each);
      queue.push(...(byId.get(each)?.next ?? []));
    }
    return seen;
  };
  const scene = byId.get(id);
  if (!scene) return undefined;
  if (scene.choices.length === 0) return scene.next[0];
  const targets = scene.choices.map((choice) => choice.scene);
  return targets.find((target) => targets.every((other) => other === target || reach(other).has(target))) ?? targets.at(-1);
}

export function branchesOf(scenes: readonly Leading[]): { main: string[]; lanes: { from: string; label: string; scenes: string[]; then: string | null }[] } {
  const byId = new Map(scenes.map((scene) => [scene.id, scene]));
  const wayOn = (id: string): string | undefined => wayOnOf(scenes, id);
  const main: string[] = [];
  for (let id: string | undefined = scenes[0]?.id; id !== undefined && byId.has(id) && !main.includes(id); id = wayOn(id)) main.push(id);
  const placed = new Set(main);
  const lanes: { from: string; label: string; scenes: string[]; then: string | null }[] = [];
  for (const from of main) {
    const scene = byId.get(from);
    const on = wayOn(from);
    for (const choice of scene?.choices ?? []) {
      if (choice.scene === on) continue;
      const lane: string[] = [];
      let id: string | undefined = choice.scene;
      while (id !== undefined && byId.has(id) && !placed.has(id)) {
        lane.push(id);
        placed.add(id);
        id = byId.get(id)?.next[0];
      }
      if (lane.length > 0) lanes.push({ from, label: choice.label, scenes: lane, then: id !== undefined && main.includes(id) ? id : null });
    }
  }
  // A scene no way reaches still has its card, at the end of the row.
  for (const scene of scenes) if (!placed.has(scene.id)) main.push(scene.id);
  return { main, lanes };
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
  const card = (id: string) => cards.find((each) => each.id === id);
  const { main, lanes } = branchesOf(story.scenes);
  return {
    story: story.id,
    title: story.title ?? sceneTitle({ id: story.id, title: null }),
    stories: plan.stories.map((each) => ({ id: each.id, title: each.title ?? sceneTitle({ id: each.id, title: null }) })),
    cards,
    main: main.map(card).filter((each): each is SceneCard => each !== undefined),
    lanes: lanes.map((lane) => ({
      from: lane.from,
      label: lane.label,
      cards: lane.scenes.map(card).filter((each): each is SceneCard => each !== undefined),
      then: lane.then === null ? null : { id: lane.then, title: card(lane.then)?.title ?? lane.then },
    })),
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

/**
 * The accessible name of a card: its number, its name, its details and its problems; for a
 * card of a lane, the choice that leads to it and, on the last, the scene the lane returns to.
 */
export function cardLabel(card: SceneCard, count: number, lane: { readonly label: string; readonly first: boolean; readonly then: string | null } | null = null): string {
  const problems = [card.errors > 0 ? `${card.errors} ${card.errors === 1 ? "error" : "errors"}` : null, card.warnings > 0 ? `${card.warnings} ${card.warnings === 1 ? "warning" : "warnings"}` : null].filter(Boolean);
  const choice = lane?.first ? `, after the choice "${lane.label}"` : "";
  const then = lane?.then ? `, then ${lane.then}` : "";
  return `Scene ${card.number} of ${count}, ${card.title}, ${cardDetails(card)}${problems.length > 0 ? `, ${problems.join(" and ")}` : ""}${choice}${then}`;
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
  /** A card of a lane follows its choice, so the keyboard does not move it. */
  laneRefused: (card: SceneCard) => `${card.title} follows a choice, so it stays in its lane. Change where the choice leads in the code.`,
  picked: (card: SceneCard, count: number) => `Picked up ${card.title}, scene ${card.number} of ${count}. The arrows move it, Space puts it down, Escape cancels.`,
  moved: (card: SceneCard, at: number, count: number) => `${card.title}, now scene ${at + 1} of ${count}.`,
  dropped: (card: SceneCard, at: number, count: number) => `Moved ${card.title} to scene ${at + 1} of ${count}.`,
  cancelled: (card: SceneCard) => `${card.title} stays where it was.`,
};
