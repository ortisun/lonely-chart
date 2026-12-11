// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { themeFromTokens } from "@lonely-chart/renderer-svg";
import { BLUE, Circle, RIGHT, Square, type Timeline, create, fadeOut, record, transform } from "@lonely-chart/visual-runtime";

import darkTokens from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { TimelinePlayer } from "../src/timeline-player.ts";

const theme = themeFromTokens(tokens);

// The clock of the test: animation frames run only when the test says so, at the time it
// gives, so that playing is as deterministic as seeking.
let frames: Array<FrameRequestCallback> = [];
function advance(now: number): void {
  const waiting = frames;
  frames = [];
  for (const callback of waiting) callback(now);
}

/** Four steps over 4.5 seconds: draw, transform, wait, leave. */
function timeline(): Timeline {
  return record((stage) => {
    const square = new Square({ color: BLUE });
    square.name = "shape";
    stage.nextSection("Draw");
    stage.play(create(square), { caption: "A square is drawn." });
    stage.nextSection("Change");
    stage.play(transform(square, new Circle().shift(RIGHT)), { caption: "It turns into a circle." });
    stage.wait(1.5);
    stage.play(fadeOut(square));
  });
}

let root: HTMLElement;
let player: TimelinePlayer;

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

const start = (reducedMotion = false) => {
  player = new TimelinePlayer(root, timeline(), theme, { title: "A shape", description: "A square turns into a circle.", reducedMotion });
  return player;
};
const text = (selector: string) => root.querySelector(selector)?.textContent ?? "";
const shape = () => root.querySelector<SVGPathElement>('svg path[data-key="shape"]');
const press = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
const sections = () => [...root.querySelectorAll<HTMLButtonElement>("nav button[data-section]")];

describe("the player of a timeline", () => {
  test("starts paused at the start, and says what the timeline is", () => {
    start();
    expect(text("h1")).toBe("A shape");
    expect(root.querySelector("svg")?.getAttribute("role")).toBe("img");
    expect(root.querySelector("svg")?.getAttribute("aria-label")).toBe("A shape. A square turns into a circle.");
    expect(player.current).toMatchObject({ timeMs: 0, playing: false, speed: 1, reverse: false });
    expect(text(".lc-clock")).toBe("0.0 / 4.5 s");
    expect(text(".lc-controls .lc-muted")).toBe("Step 1 of 4");
    expect(sections().map((button) => button.textContent)).toEqual(["Draw", "Change"]);
    expect(shape()).toBeNull();
  });

  test("plays with the clock of the page and stops at the end", () => {
    start();
    player.play();
    advance(1000);
    advance(1500);
    expect(player.current.timeMs).toBe(500);
    expect(shape()?.getAttribute("d")).toBeTruthy();
    expect(text(".lc-caption")).toBe("A square is drawn.");
    expect(text("button.lc-primary")).toBe("Pause");
    advance(2600);
    expect(text(".lc-caption")).toBe("It turns into a circle.");
    expect(sections()[1]?.getAttribute("aria-current")).toBe("step");
    advance(9000);
    expect(player.current).toMatchObject({ timeMs: 4500, playing: false });
    expect(text("button.lc-primary")).toBe("Play");
    expect(shape()).toBeNull();
    // Play at the end starts again from the start.
    player.toggle();
    expect(player.current).toMatchObject({ timeMs: 0, playing: true });
  });

  test("draws the same picture at a time, however it got there", () => {
    start();
    player.seek(1400);
    const sought = shape()?.getAttribute("d");
    player.seek(4000);
    player.seek(0);
    player.play();
    advance(0);
    advance(1400);
    expect(shape()?.getAttribute("d")).toBe(sought);
  });

  test("runs backward to the start, and at another speed", () => {
    start();
    player.seek(2000);
    player.setReverse(true);
    player.setSpeed(2);
    player.play();
    advance(0);
    advance(500);
    expect(player.current.timeMs).toBe(1000);
    advance(5000);
    expect(player.current).toMatchObject({ timeMs: 0, playing: false });
    expect(() => player.setSpeed(3)).toThrow(new RangeError("The speed 3 is not offered: choose 0.5, 1, 1.5 or 2."));
  });

  test("goes step by step, and to a section", () => {
    start();
    player.next();
    expect(player.current.timeMs).toBe(1000);
    player.next();
    player.next();
    player.next();
    expect(player.current.timeMs).toBe(4500);
    player.previous();
    expect(player.current.timeMs).toBe(3500);
    player.seek(3900);
    player.previous();
    expect(player.current.timeMs).toBe(3500);
    player.previous();
    expect(player.current.timeMs).toBe(2000);
    sections()[1]?.click();
    expect(player.current.timeMs).toBe(1000);
    expect(text(".lc-controls .lc-muted")).toBe("Step 2 of 4");
  });

  test("follows the keys of the player of a story", () => {
    start();
    press(" ");
    expect(player.current.playing).toBe(true);
    press("k");
    expect(player.current.playing).toBe(false);
    press("ArrowRight");
    expect(player.current.timeMs).toBe(1000);
    press("End");
    expect(player.current.timeMs).toBe(4500);
    press("Home");
    expect(player.current.timeMs).toBe(0);
    press(">");
    expect(player.current.speed).toBe(1.5);
    press("<");
    press("<");
    press("<");
    expect(player.current.speed).toBe(0.5);
    press("r");
    expect(player.current.reverse).toBe(true);
  });

  test("the slider seeks and pauses", () => {
    start();
    player.play();
    const slider = root.querySelector<HTMLInputElement>('input[type="range"]') as HTMLInputElement;
    expect(slider.max).toBe("4500");
    slider.value = "1500";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    expect(player.current).toMatchObject({ timeMs: 1500, playing: false });
    expect(slider.getAttribute("aria-valuetext")).toBe("1.5 of 4.5 seconds");
  });

  test("with reduced motion each step is shown as it ends", () => {
    start(true);
    expect(root.querySelector<HTMLInputElement>("#lc-reduce")?.checked).toBe(true);
    player.seek(100);
    const early = shape()?.getAttribute("d");
    player.seek(900);
    expect(shape()?.getAttribute("d")).toBe(early);
    expect(early?.endsWith("Z")).toBe(true);
    expect(text(".lc-caption")).toBe("A square is drawn.");
    player.setReducedMotion(false);
    expect(shape()?.getAttribute("d")).not.toBe(early);
  });

  test("draws the same frame in another theme, in its colors", () => {
    start();
    player.seek(1000);
    const light = shape()?.getAttribute("stroke");
    player.setTheme(themeFromTokens(darkTokens));
    expect(shape()?.getAttribute("stroke")).not.toBe(light);
    expect(shape()?.getAttribute("stroke")).toBe("#5aa9e6");
  });

  test("leaves nothing on the page when it is disposed", () => {
    start();
    player.play();
    player.dispose();
    expect(root.childElementCount).toBe(0);
    advance(100);
    press(" ");
    expect(player.current.playing).toBe(true);
    // Disposing again does nothing, which the end of each test relies on.
    player.dispose();
  });
});
