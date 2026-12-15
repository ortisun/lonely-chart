// The author's library (design 12, decisions 1 to 4): boxes kept as a copy keeps them, in the
// browser's storage, newest first, and placed in any document from the asset drawer. An entry
// holds the text of each box and of its entity, the sets of the drawings it shows, and a sketch
// of its boxes for its tile. A placement fits the document it lands in: free names are kept, an
// entity the document lacks comes with its box, a set it does not import is imported, and an
// asset is written after the alias the document gives its set. This module holds no state: it
// reads the plan, the sets and the storage, and writes the operations.
import type { OfferedSet, Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt, appearanceSize } from "@lonely-chart/visual-runtime";

import { type Clip, type ClipItem, type Paste, pasteOperations } from "./clipboard.ts";
import { type PlaceTarget, freePlace } from "./drawer.ts";
import { appearanceOf } from "./move.ts";

/** The key of the browser's storage that keeps the library. */
export const LIBRARY_KEY = "lonely-chart:studio:library";

/** How many entries the library keeps; adding one more drops the oldest. */
export const LIBRARY_LIMIT = 50;

/** The type of the data a tile of the library carries in a drag: the entry's identifier. */
export const LIBRARY_DRAG_TYPE = "application/x-lonely-chart-library";

/** The size of a view that does not write one, as the drawer takes it. */
const VIEW_SIZE: readonly [number, number] = [1920, 1080];

/** One box of an entry's sketch: its place and size as written, and what it is drawn as. */
export interface SketchBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** `rectangle`, `ellipse`, `diamond`, `text` or `asset`. */
  readonly shape: string;
}

/** A set of assets an entry draws from: the alias its text writes, and the set's name. */
export interface EntrySet {
  readonly alias: string;
  readonly name: string;
}

/** One entry of the library. */
export interface LibraryEntry {
  readonly id: string;
  /** The words of its boxes: "Transport and Session". */
  readonly title: string;
  readonly clip: Clip;
  readonly sets: readonly EntrySet[];
  readonly sketch: readonly SketchBox[];
  /** When it was kept, as an ISO 8601 time. */
  readonly added: string;
}

/** The storage the library is read from and written to: the browser's local storage. */
export type LibraryStorage = Pick<Storage, "getItem" | "setItem"> | null;

/**
 * The boxes of `keys` that an entry can keep, and how many of the others it leaves: a
 * connector follows its boxes, and a group or a container stands around its members, so none
 * is kept, as a copy does not keep them.
 *
 * @example
 * keepable(osi, "stack", ["transport", "covers-transport"]); // { keys: ["transport"], left: 1 }
 */
export function keepable(plan: Plan, view: string | null, keys: readonly string[]): { readonly keys: readonly string[]; readonly left: number } {
  const kept = keys.filter((key) => !("refused" in appearanceOf(plan, view, key, "copy")));
  return { keys: kept, left: keys.length - kept.length };
}

/**
 * The words that name a list of titles: one, two joined by "and", three listed, more counted.
 *
 * @example
 * listedTitles(["Transport", "Session", "Network", "Link"]); // "Transport, Session and 2 more"
 */
export function listedTitles(titles: readonly string[]): string {
  if (titles.length <= 1) return titles[0] ?? "";
  if (titles.length <= 3) return `${titles.slice(0, -1).join(", ")} and ${titles.at(-1)}`;
  return `${titles.slice(0, 2).join(", ")} and ${titles.length - 2} more`;
}

/**
 * The entry that keeps `clip`, copied from the view `view` of `plan`: its title from the words
 * of its boxes, the sets of the drawings it shows, found among `sets`, what the document
 * imports, by their alias, and the sketch of its boxes.
 *
 * @example
 * libraryEntry(osi, "stack", clip, sets, "entry-1", "2026-12-15T10:00:00Z").title; // "Transport and Session"
 */
export function libraryEntry(plan: Plan, view: string, clip: Clip, sets: readonly EntrySet[], id: string, added: string): LibraryEntry {
  const shown = plan.views.find((each) => each.id === view);
  const used = new Map<string, EntrySet>();
  const sketch: SketchBox[] = [];
  for (const item of clip.items) {
    const appearance = shown?.appearances.find((each) => each.name === item.name);
    if (!appearance) continue;
    const asset = appearance.properties["asset"];
    const written = typeof asset === "string" ? asset : null;
    const alias = written?.split(".")[0];
    const set = alias ? sets.find((each) => each.alias === alias) : undefined;
    if (alias && set) used.set(alias, { alias, name: set.name });
    const at = appearanceAt(appearance);
    const size = appearanceSize(appearance);
    if (at && size) sketch.push({ x: at[0], y: at[1], width: size[0], height: size[1], shape: written ? "asset" : shapeOf(appearance.properties["shape"]) });
  }
  return { id, title: listedTitles(clip.items.map((item) => item.title)), clip, sets: [...used.values()], sketch, added };
}

/** The shape a sketch draws for the written `shape` of a box. */
function shapeOf(value: unknown): string {
  return typeof value === "string" && ["ellipse", "diamond", "text"].includes(value) ? value : "rectangle";
}

/**
 * The library kept in `storage`, newest first; an entry that cannot be read is left out, and
 * a storage that cannot be read gives none.
 *
 * @example
 * readLibrary(localStorage).map((entry) => entry.title); // ["Transport and Session", "Server"]
 */
export function readLibrary(storage: LibraryStorage): LibraryEntry[] {
  let kept: unknown;
  try {
    kept = JSON.parse(storage?.getItem(LIBRARY_KEY) ?? "[]");
  } catch {
    return [];
  }
  return Array.isArray(kept) ? kept.filter(isEntry).slice(0, LIBRARY_LIMIT) : [];
}

/**
 * Keep `entries` in `storage`; false when the storage refuses them, as when it is full.
 *
 * @example
 * writeLibrary(localStorage, [entry]); // true
 */
export function writeLibrary(storage: LibraryStorage, entries: readonly LibraryEntry[]): boolean {
  try {
    storage?.setItem(LIBRARY_KEY, JSON.stringify(entries.slice(0, LIBRARY_LIMIT)));
    return storage !== null;
  } catch {
    return false;
  }
}

/** Whether a value read from the storage is an entry this studio can place. */
function isEntry(value: unknown): value is LibraryEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<LibraryEntry>;
  const items = entry.clip?.items;
  return (
    typeof entry.id === "string" &&
    typeof entry.title === "string" &&
    typeof entry.added === "string" &&
    Array.isArray(entry.sets) &&
    Array.isArray(entry.sketch) &&
    Array.isArray(items) &&
    items.length > 0 &&
    items.every((item: Partial<ClipItem>) => typeof item.name === "string" && typeof item.title === "string" && typeof item.text === "string" && (item.at === null || (Array.isArray(item.at) && item.at.length === 2)))
  );
}

/**
 * The entries found by `query`: those whose title holds each of its words, case aside; all of
 * them for an empty query.
 *
 * @example
 * searchLibrary(entries, "trans").map((entry) => entry.title); // ["Transport and Session"]
 */
export function searchLibrary(entries: readonly LibraryEntry[], query: string): readonly LibraryEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length === 0 ? entries : entries.filter((entry) => words.every((word) => entry.title.toLowerCase().includes(word)));
}

/** The rectangle that holds the boxes of a sketch, or null when none of its boxes has a place. */
export function sketchBounds(sketch: readonly SketchBox[]): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null {
  if (sketch.length === 0) return null;
  const left = Math.min(...sketch.map((box) => box.x));
  const top = Math.min(...sketch.map((box) => box.y));
  const right = Math.max(...sketch.map((box) => box.x + box.width));
  const bottom = Math.max(...sketch.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** A placement of an entry: the paste, and what the status line says once it is placed. */
export interface EntryPlacement extends Paste {
  readonly done: string;
}

/**
 * Place `entry` in the view on screen: the middle of its boxes at `center`, where a drag let it
 * go, or, for a press, at the free place nearest the middle of the view. Free names are kept,
 * an entity the document lacks is added, a set it does not import is imported, and the boxes
 * are revealed at the end of the scene; one transaction.
 *
 * @example
 * libraryPlacement(plan, entry, sets, null, { view: "stack", scene: { story: "main", scene: "seven-layers" }, importsWritten: true, entitiesWritten: true });
 * // { operations: [add views/stack/appearances, …, add …/actions], names: ["transport-2"], … }
 */
export function libraryPlacement(
  plan: Plan,
  entry: LibraryEntry,
  sets: readonly OfferedSet[],
  center: readonly [number, number] | null,
  target: PlaceTarget & { readonly entitiesWritten: boolean },
): EntryPlacement | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === target.view);
  if (!view) return { refused: "There is no view on screen to place the entry in." };
  if (view.kind !== "canvas") return { refused: `A view of kind ${view.kind} draws its parts from its source. Place the entry in a canvas view.` };
  // The imports the entry needs, and the alias the document writes for each set.
  const imports: string[] = [];
  const aliases = new Map<string, string>();
  for (const used of entry.sets) {
    const set = sets.find((each) => each.name === used.name);
    if (!set) return { refused: `${entry.title} draws from the set ${used.name}, which this studio does not offer.` };
    if (!set.imported) imports.push(`{assets: ${set.name}, version: ${set.version}}`);
    if (set.alias !== used.alias) aliases.set(used.alias, set.alias);
  }
  const clip: Clip = { items: entry.clip.items.map((item) => (aliases.size === 0 ? item : { ...item, text: realiased(item.text, aliases) })) };
  // Where the boxes go: their middle at the point given, or the free place nearest the middle.
  const bounds = sketchBounds(entry.sketch);
  let offset: [number, number] = [0, 0];
  if (bounds && center) {
    offset = [Math.round(center[0] - (bounds.x + bounds.width / 2)), Math.round(center[1] - (bounds.y + bounds.height / 2))];
  } else if (bounds) {
    const viewSize = appearanceSize({ properties: view.properties }) ?? VIEW_SIZE;
    const boxes = view.appearances.flatMap((each) => {
      const place = appearanceAt(each);
      const extent = appearanceSize(each);
      return place && extent ? [{ x: place[0], y: place[1], width: extent[0], height: extent[1] }] : [];
    });
    const [x, y] = freePlace(viewSize, [bounds.width, bounds.height], boxes);
    offset = [x - bounds.x, y - bounds.y];
  }
  const pasted = pasteOperations(plan, view.id, clip, offset, { keepFreeNames: true, entitiesWritten: target.entitiesWritten, ...(target.scene ? { scene: target.scene } : {}) });
  if ("refused" in pasted) return pasted;
  const importing: Operation[] =
    imports.length === 0 ? [] : target.importsWritten ? imports.map((source) => ({ op: "add", path: "imports", value: { source } })) : [{ op: "set", path: "imports", value: { source: `[${imports.join(", ")}]` } }];
  const names = pasted.names.length === 1 ? (pasted.names[0] ?? "") : listedTitles(pasted.names);
  const imported = imports.length === 0 ? "" : `, and imported ${entry.sets.filter((used) => !sets.find((each) => each.name === used.name)?.imported).map((used) => used.name).join(" and ")}`;
  return { ...pasted, operations: [...importing, ...pasted.operations], done: `Placed ${entry.title} as ${names}${imported}.` };
}

/**
 * The text of an item with each asset written after the alias the document gives its set.
 *
 * @example
 * realiased("{id: db, asset: shapes.cylinder}", new Map([["shapes", "s"]])); // "{id: db, asset: s.cylinder}"
 */
export function realiased(text: string, aliases: ReadonlyMap<string, string>): string {
  return text.replace(/(\basset\s*:\s*["']?)([A-Za-z0-9_-]+)\./g, (whole, before: string, alias: string) => {
    const now = aliases.get(alias);
    return now ? `${before}${now}.` : whole;
  });
}
