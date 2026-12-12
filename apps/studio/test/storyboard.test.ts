// The storyboard, on the plans the compiler gives: the cards of a story, what each says, and
// the move of a scene the keyboard makes, applied by the compiler.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import type { Plan, Reported } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { cardDetails, cardLabel, durationLabel, reorderOperations, reordered, spokenReorder, storyboardOf } from "../src/storyboard.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl"), "utf8");

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")));
});

describe("the cards of the storyboard", () => {
  test("are the scenes of the story in order, each with its view, actions, length and problems", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    const board = storyboardOf(plan, null, []);
    expect(board?.story).toBe("main");
    expect(board?.cards.map((card) => card.id)).toEqual(["seven-layers", "two-hosts", "down-the-sender", "across-the-cable", "up-the-receiver", "what-tcp-ip-implements"]);
    const first = board?.cards[0];
    expect(first).toMatchObject({ number: 1, title: "Seven layers", view: "stack", steps: 8, path: "stories/main/scenes/seven-layers", errors: 0 });
    expect(durationLabel(first?.durationMs ?? 0)).toBe(durationLabel(plan.stories[0]?.scenes[0]?.durationMs ?? 0));
    expect(cardDetails({ ...(first as NonNullable<typeof first>), durationMs: 4200 })).toBe("view stack · 8 steps · 4.2\u00a0s");
    const warned: Reported = {
      code: "LCL-D001",
      severity: "warning",
      message: "m",
      start: { line: 1, column: 1, index: 0, offset: 0 },
      end: { line: 1, column: 1, index: 0, offset: 0 },
      path: "stories/main/scenes/two-hosts/actions/#1",
      fix: null,
      related: [],
    };
    const second = storyboardOf(plan, "main", [warned])?.cards[1];
    expect(second?.warnings).toBe(1);
    expect(cardLabel({ ...(second as NonNullable<typeof second>), durationMs: 400 }, 6)).toMatch(/^Scene 2 of 6, Two hosts, .* · 400\u00a0ms, 1 warning$/);
    expect(durationLabel(400)).toBe("400\u00a0ms");
  });
});

describe("a move of a scene", () => {
  test("writes one move of the scene in its story, which the compiler applies", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    const order = plan.stories[0]?.scenes.map((scene) => scene.id) ?? [];
    expect(reorderOperations("main", order, "across-the-cable", 3)).toEqual([]);
    const operations = reorderOperations("main", order, "what-tcp-ip-implements", 1);
    expect(operations).toEqual([{ op: "move", path: "stories/main/scenes/what-tcp-ip-implements", to: "stories/main/scenes", position: 2 }]);
    compiler.open(OSI);
    const answer = compiler.apply({ operations: [...operations] });
    expect(answer.refused).toBeNull();
    const moved = compiler.compile(compiler.source()).plan as Plan;
    expect(moved.stories[0]?.scenes.map((scene) => scene.id)).toEqual(reordered(order, 5, 1));
    expect(reordered(order, 5, 1)[1]).toBe("what-tcp-ip-implements");
  });

  test("is said at each step", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    const card = storyboardOf(plan, null, [])?.cards[1];
    if (!card) throw new Error("no card");
    expect(spokenReorder.picked(card, 6)).toBe("Picked up Two hosts, scene 2 of 6. The arrows move it, Space puts it down, Escape cancels.");
    expect(spokenReorder.moved(card, 2, 6)).toBe("Two hosts, now scene 3 of 6.");
    expect(spokenReorder.dropped(card, 2, 6)).toBe("Moved Two hosts to scene 3 of 6.");
    expect(spokenReorder.cancelled(card)).toBe("Two hosts stays where it was.");
  });
});
