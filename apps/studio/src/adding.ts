// Add a box, a text and a scene (design 10, build step 11): the commands a blank canvas needs
// before anything else, which the rest of the studio only changes. A box is an entity of the
// model with its appearance in the view on screen, put at the free place nearest the middle
// and revealed at the end of the scene, as a placement from the drawer is, so what is added is
// seen at once and can be connected. A scene goes right after the scene on screen, in the same
// view, and takes over where that scene led. This module holds no state: it reads the plan and
// writes the operations.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt, appearanceSize } from "@lonely-chart/visual-runtime";

import { freshName, takenNames } from "./clipboard.ts";
import { freePlace, viewOfScene } from "./drawer.ts";

/** The size of a box added by the tool Box with a click, in scene units: the size of the boxes of the templates. */
export const BOX_SIZE: readonly [number, number] = [320, 200];

/** The size of a text added by the tool Text, in scene units: one line of words at the size of a title. */
export const TEXT_SIZE: readonly [number, number] = [320, 80];

/** The words a text added by the tool Text starts with, selected in its field so that typing replaces them. */
export const TEXT_START = "Text";

/** The size of a canvas view that writes none, in scene units. */
const VIEW_SIZE: readonly [number, number] = [1920, 1080];

/** Where a box goes: the view on screen, the scene it is revealed in, and whether the document writes `model/entities`. */
export interface BoxTarget {
  readonly view: string;
  /** Where the middle of the box goes, in scene units, from a click of a tool; the free place nearest the middle of the view when absent. */
  readonly center?: readonly [number, number] | null;
  /** Its size, in scene units, from a drag of a tool; {@link BOX_SIZE} or {@link TEXT_SIZE} when absent. */
  readonly size?: readonly [number, number] | null;
  readonly scene: { readonly story: string; readonly scene: string } | null;
  readonly entitiesWritten: boolean;
  /** The shape of a box, from the tool Rectangle, Diamond or Ellipse; a rectangle when absent. */
  readonly shape?: "rectangle" | "diamond" | "ellipse";
}

/** An addition ready to apply: its operations, what it selects or shows afterward, and what is said. */
export interface Addition {
  readonly operations: Operation[];
  /** The identifier of the box or of the scene added. */
  readonly name: string;
  /** The path of what was added. */
  readonly path: string;
  readonly done: string;
}

/** The name and title of the next box: `box` and Box, then `box-2` and Box 2, by the first free name. */
function nextBox(plan: Plan): { readonly name: string; readonly title: string } {
  const taken = takenNames(plan);
  const name = taken.has("box") ? freshName(taken, "box") : "box";
  const number = /-(\d+)$/.exec(name)?.[1];
  return { name, title: number ? `Box ${number}` : "Box" };
}

/**
 * Add a box to the view on screen: an entity `box`, or `box-2` when the name is taken, with the
 * title Box, and its appearance, a rectangle, or the diamond or ellipse of `shape`, of {@link BOX_SIZE} at the free place nearest the
 * middle of the view, revealed at the end of the scene on screen. The box writes no `text`, so
 * it says the title of its thing, and words written on it on the canvas name the thing in
 * every view (decision 18), as the player and the list of A then say.
 *
 * @example
 * boxAddition(blank, { view: "canvas", scene: { story: "main", scene: "first-scene" }, entitiesWritten: true });
 * // { operations: [add model/entities, add views/canvas/appearances, add …/actions], name: "box", … }
 */
export function boxAddition(plan: Plan, target: BoxTarget): Addition | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === target.view);
  if (!view) return { refused: "There is no view on screen to add a box to. Add a scene that shows a canvas view first." };
  if (view.kind !== "canvas") return { refused: `A view of kind ${view.kind} draws its parts from its source. Add the box in a canvas view.` };
  const { name, title } = nextBox(plan);
  const size = target.size ?? BOX_SIZE;
  const at = placeIn(view, size, target.center ?? null);
  const entity = `{id: ${name}, title: ${title}}`;
  const operations: Operation[] = [
    target.entitiesWritten ? { op: "add", path: "model/entities", value: { source: entity } } : { op: "set", path: "model/entities", value: { source: `[${entity}]` } },
    { op: "add", path: `views/${view.id}/appearances`, value: { source: `{entity: ${name}, shape: ${target.shape ?? "rectangle"}, at: [${at[0]}, ${at[1]}], size: [${size[0]}, ${size[1]}]}` } },
  ];
  if (target.scene) operations.push({ op: "add", path: `stories/${target.scene.story}/scenes/${target.scene.scene}/actions`, value: { source: `reveal: ${name}` } });
  return { operations, name, path: `views/${view.id}/appearances/${name}`, done: `Added ${title} at ${at[0]}, ${at[1]}. Press Enter to write its words, or A to connect it.` };
}

/** The name of the next text: `text`, then `text-2`, by the first free name. */
function nextText(plan: Plan): string {
  const taken = takenNames(plan);
  return taken.has("text") ? freshName(taken, "text") : "text";
}

/**
 * The top-left corner of a box of `size` in `view`: centered on `center`, or at the free place
 * nearest the middle of the view when there is no center.
 */
function placeIn(view: Plan["views"][number], size: readonly [number, number], center: readonly [number, number] | null): [number, number] {
  if (center) return [Math.round(center[0] - size[0] / 2), Math.round(center[1] - size[1] / 2)];
  // A view's `size` reads as an appearance's does.
  const viewSize = appearanceSize({ properties: view.properties }) ?? VIEW_SIZE;
  const boxes = view.appearances.flatMap((each) => {
    const place = appearanceAt(each);
    const extent = appearanceSize(each);
    return place && extent ? [{ x: place[0], y: place[1], width: extent[0], height: extent[1] }] : [];
  });
  return freePlace(viewSize, size, boxes);
}

/**
 * Add a text to the view on screen, as the tool Text of Excalidraw and draw.io does: a box of
 * shape `text`, named `text` or `text-2`, of {@link TEXT_SIZE}, centered where the tool was
 * clicked or at the free place nearest the middle, with the words {@link TEXT_START}, revealed
 * at the end of the scene on screen. It shows no thing of the model, so it needs no entity,
 * and its words are its own `text`, which the field of text then replaces.
 *
 * @example
 * textAddition(blank, { view: "canvas", scene: { story: "main", scene: "first-scene" }, entitiesWritten: true, center: [960, 540] });
 * // { operations: [add views/canvas/appearances, add …/actions], name: "text", … }
 */
export function textAddition(plan: Plan, target: BoxTarget): Addition | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === target.view);
  if (!view) return { refused: "There is no view on screen to add a text to. Add a scene that shows a canvas view first." };
  if (view.kind !== "canvas") return { refused: `A view of kind ${view.kind} draws its parts from its source. Add the text in a canvas view.` };
  const name = nextText(plan);
  const size = target.size ?? TEXT_SIZE;
  const at = placeIn(view, size, target.center ?? null);
  const operations: Operation[] = [
    { op: "add", path: `views/${view.id}/appearances`, value: { source: `{id: ${name}, shape: text, at: [${at[0]}, ${at[1]}], size: [${size[0]}, ${size[1]}], text: ${TEXT_START}}` } },
  ];
  if (target.scene) operations.push({ op: "add", path: `stories/${target.scene.story}/scenes/${target.scene.scene}/actions`, value: { source: `reveal: ${name}` } });
  return { operations, name, path: `views/${view.id}/appearances/${name}`, done: `Added a text at ${at[0]}, ${at[1]}. Type its words, then press Enter.` };
}

/**
 * Add a scene right after `scene` of `story`, in the view on screen at its end, titled after
 * its place, Scene 2 for the second. When `scene` writes `next`, given as `nextSource`, the new
 * scene takes it over and `scene` leads to the new one; otherwise the order of the list makes
 * `scene` lead to it. A scene that ends in a choice is refused, since its choices say where it
 * leads.
 *
 * @example
 * sceneAddition(blank, "main", "first-scene", null);
 * // { operations: [add stories/main/scenes at 2], name: "scene-2", done: "Added Scene 2 after First scene. …" }
 */
export function sceneAddition(plan: Plan, story: string, scene: string, nextSource: string | null): Addition | { readonly refused: string } {
  const shown = plan.stories.find((each) => each.id === story);
  const at = shown?.scenes.findIndex((each) => each.id === scene) ?? -1;
  const current = shown?.scenes[at];
  if (!shown || !current) return { refused: "There is no scene on screen to add a scene after." };
  const called = current.title ?? current.id;
  if (current.choices.length > 0) return { refused: `${called} ends in a choice, so its choices say where it leads. Choose a scene of one of its ways, then add a scene after it.` };
  const view = viewOfScene(plan, story, scene);
  if (!view) return { refused: "There is no view on screen for the new scene to show." };
  const taken = takenNames(plan);
  const place = at + 2;
  const base = `scene-${place}`;
  const name = taken.has(base) ? freshName(taken, base) : base;
  const title = `Scene ${place}`;
  // Written in block style, as the scenes of the templates are, so that its actions go on
  // lines of their own as they are added.
  const lines = [`id: ${name}`, `title: ${title}`, `view: ${view}`, "actions: []", ...(nextSource === null ? [] : [`next: ${nextSource}`])];
  const operations: Operation[] = [{ op: "add", path: `stories/${story}/scenes`, position: place, value: { source: lines.join("\n") } }];
  if (nextSource !== null) operations.push({ op: "set", path: `stories/${story}/scenes/${scene}/next`, value: { source: name } });
  return { operations, name, path: `stories/${story}/scenes/${name}`, done: `Added ${title} after ${called}. It starts where ${called} ends; add a box, or move one, to show something new.` };
}
