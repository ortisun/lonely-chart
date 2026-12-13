// The bundles of the asset sets read from the folders of `libraries/assets/`, for the tests and
// the scripts that run the compiler in Node: the same text `lonely-chart serve` gives a page,
// a set's name and version, its manifest and its SVG files (decision record 42). The manifest is
// `manifest.xml`, or `manifest.yaml` as a set was written before decision record 45; the
// compiler reads both, and a folder that holds both is refused, as the build of the compiler
// refuses it.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import type { SetSource } from "./index.ts";

/** The folder of the asset sets in this repository. */
export const SETS_FOLDER = resolve(import.meta.dirname, "../../../libraries/assets");

/**
 * The bundle of the set `name`, such as `lonely-chart/icons`, from its folder, or `undefined`
 * when the repository has no such folder.
 *
 * @example
 * const bundle = bundleOf("lonely-chart/shapes"); // '{"set":"lonely-chart/shapes","version":"0.1.0",…}'
 */
export function bundleOf(name: string, root: string = SETS_FOLDER): string | undefined {
  const folder = join(root, name.slice(name.lastIndexOf("/") + 1));
  const [xml, yaml] = [join(folder, "manifest.xml"), join(folder, "manifest.yaml")];
  if (existsSync(xml) && existsSync(yaml)) {
    throw new Error(`${folder} holds its manifest in both spellings, manifest.xml and manifest.yaml. Keep one (decision record 45).`);
  }
  if (!existsSync(xml) && !existsSync(yaml)) return undefined;
  const manifest = readFileSync(existsSync(xml) ? xml : yaml, "utf8");
  const version = versionOf(manifest);
  const files: Record<string, string> = {};
  for (const file of readdirSync(folder).filter((each) => each.endsWith(".svg")).sort()) {
    files[file] = readFileSync(join(folder, file), "utf8");
  }
  return JSON.stringify({ set: name, version, manifest, files });
}

/**
 * The version of a set from its manifest: the attribute `version` of `<manifest>`, or the key
 * `version` of a manifest of YAML.
 *
 * @example
 * versionOf('<manifest xmlns="…" set="lonely-chart/shapes" version="0.1.0" license="CC0-1.0"/>'); // "0.1.0"
 * versionOf("set: lonely-chart/shapes\nversion: 0.1.0\n"); // "0.1.0"
 */
export function versionOf(manifest: string): string {
  if (manifest.trimStart().startsWith("<")) {
    const root = /<manifest\b[^>]*>/.exec(manifest.replace(/<!--[\s\S]*?-->/g, ""))?.[0] ?? "";
    return /\sversion\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(root)?.slice(1).find((value) => value !== undefined) ?? "";
  }
  return /^version: (.+)$/m.exec(manifest)?.[1]?.trim() ?? "";
}

/**
 * A source of every set of the repository, each read once.
 *
 * @example
 * const compiler = await createCompiler(module, { sets: folderSets() });
 */
export function folderSets(root: string = SETS_FOLDER): SetSource {
  const read = new Map<string, string | undefined>();
  return (name) => {
    if (!read.has(name)) read.set(name, bundleOf(name, root));
    return read.get(name);
  };
}
