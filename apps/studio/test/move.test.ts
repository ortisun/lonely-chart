// What a drag edits, on the plans the compiler gives for the OSI Model and fixture 82: the
// `at` of an appearance on a canvas, and nothing it cannot honestly change.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Movable, movable, movables, moveOperations, movedPlan, placedByMove } from "../src/move.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const ORDER = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");

let compiler: Compiler;
let plan: Plan;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  plan = compiler.compile(OSI).plan as Plan;
});

describe("what a drag moves", () => {
  test("is the at of an appearance on a canvas", () => {
    expect(movable(plan, "stack", "main", "seven-layers", "transport")).toEqual({ key: "transport", path: "views/stack/appearances/transport", at: [760, 490] });
    expect(movable(plan, "stack", "main", "seven-layers", "stack/stack-title")).toMatchObject({ path: "views/stack/appearances/stack-title", at: [660, 20] });
  });

  test("is refused, with the reason, for what a drag cannot honestly change", () => {
    expect(movable(plan, "stack", "main", "seven-layers", "no-such-node")).toMatchObject({ refused: expect.stringContaining("drawn by no appearance") });
    expect(movable(plan, "models", "main", "seven-layers", "covers-session")).toMatchObject({ refused: "A connector follows the boxes it joins. Move one of them." });
    const texts = { "diagrams/order.mmd": readFileSync(resolve(ORDER, "diagrams/order.mmd"), "utf8") };
    const order = compiler.compile(readFileSync(resolve(ORDER, "document.lcl.xml"), "utf8"), Object.keys(texts), texts).plan as Plan;
    expect(movable(order, "order", "main", "the-steps", "cart")).toMatchObject({ refused: "A view of kind mermaid places its parts from its source. Change the source to move them." });
  });

  test("of a group is the at of each of its members, and a node named twice moves once", () => {
    const layers = movables(plan, "hosts", "main", "two-hosts", ["hosts/sender-stack", "transport"]);
    expect(Array.isArray(layers) && layers.map((node) => node.path.split("/").at(-1))).toEqual([
      "application",
      "presentation",
      "session",
      "transport",
      "network",
      "data-link",
      "physical",
    ]);
  });

  test("of a box a move places is the to of that move, at the moment shown", () => {
    // At the end of Down the sender, the last move of the message places it.
    expect(movable(plan, "hosts", "main", "down-the-sender", "message")).toEqual({
      key: "message",
      path: "views/hosts/appearances/message",
      at: [560, 820],
      mover: { to: "stories/main/scenes/down-the-sender/actions/#9/together/#1/move/to", story: "main", scene: "down-the-sender", step: 13 },
    });
    // After the first move, that move; while a move goes on, it is refused; before any, the appearance.
    expect(movable(plan, "hosts", "main", "down-the-sender", "message", 1500)).toMatchObject({ at: [560, 270], mover: { to: "stories/main/scenes/down-the-sender/actions/#3/move/to" } });
    expect(movable(plan, "hosts", "main", "down-the-sender", "message", 1200)).toEqual({ key: "message", refused: "It is moving at this moment. Choose the moment after its move to change where it goes." });
    expect(movable(plan, "hosts", "main", "down-the-sender", "message", 500)).toEqual({ key: "message", path: "views/hosts/appearances/message", at: [560, 160] });
    // A move in an earlier scene of the path places the box at the end of a later scene too.
    const later = structuredClone(plan);
    const cable = later.stories[0]?.scenes.find((scene) => scene.id === "across-the-cable");
    if (cable) cable.steps = cable.steps.filter((step) => step.action !== "move");
    expect(movable(later, "hosts", "main", "across-the-cable", "message")).toMatchObject({ at: [560, 820], mover: { scene: "down-the-sender" } });
    // A move whose action no text of this file wrote, such as one of a generated layer, is changed where it is written.
    const unwritten = structuredClone(plan);
    for (const step of unwritten.stories[0]?.scenes.find((scene) => scene.id === "down-the-sender")?.steps ?? []) step.source = null;
    expect(movable(unwritten, "hosts", "main", "down-the-sender", "message")).toEqual({ key: "message", refused: "A move of this scene places it, and that move is not written in this file. Change it where it is written." });
    // The drag writes the to of that move, and the drawing before the drop moves its step.
    const node = movable(plan, "hosts", "main", "down-the-sender", "message", 1500);
    if ("refused" in node) throw new Error(node.refused);
    expect(moveOperations([node], 40, -10)).toEqual([{ op: "set", path: "stories/main/scenes/down-the-sender/actions/#3/move/to", value: { source: "[600, 260]" } }]);
    const drawn = movedPlan(plan, [node], 40, -10).stories[0]?.scenes.find((scene) => scene.id === "down-the-sender")?.steps[node.mover?.step ?? -1];
    expect(drawn).toMatchObject({ action: "move", to: [600, 260] });
    // The inspector says which move places the box at that moment, and where its text is.
    expect(placedByMove(plan, "main", "down-the-sender", "views/hosts/appearances/message", 1500)).toEqual({
      note: "At this moment a move of this scene places it at 560, 270, not at its Position. A drag changes where that move takes it.",
      source: "stories/main/scenes/down-the-sender/actions/#3",
    });
    expect(placedByMove(later, "main", "across-the-cable", "views/hosts/appearances/message")?.note).toContain("a move of the scene Down the sender places it at 560, 820");
    expect(placedByMove(plan, "main", "down-the-sender", "views/hosts/appearances/message", 500)).toBeNull();
    expect(placedByMove(plan, "main", "seven-layers", "views/stack/appearances/transport")).toBeNull();
    compiler.open(OSI);
    expect(compiler.apply({ operations: moveOperations([node], 40, -10) }).refused).toBeNull();
    expect(compiler.source()).toContain('<move target="message" to="600, 260" duration="500ms"/>');
  });

  test("writes one set of at a node, rounded, which the compiler applies as one transaction", () => {
    const nodes = [movable(plan, "stack", "main", "seven-layers", "transport"), movable(plan, "stack", "main", "seven-layers", "session")] as Movable[];
    const operations = moveOperations(nodes, 20.4, -10.6);
    expect(operations).toEqual([
      { op: "set", path: "views/stack/appearances/transport/at", value: { source: "[780, 479]" } },
      { op: "set", path: "views/stack/appearances/session/at", value: { source: "[780, 349]" } },
    ]);
    compiler.open(OSI);
    const answer = compiler.apply({ operations, acceptUnparsed: false });
    expect(answer.applied).toBeTruthy();
    expect(compiler.source()).toContain('<appearance entity="transport" shape="rectangle" at="780, 479" size="400, 100" text="4 Transport"/>');
  });

  test("draws the moved plan while the drag goes on, the rest untouched", () => {
    const nodes = [movable(plan, "stack", "main", "seven-layers", "transport")] as Movable[];
    const moved = movedPlan(plan, nodes, 100, 0);
    const scene = plan.stories[0]?.scenes[0];
    const at = (which: Plan) => frameAt(new PlanIndex(which), { story: "main", path: [scene?.id ?? ""], timeMs: scene?.durationMs ?? 0 }).nodes;
    const before = at(plan);
    const after = at(moved);
    expect(after.find((node) => node.key === "transport")?.x).toBe((before.find((node) => node.key === "transport")?.x ?? 0) + 100);
    expect(after.find((node) => node.key === "session")?.x).toBe(before.find((node) => node.key === "session")?.x);
    expect(moved.views.find((view) => view.id === "hosts")).toBe(plan.views.find((view) => view.id === "hosts"));
  });
});
