import { describe, expect, test } from "vitest";

import type { PatchChange, Plan } from "@lonely-chart/contracts";
import { applyPatch } from "../src/index.ts";

function plan(): Plan {
  return {
    plan: 0,
    document: { id: "d", title: "Before", language: null },
    repositories: [],
    evidence: [],
    model: { entities: [{ id: "pod", title: "Pod" } as never], relations: [], components: [], signals: [] },
    views: [
      { id: "v", appearances: [{ name: "pod", at: [0, 0] } as never, { name: "node", at: [10, 0] } as never] } as never,
      { id: "w", appearances: [] } as never,
    ],
    stories: [{ id: "main", scenes: [{ id: "one" } as never, { id: "two" } as never] } as never],
  };
}

describe("applyPatch", () => {
  test("replaces an appearance by its name and keeps every other part as it was", () => {
    const before = plan();
    const change = { change: "appearance", view: "v", appearance: { name: "pod", at: [100, 80] } } as PatchChange;
    const after = applyPatch(before, [change]);
    expect(after.views[0]?.appearances[0]).toEqual({ name: "pod", at: [100, 80] });
    expect(after.views[0]?.appearances[1]).toBe(before.views[0]?.appearances[1]);
    expect(after.views[1]).toBe(before.views[1]);
    expect(after.model).toBe(before.model);
    // The plan given is not changed.
    expect(before.views[0]?.appearances[0]).toEqual({ name: "pod", at: [0, 0] });
  });

  test("replaces the document, the model, a view, a story and a scene", () => {
    const changes = [
      { change: "document", document: { id: "d", title: "After", language: "en" } },
      { change: "model", model: { entities: [], relations: [], components: [] } },
      { change: "view", view: { id: "w", appearances: [{ name: "x" }] } },
      { change: "scene", story: "main", scene: { id: "two", title: "Second" } },
    ] as PatchChange[];
    const after = applyPatch(plan(), changes);
    expect(after.document.title).toBe("After");
    expect(after.model.entities).toEqual([]);
    expect(after.views[1]).toEqual({ id: "w", appearances: [{ name: "x" }] });
    expect(after.stories[0]?.scenes[1]).toEqual({ id: "two", title: "Second" });
    const story = applyPatch(after, [{ change: "story", story: { id: "main", scenes: [] } } as PatchChange]);
    expect(story.stories[0]?.scenes).toEqual([]);
  });

  test("takes a whole plan, and gives the same plan for an empty patch", () => {
    const before = plan();
    expect(applyPatch(before, [])).toBe(before);
    const whole = { ...plan(), views: [] };
    expect(applyPatch(before, [{ change: "plan", plan: whole } as PatchChange])).toEqual(whole);
    expect(applyPatch(null, [{ change: "plan", plan: whole } as PatchChange])).toEqual(whole);
  });

  test("refuses a change whose part it cannot find, rather than show a plan that is wrong", () => {
    expect(() => applyPatch(plan(), [{ change: "view", view: { id: "missing", appearances: [] } } as PatchChange])).toThrow(
      "The patch names the view `missing`, which the plan does not have.",
    );
    expect(() => applyPatch(null, [{ change: "model", model: {} } as PatchChange])).toThrow(
      "The patch changes a part of a plan, but there is no plan yet.",
    );
  });
});
