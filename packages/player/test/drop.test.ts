// @vitest-environment jsdom
import { beforeEach, describe, expect, inject, test, vi } from "vitest";

import { acceptDrops, carriesFiles, choosePlan } from "../src/drop.ts";

/** A drag event as the browser sends it, with the types and files of its transfer. */
function drag(type: string, types: string[], files: File[] = []): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const transfer = { types, files, dropEffect: "none" };
  Object.defineProperty(event, "dataTransfer", { value: transfer });
  return event;
}

const plan = (name = "osi-model.plan.json", text = "{}") => new File([text], name, { type: "application/json" });

describe("choosing the plan among dropped files", () => {
  test("takes one file named like a plan", () => {
    const file = plan();
    expect(choosePlan([file])).toEqual({ file });
    expect(choosePlan([plan("OSI.JSON")])).toHaveProperty("file");
  });

  test("says why when there is none, too many, or another kind of file", () => {
    expect(choosePlan([])).toEqual({ problem: "Nothing was dropped: drop the file of a plan." });
    expect(choosePlan([plan(), plan("b.plan.json")])).toEqual({
      problem: "Drop one plan at a time: 2 files were dropped.",
    });
    expect(choosePlan([plan("document.lcl")])).toEqual({
      problem: "The file document.lcl is not a plan. A plan is the file that lonely-chart build writes, named <name>.plan.json.",
    });
  });
});

describe("taking drops", () => {
  test("accepts a drag of files, and leaves a drag of text to the browser", () => {
    const over = vi.fn();
    const drop = vi.fn();
    const target = document.createElement("div");
    const stop = acceptDrops(target, { over, drop });

    const text = drag("dragover", ["text/plain"]);
    target.dispatchEvent(text);
    expect(text.defaultPrevented).toBe(false);
    expect(carriesFiles(null)).toBe(false);

    const files = drag("dragover", ["Files"]);
    target.dispatchEvent(files);
    expect(files.defaultPrevented).toBe(true);
    expect((files as DragEvent).dataTransfer?.dropEffect).toBe("copy");

    const file = plan();
    const dropped = drag("drop", ["Files"], [file]);
    target.dispatchEvent(dropped);
    expect(dropped.defaultPrevented).toBe(true);
    expect(drop).toHaveBeenCalledWith([file]);

    stop();
    target.dispatchEvent(drag("drop", ["Files"], [file]));
    expect(drop).toHaveBeenCalledTimes(1);
  });

  test("keeps the invitation while the drag crosses inner elements, and hides it on leaving or dropping", () => {
    const over = vi.fn();
    const target = document.createElement("div");
    acceptDrops(target, { over, drop: () => {} });
    target.dispatchEvent(drag("dragenter", ["Files"]));
    target.dispatchEvent(drag("dragenter", ["Files"]));
    target.dispatchEvent(drag("dragleave", ["Files"]));
    expect(over.mock.calls).toEqual([[true]]);
    target.dispatchEvent(drag("dragleave", ["Files"]));
    expect(over.mock.calls).toEqual([[true], [false]]);
    target.dispatchEvent(drag("dragenter", ["Files"]));
    target.dispatchEvent(drag("drop", ["Files"], []));
    expect(over.mock.calls).toEqual([[true], [false], [true], [false]]);
  });
});

describe("the page without a plan", () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '<div id="app"></div>';
    globalThis.requestAnimationFrame = () => 0;
    globalThis.cancelAnimationFrame = () => {};
    globalThis.ResizeObserver = class {
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    };
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });

  /** Wait for the page to read a dropped file, which is asynchronous. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  test("invites a drop, and plays the plan dropped on it", async () => {
    const osi = inject("plans")["osi-model"];
    if (!osi) throw new Error("no plan osi-model");
    await import("../src/main.ts");
    expect(document.querySelector("h1")?.textContent).toBe("Open a plan to play it");
    expect(document.body.textContent).toContain("Open one, or drop it anywhere on this page.");

    document.dispatchEvent(drag("dragenter", ["Files"]));
    const overlay = document.querySelector<HTMLElement>(".lc-drop");
    expect(overlay?.hidden).toBe(false);
    expect(overlay?.getAttribute("aria-hidden")).toBe("true");
    expect(overlay?.textContent).toBe("Drop the plan to play it");

    document.dispatchEvent(drag("drop", ["Files"], [plan("osi-model.plan.json", osi)]));
    expect(overlay?.hidden).toBe(true);
    await settle();
    expect(document.title).toBe("The OSI model, and what TCP/IP implements · lonely-chart");
    expect(document.querySelector(".lc-stage svg")).not.toBeNull();
  });

  test("says what is wrong with a dropped file, and offers to open another", async () => {
    await import("../src/main.ts");
    document.dispatchEvent(drag("drop", ["Files"], [plan("notes.txt")]));
    await settle();
    expect(document.querySelector("h1")?.textContent).toBe("This plan cannot be played");
    expect(document.body.textContent).toContain("The file notes.txt is not a plan.");
    expect(document.body.textContent).toContain("Open another plan, or drop one on this page.");
    expect(document.querySelector("label.lc-file")?.textContent).toBe("Open a plan");

    document.dispatchEvent(drag("drop", ["Files"], [plan("broken.plan.json", "{ not json")]));
    await settle();
    expect(document.querySelector("h1")?.textContent).toBe("This plan cannot be played");
    expect(document.querySelector("label.lc-file")).not.toBeNull();
  });

  test("stops the story that was playing when a dropped file cannot be played", async () => {
    const osi = inject("plans")["osi-model"];
    if (!osi) throw new Error("no plan osi-model");
    const { Player } = await import("../src/player.ts");
    const dispose = vi.spyOn(Player.prototype, "dispose");
    await import("../src/main.ts");
    document.dispatchEvent(drag("drop", ["Files"], [plan("osi-model.plan.json", osi)]));
    await settle();
    expect(dispose).not.toHaveBeenCalled();
    document.dispatchEvent(drag("drop", ["Files"], [plan("osi.plan.json", "[")]));
    await settle();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(document.querySelector("h1")?.textContent).toBe("This plan cannot be played");
  });

  test("keeps a plan dropped while the address still loads", async () => {
    const osi = inject("plans")["osi-model"];
    if (!osi) throw new Error("no plan osi-model");
    let answer: (response: Response) => void = () => {};
    globalThis.fetch = () => new Promise<Response>((resolve) => (answer = resolve));
    history.replaceState(null, "", "/play.html?plan=/plans/slow.plan.json");
    try {
      await import("../src/main.ts");
      document.dispatchEvent(drag("drop", ["Files"], [plan("osi-model.plan.json", osi)]));
      await settle();
      expect(document.title).toBe("The OSI model, and what TCP/IP implements · lonely-chart");
      const slow = JSON.parse(osi) as { document: { title: string } };
      slow.document.title = "The slow plan";
      answer(new Response(JSON.stringify(slow), { status: 200 }));
      await settle();
      expect(document.title).toBe("The OSI model, and what TCP/IP implements · lonely-chart");
      expect(document.querySelector(".lc-stage svg")).not.toBeNull();
    } finally {
      history.replaceState(null, "", "/");
    }
  });
});
