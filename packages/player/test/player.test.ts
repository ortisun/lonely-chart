// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { themeFromTokens } from "@lonely-chart/renderer-svg";

import darkTokens from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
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

  test("changes its theme without losing its place or stopping", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    player.jump("down-the-sender");
    player.seek(1200);
    player.play();
    const before = player.current;
    player.setTheme(themeFromTokens(darkTokens));
    expect(player.current).toEqual(before);
    expect(root.querySelector("svg > rect")?.getAttribute("fill")).toBe("#15181e");
  });

  test("plays at the speed the viewer chooses, from the menu or the keyboard", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const speed = root.querySelector<HTMLSelectElement>("select.lc-speed");
    expect(speed?.value).toBe("1");
    expect([...(speed?.options ?? [])].map((option) => option.textContent)).toEqual(["0.5×", "1×", "1.5×", "2×"]);
    player.setSpeed(2);
    player.play();
    advance(0);
    advance(1000);
    expect(player.current.timeMs).toBe(2000);
    expect(speed?.value).toBe("2");
    press(">"); // already the fastest
    expect(player.current.speed).toBe(2);
    press("<");
    press("<");
    expect(player.current.speed).toBe(1);
    advance(1500);
    expect(player.current.timeMs).toBe(2500);
    if (speed) {
      speed.value = "0.5";
      speed.dispatchEvent(new Event("change"));
    }
    expect(player.current.speed).toBe(0.5);
    advance(2500);
    expect(player.current.timeMs).toBe(3000);
    expect(() => player.setSpeed(3)).toThrow("The speed 3 is not offered: choose 0.5, 1, 1.5 or 2.");
  });

  test("plays backward through the scenes of the path and stops at the start of the story", () => {
    const osi = plan("osi-model");
    const first = osi.stories[0]?.scenes[0]?.durationMs ?? 0;
    player = new Player(root, osi, theme, { reducedMotion: false });
    const reverse = [...root.querySelectorAll("button")].find((button) => button.textContent === "Reverse");
    expect(reverse?.getAttribute("aria-pressed")).toBe("false");
    // At the start of the story there is nothing behind.
    player.setReverse(true);
    player.play();
    expect(player.current.playing).toBe(false);
    press("r");
    expect(player.current.reverse).toBe(false);
    player.next();
    player.seek(500);
    press("r");
    expect(reverse?.getAttribute("aria-pressed")).toBe("true");
    player.play();
    advance(0);
    advance(400);
    expect(player.current).toMatchObject({ path: ["seven-layers", "two-hosts"], timeMs: 100 });
    advance(600); // past the start of "Two hosts": the end of the scene before
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: first, playing: true });
    expect(scenes()[0]?.getAttribute("aria-current")).toBe("step");
    advance(600 + first + 100); // past the start of the story
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0, playing: false });
  });

  test("hides the choices while it plays backward through the end of a scene", () => {
    player = new Player(root, plan("checkpoints-and-choices"), theme, { reducedMotion: false });
    const choices = root.querySelector<HTMLElement>(".lc-choices");
    player.choose("failure");
    player.seek(100);
    player.setReverse(true);
    player.play();
    advance(0);
    advance(200);
    expect(player.current.path).toEqual(["scheduling"]);
    expect(player.current.playing).toBe(true);
    expect(choices?.hidden).toBe(true);
  });

  test("moves between the objects of the canvas with the arrow keys, and says what each is", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const canvas = root.querySelector<SVGSVGElement>(".lc-stage svg") as SVGSVGElement;
    const status = root.querySelector(".lc-stage .lc-visually-hidden");
    const ring = () => canvas.querySelector("[data-cursor]");
    const on = (key: string) => canvas.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    player.jump("down-the-sender");
    player.seek(99_999);
    expect(canvas.getAttribute("tabindex")).toBe("0");
    // Reaching the canvas with the keyboard puts the cursor on the first object.
    canvas.focus();
    expect(player.cursor?.name).toBe("Sender");
    expect(status?.textContent).toBe("Sender.");
    expect(ring()?.hasAttribute("display")).toBe(false);
    on("ArrowDown");
    on("ArrowDown");
    expect(status?.textContent).toBe("Presentation.");
    // On the canvas the arrows move the cursor, never the story.
    expect(player.current.path.at(-1)).toBe("down-the-sender");
    for (let step = 0; step < 5; step += 1) on("ArrowDown");
    on("ArrowRight");
    expect(status?.textContent).toBe("The message: 0110 1001 0011 1010 1100 0101, pointed at.");
    on("ArrowDown");
    expect(status?.textContent).toBe("The cable between the two hosts.");
    on("ArrowDown");
    expect(status?.textContent).toBe("Nothing further down. The cable between the two hosts.");
    // Leaving the canvas hides the ring and keeps the place; coming back says where it is.
    canvas.blur();
    expect(ring()?.getAttribute("display")).toBe("none");
    canvas.focus();
    expect(status?.textContent).toBe("The cable between the two hosts.");
    // Away from the canvas the arrows go back to moving between scenes.
    canvas.blur();
    press("ArrowLeft");
    expect(player.current.timeMs).toBe(0);
  });

  test("opens the outline with O, and follows the cursor into a scene with fewer objects", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const canvas = root.querySelector<SVGSVGElement>(".lc-stage svg") as SVGSVGElement;
    canvas.focus();
    expect(player.cursor).toBeNull();
    expect(root.querySelector(".lc-stage .lc-visually-hidden")?.textContent).toBe("Nothing is shown on the canvas yet.");
    player.seek(99_999);
    expect(player.moveCursor("down")?.name).toBe("The seven layers of the OSI model");
    player.jump("two-hosts");
    player.seek(99_999);
    // The title is not in this scene: the next arrow starts again from the first object.
    expect(player.cursor).toBeNull();
    press("o");
    expect(document.activeElement).toBe(root.querySelector(".lc-outline"));
  });

  test("refuses a plan without a story with a sentence", () => {
    const empty = { ...plan("osi-model"), stories: [] };
    expect(() => new Player(root, empty, theme, { reducedMotion: false })).toThrow(
      "This plan has no story to play.",
    );
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
  });
});
