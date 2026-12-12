// The notices of what a built page bundles. A page the product distributes, the offline file of
// a story or the offline showroom, carries the copyright and license notice of the product and
// of every third-party package whose code is inside it, as decision record 9 asks: "What the
// product distributes carries the notices of what it bundles." The build scripts read the
// modules the bundler put in the page, find their packages, and write the notices into an HTML
// comment of the page. This module runs in Node, at build time, never in a page.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The notice of one package: what it is, its license, and the text of its license file. */
export interface Notice {
  readonly name: string;
  /** Empty for a package that gives no version, such as the product's own workspace. */
  readonly version: string;
  readonly license: string;
  readonly text: string;
}

/**
 * Packages that declare a license in `package.json` but carry no license file: the package in
 * the same page whose license file gives the text, and a note that says so. Each entry was
 * read at the source; the license review records it.
 */
export const RECORDED: Readonly<Record<string, { readonly textFrom: string; readonly note: string }>> = {
  "@mathjax/mathjax-newcm-font": {
    textFrom: "@mathjax/src",
    note:
      "This package declares Apache-2.0 in its package.json and carries no license file; the text below is the Apache-2.0 license that MathJax ships in @mathjax/src. Its glyphs come from the New Computer Modern fonts, listed at https://ctan.org/pkg/newcomputermodern under the GUST Font License.",
  },
};

/** The names a license file goes by, in the order they are looked for. */
const LICENSE_FILES = ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENCE", "LICENCE.md", "COPYING", "license", "license.md"];

/**
 * The folders of the packages that the bundled modules come from, sorted and without
 * repeats. A module inside `node_modules` belongs to the package named after the last
 * `node_modules/` of its path, scoped or not; the workspace's own modules and virtual modules
 * belong to no package.
 *
 * @example
 * bundledPackages(["/r/node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color/src/color.js"]);
 * // ["/r/node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color"]
 */
export function bundledPackages(moduleIds: readonly string[]): string[] {
  const folders = new Set<string>();
  for (const id of moduleIds) {
    const at = id.lastIndexOf("/node_modules/");
    if (at < 0 || id.startsWith("\0")) continue;
    const start = at + "/node_modules/".length;
    const parts = id.slice(start).split("/");
    const name = parts[0]?.startsWith("@") ? parts.slice(0, 2).join("/") : (parts[0] ?? "");
    folders.add(id.slice(0, start) + name);
  }
  return [...folders].sort();
}

/** The license file of a folder, if it has one. */
const licenseFile = (folder: string): string | undefined => LICENSE_FILES.map((name) => join(folder, name)).find((path) => existsSync(path));

/** The `package.json` of a folder, or nothing. */
const manifestOf = (folder: string): Record<string, unknown> => (existsSync(join(folder, "package.json")) ? JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) : {});

/**
 * The notice of the package in a folder: its name, version and license from `package.json`,
 * and the text of its license file. The folder of the repository gives the product's own. A
 * package of {@link RECORDED} takes its text from the package it names, found among `others`,
 * the other folders of the same page, with the recorded note before it.
 *
 * @throws Error when the folder has no license file and is not recorded, or its recorded
 * source is not among `others`, so that no bundled code ships without its notice.
 */
export function readNotice(folder: string, others: readonly string[] = []): Notice {
  const manifest = manifestOf(folder);
  const name = String(manifest.name ?? "unknown");
  const version = manifest.version === undefined ? "" : String(manifest.version);
  const license = String(manifest.license ?? "see the text");
  const file = licenseFile(folder);
  if (file) return { name, version, license, text: readFileSync(file, "utf8").trim() };
  const recorded = RECORDED[name];
  const source = recorded && others.find((other) => manifestOf(other).name === recorded.textFrom);
  const sourceFile = source && licenseFile(source);
  if (!recorded || !sourceFile) throw new Error(`The package in ${folder} has no license file, so its notice cannot be carried.`);
  return { name, version, license, text: `${recorded.note}\n\n${readFileSync(sourceFile, "utf8").trim()}` };
}

/**
 * The notices of data that the workspace itself holds from a third party, which no package
 * folder carries: the widths of Helvetica from Adobe's font metrics, which the PDF of "Export
 * frame" centers its labels with. The text is read from the generated module, so the notice
 * in a page is the paragraph that module holds, unmodified, as Adobe's terms ask.
 *
 * @throws Error when the module holds no notice, so that the data never ships without it.
 */
export function embeddedNotices(repository: string): Notice[] {
  const module = join(repository, "packages/renderer-svg/src/core-fonts.ts");
  const literal = /^export const ADOBE_NOTICE = (".*");$/m.exec(readFileSync(module, "utf8"))?.[1];
  if (!literal) throw new Error(`${module} holds no ADOBE_NOTICE, so the widths of Helvetica cannot ship with their notice.`);
  const modified =
    "Modified: only the advance widths of the glyphs of WinAnsiEncoding in Helvetica and Helvetica-Bold are kept, in packages/renderer-svg/src/core-fonts.ts, written by tools/core_font_widths.py.";
  return [{ name: "Adobe Core 14 AFM font metrics", version: "", license: "Adobe AFM notice", text: `${modified}\n\n${JSON.parse(literal) as string}` }];
}

/** The heading of a notice: its name, its version when it has one, and its license. */
const heading = (notice: Notice): string => `${notice.name}${notice.version ? ` ${notice.version}` : ""} (${notice.license})`;

/**
 * The body of the HTML comment that carries the notices: the product's own first, then one
 * for each third-party package, sorted by name, each with its heading and the text of its
 * license.
 *
 * @example
 * noticesComment(
 *   { name: "lonely-chart", version: "", license: "MIT", text: "MIT License ..." },
 *   [{ name: "d3-color", version: "3.1.1", license: "ISC", text: "Copyright ..." }],
 * );
 * // "lonely-chart (MIT)\n\nMIT License ...\n\nThird-party software in this file, with its license:\n\nd3-color 3.1.1 (ISC)\n\nCopyright ..."
 *
 * @throws Error when a text holds `-->`, which would end the comment early.
 */
export function noticesComment(product: Notice, parts: readonly Notice[]): string {
  const sorted = [...parts].sort((a, b) => a.name.localeCompare(b.name));
  for (const notice of [product, ...sorted]) {
    if (notice.text.includes("-->")) throw new Error(`The license of ${notice.name} holds \`-->\`, which would end the comment early.`);
  }
  return [
    `${heading(product)}\n\n${product.text}`,
    ...(sorted.length > 0 ? ["Third-party software in this file, with its license:"] : []),
    ...sorted.map((notice) => `${heading(notice)}\n\n${notice.text}`),
  ].join("\n\n");
}
