// Build the studio into `apps/cli/assets/studio/`, which `lonely-chart serve` embeds (design 10,
// decision 8): the page, its script and style sheet, the compiler's worker and the compiler's
// module, built so the same sources give the same bytes on any machine. Each script carries the
// notices of the packages it bundles (decision record 9). With --check, write nothing and fail
// when the committed files differ from the studio built now.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { build } from "vite";

import { buildWasm } from "../../../packages/compiler/scripts/wasm.mjs";
import { bundledPackages, noticesComment, readNotice } from "../../../packages/player/src/notices.ts";

const studio = resolve(import.meta.dirname, "..");
const repository = resolve(studio, "../..");
const target = join(repository, "apps/cli/assets/studio");
const shown = "apps/cli/assets/studio";

/** The files the binary embeds, in the order `apps/cli/src/studio.rs` lists them. */
export const FILES = ["index.html", "studio.js", "studio.css", "worker.js", "lcl_wasm.wasm"];

const output = await build({ configFile: join(studio, "vite.config.ts"), build: { write: false } });
const built = (Array.isArray(output) ? output : [output]).flatMap((result) => result.output);
const names = built.map((file) => file.fileName).sort();
const expected = ["index.html", "studio.css", "studio.js", "worker.js"];
if (JSON.stringify(names) !== JSON.stringify(expected)) {
  console.error(`The studio must build into ${expected.join(", ")}, and it built ${names.join(", ")}.`);
  process.exit(1);
}

/** The notices of the packages a script bundles, as a comment at its top. */
const notices = (moduleIds) => {
  const folders = bundledPackages(moduleIds);
  const text = noticesComment(readNotice(repository), folders.map((folder) => readNotice(folder, folders)));
  return `/*!\n${text.replaceAll("*/", "* /")}\n*/\n`;
};

const files = new Map();
for (const file of built) {
  if (file.type === "chunk") files.set(file.fileName, notices(file.moduleIds) + file.code);
  else files.set(file.fileName, typeof file.source === "string" ? file.source : Buffer.from(file.source));
}
// The worker is an asset of the build, so its modules are not listed: it bundles the compiler's
// package and the product's own code, whose notice is the product's.
files.set("worker.js", `/*!\n${noticesComment(readNotice(repository), []).replaceAll("*/", "* /")}\n*/\n${files.get("worker.js")}`);
files.set("lcl_wasm.wasm", readFileSync(buildWasm()));

const bytes = (value) => (typeof value === "string" ? Buffer.from(value, "utf8") : value);
if (process.argv.includes("--check")) {
  const present = (() => {
    try {
      return readdirSync(target).sort();
    } catch {
      return [];
    }
  })();
  const differs = FILES.filter((name) => {
    try {
      return !readFileSync(join(target, name)).equals(bytes(files.get(name)));
    } catch {
      return true;
    }
  });
  const extra = present.filter((name) => !FILES.includes(name));
  if (differs.length > 0 || extra.length > 0) {
    console.error(`${shown} differs from the studio built now (${[...differs, ...extra].join(", ")}). Run \`pnpm studio\` and commit the result.`);
    process.exit(1);
  }
  console.log(`${shown} matches the studio.`);
} else {
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  for (const name of FILES) writeFileSync(join(target, name), bytes(files.get(name)));
  const total = FILES.reduce((sum, name) => sum + bytes(files.get(name)).length, 0);
  console.log(`Wrote ${shown}: ${FILES.length} files, ${total} bytes.`);
}
