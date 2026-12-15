import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, inject, test } from "vitest";

import type { TransactionInput } from "@lonely-chart/contracts";

import { type Compiler, createCompiler } from "../src/index.ts";
import { folderSets } from "../src/folder.ts";

let compiler: Compiler;

/** The folder of the repository, from which a fixture's path is written. */
const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

describe("the compiler in WebAssembly", () => {
  test("gives the native answer on every fixture and on the OSI Model", () => {
    const documents = inject("documents");
    // The 122 fixtures, most in XML and 13 in YAML, the twin of XML of fixture 2, and the OSI
    // Model.
    expect(documents).toHaveLength(124);
    for (const document of documents) {
      const compiled = compiler.compile(document.source, document.files, document.texts);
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

  test("draws a Mermaid view from the text the browser gives, and says when it has none", () => {
    const fixture = inject("documents").find((document) => document.path.includes("11-mermaid-view"));
    if (!fixture) throw new Error("no fixture 11");
    const drawn = compiler.compile(fixture.source, fixture.files, fixture.texts);
    expect(drawn.diagnostics).toEqual([]);
    const parts = drawn.plan?.views[0]?.appearances.map((appearance) => appearance.part?.address);
    expect(parts).toContain("request>validation");
    const unread = compiler.compile(fixture.source, fixture.files);
    expect(unread.diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.severity])).toEqual([["LCL-R042", "warning"]]);
    expect(unread.plan).not.toBeNull();
  });

  test("shows a hook's picture from the data: address the page gives, as the command line does", () => {
    const fixture = inject("documents").find((document) => document.path.includes("137-hook-opens-an-image"));
    if (!fixture) throw new Error("no fixture 137");
    // Without the bytes, the compiler warns for each picture, and the plan lists none.
    const unread = compiler.compile(fixture.source, fixture.files, fixture.texts);
    expect(unread.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["LCL-R096", "LCL-R096", "LCL-R096"]);
    expect(unread.plan?.images ?? []).toEqual([]);
    // With them, as the offline file gives them: the plan of `lonely-chart build`.
    const folder = join(fixture.path, "..");
    const pictures: Record<string, string> = {};
    for (const [path, type] of [["screens/refund-form.png", "image/png"], ["screens/receipt.jpg", "image/jpeg"], ["screens/ledger.webp", "image/webp"]] as const) {
      pictures[path] = `data:${type};base64,${readFileSync(join(repositoryRoot, folder, path)).toString("base64")}`;
    }
    const read = compiler.compile(fixture.source, fixture.files, { ...fixture.texts, ...pictures });
    expect(read.diagnostics).toEqual([]);
    expect(read.plan?.images).toEqual([
      { path: "screens/ledger.webp", type: "image/webp", width: 720, height: 400 },
      { path: "screens/receipt.jpg", type: "image/jpeg", width: 560, height: 420 },
      { path: "screens/refund-form.png", type: "image/png", width: 800, height: 520 },
    ]);
    const form = read.plan?.views[0]?.hooks?.find((hook) => hook.id === "the-form");
    expect(form?.callout).toEqual([920, 193, 960, 624]);
    // An address that is not base 64 is refused as unreadable.
    const broken = compiler.compile(fixture.source, fixture.files, { ...fixture.texts, ...pictures, "screens/ledger.webp": "data:image/webp;base64,@@@" });
    expect(broken.diagnostics.map((diagnostic) => diagnostic.message)).toEqual(["The image `screens/ledger.webp` cannot be read: its address is not base 64 of RFC 4648."]);
  });

  test("formats a document, or gives the errors that prevent it", () => {
    expect(compiler.format("lcl:   1.0\n")).toStrictEqual({ text: "lcl: 1.0\n", diagnostics: [] });
    const refused = compiler.format("lcl: 1.0\ndocument:\n\tid: x\n");
    expect(refused.text).toBeNull();
    expect(refused.diagnostics.map((diagnostic) => diagnostic.code)).toContain("LCL-P008");
  });

  test("gives the native answer at every step of a studio's session, on every fixture", () => {
    for (const document of inject("documents")) {
      for (const step of document.native.session) {
        const native: unknown = JSON.parse(step.answer);
        const answer =
          step.kind === "open"
            ? compiler.open(document.source, document.files, document.texts)
            : step.kind === "apply"
              ? compiler.apply(JSON.parse(step.input) as TransactionInput)
              : step.kind === "locate"
                ? compiler.locate(step.path)
                : step.kind === "describe"
                  ? compiler.describe(step.path)
                  : compiler.pathAt(step.index);
        expect(answer, `${document.path}: ${step.kind}`).toStrictEqual(native);
      }
      // Every edit was undone: the module holds the first text again.
      expect(compiler.source(), document.path).toBe(document.source);
    }
  });

  test("counts a splice in units of UTF-16, as the string it came from", () => {
    const source = "lcl: 1.0\ndocument:\n  id: x\n  title: Camadas 🧅 de comunicação\n";
    compiler.open(source);
    let copy = source;
    // Put a word after "comunicação", counted as JavaScript counts it.
    const start = copy.indexOf("ção") + "ção".length;
    const answer = compiler.apply({ operations: [{ op: "splice", start, end: start, text: " em rede" }] });
    if (!answer.applied) throw new Error(answer.refused?.message);
    for (const splice of answer.applied.splices) {
      if (splice.op !== "splice") throw new Error("a splice is expected");
      copy = copy.slice(0, splice.start) + splice.text + copy.slice(splice.end);
    }
    expect(compiler.source()).toBe(copy);
    expect(copy).toContain("comunicação em rede\n");
    // The patch says that only the document's own part changed.
    expect(answer.applied.patch?.map((change) => change.change)).toEqual(["document"]);
    const title = compiler.locate("document/title");
    expect(copy.slice(title.start?.index, title.end?.index)).toBe("title: Camadas 🧅 de comunicação em rede");
    expect(compiler.pathAt(copy.indexOf("🧅") + 2)).toEqual({ path: "document/title" });
  });

  test("describes the keys a part may hold, the basic ones first in the inspector, with their values", () => {
    const source = "lcl: 1.0\ndocument:\n  id: x\n  title: Layers\nmodel:\n  entities:\n    - {id: pod, title: Pod}\n";
    compiler.open(source);
    const pod = compiler.describe("model/entities/pod").description;
    expect(pod?.part).toBe("entity");
    expect(pod?.keys.map((key) => [key.name, key.kind, key.required, key.basic, key.value])).toEqual([
      ["id", "identifier", true, false, "pod"],
      ["title", "text", false, true, "Pod"],
      ["description", "text", false, true, null],
      ["component", "qualified", false, false, null],
      ["evidence", "list", false, false, null],
    ]);
    expect(compiler.describe("document/title")).toEqual({ description: null });
  });

  test("accepts typing that does not parse, and refuses an edit by path until it does", () => {
    const source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\n";
    compiler.open(source);
    const typing = compiler.apply({
      acceptUnparsed: true,
      operations: [{ op: "splice", start: source.length, end: source.length, text: "mod" }],
    });
    expect(typing.applied?.patch).toBeNull();
    expect(typing.applied?.diagnostics[0]?.severity).toBe("error");
    const byPath = compiler.apply({ operations: [{ op: "set", path: "document/title", value: { text: "z" } }] });
    expect(byPath.applied).toBeNull();
    expect(byPath.refused?.message).toContain("does not parse");
    const undo = typing.applied?.inverse.operations ?? [];
    expect(compiler.apply({ acceptUnparsed: true, operations: undo }).applied?.patch).toEqual([]);
    expect(compiler.source()).toBe(source);
  });

  test("answers many calls in a row, of growing size", () => {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\n";
    for (let round = 0; round < 50; round++) {
      source += `# ${"a".repeat(round * 1000)}\n`;
      expect(compiler.compile(source).diagnostics).toEqual([]);
    }
  });
});
