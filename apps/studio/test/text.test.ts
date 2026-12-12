// The words of a box, on the plans the compiler gives: which value an edit changes, and the
// text it writes, quoted when YAML needs it.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type EditableText, editableText, spokenText, textOperations } from "../src/text.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const TITLED = [
  "lcl: 1.0",
  "document: {id: t, title: T, language: en}",
  "model:",
  "  entities:",
  "    - {id: pod, title: Pod}",
  "    - {id: node, title: Node}",
  "  relations:",
  "    - {id: runs-on, from: pod, to: node}",
  "views:",
  "  - id: v",
  "    kind: canvas",
  "    size: [1920, 1080]",
  "    appearances:",
  "      - {entity: pod, shape: rectangle, at: [100, 100], size: [200, 100]}",
  "      - {entity: node, shape: rectangle, at: [600, 100], size: [200, 100], text: The node}",
  "      - {relation: runs-on, connector: straight}",
  "",
].join("\n");

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

function written(source: string, text: EditableText, value: string): string {
  const operations = textOperations(text, value);
  if ("refused" in operations) throw new Error(operations.refused);
  compiler.open(source);
  const answer = compiler.apply({ operations, acceptUnparsed: false });
  expect(answer.applied?.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
  return compiler.source();
}

describe("the text of a box", () => {
  test("is the text the view writes, escaped when XML needs it", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    const transport = editableText(plan, "stack", "transport") as EditableText;
    expect(transport).toMatchObject({ path: "views/stack/appearances/transport/text", value: "4 Transport", scope: "view", title: "Transport" });
    expect(written(OSI, transport, "  4 Transport: end to end  ")).toContain('text="4 Transport: end to end"/>');
    expect(written(OSI, transport, "4 <Transport> & more")).toContain('text="4 &lt;Transport> &amp; more"/>');
    expect(spokenText(transport, "4 Transport: end to end")).toBe("Changed the text of Transport to 4 Transport: end to end.");
    expect(textOperations(transport, "4 Transport")).toEqual([]);
  });

  test("is the title of the entity when the view writes none, changed in every view", () => {
    const plan = compiler.compile(TITLED).plan as Plan;
    const pod = editableText(plan, "v", "pod") as EditableText;
    expect(pod).toMatchObject({ path: "model/entities/pod/title", value: "Pod", scope: "everywhere", removable: false });
    expect(written(TITLED, pod, "Pod # one")).toContain('{id: pod, title: "Pod # one"}');
    expect(spokenText(pod, "Web pod")).toBe("Renamed Pod to Web pod in every view.");
    expect(textOperations(pod, " ")).toEqual({ refused: "A thing of the model keeps a title. Type one, or press Escape." });
    // A text the view writes over an entity may go: the box then shows the title.
    const node = editableText(plan, "v", "node") as EditableText;
    expect(textOperations(node, "")).toEqual([{ op: "remove", path: "views/v/appearances/node/text" }]);
  });

  test("of a connector is the label of its relation", () => {
    const plan = compiler.compile(TITLED).plan as Plan;
    const runs = editableText(plan, "v", "runs-on") as EditableText;
    expect(runs).toMatchObject({ path: "model/relations/runs-on/label", value: "", scope: "relation" });
    expect(written(TITLED, runs, "runs on")).toContain("{id: runs-on, from: pod, to: node, label: runs on}");
  });

  test("is refused for a group and a view drawn from its source", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    expect(editableText(plan, "hosts", "hosts/sender-stack")).toMatchObject({ refused: "A group has no words of its own. Change the text of its members." });
  });
});
