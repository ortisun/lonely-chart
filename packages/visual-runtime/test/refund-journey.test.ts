// The golden presentation "A refund, from the sketch to the process" (design 30, decision
// 23), played frame by frame: its sketch of the journey opens a picture and a drawing in
// callouts, dives into the BPMN process, two levels under it, and rises back to the sketch.
// Each frame comes from the plan, the path and the time alone.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { CAPTION_SIZE, PlanIndex, type TextMark, captionSize, frameAt, hooksIn, outlineAt, stateAt, storyHooks, trail } from "../src/index.ts";

function plan(): Plan {
  const json = inject("plans")["refund-journey"];
  if (!json) throw new Error("no plan refund-journey");
  return JSON.parse(json) as Plan;
}

const index = new PlanIndex(plan());
const SCENES = [
  "the-journey",
  "two-endings",
  "the-refund-page",
  "the-services",
  "into-the-process",
  "inside-the-check",
  "the-payment",
  "back-to-the-sketch",
];
/** The end of a scene, played from the first. */
const end = (scene: string) => ({ story: "main", path: SCENES.slice(0, SCENES.indexOf(scene) + 1), timeMs: 99_000 });

describe("the refund journey", () => {
  test("opens on the sketch, whose three tags each lead somewhere", () => {
    const state = stateAt(index, end("the-journey"));
    expect(state.view).toBe("journey");
    expect(hooksIn(index, "journey").map((hook) => `${hook.kind}: ${hook.label}`)).toEqual([
      "dive: Zoom into: Process",
      "image: Image: The refund page, as the customer fills it in",
      "view: Diagram: The services behind the page",
    ]);
  });

  test("shows the page and the services beside the sketch, one at a time", () => {
    expect(stateAt(index, end("the-refund-page")).callout?.hook).toBe("the-page");
    expect(stateAt(index, end("the-services")).callout?.hook).toBe("the-services");
    expect(outlineAt(index, end("the-services")).changes).toEqual([
      "Points at Shop services.",
      "Opens The services behind the page.",
    ]);
  });

  test("fits the caption of the picture inside the sheet of a phone", () => {
    const frame = frameAt(index, end("the-refund-page"), { sheet: 375 / 740 });
    const panel = frame.nodes.find((node) => node.key === "hook/the-page/panel");
    const caption = frame.marks.find((mark) => mark.key === "hook/the-page/caption") as TextMark | undefined;
    expect(panel && caption).toBeTruthy();
    if (!panel || !caption) return;
    // Smaller than on a wide stage, and no wider than the sheet.
    expect(caption.fontSize).toBeLessThan(CAPTION_SIZE);
    expect(caption.fontSize * 0.5 * caption.text.length).toBeLessThanOrEqual(panel.width);
    expect(frameAt(index, end("the-refund-page")).marks.find((mark) => mark.key === "hook/the-page/caption")).toMatchObject({ fontSize: CAPTION_SIZE });
    expect(captionSize("The refund policy", 960)).toBe(CAPTION_SIZE);
  });

  test("dives two levels under the process, and the breadcrumb names each", () => {
    const deepest = stateAt(index, end("inside-the-check"));
    expect(deepest.view).toBe("process.SubProcess_photos");
    expect(trail(index, deepest.view, storyHooks(index, end("inside-the-check")).dives ?? []).map((crumb) => crumb.title)).toEqual([
      "Journey",
      "Process",
      "Check the return",
      "Compare the photos",
    ]);
    expect(outlineAt(index, end("inside-the-check")).changes).toEqual([
      "Dives into Check the return.",
      "Dives into Compare the photos.",
    ]);
  });

  test("rises back to the process for the payment, then to the whole sketch", () => {
    expect(stateAt(index, end("the-payment")).view).toBe("process");
    const last = end("back-to-the-sketch");
    expect(stateAt(index, last).view).toBe("journey");
    expect(outlineAt(index, last).changes).toEqual([
      "Rises to Journey.",
      "Shows the whole view.",
      "Points at The payment back, Money back.",
    ]);
    // The last frame draws the whole sketch: every part the story revealed is in it.
    const frame = frameAt(index, last);
    for (const part of ["customer", "page", "services", "check", "payment", "money", "refusal"]) {
      expect(frame.nodes.some((node) => node.key === part), part).toBe(true);
    }
  });
});
