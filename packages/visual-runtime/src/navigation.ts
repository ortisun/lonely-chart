import { compose } from "./frame.ts";
import { nameOf } from "./outline.ts";
import type { PlanIndex } from "./plan.ts";
import { type Position, type StateOptions, type WorldState, stateAt } from "./state.ts";

/**
 * One object a viewer can reach on the canvas with the keyboard (design 2, contract 5): a
 * node that is shown and has a name. Connectors are left out; the outline names them.
 */
export interface CanvasObject {
  readonly key: string;
  /** The title of its entity, or the text of an appearance of its own. */
  readonly name: string;
  /** What its label reads now, when that differs from its name, such as `TCP | DATA`. */
  readonly text: string | null;
  /** True when a spotlight points at it. */
  readonly focus: boolean;
  /** Its box, in scene units. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A direction of an arrow key. */
export type Direction = "left" | "right" | "up" | "down";

/**
 * The objects of the canvas at a position, in reading order: by rows from the top, and from
 * the left within a row. A node that is still appearing, or that has faded out, is not one.
 *
 * @example
 * objectsAt(index, { story: "main", path: ["seven-layers"], timeMs: 4300 })[0]?.name; // "Application"
 */
export function objectsAt(index: PlanIndex, position: Position, options: StateOptions = {}): CanvasObject[] {
  return objectsIn(index, stateAt(index, position, options));
}

/**
 * The objects of the canvas in a state, in reading order, as {@link objectsAt} gives them; the
 * player gives it the state of exploring.
 */
export function objectsIn(index: PlanIndex, state: WorldState): CanvasObject[] {
  const frame = compose(index, state);
  const objects: CanvasObject[] = [];
  for (const node of frame.nodes) {
    // A frame is the boundary of a group, whose members are objects of their own.
    if (node.shape === "connector" || node.shape === "line" || node.shape === "frame") continue;
    const present = (state.shown[node.key] ?? 0) * (state.opacity[node.key] ?? 1);
    if (present < 0.5) continue;
    const label = [...node.labels].reverse().find((item) => item.opacity >= 0.5)?.text ?? null;
    const name = nameOf(index, node.key) ?? label;
    if (!name) continue;
    objects.push({
      key: node.key,
      name,
      text: label !== null && label !== name ? label : null,
      focus: node.focus,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
    });
  }
  return objects.sort(readingOrder);
}

/** Two objects whose middles are closer than half the lower one's height share a row. */
function readingOrder(a: CanvasObject, b: CanvasObject): number {
  const rowGap = Math.min(a.height, b.height) / 2;
  const dy = a.y + a.height / 2 - (b.y + b.height / 2);
  if (Math.abs(dy) >= rowGap) return dy;
  return a.x - b.x;
}

/**
 * The object an arrow key moves to from `from`, among those whose middle lies in the
 * direction. Objects that share the start's row (for left and right) or column (for up and
 * down), by any overlap of their boxes, come first, and the closest of them wins; so an arrow
 * keeps to its row or column when it can. When none shares it, the closest wins, counting a
 * step aside twice as far as a step ahead. Null when nothing lies that way.
 *
 * @example
 * nearest(objects, "transport", "down")?.name; // "Network"
 */
export function nearest(objects: readonly CanvasObject[], from: string, direction: Direction): CanvasObject | null {
  const start = objects.find((object) => object.key === from);
  if (!start) return null;
  const across = direction === "left" || direction === "right";
  const [sx, sy] = middle(start);
  let best: CanvasObject | null = null;
  let bestScore: [number, number] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  for (const object of objects) {
    if (object.key === from) continue;
    const [x, y] = middle(object);
    const ahead = direction === "right" ? x - sx : direction === "left" ? sx - x : direction === "down" ? y - sy : sy - y;
    if (ahead <= 0) continue;
    const aside = across ? Math.abs(y - sy) : Math.abs(x - sx);
    const shares = across
      ? object.y < start.y + start.height && object.y + object.height > start.y
      : object.x < start.x + start.width && object.x + object.width > start.x;
    // Sharing the row or column ranks first; then the distance.
    const score: [number, number] = shares ? [0, ahead + aside / 1000] : [1, ahead + 2 * aside];
    if (score[0] < bestScore[0] || (score[0] === bestScore[0] && score[1] < bestScore[1])) {
      best = object;
      bestScore = score;
    }
  }
  return best;
}

/** What a screen reader says when the keyboard reaches an object. */
export function describeObject(object: CanvasObject): string {
  const parts = [object.text === null ? object.name : `${object.name}: ${object.text}`];
  if (object.focus) parts.push("pointed at");
  return `${parts.join(", ")}.`;
}

function middle(object: CanvasObject): [number, number] {
  return [object.x + object.width / 2, object.y + object.height / 2];
}
