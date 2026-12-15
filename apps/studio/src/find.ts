// Find on the canvas (the brief of 2026-12-13, wave 5): Ctrl F or Cmd F finds the things of
// the scene on screen by their words, as Excalidraw's find on the canvas does, and goes from
// one to the next, selecting each and bringing it into view.
import type { NodeFrame } from "@lonely-chart/visual-runtime";

/** A thing found: its key, the words shown for it, and where the words typed start in them. */
export interface FoundThing {
  readonly key: string;
  readonly text: string;
  readonly at: number;
}

/** Text in lower case without accents, of the same length, so a place in it is a place in the text. */
function folded(text: string): string {
  return [...text].map((char) => char.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().slice(0, 1) || char).join("");
}

/**
 * The things of a frame whose words hold `query`, ignoring case and accents, in the order a
 * person reads them: by rows from the top, then from the left. The words of a thing are its
 * labels, a connector's included; a thing with none is found by its key. A part of a
 * Mermaid view's backdrop, and a node at opacity 0, are not found.
 *
 * @example
 * findThings(frame.nodes, "trans"); // [{ key: "transport", text: "4 Transport", at: 2 }, ...]
 */
export function findThings(nodes: readonly NodeFrame[], query: string): FoundThing[] {
  const wanted = folded(query.trim());
  if (wanted.length === 0) return [];
  const found: Array<FoundThing & { y: number; x: number }> = [];
  for (const node of nodes) {
    if (node.backdrop || node.opacity <= 0 || node.key.endsWith("~before")) continue;
    const text = node.labels.map((label) => label.text).join(" ").trim() || node.key;
    const at = folded(text).indexOf(wanted);
    if (at < 0) continue;
    const [x, y] = node.points.length > 0 ? middleOf(node.points) : [node.x + node.width / 2, node.y + node.height / 2];
    found.push({ key: node.key, text, at, x, y });
  }
  // Things whose middles are within half a row of each other read as one row, left to right.
  const ROW = 40;
  found.sort((a, b) => (Math.abs(a.y - b.y) < ROW ? a.x - b.x : a.y - b.y));
  return found.map(({ key, text, at }) => ({ key, text, at }));
}

function middleOf(points: readonly (readonly [number, number])[]): [number, number] {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

/**
 * The place of the next thing found after `current`, or before it with `back`, going round.
 *
 * @example
 * nextFound(3, 2, false); // 0
 * nextFound(3, 0, true); // 2
 */
export function nextFound(count: number, current: number, back: boolean): number {
  if (count === 0) return -1;
  if (current < 0) return back ? count - 1 : 0;
  return (current + (back ? count - 1 : 1)) % count;
}

/**
 * What the panel and a screen reader say of the things found.
 *
 * @example
 * foundWords(3, 0); // "1 of 3"
 * foundWords(0, -1); // "Nothing on this scene holds these words."
 */
export function foundWords(count: number, current: number): string {
  if (count === 0) return "Nothing on this scene holds these words.";
  return current < 0 ? `${count} found` : `${current + 1} of ${count}`;
}
