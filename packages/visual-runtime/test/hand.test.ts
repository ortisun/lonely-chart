// Hooks opened by hand, design 30, build step 5, on the fixture `134-hooks-open-a-view-and-dive`:
// the sketch `journey` has the hook `check`, which opens the policy in a callout, and
// `into-the-process`, which dives into the BPMN view `process`; in `process`, `rules` opens the
// policy again and the drill-down `SubProcess_return` dives one level deeper. Opening a hook by
// hand is exploring: the story's position never moves.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import {
  CALLOUT_PADDING,
  type Exploration,
  HAND_CALLOUT_MS,
  HAND_DIVE_MS,
  HAND_REDUCED_MS,
  PlanIndex,
  calloutCamera,
  closeInnermost,
  exploreFrame,
  exploreState,
  frameAt,
  handDuration,
  hookOf,
  hooksIn,
  openHook,
  riseTo,
  startExploring,
  storyHooks,
  trail,
} from "../src/index.ts";

const index = new PlanIndex(JSON.parse(inject("plans")["hooks"] as string) as Plan);
const request = { story: "main", path: ["the-request"], timeMs: 99_999 };
const payment = (timeMs: number) => ({ story: "main", path: ["the-request", "the-policy", "the-payment"], timeMs });
const WHOLE = { x: 0, y: 0, width: 1920, height: 1080 };
const journey: Exploration = { entity: null, view: "journey" };

describe("the hooks of a view, as marks", () => {
  test("are listed in reading order with the words of their kind", () => {
    expect(hooksIn(index, "journey").map((hook) => [hook.id, hook.label])).toEqual([
      ["check", "Diagram: The refund policy"],
      ["into-the-process", "Zoom into: Process"],
    ]);
    expect(hooksIn(index, "process").map((hook) => hook.label)).toEqual(["Zoom into: Check the return", "Diagram: What the payment checks"]);
    expect(hooksIn(index, "policy")).toEqual([]);
    expect(hooksIn(index, "journey")[0]?.region).toEqual({ x: 980, y: 440, width: 200, height: 130 });
  });
});

describe("opening a hook by hand", () => {
  test("starts from what the story shows, never moving it", () => {
    expect(storyHooks(index, request)).toEqual({ entity: null, view: "journey" });
    // The story's own callout and dive go with the viewer.
    expect(storyHooks(index, { story: "main", path: ["the-request", "the-policy"], timeMs: 99_999 })).toEqual({
      entity: null,
      view: "journey",
      callout: "check",
    });
    const inside = storyHooks(index, payment(99_999));
    expect(inside.view).toBe("process");
    expect(inside.dives?.map((dive) => dive.view)).toEqual(["journey"]);
    expect(inside.dives?.[0]?.anchor).toEqual({ x: 1280, y: 460, width: 180, height: 90 });
    // During the dive, where it ends.
    expect(storyHooks(index, payment(1000)).dives?.map((dive) => dive.view)).toEqual(["journey"]);
  });

  test("opens a callout, which another callout replaces", () => {
    const open = openHook(index, journey, "check");
    expect(open).toEqual({ entity: null, view: "journey", callout: "check" });
    const state = exploreState(index, request, open);
    expect(state.callout).toMatchObject({ view: "journey", hook: "check", progress: 1 });
    expect(state.camera).toEqual(calloutCamera(hookOf(index, "journey", "check")!, WHOLE));
    // Nothing is dimmed with no selection.
    expect(state.dim).toBe(0);
    const frame = exploreFrame(index, request, open);
    expect(frame.nodes.some((node) => node.key === "hook/check/window")).toBe(true);
    expect(frame.marks.map((mark) => mark.key)).toEqual(["hook/check/region", "hook/check/leader", "hook/check/caption"]);
  });

  test("dives into a view and keeps the view it left", () => {
    const process = openHook(index, openHook(index, journey, "check"), "into-the-process");
    expect(process).toEqual({
      entity: null,
      view: "process",
      dives: [{ view: "journey", camera: null, anchor: { x: 1280, y: 460, width: 180, height: 90 } }],
    });
    const deeper = openHook(index, process, "SubProcess_return");
    expect(deeper.view).toBe("process.SubProcess_return");
    expect(trail(index, deeper.view, deeper.dives ?? []).map((crumb) => crumb.title)).toEqual(["Journey", "Process", "Check the return"]);
    expect(trail(index, "journey", [])).toEqual([]);
  });

  test("refuses a hook the view does not have", () => {
    expect(() => openHook(index, journey, "rules")).toThrow("The view `journey` has no hook `rules` to open.");
  });

  test("leaves the selection behind on a dive", () => {
    const selected = startExploring(index, request, "payment");
    expect(selected).toEqual({ entity: "payment", view: "journey" });
    expect(openHook(index, selected, "into-the-process").entity).toBeNull();
    expect(openHook(index, selected, "check").entity).toBe("payment");
  });
});

describe("Escape and the breadcrumb", () => {
  const deeper = openHook(index, openHook(index, openHook(index, journey, "into-the-process"), "rules"), "SubProcess_return");

  test("close the callout first, then each dive, then nothing is left", () => {
    const withCallout = openHook(index, openHook(index, journey, "into-the-process"), "rules");
    const closed = closeInnermost(withCallout);
    expect(closed).toMatchObject({ view: "process", callout: null });
    const risen = closeInnermost(closed!);
    expect(risen).toEqual({ entity: null, view: "journey" });
    expect(closeInnermost(risen!)).toBeNull();
  });

  test("rise to any level of the breadcrumb", () => {
    expect(deeper.dives?.map((dive) => dive.view)).toEqual(["journey", "process"]);
    expect(riseTo(deeper, 0)).toEqual({ entity: null, view: "journey" });
    expect(riseTo(deeper, 1).view).toBe("process");
    expect(riseTo(deeper, 1).dives?.map((dive) => dive.view)).toEqual(["journey"]);
    expect(() => riseTo(deeper, 2)).toThrow("There is no view to rise to at level 2.");
  });
});

describe("the motion of a hook opened by hand", () => {
  const open = openHook(index, journey, "check");
  const process = openHook(index, journey, "into-the-process");

  test("lasts as long as the story's, or the reduced fade", () => {
    expect(handDuration(journey, open)).toBe(HAND_CALLOUT_MS);
    expect(handDuration(journey, process)).toBe(HAND_DIVE_MS);
    expect(handDuration(journey, process, { reducedMotion: true })).toBe(HAND_REDUCED_MS);
    expect(handDuration(journey, { ...journey, entity: "payment" })).toBe(0);
  });

  test("grows a callout out of its region while the camera moves to it", () => {
    const half = exploreState(index, request, open, {}, { from: journey, progress: 0.5 });
    expect(half.callout?.progress).toBe(0.5);
    const framed = calloutCamera(hookOf(index, "journey", "check")!, WHOLE);
    expect(half.camera?.width).toBeCloseTo((WHOLE.width + framed.width) / 2);
    // With reduced motion the camera is there at once, and the callout fades.
    const reduced = exploreState(index, request, open, { reducedMotion: true }, { from: journey, progress: 0.5 });
    expect(reduced.camera).toEqual(framed);
    expect(reduced.callout).toMatchObject({ progress: 0.5, reduced: true });
  });

  test("shrinks a callout back as it closes", () => {
    const closing = exploreState(index, request, journey, {}, { from: open, progress: 0.25 });
    expect(closing.callout).toMatchObject({ hook: "check", progress: 0.75 });
  });

  test("dives and rises as the story's transitions do", () => {
    const diving = exploreState(index, request, process, {}, { from: journey, progress: 0.5 });
    expect(diving.transition).toMatchObject({ from: "journey", to: "process", effect: "dive", progress: 0.5 });
    expect(diving.transition?.anchor).toEqual({ x: 1280, y: 460, width: 180, height: 90 });
    const frame = exploreFrame(index, request, process, {}, { from: journey, progress: 0.5 });
    expect(frame.view).toBe("process");
    expect(frame.camera.width).toBeLessThan(WHOLE.width);
    const rising = exploreState(index, request, journey, {}, { from: process, progress: 0.5 });
    expect(rising.transition).toMatchObject({ from: "process", to: "journey", effect: "rise" });
    expect(rising.dives.map((dive) => dive.view)).toEqual(["journey"]);
    expect(exploreState(index, request, process, { reducedMotion: true }, { from: journey, progress: 0.5 }).transition?.effect).toBe("crossfade");
  });

  test("leaves the story's frame as it was", () => {
    const before = JSON.stringify(frameAt(index, payment(99_999)));
    exploreFrame(index, payment(99_999), openHook(index, storyHooks(index, payment(99_999)), "rules"));
    expect(JSON.stringify(frameAt(index, payment(99_999)))).toBe(before);
  });
});

describe("a callout on a small stage", () => {
  const open = openHook(index, journey, "check");
  const aspect = 375 / 600;

  test("is a sheet over the lower half, with the region in the upper half", () => {
    const frame = exploreFrame(index, request, open, { sheet: aspect });
    const camera = frame.camera;
    expect(camera.width / camera.height).toBeCloseTo(aspect);
    const region = hookOf(index, "journey", "check")!.region;
    expect(region[1] + region[3]).toBeLessThan(camera.y + camera.height / 2);
    const panel = frame.nodes.find((node) => node.key === "hook/check/panel")!;
    expect(panel.y).toBeCloseTo(camera.y + camera.height / 2);
    expect(panel.y + panel.height).toBeLessThanOrEqual(camera.y + camera.height);
    // The view in it stays inside the sheet, at its own proportions.
    const window = frame.nodes.find((node) => node.key === "hook/check/window")!;
    expect(window.place?.[1]).toBeGreaterThanOrEqual(panel.x + CALLOUT_PADDING - 1e-9);
    expect(frame.marks.map((mark) => mark.key)).toContain("hook/check/region");
  });

  test("changes nothing of a frame without a callout", () => {
    expect(exploreFrame(index, request, journey, { sheet: aspect })).toEqual(exploreFrame(index, request, journey));
  });
});
