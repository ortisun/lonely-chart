// @vitest-environment jsdom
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

// The clock of the test: animation frames run only when the test says so, at the time it
// gives, so that playing is as deterministic as seeking.
let frames: Array<FrameRequestCallback> = [];
function advance(now: number): void {
  const waiting = frames;
  frames = [];
  for (const callback of waiting) callback(now);
}

let root: HTMLElement;
let player: Player;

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
  player.dispose();
  root.remove();
});

const text = (selector: string) => root.querySelector(selector)?.textContent ?? "";
const scenes = () => [...root.querySelectorAll<HTMLButtonElement>("nav button[data-scene]")];
const press = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

describe("the player", () => {
  test("starts at the first scene, paused, and lists every scene", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    expect(text("h1")).toBe("The OSI model, and what TCP/IP implements");
    expect(scenes().map((button) => button.textContent)).toEqual([
      "Seven layers",
      "Two hosts",
      "Down the sender",
      "Across the cable",
      "Up the receiver",
      "What tcp ip implements",
    ]);
    expect(scenes()[0]?.getAttribute("aria-current")).toBe("step");
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0, playing: false });
    expect(root.querySelector(".lc-outline h2")?.getAttribute("aria-live")).toBe("polite");
  });

  test("plays on one clock and goes on to the next scene", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    player.play();
    advance(1000); // the first frame sets the origin of the clock
    advance(2000);
    expect(player.current.timeMs).toBe(1000);
    expect(root.querySelectorAll("[data-key]").length).toBeGreaterThan(0);
    advance(5400); // past the 4,300 ms of the first scene
    expect(player.current.path).toEqual(["seven-layers", "two-hosts"]);
    expect(player.current.timeMs).toBe(0);
    expect(scenes()[1]?.getAttribute("aria-current")).toBe("step");
  });

  test("answers the keyboard: Space, the arrows and Home", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press(" ");
    expect(player.current.playing).toBe(true);
    press(" ");
    expect(player.current.playing).toBe(false);
    press("ArrowRight");
    press("ArrowRight");
    expect(player.current.path.at(-1)).toBe("down-the-sender");
    player.seek(2000);
    press("ArrowLeft"); // past the start of a scene: back to its start
    expect(player.current).toMatchObject({ timeMs: 0 });
    expect(player.current.path.at(-1)).toBe("down-the-sender");
    press("ArrowLeft"); // at its start: to the scene before
    expect(player.current.path.at(-1)).toBe("two-hosts");
    press("Home");
    expect(player.current.path).toEqual(["seven-layers"]);
  });

  test("offers the choices at the end of a scene and follows the one taken", () => {
    player = new Player(root, plan("checkpoints-and-choices"), theme, { reducedMotion: false });
    const choices = root.querySelector<HTMLElement>(".lc-choices");
    expect(choices?.hidden).toBe(true);
    player.play();
    advance(0);
    advance(10_000); // playing stops at the end of a scene that ends in a choice
    expect(player.current.playing).toBe(false);
    expect(player.current.path).toEqual(["scheduling"]);
    expect(choices?.hidden).toBe(false);
    const buttons = [...(choices?.querySelectorAll("button") ?? [])];
    expect(buttons.map((button) => button.textContent)).toEqual(["What if the Pod fails?", "Continue"]);
    buttons[0]?.click();
    expect(player.current.path).toEqual(["scheduling", "failure"]);
    expect(choices?.hidden).toBe(true);
    // The keyboard stays where the viewer goes on.
    expect(document.activeElement?.textContent).toBe("Play");
  });

  test("jumps to a scene by the path that reaches it", () => {
    player = new Player(root, plan("checkpoints-and-choices"), theme, { reducedMotion: false });
    scenes()[2]?.click();
    expect(player.current.path).toEqual(["scheduling", "summary"]);
  });

  test("seeks inside the bounds of the scene and draws text as text", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: true });
    player.seek(-50);
    expect(player.current.timeMs).toBe(0);
    player.seek(99_999);
    expect(player.current.timeMs).toBe(4300);
    expect(root.querySelector<HTMLInputElement>("#lc-reduce")?.checked).toBe(true);
    expect(text(".lc-outline p")).toContain("Application");
    expect(root.querySelectorAll("script, foreignObject").length).toBe(0);
  });

  test("refuses a plan without a story with a sentence", () => {
    const empty = { ...plan("osi-model"), stories: [] };
    expect(() => new Player(root, empty, theme, { reducedMotion: false })).toThrow(
      "This plan has no story to play.",
    );
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
  });
});
