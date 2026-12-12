import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, inject, test } from "vitest";
import type { Plan } from "@lonely-chart/contracts";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";

import { movable } from "../src/move.ts";
import { addOperation, insertionAt, offeredFor, sceneActions } from "../src/scene-actions.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl"), "utf8");
let compiler: Compiler;
let plan: Plan;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")));
  plan = compiler.compile(OSI, [], {}).plan as Plan;
});

describe("the actions In this scene adds", () => {
  test("go after the item that holds the moment shown, or at the end of the scene", () => {
    const sender = { story: "main", scene: "down-the-sender" };
    expect(insertionAt(sender, null, null)).toEqual({ list: "stories/main/scenes/down-the-sender/actions", position: null, where: "New actions go at the end of the scene." });
    expect(insertionAt(sender, "stories/main/scenes/down-the-sender/actions/#3", "Move The message to 560, 270")).toMatchObject({ position: 4, where: "New actions go after Move The message to 560, 270." });
    // An action inside a group goes after the whole group.
    expect(insertionAt(sender, "stories/main/scenes/down-the-sender/actions/#5/together/#2", "Set The message to the state segment").position).toBe(6);
  });

  test("for a box: hide or show by what is seen then, spotlight, move, its next state and zoom", () => {
    const sender = { story: "main", scene: "down-the-sender" };
    const message = "views/hosts/appearances/message";
    expect(offeredFor(plan, sender, message, 1500)?.map((each) => each.source)).toEqual([
      "hide: message",
      "spotlight: message",
      "move: {target: message, to: [560, 270]}",
      "set-state: {target: message, state: segment}",
      "zoom: {target: message}",
    ]);
    // Before its reveal the message is not seen, so Show it; at the end of the scene it is bits, and the next state wraps around.
    expect(offeredFor(plan, sender, message, 0)?.[0]).toEqual({ label: "Show it", source: "reveal: message", done: "Added Reveal The message." });
    expect(offeredFor(plan, sender, message, null)?.find((each) => each.label === "Change its state")?.source).toBe("set-state: {target: message, state: data}");
    // A box with no component has no state to change; a box of another view, or a connector, has no actions here.
    expect(offeredFor(plan, sender, "views/hosts/appearances/receiver-application", null)?.map((each) => each.label)).toEqual(["Hide it", "Put it in the spotlight", "Move it", "Zoom to it"]);
    expect(offeredFor(plan, sender, "views/stack/appearances/transport", null)).toBeNull();
    expect(sceneActions().map((each) => each.source)).toEqual(["wait: 1s", "zoom: {}"]);
  });

  test("are one add, and a move added at a moment is the one a drag then changes", () => {
    const sender = { story: "main", scene: "down-the-sender" };
    const moment = "stories/main/scenes/down-the-sender/actions/#3";
    const where = insertionAt(sender, moment, "Move The message to 560, 270");
    const move = offeredFor(plan, sender, "views/hosts/appearances/message", 1500)?.find((each) => each.label === "Move it");
    if (!move) throw new Error("no Move it");
    compiler.open(OSI);
    const applied = compiler.apply({ operations: [addOperation(where, move)] });
    expect(applied.refused).toBeNull();
    expect(compiler.source()).toContain("- move: {target: message, to: [560, 270], duration: 500ms}\n          - move: {target: message, to: [560, 270]}\n");
    const after = compiler.compile(compiler.source(), [], {}).plan as Plan;
    const added = after.stories[0]?.scenes.find((scene) => scene.id === "down-the-sender")?.steps.find((step) => step.source === "stories/main/scenes/down-the-sender/actions/#4");
    expect(added).toMatchObject({ action: "move", to: [560, 270] });
    const end = (added?.startMs ?? 0) + (added?.durationMs ?? 0);
    expect(movable(after, "hosts", "main", "down-the-sender", "message", end)).toMatchObject({ mover: { to: "stories/main/scenes/down-the-sender/actions/#4/move/to" } });
  });
});
