// Connect two boxes on the canvas (design 10, decision 17). A connector draws a relation of the
// model, so connecting two boxes joins their entities: a relation from the first to the
// second, unless the model already has one that this view does not draw yet, and its
// connector in the view. A box that shows no thing of the model, such as a drawing of the asset
// drawer, becomes one as it is connected: the model takes an entity of its name, and the box
// shows it, so any two boxes can be joined, as any two shapes of draw.io or Excalidraw can. A scene shows only what it reveals, so the connector is revealed at
// the end of the scene on screen, as a paste reveals its copies.
import type { Operation, Plan } from "@lonely-chart/contracts";
import type { Side } from "@lonely-chart/visual-runtime";

import { freshName, takenNames } from "./clipboard.ts";
import type { Unmovable } from "./move.ts";
import { pathOfKey, titleOf } from "./selection.ts";

/** A box that can be connected: its key, the entity it shows and its title. */
export interface Connectable {
  readonly key: string;
  readonly entity: string;
  readonly title: string;
  /** For a box that shows no thing of the model: the path of its appearance, which takes the entity `entity` as it is connected. */
  readonly promote?: string;
  /** For a drawing of an asset with no words: it keeps none, rather than showing the title of its new thing. */
  readonly unlabeled?: boolean;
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
  if (!appearance.entity) {
    // Its name becomes the name of a thing of the model, unless a thing already has it.
    if (plan.model.entities.some((each) => each.id === appearance.name)) return { key, refused: `The model already has a thing named ${appearance.name}. Give this box another name in the code to connect it.` };
    const title = titleOf(plan, path);
    return { key, entity: appearance.name, title: title === appearance.name ? spoken(title) : title, promote: path, ...(appearance.properties["asset"] !== undefined && appearance.properties["text"] === undefined ? { unlabeled: true } : {}) };
  }
  return { key, entity: appearance.entity, title: titleOf(plan, path) };
}

/** A connection to make: its operations, the relation it draws, and the titles of its ends. */
export interface Connection {
  readonly operations: readonly Operation[];
  readonly relation: string;
  readonly made: boolean;
  readonly path: string;
  readonly titles: readonly [string, string];
  /** The side of the second box the connector is fixed to, or null when its route chooses. */
  readonly toSide: Side | null;
}

/**
 * The operations that connect the box `from` to the box `to` of the canvas `view`: a relation
 * `<from>-to-<to>`, or the first free name after it, unless the model has a relation from the
 * one to the other that the view does not draw; its connector, an elbow as draw.io draws a new edge, at the end of the
 * view, fixed to the side `toSide` of `to` when it is given, as an end dropped on the middle of a
 * side is; and a `reveal` of it at the end of `scene` when it is given.
 *
 * @example
 * connection(plan, "wire", "sender", "receiver").operations;
 * // add {id: sender-to-receiver, from: sender, to: receiver}; add {relation: sender-to-receiver, connector: elbow}
 * connection(plan, "wire", "sender", "receiver", undefined, "top").operations.at(-1);
 * // add {relation: sender-to-receiver, connector: elbow, to-side: top}
 */
export function connection(
  plan: Plan,
  view: string | null,
  from: string,
  to: string,
  scene?: { readonly story: string; readonly scene: string },
  toSide: Side | null = null,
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
  const operations: Operation[] = [...promotions(plan, [one, other])];
  let relation: string;
  if (existing) {
    relation = existing.id;
  } else {
    const taken = takenNames(plan);
    const base = `${one.entity}-to-${other.entity}`;
    relation = taken.has(base) ? freshName(taken, base) : base;
    operations.push({ op: "add", path: "model/relations", value: { source: `{id: ${relation}, from: ${one.entity}, to: ${other.entity}}` } });
  }
  operations.push({ op: "add", path: `views/${shown.id}/appearances`, value: { source: `{relation: ${relation}, connector: elbow${toSide ? `, to-side: ${toSide}` : ""}}` } });
  if (scene) operations.push({ op: "add", path: `stories/${scene.story}/scenes/${scene.scene}/actions`, value: { source: `reveal: ${relation}` } });
  return { operations, relation, made: !existing, path: `views/${shown.id}/appearances/${relation}`, titles: [one.title, other.title], toSide };
}

/**
 * What the status line says of a connection made: its two ends, the side of the second it is
 * fixed to, and the relation of the model it draws when the model had it already.
 *
 * @example
 * spokenConnection({ titles: ["Sender", "Receiver"], toSide: "top", made: true, relation: "sender-to-receiver" });
 * // "Connected Sender to Receiver at the middle of its top side."
 */
export function spokenConnection(made: Pick<Connection, "titles" | "toSide" | "made" | "relation">): string {
  const side = made.toSide ? ` at the middle of its ${made.toSide} side` : "";
  return `Connected ${made.titles[0]} to ${made.titles[1]}${side}${made.made ? "" : `, drawing ${made.relation}`}.`;
}

/**
 * The operations that make a thing of the model of each box that shows none, so that it can be
 * connected: an entity of its name and title, which the box then shows in place of its own
 * name. A document of drawings alone may have no model yet: one with no thing, relation, signal
 * or component of its own is written whole.
 *
 * @example
 * promotions(plan, [connectable(plan, "page", "page/square")]);
 * // set model {entities: [{id: square, title: Square}]}; set the box's entity; remove its id
 */
export function promotions(plan: Plan, ends: readonly Connectable[]): Operation[] {
  const operations: Operation[] = [];
  let entities = plan.model.entities.length;
  const model = plan.model;
  let modelWritten = entities > 0 || model.relations.length > 0 || model.signals.length > 0 || model.components.some((each) => !each.id.includes("."));
  for (const end of ends) {
    if (!end.promote) continue;
    const entity = `{id: ${end.entity}, title: ${quoted(end.title)}}`;
    operations.push(
      entities > 0
        ? { op: "add", path: "model/entities", value: { source: entity } }
        : modelWritten
          ? { op: "set", path: "model/entities", value: { source: `[${entity}]` } }
          : { op: "set", path: "model", value: { source: `{entities: [${entity}]}` } },
    );
    entities += 1;
    modelWritten = true;
    operations.push({ op: "set", path: `${end.promote}/entity`, value: { source: end.entity } });
    operations.push({ op: "remove", path: `${end.promote}/id` });
    if (end.unlabeled) operations.push({ op: "set", path: `${end.promote}/text`, value: { text: "" } });
  }
  return operations;
}

/** A name said as words: `square-2` as "Square 2". */
function spoken(name: string): string {
  const words = name.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * A title written as a value: as it is when it reads as one word or a few, quoted otherwise.
 *
 * @example
 * quoted("Pod"); // "Pod"
 * quoted("Pod: one"); // "\"Pod: one\""
 */
export function quoted(title: string): string {
  return /^[A-Za-z][\w .-]*$/.test(title) && !/[:#]/.test(title) ? title : JSON.stringify(title);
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
