// The bundles of the asset sets read from the folders of `libraries/assets/`, for the tests and
// the scripts that run the compiler in Node: the same text `lonely-chart serve` gives a page,
// a set's name and version, its manifest and its SVG files (decision record 42).
import { readdirSync, readFileSync } from "node:fs";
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
  let manifest: string;
  try {
    manifest = readFileSync(join(folder, "manifest.yaml"), "utf8");
  } catch {
    return undefined;
  }
  const version = /^version: (.+)$/m.exec(manifest)?.[1]?.trim() ?? "";
  const files: Record<string, string> = {};
  for (const file of readdirSync(folder).filter((each) => each.endsWith(".svg")).sort()) {
    files[file] = readFileSync(join(folder, file), "utf8");
  }
  return JSON.stringify({ set: name, version, manifest, files });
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
