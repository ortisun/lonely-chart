import { readFileSync } from "node:fs";

import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Compiler, createCompiler } from "../src/index.ts";

let compiler: Compiler;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")));
});

describe("the compiler in WebAssembly", () => {
  test("gives the native answer on every fixture and on the OSI Model", () => {
    const documents = inject("documents");
    // The 47 fixtures and the OSI Model.
    expect(documents).toHaveLength(48);
    for (const document of documents) {
      const compiled = compiler.compile(document.source, document.files);
      expect(compiled, document.path).toStrictEqual(JSON.parse(document.native.compile));
      expect(compiler.format(document.source), document.path).toStrictEqual(JSON.parse(document.native.format));
    }
  });

  test("gives the plan of a document without an error, and none with one", () => {
    const osi = inject("documents").find((document) => document.path.includes("osi-model"));
    if (!osi) throw new Error("no OSI Model");
    const { diagnostics, plan } = compiler.compile(osi.source);
    expect(diagnostics).toEqual([]);
    expect(plan?.plan).toBe(0);
    expect(plan?.document.title).toBe("The OSI model, and what TCP/IP implements");

    const broken = compiler.compile("lcl: 1.0\ndocument:\n  id: x\n  title: A story\n  tittle: A typo\n");
    expect(broken.plan).toBeNull();
    expect(broken.diagnostics[0]).toMatchObject({ severity: "error", start: { line: 5, column: 3 } });
  });

  test("places a diagnostic where a JavaScript string counts, after characters outside ASCII", () => {
    const source = "lcl: 1.0\ndocument:\n  id: x\n  title: Camadas 🧅 de comunicação\n  tittle: y\n";
    const [first] = compiler.compile(source).diagnostics;
    if (!first) throw new Error("no diagnostic");
    expect(source.slice(first.start.index, first.end.index)).toBe("tittle");
    // The compiler counts bytes: the emoji is 4 bytes and 2 units of UTF-16, and "ç" and "ã"
    // are 2 bytes and 1 unit each.
    expect(first.start.offset - first.start.index).toBe(2 + 1 + 1);
  });

  test("finds a file only when the browser lists it", () => {
    const fixture = inject("documents").find((document) => document.path.includes("11-mermaid-view"));
    if (!fixture) throw new Error("no fixture 11");
    expect(compiler.compile(fixture.source, fixture.files).plan).not.toBeNull();
    const missing = compiler.compile(fixture.source, []);
    expect(missing.diagnostics.map((diagnostic) => diagnostic.code)).toContain("LCL-R004");
  });

  test("formats a document, or gives the errors that prevent it", () => {
    expect(compiler.format("lcl:   1.0\n")).toStrictEqual({ text: "lcl: 1.0\n", diagnostics: [] });
    const refused = compiler.format("lcl: 1.0\ndocument:\n\tid: x\n");
    expect(refused.text).toBeNull();
    expect(refused.diagnostics.map((diagnostic) => diagnostic.code)).toContain("LCL-P008");
  });

  test("answers many calls in a row, of growing size", () => {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\n";
    for (let round = 0; round < 50; round++) {
      source += `# ${"a".repeat(round * 1000)}\n`;
      expect(compiler.compile(source).diagnostics).toEqual([]);
    }
  });
});
