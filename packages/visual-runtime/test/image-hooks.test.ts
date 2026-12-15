// Hooks that open a picture, design 30, build step 4b, played on the fixture
// `137-hook-opens-an-image`: the tags of an Excalidraw sketch open a PNG of a form, a JPEG of
// a receipt and a WebP of a ledger beside them. The plan says what each picture is; the page
// gives its bytes, as a `data:` address by path.
//
// The timeline of the fixture: `the-request` opens `the-form` from 500 to 1,300 ms;
// `the-check` opens `the-receipt` from 500 to 1,300 ms and closes it from 1,300 to 2,100 ms.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { IMAGE_MISSING, type ImageMark, PlanIndex, type TextMark, frameAt, hookOf } from "../src/index.ts";

const plan = (): Plan => {
  const json = inject("plans")["image-hooks"];
  if (!json) throw new Error("no plan image-hooks");
  return JSON.parse(json) as Plan;
};
const FORM = "data:image/png;base64,iVBORw0KGgo=";
const withImages = new PlanIndex(plan(), { images: new Map([["screens/refund-form.png", FORM]]) });
const without = new PlanIndex(plan());
const request = (timeMs: number) => ({ story: "main", path: ["the-request"], timeMs });
const check = (timeMs: number) => ({ story: "main", path: ["the-request", "the-check"], timeMs });

describe("a hook that opens a picture", () => {
  test("lists what each picture is in the plan, never its bytes", () => {
    expect(plan().images).toEqual([
      { path: "screens/ledger.webp", type: "image/webp", width: 720, height: 400 },
      { path: "screens/receipt.jpg", type: "image/jpeg", width: 560, height: 420 },
      { path: "screens/refund-form.png", type: "image/png", width: 800, height: 520 },
    ]);
    expect(JSON.stringify(plan())).not.toContain("base64");
  });

  test("gives its callout the proportions of the picture", () => {
    const hook = hookOf(withImages, "journey", "the-form");
    expect(hook?.kind).toBe("image");
    const [, , width, height] = hook?.callout ?? [];
    expect((width ?? 0) / (height ?? 1)).toBeCloseTo(800 / 520, 2);
  });

  test("draws the picture at its callout, with the caption as its text alternative", () => {
    const frame = frameAt(withImages, request(1300));
    const hook = hookOf(withImages, "journey", "the-form");
    const [x, y, width, height] = hook?.callout ?? [];
    expect(frame.marks.map((mark) => mark.key)).toEqual(["hook/the-form/image", "hook/the-form/region", "hook/the-form/leader", "hook/the-form/caption"]);
    const image = frame.marks[0] as ImageMark;
    expect(image).toMatchObject({ kind: "image", href: FORM, width, height, opacity: 1, alt: "The form the customer fills in" });
    expect(image.matrix).toEqual([1, 0, 0, 1, x, y]);
    // The panel stands behind the picture; no node of another view is drawn.
    expect(frame.nodes.filter((node) => node.key.startsWith("hook/")).map((node) => node.key)).toEqual(["hook/the-form/panel"]);
  });

  test("grows the picture out of its region, as a view grows", () => {
    const frame = frameAt(withImages, request(900));
    const image = frame.marks.find((mark) => mark.key === "hook/the-form/image") as ImageMark;
    const width = hookOf(withImages, "journey", "the-form")?.callout?.[2] ?? 0;
    expect(image.width).toBeGreaterThan(0);
    expect(image.width).toBeLessThan(width);
    expect(image.opacity).toBeGreaterThan(0);
    expect(image.opacity).toBeLessThan(1);
  });

  test("says the picture is not with the plan when the page gave no bytes for it", () => {
    const frame = frameAt(without, request(1300));
    const missing = frame.marks.find((mark) => mark.key === "hook/the-form/missing") as TextMark;
    expect(missing.text).toBe(IMAGE_MISSING);
    expect(frame.marks.some((mark) => mark.kind === "image")).toBe(false);
    // The caption still stands under the callout.
    expect(frame.marks.some((mark) => mark.key === "hook/the-form/caption")).toBe(true);
  });

  test("closes as it opened, and leaves nothing once closed", () => {
    expect(frameAt(withImages, check(1300)).marks.some((mark) => mark.key === "hook/the-receipt/missing")).toBe(true);
    const closing = frameAt(withImages, check(1700)).marks.find((mark) => mark.key === "hook/the-receipt/missing") as TextMark | undefined;
    expect(closing?.opacity).toBeLessThan(1);
    expect(frameAt(withImages, check(2100)).marks.some((mark) => mark.key.startsWith("hook/the-receipt"))).toBe(false);
  });

  test("a picture under reduced motion appears at its place, with no growth", () => {
    const frame = frameAt(withImages, request(900), { reducedMotion: true });
    const image = frame.marks.find((mark) => mark.key === "hook/the-form/image") as ImageMark;
    expect(image.width).toBe(hookOf(withImages, "journey", "the-form")?.callout?.[2]);
  });
});
