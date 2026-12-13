// The showroom: a specimen of every capability of the animation engine and every asset. The
// golden presentations come from `virtual:golden-stories`, compiled when the page is built.
// The assets enter by themselves, read from the folders of the repository; a specimen is
// added here by hand, and the test of the showroom refuses a name of the engine that no
// specimen shows.
import { camera } from "./specimens/camera.ts";
import { composition } from "./specimens/composition.ts";
import { creation } from "./specimens/creation.ts";
import { fields } from "./specimens/fields.ts";
import { files } from "./specimens/files.ts";
import { geometry } from "./specimens/geometry.ts";
import { graphs } from "./specimens/graphs.ts";
import { indication } from "./specimens/indication.ts";
import { layout } from "./specimens/layout.ts";
import { motion } from "./specimens/motion.ts";
import { numbers } from "./specimens/numbers.ts";
import { plots } from "./specimens/plots.ts";
import { solids } from "./specimens/solids.ts";
import { tex } from "./specimens/tex.ts";
import { text } from "./specimens/text.ts";
import { transform } from "./specimens/transform.ts";
import type { Specimen } from "./entry.ts";

export { AREAS, type Area } from "./areas.ts";
export type { AreaId, Specimen } from "./entry.ts";

/** Every specimen, area by area, in the order of `AREAS`. */
export const SPECIMENS: readonly Specimen[] = [
  ...geometry,
  ...text,
  ...creation,
  ...transform,
  ...motion,
  ...composition,
  ...numbers,
  ...plots,
  ...fields,
  ...tex,
  ...layout,
  ...solids,
  ...camera,
  ...graphs,
  ...indication,
  ...files,
];

/** An asset of an asset set, as a file the page shows. */
export interface ShowroomAsset {
  /** The name of the set, the name of its folder under `libraries/assets/`. */
  readonly set: string;
  /** The name of the file, without `.svg`. */
  readonly id: string;
  readonly url: string;
  /** For the mark of a product, its owner when its set records one, and the color the drawing is shown in. */
  readonly mark?: ShowroomMark;
  /** For a drawing of a set that keeps its owners' colors, every color its file paints with (decision record 46). */
  readonly colors?: readonly string[];
}

/**
 * The colors a drawing that keeps its owners' colors paints with, each once, in the order of
 * its file, read from its `fill` and `stroke` attributes.
 *
 * @example
 * colorsOf('<svg><path fill="#ED7100" d="M0 0"/><path fill="#FFFFFF" stroke="#ED7100" d="M1 1"/></svg>');
 * // ["#ED7100", "#FFFFFF"]
 */
export function colorsOf(svg: string): string[] {
  return [...new Set([...svg.matchAll(/ (?:fill|stroke)="(#[0-9A-Fa-f]{6})"/g)].map((found) => (found[1] as string).toUpperCase()))];
}

/** True for a manifest whose drawings keep the colors of their files: `colors="kept"` on its root. */
const keepsColors = (manifest: string): boolean => /<manifest\b[^>]*\scolors="kept"/.test(manifest);

const assetFiles = import.meta.glob<string>("../../../../libraries/assets/*/*.svg", { query: "?raw", import: "default", eager: true });
const manifestFiles = import.meta.glob<string>("../../../../libraries/assets/*/manifest.{xml,yaml}", { query: "?raw", import: "default", eager: true });

/**
 * The manifest of each set, by the name of its folder: `manifest.xml`, or `manifest.yaml` as a
 * set was written before decision record 45. A folder that holds both is refused, as the build
 * of the compiler and `make assets` refuse it.
 */
const manifests = new Map<string, string>();
for (const [path, text] of Object.entries(manifestFiles)) {
  const set = path.split("/").at(-2) as string;
  if (manifests.has(set)) throw new Error(`libraries/assets/${set} holds its manifest in both spellings, manifest.xml and manifest.yaml. Keep one (decision record 45).`);
  manifests.set(set, text);
}

/** True for a manifest of XML, which starts with `<`. */
const isXml = (manifest: string): boolean => manifest.trimStart().startsWith("<");

/** An entry of a manifest of XML: its element, its attributes, and the attributes of its `<mark>`. */
export interface ManifestEntry {
  readonly element: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly mark?: Readonly<Record<string, string>>;
}

const ENTITIES: Readonly<Record<string, string>> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

/** The value of an attribute as XML reads it: its five entities and its references replaced. */
const decoded = (value: string): string =>
  value.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-z]+);/g, (whole, name: string) =>
    name.startsWith("#x") ? String.fromCodePoint(parseInt(name.slice(2), 16)) : name.startsWith("#") ? String.fromCodePoint(Number(name.slice(1))) : (ENTITIES[name] ?? whole),
  );

const attributesOf = (text: string): Record<string, string> =>
  Object.fromEntries([...text.matchAll(/([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((match) => [match[1] as string, decoded(match[2] ?? match[3] ?? "")]));

/**
 * The entries of a manifest of XML, in their order: each `<asset>`, `<badge>` or `<logo>`, with
 * the `<mark>` an `<asset>` holds. The file is checked by its XSD in `make xml`; this reads what
 * the showroom shows.
 *
 * @example
 * entriesOf('<manifest><asset id="kafka" file="kafka.svg"><mark owner="The ASF" color="#231F20"/></asset></manifest>');
 * // [{ element: "asset", attributes: { id: "kafka", file: "kafka.svg" }, mark: { owner: "The ASF", color: "#231F20" } }]
 */
export function entriesOf(manifest: string): ManifestEntry[] {
  const text = manifest.replace(/<!--[\s\S]*?-->/g, "");
  const tag = /<(asset|badge|logo)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const entries: ManifestEntry[] = [];
  for (let found = tag.exec(text); found; found = tag.exec(text)) {
    const [, element = "", attributes = "", closed] = found;
    let mark: Record<string, string> | undefined;
    if (!closed) {
      const end = text.indexOf(`</${element}>`, tag.lastIndex);
      const inside = text.slice(tag.lastIndex, end < 0 ? text.length : end);
      const written = /<mark\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/.exec(inside)?.[1];
      if (written !== undefined) mark = attributesOf(written);
      tag.lastIndex = end < 0 ? text.length : end;
    }
    entries.push({ element, attributes: attributesOf(attributes), ...(mark ? { mark } : {}) });
  }
  return entries;
}

/** The mark of a product as the showroom shows it: in its color, with its owner when known. */
export interface ShowroomMark {
  /** The owner, when the set records it; the logos of `lonely-chart/logos` record none. */
  readonly owner?: string;
  readonly color: string;
}

/**
 * The marks of products of a manifest, by the file of each: its owner and its color. A mark is
 * shown as its owner draws it (decision record 38), and `make assets` checks that a mark gives
 * its color, and its owner outside a set of trademarks (decision record 44). In XML a mark is
 * the `<mark>` of an `<asset>`, or a `<logo>`. In YAML an entry is written as a block or on one
 * line, as the tools wrote them before decision record 45.
 *
 * @example
 * marksOf('<manifest><asset id="kafka" file="kafka.svg"><mark owner="The ASF" color="#231F20"/></asset></manifest>').get("kafka.svg");
 * // { owner: "The ASF", color: "#231F20" }
 * marksOf('<manifest><logo id="go" file="go.svg" color="#00ADD8"/></manifest>').get("go.svg");
 * // { color: "#00ADD8" }
 * marksOf('assets:\n  - {id: "go", file: "go.svg", trademark: true, color: "#00ADD8"}\n').get("go.svg");
 * // { color: "#00ADD8" }
 */
export function marksOf(manifest: string): Map<string, ShowroomMark> {
  const marks = new Map<string, ShowroomMark>();
  if (isXml(manifest)) {
    for (const entry of entriesOf(manifest)) {
      const mark = entry.element === "logo" ? entry.attributes : entry.mark;
      if (!mark) continue;
      const { file } = entry.attributes;
      const { owner, color } = mark;
      // `make xml` refuses such an entry; the showroom refuses to show the mark in another color.
      if (!file || !color || !/^#[0-9A-F]{6}$/.test(color)) throw new Error(`A product mark of a manifest gives no file or color in the form \`color="#231F20"\`: ${entry.attributes.id ?? "an entry"}`);
      marks.set(file, owner ? { owner, color } : { color });
    }
    return marks;
  }
  for (const entry of manifest.replaceAll("\r\n", "\n").split(/\n {2}- /).slice(1)) {
    const line = entry.startsWith("{");
    if (!(line ? /[{,] trademark: true[,}]/ : /\n {4}trademark: true\b/).test(entry)) continue;
    const file = (line ? /[{,] ?file: "([^"]+)"/ : /file: (\S+)/).exec(entry)?.[1];
    const owner = (line ? /, owner: "((?:[^"\\]|\\.)*)"/ : /\n {4}owner: (.+)/).exec(entry)?.[1]?.trim();
    const color = (line ? /, color: "(#[0-9A-F]{6})"/ : /\n {4}color: "(#[0-9A-F]{6})"/).exec(entry)?.[1];
    // `make assets` refuses such an entry; the showroom refuses to show the mark in another color.
    if (!file || !color) throw new Error(`A product mark of a manifest gives no file or color in the form \`color: "#231F20"\`: ${entry.split("\n")[0]}`);
    marks.set(file, owner ? { owner, color } : { color });
  }
  return marks;
}

const MARKS = new Map([...manifests].map(([set, text]) => [set, marksOf(text)]));

/** A badge of the set `lonely-chart/badges`: a product's name on its color (decision record 41). */
export interface ShowroomBadge {
  readonly id: string;
  readonly name: string;
  /** The product's brand color; absent for a product the project names without one. */
  readonly color?: string;
}

/**
 * The badges of a manifest of badges, in its order: each `<badge>` in XML, or in YAML each
 * entry of a set of `kind: badges`, written one to a line as `tools/import_badges.py` wrote it.
 * An entry that names no badge in that form is refused, so that the showroom never leaves a
 * badge out.
 *
 * @example
 * badgesOf('<manifest><badge id="aws" title="AWS"/><badge id="c-sharp" title="C#" color="#512BD4"/></manifest>');
 * // [{ id: "aws", name: "AWS" }, { id: "c-sharp", name: "C#", color: "#512BD4" }]
 * badgesOf('kind: badges\nassets:\n  - {id: "aws", title: "AWS"}\n  - {id: "c-sharp", title: "C#"}\n');
 * // [{ id: "aws", name: "AWS" }, { id: "c-sharp", name: "C#" }]
 */
export function badgesOf(manifest: string): ShowroomBadge[] {
  if (isXml(manifest)) {
    return entriesOf(manifest)
      .filter((entry) => entry.element === "badge")
      .map(({ attributes: { id, title, color } }) => {
        if (!id || !title || (color !== undefined && !/^#[0-9A-F]{6}$/.test(color))) throw new Error(`A badge of the manifest gives no id or name, or a color in another form: ${id ?? title ?? "an entry"}`);
        return { id, name: title, ...(color ? { color } : {}) };
      });
  }
  const quoted = '"((?:[^"\\\\]|\\\\.)*)"';
  const form = new RegExp(`^ {2}- \\{id: ${quoted}, title: ${quoted}(?:, color: "(#[0-9A-F]{6})")?(?:, tags: \\[[^\\]]*\\])?\\}$`);
  const unescape = (text: string): string => text.replace(/\\(.)/g, "$1");
  return manifest
    .replaceAll("\r\n", "\n")
    .split("\n")
    .filter((line) => line.startsWith("  - "))
    .map((line) => {
      const found = form.exec(line);
      if (!found) throw new Error(`A badge of the manifest is not written in the form tools/import_badges.py writes: ${line}`);
      const [, id = "", name = "", color] = found;
      return { id: unescape(id), name: unescape(name), ...(color ? { color } : {}) };
    });
}

/** True for a manifest of a set of badges: `<badge>` entries, or `kind: badges` in YAML. */
const holdsBadges = (manifest: string): boolean => (isXml(manifest) ? entriesOf(manifest)[0]?.element === "badge" : /^kind: badges$/m.test(manifest));

/** Every badge of the asset sets of badges, in the order of their manifest. */
export const BADGES: readonly ShowroomBadge[] = [...manifests.values()].filter(holdsBadges).flatMap((text) => badgesOf(text));

/** Every SVG file of the asset sets, set by set, in the order of their names; a mark in its owner's color. */
export const ASSETS: readonly ShowroomAsset[] = Object.entries(assetFiles)
  .map(([path, text]) => {
    const parts = path.split("/");
    const set = parts.at(-2) as string;
    const file = parts.at(-1) as string;
    const mark = MARKS.get(set)?.get(file);
    const kept = keepsColors(manifests.get(set) ?? "");
    const svg = mark && !kept ? text.replaceAll("currentColor", mark.color) : text;
    return {
      set,
      id: file.replace(/\.svg$/, ""),
      url: `data:image/svg+xml,${encodeURIComponent(svg)}`,
      ...(mark ? { mark } : {}),
      ...(kept ? { colors: colorsOf(text) } : {}),
    };
  })
  .sort((a, b) => a.set.localeCompare(b.set) || a.id.localeCompare(b.id));
