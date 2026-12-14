// What Delete on the canvas removes (design 2, decision 3): the appearances selected, and with
// a box the connectors of its view that join it, which would otherwise join nothing. What goes
// is taken out of everything that names it, as a drawing tool deletes a shape from its groups
// and its animations: a group keeps its other members, and goes with its last one; an action
// keeps its other targets, and goes when it named nothing else. The entities and relations of
// the model stay, since another view may show them; an action that names one goes only when
// no view draws it any more. Whether the document stays whole the compiler still says: the
// studio applies the removal with `keepValid`, so an edit that would break it is refused with
// the compiler's own message.
import type { Appearance, Operation, Plan, Step } from "@lonely-chart/contracts";

import type { Unmovable } from "./move.ts";
import { pathOfKey, titleOf } from "./selection.ts";

/**
 * A removal: its operations, what is said of it, the number of connectors that go with the
 * boxes, and the number of actions of the stories that it changes or removes.
 */
export interface Deletion {
  readonly operations: readonly Operation[];
  readonly names: readonly string[];
  readonly connectors: number;
  readonly actions?: number;
}

/**
 * The removal of the nodes `keys` of the view on screen, with the connectors of that view
 * that join a box removed, the box taken out of the groups and the actions that name it; the
 * reason when one of them cannot be removed from the canvas.
 *
 * @example
 * deletion(plan, "wire", ["receiver"]);
 * // { operations: [remove views/wire/appearances/receiver, remove views/wire/appearances/sends-to], names: ["Receiver"], connectors: 1, actions: 0 }
 * deletion(plan, "process", ["process/squarespace"]).operations;
 * // [remove views/process/appearances/squarespace, remove stories/main/scenes/a-request-arrives/actions/#8]
 */
export function deletion(plan: Plan, view: string | null, keys: readonly string[]): Deletion | Unmovable {
  const paths: string[] = [];
  const names: string[] = [];
  let connectors = 0;
  // The appearances that go, by view, so a group and an action can be cleared of them.
  const going = new Map<string, Set<string>>();
  const goes = (viewId: string, name: string) => {
    const set = going.get(viewId) ?? new Set<string>();
    set.add(name);
    going.set(viewId, set);
  };
  for (const key of keys) {
    const path = pathOfKey(plan, view, key);
    const [, viewId, , name] = path?.split("/") ?? [];
    const shown = plan.views.find((each) => each.id === viewId);
    const appearance = shown?.appearances.find((each) => each.name === name);
    if (!path || !shown || !appearance || !name) return { key, refused: "This part is drawn by no appearance of the document, so there is nothing to delete." };
    if (shown.kind !== "canvas") return { key, refused: `A view of kind ${shown.kind} draws its parts from its source. Change the source to delete them.` };
    if (!paths.includes(path)) {
      paths.push(path);
      names.push(titleOf(plan, path));
      goes(shown.id, name);
    }
    const entity = appearance.entity;
    if (!entity) continue;
    for (const other of shown.appearances) {
      const relation = other.relation ? plan.model.relations.find((each) => each.id === other.relation) : undefined;
      if (!relation || (relation.from !== entity && relation.to !== entity)) continue;
      const joined = `views/${shown.id}/appearances/${other.name}`;
      if (paths.includes(joined)) continue;
      paths.push(joined);
      goes(shown.id, other.name);
      connectors += 1;
    }
  }

  // A group loses the members that go, and goes with its last one, which may empty a group
  // around it in turn.
  const groupSets: Operation[] = [];
  for (let changed = true; changed; ) {
    changed = false;
    for (const shown of plan.views) {
      const gone = going.get(shown.id);
      if (!gone) continue;
      for (const group of shown.appearances) {
        if (!group.members || gone.has(group.name) || !group.members.some((member) => gone.has(member))) continue;
        const kept = group.members.filter((member) => !gone.has(member));
        if (kept.length === 0) {
          gone.add(group.name);
          paths.push(`views/${shown.id}/appearances/${group.name}`);
          changed = true;
        }
      }
    }
  }
  for (const shown of plan.views) {
    const gone = going.get(shown.id);
    if (!gone) continue;
    for (const group of shown.appearances) {
      if (!group.members || gone.has(group.name) || !group.members.some((member) => gone.has(member))) continue;
      const kept = group.members.filter((member) => !gone.has(member));
      groupSets.push({ op: "set", path: `views/${shown.id}/appearances/${group.name}/members`, value: { source: `[${kept.join(", ")}]` } });
    }
  }

  // The words an action may name what goes by: the name of an appearance alone or after its
  // view; an entity or a relation only when no appearance that stays draws it.
  const named = new Set<string>();
  const staying = plan.views.flatMap((shown) => shown.appearances.filter((each) => !going.get(shown.id)?.has(each.name)));
  for (const shown of plan.views) {
    for (const appearance of shown.appearances) {
      if (!going.get(shown.id)?.has(appearance.name)) continue;
      named.add(`${shown.id}/${appearance.name}`);
      const thing = appearance.entity ?? appearance.relation ?? null;
      if (thing === null) named.add(appearance.name);
      else if (!staying.some((other) => drawsThing(other, thing))) named.add(thing);
    }
  }
  const actionOperations: { source: string; operation: Operation }[] = [];
  for (const story of plan.stories) {
    for (const scene of story.scenes) {
      for (const step of scene.steps) {
        const change = actionChange(step, named);
        if (change) actionOperations.push(change);
      }
    }
  }
  // The last action of a list first, so that the removal of one leaves the places of the
  // others before it as they were.
  actionOperations.sort((a, b) => comparePaths(b.source, a.source));
  return {
    operations: [...paths.map((path): Operation => ({ op: "remove", path })), ...groupSets, ...actionOperations.map((each) => each.operation)],
    names,
    connectors,
    actions: actionOperations.length,
  };
}

/** True when the appearance draws the entity or the relation `thing`. */
function drawsThing(appearance: Appearance, thing: string): boolean {
  return appearance.entity === thing || appearance.relation === thing;
}

/** What becomes of a step whose action names something that goes: kept with its other targets, or removed. */
function actionChange(step: Step, named: ReadonlySet<string>): { source: string; operation: Operation } | null {
  const source = step.source;
  if (!source) return null;
  if (step.action === "set-state") return named.has(step.target) ? { source, operation: { op: "remove", path: source } } : null;
  if (!("targets" in step) || !step.targets.some((target) => named.has(target))) return null;
  const kept = step.targets.filter((target) => !named.has(target));
  // A zoom with no target shows the whole view, which is not what it said: it goes too.
  if (kept.length === 0) return { source, operation: { op: "remove", path: source } };
  return { source, operation: { op: "set", path: `${source}/${step.action}/target`, value: { source: `[${kept.join(", ")}]` } } };
}

/**
 * The order of two paths of the document, an item `#n` of a list by its number.
 *
 * @example
 * comparePaths("s/actions/#9", "s/actions/#10"); // negative
 */
export function comparePaths(a: string, b: string): number {
  const left = a.split("/");
  const right = b.split("/");
  for (let at = 0; at < Math.min(left.length, right.length); at += 1) {
    const one = left[at] ?? "";
    const other = right[at] ?? "";
    if (one === other) continue;
    if (one.startsWith("#") && other.startsWith("#")) return Number(one.slice(1)) - Number(other.slice(1));
    return one < other ? -1 : 1;
  }
  return left.length - right.length;
}

/**
 * What the status line says of a removal.
 *
 * @example
 * spokenDeletion({ operations, names: ["Receiver"], connectors: 1 }); // "Deleted Receiver and its connector."
 * spokenDeletion({ operations, names: ["Square"], connectors: 0, actions: 2 }); // "Deleted Square. 2 actions no longer name it."
 * spokenDeletion({ operations, names: ["Receiver"], connectors: 0 }, "Cut"); // "Cut Receiver."
 */
export function spokenDeletion(done: Deletion, verb = "Deleted"): string {
  const list = done.names.length === 1 ? (done.names[0] ?? "") : `${done.names.slice(0, -1).join(", ")} and ${done.names.at(-1)}`;
  const joined = done.connectors === 0 ? "" : done.connectors === 1 ? " and its connector" : ` and ${done.connectors} connectors`;
  const them = done.names.length === 1 && done.connectors === 0 ? "it" : "them";
  const actions = done.actions ?? 0;
  const named = actions === 0 ? "" : actions === 1 ? ` 1 action no longer names ${them}.` : ` ${actions} actions no longer name ${them}.`;
  return `${verb} ${list}${joined}.${named}`;
}
