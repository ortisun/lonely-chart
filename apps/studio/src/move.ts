// What a drag on the canvas edits (design 10, decision 14): the value that produced what is
// seen. At the moment the canvas shows, a box stands at the `at` of its appearance, or where
// automatic layout put it, unless a `move` took it elsewhere, in the scene on screen before
// that moment or in a scene a viewer passes through to reach it; then a drag changes the `to`
// of that move. This module says, with no state, whether a node can be moved, and writes the
// operations that move it, so the canvas and the keyboard share one rule.
import type { Appearance, Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt, keyOf, pathTo, sceneTitle } from "@lonely-chart/visual-runtime";

import { pathOfKey } from "./selection.ts";
import { isContainer } from "./structure.ts";

/** A node that can be moved: the path of its appearance and where it stands now. */
export interface Movable {
  readonly key: string;
  readonly path: string;
  readonly at: readonly [number, number];
  /** The `move` that places it at the moment shown, whose `to` a drag changes; absent when its appearance places it. */
  readonly mover?: Mover;
}

/** A `move` of a story that places a node: the path of its `to`, and where its step is in the plan. */
export interface Mover {
  readonly to: string;
  readonly story: string;
  readonly scene: string;
  readonly step: number;
}

/** Whether `target`, a target of an action, is the node `key` itself or a group of the view that holds it. */
function reaches(plan: Plan, view: string | null, target: string, key: string, depth = 0): "itself" | "group" | null {
  if (target === key) return "itself";
  const shown = plan.views.find((each) => each.id === view);
  const group = shown?.appearances.find((each) => each.members && (keyOf(shown.id, each) === target || each.name === target));
  if (!shown || !group?.members || depth > 8) return null;
  for (const member of group.members) {
    const appearance = shown.appearances.find((each) => each.name === member);
    if (appearance && reaches(plan, view, keyOf(shown.id, appearance), key, depth + 1)) return "group";
  }
  return null;
}

/** Why a node cannot be moved, said to the person. */
export interface Unmovable {
  readonly key: string;
  readonly refused: string;
}

/** The appearance that draws a node of a canvas, with its path; the reason otherwise. */
export interface Found {
  readonly path: string;
  readonly appearance: Appearance;
}

/**
 * The appearance that draws the node `key` of the view on screen, when the canvas can change
 * it: an appearance of a view of kind `canvas` that is neither a connector nor a group, or a
 * container that is moved or resized (design 11, decision 2). `verb` names the change in the
 * reason, such as `move` or `turn`.
 *
 * @example
 * appearanceOf(plan, "stack", "transport", "move"); // { path: "views/stack/appearances/transport", appearance }
 */
export function appearanceOf(plan: Plan, view: string | null, key: string, verb: string): Found | Unmovable {
  const path = pathOfKey(plan, view, key);
  if (path === null) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  const [, viewId, , name] = path.split("/");
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!shown || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so it has no place to change." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} places its parts from its source. Change the source to ${verb} them.` };
  if (appearance.relation) return { key, refused: "A connector follows the boxes it joins. Move one of them." };
  if (appearance.members && isContainer(appearance) && verb === "move") return { path, appearance };
  if (appearance.members && isContainer(appearance)) return { key, refused: `A container holds its members. ${verb[0]?.toUpperCase()}${verb.slice(1)} the members.` };
  if (appearance.members) return { key, refused: `A group stands around its members. ${verb[0]?.toUpperCase()}${verb.slice(1)} the members.` };
  return { path, appearance };
}

/**
 * Whether the node `key` of the view on screen can be moved at `timeMs` of the scene, its end
 * when null, and from where: the `at` of its appearance, or the `to` of the `move` that placed
 * it last, in the scene before that time or in a scene a viewer passes through to reach it.
 *
 * @example
 * movable(plan, "stack", "main", "only-scene", "transport"); // { key, path: "views/stack/appearances/transport", at: [760, 490] }
 * movable(osi, "hosts", "main", "down-the-sender", "message"); // { ..., at: [560, 820], mover: { to: "stories/main/scenes/down-the-sender/actions/#9/together/#1/move/to", ... } }
 */
export function movable(plan: Plan, view: string | null, story: string, scene: string, key: string, timeMs: number | null = null): Movable | Unmovable {
  const found = appearanceOf(plan, view, key, "move");
  if ("refused" in found) return found;
  const { path, appearance } = found;
  // The last move that reaches the box: in this scene, among the steps started by the moment
  // shown, otherwise in the scenes before it on the way there, the latest scene first.
  const shown = plan.stories.find((each) => each.id === story);
  const walked = (shown ? pathTo(shown, scene) : undefined) ?? [scene];
  for (const id of [...walked].reverse()) {
    const each = shown?.scenes.find((candidate) => candidate.id === id);
    if (!each) continue;
    const here = id === scene;
    const moves = each.steps
      .map((step, index) => ({ step, index }))
      .filter(({ step }) => step.action === "move" && (!here || timeMs === null || step.startMs < timeMs))
      .map((entry) => ({ ...entry, how: entry.step.action === "move" ? entry.step.targets.map((target) => reaches(plan, view, target, key)).find((how) => how !== null) ?? null : null }))
      .filter((entry) => entry.how !== null)
      .sort((a, b) => a.step.startMs + a.step.durationMs - (b.step.startMs + b.step.durationMs));
    const last = moves.at(-1);
    if (!last || last.step.action !== "move") continue;
    const which = here ? "this scene" : `the scene ${sceneTitle(each)}`;
    if (here && timeMs !== null && last.step.startMs + last.step.durationMs > timeMs) {
      return { key, refused: "It is moving at this moment. Choose the moment after its move to change where it goes." };
    }
    if (!last.step.source) {
      return { key, refused: `A move of ${which} places it, and that move is not written in this file. Change it where it is written.` };
    }
    if (last.how === "group" || last.step.targets.length > 1) {
      return { key, refused: `A move of ${which} takes it with other things. Change the \`to\` of that move in the code.` };
    }
    return { key, path, at: [last.step.to[0], last.step.to[1]], mover: { to: `${last.step.source}/move/to`, story, scene: id, step: last.index } };
  }
  const at = appearanceAt(appearance);
  if (!at) return { key, refused: "Its place is an expression, which the studio does not solve from a drag yet. Change it in the code." };
  return { key, path, at: [at[0], at[1]] };
}

/**
 * The move that places the appearance `part` at `timeMs` of the scene, its end when null, said
 * for the inspector, whose Position is the place written in the view: the note, and the path
 * of the move's text to show in the code. Null when no move places it then.
 *
 * @example
 * placedByMove(osi, "main", "down-the-sender", "views/hosts/appearances/message", 1500);
 * // { note: "At this moment a move of this scene places it at 560, 270, not at its Position. A drag changes where that move takes it.", source: "stories/main/scenes/down-the-sender/actions/#3" }
 */
export function placedByMove(plan: Plan, story: string, scene: string, part: string, timeMs: number | null = null): { note: string; source: string } | null {
  const [root, viewId, , name] = part.split("/");
  const view = plan.views.find((each) => each.id === viewId);
  const appearance = view?.appearances.find((each) => each.name === name);
  const shown = plan.stories.find((each) => each.id === story)?.scenes.find((each) => each.id === scene);
  if (root !== "views" || !view || !appearance || shown?.view !== view.id) return null;
  const one = movable(plan, view.id, story, scene, keyOf(view.id, appearance), timeMs);
  if (!("mover" in one) || !one.mover) return null;
  const mover = plan.stories.find((each) => each.id === story)?.scenes.find((each) => each.id === one.mover?.scene);
  const which = one.mover.scene === scene ? "this scene" : `the scene ${mover ? sceneTitle(mover) : one.mover.scene}`;
  return {
    note: `At this moment a move of ${which} places it at ${one.at[0]}, ${one.at[1]}, not at its Position. A drag changes where that move takes it.`,
    source: one.mover.to.replace(/\/move\/to$/, ""),
  };
}

/**
 * Whether every node of `keys` can be moved, a group standing for its members (design 6), a
 * container for itself and its members (design 11), and from where; the first refusal
 * otherwise. A node named twice, itself and through its group, moves once.
 *
 * @example
 * movables(plan, "hosts", "main", "two-hosts", ["hosts/sender-stack"]).length; // 7, the layers of the sender
 */
export function movables(plan: Plan, view: string | null, story: string, scene: string, keys: readonly string[], timeMs: number | null = null): Movable[] | Unmovable {
  const found: Movable[] = [];
  const seen = new Set<string>();
  const visit = (key: string, depth: number): Unmovable | null => {
    const path = pathOfKey(plan, view, key);
    const [, viewId, , name] = path?.split("/") ?? [];
    const shown = plan.views.find((each) => each.id === viewId);
    const appearance = shown?.appearances.find((each) => each.name === name);
    const group = appearance?.members;
    if (shown && group && depth < 8) {
      if (appearance && isContainer(appearance)) {
        const one = movable(plan, view, story, scene, key, timeMs);
        if ("refused" in one) return one;
        const written = one.mover?.to ?? one.path;
        if (!seen.has(written)) {
          seen.add(written);
          found.push(one);
        }
      }
      for (const member of group) {
        const appearance = shown.appearances.find((each) => each.name === member);
        if (!appearance) continue;
        const refused = visit(keyOf(shown.id, appearance), depth + 1);
        if (refused) return refused;
      }
      return null;
    }
    const one = movable(plan, view, story, scene, key, timeMs);
    if ("refused" in one) return one;
    const written = one.mover?.to ?? one.path;
    if (!seen.has(written)) {
      seen.add(written);
      found.push(one);
    }
    return null;
  };
  for (const key of keys) {
    const refused = visit(key, 0);
    if (refused) return refused;
  }
  return found;
}

/**
 * The operations that move each node by `dx` and `dy` scene units, rounded to whole units: one
 * `set` of `at` a node, which adds `at` to a box that automatic layout placed, or of the `to` of
 * the move that places it.
 *
 * @example
 * moveOperations([{ key: "transport", path: "views/stack/appearances/transport", at: [760, 490] }], 20, -10);
 * // [{ op: "set", path: "views/stack/appearances/transport/at", value: { source: "[780, 480]" } }]
 */
export function moveOperations(nodes: readonly Movable[], dx: number, dy: number): Operation[] {
  return nodes.map((node) => ({
    op: "set",
    path: node.mover?.to ?? `${node.path}/at`,
    value: { source: `[${Math.round(node.at[0] + dx)}, ${Math.round(node.at[1] + dy)}]` },
  }));
}

/**
 * The plan with each node moved by `dx` and `dy`, for the canvas to draw while a drag goes on,
 * before the one transaction of the drop: the `at` of its appearance, or the `to` of the step
 * of the move that places it. Only what changes is copied.
 */
export function movedPlan(plan: Plan, nodes: readonly Movable[], dx: number, dy: number): Plan {
  const byView = new Map<string, Map<string, Movable>>();
  const moved = nodes.filter((node) => node.mover);
  const stories = moved.length === 0 ? plan.stories : plan.stories.map((story) => ({
    ...story,
    scenes: story.scenes.map((scene) => {
      const here = moved.filter((node) => node.mover?.story === story.id && node.mover.scene === scene.id);
      if (here.length === 0) return scene;
      return {
        ...scene,
        steps: scene.steps.map((step, index) => {
          const node = here.find((each) => each.mover?.step === index);
          return node && step.action === "move" ? { ...step, to: [node.at[0] + dx, node.at[1] + dy] as [number, number] } : step;
        }),
      };
    }),
  }));
  for (const node of nodes) {
    if (node.mover) continue;
    const [, view, , name] = node.path.split("/");
    if (!view || !name) continue;
    if (!byView.has(view)) byView.set(view, new Map());
    byView.get(view)?.set(name, node);
  }
  return {
    ...plan,
    stories,
    views: plan.views.map((view) => {
      const moved = byView.get(view.id);
      if (!moved) return view;
      return {
        ...view,
        appearances: view.appearances.map((appearance) => {
          const node = moved.get(appearance.name);
          return node ? { ...appearance, properties: { ...appearance.properties, at: [node.at[0] + dx, node.at[1] + dy] } } : appearance;
        }),
      };
    }),
  };
}
