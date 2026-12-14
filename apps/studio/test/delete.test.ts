// What Delete removes, on the plans the compiler gives for fixture 2 and the OSI Model: the
// appearances selected and the connectors that join them, never the document's coherence.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Deletion, comparePaths, deletion, spokenDeletion } from "../src/delete.ts";

const repository = resolve(import.meta.dirname, "../../..");
const WIRE = readFileSync(resolve(repository, "tests/fixtures/valid/02-comments-and-layout/document.lcl"), "utf8");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");

let compiler: Compiler;
let wire: Plan;
let osi: Plan;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  wire = compiler.compile(WIRE).plan as Plan;
  osi = compiler.compile(OSI).plan as Plan;
});

describe("what Delete removes", () => {
  test("is the appearance, with the connectors of its view that join it, and the actions that named them", () => {
    const done = deletion(wire, "wire", ["receiver"]) as Deletion;
    // Fixture 2 reveals the receiver and the connector in its scene: no view draws them after
    // the removal, so the two reveals go too, the last first.
    expect(done.operations).toEqual([
      { op: "remove", path: "views/wire/appearances/receiver" },
      { op: "remove", path: "views/wire/appearances/sends-to" },
      { op: "remove", path: "stories/main/scenes/only-scene/actions/#3" },
      { op: "remove", path: "stories/main/scenes/only-scene/actions/#2" },
    ]);
    expect(spokenDeletion(done)).toBe("Deleted Receiver and its connector. 2 actions no longer name them.");
    // A connector alone, and the two ends of one connector, which goes once.
    expect((deletion(wire, "wire", ["sends-to"]) as Deletion).operations[0]).toEqual({ op: "remove", path: "views/wire/appearances/sends-to" });
    const both = deletion(wire, "wire", ["sender", "receiver"]) as Deletion;
    expect(both.operations.filter((each) => each.op === "remove" && each.path.startsWith("views/"))).toHaveLength(3);
    expect(spokenDeletion(both)).toBe("Deleted Sender → network and Receiver and its connector. 3 actions no longer name them.");
  });

  test("keeps the entity of a box in the model, and leaves a document with no problem", () => {
    compiler.open(WIRE);
    const answer = compiler.apply({ operations: [...(deletion(wire, "wire", ["sender"]) as Deletion).operations], acceptUnparsed: false });
    expect(answer.applied?.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
    expect(compiler.source()).toContain("- id: sender");
    expect(compiler.source()).not.toContain("- reveal: sender");
  });

  test("takes a member out of its group and out of the actions that name it, which keep their other targets", () => {
    compiler.open(OSI);
    const done = deletion(osi, "hosts", ["application"]) as Deletion;
    const answer = compiler.apply({ operations: [...done.operations], acceptUnparsed: false });
    expect(answer.applied?.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
    expect(done.operations.some((each) => each.op === "set" && each.path.endsWith("/members"))).toBe(true);
  });

  test("removes the drawing of an asset, named by its own name only, with the reveal that named it", () => {
    const placed = [
      "lcl: 1.0",
      "document: {id: placed, title: Placed, language: en}",
      "views:",
      "  - id: v",
      "    kind: canvas",
      "    appearances:",
      "      - {id: mark, shape: rectangle, at: [100, 100], size: [200, 100]}",
      "      - {id: other, shape: rectangle, at: [400, 100], size: [200, 100]}",
      "stories:",
      "  - id: main",
      "    scenes:",
      "      - id: one",
      "        view: v",
      "        actions:",
      "          - reveal: [mark, other]",
      "          - reveal: mark",
      "",
    ].join("\n");
    const plan = compiler.compile(placed).plan as Plan;
    const done = deletion(plan, "v", ["v/mark"]) as Deletion;
    expect(done.operations).toEqual([
      { op: "remove", path: "views/v/appearances/mark" },
      { op: "remove", path: "stories/main/scenes/one/actions/#2" },
      { op: "set", path: "stories/main/scenes/one/actions/#1/reveal/target", value: { source: "[other]" } },
    ]);
    compiler.open(placed);
    expect(compiler.apply({ operations: [...done.operations], acceptUnparsed: false }).applied?.diagnostics).toEqual([]);
    expect(compiler.source()).toContain("- reveal: [other]");
    expect(spokenDeletion(done)).toBe("Deleted mark. 2 actions no longer name it.");
  });

  test("orders the paths of a list by the number of each item", () => {
    expect(comparePaths("s/actions/#9", "s/actions/#10")).toBeLessThan(0);
    expect(comparePaths("s/actions/#3/together/actions/#1", "s/actions/#3")).toBeGreaterThan(0);
  });

  test("refuses a part of a Mermaid view, which its source draws", async () => {
    const order = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");
    const texts = { "diagrams/order.mmd": readFileSync(resolve(order, "diagrams/order.mmd"), "utf8") };
    const plan = compiler.compile(readFileSync(resolve(order, "document.lcl.xml"), "utf8"), Object.keys(texts), texts).plan as Plan;
    expect(deletion(plan, "order", ["cart"])).toMatchObject({ refused: "A view of kind mermaid draws its parts from its source. Change the source to delete them." });
  });
});
