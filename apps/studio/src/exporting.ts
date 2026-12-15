// The picture of what the canvas shows, for Export image (design 13): the things a picture of
// a selection holds, the region they draw over, and the frame the renderer's export draws.
// Without state, so the dialog and its tests read the same rules.
import type { Plan } from "@lonely-chart/contracts";
import { labelSize, wordsAt } from "@lonely-chart/renderer-svg";
import { type Frame, type NodeFrame, keyOf } from "@lonely-chart/visual-runtime";

/** The room left around what a picture shows, in scene units, as Excalidraw leaves around an export. */
export const EXPORT_PADDING = 16;

/** The scales a PNG is made at: pixels for one unit of the scene. */
export const EXPORT_SCALES = [1, 2, 3] as const;

/** A scale of a PNG. */
export type ExportScale = (typeof EXPORT_SCALES)[number];

/** What a picture shows: what is selected, or the whole scene on screen. */
export type ExportScope = "selection" | "scene";

/** A rectangle in scene units. */
export interface Region {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The keys a picture of the things `selected` shows: those things, what the groups and
 * containers among them hold, and each connector whose two ends are among them, so a
 * selection of two boxes keeps the arrow between them.
 *
 * @example
 * pictureKeys(osi, "stack", ["transport", "session"]); // Set {"transport", "session"}
 */
export function pictureKeys(plan: Plan, viewId: string | null, selected: readonly string[]): Set<string> {
  const keys = new Set(selected);
  const view = plan.views.find((each) => each.id === viewId);
  if (!view) return keys;
  const byKey = new Map(view.appearances.map((appearance) => [keyOf(view.id, appearance), appearance]));
  const byName = new Map(view.appearances.map((appearance) => [appearance.name, appearance]));
  const hold = (name: string) => {
    const appearance = byName.get(name);
    if (!appearance) return;
    const key = keyOf(view.id, appearance);
    if (keys.has(key) && !selected.includes(key)) return;
    keys.add(key);
    for (const member of appearance.members ?? []) {
      const held = byName.get(member);
      if (held && !keys.has(keyOf(view.id, held))) hold(member);
    }
  };
  for (const key of selected) {
    const appearance = byKey.get(key);
    for (const member of appearance?.members ?? []) hold(member);
  }
  const relations = new Map(plan.model.relations.map((relation) => [relation.id, relation]));
  for (const appearance of view.appearances) {
    const relation = appearance.relation ? relations.get(appearance.relation) : undefined;
    if (relation && keys.has(relation.from) && keys.has(relation.to)) keys.add(keyOf(view.id, appearance));
  }
  return keys;
}

/** The corners of a node, turned by its rotation around its middle. */
function corners(node: NodeFrame): (readonly [number, number])[] {
  const box: (readonly [number, number])[] = [
    [node.x, node.y],
    [node.x + node.width, node.y],
    [node.x + node.width, node.y + node.height],
    [node.x, node.y + node.height],
  ];
  if (!node.rotate) return box;
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const turn = (node.rotate * Math.PI) / 180;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return box.map(([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos] as const);
}

/**
 * The region `nodes` draw over, in scene units: each box with its rotation, each line through
 * its points, and the words a drawing of an asset carries under or over it, which stand
 * outside its box. Null for no node.
 *
 * @example
 * drawnRegion([{ shape: "rectangle", x: 0, y: 0, width: 100, height: 50, rotate: 0, points: [], labels: [] , …}]);
 * // { x: 0, y: 0, width: 100, height: 50 }
 */
export function drawnRegion(nodes: readonly NodeFrame[]): Region | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const node of nodes) {
    const points = node.points.length > 0 ? node.points : corners(node);
    for (const [x, y] of points) {
      xs.push(x);
      ys.push(y);
    }
    const words = node.labels.filter((label) => label.text !== "");
    if (node.shape === "asset" && words.length > 0) {
      const size = labelSize(node);
      const at = wordsAt(node, size);
      const wide = Math.max(...words.map((label) => label.text.length)) * size * 0.56;
      const left = at.anchor === "start" ? at.x : at.anchor === "end" ? at.x - wide : at.x - wide / 2;
      xs.push(node.x + left, node.x + left + wide);
      ys.push(node.y + at.y - size, node.y + at.y + size * (words.length - 0.5));
    }
  }
  if (xs.length === 0) return null;
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * The frame of a picture: the nodes of `frame` the moment shows, only those of `keys` when
 * given, leaving out what the panel of the layers hides and what the moment has not revealed,
 * framed with {@link EXPORT_PADDING} around them. Null when it would show nothing.
 *
 * @example
 * pictureFrame(frame, new Set(["transport"]), new Set())?.camera; // the box of Transport, 16 units wider on each side
 */
export function pictureFrame(frame: Frame, keys: ReadonlySet<string> | null, hidden: ReadonlySet<string>): Frame | null {
  const nodes = frame.nodes.filter((node) => !node.ghost && node.opacity > 0 && !hidden.has(node.key) && (keys === null || keys.has(node.key)));
  const region = drawnRegion(nodes);
  if (!region) return null;
  const camera = {
    x: Math.floor(region.x - EXPORT_PADDING),
    y: Math.floor(region.y - EXPORT_PADDING),
    width: Math.ceil(region.width + 2 * EXPORT_PADDING),
    height: Math.ceil(region.height + 2 * EXPORT_PADDING),
  };
  return { ...frame, nodes, camera };
}

/** The most characters of a word of a file name: a long title is cut after its last whole word that fits. */
const SLUG_LENGTH = 60;

/** Lowercase ASCII letters and digits, with a hyphen between words. */
function slug(text: string): string {
  const words = text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (words.length <= SLUG_LENGTH) return words;
  const cut = words.slice(0, SLUG_LENGTH + 1);
  const end = cut.lastIndexOf("-");
  return end > 0 ? cut.slice(0, end) : words.slice(0, SLUG_LENGTH);
}

/**
 * The name of an exported picture: the document's title, the scene, `selection` for a picture
 * of a selection, and the scale of a PNG other than 2, as the player names its exports.
 *
 * @example
 * pictureName({ title: "OSI Model", scene: "Transport", scope: "selection", format: "png", scale: 3 });
 * // "osi-model-transport-selection-3x.png"
 */
export function pictureName(parts: { readonly title: string; readonly scene: string; readonly scope: ExportScope; readonly format: "png" | "svg"; readonly scale?: ExportScale }): string {
  const words = [slug(parts.title) || "story", slug(parts.scene)];
  if (parts.scope === "selection") words.push("selection");
  if (parts.format === "png" && parts.scale !== undefined && parts.scale !== 2) words.push(`${parts.scale}x`);
  return `${words.filter((word) => word !== "").join("-")}.${parts.format}`;
}

/**
 * What a picture says to a person who cannot see it: the words of the boxes it shows, in the
 * order they are drawn.
 *
 * @example
 * pictureDescription(frame); // "Shown: Transport, Session."
 */
export function pictureDescription(frame: Frame): string {
  const words = frame.nodes.filter((node) => node.shape !== "connector" && node.shape !== "line").flatMap((node) => node.labels.map((label) => label.text.trim()).filter(Boolean));
  return words.length > 0 ? `Shown: ${words.join(", ")}.` : "";
}

/**
 * The size of a PNG of `frame` at `scale`, in whole pixels.
 *
 * @example
 * pixelsOf(frame, 2); // { width: 1240, height: 680 }
 */
export function pixelsOf(frame: Frame, scale: ExportScale): { readonly width: number; readonly height: number } {
  return { width: Math.round(frame.camera.width * scale), height: Math.round(frame.camera.height * scale) };
}
