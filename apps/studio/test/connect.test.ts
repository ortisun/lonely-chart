// Connect two boxes, on the plans the compiler gives: a new relation and its connector, or a
// relation of the model that the view does not draw yet, revealed at the end of the scene.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Connection, connectable, connection, targetsOf } from "../src/connect.ts";

const repository = resolve(import.meta.dirname, "../../..");
const WIRE = readFileSync(resolve(repository, "tests/fixtures/valid/02-comments-and-layout/document.lcl"), "utf8");
const LONE = [
  "lcl: 1.0",
  "document: {id: l, title: L, language: en}",
  "model:",
  "  entities:",
  "    - {id: pod, title: Pod}",
  "    - {id: node, title: Node}",
  "views:",
  "  - id: v",
  "    kind: canvas",
  "    size: [1920, 1080]",
  "    appearances:",
  "      - {entity: pod, shape: rectangle, at: [100, 100], size: [200, 100]}",
  "      - {entity: node, shape: rectangle, at: [600, 100], size: [200, 100]}",
  "      - {id: note, shape: text, at: [100, 400], size: [200, 60], text: A note}",
  "stories:",
  "  - id: main",
  "    audience: anyone",
  "    objectives:",
  "      - {id: see, statement: See the pod.}",
  "    scenes:",
  "      - id: only",
  "        view: v",
  "        covers: [see]",
  "        actions:",
  "          - reveal: [pod, node, note]",
  "",
].join("\n");

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

function applied(source: string, made: Connection): { text: string; errors: string[] } {
  compiler.open(source);
  const answer = compiler.apply({ operations: [...made.operations], acceptUnparsed: false });
  if (!answer.applied) throw new Error(answer.refused?.message);
  return { text: compiler.source(), errors: answer.applied.diagnostics.filter((each) => each.severity === "error").map((each) => each.message) };
}

describe("a connection", () => {
  test("makes a relation and its connector, revealed, in a model that had no relations", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    const made = connection(plan, "v", "pod", "node", { story: "main", scene: "only" }) as Connection;
    expect(made.relation).toBe("pod-to-node");
    expect(made.titles).toEqual(["Pod", "Node"]);
    const { text, errors } = applied(LONE, made);
    expect(errors).toEqual([]);
    expect(text).toContain("{id: pod-to-node, from: pod, to: node}");
    expect(text).toContain("      - {relation: pod-to-node, connector: straight}\n");
    expect(text).toContain("          - reveal: pod-to-node\n");
  });

  test("draws a relation the model has and the view does not draw yet", () => {
    const plan = compiler.compile(WIRE).plan as Plan;
    const bare = { ...plan, views: plan.views.map((view) => ({ ...view, appearances: view.appearances.filter((each) => !each.relation) })) };
    const made = connection(bare, "wire", "sender", "receiver") as Connection;
    expect(made).toMatchObject({ relation: "sends-to", made: false });
    expect(made.operations).toHaveLength(1);
    // Drawn already: a second relation, named freshly.
    expect((connection(plan, "wire", "sender", "receiver") as Connection).relation).toBe("sender-to-receiver");
  });

  test("joins two things of the model, never a box with none, a connector or itself", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    expect(connectable(plan, "v", "v/note")).toMatchObject({ refused: "This box shows no thing of the model, so there is nothing to join. Give it an entity in the code." });
    expect(connection(plan, "v", "pod", "pod")).toMatchObject({ refused: "A box is not connected to itself. Drop on another box." });
    expect(targetsOf(plan, "v", "pod", ["pod", "node", "v/note"]).map((each) => each.title)).toEqual(["Node"]);
    const wire = compiler.compile(WIRE).plan as Plan;
    expect(connectable(wire, "wire", "sends-to")).toMatchObject({ refused: "A connector joins two boxes; connect the boxes themselves." });
  });
});
