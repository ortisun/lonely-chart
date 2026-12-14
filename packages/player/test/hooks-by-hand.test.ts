// @vitest-environment jsdom
// Hooks opened by hand in the player (design 30, decision 16), on the fixtures
// `134-hooks-open-a-view-and-dive` and `139-bpmn-subprocess-dives-by-itself`: the marks over
// the stage, the cursor of the keyboard, Escape, the breadcrumb, focus, the outline's
// "In this view", the panel of exploring, the slide show and what is said.
import { afterEach, beforeEach, describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { themeFromTokens } from "@lonely-chart/renderer-svg";

import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { Player } from "../src/player.ts";

const theme = themeFromTokens(tokens);

function plan(name: string): Plan {
  const json = inject("plans")[name];
  if (!json) throw new Error(`no plan ${name}`);
  return JSON.parse(json) as Plan;
}

let frames: Array<FrameRequestCallback> = [];
function advance(now: number): void {
  const waiting = frames;
  frames = [];
  for (const callback of waiting) callback(now);
}

/** Play every motion by hand to its end. */
function settle(): void {
  advance(0);
  advance(5000);
}

let root: HTMLElement;
let player: Player | undefined;

beforeEach(() => {
  frames = [];
  globalThis.requestAnimationFrame = (callback) => frames.push(callback);
  globalThis.cancelAnimationFrame = () => {
    frames = [];
  };
  globalThis.ResizeObserver = class {
    observe(): void {}
    disconnect(): void {}
    unobserve(): void {}
  };
  root = document.createElement("div");
  document.body.append(root);
});

afterEach(() => {
  player?.dispose();
  player = undefined;
  root.remove();
});

const press = (key: string) => (document.activeElement ?? window).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
const status = () => root.querySelector(".lc-stage [aria-live]")?.textContent ?? "";
const marks = () => [...root.querySelectorAll<HTMLButtonElement>(".lc-mark")];
const mark = (hook: string) => root.querySelector<HTMLButtonElement>(`.lc-mark[data-hook="${hook}"]`) as HTMLButtonElement;
const crumbs = () => [...root.querySelectorAll(".lc-breadcrumb li")].map((item) => item.textContent);
const canvas = () => root.querySelector(".lc-stage svg") as SVGSVGElement;

describe("the hook marks", () => {
  test("show the hooks of the view on screen while the story is paused, with the words of their kind", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: false });
    expect(root.querySelector(".lc-marks")?.hasAttribute("hidden")).toBe(false);
    expect(marks().map((each) => each.getAttribute("aria-label"))).toEqual(["Diagram: The refund policy", "Zoom into: Process"]);
    expect(mark("into-the-process").dataset["kind"]).toBe("dive");
    // Not stops of the Tab key: the cursor and the outline reach them.
    expect(mark("check").tabIndex).toBe(-1);
    expect(player.hooks.map((hook) => hook.id)).toEqual(["check", "into-the-process"]);
  });

  test("hide while the story plays, and show again when it pauses", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: false });
    player.play();
    expect(root.querySelector(".lc-marks")?.hasAttribute("hidden")).toBe(true);
    player.pause();
    expect(root.querySelector(".lc-marks")?.hasAttribute("hidden")).toBe(false);
  });

  test("are listed in the outline under In this view, each a button that opens it", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: false });
    const outline = root.querySelector(".lc-outline") as HTMLElement;
    expect([...outline.querySelectorAll("h3")].map((heading) => heading.textContent)).toContain("In this view");
    const buttons = [...outline.querySelectorAll<HTMLButtonElement>("button[data-hook]")];
    expect(buttons.map((button) => button.textContent)).toEqual(["Diagram: The refund policy", "Zoom into: Process"]);
    buttons[0]?.click();
    expect(player.explored).toMatchObject({ entity: null, view: "journey", callout: "check" });
  });
});

describe("a callout opened by hand", () => {
  test("opens with a click, pauses the story, says so, and closes with Escape, then the story returns", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: false });
    player.play();
    player.pause();
    mark("check").click();
    expect(player.current.playing).toBe(false);
    expect(player.explored).toMatchObject({ entity: null, callout: "check" });
    expect(status()).toBe("Opened The refund policy.");
    // The panel of exploring stays hidden with no selection.
    expect(root.querySelector(".lc-explore")?.hasAttribute("hidden")).toBe(true);
    // The callout grows during 0.8 seconds; the marks wait for it.
    advance(0);
    advance(400);
    expect(root.querySelector(".lc-marks")?.hasAttribute("hidden")).toBe(true);
    advance(900);
    expect(mark("check").getAttribute("aria-expanded")).toBe("true");
    expect(mark("check").getAttribute("aria-label")).toBe("Diagram: The refund policy, opened");
    expect(mark("check").querySelector(".lc-mark-tick")).not.toBeNull();
    expect(root.querySelector('.lc-stage svg [data-key="hook/check/window"]')).not.toBeNull();
    canvas().focus();
    press("Escape");
    expect(status()).toBe("Closed The refund policy.");
    expect(player.explored).toMatchObject({ callout: null });
    settle();
    press("Escape");
    expect(player.explored).toBeNull();
    // The tick stays: the viewer opened it.
    expect(mark("check").querySelector(".lc-mark-tick")).not.toBeNull();
  });

  test("closes with a second click on its mark", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: false });
    mark("check").click();
    settle();
    mark("check").click();
    expect(player.explored).toMatchObject({ callout: null });
  });

  test("is a sheet over the lower half of a small stage", () => {
    const stage = () => root.querySelector(".lc-stage") as HTMLElement;
    player = new Player(root, plan("hooks"), theme, { reducedMotion: true });
    stage().getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 375, bottom: 600, width: 375, height: 600, toJSON: () => ({}) });
    // The stage is measured when it is resized.
    (player as unknown as { resize(): void }).resize();
    player.openHook("check");
    settle();
    const [x, y, width, height] = (canvas().getAttribute("viewBox") ?? "").split(" ").map(Number) as [number, number, number, number];
    expect(width / height).toBeCloseTo(375 / 600);
    const panel = root.querySelector('[data-key="hook/check/panel"]');
    expect(panel).not.toBeNull();
    expect(x).toBeLessThan(980);
    expect(y).toBeLessThan(440);
  });

  test("covers the marks of the hooks under its panel, as it covers their regions", () => {
    player = new Player(root, plan("refund-journey"), theme, { reducedMotion: true });
    player.jump("the-refund-page");
    player.seek(99_999);
    // The picture of the page stands over the boxes of the services and the check.
    expect(mark("the-page").hidden).toBe(false);
    expect(mark("the-services").hidden).toBe(true);
    expect(mark("into-the-process").hidden).toBe(true);
    // Closed, the sketch shows every mark again.
    mark("the-page").click();
    settle();
    expect(marks().map((each) => each.hidden)).toEqual([false, false, false]);
  });
});

describe("a dive by hand", () => {
  test("enters the view, shows the breadcrumb, moves the keyboard to the canvas, and rises back with Escape", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: false });
    mark("into-the-process").click();
    expect(player.explored?.view).toBe("process");
    expect(status()).toBe("Entered Process, inside Journey. Escape returns.");
    expect(document.activeElement).toBe(canvas());
    expect(crumbs()).toEqual(["Journey", "Process"]);
    expect(root.querySelector(".lc-breadcrumb [aria-current]")?.textContent).toBe("Process");
    settle();
    // The marks of the view entered.
    expect(marks().map((each) => each.dataset["hook"])).toEqual(["SubProcess_return", "rules"]);
    press("Escape");
    expect(status()).toBe("Back in Journey.");
    expect(player.explored).toEqual({ entity: null, view: "journey" });
    settle();
    expect(root.querySelector(".lc-breadcrumb")?.hasAttribute("hidden")).toBe(true);
    // The keyboard is back on the mark it dived through.
    expect(player.cursor?.key).toBe("hook:into-the-process");
  });

  test("goes two levels down, and a button of the breadcrumb rises to its view", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: true });
    player.openHook("into-the-process");
    settle();
    player.openHook("SubProcess_return");
    settle();
    expect(player.breadcrumb).toEqual(["Journey", "Process", "Check the return"]);
    const journey = root.querySelector<HTMLButtonElement>('.lc-breadcrumb button[data-level="0"]') as HTMLButtonElement;
    expect(journey.textContent).toBe("Journey");
    journey.click();
    expect(player.explored?.view).toBe("journey");
    expect(status()).toBe("Back in Journey.");
    settle();
    expect(player.cursor?.key).toBe("hook:into-the-process");
  });

  test("shows the story's own dives in the breadcrumb, which rises by hand", () => {
    player = new Player(root, plan("drill-downs"), theme, { reducedMotion: false });
    player.jump("inside-the-check");
    player.seek(99_999);
    expect(player.breadcrumb).toEqual(["Process", "Check the return", "Compare the photos"]);
    expect(crumbs()).toEqual(["Process", "Check the return", "Compare the photos"]);
    root.querySelector<HTMLButtonElement>('.lc-breadcrumb button[data-level="1"]')?.click();
    expect(player.explored?.view).toBe("process.SubProcess_return");
    expect(player.breadcrumb).toEqual(["Process", "Check the return"]);
    // Back to the story: the story's position did not move.
    player.returnToStory();
    expect(player.current.path.at(-1)).toBe("inside-the-check");
    expect(player.breadcrumb).toEqual(["Process", "Check the return", "Compare the photos"]);
  });
});

describe("the keyboard", () => {
  test("reaches a mark with the arrows, names it, and opens it with Enter", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: true });
    player.seek(99_999);
    canvas().focus();
    let guard = 0;
    while (player.cursor?.key !== "hook:check" && guard++ < 20) { press(guard % 2 ? "ArrowRight" : "ArrowDown"); }
    expect(player.cursor?.key).toBe("hook:check");
    expect(status()).toBe("Diagram: The refund policy.");
    expect(mark("check").classList.contains("lc-cursor")).toBe(true);
    press("Enter");
    expect(status()).toBe("Opened The refund policy.");
    // The keyboard stays on the mark, which shows again once the callout is open.
    settle();
    expect(player.cursor?.key).toBe("hook:check");
  });
});

describe("the panel of exploring", () => {
  test("lists the hooks that hang on the selection as buttons", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: true });
    player.jump("the-payment");
    player.seek(0);
    player.explore("payment");
    const panel = root.querySelector(".lc-explore") as HTMLElement;
    const buttons = [...panel.querySelectorAll<HTMLButtonElement>("ul button")].map((button) => button.textContent);
    expect(buttons).toContain("Zoom into: Process");
    expect(buttons).not.toContain("Diagram: The refund policy");
  });
});

describe("the slide show", () => {
  test("opens a hook on a click on its mark rather than going to the next slide", () => {
    player = new Player(root, plan("hooks"), theme, { reducedMotion: true });
    player.present("start");
    settle();
    player.pause();
    const scene = player.current.path.at(-1);
    mark("check").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(player.current.path.at(-1)).toBe(scene);
    expect(player.explored).toMatchObject({ callout: "check" });
    player.endPresentation();
  });
});
