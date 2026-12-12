// Group and ungroup, on the plans the compiler gives: the group written before its first
// member and revealed, and an ungroup that puts the members where the document named it.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Grouping, type Ungroupable, grouping, mentionsOf, spellingOf, ungroupOperations, ungroupable } from "../src/group.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const PAIR = [
  "lcl: 1.0",
  "document: {id: g, title: G, language: en}",
  "views:",
  "  - id: v",
  "    kind: canvas",
  "    size: [1920, 1080]",
  "    appearances:",
  "      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}",
  "      - {id: b, shape: rectangle, at: [100, 300], size: [200, 100], text: B}",
  "      - {id: c, shape: rectangle, at: [500, 300], size: [200, 100], text: C}",
  "stories:",
  "  - id: main",
  "    audience: anyone",
  "    objectives:",
  "      - {id: see, statement: See the pair.}",
  "    scenes:",
  "      - id: only",
  "        view: v",
  "        covers: [see]",
  "        actions:",
  "          - reveal: [a, b, c]  # the group is named nowhere yet",
  "",
].join("\n");
const SCENE = { story: "main", scene: "only" };

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

/** Apply operations to `source` in the compiler, and give the text and the errors. */
function applied(source: string, operations: Grouping["operations"]): { text: string; errors: string[] } {
  compiler.open(source);
  const answer = compiler.apply({ operations: [...operations], acceptUnparsed: false });
  if (!answer.applied) throw new Error(answer.refused?.message);
  return { text: compiler.source(), errors: answer.applied.diagnostics.filter((each) => each.severity === "error").map((each) => each.message) };
}

/** The ungroup of `key` in `source`, with the paths the compiler gives each mention. */
function ungrouped(source: string, key: string): ReturnType<typeof ungroupOperations> {
  const plan = compiler.compile(source).plan as Plan;
  compiler.open(source);
  const group = ungroupable(plan, plan.stories[0]?.scenes[0]?.view ?? null, key) as Ungroupable;
  return ungroupOperations(group, mentionsOf(source, group.name).map((each) => ({ ...each, path: compiler.pathAt(each.start).path ?? null })), spellingOf(source));
}

describe("a group", () => {
  test("is written before its first member and revealed at the end of the scene", () => {
    const plan = compiler.compile(PAIR).plan as Plan;
    const made = grouping(plan, "v", ["v/c", "v/b", "v/b"], SCENE) as Grouping;
    expect(made.name).toBe("group");
    expect(made.titles).toEqual(["C", "B"]);
    const { text, errors } = applied(PAIR, made.operations);
    expect(errors).toEqual([]);
    expect(text).toContain("      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}\n      - {id: group, members: [c, b], shape: rectangle}\n      - {id: b,");
    expect(text).toContain("          - reveal: group\n");
  });

  test("needs two boxes, never a connector, and takes a free name", () => {
    const plan = compiler.compile(PAIR).plan as Plan;
    expect(grouping(plan, "v", ["v/a"])).toMatchObject({ refused: "Select two boxes or more to group them." });
    const osi = compiler.compile(OSI).plan as Plan;
    expect((grouping(osi, "stack", ["transport", "session"]) as Grouping).name).toBe("group");
    const named = { ...plan, views: plan.views.map((view) => ({ ...view, appearances: [...view.appearances, { ...view.appearances[0], name: "group" }] })) } as Plan;
    expect((grouping(named, "v", ["v/a", "v/b"]) as Grouping).name).toBe("group-2");
  });
});

describe("an ungroup", () => {
  test("removes the group and puts its members where the actions named it", () => {
    const plan = compiler.compile(PAIR).plan as Plan;
    const grouped = applied(PAIR, [
      ...(grouping(plan, "v", ["v/a", "v/b"], SCENE) as Grouping).operations,
      { op: "add", path: "stories/main/scenes/only/actions", value: { source: "spotlight: [c, v/group]" } },
    ]).text;
    const operations = ungrouped(grouped, "v/group");
    if ("refused" in operations) throw new Error(operations.refused);
    const { text, errors } = applied(grouped, operations);
    expect(errors).toEqual([]);
    expect(text).not.toContain("members");
    expect(text).toContain("          - reveal: [a, b]\n          - spotlight: [c, v/a, v/b]\n");
    expect(text).toContain("# the group is named nowhere yet");
  });

  test("refuses a group a move takes as one block, and what is not a group", () => {
    const plan = compiler.compile(PAIR).plan as Plan;
    const grouped = applied(PAIR, [
      ...(grouping(plan, "v", ["v/a", "v/b"], SCENE) as Grouping).operations,
      { op: "add", path: "stories/main/scenes/only/actions", value: { source: "move: {target: group, to: [600, 600]}" } },
    ]).text;
    expect(ungrouped(grouped, "v/group")).toEqual({ refused: "A move of a scene takes this group as one block. Change that move in the code first." });
    // The OSI Model reveals its stacks: an ungroup reveals their layers instead.
    const osi = ungrouped(OSI, "hosts/sender-stack");
    if ("refused" in osi) throw new Error(osi.refused);
    const { text, errors } = applied(OSI, osi);
    expect(errors).toEqual([]);
    expect(text).toContain('            <reveal target="sender-label application presentation session transport network data-link physical"/>\n');
    expect(ungroupable(compiler.compile(OSI).plan as Plan, "stack", "transport")).toMatchObject({ refused: "This is not a group. Select the frame of a group to ungroup it." });
  });
});
