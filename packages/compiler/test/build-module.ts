// Before the tests, build the WebAssembly module of the compiler, and ask the native build of
// the same code for its answers on every fixture and the OSI Model, so that the tests compare
// the two.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import type { TestProject } from "vitest/node";

const repository = resolve(import.meta.dirname, "../../..");

/** One step of the rehearsal of a studio's session, with the native answer as JSON text. */
export type Step =
  | { kind: "open"; answer: string }
  | { kind: "apply"; input: string; answer: string }
  | { kind: "locate"; path: string; answer: string }
  | { kind: "pathAt"; index: number; answer: string };

/** The native answers on a document: compile, format, and the rehearsal of a session. */
export interface Native {
  compile: string;
  format: string;
  session: Step[];
}

/** A document the tests compile, with the files of its folder as a browser would list them. */
export interface Document {
  path: string;
  source: string;
  files: string[];
  native: Native;
}

declare module "vitest" {
  export interface ProvidedContext {
    compilerModule: string;
    documents: Document[];
  }
}

function filesUnder(folder: string, base = folder): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return filesUnder(path, base);
    return entry.isFile() ? [relative(base, path).split("\\").join("/")] : [];
  });
}

export default function setup(project: TestProject): void {
  execFileSync(
    "cargo",
    ["build", "-q", "-p", "lcl-wasm", "--target", "wasm32-unknown-unknown", "--profile", "wasm"],
    { cwd: repository, stdio: ["ignore", "ignore", "inherit"] },
  );
  const paths = ["valid", "invalid"].flatMap((kind) =>
    readdirSync(join(repository, "tests/fixtures", kind))
      .map((name) => `tests/fixtures/${kind}/${name}/document.lcl`)
      .filter((path) => {
        try {
          readFileSync(join(repository, path));
          return true;
        } catch {
          return false;
        }
      }),
  );
  paths.push("examples/golden/osi-model/document.lcl");
  const native = JSON.parse(
    execFileSync("cargo", ["run", "-q", "-p", "lcl-wasm", "--example", "native-answers", "--", ...paths], {
      cwd: repository,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }),
  ) as Record<string, Native>;
  const documents = paths.map((path) => {
    const folder = join(repository, path, "..");
    return {
      path,
      source: readFileSync(join(repository, path), "utf8"),
      files: filesUnder(folder),
      native: native[path] as Native,
    };
  });
  project.provide("compilerModule", join(repository, "target/wasm32-unknown-unknown/wasm/lcl_wasm.wasm"));
  project.provide("documents", documents);
}
