// The author's library and a box replaced in place (design 12), on the plans the compiler
// gives: an entry kept from fixture 60, read back from a storage, placed in the same document
// and in others, with its entity added, its set imported and its alias rewritten; and a box
// replaced by a drawing and turned back, its connector kept.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { OfferedSet, Operation, Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Clip, type Copyable, copyables } from "../src/clipboard.ts";
import { LIBRARY_KEY, LIBRARY_LIMIT, type LibraryEntry, keepable, libraryEntry, libraryPlacement, listedTitles, readLibrary, realiased, searchLibrary, sketchBounds, writeLibrary } from "../src/library.ts";
import { canReplace, padShape, replacement, shapeChange } from "../src/replace.ts";

const repository = resolve(import.meta.dirname, "../../..");
const PLACED = readFileSync(resolve(repository, "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml"), "utf8");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const BARE = "lcl: 1.0\ndocument: {id: bare, title: Bare}\nmodel: {}\nviews:\n  - id: board\n    kind: canvas\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - wait: 1s\n";
const ALIASED = PLACED.replace('<import assets="lonely-chart/infrastructure" version="0.1.0"/>', '<import assets="lonely-chart/infrastructure" version="0.1.0" as="infra"/>').replaceAll('asset="infrastructure.', 'asset="infra.');

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

/** The plan of a document, and the sets the drawer offers for it. */
function opened(source: string): { plan: Plan; sets: OfferedSet[] } {
  compiler.open(source);
  return { plan: compiler.compile(source).plan as Plan, sets: compiler.assetSets().sets };
}

/** The clip a copy makes of the keys `keys` of `view`, read from the source as the studio reads it. */
function clipOf(source: string, plan: Plan, view: string, keys: readonly string[]): Clip {
  compiler.open(source);
  const textOf = (path: string) => {
    const located = compiler.locate(path);
    return located.text ?? source.slice(located.start?.index ?? 0, located.end?.index ?? 0);
  };
  return {
    items: (copyables(plan, view, keys) as Copyable[]).map((each) => ({
      name: each.name,
      title: each.title,
      at: each.at,
      text: textOf(each.path),
      ...(each.entity ? { entity: { id: each.entity.id, text: textOf(each.entity.path) } } : {}),
    })),
  };
}

/** Apply operations to a document and give its text and the codes of its diagnostics. */
function applied(source: string, operations: readonly Operation[]): { text: string; codes: string[] } {
  compiler.open(source);
  const answer = compiler.apply({ operations: [...operations], acceptUnparsed: false });
  if (answer.refused) throw new Error(answer.refused.message);
  const text = compiler.source();
  return { text, codes: compiler.compile(text).diagnostics.filter((each) => each.severity === "error").map((each) => each.code) };
}

/** A storage in memory, as the browser's local storage. */
function memory(): Storage & { readonly kept: Map<string, string> } {
  const kept = new Map<string, string>();
  return { kept, getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) } as never;
}

/** The entry that keeps the server and the lock of fixture 60. */
function serverAndLock(): LibraryEntry {
  const { plan, sets } = opened(PLACED);
  const kept = keepable(plan, "request", ["server", "asks", "request/lock"]);
  return libraryEntry(plan, "request", clipOf(PLACED, plan, "request", kept.keys), sets, "entry-1", "2026-12-15T10:00:00.000Z");
}

describe("an entry of the library", () => {
  test("keeps the boxes of the selection, never a connector, with their words, sets and sketch", () => {
    const { plan } = opened(PLACED);
    expect(keepable(plan, "request", ["server", "asks", "request/lock"])).toEqual({ keys: ["server", "request/lock"], left: 1 });
    const entry = serverAndLock();
    expect(entry.title).toBe("Server and lock");
    expect(entry.sets).toEqual([{ alias: "infrastructure", name: "lonely-chart/infrastructure" }]);
    expect(entry.sketch).toEqual([
      { x: 680, y: 110, width: 120, height: 140, shape: "asset" },
      { x: 450, y: 40, width: 60, height: 70, shape: "asset" },
    ]);
    expect(sketchBounds(entry.sketch)).toEqual({ x: 450, y: 40, width: 350, height: 210 });
    expect(entry.clip.items.map((item) => item.entity?.text ?? "")).toEqual(['{id: server, title: Server}', ""]);
  });

  test("names a list of titles in words", () => {
    expect(listedTitles(["Transport"])).toBe("Transport");
    expect(listedTitles(["Transport", "Session"])).toBe("Transport and Session");
    expect(listedTitles(["Transport", "Session", "Network"])).toBe("Transport, Session and Network");
    expect(listedTitles(["Transport", "Session", "Network", "Link"])).toBe("Transport, Session and 2 more");
  });

  test("is kept in the storage, newest first, at most fifty, and an entry that cannot be read is left out", () => {
    const storage = memory();
    expect(readLibrary(storage)).toEqual([]);
    const entry = serverAndLock();
    expect(writeLibrary(storage, [entry])).toBe(true);
    expect(readLibrary(storage)).toEqual([entry]);
    storage.setItem(LIBRARY_KEY, JSON.stringify([{ id: "broken" }, entry]));
    expect(readLibrary(storage).map((each) => each.id)).toEqual(["entry-1"]);
    storage.setItem(LIBRARY_KEY, "not json");
    expect(readLibrary(storage)).toEqual([]);
    writeLibrary(storage, Array.from({ length: LIBRARY_LIMIT + 5 }, (_, index) => ({ ...entry, id: `entry-${index}` })));
    expect(readLibrary(storage)).toHaveLength(LIBRARY_LIMIT);
    const full = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
    expect(writeLibrary(full, [entry])).toBe(false);
    expect(writeLibrary(null, [entry])).toBe(false);
  });

  test("is found by the words of its title", () => {
    const entry = serverAndLock();
    expect(searchLibrary([entry], "")).toEqual([entry]);
    expect(searchLibrary([entry], "SERV lo")).toEqual([entry]);
    expect(searchLibrary([entry], "database")).toEqual([]);
  });
});

describe("a placed entry", () => {
  test("in the document it came from, takes fresh names and stays valid", () => {
    const { plan, sets } = opened(PLACED);
    const made = libraryPlacement(plan, serverAndLock(), sets, [480, 300], { view: "request", scene: { story: "main", scene: "ask" }, importsWritten: true, entitiesWritten: true });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.names).toEqual(["server-2", "lock-2"]);
    expect(made.done).toBe("Placed Server and lock as server-2 and lock-2.");
    const { text, codes } = applied(PLACED, made.operations);
    expect(codes).toEqual([]);
    // The middle of the two boxes, at 625, 145, lands on 480, 300: each moves by -145, 155.
    expect(text).toContain('<appearance entity="server-2" asset="infrastructure.server" at="535, 265" size="120, 140" text="Server"/>');
    expect(text).toContain('<appearance id="lock-2" asset="infrastructure.lock" at="305, 195" size="60, 70" stroke="accent"/>');
    expect(text).toContain("<reveal target=\"server-2 lock-2\"/>");
  });

  test("in a bare document, adds the entity and the import, keeps the names, and lands in the free middle", () => {
    const { plan, sets } = opened(BARE);
    const made = libraryPlacement(plan, serverAndLock(), sets, null, { view: "board", scene: { story: "main", scene: "one" }, importsWritten: false, entitiesWritten: false });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.names).toEqual(["server", "lock"]);
    expect(made.done).toBe("Placed Server and lock as server and lock, and imported lonely-chart/infrastructure.");
    const { text, codes } = applied(BARE, made.operations);
    expect(codes).toEqual([]);
    expect(text).toContain("imports: [{assets: lonely-chart/infrastructure, version: 0.1.0}]");
    expect(text).toContain("{id: server, title: Server}");
    // The two boxes, 350 by 210, centered in a view of 1920 by 1080: their corner at 785, 435.
    expect(text).toContain("{entity: server, asset: infrastructure.server, at: [1015, 505], size: [120, 140], text: Server}");
    expect(text).toContain("{id: lock, asset: infrastructure.lock, at: [785, 435], size: [60, 70], stroke: accent}");
  });

  test("writes each asset after the alias the document gives its set", () => {
    expect(realiased("{id: db, asset: shapes.cylinder}", new Map([["shapes", "s"]]))).toBe("{id: db, asset: s.cylinder}");
    expect(realiased('asset: "shapes.cylinder"', new Map([["other", "o"]]))).toBe('asset: "shapes.cylinder"');
    const { plan, sets } = opened(ALIASED);
    expect(sets.find((each) => each.name === "lonely-chart/infrastructure")?.alias).toBe("infra");
    const made = libraryPlacement(plan, serverAndLock(), sets, [480, 300], { view: "request", scene: null, importsWritten: true, entitiesWritten: true });
    if ("refused" in made) throw new Error(made.refused);
    const { text, codes } = applied(ALIASED, made.operations);
    expect(codes).toEqual([]);
    expect(text).toContain('<appearance entity="server-2" asset="infra.server" at="535, 265" size="120, 140" text="Server"/>');
  });

  test("refuses a view drawn from its source and a set the studio does not offer", () => {
    const { plan, sets } = opened(PLACED);
    const entry = serverAndLock();
    expect(libraryPlacement(plan, entry, sets, null, { view: "nowhere", scene: null, importsWritten: true, entitiesWritten: true })).toEqual({ refused: "There is no view on screen to place the entry in." });
    const without = sets.filter((each) => each.name !== "lonely-chart/infrastructure");
    expect(libraryPlacement(plan, entry, without, null, { view: "request", scene: null, importsWritten: true, entitiesWritten: true })).toEqual({ refused: "Server and lock draws from the set lonely-chart/infrastructure, which this studio does not offer." });
  });
});

describe("a box replaced", () => {
  test("by a drawing keeps its name, its words and its connector, around its middle", () => {
    const { plan, sets } = opened(OSI);
    const shapes = sets.find((each) => each.name === "lonely-chart/shapes");
    const cylinder = shapes?.assets.find((each) => each.id === "cylinder");
    if (!shapes || !cylinder) throw new Error("no cylinder");
    expect(canReplace(plan, "stack", "transport")).toBe(true);
    const made = replacement(plan, "stack", "transport", shapes, cylinder, { importsWritten: true });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.done).toBe("Replaced Transport with Cylinder and imported lonely-chart/shapes. Its connections stay.");
    const { text, codes } = applied(OSI, made.operations);
    expect(codes).toEqual([]);
    // Transport, 400 by 100 at 760, 490, has its middle at 960, 540; the cylinder is drawn 100 by 120 around it.
    expect(text).toContain('<appearance entity="transport" asset="shapes.cylinder" at="910, 480" size="100, 120" text="4 Transport"/>');
    expect(text).toContain('<appearance relation="covers-transport"');
  });

  test("turns back into a shape of the language, keeping its size", () => {
    const { plan } = opened(PLACED);
    const made = shapeChange(plan, "request", "server", "diamond");
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations).toEqual([
      { op: "set", path: "views/request/appearances/server/shape", value: { written: "diamond" } },
      { op: "remove", path: "views/request/appearances/server/asset" },
    ]);
    const { text, codes } = applied(PLACED, made.operations);
    expect(codes).toEqual([]);
    expect(text).toContain('<appearance entity="server" shape="diamond" at="680, 110" size="120, 140" text="Server"/>');
    expect(text).toContain('<appearance relation="asks"/>');
  });

  test("refuses a connector, a group, a text and a line", () => {
    const { plan } = opened(PLACED);
    expect(canReplace(plan, "request", "asks")).toBe(false);
    const osi = opened(OSI).plan;
    expect(canReplace(osi, "hosts", "hosts/sender-stack")).toBe(false);
    expect(padShape("asset")).toBe("");
    expect(padShape("diamond")).toBe("diamond");
    expect(padShape("text")).toBeNull();
  });
});
