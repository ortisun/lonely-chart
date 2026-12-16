// The style panel (the brief of 2026-12-13, wave 1): what Excalidraw shows at the left of a
// selection, read from and written to the appearances of a canvas view. It reads which style
// keys the things selected take and the value they share, and writes a choice as one edit of
// every appearance that takes the key: a value that is the default removes the key, so the
// document keeps only what differs from the theme. It holds no state.
import type { Operation, Plan } from "@lonely-chart/contracts";

/** What an appearance of a canvas is, for the keys of style it takes. */
export type StyleKind = "box" | "text" | "connector" | "line" | "asset" | "group";

/** An appearance selected, with what the panel needs of it. */
export interface Styled {
  /** Its path, such as `views/stack/appearances/transport`. */
  readonly path: string;
  readonly view: string;
  readonly name: string;
  readonly kind: StyleKind;
  /** The values its canvas writes, as the plan holds them. */
  readonly properties: Readonly<Record<string, unknown>>;
  /** True for a connector whose relation has a label, whose words take a font. */
  readonly labeled?: boolean;
}

/** A key the panel writes. */
export type StyleKey = "stroke" | "fill" | "fill-style" | "stroke-width" | "line" | "sloppiness" | "edges" | "font-family" | "font-size" | "text-align" | "vertical-align" | "connector" | "head" | "tail" | "opacity";

/** The keys each kind takes, in the order of the panel, as the panel of Excalidraw orders them. */
export const STYLE_KEYS: Readonly<Record<StyleKind, readonly StyleKey[]>> = {
  box: ["stroke", "fill", "fill-style", "stroke-width", "line", "sloppiness", "edges", "font-family", "font-size", "text-align", "vertical-align", "opacity"],
  text: ["stroke", "font-family", "font-size", "text-align", "vertical-align", "opacity"],
  connector: ["stroke", "stroke-width", "line", "sloppiness", "connector", "head", "tail", "font-family", "opacity"],
  line: ["stroke", "stroke-width", "line", "sloppiness", "head", "tail", "opacity"],
  asset: ["stroke", "font-family", "opacity"],
  group: ["stroke", "fill", "stroke-width"],
};

/** The width of a stroke by its word, in scene units: of a box and of a line or a connector, whose line is drawn thicker by the theme. */
export const STROKE_WIDTHS: Readonly<Record<"box" | "line", Readonly<Record<StrokeWeight, number>>>> = {
  box: { thin: 2, bold: 4, extra: 6 },
  line: { thin: 3, bold: 5, extra: 8 },
};

/** The weight of a stroke as the panel offers it: thin, the theme's own, bold or extra bold. */
export type StrokeWeight = "thin" | "bold" | "extra";

/** The size of words by its word, in scene units on a view of 1920 by 1080: S is the floor of a projected text, 24 (design 2). */
export const FONT_SIZES: Readonly<Record<FontWord, number>> = { s: 24, m: 32, l: 48, xl: 64 };

/** The sizes of words the panel offers. */
export type FontWord = "s" | "m" | "l" | "xl";

/**
 * The value of each key that the theme gives when it is not written, by kind: a choice of it
 * removes the key. A key absent here has no default the panel can name, such as the color of
 * a stroke, whose default is the theme's own and is offered as "Default".
 */
const DEFAULTS: Readonly<Partial<Record<StyleKey, Readonly<Partial<Record<StyleKind, string>>>>>> = {
  "stroke-width": { box: "thin", group: "thin", connector: "thin", line: "thin" },
  line: { box: "solid", connector: "solid", line: "solid" },
  "fill-style": { box: "solid" },
  sloppiness: { box: "architect", connector: "architect", line: "architect" },
  "font-family": { box: "normal", text: "normal", connector: "normal", asset: "normal" },
  edges: { box: "round" },
  opacity: { box: "100", text: "100", connector: "100", line: "100", asset: "100" },
  "text-align": { box: "center", text: "center" },
  "vertical-align": { box: "middle", text: "middle" },
  connector: { connector: "straight" },
  head: { connector: "arrow", line: "none" },
  tail: { connector: "none", line: "none" },
};

/** The word of the panel for the default of a color: the theme's own stroke or fill. */
export const DEFAULT_COLOR = "default";

/** What an appearance of a canvas is. */
export function kindOf(appearance: Plan["views"][number]["appearances"][number]): StyleKind {
  if (appearance.members) return "group";
  if (appearance.relation) return "connector";
  if (appearance.properties["asset"] !== undefined) return "asset";
  const shape = appearance.properties["shape"];
  if (shape === "text") return "text";
  if (shape === "line") return "line";
  return "box";
}

/**
 * The appearances of canvas views among the paths selected; a path of anything else, such as
 * an entity of the model or a part of a Mermaid view, is left out.
 *
 * @example
 * styledOf(plan, ["views/stack/appearances/transport"]); // [{ path, view: "stack", name: "transport", kind: "box", properties }]
 */
export function styledOf(plan: Plan, paths: readonly string[]): Styled[] {
  const found: Styled[] = [];
  for (const path of paths) {
    const [root, viewId, list, name] = path.split("/");
    if (root !== "views" || list !== "appearances" || !viewId || !name || path.split("/").length !== 4) continue;
    const view = plan.views.find((each) => each.id === viewId);
    if (!view || view.kind !== "canvas") continue;
    const appearance = view.appearances.find((each) => each.name === name);
    if (!appearance || appearance.part) continue;
    const relation = appearance.relation ? plan.model.relations.find((each) => each.id === appearance.relation) : undefined;
    found.push({ path, view: viewId, name, kind: kindOf(appearance), properties: appearance.properties as Readonly<Record<string, unknown>>, ...(relation?.label ? { labeled: true } : {}) });
  }
  return found;
}

/**
 * True when `target` takes `key`: the keys of its kind, the edges only for a rectangle or a
 * diamond, whose corners they are, as Excalidraw offers Edges for those alone; the style of a
 * fill only where one is written, and the font of a connector only where it has a label, since
 * neither would change anything otherwise.
 */
export function takes(target: Styled, key: StyleKey): boolean {
  if (!STYLE_KEYS[target.kind].includes(key)) return false;
  if (key === "fill-style") return target.properties["fill"] !== undefined && target.properties["fill"] !== null;
  if (key === "font-family" && target.kind === "connector") return target.labeled === true;
  if (key !== "edges") return true;
  const shape = target.properties["shape"];
  return shape === undefined || shape === null || shape === "rectangle" || shape === "diamond";
}

/** The keys any of the things selected takes, in the order of the panel, as Excalidraw orders them. */
export function keysOf(targets: readonly Styled[]): StyleKey[] {
  const taken = new Set(targets.flatMap((target) => STYLE_KEYS[target.kind].filter((key) => takes(target, key))));
  const order: StyleKey[] = ["stroke", "fill", "fill-style", "stroke-width", "line", "sloppiness", "edges", "connector", "head", "tail", "font-family", "font-size", "text-align", "vertical-align", "opacity"];
  return order.filter((key) => taken.has(key));
}

/** The word of the panel for the value of `key` that `target` writes, or its default. */
function wordOf(target: Styled, key: StyleKey): string | null {
  const written = target.properties[key];
  if (key === "stroke-width") {
    if (written === undefined || written === null) return "thin";
    const table = STROKE_WIDTHS[target.kind === "connector" || target.kind === "line" ? "line" : "box"];
    return (Object.keys(table) as StrokeWeight[]).find((word) => table[word] === Number(written)) ?? null;
  }
  if (key === "font-size") {
    if (written === undefined || written === null) return null;
    return (Object.keys(FONT_SIZES) as FontWord[]).find((word) => FONT_SIZES[word] === Number(written)) ?? null;
  }
  if (written === undefined || written === null) return DEFAULTS[key]?.[target.kind] ?? (key === "stroke" || key === "fill" ? DEFAULT_COLOR : null);
  if (key === "opacity") return String(Number(written));
  return String(written);
}

/**
 * The word of `key` the things selected that take it share, or null when they differ or when
 * it is not one the panel names, such as a font size of 30: then no option is pressed.
 *
 * @example
 * sharedWord([transport, network], "line"); // "dashed" when both write it, "solid" when neither does
 */
export function sharedWord(targets: readonly Styled[], key: StyleKey): string | null {
  const words = targets.filter((target) => takes(target, key)).map((target) => wordOf(target, key));
  const [first] = words;
  return first !== undefined && words.every((word) => word === first) ? first : null;
}

/**
 * The hexadecimal color the things selected share for `key`, a color of their own and not of
 * the theme; null when they write a word of the theme, nothing, or different colors.
 */
export function sharedHex(targets: readonly Styled[], key: "stroke" | "fill"): string | null {
  const word = sharedWord(targets, key);
  return word && word.startsWith("#") ? word : null;
}

/**
 * The operations that give every thing selected that takes `key` the word `word`: a set of the
 * value it stands for, or a remove where the word is the default; nothing for one that already
 * has it. A hexadecimal color is quoted in YAML, where `#` begins a comment.
 *
 * @example
 * styleOperations([transport], "line", "dashed", "xml"); // [{ op: "set", path: "views/stack/appearances/transport/line", value: { written: "dashed" } }]
 * styleOperations([transport], "line", "solid", "xml"); // [{ op: "remove", path: ".../line" }] when it writes one
 */
export function styleOperations(targets: readonly Styled[], key: StyleKey, word: string, spelling: "xml" | "yaml"): Operation[] {
  const operations: Operation[] = [];
  for (const target of targets) {
    if (!takes(target, key)) continue;
    const path = `${target.path}/${key}`;
    const written = target.properties[key] !== undefined && target.properties[key] !== null;
    const isDefault = word === DEFAULT_COLOR || DEFAULTS[key]?.[target.kind] === word || (key === "stroke-width" && word === "thin");
    if (isDefault) {
      if (written) operations.push({ op: "remove", path });
      continue;
    }
    if (wordOf(target, key) === word) continue;
    operations.push({ op: "set", path, value: { written: valueOf(target, key, word, spelling) } });
  }
  return operations;
}

/** The text a document writes for the word `word` of `key`. */
function valueOf(target: Styled, key: StyleKey, word: string, spelling: "xml" | "yaml"): string {
  if (key === "stroke-width") return String(STROKE_WIDTHS[target.kind === "connector" || target.kind === "line" ? "line" : "box"][word as StrokeWeight] ?? word);
  if (key === "font-size") return String(FONT_SIZES[word as FontWord] ?? word);
  if (word.startsWith("#") && spelling === "yaml") return `"${word}"`;
  return word;
}

/** How the layers of the things selected change, as the four buttons of Excalidraw. */
export type Layering = "back" | "backward" | "forward" | "front";

/**
 * The operations that move the appearances selected in the order of their view, which is the
 * order a canvas draws them in: to the back or the front of all, or one place past the next
 * appearance not selected. Each view is ordered apart; nothing when nothing moves.
 *
 * @example
 * layerOperations(plan, ["views/stack/appearances/physical"], "front"); // [{ op: "move", path: ".../physical", to: "views/stack/appearances", position: 7 }]
 */
export function layerOperations(plan: Plan, paths: readonly string[], how: Layering): Operation[] {
  const operations: Operation[] = [];
  const byView = new Map<string, Set<string>>();
  for (const target of styledOf(plan, paths)) {
    const names = byView.get(target.view) ?? new Set<string>();
    names.add(target.name);
    byView.set(target.view, names);
  }
  for (const [viewId, chosen] of byView) {
    const view = plan.views.find((each) => each.id === viewId);
    if (!view) continue;
    const current = view.appearances.map((each) => each.name);
    const target = reordered(current, chosen, how);
    const list = `views/${viewId}/appearances`;
    for (let index = 0; index < target.length; index += 1) {
      const name = target[index] as string;
      if (current[index] === name) continue;
      const from = current.indexOf(name);
      operations.push({ op: "move", path: `${list}/${name}`, to: list, position: index + 1 });
      current.splice(from, 1);
      current.splice(index, 0, name);
    }
  }
  return operations;
}

/** The names in their new order. */
function reordered(names: readonly string[], chosen: ReadonlySet<string>, how: Layering): string[] {
  if (how === "front") return [...names.filter((name) => !chosen.has(name)), ...names.filter((name) => chosen.has(name))];
  if (how === "back") return [...names.filter((name) => chosen.has(name)), ...names.filter((name) => !chosen.has(name))];
  const out = [...names];
  if (how === "forward") {
    for (let index = out.length - 2; index >= 0; index -= 1) {
      if (chosen.has(out[index] as string) && !chosen.has(out[index + 1] as string)) [out[index], out[index + 1]] = [out[index + 1] as string, out[index] as string];
    }
  } else {
    for (let index = 1; index < out.length; index += 1) {
      if (chosen.has(out[index] as string) && !chosen.has(out[index - 1] as string)) [out[index], out[index - 1]] = [out[index - 1] as string, out[index] as string];
    }
  }
  return out;
}

/** What the status line says of a change of style. */
export function spokenStyle(label: string, choice: string, count: number): string {
  return `${label}: ${choice}${count > 1 ? `, on ${count} things` : ""}.`;
}

/** What the status line says of a change of layers. */
export function spokenLayering(how: Layering, count: number): string {
  const what = count > 1 ? `${count} things` : "it";
  return { back: `Sent ${what} to the back.`, backward: `Sent ${what} backward.`, forward: `Brought ${what} forward.`, front: `Brought ${what} to the front.` }[how];
}
