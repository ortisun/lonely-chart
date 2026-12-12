// The asset drawer (design 10, build step 10): the drawings of the official asset sets, found
// by a search, and placed on the canvas by a press or a drag. A placement is one transaction:
// the import of the set when the document does not import it yet, the appearance of a box drawn
// by the asset (decision record 35), and its `reveal` at the end of the scene on screen, so
// what is put on the canvas is seen there, as a paste is. A press puts it at the free place
// nearest the middle of the view, so it covers nothing already there. This module holds no
// state: it reads the plan and the sets and writes the operations.
import type { OfferedAsset, OfferedSet, Operation, Plan } from "@lonely-chart/contracts";
import { PlanIndex, appearanceAt, appearanceSize, pathTo, storyView } from "@lonely-chart/visual-runtime";

import { PASTE_OFFSET, freshName, takenNames } from "./clipboard.ts";

/** The longer side of a box placed from the drawer, in scene units; the other keeps the drawing's proportions. */
export const PLACED_SIDE = 120;

/** The height of a badge placed from the drawer, in scene units; its width keeps its frame's proportions. */
export const PLACED_BADGE_HEIGHT = 48;

/**
 * A set of more drawings than this shows only its first {@link SAMPLE} until a word is typed:
 * drawing thousands of tiles makes the drawer slow to open, and nobody browses them all.
 */
export const LARGE_SET = 200;

/** How many drawings a large set shows before a word is typed. */
export const SAMPLE = 60;

/** The step of the search for a free place, in scene units, and the gap kept around the boxes there. */
export const FREE_STEP = 40;

/** How many rings of {@link FREE_STEP} around the middle the search for a free place tries. */
const FREE_RINGS = 24;

/** The size of a canvas view that writes none, in scene units. */
const VIEW_SIZE: readonly [number, number] = [1920, 1080];

/** The type of the data a tile carries in a drag, which only the canvas of the studio reads. */
export const ASSET_DRAG_TYPE = "application/x-lonely-chart-asset";

/** A set with the assets a search found in it, in the order of its manifest. */
export interface FoundSet {
  readonly set: OfferedSet;
  readonly assets: readonly OfferedAsset[];
}

/**
 * The sets and assets a search finds: an asset is found when every word of `query` begins a
 * word of its title, its identifier, one of its tags or the name of its set, case aside. An
 * empty query finds everything; a set with nothing found is left out. In a set, the assets
 * whose title or identifier holds every word come first, then those found by a tag or the
 * set's name, each group in the order of the manifest: in a set of a thousand icons,
 * `database` shows the icon Database before an icon only tagged `database`.
 *
 * @example
 * searchAssets(sets, "data"); // [{ set: shapes, assets: [cylinder] }]: the cylinder is tagged `database`
 */
export function searchAssets(sets: readonly OfferedSet[], query: string): FoundSet[] {
  const wanted = query.toLowerCase().split(/\s+/).filter(Boolean);
  const words = (...texts: readonly string[]): string[] => texts.join(" ").toLowerCase().split(/[\s/-]+/);
  const holds = (found: readonly string[]): boolean => wanted.every((word) => found.some((each) => each.startsWith(word)));
  const found: FoundSet[] = [];
  for (const set of sets) {
    const named: OfferedAsset[] = [];
    const tagged: OfferedAsset[] = [];
    for (const asset of set.assets) {
      if (wanted.length === 0 || holds(words(asset.title, asset.id))) named.push(asset);
      else if (holds(words(asset.title, asset.id, set.name, ...asset.tags))) tagged.push(asset);
    }
    if (named.length + tagged.length > 0) found.push({ set, assets: [...named, ...tagged] });
  }
  return found;
}

/**
 * The assets a set shows in the drawer: all of them once a word is typed or when the set is
 * small; otherwise the first {@link SAMPLE} of a set of more than {@link LARGE_SET}, with the
 * number left out, which the drawer says.
 *
 * @example
 * shownAssets({ set: badges, assets: badges.assets }, ""); // { shown: the first 60, more: 3477 }
 */
export function shownAssets(found: FoundSet, query: string): { shown: readonly OfferedAsset[]; more: number } {
  if (query.trim() !== "" || found.assets.length <= LARGE_SET) return { shown: found.assets, more: 0 };
  return { shown: found.assets.slice(0, SAMPLE), more: found.assets.length - SAMPLE };
}

/**
 * The size of a box that draws an asset: its longer side {@link PLACED_SIDE}, the other in the
 * proportions of the drawing's `viewBox`, in whole units. A badge is {@link PLACED_BADGE_HEIGHT}
 * high, so its name reads at the size of a label.
 *
 * @example
 * placedSize(server); // [101, 120] for a viewBox of 101 by 120
 * placedSize(postgresql); // [182, 48] for a badge of 152 by 40
 */
export function placedSize(asset: OfferedAsset): [number, number] {
  const [, , width, height] = asset.drawing.view_box;
  if (asset.badge) return [Math.max(1, Math.round((width * PLACED_BADGE_HEIGHT) / Math.max(height, 1))), PLACED_BADGE_HEIGHT];
  const longer = Math.max(width, height, 1);
  return [Math.max(1, Math.round((width * PLACED_SIDE) / longer)), Math.max(1, Math.round((height * PLACED_SIDE) / longer))];
}

/** The view the canvas shows at the end of a scene, or null when the plan has no such scene. */
export function viewOfScene(plan: Plan, story: string, scene: string): string | null {
  const shown = plan.stories.find((each) => each.id === story);
  const found = shown?.scenes.find((each) => each.id === scene);
  if (!shown || !found) return null;
  return storyView(new PlanIndex(plan), { story, path: pathTo(shown, scene) ?? [scene], timeMs: found.durationMs });
}

/** A box of a view, in scene units. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The top-left corner of a box of `size` nearest the middle of a view of `viewSize` that
 * overlaps none of `boxes`, with {@link FREE_STEP} between them, tried ring by ring around the
 * middle, nearest first, inside the view; the middle itself when no place within
 * {@link FREE_RINGS} rings is free, moved right and down by {@link PASTE_OFFSET} while a box
 * stands at the same place.
 *
 * @example
 * freePlace([1920, 1080], [100, 120], []); // [910, 480]
 */
export function freePlace(viewSize: readonly [number, number], size: readonly [number, number], boxes: readonly Box[]): [number, number] {
  const middle: [number, number] = [Math.round((viewSize[0] - size[0]) / 2), Math.round((viewSize[1] - size[1]) / 2)];
  const free = ([x, y]: readonly [number, number]) =>
    x >= 0 &&
    y >= 0 &&
    x + size[0] <= viewSize[0] &&
    y + size[1] <= viewSize[1] &&
    boxes.every((box) => x + size[0] + FREE_STEP <= box.x || box.x + box.width + FREE_STEP <= x || y + size[1] + FREE_STEP <= box.y || box.y + box.height + FREE_STEP <= y);
  for (let ring = 0; ring <= FREE_RINGS; ring += 1) {
    const candidates: [number, number][] = [];
    for (let dx = -ring; dx <= ring; dx += 1) {
      for (let dy = -ring; dy <= ring; dy += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) candidates.push([middle[0] + dx * FREE_STEP, middle[1] + dy * FREE_STEP]);
      }
    }
    candidates.sort((a, b) => Math.hypot(a[0] - middle[0], a[1] - middle[1]) - Math.hypot(b[0] - middle[0], b[1] - middle[1]) || a[1] - b[1] || a[0] - b[0]);
    const found = candidates.find(free);
    if (found) return found;
  }
  let at = middle;
  const standing = new Set(boxes.map((box) => `${box.x},${box.y}`));
  while (standing.has(`${at[0]},${at[1]}`)) at = [at[0] + PASTE_OFFSET, at[1] + PASTE_OFFSET];
  return at;
}

/** A placement ready to apply: its operations, the name of the new box, its path, and what is said once it is placed. */
export interface Placement {
  readonly operations: Operation[];
  readonly name: string;
  readonly path: string;
  readonly done: string;
}

/** Where a placement goes: the view on screen and the scene, and whether the document writes a list `imports`. */
export interface PlaceTarget {
  readonly view: string;
  readonly scene: { readonly story: string; readonly scene: string } | null;
  readonly importsWritten: boolean;
}

/**
 * Place `asset` of `set` in the view on screen: its center at `center` in scene units, where a
 * drag let it go, or, for a press, at the free place nearest the middle of the view
 * ({@link freePlace}), so it covers no box already there. The box is named after
 * the asset, `server`, or `server-2` when the name is taken.
 *
 * @example
 * placement(plan, shapes, cylinder, null, { view: "stack", scene: { story: "main", scene: "seven-layers" }, importsWritten: true });
 * // { operations: [add imports, add views/stack/appearances, add …/actions], name: "cylinder", … }
 */
export function placement(plan: Plan, set: OfferedSet, asset: OfferedAsset, center: readonly [number, number] | null, target: PlaceTarget): Placement | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === target.view);
  if (!view) return { refused: "There is no view on screen to place the asset in." };
  if (view.kind !== "canvas") return { refused: `A view of kind ${view.kind} draws its parts from its source. Place the asset in a canvas view.` };
  const size = placedSize(asset);
  const taken = takenNames(plan);
  const name = taken.has(asset.id) ? freshName(taken, asset.id) : asset.id;
  let at: [number, number];
  if (center) {
    at = [Math.round(center[0] - size[0] / 2), Math.round(center[1] - size[1] / 2)];
  } else {
    // A view's `size` reads as an appearance's does.
    const viewSize = appearanceSize({ properties: view.properties }) ?? VIEW_SIZE;
    const boxes = view.appearances.flatMap((each) => {
      const place = appearanceAt(each);
      const extent = appearanceSize(each);
      return place && extent ? [{ x: place[0], y: place[1], width: extent[0], height: extent[1] }] : [];
    });
    at = freePlace(viewSize, size, boxes);
  }
  const operations: Operation[] = [];
  if (!set.imported) {
    const entry = `{assets: ${set.name}, version: ${set.version}}`;
    operations.push(target.importsWritten ? { op: "add", path: "imports", value: { source: entry } } : { op: "set", path: "imports", value: { source: `[${entry}]` } });
  }
  const list = `views/${view.id}/appearances`;
  operations.push({ op: "add", path: list, value: { source: `{id: ${name}, asset: ${set.alias}.${asset.id}, at: [${at[0]}, ${at[1]}], size: [${size[0]}, ${size[1]}]}` } });
  if (target.scene) operations.push({ op: "add", path: `stories/${target.scene.story}/scenes/${target.scene.scene}/actions`, value: { source: `reveal: ${name}` } });
  const imported = set.imported ? "" : `, and imported ${set.name}`;
  return { operations, name, path: `${list}/${name}`, done: `Placed ${asset.title} as ${name} at ${at[0]}, ${at[1]}${imported}.` };
}
