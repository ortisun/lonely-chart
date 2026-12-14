// The undo property of design 10, verification 2: any history undone gives back the bytes it
// started from, and redone gives the edit again. The edits are random mixes of typing in the
// code editor, which may leave the text unreadable, and operations of the canvas and the
// inspector, run on the real compiler in WebAssembly.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { beforeAll, describe, expect, inject, test } from "vitest";

import type { Operation } from "@lonely-chart/contracts";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import { type CompilerSession, type Editor, createEditor } from "../src/index.ts";

const repository = resolve(import.meta.dirname, "../../..");
const DOCUMENTS = [
  "examples/golden/osi-model/document.lcl.xml",
  "examples/golden/kubernetes-internals/document.lcl.xml",
  "tests/fixtures/valid/02-comments-and-layout/document.lcl",
  "tests/fixtures/valid/09-checkpoints-and-choices/document.lcl.xml",
];

let compiler: Compiler;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

/** A session over the module, answering as a worker would: later. */
function session(): CompilerSession {
  return {
    open: async (source, files, texts) => compiler.open(source, files, texts),
    apply: async (transaction) => compiler.apply(transaction),
    locate: async (path) => compiler.locate(path),
    pathAt: async (index) => compiler.pathAt(index),
    describe: async (path) => compiler.describe(path),
    assetSets: async () => compiler.assetSets(),
    assetCatalog: async () => compiler.assetCatalog(),
    assetDrawings: async (name, ids) => compiler.assetDrawings(name, ids),
    assetImports: async () => compiler.assetImports(),
  };
}

/** A small generator of numbers from a seed (mulberry32), so a failure can be run again. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ["a", " ", "\n", ":", "- ", "#", "🧅", "ç", "{", "}", "  title: x\n", "]"];

/** One random edit, as a person at the studio would make it. */
async function edit(editor: Editor, next: () => number, clock: { now: number }): Promise<void> {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T;
  const state = editor.getState();
  const plan = state.plan;
  clock.now += pick([30, 120, 700]);
  const kind = next();
  if (kind < 0.45 || !plan) {
    // Typing: insert or delete at a place of the text, never inside a pair of surrogates.
    const text = state.source;
    let start = Math.floor(next() * (text.length + 1));
    if (start > 0 && start < text.length && /[\udc00-\udfff]/.test(text[start] ?? "")) start -= 1;
    let end = start;
    if (next() < 0.3) {
      end = Math.min(text.length, start + 1 + Math.floor(next() * 4));
      if (end < text.length && /[\udc00-\udfff]/.test(text[end] ?? "")) end += 1;
    }
    await editor.type([{ start, end, text: end > start && next() < 0.5 ? "" : pick(PIECES) }]);
    return;
  }
  const entities = plan.model.entities.map((entity) => entity.id);
  const view = plan.views.find((candidate) => candidate.appearances.length > 0);
  const operations: Operation[] = [];
  if (kind < 0.6 && entities.length > 0) {
    operations.push({ op: "set", path: `model/entities/${pick(entities)}/title`, value: { text: pick(["Pod", "Camada 🧅", "x: y"]) } });
  } else if (kind < 0.75 && view) {
    const appearance = pick(view.appearances).name;
    const group = `drag:${appearance}:${Math.floor(clock.now / 1000)}`;
    for (let step = 0; step < 3; step++) {
      const x = Math.floor(next() * 400);
      await editor.edit([{ op: "set", path: `views/${view.id}/appearances/${appearance}/at`, value: { source: `[${x}, 80]` } }], {
        origin: "canvas",
        group,
      });
    }
    return;
  } else if (kind < 0.88) {
    operations.push({ op: "add", path: "model/entities", value: { source: `{id: added-${Math.floor(next() * 1e6)}, title: Added}` } });
  } else if (entities.length > 0) {
    const from = pick(entities);
    operations.push({ op: "rename", from, to: `${from}-renamed` });
  }
  await editor.edit(operations, { origin: "inspector", selectionAfter: [] });
}

describe("the history of the editor", () => {
  test("undoes any mix of typing and canvas edits to the first bytes, and redoes it", async () => {
    let histories = 0;
    const applied = { code: 0, canvas: 0, inspector: 0, storyboard: 0, disk: 0 };
    let unreadable = 0;
    for (const path of DOCUMENTS) {
      const source = readFileSync(join(repository, path), "utf8");
      for (let seed = 1; seed <= 6; seed++) {
        const clock = { now: 0 };
        const editor = createEditor(session(), { now: () => clock.now });
        await editor.open(source);
        editor.onSplices((_, origin) => (applied[origin] += 1));
        const next = random(seed * 7919 + path.length);
        for (let step = 0; step < 25; step++) {
          await edit(editor, next, clock);
          if (!editor.getState().parses) unreadable += 1;
          // The mirror follows the module through the splices alone.
          expect(editor.getState().source, `${path} seed ${seed} step ${step}`).toBe(compiler.source());
          const fresh = compiler.compile(editor.getState().source).plan;
          // The plan kept by patches is the plan the text compiles to, or the last one.
          if (fresh) expect(editor.getState().plan, `${path} seed ${seed} step ${step}`).toEqual(fresh);
        }
        const edited = editor.getState().source;
        let undone = 0;
        while (editor.getState().canUndo) {
          await editor.undo();
          undone += 1;
        }
        expect(editor.getState().source, `${path} seed ${seed}: undo`).toBe(source);
        while (editor.getState().canRedo) await editor.redo();
        expect(editor.getState().source, `${path} seed ${seed}: redo`).toBe(edited);
        while (editor.getState().canUndo) await editor.undo();
        expect(editor.getState().source, `${path} seed ${seed}: undo again`).toBe(source);
        expect(undone).toBeGreaterThan(0);
        histories += 1;
      }
    }
    expect(histories).toBe(24);
    // Each kind of edit happened, and some typing left the text unreadable for a while.
    expect(applied.code).toBeGreaterThan(100);
    expect(applied.canvas).toBeGreaterThan(30);
    expect(applied.inspector).toBeGreaterThan(30);
    expect(unreadable).toBeGreaterThan(20);
  });
});

describe("the entries of the history", () => {
  const source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - {id: pod, title: Pod}\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {entity: pod, at: [0, 0]}\n";

  async function opened(clock: { now: number }): Promise<Editor> {
    const editor = createEditor(session(), { now: () => clock.now });
    await editor.open(source);
    return editor;
  }

  test("joins typing with short pauses, and starts an entry after a long one", async () => {
    const clock = { now: 0 };
    const editor = await opened(clock);
    const end = () => editor.getState().source.length;
    for (const letter of "ab") {
      clock.now += 100;
      await editor.type([{ start: end(), end: end(), text: letter }]);
    }
    clock.now += 600;
    await editor.type([{ start: end(), end: end(), text: "c" }]);
    expect(editor.getState().source).toBe(`${source}abc`);
    expect(editor.getState().parses).toBe(false);
    await editor.undo();
    expect(editor.getState().source).toBe(`${source}ab`);
    await editor.undo();
    expect(editor.getState().source).toBe(source);
    expect(editor.getState().canUndo).toBe(false);
    expect(editor.getState().parses).toBe(true);
  });

  test("makes one entry of a drag, and restores the selection on undo and redo", async () => {
    const clock = { now: 0 };
    const editor = await opened(clock);
    editor.select(["views/v/appearances/pod"]);
    for (const x of [10, 20, 30]) {
      clock.now += 2000;
      const outcome = await editor.edit([{ op: "set", path: "views/v/appearances/pod/at", value: { source: `[${x}, 0]` } }], {
        origin: "canvas",
        group: "drag:pod:1",
      });
      expect(outcome.applied).toBe(true);
    }
    expect(editor.getState().plan?.views[0]?.appearances[0]?.properties["at"]).toEqual([30, 0]);
    await editor.edit([{ op: "set", path: "model/entities/pod/title", value: { text: "Web" } }], {
      origin: "inspector",
      selectionAfter: ["model/entities/pod"],
    });
    expect(editor.getState().selection).toEqual(["model/entities/pod"]);
    await editor.undo();
    expect(editor.getState().selection).toEqual(["views/v/appearances/pod"]);
    await editor.undo();
    expect(editor.getState().source).toBe(source);
    expect(editor.getState().plan?.views[0]?.appearances[0]?.properties["at"]).toEqual([0, 0]);
    await editor.redo();
    await editor.redo();
    expect(editor.getState().selection).toEqual(["model/entities/pod"]);
    expect(editor.getState().plan?.model.entities[0]?.title).toBe("Web");
  });

  test("refuses an edit by path while the text does not parse, and keeps the last plan", async () => {
    const editor = await opened({ now: 0 });
    const plan = editor.getState().plan;
    await editor.type([{ start: source.length, end: source.length, text: "half" }]);
    const outcome = await editor.edit([{ op: "remove", path: "model/entities/pod" }], { origin: "canvas" });
    expect(outcome).toEqual({
      applied: false,
      message: "The document does not parse, so nothing can be found by its path. Correct the text first.",
    });
    expect(editor.getState().plan).toBe(plan);
    expect(editor.getState().diagnostics[0]?.severity).toBe("error");
  });

  test("with keepValid, refuses an edit that adds an error, with the compiler's message, leaving no trace", async () => {
    const editor = await opened({ now: 0 });
    const told: string[] = [];
    editor.onSplices((splices) => told.push(...splices.map((splice) => splice.text)));
    const before = editor.getState();
    // Removing the only entity leaves its list with no value, an error the document did not have.
    const outcome = await editor.edit([{ op: "remove", path: "model/entities/pod" }], { origin: "canvas", keepValid: true });
    expect(outcome.applied).toBe(false);
    expect(!outcome.applied && outcome.message).toMatch(/^`entities` has no value\./);
    expect(editor.getState()).toBe(before);
    expect(editor.getState().canUndo).toBe(false);
    expect(told).toEqual([]);
    // The session holds the text before the edit: the next edit applies to it.
    const next = await editor.edit([{ op: "set", path: "document/title", value: { text: "z" } }], { origin: "inspector", keepValid: true });
    expect(next.applied).toBe(true);
    expect(editor.getState().source).toBe(source.replace("title: y", "title: z"));
    // Without keepValid the same edit is applied, error and all.
    const broken = await editor.edit([{ op: "remove", path: "model/entities/pod" }], { origin: "canvas" });
    expect(broken.applied).toBe(true);
    expect(editor.getState().diagnostics.some((each) => each.severity === "error")).toBe(true);
  });

  test("takes in the file on disk as one entry, and tells the code editor every change", async () => {
    const editor = await opened({ now: 0 });
    const seen: string[] = [];
    editor.onSplices((splices, origin) => seen.push(`${origin}:${splices.map((s) => s.text).join("|")}`));
    const states: unknown[] = [];
    editor.subscribe(() => states.push(editor.getState()));
    const onDisk = source.replace("title: y", "title: Camadas 🧅");
    await editor.takeFromDisk(onDisk);
    expect(editor.getState().source).toBe(onDisk);
    expect(editor.getState().plan?.document.title).toBe("Camadas 🧅");
    await editor.undo();
    expect(editor.getState().source).toBe(source);
    expect(seen).toEqual(["disk:Camadas 🧅", "disk:y"]);
    // A new state object for every change, the same one between them.
    expect(new Set(states).size).toBe(states.length);
    expect(editor.getState()).toBe(editor.getState());
  });

  test("finds where a path is written and which path holds a place", async () => {
    const editor = await opened({ now: 0 });
    const located = await editor.locate("model/entities/pod");
    expect(source.slice(located.start?.index, located.end?.index)).toBe("{id: pod, title: Pod}");
    expect((await editor.pathAt(source.indexOf("Pod"))).path).toBe("model/entities/pod/title");
    const pod = (await editor.describe("model/entities/pod")).description;
    expect(pod?.keys.find((key) => key.name === "title")?.value).toBe("Pod");
  });
});

describe("difference", () => {
  test("gives the one splice between two texts, never inside an emoji", async () => {
    const { difference } = await import("../src/index.ts");
    expect(difference("title: Old\n", "title: New\n")).toEqual({ start: 7, end: 10, text: "New" });
    expect(difference("same", "same")).toBeNull();
    // Two emoji that share their first unit of UTF-16: the splice takes the whole pair.
    expect(difference("a🧅b", "a🧄b")).toEqual({ start: 1, end: 3, text: "🧄" });
    for (const [before, after] of [["", "x"], ["abc", ""], ["aaa", "aa"], ["🧅🧅", "🧅"]] as const) {
      const splice = difference(before, after);
      if (!splice) throw new Error("a splice is expected");
      expect(before.slice(0, splice.start) + splice.text + before.slice(splice.end)).toBe(after);
    }
  });
});
