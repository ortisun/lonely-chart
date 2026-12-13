// Duplicate, copy and paste, on the plans the compiler gives: the copy's text, the fresh
// names, and a paste the compiler applies with no problem.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Clip, type Copyable, PASTE_OFFSET, copyables, freshName, pasteOperations, spokenClip, takenNames } from "../src/clipboard.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const BLOCK = [
  "lcl: 1.0",
  "document: {id: d, title: D, language: en}",
  "model:",
  "  entities:",
  "    - {id: pod, title: Pod}",
  "views:",
  "  - id: v",
  "    kind: canvas",
  "    size: [1920, 1080]",
  "    appearances:",
  "      - entity: pod",
  "        shape: rectangle",
  "        at: [100, 100]",
  "        size: [200, 100]",
  "        text: Pod",
  "",
].join("\n");

let compiler: Compiler;
let osi: Plan;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  osi = compiler.compile(OSI).plan as Plan;
});

/** The clip a copy makes of `paths`, read from the source as the studio reads it. */
function clipOf(source: string, found: readonly Copyable[]): Clip {
  const textOf = (path: string) => {
    const located = compiler.locate(path);
    return located.text ?? source.slice(located.start?.index ?? 0, located.end?.index ?? 0);
  };
  return {
    items: found.map((each) => ({
      name: each.name,
      title: each.title,
      at: each.at,
      text: textOf(each.path),
      ...(each.entity ? { entity: { id: each.entity.id, text: textOf(each.entity.path) } } : {}),
    })),
  };
}

describe("a copy", () => {
  test("keeps the text of a block item, without the indentation of its place", async () => {
    const { itemText } = await import("../src/clipboard.ts");
    expect(itemText("entity: pod\n        at: [0, 0]\n          # deeper")).toBe("entity: pod\nat: [0, 0]\n  # deeper");
    expect(itemText("{entity: pod}")).toBe("{entity: pod}");
  });

  test("takes the boxes selected, never a connector or a group alone", () => {
    expect(copyables(osi, "stack", ["transport", "transport"])).toEqual([
      { path: "views/stack/appearances/transport", name: "transport", title: "Transport", at: [760, 490], entity: { id: "transport", path: "model/entities/transport" } },
    ]);
    expect(copyables(osi, "hosts", ["hosts/sender-stack"])).toMatchObject({ refused: "A group stands around its members. Copy the members." });
  });

  test("names the copy freshly", () => {
    expect(freshName(new Set(["transport"]), "transport")).toBe("transport-2");
    expect(freshName(new Set(["transport", "transport-2", "transport-3"]), "transport-2")).toBe("transport-4");
    expect(takenNames(osi).has("stack")).toBe(true);
    expect(spokenClip("Duplicated", ["Transport", "Session"], ["transport-2", "session-2"])).toBe("Duplicated Transport and Session as transport-2 and session-2.");
  });
});

describe("a paste", () => {
  test("into the view that shows the entity, makes a new entity like it; the document stays valid", () => {
    compiler.open(OSI);
    const clip = clipOf(OSI, copyables(osi, "stack", ["transport"]) as Copyable[]);
    expect(clip.items[0]?.text).toBe("{entity: transport, shape: rectangle, at: [760, 490], size: [400, 100], text: 4 Transport}");
    const scene = { story: osi.stories[0]?.id ?? "", scene: osi.stories[0]?.scenes[0]?.id ?? "" };
    const paste = pasteOperations(osi, "stack", clip, PASTE_OFFSET, { scene });
    if ("refused" in paste) throw new Error(paste.refused);
    expect(paste.names).toEqual(["transport-2"]);
    expect(paste.operations.at(-1)).toEqual({ op: "add", path: `stories/${scene.story}/scenes/${scene.scene}/actions`, value: { source: "reveal: transport-2" } });
    const answer = compiler.apply({ operations: [...paste.operations], acceptUnparsed: false });
    // An eighth thing revealed in the first scene passes the limit of seven: a warning, not an error.
    expect(answer.applied?.diagnostics.map((each) => `${each.severity} ${each.code}`)).toEqual(["warning LCL-D004"]);
    expect(compiler.source()).toContain('<entity id="transport-2" title="Transport">\n        <description>Delivery from one program to another</description>\n      </entity>');
    expect(compiler.source()).toContain('<appearance entity="transport-2" shape="rectangle" at="780, 510" size="400, 100" text="4 Transport"/>');
  });

  test("into a view that does not show the entity, shows the same entity; a duplicate always makes a new one", () => {
    const plan = compiler.compile(BLOCK).plan as Plan;
    compiler.open(BLOCK);
    const clip = clipOf(BLOCK, copyables(plan, "v", ["pod"]) as Copyable[]);
    const others = { ...plan, views: plan.views.map((view) => ({ ...view, appearances: [] })) };
    const reused = pasteOperations(others, "v", clip, PASTE_OFFSET);
    if ("refused" in reused) throw new Error(reused.refused);
    expect(reused.names).toEqual(["pod"]);
    expect(reused.operations.some((each) => "path" in each && each.path === "model/entities")).toBe(false);
    const duplicated = pasteOperations(others, "v", clip, PASTE_OFFSET, { newEntities: true });
    if ("refused" in duplicated) throw new Error(duplicated.refused);
    expect(duplicated.names).toEqual(["pod-2"]);
  });

  test("copies an item written as a block", () => {
    compiler.open(BLOCK);
    const plan = compiler.compile(BLOCK).plan as Plan;
    const clip = clipOf(BLOCK, copyables(plan, "v", ["pod"]) as Copyable[]);
    const paste = pasteOperations(plan, "v", clip, PASTE_OFFSET);
    if ("refused" in paste) throw new Error(paste.refused);
    const answer = compiler.apply({ operations: [...paste.operations], acceptUnparsed: false });
    expect(answer.applied?.diagnostics).toEqual([]);
    expect(compiler.source()).toContain("    - {id: pod-2, title: Pod}\n");
    expect(compiler.source()).toContain("      - entity: pod-2\n        shape: rectangle\n        at: [120, 120]\n        size: [200, 100]\n        text: Pod\n");
  });

  test("renames the entity's own id, never a nested one", async () => {
    const { renamedItem } = await import("../src/clipboard.ts");
    expect(renamedItem("{id: pod, title: Pod}", "pod", "pod-2")).toBe("{id: pod-2, title: Pod}");
    expect(renamedItem("id: pod\ntitle: Pod\nparts: [{id: pod-a}]", "pod", "pod-2")).toBe("id: pod-2\ntitle: Pod\nparts: [{id: pod-a}]");
    expect(renamedItem("{title: Pod}", "pod", "pod-2")).toBeNull();
  });

  test("refuses a view drawn from its source", () => {
    const order = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");
    const texts = { "diagrams/order.mmd": readFileSync(resolve(order, "diagrams/order.mmd"), "utf8") };
    const plan = compiler.compile(readFileSync(resolve(order, "document.lcl.xml"), "utf8"), Object.keys(texts), texts).plan as Plan;
    expect(pasteOperations(plan, "order", { items: [] }, PASTE_OFFSET)).toEqual({ refused: "A view of kind mermaid draws its parts from its source. Paste into a canvas view." });
  });
});
