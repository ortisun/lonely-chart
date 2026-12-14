// Selection by area on the canvas: a drag over the empty canvas draws a rectangle, and what
// stands wholly inside it is selected when the pointer is let go, as Excalidraw and draw.io
// select. With Shift the boxes inside are added to the selection. A box counts by its whole
// box, a connector by every point of its line, and a ghost, which a later scene reveals, like
// any other node, since it can be selected by a click too.
import type { NodeFrame, Rect } from "@lonely-chart/visual-runtime";

/**
 * The rectangle between two corners of a drag, in scene units, whichever way it went; with
 * `square`, a square of the longer side, from the first corner toward the second.
 *
 * @example
 * areaBetween([600, 400], [100, 100]); // { x: 100, y: 100, width: 500, height: 300 }
 */
export function areaBetween(from: readonly [number, number], to: readonly [number, number], square = false): Rect {
  if (square) {
    // Equal sides, the longer of the two, growing from the press toward the pointer, as Shift
    // draws a square, a circle or an even diamond in Excalidraw.
    const side = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
    const x = to[0] < from[0] ? from[0] - side : from[0];
    const y = to[1] < from[1] ? from[1] - side : from[1];
    return { x, y, width: side, height: side };
  }
  const x = Math.min(from[0], to[0]);
  const y = Math.min(from[1], to[1]);
  return { x, y, width: Math.abs(to[0] - from[0]), height: Math.abs(to[1] - from[1]) };
}

/**
 * The keys of the nodes of a frame that stand wholly inside `area`, in the order they are
 * drawn: a box by its box, a connector or a line by its points. The copy that a crossfade
 * draws of a node, and a part of a Mermaid file that no appearance names, are left out.
 *
 * @example
 * keysInside(frame.nodes, { x: 0, y: 0, width: 1000, height: 400 }); // ["sender", "receiver", "sends-to"]
 */
export function keysInside(nodes: readonly NodeFrame[], area: Rect): string[] {
  const holds = (x: number, y: number) => x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height;
  return nodes
    .filter((node) => !node.key.endsWith("~before") && !node.backdrop)
    .filter((node) => (node.points.length > 0 ? node.points.every(([x, y]) => holds(x, y)) : holds(node.x, node.y) && holds(node.x + node.width, node.y + node.height)))
    .map((node) => node.key);
}
