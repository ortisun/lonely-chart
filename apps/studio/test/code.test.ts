// @vitest-environment jsdom
// The code editor of design 10, decision 5: CodeMirror without its own history, each change a
// splice of the studio's one history, the splices of other origins replayed in it, and the
// diagnostics underlined where they are. The compiler is the real module.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { ensureSyntaxTree } from "@codemirror/language";
import { ChangeSet, EditorState } from "@codemirror/state";
import { forEachDiagnostic } from "@codemirror/lint";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import { type CompilerSession, type Editor, createEditor } from "@lonely-chart/editor";
import { afterEach, beforeAll, describe, expect, inject, test } from "vitest";

import { StyleModule } from "style-mod";

import { mountAdopted } from "../src/adopted-styles.ts";
import { type CodeController, HANG_MAX, changesOf, hangOf, lintOf, mountCode, splicesOf } from "../src/code.ts";

// jsdom lays nothing out, and CodeMirror measures a range to scroll a selection into view.
if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
}

const repository = resolve(import.meta.dirname, "../../..");
const FIXTURE = readFileSync(resolve(repository, "tests/fixtures/valid/02-comments-and-layout/document.lcl"), "utf8");

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});
const session = (): CompilerSession => ({
  open: async (source, files, texts) => compiler.open(source, files, texts),
  apply: async (transaction) => compiler.apply(transaction),
  locate: async (path) => compiler.locate(path),
  pathAt: async (index) => compiler.pathAt(index),
  describe: async (path) => compiler.describe(path),
  assetSets: async () => compiler.assetSets(),
  assetCatalog: async () => compiler.assetCatalog(),
  assetDrawings: async (name, ids) => compiler.assetDrawings(name, ids),
  assetImports: async () => compiler.assetImports(),
});

/** Wait until the editor's queue is empty: every call answers within a few turns. */
const idle = async () => {
  for (let turn = 0; turn < 20; turn += 1) await new Promise((done) => setTimeout(done, 0));
};

describe("the splices of a change", () => {
  test("each applies to the text the one before it left, as the editor's type takes them", () => {
    const before = "one two three";
    const changes = ChangeSet.of(
      [
        { from: 0, to: 3, insert: "1" },
        { from: 8, to: 13, insert: "3, and four" },
      ],
      before.length,
    );
    const splices = splicesOf(changes);
    const replayed = splices.reduce((text, splice) => text.slice(0, splice.start) + splice.text + text.slice(splice.end), before);
    expect(replayed).toBe(changes.apply(EditorState.create({ doc: before }).doc).toString());
    expect(splices).toEqual([
      { start: 0, end: 3, text: "1" },
      { start: 6, end: 11, text: "3, and four" },
    ]);
  });

  test("are turned back into one change of CodeMirror", () => {
    const before = "a😀b";
    const changes = changesOf([{ start: 1, end: 3, text: "x" }, { start: 0, end: 1, text: "" }], before.length);
    expect(changes.apply(EditorState.create({ doc: before }).doc).toString()).toBe("xb");
  });
});

describe("the diagnostics in the code", () => {
  test("are placed by their UTF-16 offsets, inside the text, with their code", () => {
    const { diagnostics } = compiler.compile("lcl: 1.0\ndocument:\n  id: shop\n  title: [unclosed\n");
    const marks = lintOf(diagnostics, 200);
    expect(marks[0]).toMatchObject({ severity: "error", source: "LCL-P010" });
    expect(marks[0]?.from).toBe(diagnostics[0]?.start.index);
    expect(lintOf([{ ...diagnostics[0]!, start: { ...diagnostics[0]!.start, index: 500 }, end: { ...diagnostics[0]!.end, index: 900 } }], 40)[0]).toMatchObject({ from: 40, to: 40 });
  });
});

describe("the hanging indent", () => {
  test("puts the wrapped part of a line under its content, after the dash of an item", () => {
    expect(hangOf("lcl: 1.0")).toBe(0);
    expect(hangOf("  title: The OSI model")).toBe(2);
    expect(hangOf("    - {id: application, title: Application}")).toBe(6);
    expect(hangOf("-not an item")).toBe(0);
    expect(hangOf(`${" ".repeat(60)}deep`)).toBe(HANG_MAX);
  });
});

describe("the adopted style sheet", () => {
  test("keeps the order of style-mod: a module that must come after another moves", () => {
    const root = document;
    const sheets = root.adoptedStyleSheets.length;
    const [a, b] = [new StyleModule({ ".test-a": { color: "red" } }), new StyleModule({ ".test-b": { color: "blue" } })];
    const order = () =>
      root.adoptedStyleSheets
        .flatMap((sheet) => [...sheet.cssRules].map((rule) => (rule as CSSStyleRule).selectorText))
        .map((selector) => selector.replace(".test-", "."))
        .filter((selector) => selector === ".a" || selector === ".b");
    mountAdopted(root, [a, b]);
    expect(order()).toEqual([".a", ".b"]);
    mountAdopted(root, [b]);
    expect(order()).toEqual([".a", ".b"]);
    mountAdopted(root, [b, a]);
    expect(order()).toEqual([".b", ".a"]);
    expect(root.adoptedStyleSheets.length).toBe(Math.max(sheets, 1));
  });
});

describe("the code editor", () => {
  let parent: HTMLElement;
  let code: CodeController;
  let editor: Editor;

  let cursors: number[] = [];
  const mount = async (source = FIXTURE) => {
    parent = document.createElement("div");
    document.body.append(parent);
    editor = createEditor(session());
    await editor.open(source);
    cursors = [];
    code = mountCode(parent, editor, { label: "Code", onCursor: (index) => cursors.push(index) });
  };
  afterEach(() => {
    code?.destroy();
    parent?.remove();
  });
  const typeAt = (at: number, text: string) => code.view.dispatch({ changes: { from: at, insert: text }, userEvent: "input.type" });
  const doc = () => code.view.state.doc.toString();

  test("highlights a document in its own spelling, and follows a change of spelling", async () => {
    const names = () => {
      const found = new Set<string>();
      const state = code.view.state;
      ensureSyntaxTree(state, state.doc.length, 5000)?.iterate({ enter: (node) => void found.add(node.name) });
      return found;
    };
    await mount(readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8"));
    expect(names()).toContain("TagName");
    expect(names()).toContain("AttributeName");
    // The whole text replaced by a document of YAML: the language follows, in the same change.
    code.view.dispatch({ changes: { from: 0, to: code.view.state.doc.length, insert: FIXTURE } });
    expect(names()).toContain("Key");
    expect(names()).not.toContain("TagName");
  });

  test("puts CodeMirror's own rules in an adopted style sheet, never in a style element", async () => {
    await mount();
    // The studio's policy, style-src 'self', refuses a <style> element.
    expect(document.querySelectorAll("style")).toHaveLength(0);
    const rules = document.adoptedStyleSheets.flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText)).join("\n");
    expect(rules).toContain(".cm-content");
    expect(rules).toContain(".cm-lintRange");
  });

  test("shows the text of the document, with a name for a screen reader", async () => {
    await mount();
    expect(doc()).toBe(FIXTURE);
    expect(parent.querySelector("[role='textbox']")?.getAttribute("aria-label")).toBe("Code");
    // Each indented line on screen carries the class of its hanging indent.
    const titled = [...parent.querySelectorAll(".cm-line")].find((line) => line.textContent?.startsWith("    title:"));
    expect(titled?.classList.contains("cm-hang-4")).toBe(true);
  });

  test("puts what is typed in the editor's history, even when it stops parsing, and undoes it", async () => {
    await mount();
    const at = FIXTURE.indexOf("title:") + "title: ".length;
    typeAt(at, "[");
    await idle();
    expect(editor.getState().source).toBe(doc());
    expect(editor.getState().parses).toBe(false);
    expect(editor.getState().canUndo).toBe(true);
    await code.run(() => editor.undo());
    expect(doc()).toBe(FIXTURE);
    expect(editor.getState().source).toBe(FIXTURE);
    await code.run(() => editor.redo());
    expect(doc()).toBe(editor.getState().source);
    expect(doc()).not.toBe(FIXTURE);
  });

  test("keeps every key typed faster than the compiler answers", async () => {
    await mount();
    const at = FIXTURE.length;
    for (const [offset, letter] of [..."# typed fast\n"].entries()) typeAt(at + offset, letter);
    await idle();
    expect(doc()).toBe(`${FIXTURE}# typed fast\n`);
    expect(editor.getState().source).toBe(doc());
    await code.run(() => editor.undo());
    // Typing within the typing window is one entry of the history.
    expect(doc()).toBe(FIXTURE);
  });

  test("replays an edit of another origin, keeping the cursor where it was in the text", async () => {
    await mount();
    const end = FIXTURE.length;
    code.view.dispatch({ selection: { anchor: end } });
    await editor.edit([{ op: "set", path: "document/title", value: { text: "Renamed" } }], { origin: "inspector" });
    await idle();
    expect(doc()).toBe(editor.getState().source);
    expect(doc()).toContain("Renamed");
    expect(code.view.state.selection.main.head).toBe(doc().length);
  });

  test("follows the file on disk, and a document opened again", async () => {
    await mount();
    await editor.takeFromDisk(`${FIXTURE}# from disk\n`);
    await idle();
    expect(doc()).toBe(`${FIXTURE}# from disk\n`);
    await editor.open("lcl: 1.0\n");
    await idle();
    expect(doc()).toBe("lcl: 1.0\n");
  });

  test("underlines the diagnostics of the text as it is", async () => {
    await mount();
    typeAt(FIXTURE.indexOf("title:") + "title: ".length, "[");
    await idle();
    const found: Array<{ source: string | undefined; severity: string }> = [];
    forEachDiagnostic(code.view.state, (diagnostic) => found.push({ source: diagnostic.source, severity: diagnostic.severity }));
    expect(found).toContainEqual({ source: "LCL-P010", severity: "error" });
  });

  test("selects a span of the text and gives it the focus, as a problem in the list does", async () => {
    await mount();
    code.reveal(9, 17);
    expect(code.view.state.selection.main).toMatchObject({ from: 9, to: 17 });
    expect(code.view.hasFocus).toBe(true);
  });

  test("tells where the person puts the cursor, but not where the studio shows a selection", async () => {
    await mount();
    code.view.dispatch({ selection: { anchor: 40 }, userEvent: "select" });
    code.view.dispatch({ changes: { from: 40, insert: "x" }, selection: { anchor: 41 }, userEvent: "input.type" });
    expect(cursors).toEqual([40, 41]);
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    code.show(9, 17);
    expect(code.view.state.selection.main).toMatchObject({ from: 9, to: 17 });
    expect(document.activeElement).toBe(outside);
    expect(cursors).toEqual([40, 41]);
    outside.remove();
    await idle();
  });
});
