// Before the tests, build the WebAssembly module of the compiler, and ask the native build of
// the same code for its answers on every fixture and the OSI Model, so that the tests compare
// the two.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import type { TestProject } from "vitest/node";

import { buildWasm } from "../scripts/wasm.mjs";

const repository = resolve(import.meta.dirname, "../../..");

/** One step of the rehearsal of a studio's session, with the native answer as JSON text. */
export type Step =
  | { kind: "open"; answer: string }
  | { kind: "apply"; input: string; answer: string }
  | { kind: "locate"; path: string; answer: string }
  | { kind: "pathAt"; index: number; answer: string }
  | { kind: "describe"; path: string; answer: string };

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
  /** The texts of the files a view draws, the Mermaid files, as a studio gives them. */
  texts: Record<string, string>;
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
  // The module the studio embeds, built the same way (packages/compiler/scripts/wasm.mjs).
  const module = buildWasm();
  // Each fixture's document: in XML, or in YAML for the fixtures kept in YAML, and fixture 2
  // in both spellings (tests/fixtures/README.md).
  const paths = ["valid", "invalid"].flatMap((kind) =>
    readdirSync(join(repository, "tests/fixtures", kind))
      .flatMap((name) => ["document.lcl", "document.lcl.xml"].map((file) => `tests/fixtures/${kind}/${name}/${file}`))
      .filter((path) => {
        try {
          readFileSync(join(repository, path));
          return true;
        } catch {
          return false;
        }
      }),
  );
  paths.push("examples/golden/osi-model/document.lcl.xml");
  const native = JSON.parse(
    execFileSync("cargo", ["run", "-q", "-p", "lcl-wasm", "--example", "native-answers", "--", ...paths], {
      cwd: repository,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }),
  ) as Record<string, Native>;
  const documents = paths.map((path) => {
    const folder = join(repository, path, "..");
    const files = filesUnder(folder);
    return {
      path,
      source: readFileSync(join(repository, path), "utf8"),
      files,
      texts: textsOf(folder, files),
      native: native[path] as Native,
    };
  });
  project.provide("compilerModule", module);
  project.provide("documents", documents);
}

/**
 * The texts of the files a compilation reads under a folder, the Mermaid files, the Draw.io
 * files and the libraries of the author's own at `libraries/<owner>/<name>/library.lcl.xml` or `library.lcl`, as a studio gives
 * them: a file that does not decode as UTF-8 is left out, since a string cannot hold it, so
 * the compiler says it was not read.
 */
function textsOf(folder: string, files: readonly string[]): Record<string, string> {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const texts: Record<string, string> = {};
  const read = (name: string) =>
    /\.(mmd|drawio|excalidraw|bpmn|bpmn2|bpmn20\.xml)$/i.test(name) || /^libraries\/[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*\/library\.lcl(\.xml)?$/.test(name);
  for (const file of files.filter(read)) {
    try {
      texts[file] = decoder.decode(readFileSync(join(folder, file)));
    } catch {
      // Not UTF-8: given as a path only.
    }
  }
  return texts;
}
