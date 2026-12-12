// What Delete on the canvas removes (design 2, decision 3): the appearances selected, and with
// a box the connectors of its view that join it, which would otherwise join nothing. The
// entities and relations of the model stay, since another view may show them. Whether the
// document stays whole, with no action or group naming what goes, the compiler says: the
// studio applies the removal with `keepValid`, so an edit that would break it is refused with
// the compiler's own message.
import type { Operation, Plan } from "@lonely-chart/contracts";

import type { Unmovable } from "./move.ts";
import { pathOfKey, titleOf } from "./selection.ts";

/** A removal: its operations, what is said of it, and the number of connectors that go with the boxes. */
export interface Deletion {
  readonly operations: readonly Operation[];
  readonly names: readonly string[];
  readonly connectors: number;
}

/**
 * The removal of the nodes `keys` of the view on screen, with the connectors of that view
 * that join a box removed; the reason when one of them cannot be removed from the canvas.
 *
 * @example
 * deletion(plan, "wire", ["receiver"]);
 * // { operations: [remove views/wire/appearances/receiver, remove views/wire/appearances/sends-to], names: ["Receiver"], connectors: 1 }
 */
export function deletion(plan: Plan, view: string | null, keys: readonly string[]): Deletion | Unmovable {
  const paths: string[] = [];
  const names: string[] = [];
  let connectors = 0;
  for (const key of keys) {
    const path = pathOfKey(plan, view, key);
    const [, viewId, , name] = path?.split("/") ?? [];
    const shown = plan.views.find((each) => each.id === viewId);
    const appearance = shown?.appearances.find((each) => each.name === name);
    if (!path || !shown || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so there is nothing to delete." };
    if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} draws its parts from its source. Change the source to delete them.` };
    if (!paths.includes(path)) {
      paths.push(path);
      names.push(titleOf(plan, path));
    }
    const entity = appearance.entity;
    if (!entity) continue;
    for (const other of shown.appearances) {
      const relation = other.relation ? plan.model.relations.find((each) => each.id === other.relation) : undefined;
      if (!relation || (relation.from !== entity && relation.to !== entity)) continue;
      const joined = `views/${shown.id}/appearances/${other.name}`;
      if (paths.includes(joined)) continue;
      paths.push(joined);
      connectors += 1;
    }
  }
  return { operations: paths.map((path) => ({ op: "remove", path })), names, connectors };
}

/**
 * What the status line says of a removal.
 *
 * @example
 * spokenDeletion({ operations, names: ["Receiver"], connectors: 1 }); // "Deleted Receiver and its connector."
 * spokenDeletion({ operations, names: ["Receiver"], connectors: 0 }, "Cut"); // "Cut Receiver."
 */
export function spokenDeletion(done: Deletion, verb = "Deleted"): string {
  const list = done.names.length === 1 ? (done.names[0] ?? "") : `${done.names.slice(0, -1).join(", ")} and ${done.names.at(-1)}`;
  const joined = done.connectors === 0 ? "" : done.connectors === 1 ? " and its connector" : ` and ${done.connectors} connectors`;
  return `${verb} ${list}${joined}.`;
}
