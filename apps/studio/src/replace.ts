// A box replaced in place (design 12, decision 5): Replace with an asset… writes `asset` on the
// appearance and removes its `shape`, and Change the shape turns a drawing back into a box of
// the language, so the name of the box, its entity, its words, its connectors and the actions
// of the story that name it all stay, as a BPMN modeler replaces the type of an element with
// its flows in place. A drawing takes its own size around the middle the box had; a shape keeps
// the size the drawing had. This module holds no state: it reads the plan and writes the
// operations.
import type { OfferedAsset, OfferedSet, Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt, appearanceSize } from "@lonely-chart/visual-runtime";

import { placedSize } from "./drawer.ts";
import { appearanceOf } from "./move.ts";
import { titleOf } from "./selection.ts";

/** A replacement ready to apply: its operations, the path of the box, and what is said once it is done. */
export interface Replacement {
  readonly operations: readonly Operation[];
  readonly path: string;
  readonly done: string;
}

/** The box of `key` that a replacement changes, or why it cannot be replaced. */
function replaceable(plan: Plan, view: string | null, key: string): { path: string; properties: Readonly<Record<string, unknown>>; at: readonly [number, number] | null; size: readonly [number, number] | null } | { refused: string } {
  const found = appearanceOf(plan, view, key, "replace");
  if ("refused" in found) return { refused: found.refused };
  const { path, appearance } = found;
  const shape = appearance.properties["shape"];
  if (shape === "text") return { refused: "A text has no drawing to replace. Replace a box." };
  if (shape === "line" || appearance.properties["points"] !== undefined) return { refused: "A line keeps its points. Replace a box." };
  return { path, properties: appearance.properties, at: appearanceAt(appearance) ?? null, size: appearanceSize(appearance) ?? null };
}

/**
 * Whether the node `key` is a box that Replace with an asset… can change.
 *
 * @example
 * canReplace(osi, "stack", "transport"); // true
 * canReplace(osi, "stack", "covers-transport"); // false, a connector
 */
export function canReplace(plan: Plan, view: string | null, key: string): boolean {
  return !("refused" in replaceable(plan, view, key));
}

/**
 * The operations that draw the box `key` with `asset` of `set`: the import of the set when the
 * document does not import it, `asset` written, `shape` removed, and the drawing's size around
 * the middle the box had.
 *
 * @example
 * replacement(osi, "stack", "transport", shapes, cylinder, { importsWritten: true }).operations;
 * // [add imports, set …/transport/asset, remove …/transport/shape, set …/at, set …/size]
 */
export function replacement(plan: Plan, view: string | null, key: string, set: OfferedSet, asset: OfferedAsset, target: { readonly importsWritten: boolean }): Replacement | { readonly refused: string } {
  const box = replaceable(plan, view, key);
  if ("refused" in box) return box;
  const { path } = box;
  const operations: Operation[] = [];
  if (!set.imported) {
    const entry = `{assets: ${set.name}, version: ${set.version}}`;
    operations.push(target.importsWritten ? { op: "add", path: "imports", value: { source: entry } } : { op: "set", path: "imports", value: { source: `[${entry}]` } });
  }
  operations.push({ op: "set", path: `${path}/asset`, value: { written: `${set.alias}.${asset.id}` } });
  if (box.properties["shape"] !== undefined) operations.push({ op: "remove", path: `${path}/shape` });
  if (box.at && box.size) {
    const size = placedSize(asset);
    const at = [Math.round(box.at[0] + box.size[0] / 2 - size[0] / 2), Math.round(box.at[1] + box.size[1] / 2 - size[1] / 2)];
    operations.push({ op: "set", path: `${path}/at`, value: { source: `[${at[0]}, ${at[1]}]` } });
    operations.push({ op: "set", path: `${path}/size`, value: { source: `[${size[0]}, ${size[1]}]` } });
  }
  const imported = set.imported ? "" : ` and imported ${set.name}`;
  return { operations, path, done: `Replaced ${titleOf(plan, path)} with ${asset.title}${imported}. Its connections stay.` };
}

/**
 * The operations that give the box `key` the shape `shape`: the shape written, and, for a box
 * drawn by an asset, the asset removed, its size kept.
 *
 * @example
 * shapeChange(plan, "stack", "database", "rectangle")?.operations;
 * // [set …/database/shape to rectangle, remove …/database/asset]
 */
export function shapeChange(plan: Plan, view: string | null, key: string, shape: string): Replacement | { readonly refused: string } {
  const box = replaceable(plan, view, key);
  if ("refused" in box) return box;
  const operations: Operation[] = [{ op: "set", path: `${box.path}/shape`, value: { written: shape } }];
  if (box.properties["asset"] !== undefined) operations.push({ op: "remove", path: `${box.path}/asset` });
  return { operations, path: box.path, done: `Shape: ${shape}.` };
}

/**
 * The shape the pad's Change the shape shows as chosen for a node drawn as `shape`: the shape
 * of a box of the language, none for a drawing of an asset, which it can turn back into one;
 * null for what the pad cannot change.
 *
 * @example
 * padShape("asset"); // ""
 */
export function padShape(shape: string): string | null {
  if (shape === "rectangle" || shape === "ellipse" || shape === "diamond") return shape;
  return shape === "asset" ? "" : null;
}
