// What a handle edits, on the plan the compiler gives for the OSI Model: the size of a box,
// and its place when the left or the top side moves.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Resizable, SMALLEST_SIDE, resizable, resizeOperations, resized, resizedPlan, writesAt } from "../src/resize.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");

let compiler: Compiler;
let plan: Plan;
let transport: Resizable;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  plan = compiler.compile(OSI).plan as Plan;
  transport = resizable(plan, "stack", "main", "seven-layers", "transport") as Resizable;
});

describe("what a handle resizes", () => {
  test("is a box with a size of numbers, and not a group or a connector", () => {
    expect(transport).toEqual({ key: "transport", path: "views/stack/appearances/transport", at: [760, 490], size: [400, 100] });
    expect(resizable(plan, "hosts", "main", "two-hosts", "hosts/sender-stack")).toEqual({ key: "hosts/sender-stack", refused: "A group stands around its members. Resize the members." });
    expect(resizable(plan, "models", "main", "seven-layers", "covers-session")).toMatchObject({ refused: "A connector follows the boxes it joins. Move one of them." });
  });

  test("keeps the opposite side, and never lets a side pass the other", () => {
    expect(resized(transport, "se", 40, 20, false)).toEqual({ at: [760, 490], size: [440, 120] });
    expect(resized(transport, "nw", 40, 20, false)).toEqual({ at: [800, 510], size: [360, 80] });
    expect(resized(transport, "e", 40, 500, false)).toEqual({ at: [760, 490], size: [440, 100] });
    expect(resized(transport, "n", 999, -30.4, false)).toEqual({ at: [760, 460], size: [400, 130] });
    expect(resized(transport, "w", 1000, 0, false)).toEqual({ at: [1150, 490], size: [SMALLEST_SIDE, 100] });
    expect(resized(transport, "s", 0, -1000, false)).toEqual({ at: [760, 490], size: [400, SMALLEST_SIDE] });
  });

  test("keeps the proportions with Shift on a corner, by the axis that moved the most", () => {
    expect(resized(transport, "se", 200, 10, true)).toEqual({ at: [760, 490], size: [600, 150] });
    expect(resized(transport, "nw", 0, 50, true)).toEqual({ at: [960, 540], size: [200, 50] });
    // A side ignores Shift: there is no proportion to keep along one axis.
    expect(resized(transport, "e", 200, 10, true)).toEqual({ at: [760, 490], size: [600, 100] });
  });

  test("writes size, and at only when the place changes, which the compiler applies as one transaction", () => {
    expect(resizeOperations(transport, resized(transport, "se", 40, 20, false))).toEqual([
      { op: "set", path: "views/stack/appearances/transport/size", value: { source: "[440, 120]" } },
    ]);
    const operations = resizeOperations(transport, resized(transport, "nw", 40, 20, false));
    expect(operations.map((each) => each.op === "set" && each.path)).toEqual(["views/stack/appearances/transport/at", "views/stack/appearances/transport/size"]);
    compiler.open(OSI);
    expect(compiler.apply({ operations, acceptUnparsed: false }).applied).toBeTruthy();
    expect(compiler.source()).toContain('<appearance entity="transport" shape="rectangle" at="800, 510" size="360, 80" text="4 Transport"/>');
    // A box automatic layout placed is given its place with its size, so it stays where it stands.
    expect(writesAt(plan, transport.path)).toBe(true);
    expect(resizeOperations(transport, resized(transport, "se", 40, 20, false), false)).toHaveLength(2);
  });

  test("draws the resized plan while the handle is dragged, the rest untouched", () => {
    const box = resized(transport, "se", 40, 20, false);
    const after = resizedPlan(plan, transport, box);
    const appearance = after.views.find((view) => view.id === "stack")?.appearances.find((each) => each.name === "transport");
    expect([appearance?.properties["at"], appearance?.properties["size"]]).toEqual([[760, 490], [440, 120]]);
    expect(after.views.find((view) => view.id === "hosts")).toBe(plan.views.find((view) => view.id === "hosts"));
  });
});
