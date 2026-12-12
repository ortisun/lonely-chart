// Connect two boxes on the canvas (design 10, decision 17). A connector draws a relation of the
// model, so connecting two boxes joins their entities: a relation from the first to the
// second, unless the model already has one that this view does not draw yet, and its
// connector in the view. A scene shows only what it reveals, so the connector is revealed at
// the end of the scene on screen, as a paste reveals its copies.
import type { Operation, Plan } from "@lonely-chart/contracts";

import { freshName, takenNames } from "./clipboard.ts";
import type { Unmovable } from "./move.ts";
import { pathOfKey, titleOf } from "./selection.ts";

/** A box that can be connected: its key, the entity it shows and its title. */
export interface Connectable {
  readonly key: string;
  readonly entity: string;
  readonly title: string;
}

/**
 * Whether the node `key` of the view on screen can be connected: a box of a canvas that shows
 * an entity; the reason otherwise.
 *
 * @example
 * connectable(plan, "wire", "sender"); // { key: "sender", entity: "sender", title: "Sender → network" }
 */
export function connectable(plan: Plan, view: string | null, key: string): Connectable | Unmovable {
  const path = pathOfKey(plan, view, key);
  const [, viewId, , name] = path?.split("/") ?? [];
  const shown = plan.views.find((each) => each.id === viewId);
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!path || !shown || !appearance) return { key, refused: "This part is drawn by no appearance of the document, so it cannot be connected." };
  if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} draws its parts from its source. Connect them in the source.` };
  if (appearance.relation) return { key, refused: "A connector joins two boxes; connect the boxes themselves." };
  if (appearance.members) return { key, refused: "A group stands around its members. Connect the members." };
  if (!appearance.entity) return { key, refused: "This box shows no thing of the model, so there is nothing to join. Give it an entity in the code." };
  return { key, entity: appearance.entity, title: titleOf(plan, path) };
}

/** A connection to make: its operations, the relation it draws, and the titles of its ends. */
export interface Connection {
  readonly operations: readonly Operation[];
  readonly relation: string;
  readonly made: boolean;
  readonly path: string;
  readonly titles: readonly [string, string];
}

/**
 * The operations that connect the box `from` to the box `to` of the canvas `view`: a relation
 * `<from>-to-<to>`, or the first free name after it, unless the model has a relation from the
 * one to the other that the view does not draw; its connector, straight, at the end of the
 * view; and a `reveal` of it at the end of `scene` when it is given.
 *
 * @example
 * connection(plan, "wire", "sender", "receiver").operations;
 * // add {id: sender-to-receiver, from: sender, to: receiver}; add {relation: sender-to-receiver, connector: straight}
 */
export function connection(
  plan: Plan,
  view: string | null,
  from: string,
  to: string,
  scene?: { readonly story: string; readonly scene: string },
): Connection | Unmovable {
  const one = connectable(plan, view, from);
  if ("refused" in one) return one;
  const other = connectable(plan, view, to);
  if ("refused" in other) return other;
  if (one.entity === other.entity) return { key: to, refused: "A box is not connected to itself. Drop on another box." };
  const shown = plan.views.find((each) => each.id === view);
  if (!shown) return { key: from, refused: "There is no view on screen to connect in." };
  const drawn = new Set(shown.appearances.flatMap((each) => (each.relation ? [each.relation] : [])));
  const existing = plan.model.relations.find((each) => each.from === one.entity && each.to === other.entity && !drawn.has(each.id));
  const operations: Operation[] = [];
  let relation: string;
  if (existing) {
    relation = existing.id;
  } else {
    const taken = takenNames(plan);
    const base = `${one.entity}-to-${other.entity}`;
    relation = taken.has(base) ? freshName(taken, base) : base;
    operations.push({ op: "add", path: "model/relations", value: { source: `{id: ${relation}, from: ${one.entity}, to: ${other.entity}}` } });
  }
  operations.push({ op: "add", path: `views/${shown.id}/appearances`, value: { source: `{relation: ${relation}, connector: straight}` } });
  if (scene) operations.push({ op: "add", path: `stories/${scene.story}/scenes/${scene.scene}/actions`, value: { source: `reveal: ${relation}` } });
  return { operations, relation, made: !existing, path: `views/${shown.id}/appearances/${relation}`, titles: [one.title, other.title] };
}

/**
 * The boxes of the view on screen that `from` can be connected to, in the order of the view,
 * for the list that the key A opens.
 *
 * @example
 * targetsOf(plan, "wire", "sender"); // [{ key: "receiver", entity: "receiver", title: "Receiver" }]
 */
export function targetsOf(plan: Plan, view: string | null, from: string, keys: readonly string[]): Connectable[] {
  const one = connectable(plan, view, from);
  if ("refused" in one) return [];
  return keys.flatMap((key) => {
    const each = connectable(plan, view, key);
    return "refused" in each || each.entity === one.entity ? [] : [each];
  });
}
