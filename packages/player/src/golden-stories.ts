// The golden presentations of the repository, compiled by the command line of this repository
// when the pages are built, so the showroom plays each one as it is today. It runs in Node,
// in the configuration of Vite and in the tests, never in the page.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The name of the module that gives the page the compiled golden presentations. */
export const GOLDEN_MODULE = "virtual:golden-stories";

/** A golden presentation, compiled: the name of its folder, its title and its plan as JSON. */
export interface CompiledStory {
  readonly id: string;
  readonly title: string;
  readonly plan: string;
}

/** The documents of `examples/golden/`: each folder that holds a `document.lcl`, by name. */
export function goldenDocuments(repository: string): string[] {
  const folder = join(repository, "examples", "golden");
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(folder, entry.name, "document.lcl")))
    .map((entry) => join(folder, entry.name, "document.lcl"))
    .sort();
}

/**
 * Compile every golden presentation with `lonely-chart build`, in a folder of its own outside
 * the repository, and give their plans.
 *
 * @throws Error with the diagnostics of the command line when a document does not compile.
 */
export function compileGoldenStories(repository: string): CompiledStory[] {
  const scratch = mkdtempSync(join(tmpdir(), "lonely-chart-showroom-"));
  try {
    return goldenDocuments(repository).map((document) => {
      const id = document.split(/[\\/]/).at(-2) as string;
      const target = join(scratch, id);
      mkdirSync(target);
      copyFileSync(document, join(target, "document.lcl"));
      execFileSync("cargo", ["run", "-q", "-p", "lonely-chart", "--", "build", target], { cwd: repository, stdio: ["ignore", "ignore", "pipe"] });
      const plan = readFileSync(join(target, "document.plan.json"), "utf8");
      const title = (JSON.parse(plan) as { document: { title: string } }).document.title;
      return { id, title, plan };
    });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** The source of the module the page imports: the stories with their plans as objects. */
export function goldenModule(stories: readonly CompiledStory[]): string {
  const entries = stories.map((story) => `{ id: ${JSON.stringify(story.id)}, title: ${JSON.stringify(story.title)}, plan: ${story.plan} }`);
  return `export const STORIES = [${entries.join(",\n")}];\n`;
}
