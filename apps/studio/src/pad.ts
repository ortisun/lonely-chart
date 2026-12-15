// Making from what is selected (the brief of 2026-12-13, wave 2): the next box, connected, as
// the context pad of the BPMN modelers appends the next element and the arrows of draw.io add a
// connected copy of a shape. The copy is a duplicate of the box, a new entity like it with its
// style, placed `CONNECTED_GAP` units beyond it on the side asked, further on while that place
// is taken, and joined to it by a relation and its connector; a scene shows what it reveals,
// so the copy and its connector are revealed at the end of the scene on screen. All of it is
// one edit, one step of undo.
import type { Operation, Plan } from "@lonely-chart/contracts";
import { PlanIndex, appearanceAt, appearanceSize } from "@lonely-chart/visual-runtime";

import { type Clip, freshName, pasteOperations, takenNames } from "./clipboard.ts";
import { connectable, quoted } from "./connect.ts";
import type { Unmovable } from "./move.ts";
import { GRID } from "./snap.ts";
import { pathOfKey } from "./selection.ts";

/** A side of a box, where the copy goes: up, right, down or left. */
export type Side = "n" | "e" | "s" | "w";

/** The space between a box and the copy a side adds, in scene units, as draw.io leaves between cloned shapes. */
export const CONNECTED_GAP = 120;

/** How many places further a copy looks for room before it stands on what is there. */
const FURTHEST = 12;

/** The connected copy to make: its operations, where it stands, and its names. */
export interface ConnectedCopy {
  readonly operations: readonly Operation[];
  /** The path of the copy, which is selected after. */
  readonly path: string;
  readonly name: string;
  readonly relation: string;
  readonly at: readonly [number, number];
  readonly title: string;
}

/** A rectangle of the scene. */
interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Where a copy of the box `area` stands on `side`: `CONNECTED_GAP` beyond it, then a step of
 * its size and the gap further each time that place overlaps a box of `others`, never past the
 * edge of the view, of size `view`. When that line has no free place, the lanes beside it are
 * tried, the nearest first, as a row of draw.io's clones goes on below the one that is full;
 * then the free place of the grid nearest the first place; and when the view has no room left,
 * the first place, moved inside the view, so the copy is never drawn where the view does not
 * show it.
 *
 * @example
 * connectedPlace({ x: 100, y: 100, width: 320, height: 200 }, "e", [], [1920, 1080]); // [540, 100]
 * connectedPlace({ x: 100, y: 100, width: 320, height: 200 }, "w", [], [1920, 1080]); // [0, 100]
 */
export function connectedPlace(area: Area, side: Side, others: readonly Area[], view: readonly [number, number]): [number, number] {
  const [dx, dy] = side === "e" ? [1, 0] : side === "w" ? [-1, 0] : side === "s" ? [0, 1] : [0, -1];
  const stepX = (area.width + CONNECTED_GAP) * dx;
  const stepY = (area.height + CONNECTED_GAP) * dy;
  // A lane beside the line: down for a copy to the left or the right, right for one above or below.
  const laneX = (area.width + CONNECTED_GAP) * Math.abs(dy);
  const laneY = (area.height + CONNECTED_GAP) * Math.abs(dx);
  const overlaps = (x: number, y: number) => others.some((other) => x < other.x + other.width && x + area.width > other.x && y < other.y + other.height && y + area.height > other.y);
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x + area.width <= view[0] && y + area.height <= view[1];
  for (const lane of LANES) {
    for (let step = 1; step <= FURTHEST; step += 1) {
      const [x, y] = [area.x + stepX * step + laneX * lane, area.y + stepY * step + laneY * lane];
      if (!inside(x, y)) break;
      if (!overlaps(x, y)) return [Math.round(x), Math.round(y)];
    }
  }
  const clamp = (value: number, size: number, most: number) => Math.round(Math.min(Math.max(value, 0), Math.max(most - size, 0)));
  const [firstX, firstY] = [clamp(area.x + stepX, area.width, view[0]), clamp(area.y + stepY, area.height, view[1])];
  let nearest: [number, number] | null = null;
  let distance = Number.POSITIVE_INFINITY;
  for (let y = 0; y + area.height <= view[1]; y += GRID) {
    for (let x = 0; x + area.width <= view[0]; x += GRID) {
      const away = (x - firstX) ** 2 + (y - firstY) ** 2;
      if (away < distance && !overlaps(x, y) && !overlaps(x - CONNECTED_GAP / 2, y - CONNECTED_GAP / 2) && !overlaps(x + CONNECTED_GAP / 2, y + CONNECTED_GAP / 2)) {
        nearest = [x, y];
        distance = away;
      }
    }
  }
  return nearest ?? [firstX, firstY];
}

/** The lanes a copy tries, the line of its side first, then beside it, nearest first. */
const LANES = [0, 1, -1, 2, -2, 3, -3];

/**
 * The operations that add a copy of the box `from` on `side` of it, connected from it: the
 * duplicate `clip` holds, as a new entity, placed by {@link connectedPlace}; a relation from the
 * box to the copy and its connector, an elbow; and a `reveal` of both at the end of `scene`. A
 * box with no thing of the model takes one first, as a connection gives it, and so does its
 * copy. Refused for what cannot be connected, and for a box whose place the layout gives.
 * Given `at`, the corner of the copy stands there, inside the view, as where a connector
 * dragged from the box was dropped on no box.
 *
 * @example
 * connectedCopy(plan, "wire", "sender", "e", clip).operations;
 * // add model/entities {id: sender-2, ...}; add views/wire/appearances; set .../#4/entity; set .../#4/at;
 * // add model/relations {id: sender-to-sender-2, from: sender, to: sender-2}; add {relation: sender-to-sender-2, connector: elbow}
 */
export function connectedCopy(
  plan: Plan,
  view: string | null,
  from: string,
  side: Side,
  clip: Clip,
  scene?: { readonly story: string; readonly scene: string },
  at?: readonly [number, number],
): ConnectedCopy | Unmovable {
  const one = connectable(plan, view, from);
  if ("refused" in one) return one;
  const shown = plan.views.find((each) => each.id === view);
  const name = pathOfKey(plan, view, from)?.split("/")[3];
  const appearance = shown?.appearances.find((each) => each.name === name);
  if (!shown || !appearance) return { key: from, refused: "There is no view on screen to add to." };
  const corner = appearanceAt(appearance);
  const size = appearanceSize(appearance);
  if (!corner || !size) return { key: from, refused: "The layout places this box, so a copy has no place beside it. Write its at and its size first." };
  const others: Area[] = shown.appearances.flatMap((each) => {
    const place = appearanceAt(each);
    const extent = appearanceSize(each);
    return place && extent && !each.relation ? [{ x: place[0], y: place[1], width: extent[0], height: extent[1] }] : [];
  });
  const viewSize = new PlanIndex(plan).size(shown.id);
  const place = at ? inView(at, size, viewSize) : connectedPlace({ x: corner[0], y: corner[1], width: size[0], height: size[1] }, side, others, viewSize);
  const pasted = pasteOperations(plan, shown.id, clip, 0, { newEntities: true });
  if ("refused" in pasted) return { key: from, refused: pasted.refused };
  const [copy] = pasted.names;
  if (copy === undefined) return { key: from, refused: "The box could not be copied from the code. Correct the code first." };
  const list = `views/${shown.id}/appearances`;
  const added = `${list}/#${shown.appearances.length + 1}`;
  const operations: Operation[] = [...pasted.operations, { op: "set", path: `${added}/at`, value: { source: `[${place[0]}, ${place[1]}]` } }];
  // A box with no thing of the model, and so its copy, takes an entity of its name, as a
  // connection gives one.
  const copyEntity = copy;
  if (one.promote) {
    const entity = (id: string) => `{id: ${id}, title: ${quoted(one.title)}}`;
    // A document of drawings alone may have no model yet, or one without entities.
    const model = plan.model;
    const written = model.relations.length > 0 || model.signals.length > 0 || model.components.some((each) => !each.id.includes("."));
    operations.push(
      model.entities.length > 0
        ? { op: "add", path: "model/entities", value: { source: entity(one.entity) } }
        : written
          ? { op: "set", path: "model/entities", value: { source: `[${entity(one.entity)}]` } }
          : { op: "set", path: "model", value: { source: `{entities: [${entity(one.entity)}]}` } },
      { op: "add", path: "model/entities", value: { source: entity(copy) } },
      { op: "set", path: `${one.promote}/entity`, value: { source: one.entity } },
      { op: "remove", path: `${one.promote}/id` },
      { op: "set", path: `${added}/entity`, value: { source: copy } },
      { op: "remove", path: `${added}/id` },
    );
    if (one.unlabeled) operations.push({ op: "set", path: `${one.promote}/text`, value: { text: "" } }, { op: "set", path: `${added}/text`, value: { text: "" } });
  }
  const taken = takenNames(plan);
  for (const name of pasted.names) taken.add(name);
  const base = `${one.entity}-to-${copyEntity}`;
  const relation = taken.has(base) ? freshName(taken, base) : base;
  operations.push(
    { op: "add", path: "model/relations", value: { source: `{id: ${relation}, from: ${one.entity}, to: ${copyEntity}}` } },
    { op: "add", path: list, value: { source: `{relation: ${relation}, connector: elbow}` } },
  );
  if (scene) operations.push({ op: "add", path: `stories/${scene.story}/scenes/${scene.scene}/actions`, value: { source: `reveal: [${copyEntity}, ${relation}]` } });
  return { operations, path: `${list}/${copyEntity}`, name: copyEntity, relation, at: place, title: one.title };
}

/** A corner moved so that a box of `size` stands inside a view of size `view`, in whole units. */
function inView(at: readonly [number, number], size: readonly [number, number], view: readonly [number, number]): [number, number] {
  const clamp = (value: number, extent: number, most: number) => Math.round(Math.min(Math.max(value, 0), Math.max(most - extent, 0)));
  return [clamp(at[0], size[0], view[0]), clamp(at[1], size[1], view[1])];
}

/** What the status line says of a connected copy. */
export function spokenCopy(made: Pick<ConnectedCopy, "title" | "name">, side: Side): string {
  const where = { n: "above", e: "to the right of", s: "below", w: "to the left of" }[side];
  return `Added ${made.name} ${where} ${made.title}, connected.`;
}
