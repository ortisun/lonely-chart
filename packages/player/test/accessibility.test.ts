// @vitest-environment jsdom
// The accessibility checks of the player (the roadmap, "What closes any milestone"; design 2,
// verification 4): the criteria of WCAG 2.2 that a machine can judge on the DOM, run on every
// state of the page. Contrast is checked from the tokens in `theme.test.ts`; what needs a
// person, such as whether a sentence is clear, is left to the usability sessions.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, beforeEach, describe, expect, inject, test, vi } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { themeFromTokens } from "@lonely-chart/renderer-svg";

import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { offlineTemplate } from "../src/offline.ts";
import { showroomFile } from "../src/showroom/file.ts";
import { Player } from "../src/player.ts";

const theme = themeFromTokens(tokens);

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

/** The accessible name of an element, as far as these pages need: the parts of the algorithm they use. */
function nameOf(element: Element): string {
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    return labelledBy
      .split(/\s+/)
      .map((id) => element.ownerDocument.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
  }
  const label = element.getAttribute("aria-label");
  if (label) return label.trim();
  if (element.id) {
    const forLabel = element.ownerDocument.querySelector(`label[for="${element.id}"]`);
    if (forLabel) return (forLabel.textContent ?? "").trim();
  }
  const wrapping = element.closest("label");
  if (wrapping) return (wrapping.textContent ?? "").trim();
  if (element instanceof HTMLInputElement && element.type === "file") return "";
  return (element.textContent ?? "").trim();
}

/** Whether an element is hidden from everyone: by `hidden` or by an ancestor with it. */
function hidden(element: Element): boolean {
  return element.closest("[hidden]") !== null;
}

/**
 * The problems of a page, each with the criterion of WCAG 2.2 it breaks. Empty when it passes.
 */
function audit(root: ParentNode): string[] {
  const problems: string[] = [];
  const say = (criterion: string, element: Element, what: string) => {
    const tag = element.tagName.toLowerCase();
    const id = element.id ? `#${element.id}` : "";
    const cls = element.getAttribute("class") ? `.${element.getAttribute("class")?.split(" ")[0]}` : "";
    problems.push(`${criterion}: <${tag}${id}${cls}> ${what}`);
  };
  for (const element of root.querySelectorAll(FOCUSABLE)) {
    if (hidden(element)) continue;
    // A file input hidden behind its label is named by the label it is wrapped by or points at.
    if (element instanceof HTMLInputElement && element.type === "file") {
      const label = element.id ? element.ownerDocument.querySelector(`label[for="${element.id}"]`) : null;
      if (!label || (label.textContent ?? "").trim() === "") say("4.1.2 Name, Role, Value", element, "has no label");
      continue;
    }
    if (nameOf(element) === "") say("4.1.2 Name, Role, Value", element, "has no accessible name");
    const tabindex = Number(element.getAttribute("tabindex") ?? "0");
    if (tabindex > 0) say("2.4.3 Focus Order", element, `has tabindex ${tabindex}, which changes the order of the page`);
  }
  for (const element of root.querySelectorAll("[aria-pressed]")) {
    if (element.tagName !== "BUTTON") say("4.1.2 Name, Role, Value", element, "has aria-pressed but is not a button");
    if (!["true", "false", "mixed"].includes(element.getAttribute("aria-pressed") ?? "")) {
      say("4.1.2 Name, Role, Value", element, "has an aria-pressed that is not true, false or mixed");
    }
  }
  for (const element of root.querySelectorAll("[aria-current]")) {
    if (!["page", "step", "location", "date", "time", "true"].includes(element.getAttribute("aria-current") ?? "")) {
      say("4.1.2 Name, Role, Value", element, "has an aria-current value that is not one of ARIA's");
    }
  }
  for (const element of root.querySelectorAll("[aria-hidden='true']")) {
    if (element.matches(FOCUSABLE) || element.querySelector(FOCUSABLE)) {
      say("4.1.2 Name, Role, Value", element, "is hidden from screen readers but holds something focusable");
    }
  }
  for (const element of root.querySelectorAll("[aria-haspopup='menu']")) {
    const menu = element.ownerDocument.getElementById(element.getAttribute("aria-controls") ?? "");
    if (element.tagName !== "BUTTON") say("4.1.2 Name, Role, Value", element, "opens a menu but is not a button");
    if (menu?.getAttribute("role") !== "menu") say("4.1.2 Name, Role, Value", element, "opens a menu it does not point at with aria-controls");
    const expanded = element.getAttribute("aria-expanded");
    if (menu && expanded !== String(!hidden(menu))) say("4.1.2 Name, Role, Value", element, `says aria-expanded="${expanded}" of a menu that is ${hidden(menu) ? "closed" : "open"}`);
  }
  for (const menu of root.querySelectorAll("[role='menu']")) {
    if ([...menu.children].some((item) => item.getAttribute("role") !== "menuitem")) say("1.3.1 Info and Relationships", menu, "holds something that is not a menu item");
    if (nameOf(menu) === "") say("4.1.2 Name, Role, Value", menu, "is a menu without a name");
  }
  const ids = new Map<string, number>();
  for (const element of root.querySelectorAll("[id]")) ids.set(element.id, (ids.get(element.id) ?? 0) + 1);
  for (const [id, count] of ids) {
    if (count > 1) problems.push(`4.1.2 Name, Role, Value: the id "${id}" is used ${count} times, so a label or a reference finds the wrong one`);
  }
  const headings = [...root.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter((heading) => !hidden(heading));
  const ones = headings.filter((heading) => heading.tagName === "H1");
  if (ones.length !== 1) problems.push(`1.3.1 Info and Relationships: the page has ${ones.length} first-level headings, not one`);
  let level = 0;
  for (const heading of headings) {
    const next = Number(heading.tagName.slice(1));
    if (next > level + 1) say("1.3.1 Info and Relationships", heading, `skips from level ${level} to level ${next}`);
    if ((heading.textContent ?? "").trim() === "" && !heading.hasAttribute("aria-live")) say("2.4.6 Headings and Labels", heading, "is empty");
    level = next;
  }
  for (const region of root.querySelectorAll("nav, section[aria-label], [role='group'], [role='toolbar']")) {
    if (hidden(region)) continue;
    if (nameOf(region) === "" || (region.tagName === "NAV" && !region.hasAttribute("aria-label"))) {
      say("1.3.1 Info and Relationships", region, "is a region without a name");
    }
  }
  return problems;
}

function plan(name: string): Plan {
  const json = inject("plans")[name];
  if (!json) throw new Error(`no plan ${name}`);
  return JSON.parse(json) as Plan;
}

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
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {} })) as unknown as typeof window.matchMedia;
});

let player: Player | null = null;
afterEach(() => {
  player?.dispose();
  player = null;
});

const root = () => document.getElementById("app") as HTMLElement;

describe("the accessibility checks", () => {
  test("find what they look for on a page that breaks each rule", () => {
    root().innerHTML = `
      <h2>No first heading</h2><h4>A skipped level</h4>
      <button></button><button tabindex="2">Second</button>
      <span aria-pressed="true">Not a button</span>
      <div aria-hidden="true"><button>Hidden yet focusable</button></div>
      <p id="twice"></p><p id="twice"></p>
      <nav></nav>
      <button aria-haspopup="menu" aria-expanded="false">Menu</button><ul role="menu"><li>Not an item</li></ul>`;
    expect(audit(root())).toEqual([
      "4.1.2 Name, Role, Value: <button> has no accessible name",
      "2.4.3 Focus Order: <button> has tabindex 2, which changes the order of the page",
      "4.1.2 Name, Role, Value: <span> has aria-pressed but is not a button",
      "4.1.2 Name, Role, Value: <div> is hidden from screen readers but holds something focusable",
      "4.1.2 Name, Role, Value: <button> opens a menu it does not point at with aria-controls",
      "1.3.1 Info and Relationships: <ul> holds something that is not a menu item",
      '4.1.2 Name, Role, Value: the id "twice" is used 2 times, so a label or a reference finds the wrong one',
      "1.3.1 Info and Relationships: the page has 0 first-level headings, not one",
      "1.3.1 Info and Relationships: <h2> skips from level 0 to level 2",
      "1.3.1 Info and Relationships: <h4> skips from level 2 to level 4",
      "1.3.1 Info and Relationships: <nav> is a region without a name",
    ]);
  });

  test("pass on the player in each of its states", () => {
    player = new Player(root(), plan("osi-model"), theme, { reducedMotion: false });
    expect(audit(document), "at the start").toEqual([]);
    root().querySelector<HTMLButtonElement>("[aria-haspopup='menu']")?.click();
    expect(audit(document), "with the export menu open").toEqual([]);
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    player.jump("down-the-sender");
    player.seek(99_999);
    expect(audit(document), "at the end of a scene").toEqual([]);
    player.explore("transport");
    expect(audit(document), "exploring").toEqual([]);
    player.explore("tcp-ip-transport");
    expect(audit(document), "exploring another view").toEqual([]);
    player.returnToStory();
    player.dispose();
    player = new Player(root(), plan("checkpoints-and-choices"), theme, { reducedMotion: true });
    player.seek(99_999);
    expect(root().querySelector(".lc-choices")?.hasAttribute("hidden")).toBe(false);
    expect(audit(document), "offering choices").toEqual([]);
  });

  test("pass on the player inside another page in each of its states", () => {
    player = new Player(root(), plan("osi-model"), theme, { reducedMotion: false, embedded: true });
    expect(audit(document), "waiting").toEqual([]);
    player.openOutline();
    expect(audit(document), "with the outline open").toEqual([]);
    player.explore("transport");
    expect(audit(document), "exploring").toEqual([]);
  });

  test("pass on the slide show in each of its states", () => {
    player = new Player(root(), plan("osi-model"), theme, { reducedMotion: false });
    const key = (name: string) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    key("F5");
    expect(player.presentation).not.toBeNull();
    expect(audit(document), "presenting").toEqual([]);
    key("F1");
    expect(audit(document), "with the shortcuts open").toEqual([]);
    key("F1");
    key("b");
    expect(audit(document), "on a black screen").toEqual([]);
    key("b");
    key("End");
    key("Enter");
    key("Enter");
    expect(player.presentation?.curtain).toBe("end");
    expect(audit(document), "at the end of the show").toEqual([]);
    key("Escape");
    expect(audit(document), "after the show").toEqual([]);
  });

  test("pass on the page without a plan, with a message, and under the invitation to drop", async () => {
    await import("../src/main.ts");
    expect(audit(document), "the empty state").toEqual([]);
    const drop = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(drop, "dataTransfer", { value: { types: ["Files"], files: [new File(["x"], "notes.txt")] } });
    document.dispatchEvent(drop);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(audit(document), "a message").toEqual([]);
    const enter = new Event("dragenter", { bubbles: true, cancelable: true });
    Object.defineProperty(enter, "dataTransfer", { value: { types: ["Files"], files: [] } });
    document.dispatchEvent(enter);
    expect(audit(document), "the invitation").toEqual([]);
  });

  test("pass on the page of timelines in each of its states", async () => {
    history.replaceState(null, "", "?timeline=pythagoras");
    await import("../src/timelines-main.ts");
    const timelines = (window as unknown as { lonelyChart: { seek(timeMs: number): void; setReducedMotion(on: boolean): void } }).lonelyChart;
    expect(document.querySelector("h1")?.textContent).toBe("The theorem of Pythagoras");
    expect(audit(document), "at the start").toEqual([]);
    timelines.seek(2000);
    expect(document.querySelector(".lc-caption")?.textContent).not.toBe("");
    expect(audit(document), "while a step plays").toEqual([]);
    timelines.setReducedMotion(true);
    timelines.seek(99_999);
    expect(audit(document), "at the end, with reduced motion").toEqual([]);
  });

  test("pass on the page of timelines when the address names no timeline of the gallery", async () => {
    history.replaceState(null, "", "?timeline=none-of-them");
    await import("../src/timelines-main.ts");
    expect(document.querySelector("h1")?.textContent).toBe("No timeline has this name");
    expect(audit(document), "a message").toEqual([]);
    history.replaceState(null, "", location.pathname);
  });

  test("find the language of every page given in its first element (3.1.1 Language of Page)", () => {
    const pages = {
      "the showroom, at / of pnpm player": readFileSync(resolve(import.meta.dirname, "../index.html"), "utf8"),
      "the player of a story": readFileSync(resolve(import.meta.dirname, "../play.html"), "utf8"),
      "the offline showroom": showroomFile({ script: "", style: "", scriptHash: "a", styleHash: "b" }),
      "the page of timelines": readFileSync(resolve(import.meta.dirname, "../timelines.html"), "utf8"),
      "the offline file": offlineTemplate({ script: "", style: "", scriptHash: "a", styleHash: "b" }),
      "a page of serve": readFileSync(resolve(import.meta.dirname, "../../../apps/cli/src/serve.rs"), "utf8"),
    };
    for (const [page, text] of Object.entries(pages)) {
      expect(text, page).toMatch(/<html lang=\\?"en\\?">/);
    }
  });
});
