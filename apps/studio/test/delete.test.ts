// What Delete removes, on the plans the compiler gives for fixture 2 and the OSI Model: the
// appearances selected and the connectors that join them, never the document's coherence.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Deletion, deletion, spokenDeletion } from "../src/delete.ts";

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
  test("is the appearance, with the connectors of its view that join it", () => {
    const done = deletion(wire, "wire", ["receiver"]) as Deletion;
    expect(done.operations).toEqual([
      { op: "remove", path: "views/wire/appearances/receiver" },
      { op: "remove", path: "views/wire/appearances/sends-to" },
    ]);
    expect(spokenDeletion(done)).toBe("Deleted Receiver and its connector.");
    // A connector alone, and the two ends of one connector, which goes once.
    expect((deletion(wire, "wire", ["sends-to"]) as Deletion).operations).toEqual([{ op: "remove", path: "views/wire/appearances/sends-to" }]);
    const both = deletion(wire, "wire", ["sender", "receiver"]) as Deletion;
    expect(both.operations).toHaveLength(3);
    expect(spokenDeletion(both)).toBe("Deleted Sender → network and Receiver and its connector.");
  });

  test("keeps the entity of a box, so an action that reveals it stays valid, and lets the compiler refuse what breaks", () => {
    // Fixture 2 reveals the sender in its scene; the entity stays in the model, so the action
    // still names something, and the document has no problem.
    compiler.open(WIRE);
    const answer = compiler.apply({ operations: [...(deletion(wire, "wire", ["sender"]) as Deletion).operations], acceptUnparsed: false });
    expect(answer.applied?.diagnostics).toEqual([]);
    expect(compiler.source()).toContain("- id: sender");
    // A member of a group cannot go while the group names it: the compiler gives the error
    // that the studio's keepValid turns into a refusal.
    compiler.open(OSI);
    const member = compiler.apply({ operations: [...(deletion(osi, "hosts", ["application"]) as Deletion).operations], acceptUnparsed: false });
    expect(member.applied?.diagnostics.find((each) => each.severity === "error")?.message).toMatch(/application/);
  });

  test("refuses a part of a Mermaid view, which its source draws", async () => {
    const order = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");
    const texts = { "diagrams/order.mmd": readFileSync(resolve(order, "diagrams/order.mmd"), "utf8") };
    const plan = compiler.compile(readFileSync(resolve(order, "document.lcl.xml"), "utf8"), Object.keys(texts), texts).plan as Plan;
    expect(deletion(plan, "order", ["cart"])).toMatchObject({ refused: "A view of kind mermaid draws its parts from its source. Change the source to delete them." });
  });
});
