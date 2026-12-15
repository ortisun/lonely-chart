// Structure on the canvas (design 11): containers that hold boxes, lanes, the lock and the
// space tool, as the BPMN modelers and draw.io have them. A container is a group with its own
// `at` and `size` (decision 1); what it holds follows the drop (decision 2); a lock is written
// in the document (decision 3); a lane is a container under another, made with room (decision
// 4); the panel of the layers lists the view (decision 5); and the space tool moves what stands
// beyond a line (decision 6). This module holds no state: it reads the plan and writes the
// operations, so the canvas, the menus and the tests share one rule.
import type { Appearance, Operation, Plan } from "@lonely-chart/contracts";
import { appearanceAt, appearanceSize, keyOf } from "@lonely-chart/visual-runtime";

import { freshName, takenNames } from "./clipboard.ts";
import type { Movable } from "./move.ts";

/** A rectangle of the scene, in its units. */
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What a change of structure writes, what it made, and what the status line says. */
export interface Structured {
  readonly operations: Operation[];
  /** The path of what is selected after it, when something was made. */
  readonly path: string | null;
  readonly done: string;
}

/** The smallest a container shrinks to under the space tool, in scene units across and down. */
export const CONTAINER_MIN = 40;

/** The title of a container the tool Frame draws. */
export const FRAME_TITLE = "Frame";

/** The title of a lane Add a lane adds. */
export const LANE_TITLE = "Lane";

type View = Plan["views"][number];

/** A property that is a text, or undefined. */
function text(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** Whether an appearance is a container: a group with its own place and size (decision 1). */
export function isContainer(appearance: Appearance): boolean {
  return Boolean(appearance.members) && appearanceAt(appearance) !== undefined && appearanceSize(appearance) !== undefined;
}

/** Whether an appearance is locked (decision 3): its `locked` is `true`. */
export function isLocked(appearance: Appearance): boolean {
  const value = appearance.properties["locked"];
  return value === "true" || (value as unknown) === true;
}

/** The rectangle of an appearance that writes its place and its size, or null. */
export function areaOf(appearance: Appearance): Area | null {
  const at = appearanceAt(appearance);
  const size = appearanceSize(appearance);
  return at && size ? { x: at[0], y: at[1], width: size[0], height: size[1] } : null;
}

/** Whether `inner` stands wholly inside `outer`. */
function inside(inner: Area, outer: Area): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
}

/** The title a person reads for an appearance: its words, the title of its thing, or its name. */
export function titleOf(plan: Plan, appearance: Appearance): string {
  const words = text(appearance.properties["text"]);
  if (words) return words;
  const entity = appearance.entity ? plan.model.entities.find((each) => each.id === appearance.entity) : undefined;
  if (entity?.title) return entity.title;
  const relation = appearance.relation ? plan.model.relations.find((each) => each.id === appearance.relation) : undefined;
  if (relation?.label) return relation.label;
  return appearance.name;
}

/** The container that holds `name` in `view`, the first that lists it, or undefined. */
export function containerOf(view: View, name: string): Appearance | undefined {
  return view.appearances.find((each) => isContainer(each) && each.members?.includes(name));
}

/** `name` and every name it holds, through the groups it holds. */
function heldBy(view: View, name: string, found: Set<string> = new Set()): Set<string> {
  if (found.has(name)) return found;
  found.add(name);
  for (const member of view.appearances.find((each) => each.name === name)?.members ?? []) heldBy(view, member, found);
  return found;
}

/**
 * The innermost container of `view` that holds `area` wholly, leaving out the names of
 * `except`; null when none does.
 */
export function innermostContainer(view: View, area: Area, except: ReadonlySet<string> = new Set()): Appearance | null {
  let best: { appearance: Appearance; size: number } | null = null;
  for (const appearance of view.appearances) {
    if (!isContainer(appearance) || except.has(appearance.name)) continue;
    const frame = areaOf(appearance);
    if (!frame || !inside(area, frame)) continue;
    const size = frame.width * frame.height;
    if (!best || size < best.size) best = { appearance, size };
  }
  return best?.appearance ?? null;
}

/** The source of a list of names, as YAML writes it. */
function listSource(names: readonly string[]): string {
  return `[${names.join(", ")}]`;
}

/**
 * The operations that give each name of `wanted` the container it maps to, or none for null:
 * the name leaves the container that lists it and joins the one wanted. One `set` of `members`
 * a container changed, in the order of the view.
 */
function regroup(view: View, wanted: ReadonlyMap<string, string | null>): Operation[] {
  const lists = new Map<string, string[]>();
  const listOf = (container: Appearance): string[] => {
    const known = lists.get(container.name);
    if (known) return known;
    const made = [...(container.members ?? [])];
    lists.set(container.name, made);
    return made;
  };
  for (const [name, target] of wanted) {
    const current = containerOf(view, name);
    if ((current?.name ?? null) === target) continue;
    if (current) {
      const list = listOf(current);
      list.splice(list.indexOf(name), 1);
    }
    const joined = target ? view.appearances.find((each) => each.name === target) : undefined;
    if (joined) listOf(joined).push(name);
  }
  return view.appearances
    .filter((each) => lists.has(each.name))
    .map((each) => ({ op: "set", path: `views/${view.id}/appearances/${each.name}/members`, value: { source: listSource(lists.get(each.name) ?? []) } }));
}

/**
 * What a drop of the boxes `moved`, at the places given, changes in what the containers hold
 * (decision 2): a box wholly inside a container joins the innermost one, and a box wholly out of
 * its container leaves it. A box whose container moves with it, and a container that moves,
 * are not a target.
 *
 * @example
 * dropOperations(company, "process", [{ name: "order", area: { x: 760, y: 600, width: 280, height: 100 } }]);
 * // { operations: [set …/shop/members [pay], set …/warehouse/members [pick, ship, order]], said: "Moved Take the order into The warehouse." }
 */
export function dropOperations(plan: Plan, viewId: string, moved: readonly { readonly name: string; readonly area: Area }[]): { readonly operations: Operation[]; readonly said: string | null } {
  const view = plan.views.find((each) => each.id === viewId);
  if (!view) return { operations: [], said: null };
  const movedNames = new Set(moved.map((each) => each.name));
  const wanted = new Map<string, string | null>();
  const said: string[] = [];
  for (const { name, area } of moved) {
    const current = containerOf(view, name);
    if (current && movedNames.has(current.name)) continue;
    const except = new Set([...heldBy(view, name), ...movedNames]);
    const target = innermostContainer(view, area, except);
    if ((current?.name ?? null) === (target?.name ?? null)) continue;
    wanted.set(name, target?.name ?? null);
    const appearance = view.appearances.find((each) => each.name === name);
    const title = appearance ? titleOf(plan, appearance) : name;
    said.push(target ? `Moved ${title} into ${titleOf(plan, target)}.` : `Took ${title} out of ${current ? titleOf(plan, current) : "its container"}.`);
  }
  return { operations: regroup(view, wanted), said: said.length > 0 ? said.join(" ") : null };
}

/**
 * What a drag of `nodes` to `targets`, their new places in the same order, changes in what the
 * containers hold, by {@link dropOperations}. A node a `move` of the story places keeps its
 * container, since the drag changes that move and not its place in the view.
 *
 * @example
 * droppedIn(company, [{ key: "order", path: "views/process/appearances/order", at: [360, 280] }], [[360, 600]]);
 * // { operations: [set …/shop/members [pay], set …/warehouse/members [pick, ship, order]], said: "Moved Take the order into The warehouse." }
 */
export function droppedIn(plan: Plan, nodes: readonly Movable[], targets: readonly (readonly [number, number])[]): { readonly operations: Operation[]; readonly said: string | null } {
  const moved: { name: string; area: Area }[] = [];
  let viewId: string | null = null;
  nodes.forEach((node, at) => {
    const target = targets[at];
    const [root, id, , name] = node.path.split("/");
    if (node.mover || !target || root !== "views" || !id || !name) return;
    const appearance = plan.views.find((each) => each.id === id)?.appearances.find((each) => each.name === name);
    const size = appearance ? appearanceSize(appearance) : undefined;
    if (!size || (viewId !== null && viewId !== id)) return;
    viewId = id;
    moved.push({ name, area: { x: target[0], y: target[1], width: size[0], height: size[1] } });
  });
  return viewId === null ? { operations: [], said: null } : dropOperations(plan, viewId, moved);
}

/**
 * Where a new appearance goes in the list, counted from 1 as a transaction counts: before the
 * first of `names`, so it is drawn under them; first when there is none.
 */
function positionBefore(view: View, names: readonly string[]): number {
  const indexes = names.map((name) => view.appearances.findIndex((each) => each.name === name)).filter((index) => index >= 0);
  return (indexes.length > 0 ? Math.min(...indexes) : 0) + 1;
}

/**
 * Draw a container over `area` of the view, as the tool Frame does (decision 2): titled
 * {@link FRAME_TITLE}, named `frame` or `frame-2`, holding what stands wholly inside it, except
 * what a container inside it already holds, written before them so it is drawn under them,
 * joining the container that holds it, and revealed at the end of the scene on screen. It grows
 * upward when needed so that its title stands {@link TITLE_ROOM} above the boxes it holds.
 *
 * @example
 * frameAddition(company, { view: "process", scene: { story: "main", scene: "the-process" }, area: { x: 300, y: 240, width: 800, height: 180 } });
 * // { path: "views/process/appearances/frame", done: "Added Frame around Take the order and Take the payment. …" }
 */
export function frameAddition(plan: Plan, target: { readonly view: string; readonly scene: { readonly story: string; readonly scene: string } | null; readonly area: Area }): Structured | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === target.view);
  if (!view) return { refused: "There is no view on screen to draw a frame in. Add a scene that shows a canvas view first." };
  if (view.kind !== "canvas") return { refused: `A view of kind ${view.kind} draws its parts from its source. Draw the frame in a canvas view.` };
  const area = { x: Math.round(target.area.x), y: Math.round(target.area.y), width: Math.round(target.area.width), height: Math.round(target.area.height) };
  const covered = view.appearances.filter((each) => !each.relation && !isLocked(each) && (() => {
    const own = areaOf(each);
    return own !== null && inside(own, area);
  })());
  const coveredNames = new Set(covered.map((each) => each.name));
  // What a covered container holds stays in it.
  const members = covered.filter((each) => {
    const holder = containerOf(view, each.name);
    return !holder || !coveredNames.has(holder.name);
  }).map((each) => each.name);
  const taken = takenNames(plan);
  const name = taken.has("frame") ? freshName(taken, "frame") : "frame";
  const parent = innermostContainer(view, area);
  // The title stands at the top left inside the frame: a frame drawn close around its boxes
  // grows upward so that the boxes do not cover it.
  const tops = members.flatMap((member) => {
    const own = areaOf(view.appearances.find((each) => each.name === member) as Appearance);
    return own ? [own.y] : [];
  });
  const top = tops.length > 0 ? Math.min(...tops) - TITLE_ROOM : area.y;
  if (top < area.y) {
    area.height += area.y - top;
    area.y = top;
  }
  const operations: Operation[] = [
    {
      op: "add",
      path: `views/${view.id}/appearances`,
      position: positionBefore(view, members),
      value: { source: `{id: ${name}, members: ${listSource(members)}, shape: rectangle, at: [${area.x}, ${area.y}], size: [${area.width}, ${area.height}], text: ${FRAME_TITLE}}` },
    },
  ];
  // The frame takes its members from the container that held them, and joins it in their place.
  if (parent) {
    const list = (parent.members ?? []).filter((each) => !members.includes(each));
    list.push(name);
    operations.push({ op: "set", path: `views/${view.id}/appearances/${parent.name}/members`, value: { source: listSource(list) } });
  }
  if (target.scene) operations.push({ op: "add", path: `stories/${target.scene.story}/scenes/${target.scene.scene}/actions`, value: { source: `reveal: ${name}` } });
  const titles = members.map((each) => titleOf(plan, view.appearances.find((one) => one.name === each) as Appearance));
  const around = titles.length === 0 ? "" : ` around ${titles.length === 1 ? titles[0] : `${titles.slice(0, -1).join(", ")} and ${titles.at(-1)}`}`;
  return { operations, path: `views/${view.id}/appearances/${name}`, done: `Added ${FRAME_TITLE}${around}. Press Enter to write its title.` };
}

/** Which way the space tool moves things: across, along x, or down, along y. */
export type Axis = "x" | "y";

/**
 * The operations of the space tool (decision 6): everything of the view that stands wholly at
 * or beyond `line` on `axis` moves by `delta`, a container across the line grows or shrinks by
 * it, never below {@link CONTAINER_MIN}, and every bend of a connector at or beyond the line moves
 * with it. What has no place written, as what automatic layout placed, stays. When what moved
 * or grew passes the edge of the view, the view grows to hold it with the margin it had, as
 * draw.io grows its page; room taken away never shrinks the view.
 *
 * @example
 * spaceOperations(company, "process", "x", 900, 120);
 * // { operations: [set …/company/size, set …/shop/size, set …/warehouse/size, set …/ship/at], moved: 1, grown: 3, view: null }
 */
export function spaceOperations(plan: Plan, viewId: string, axis: Axis, line: number, delta: number): { readonly operations: Operation[]; readonly moved: number; readonly grown: number; readonly view: readonly [number, number] | null } {
  const view = plan.views.find((each) => each.id === viewId);
  const operations: Operation[] = [];
  let moved = 0;
  let grown = 0;
  if (!view || delta === 0) return { operations, moved, grown, view: null };
  const along = axis === "x" ? 0 : 1;
  const step = Math.round(delta);
  // The far edge of what the view holds, before and after, to grow the view when it passes it.
  let farBefore = -Infinity;
  let farAfter = -Infinity;
  for (const appearance of view.appearances) {
    const path = `views/${view.id}/appearances/${appearance.name}`;
    if (appearance.relation) {
      const via = appearance.properties["via"];
      if (!Array.isArray(via)) continue;
      const bends = via.map((bend) => (Array.isArray(bend) ? bend.map((each) => (typeof each === "number" ? each : Number.NaN)) : []));
      if (!bends.some((bend) => (bend[along] ?? -Infinity) >= line)) continue;
      const shifted = bends.map((bend) => bend.map((value, index) => (index === along && value >= line ? value + step : value)));
      operations.push({ op: "set", path: `${path}/via`, value: { source: `[${shifted.map((bend) => `[${bend.join(", ")}]`).join(", ")}]` } });
      moved += 1;
      continue;
    }
    const at = appearanceAt(appearance);
    if (!at) continue;
    const size = appearanceSize(appearance);
    const far = at[along] + (size?.[along] ?? 0);
    farBefore = Math.max(farBefore, far);
    if (at[along] >= line) {
      const next: [number, number] = [at[0], at[1]];
      next[along] += step;
      operations.push({ op: "set", path: `${path}/at`, value: { source: `[${Math.round(next[0])}, ${Math.round(next[1])}]` } });
      moved += 1;
      farAfter = Math.max(farAfter, far + step);
    } else if (size && isContainer(appearance) && at[along] + size[along] > line) {
      const next: [number, number] = [size[0], size[1]];
      next[along] = Math.max(CONTAINER_MIN, size[along] + step);
      farAfter = Math.max(farAfter, at[along] + next[along]);
      if (next[along] === size[along]) continue;
      operations.push({ op: "set", path: `${path}/size`, value: { source: `[${Math.round(next[0])}, ${Math.round(next[1])}]` } });
      grown += 1;
    } else farAfter = Math.max(farAfter, far);
  }
  const extent = extentOf(view);
  if (step > 0 && farAfter > extent[along]) {
    const next: [number, number] = [extent[0], extent[1]];
    next[along] = Math.round(farAfter + Math.max(0, extent[along] - farBefore));
    operations.push({ op: "set", path: `views/${view.id}/size`, value: { source: `[${next[0]}, ${next[1]}]` } });
    return { operations, moved, grown, view: next };
  }
  return { operations, moved, grown, view: null };
}

/** How far down the view the appearances with a place reach. */
function farthest(view: Plan["views"][number]): number {
  let far = -Infinity;
  for (const appearance of view.appearances) {
    const at = appearanceAt(appearance);
    if (at) far = Math.max(far, at[1] + (appearanceSize(appearance)?.[1] ?? 0));
  }
  return far;
}

/** The size of a view in scene units: the `size` it writes, or 1920 by 1080. */
function extentOf(view: Plan["views"][number]): [number, number] {
  const written = view.properties["size"];
  return Array.isArray(written) && typeof written[0] === "number" && typeof written[1] === "number" ? [written[0], written[1]] : [1920, 1080];
}

/** What the status line says after the space tool. */
export function spaceWords(axis: Axis, delta: number, moved: number, grown: number, view: readonly [number, number] | null = null): string {
  const way = axis === "x" ? "across" : "down";
  const made = delta > 0 ? `Made ${Math.round(delta)} units of room ${way}` : `Took ${Math.round(-delta)} units of room away ${way}`;
  const parts = [moved > 0 ? `moved ${moved} ${moved === 1 ? "thing" : "things"}` : "", grown > 0 ? `${delta > 0 ? "widened" : "narrowed"} ${grown} ${grown === 1 ? "container" : "containers"}` : ""].filter(Boolean);
  const grew = view ? ` The view is now ${view[0]} by ${view[1]}.` : "";
  return parts.length > 0 ? `${made}: ${parts.join(" and ")}.${grew}` : `${made}: nothing stood beyond the line.`;
}

/**
 * Add a lane under the container `name` (decision 4): a container of its width and height,
 * titled {@link LANE_TITLE}, named `lane` or `lane-2`, written right after it, in the container
 * that holds it, if any, after room is made under it by the space rule, which grows that
 * container; revealed at the end of the scene on screen.
 *
 * @example
 * laneAddition(company, "process", { story: "main", scene: "the-process" }, "warehouse");
 * // { path: "views/process/appearances/lane", done: "Added a lane under The warehouse." }
 */
export function laneAddition(plan: Plan, viewId: string, scene: { readonly story: string; readonly scene: string } | null, name: string): Structured | { readonly refused: string } {
  const view = plan.views.find((each) => each.id === viewId);
  const container = view?.appearances.find((each) => each.name === name);
  const area = container ? areaOf(container) : null;
  if (!view || !container || !isContainer(container) || !area) return { refused: "Add a lane under a container: select one, or draw one with the tool Frame." };
  const bottom = area.y + area.height;
  const room = spaceOperations(plan, viewId, "y", bottom, area.height);
  // The lane itself may pass the bottom of the view, which then grows to hold it.
  const before = extentOf(view);
  const height = Math.max(room.view?.[1] ?? before[1], bottom + area.height + Math.max(0, before[1] - farthest(view)));
  const grows = height > before[1];
  const roomOperations = grows ? room.operations.filter((each) => !("path" in each && each.path === `views/${view.id}/size`)) : room.operations;
  const taken = takenNames(plan);
  const lane = taken.has("lane") ? freshName(taken, "lane") : "lane";
  const index = view.appearances.findIndex((each) => each.name === name);
  const operations: Operation[] = [
    ...roomOperations,
    ...(grows ? [{ op: "set", path: `views/${view.id}/size`, value: { source: `[${before[0]}, ${Math.round(height)}]` } } as Operation] : []),
    {
      op: "add",
      path: `views/${view.id}/appearances`,
      // Right after the container, counted from 1.
      position: index + 2,
      value: { source: `{id: ${lane}, members: [], shape: rectangle, at: [${area.x}, ${bottom}], size: [${area.width}, ${area.height}], text: ${LANE_TITLE}}` },
    },
  ];
  const parent = containerOf(view, name);
  if (parent) operations.push({ op: "set", path: `views/${view.id}/appearances/${parent.name}/members`, value: { source: listSource([...(parent.members ?? []), lane]) } });
  if (scene) operations.push({ op: "add", path: `stories/${scene.story}/scenes/${scene.scene}/actions`, value: { source: `reveal: ${lane}` } });
  const grew = grows ? ` The view is now ${before[0]} by ${Math.round(height)}.` : "";
  return { operations, path: `views/${view.id}/appearances/${lane}`, done: `Added a lane under ${titleOf(plan, container)}.${grew}` };
}

/**
 * Lock the appearances `names` of the view, or unlock them (decision 3): `locked: true`
 * written, or the key removed. Those already so are left.
 *
 * @example
 * lockOperations(company, "process", ["order"], true);
 * // [{ op: "set", path: "views/process/appearances/order/locked", value: { source: "true" } }]
 */
export function lockOperations(plan: Plan, viewId: string, names: readonly string[], lock: boolean): Operation[] {
  const view = plan.views.find((each) => each.id === viewId);
  if (!view) return [];
  return names.flatMap((name): Operation[] => {
    const appearance = view.appearances.find((each) => each.name === name);
    if (!appearance || isLocked(appearance) === lock) return [];
    const path = `views/${view.id}/appearances/${name}/locked`;
    return [lock ? { op: "set", path, value: { source: "true" } } : { op: "remove", path }];
  });
}

/** The keys of the canvas the locked appearances of a view draw. */
export function lockedKeys(plan: Plan, viewId: string | null): Set<string> {
  const view = plan.views.find((each) => each.id === viewId);
  return new Set(view?.appearances.filter(isLocked).map((each) => keyOf(view.id, each)) ?? []);
}

/** The keys of the canvas the containers of a view draw. */
export function containerKeys(plan: Plan, viewId: string | null): Set<string> {
  const view = plan.views.find((each) => each.id === viewId);
  return new Set(view?.appearances.filter(isContainer).map((each) => keyOf(view.id, each)) ?? []);
}

/** The room a container's title takes above what it holds, in scene units. */
export const TITLE_ROOM = 60;

/** A row of the panel of the layers (decision 5). */
export interface LayerRow {
  /** The key the canvas draws it with. */
  readonly key: string;
  readonly name: string;
  readonly title: string;
  /** How many containers hold it. */
  readonly depth: number;
  readonly kind: "container" | "group" | "connector" | "text" | "line" | "box";
  readonly locked: boolean;
}

/** The kind of a row, for its icon. */
function kindOf(appearance: Appearance): LayerRow["kind"] {
  if (isContainer(appearance)) return "container";
  if (appearance.members) return "group";
  if (appearance.relation) return "connector";
  const shape = text(appearance.properties["shape"]);
  return shape === "text" ? "text" : shape === "line" ? "line" : "box";
}

/**
 * The rows of the panel of the layers for a view: every appearance, the one drawn on top
 * first, each container followed by what it holds, one step in.
 *
 * @example
 * layersOf(company, "process").map((row) => `${"  ".repeat(row.depth)}${row.title}`);
 * // ["then-ship", "then-pick", "then-pay", "The company", "  The warehouse", "    Ship the parcel", …]
 */
export function layersOf(plan: Plan, viewId: string | null): LayerRow[] {
  const view = plan.views.find((each) => each.id === viewId);
  if (!view) return [];
  const rows: LayerRow[] = [];
  const placed = new Set<string>();
  const front = [...view.appearances].reverse();
  const visit = (appearance: Appearance, depth: number): void => {
    if (placed.has(appearance.name) || depth > 8) return;
    placed.add(appearance.name);
    rows.push({ key: keyOf(view.id, appearance), name: appearance.name, title: titleOf(plan, appearance), depth, kind: kindOf(appearance), locked: isLocked(appearance) });
    if (!isContainer(appearance)) return;
    for (const held of front.filter((each) => appearance.members?.includes(each.name))) visit(held, depth + 1);
  };
  for (const appearance of front) {
    if (containerOf(view, appearance.name)) continue;
    visit(appearance, 0);
  }
  // What a container cycle or a missing holder left out still has a row.
  for (const appearance of front) visit(appearance, 0);
  return rows;
}
