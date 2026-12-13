// The notices of what a built page bundles. A page the product distributes, the offline file of
// a story or the offline showroom, carries the copyright and license notice of the product and
// of every third-party package whose code is inside it, as decision record 9 asks: "What the
// product distributes carries the notices of what it bundles." The build scripts read the
// modules the bundler put in the page, find their packages, and write the notices into an HTML
// comment of the page. This module runs in Node, at build time, never in a page.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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

/**
 * The notices of the official asset sets whose license asks for its text to travel with the
 * drawings: one for each folder of `libraries/assets/` that holds a `LICENSE`, such as
 * `lonely-chart/icons` with the MIT license of Tabler Icons. The compiler holds every official
 * set (`lcl::assets::OFFICIAL`), so a file that carries the compiler, or the drawings of a
 * plan, carries these notices. `make assets` refuses a set under such a license without its
 * `LICENSE`.
 *
 * @example
 * assetNotices(repository).map((notice) => notice.name);
 * // ["lonely-chart/icons", "lonely-chart/messaging"]
 */
export function assetNotices(repository: string): Notice[] {
  const root = join(repository, "libraries/assets");
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, "LICENSE")))
    .map((entry) => {
      // The manifest is `manifest.xml`, or `manifest.yaml` as a set was written before decision
      // record 45; `make assets` refuses a folder that holds both.
      const xml = existsSync(join(root, entry.name, "manifest.xml"));
      const manifest = readFileSync(join(root, entry.name, xml ? "manifest.xml" : "manifest.yaml"), "utf8");
      const version = (xml ? /<manifest\b[^>]*\sversion="([^"]+)"/ : /^version: (\S+)$/m).exec(manifest)?.[1] ?? "";
      // The licenses of the set and of its entries whose text travels: CC0 asks for none, and
      // CC BY 4.0 for the attribution each asset records, as `make assets` checks. A set of
      // trademarks, `logos`, is named by its own license: its LICENSE is the notice that lists
      // the license of each logo (decision record 44).
      const found = [...manifest.matchAll(xml ? /\slicense="([^"]+)"/g : /^(?: {4})?license: (\S+)$/gm)].map((match) => match[1]);
      const licenses = (found[0] === "LicenseRef-Trademark" ? found.slice(0, 1) : found).filter((name) => name !== "CC0-1.0" && name !== "CC-BY-4.0");
      const license = [...new Set(licenses)].sort().join(" and ") || "see the text";
      return { name: `lonely-chart/${entry.name}`, version, license, text: readFileSync(join(root, entry.name, "LICENSE"), "utf8").trim() };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** What `cargo metadata` gives of a package and of the graph of the build. */
interface CargoMetadata {
  readonly packages: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly version: string;
    readonly license: string | null;
    readonly manifest_path: string;
    readonly targets: ReadonlyArray<{ readonly kind: readonly string[] }>;
  }>;
  readonly workspace_members: readonly string[];
  readonly resolve: { readonly nodes: ReadonlyArray<{ readonly id: string; readonly deps: ReadonlyArray<{ readonly pkg: string; readonly dep_kinds: ReadonlyArray<{ readonly kind: string | null }> }> }> };
}

/**
 * The notices of the crates linked into the compiler's WebAssembly module, `crates/lcl-wasm`,
 * which an editable offline file carries (design 28): every crate it depends on for the
 * browser, through normal dependencies only, apart from the workspace's own and from the
 * procedural macros, which run while it is built and are not in it. A crate offered under a
 * choice that includes MIT gives its MIT text, the license it is used under; another gives
 * its license file.
 *
 * @throws Error when a linked crate has no license file, so that the module never ships
 *   without the notice of what it holds.
 */
export function compilerNotices(repository: string): Notice[] {
  const metadata = JSON.parse(
    execFileSync("cargo", ["metadata", "--format-version", "1", "--locked", "--filter-platform", "wasm32-unknown-unknown"], { cwd: repository, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }),
  ) as CargoMetadata;
  const byId = new Map(metadata.packages.map((each) => [each.id, each]));
  const nodes = new Map(metadata.resolve.nodes.map((node) => [node.id, node]));
  const root = metadata.packages.find((each) => each.name === "lcl-wasm" && metadata.workspace_members.includes(each.id));
  if (!root) throw new Error("The workspace has no crate lcl-wasm.");
  const linked = new Set<string>();
  const visit = (id: string): void => {
    for (const dep of nodes.get(id)?.deps ?? []) {
      const crate = byId.get(dep.pkg);
      if (!crate || linked.has(dep.pkg) || !dep.dep_kinds.some((kind) => kind.kind === null)) continue;
      if (crate.targets.some((target) => target.kind.includes("proc-macro"))) continue;
      linked.add(dep.pkg);
      visit(dep.pkg);
    }
  };
  visit(root.id);
  return [...linked]
    .filter((id) => !metadata.workspace_members.includes(id))
    .map((id) => byId.get(id) as CargoMetadata["packages"][number])
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((crate) => {
      const folder = crate.manifest_path.replace(/\/Cargo\.toml$/, "");
      const license = crate.license ?? "see the text";
      const mit = /\bMIT\b/.test(license) ? ["LICENSE-MIT", "LICENSE-MIT.md", "LICENSE-MIT.txt"].map((name) => join(folder, name)).find((path) => existsSync(path)) : undefined;
      const file = mit ?? licenseFile(folder);
      if (!file) throw new Error(`The crate ${crate.name} ${crate.version} has no license file, so its notice cannot be carried.`);
      return { name: crate.name, version: crate.version, license, text: readFileSync(file, "utf8").trim() };
    });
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
