// Align and distribute on the canvas (design 2, decision 3; design 10, step 7). Alt with A, D,
// W, S, H and V lines up the boxes selected on the edge or the center of the box around them;
// Alt Shift with H and V spaces three or more boxes evenly across or down, keeping the two at
// the ends. Each is one move of the boxes it shifts, so it writes their `at` as a drag does.
import type { Box } from "./snap.ts";

/** How the boxes selected line up, or are spaced. */
export type Arrangement = "left" | "center" | "right" | "top" | "middle" | "bottom" | "across" | "down";

/** The keys of the arrangements, read from the physical key so that Option on a Mac, which changes the character, still works. */
export const ARRANGE_KEYS: Readonly<Record<string, Arrangement>> = {
  KeyA: "left",
  KeyH: "center",
  KeyD: "right",
  KeyW: "top",
  KeyV: "middle",
  KeyS: "bottom",
};

/** The keys that distribute, with Shift. */
export const DISTRIBUTE_KEYS: Readonly<Record<string, Arrangement>> = { KeyH: "across", KeyV: "down" };

/** A box of the canvas selected, by its key, in scene units. */
export interface Placed extends Box {
  readonly key: string;
}

/** How far one box moves. */
export interface Shift {
  readonly key: string;
  readonly dx: number;
  readonly dy: number;
}

/**
 * How far each box moves so that the boxes line up as `how` says, on the box around them; the
 * reason when they cannot: fewer than two to align, fewer than three to distribute. A box that
 * stays where it is moves by nothing and is left out.
 *
 * @example
 * arrange([{ key: "a", x: 0, y: 0, width: 100, height: 50 }, { key: "b", x: 40, y: 200, width: 60, height: 50 }], "left");
 * // [{ key: "b", dx: -40, dy: 0 }]
 */
export function arrange(boxes: readonly Placed[], how: Arrangement): Shift[] | { readonly refused: string } {
  if (how === "across" || how === "down") return distribute(boxes, how);
  if (boxes.length < 2) return { refused: "Select two boxes or more to align them." };
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  const shifts = boxes.map((box): Shift => {
    switch (how) {
      case "left":
        return { key: box.key, dx: left - box.x, dy: 0 };
      case "center":
        return { key: box.key, dx: (left + right) / 2 - (box.x + box.width / 2), dy: 0 };
      case "right":
        return { key: box.key, dx: right - (box.x + box.width), dy: 0 };
      case "top":
        return { key: box.key, dx: 0, dy: top - box.y };
      case "middle":
        return { key: box.key, dx: 0, dy: (top + bottom) / 2 - (box.y + box.height / 2) };
      default:
        return { key: box.key, dx: 0, dy: bottom - (box.y + box.height) };
    }
  });
  return shifts.filter((shift) => Math.round(shift.dx) !== 0 || Math.round(shift.dy) !== 0);
}

/**
 * The boxes spaced evenly across or down: the first and the last, in the order of their
 * places, stay; the others move so that the gaps between neighbors are equal.
 */
function distribute(boxes: readonly Placed[], how: "across" | "down"): Shift[] | { readonly refused: string } {
  if (boxes.length < 3) return { refused: "Select three boxes or more to space them evenly." };
  const across = how === "across";
  const start = (box: Placed) => (across ? box.x : box.y);
  const size = (box: Placed) => (across ? box.width : box.height);
  const ordered = [...boxes].sort((a, b) => start(a) + size(a) / 2 - (start(b) + size(b) / 2));
  const first = ordered[0] as Placed;
  const last = ordered[ordered.length - 1] as Placed;
  const room = start(last) + size(last) - start(first) - ordered.reduce((sum, box) => sum + size(box), 0);
  const gap = room / (ordered.length - 1);
  let at = start(first);
  const shifts: Shift[] = [];
  for (const box of ordered) {
    const shift = at - start(box);
    if (Math.round(shift) !== 0) shifts.push({ key: box.key, dx: across ? shift : 0, dy: across ? 0 : shift });
    at += size(box) + gap;
  }
  return shifts;
}

/**
 * What the status line says of an arrangement, with the titles of the boxes selected.
 *
 * @example
 * spokenArrangement("left", ["Transport", "Session"]); // "Aligned the left edges of Transport and Session."
 */
export function spokenArrangement(how: Arrangement, titles: readonly string[]): string {
  const names = titles.length <= 1 ? (titles[0] ?? "") : `${titles.slice(0, -1).join(", ")} and ${titles.at(-1)}`;
  const said: Readonly<Record<Arrangement, string>> = {
    left: `Aligned the left edges of ${names}.`,
    center: `Aligned the centers of ${names} across.`,
    right: `Aligned the right edges of ${names}.`,
    top: `Aligned the tops of ${names}.`,
    middle: `Aligned the middles of ${names} down.`,
    bottom: `Aligned the bottoms of ${names}.`,
    across: `Spaced ${names} evenly across.`,
    down: `Spaced ${names} evenly down.`,
  };
  return said[how];
}
