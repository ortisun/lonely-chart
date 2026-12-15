// The golden presentations of the repository, compiled by the command line of this repository
// when the pages are built, so the showroom plays each one as it is today. It runs in Node,
// in the configuration of Vite and in the tests, never in the page.
import { execFileSync } from "node:child_process";
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { Plugin } from "vite";

import { ASSET_FIXTURES, BINDING_FIXTURES, HOOK_FIXTURES, DIAGRAM_GALLERY, type Finding, LAYOUT_FIXTURES, REPOSITORY_DOCUMENTS, didacticFindings } from "./showroom/stories.ts";

/** The name of the module that gives the page the compiled golden presentations. */
export const GOLDEN_MODULE = "virtual:golden-stories";

/**
 * A golden presentation, compiled: the name of its folder, its title, its plan as JSON, what
 * the didactic pass found in it, the pictures its captures name, by path, as `data:`
 * addresses, as the offline file carries them (decision record 48), and the pictures its hooks
 * show, each a `data:` address of its bytes with their metadata removed, by path (none when it
 * shows none).
 */
export interface CompiledStory {
  readonly id: string;
  readonly title: string;
  readonly plan: string;
  readonly findings: readonly Finding[];
  readonly images?: Readonly<Record<string, string>>;
  readonly pictures?: Readonly<Record<string, string>>;
}

/** The most bytes of a picture the showroom carries, as the command line's offline file. */
const MOST_PICTURE = 6 * 1024 * 1024;

/**
 * The pictures the captures of `plan` name, read from `folder`: a regular file only, never a
 * link, that is a PNG no larger than the offline file carries, as a `data:` address.
 */
export function picturesOf(folder: string, plan: string): Record<string, string> {
  const records = (JSON.parse(plan) as { evidence?: ReadonlyArray<{ image?: string | null }> }).evidence ?? [];
  const found: Record<string, string> = {};
  for (const image of records.flatMap((record) => (record.image ? [record.image] : []))) {
    if (image in found) continue;
    const path = join(folder, ...image.split("/"));
    const status = lstatSync(path, { throwIfNoEntry: false });
    if (!status?.isFile() || status.size > MOST_PICTURE) continue;
    const bytes = readFileSync(path);
    if (!bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) continue;
    found[image] = `data:image/png;base64,${bytes.toString("base64")}`;
  }
  return found;
}

/**
 * The documents of `examples/golden/`: each folder that holds a `document.lcl.xml`, in XML,
 * or a `document.lcl`, in YAML, by name. A folder that is a link is skipped, as the command
 * line skips links in a folder, so a branch cannot make the pages copy a file from outside
 * the repository.
 *
 * @throws Error when a document is a link or anything but a regular file.
 */
export function goldenDocuments(repository: string): string[] {
  return documentsOf(join(repository, "examples", "golden"));
}

/**
 * The references of the diagram gallery, `libraries/diagrams/`: each folder that holds a
 * `document.lcl.xml` or a `document.lcl`, by name, with the same refusal of links as
 * `goldenDocuments`.
 *
 * @throws Error when a document is a link or anything but a regular file.
 */
export function diagramDocuments(repository: string): string[] {
  return documentsOf(join(repository, ...DIAGRAM_GALLERY.split("/")));
}

/** The names a folder's document may have, XML first: the spelling the command line reads first. */
const DOCUMENT_NAMES = ["document.lcl.xml", "document.lcl"] as const;

/** The document of each folder of `folder`, by name; a link is skipped, a linked document refused. */
function documentsOf(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      for (const name of DOCUMENT_NAMES) {
        const document = join(folder, entry.name, name);
        const status = lstatSync(document, { throwIfNoEntry: false });
        if (status === undefined) continue;
        if (!status.isFile()) throw new Error(`${document} is not a regular file: a document the pages compile is a document of the repository, never a link.`);
        return [document];
      }
      return [];
    })
    .sort();
}

/**
 * The document of a valid fixture of the language, by folder: its `document.lcl.xml`, or its
 * `document.lcl` for a fixture kept in YAML (`tests/fixtures/README.md`), XML first as for
 * the golden presentations.
 */
function fixtureDocument(repository: string, name: string): string {
  const folder = join(repository, "tests", "fixtures", "valid", name);
  const found = DOCUMENT_NAMES.map((file) => join(folder, file)).find((document) => lstatSync(document, { throwIfNoEntry: false })?.isFile());
  return found ?? join(folder, DOCUMENT_NAMES[0]);
}

/** The documents of the fixtures the showroom shows laid out, in the order of `LAYOUT_FIXTURES`. */
export function layoutDocuments(repository: string): string[] {
  return LAYOUT_FIXTURES.map((name) => fixtureDocument(repository, name));
}

/** The documents of the fixtures the section Assets shows placed, in the order of `ASSET_FIXTURES`. */
export function assetDocuments(repository: string): string[] {
  return ASSET_FIXTURES.map((name) => fixtureDocument(repository, name));
}

/** The documents of the fixtures the section Signals and bindings plays, in the order of `BINDING_FIXTURES`. */
export function bindingDocuments(repository: string): string[] {
  return BINDING_FIXTURES.map((name) => fixtureDocument(repository, name));
}

/** The documents of the fixtures the section Hooks plays, in the order of `HOOK_FIXTURES`. */
export function hookDocuments(repository: string): string[] {
  return HOOK_FIXTURES.map((name) => fixtureDocument(repository, name));
}

/** The documents of the section Repositories, in the order of `REPOSITORY_DOCUMENTS`. */
export function repositoryDocuments(repository: string): string[] {
  return REPOSITORY_DOCUMENTS.map((document) => join(repository, ...document.split("/")));
}

/** A document and the regular files of its folder and of the folders under it, never a link. */
function filesBeside(document: string): string[] {
  const walk = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) return walk(path);
      return entry.isFile() && !entry.name.endsWith(".plan.json") && !entry.name.endsWith(".html") ? [path] : [];
    });
  return walk(dirname(document));
}

/**
 * Compile every golden presentation with `lonely-chart build`, in a folder of its own outside
 * the repository, and give their plans.
 *
 * @throws Error with the diagnostics of the command line when a document does not compile.
 */
export function compileGoldenStories(repository: string): CompiledStory[] {
  return compileDocuments(repository, goldenDocuments(repository));
}

/**
 * The command line of the repository, built when it is not up to date, as a path to run.
 *
 * Cargo is asked once and the program is then run directly: `cargo run` for each document
 * checked the whole workspace again and waited for Cargo's lock on the build folder, which
 * other test files hold while they build, so it took three quarters of the time of the test
 * of the studio's shell (the note of 2026-12-12 on the tests that failed at random).
 */
export function commandLine(repository: string): string {
  const messages = execFileSync("cargo", ["build", "-q", "-p", "lonely-chart", "--bin", "lonely-chart", "--message-format=json"], {
    cwd: repository,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  for (const line of messages.split("\n")) {
    if (!line.startsWith("{")) continue;
    const message = JSON.parse(line) as { reason?: string; target?: { name?: string }; executable?: string | null };
    if (message.reason === "compiler-artifact" && message.target?.name === "lonely-chart" && message.executable) return message.executable;
  }
  throw new Error("Cargo built lonely-chart and named no program.");
}

/**
 * Compile the given documents of the repository as `compileGoldenStories` does, each named by
 * its folder.
 *
 * @throws Error with the diagnostics of the command line when a document does not compile.
 */
export function compileDocuments(repository: string, documents: readonly string[]): CompiledStory[] {
  const program = commandLine(repository);
  const scratch = mkdtempSync(join(tmpdir(), "lonely-chart-showroom-"));
  try {
    return documents.map((document) => {
      const id = document.split(/[\\/]/).at(-2) as string;
      const target = join(scratch, id);
      mkdirSync(target);
      // The document and the files its views name, such as a Mermaid file: regular files
      // only, never a link, so a branch cannot make the pages read a file from outside.
      cpSync(dirname(document), target, {
        recursive: true,
        filter: (source) => !lstatSync(source).isSymbolicLink() && !source.endsWith(".plan.json") && !source.endsWith(".html"),
      });
      const output = execFileSync(program, ["build", target], { cwd: repository, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
      const plan = readFileSync(join(target, "document.plan.json"), "utf8");
      const read = JSON.parse(plan) as { document: { title: string }; images?: unknown[] };
      const found = { id, title: read.document.title, plan, findings: didacticFindings(output), pictures: picturesOf(target, plan) };
      if (!read.images?.length) return found;
      // The pictures of the hooks, cleaned as an offline file carries them: the command line
      // writes them in the element `lc-images` of the file that only plays.
      execFileSync(program, ["build", "--html", "--play-only", target], { cwd: repository, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
      return { ...found, images: imagesOfPage(readFileSync(join(target, "document.html"), "utf8")) };
    });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** The images an offline file that only plays carries, from its element `lc-images`. */
function imagesOfPage(html: string): Record<string, string> {
  const found = /<script id="lc-images" type="application\/json">([^<]*)<\/script>/.exec(html)?.[1];
  if (found === undefined) throw new Error("The offline file has no element lc-images.");
  return JSON.parse(found) as Record<string, string>;
}

/**
 * The source of the module the page imports: the golden presentations as `STORIES`, the
 * laid-out fixtures as `LAYOUTS`, the references of the diagram gallery as `DIAGRAMS`, the
 * documents that cite evidence as `REPOSITORIES`, the canvases drawn with assets as
 * `PLACED` and the canvases bound to signals as `BOUND`, with their plans as objects.
 */
export function goldenModule(
  stories: readonly CompiledStory[],
  layouts: readonly CompiledStory[] = [],
  diagrams: readonly CompiledStory[] = [],
  repositories: readonly CompiledStory[] = [],
  placed: readonly CompiledStory[] = [],
  bound: readonly CompiledStory[] = [],
  hooked: readonly CompiledStory[] = [],
): string {
  const entries = (list: readonly CompiledStory[]) =>
    list
      .map(
        (story) =>
          `{ id: ${JSON.stringify(story.id)}, title: ${JSON.stringify(story.title)}, plan: ${story.plan}, findings: ${JSON.stringify(story.findings)}, pictures: ${JSON.stringify(story.pictures ?? {})}, images: ${JSON.stringify(story.images ?? {})} }`,
      )
      .join(",\n");
  return `export const STORIES = [${entries(stories)}];\nexport const LAYOUTS = [${entries(layouts)}];\nexport const DIAGRAMS = [${entries(diagrams)}];\nexport const REPOSITORIES = [${entries(repositories)}];\nexport const PLACED = [${entries(placed)}];\nexport const BOUND = [${entries(bound)}];\nexport const HOOKED = [${entries(hooked)}];\n`;
}

/**
 * The plugin of Vite that gives the showroom the golden presentations, compiled from
 * `examples/golden/` by the command line when the page is built or first served, as the module
 * `virtual:golden-stories`. A change of a document compiles them again. The development server
 * and the build of the offline showroom both use it.
 */
export function goldenStories(repository: string): Plugin {
  const resolved = `\0${GOLDEN_MODULE}`;
  return {
    name: "lonely-chart-golden-stories",
    resolveId: (id) => (id === GOLDEN_MODULE ? resolved : undefined),
    load(id) {
      if (id !== resolved) return undefined;
      // The document and the files beside it, such as a Mermaid file, so an edit of either compiles again.
      const diagrams = diagramDocuments(repository);
      const repositories = repositoryDocuments(repository);
      const placed = assetDocuments(repository);
      const bound = bindingDocuments(repository);
      const hooked = hookDocuments(repository);
      for (const document of [...goldenDocuments(repository), ...layoutDocuments(repository), ...diagrams, ...repositories, ...placed, ...bound, ...hooked]) {
        for (const file of filesBeside(document)) this.addWatchFile(file);
      }
      return goldenModule(
        compileGoldenStories(repository),
        compileDocuments(repository, layoutDocuments(repository)),
        compileDocuments(repository, diagrams),
        compileDocuments(repository, repositories),
        compileDocuments(repository, placed),
        compileDocuments(repository, bound),
        compileDocuments(repository, hooked),
      );
    },
  };
}
