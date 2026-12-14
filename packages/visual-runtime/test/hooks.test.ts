// Hooks, design 30, build step 4, played on the fixture `134-hooks-open-a-view-and-dive`: the
// tag #check of an Excalidraw sketch opens a canvas of the refund policy beside it, the tag
// #refund dives into a BPMN process, and `close` rises back. Each frame comes from the plan,
// the path and the time alone.
//
// The timeline of the fixture: `the-policy` opens `check` from 500 to 1,300 ms; `the-payment`
// dives from 500 to 1,700 ms; `back-to-the-sketch` opens `rules` from 0 to 800 ms, closes it
// from 800 to 1,600 ms, and rises from 1,600 to 2,800 ms.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { CALLOUT_MARGIN, type NodeFrame, PlanIndex, calloutCamera, frameAt, hookOf, outlineAt, stateAt, zoomRect } from "../src/index.ts";

function load(name: string): PlanIndex {
  const json = inject("plans")[name];
  if (!json) throw new Error(`no plan ${name}`);
  return new PlanIndex(JSON.parse(json) as Plan);
}

const index = load("hooks");
const policy = (timeMs: number) => ({ story: "main", path: ["the-request", "the-policy"], timeMs });
const payment = (timeMs: number) => ({ story: "main", path: ["the-request", "the-policy", "the-payment"], timeMs });
const back = (timeMs: number) => ({ story: "main", path: ["the-request", "the-policy", "the-payment", "back-to-the-sketch"], timeMs });

function node(nodes: readonly NodeFrame[], key: string): NodeFrame | undefined {
  return nodes.find((candidate) => candidate.key === key);
}

const WHOLE = { x: 0, y: 0, width: 1920, height: 1080 };

describe("a hook that opens a view beside the drawing", () => {
  test("draws nothing of the callout before `open` starts", () => {
    const frame = frameAt(index, policy(500));
    expect(frame.nodes.some((candidate) => candidate.key.startsWith("hook/"))).toBe(false);
    expect(frame.marks).toEqual([]);
    expect(frame.camera).toEqual(WHOLE);
  });

  test("takes 0.8 seconds when the document does not time it", () => {
    const step = index.story("main").scenes[1]?.steps.find((each) => each.action === "open-hook");
    expect(step?.durationMs).toBe(800);
  });

  test("draws the policy whole in its callout, the region's outline, a leader line and the caption, once open", () => {
    const frame = frameAt(index, policy(1300));
    const hook = hookOf(index, "journey", "check");
    expect(hook?.callout).toEqual([720, 610, 720, 405]);
    expect(node(frame.nodes, "hook/check/panel")?.opacity).toBe(1);
    // The canvas of 1920 by 1080 is drawn at 720 by 405: a scale of 0.375, from the corner of
    // the callout.
    const window = node(frame.nodes, "hook/check/window");
    expect(window?.place).toEqual([0.375, 720, 610]);
    expect(window?.opacity).toBe(1);
    // The policy is drawn whole although the story never revealed it.
    expect(node(frame.nodes, "hook/check/receipt")).toBeDefined();
    expect(frame.marks.map((mark) => mark.key)).toEqual(["hook/check/region", "hook/check/leader", "hook/check/caption"]);
    // The caption stands under the panel.
    const caption = frame.marks.find((mark) => mark.kind === "text");
    expect(caption?.kind === "text" && caption.matrix[5]).toBeGreaterThan(610 + 405);
    // The camera frames the region, the callout and its caption together.
    expect(frame.camera).toEqual(calloutCamera(hook!, WHOLE));
    expect(frame.camera.y + frame.camera.height).toBeGreaterThanOrEqual(610 + 405 + CALLOUT_MARGIN);
  });

  test("grows out of its region while it opens", () => {
    const half = frameAt(index, policy(900));
    const panel = node(half.nodes, "hook/check/panel");
    expect(panel?.opacity).toBeGreaterThan(0);
    expect(panel?.opacity).toBeLessThan(1);
    // Smaller than its place, and nearer the region at 980, 440 than its place at 720, 610.
    expect(panel?.width).toBeLessThan(720);
    expect(panel?.y).toBeLessThan(610 - 16);
  });

  test("fades where it stands with reduced motion, and the camera is there at once", () => {
    const half = frameAt(index, policy(900), { reducedMotion: true });
    const panel = node(half.nodes, "hook/check/panel");
    expect(panel?.x).toBe(720 - 16);
    expect(panel?.width).toBe(720 + 32);
    expect(half.camera).toEqual(calloutCamera(hookOf(index, "journey", "check")!, WHOLE));
  });

  test("closes when the next scene starts, which does not open it again; the camera stays", () => {
    const state = stateAt(index, payment(0));
    expect(state.callout).toBeNull();
    expect(state.camera).toEqual(calloutCamera(hookOf(index, "journey", "check")!, WHOLE));
  });

  test("shrinks back with `close`, and the camera stays where it is", () => {
    expect(stateAt(index, back(800)).callout?.hook).toBe("rules");
    const closing = stateAt(index, back(1200)).callout;
    expect(closing?.progress).toBeGreaterThan(0);
    expect(closing?.progress).toBeLessThan(1);
    const closed = stateAt(index, back(1600));
    expect(closed.callout).toBeNull();
    expect(closed.camera).toEqual(calloutCamera(hookOf(index, "process", "rules")!, WHOLE));
  });

  test("is said in the outline by its caption", () => {
    const outline = outlineAt(index, policy(1300));
    expect(outline.changes).toContain("Opens The refund policy.");
  });
});

describe("a hook that dives into a view", () => {
  test("zooms toward the region while the process grows out of it", () => {
    const frame = frameAt(index, payment(1100));
    // The process is drawn in the units of the sketch, placed over the region of #refund.
    const placed = frame.nodes.filter((candidate) => candidate.place !== undefined);
    expect(placed.length).toBeGreaterThan(0);
    // The camera starts where the callout left it, and closes in on the region.
    expect(frame.camera.width).toBeLessThan(calloutCamera(hookOf(index, "journey", "check")!, WHOLE).width);
    expect(frame.camera.width).toBeGreaterThan(180);
    // The region keeps its outline as a frame while the camera passes through it.
    expect(frame.marks.map((mark) => mark.key)).toEqual(["dive/process/region"]);
  });

  test("moves the payment both views show from its place in the sketch to its place in the process", () => {
    const early = node(frameAt(index, payment(600)).nodes, "payment");
    const late = node(frameAt(index, payment(1600)).nodes, "payment");
    // Drawn once, placed in the units of the process, never under a second key.
    expect(early?.place).toBeDefined();
    expect(node(frameAt(index, payment(600)).nodes, "payment~parent")).toBeUndefined();
    const end = node(frameAt(index, payment(1700)).nodes, "payment");
    expect(Math.abs((late?.x ?? 0) - (end?.x ?? 0))).toBeLessThan(Math.abs((early?.x ?? 0) - (end?.x ?? 0)));
  });

  test("ends where the process fills the screen, so its last frame is the first of the process", () => {
    const end = frameAt(index, payment(1699.999));
    const [scale = 1, dx = 0, dy = 0] = end.nodes.find((candidate) => candidate.place)?.place ?? [];
    // The camera, taken back into the units of the process, is the whole process.
    const inProcess = {
      x: (end.camera.x - dx) / scale,
      y: (end.camera.y - dy) / scale,
      width: end.camera.width / scale,
      height: end.camera.height / scale,
    };
    expect(inProcess.x).toBeCloseTo(0, 0);
    expect(inProcess.y).toBeCloseTo(0, 0);
    expect(inProcess.width).toBeCloseTo(1920, 0);
    const after = frameAt(index, payment(1700));
    expect(after.view).toBe("process");
    expect(after.camera).toEqual(WHOLE);
    expect(after.nodes.some((candidate) => candidate.place !== undefined)).toBe(false);
    expect(stateAt(index, payment(1700)).dives.map((dive) => dive.view)).toEqual(["journey"]);
  });

  test("rises back to the sketch with `close`, to the camera it had before the dive", () => {
    const rising = frameAt(index, back(2200));
    expect(rising.nodes.some((candidate) => candidate.place !== undefined)).toBe(true);
    // The sketch is drawn without the spotlight the process had.
    expect(rising.nodes.filter((candidate) => !candidate.place).some((candidate) => candidate.focus)).toBe(false);
    const end = stateAt(index, back(2800));
    expect(end.view).toBe("journey");
    expect(end.dives).toEqual([]);
    expect(end.camera).toEqual(calloutCamera(hookOf(index, "journey", "check")!, WHOLE));
  });

  test("pulses the region's outline once on the way back: it returns, then fades by the end", () => {
    const outline = (timeMs: number) => frameAt(index, back(timeMs)).marks.find((mark) => mark.key === "dive/process/region");
    const opacity = (timeMs: number) => {
      const mark = outline(timeMs);
      return mark?.kind === "path" ? (mark.strokeOpacity ?? 1) : 0;
    };
    expect(opacity(1600 + 1200 * 0.6)).toBeGreaterThan(0.9);
    expect(opacity(1600 + 1200 * 0.9)).toBeLessThan(opacity(1600 + 1200 * 0.6));
    expect(outline(2799)).toBeUndefined();
  });

  test("is said in the outline", () => {
    expect(outlineAt(index, payment(1700)).changes).toContain("Dives into process.");
    expect(outlineAt(index, back(2800)).changes).toContain("Rises to journey.");
  });

  test("plays as a short crossfade with reduced motion: nothing grows out of the region", () => {
    const frame = frameAt(index, payment(600), { reducedMotion: true });
    expect(frame.nodes.some((candidate) => candidate.place !== undefined)).toBe(false);
    expect(stateAt(index, payment(1700), { reducedMotion: true }).dives).toHaveLength(1);
  });
});

describe("the zoom of a dive", () => {
  const from = { x: 0, y: 0, width: 1920, height: 1080 };
  const to = { x: 1280, y: 480, width: 96, height: 54 };

  test("starts and ends at its two regions", () => {
    expect(zoomRect(from, to, 0)).toEqual(from);
    const end = zoomRect(from, to, 1);
    expect(end.x).toBeCloseTo(to.x);
    expect(end.width).toBeCloseTo(to.width);
  });

  test("changes the size by the same factor in each equal step", () => {
    const half = zoomRect(from, to, 0.5);
    expect(half.width).toBeCloseTo(Math.sqrt(1920 * 96));
  });
});
