// Connect two boxes, on the plans the compiler gives: a new relation and its connector, or a
// relation of the model that the view does not draw yet, revealed at the end of the scene.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Connection, connectable, connection, spokenConnection, targetsOf } from "../src/connect.ts";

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
    expect(text).toContain("      - {relation: pod-to-node, connector: elbow}\n");
    expect(text).toContain("          - reveal: pod-to-node\n");
  });

  test("fixes its end to a side of the second box when dropped on the middle of one", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    const made = connection(plan, "v", "pod", "node", undefined, "left") as Connection;
    expect(made.toSide).toBe("left");
    const { text, errors } = applied(LONE, made);
    expect(errors).toEqual([]);
    expect(text).toContain("{relation: pod-to-node, connector: elbow, to-side: left}");
    expect(spokenConnection(made)).toBe("Connected Pod to Node at the middle of its left side.");
    expect(spokenConnection({ ...made, toSide: null, made: false })).toBe("Connected Pod to Node, drawing pod-to-node.");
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

  test("joins two boxes, never a connector or a box with itself", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    expect(connection(plan, "v", "pod", "pod")).toMatchObject({ refused: "A box is not connected to itself. Drop on another box." });
    expect(targetsOf(plan, "v", "pod", ["pod", "node", "v/note"]).map((each) => each.title)).toEqual(["Node", "A note"]);
    const wire = compiler.compile(WIRE).plan as Plan;
    expect(connectable(wire, "wire", "sends-to")).toMatchObject({ refused: "A connector joins two boxes; connect the boxes themselves." });
  });

  test("gives a box with no thing of the model a thing of its name as it connects it", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    expect(connectable(plan, "v", "v/note")).toMatchObject({ entity: "note", title: "A note", promote: "views/v/appearances/note" });
    const made = connection(plan, "v", "pod", "v/note", { story: "main", scene: "only" }) as Connection;
    const { text, errors } = applied(LONE, made);
    expect(errors).toEqual([]);
    expect(text).toContain("{id: note, title: A note}");
    expect(text).toContain("{shape: text, at: [100, 400], size: [200, 60], text: A note, entity: note}");
    expect(text).toContain("{id: pod-to-note, from: pod, to: note}");
    // The reveal that named the box names its thing now, by the same word.
    expect(text).toContain("- reveal: [pod, node, note]");
  });

  test("keeps a drawing of an asset without words as it gives it a thing, in XML too", () => {
    const placed = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">',
      '  <document id="p" title="P" language="en"/>',
      "  <imports>",
      '    <import assets="lonely-chart/shapes" version="0.1.0"/>',
      "  </imports>",
      "  <views>",
      '    <canvas id="v" size="1920, 1080">',
      "      <appearances>",
      '        <appearance id="rectangle" asset="shapes.rectangle" at="100, 100" size="120, 80"/>',
      '        <appearance id="square-2" asset="shapes.rectangle" at="600, 100" size="120, 80"/>',
      "      </appearances>",
      "    </canvas>",
      "  </views>",
      "  <stories>",
      '    <story id="main" title="P">',
      "      <scenes>",
      '        <scene id="one" title="One" view="v">',
      "          <actions>",
      '            <reveal target="rectangle square-2"/>',
      "          </actions>",
      "        </scene>",
      "      </scenes>",
      "    </story>",
      "  </stories>",
      "</lcl>",
      "",
    ].join("\n");
    const plan = compiler.compile(placed).plan as Plan;
    const made = connection(plan, "v", "v/rectangle", "v/square-2", { story: "main", scene: "one" }) as Connection;
    expect(made.titles).toEqual(["Rectangle", "Square 2"]);
    const { text, errors } = applied(placed, made);
    expect(errors).toEqual([]);
    expect(text).toContain('<entity id="rectangle" title="Rectangle"/>');
    expect(text).toContain('<appearance entity="rectangle" asset="shapes.rectangle" at="100, 100" size="120, 80" text=""/>');
    expect(text).toContain('<appearance relation="rectangle-to-square-2" connector="elbow"/>');
  });
});
