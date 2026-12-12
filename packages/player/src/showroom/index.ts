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
}

const assetFiles = import.meta.glob<string>("../../../../libraries/assets/*/*.svg", { query: "?raw", import: "default", eager: true });
const manifests = import.meta.glob<string>("../../../../libraries/assets/*/manifest.yaml", { query: "?raw", import: "default", eager: true });

/** The mark of a product as the showroom shows it: in its color, with its owner when known. */
export interface ShowroomMark {
  /** The owner, when the set records it; the logos of `lonely-chart/logos` record none. */
  readonly owner?: string;
  readonly color: string;
}

/**
 * The marks of products of a manifest, by the file of each: its owner and its color. A mark is
 * shown as its owner draws it (decision record 38), and `make assets` checks that a mark gives
 * its color, and its owner outside a set of trademarks (decision record 44). An entry is
 * written as a block, as in `messaging`, or on one line, as `tools/import_logos.py` writes it.
 *
 * @example
 * marksOf('assets:\n  - id: kafka\n    file: kafka.svg\n    trademark: true\n    owner: The ASF\n    color: "#231F20"\n').get("kafka.svg");
 * // { owner: "The ASF", color: "#231F20" }
 * marksOf('assets:\n  - {id: "go", file: "go.svg", trademark: true, color: "#00ADD8"}\n').get("go.svg");
 * // { color: "#00ADD8" }
 */
export function marksOf(manifest: string): Map<string, ShowroomMark> {
  const marks = new Map<string, ShowroomMark>();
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

const MARKS = new Map(
  Object.entries(manifests).map(([path, text]) => [path.split("/").at(-2) as string, marksOf(text)]),
);

/** A badge of the set `lonely-chart/badges`: a product's name on its color (decision record 41). */
export interface ShowroomBadge {
  readonly id: string;
  readonly name: string;
  /** The product's brand color; absent for a product the project names without one. */
  readonly color?: string;
}

/**
 * The badges of a manifest of `kind: badges`, whose entries are written one to a line by
 * `tools/import_badges.py`, in its order. A line that names no badge in that form is refused,
 * so that the showroom never leaves a badge out.
 *
 * @example
 * badgesOf('kind: badges\nassets:\n  - {id: "aws", title: "AWS"}\n  - {id: "c-sharp", title: "C#"}\n');
 * // [{ id: "aws", name: "AWS" }, { id: "c-sharp", name: "C#" }]
 */
export function badgesOf(manifest: string): ShowroomBadge[] {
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

/** Every badge of the asset sets of `kind: badges`, in the order of their manifest. */
export const BADGES: readonly ShowroomBadge[] = Object.entries(manifests)
  .filter(([, text]) => /^kind: badges$/m.test(text))
  .flatMap(([, text]) => badgesOf(text));

/** Every SVG file of the asset sets, set by set, in the order of their names; a mark in its owner's color. */
export const ASSETS: readonly ShowroomAsset[] = Object.entries(assetFiles)
  .map(([path, text]) => {
    const parts = path.split("/");
    const set = parts.at(-2) as string;
    const file = parts.at(-1) as string;
    const mark = MARKS.get(set)?.get(file);
    const svg = mark ? text.replaceAll("currentColor", mark.color) : text;
    return {
      set,
      id: file.replace(/\.svg$/, ""),
      url: `data:image/svg+xml,${encodeURIComponent(svg)}`,
      ...(mark ? { mark } : {}),
    };
  })
  .sort((a, b) => a.set.localeCompare(b.set) || a.id.localeCompare(b.id));
