// @vitest-environment jsdom
// The slide show of the player, after PowerPoint's: the key map, entering and leaving, full
// screen and its fallback to the whole window, the black and white screens, a number then
// Enter, the toolbar, the overlay of the shortcuts and the pointer.
import { afterEach, beforeEach, describe, expect, inject, test, vi } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { themeFromTokens } from "@lonely-chart/renderer-svg";

import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { Player } from "../src/player.ts";
import { IDLE_MS, SLIDE_SHOW_SHORTCUTS, slideShowCommand } from "../src/presentation.ts";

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
  vi.useRealTimers();
  delete (root as { requestFullscreen?: unknown }).requestFullscreen;
  Reflect.deleteProperty(document, "fullscreenElement");
  Reflect.deleteProperty(document, "exitFullscreen");
});

/** Press a key where the focus is, as a browser sends it; returns whether its default was prevented. */
function press(key: string, modifiers: Partial<Pick<KeyboardEvent, "shiftKey" | "ctrlKey">> = {}): boolean {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...modifiers });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event.defaultPrevented;
}

const status = () => root.querySelector(".lc-stage .lc-visually-hidden")?.textContent ?? "";
const bar = (name: string) => [...root.querySelectorAll<HTMLButtonElement>(".lc-show-bar button")].find((button) => button.textContent === name) as HTMLButtonElement;
const header = (name: string) => [...root.querySelectorAll<HTMLButtonElement>("header button")].find((button) => button.textContent === name) as HTMLButtonElement;
const scene = () => player?.current.path.at(-1);

/** A Fullscreen API that grants every request, as a browser does after a key or a click. */
function grantFullscreen(): { requests: number; exits: number } {
  const calls = { requests: 0, exits: 0 };
  let element: Element | null = null;
  Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => element });
  Object.defineProperty(document, "exitFullscreen", {
    configurable: true,
    value: () => {
      calls.exits += 1;
      element = null;
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    },
  });
  root.requestFullscreen = () => {
    calls.requests += 1;
    element = root;
    document.dispatchEvent(new Event("fullscreenchange"));
    return Promise.resolve();
  };
  return calls;
}

describe("the keys of a slide show", () => {
  const key = (name: string, modifiers: Partial<KeyboardEvent> = {}) =>
    slideShowCommand({ key: name, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...modifiers });

  test("follow PowerPoint's Slide Show, the keys of a pager among them", () => {
    for (const name of ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter", "n", "N"]) expect(key(name), name).toBe("next");
    for (const name of ["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p", "P"]) expect(key(name), name).toBe("previous");
    expect([key("Home"), key("End")]).toEqual(["first", "last"]);
    expect([key("b"), key("B"), key(".")]).toEqual(["black", "black", "black"]);
    expect([key("w"), key("W"), key(",")]).toEqual(["white", "white", "white"]);
    expect([key("F1"), key("?", { shiftKey: true })]).toEqual(["help", "help"]);
    expect(key("Escape")).toBe("end");
    expect([key("a"), key("h", { ctrlKey: true }), key("a", { ctrlKey: true })]).toEqual(["toggle-pointer", "hide-pointer", "show-pointer"]);
    expect([key("3"), key("0")]).toEqual(["digit", "digit"]);
    // F5 inside the show is taken and does nothing, so a pager's press never reloads the page.
    expect(key("F5")).toBe("ignore");
    // Keys that are not the show's, and the browser's own shortcuts, are left alone.
    expect([key("x"), key("-"), key("g"), key("r", { metaKey: true }), key("ArrowRight", { altKey: true })]).toEqual([null, null, null, null, null]);
  });

  test("are listed, every one, in the overlay of the shortcuts", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const rows = [...root.querySelectorAll(".lc-show-help tbody tr")].map((row) => row.textContent);
    expect(rows).toHaveLength(SLIDE_SHOW_SHORTCUTS.length);
    expect(rows[0]).toBe("Right, Down, Page Down, Space, Enter, N, a clickNext: play the scene, complete it while it plays, or go on to the next scene");
    expect(rows.at(-1)).toBe("EscapeEnd the show");
  });
});

describe("a slide show", () => {
  test("starts from the header or F5, fills the window when there is no full screen, and ends with Escape", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const present = header("Present");
    expect(present.getAttribute("aria-keyshortcuts")).toBe("F5");
    expect(header("From this scene").getAttribute("aria-keyshortcuts")).toBe("Shift+F5");
    player.jump("two-hosts");
    player.setReverse(true);
    present.focus();
    present.click();
    // jsdom has no Fullscreen API, like a frame without allowfullscreen: the whole window.
    expect(player.presentation).toMatchObject({ screen: "window", curtain: null, help: false, counter: "Scene 1 of 6" });
    expect(root.classList.contains("lc-presenting")).toBe(true);
    expect(root.querySelector<HTMLElement>(".lc-show")?.hidden).toBe(false);
    expect(document.activeElement).toBe(root.querySelector(".lc-show"));
    expect(status()).toBe(
      "Presenting The OSI model, and what TCP/IP implements in the whole window, since this browser has no full screen here. Scene 1 of 6: Seven layers. Press F1 for the shortcuts, Escape to end the show.",
    );
    // From the start: the first scene plays forward, whatever the direction before.
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0, playing: true, reverse: false });
    expect(root.querySelector(".lc-stage svg")?.getAttribute("aria-label")).toBe("The canvas of The OSI model, and what TCP/IP implements, presented as a slide show.");
    expect(press("Escape")).toBe(true);
    expect(player.presentation).toBeNull();
    expect(root.classList.contains("lc-presenting")).toBe(false);
    expect(root.querySelector<HTMLElement>(".lc-show")?.hidden).toBe(true);
    expect(player.current).toMatchObject({ playing: false, reverse: true });
    expect(document.activeElement).toBe(present);
    expect(status()).toBe("The show ended at scene 1 of 6: Seven layers.");
    expect(root.querySelector(".lc-stage svg")?.getAttribute("aria-label")).toContain("The arrow keys move between its objects");
    press("F5");
    expect(player.presentation).not.toBeNull();
  });

  test("asks the browser for full screen on the player, and ends when the browser leaves it", async () => {
    const calls = grantFullscreen();
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    player.jump("down-the-sender");
    player.seek(1500);
    expect(press("F5", { shiftKey: true })).toBe(true);
    await Promise.resolve();
    expect(calls.requests).toBe(1);
    expect(player.presentation?.screen).toBe("fullscreen");
    // From the current scene, from its start.
    expect(player.current).toMatchObject({ timeMs: 0, playing: true });
    expect(scene()).toBe("down-the-sender");
    // Escape, F11 or a gesture of the system: the browser leaves full screen, and the show ends.
    (document as unknown as { exitFullscreen(): Promise<void> }).exitFullscreen();
    expect(player.presentation).toBeNull();
    expect(scene()).toBe("down-the-sender");
    // Ending from the toolbar leaves full screen too.
    press("F5");
    await Promise.resolve();
    bar("End show").click();
    expect(calls.exits).toBe(2);
    expect(player.presentation).toBeNull();
  });

  test("fills the window when the browser refuses full screen, and says so", async () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    root.requestFullscreen = () => Promise.reject(new TypeError("Permissions check failed"));
    press("F5");
    await Promise.resolve();
    await Promise.resolve();
    expect(player.presentation?.screen).toBe("window");
    expect(status()).toContain("in the whole window, since the browser did not allow full screen");
  });

  test("goes on scene by scene: Next completes a scene that plays, then plays the next one", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    advance(0);
    advance(1000);
    expect(player.current).toMatchObject({ timeMs: 1000, playing: true });
    press("ArrowRight"); // during the animation: completes it, as PowerPoint does
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 4300, playing: false });
    press("PageDown"); // at its end: the next scene, which plays
    expect(player.current).toMatchObject({ path: ["seven-layers", "two-hosts"], timeMs: 0, playing: true });
    expect(status()).toBe("Scene 2 of 6: Two hosts.");
    expect(bar("Previous").parentElement?.querySelector(".lc-show-counter")?.textContent).toBe("Scene 2 of 6");
    // A scene waits at its end for the next press instead of going on.
    advance(10_000);
    advance(30_000);
    expect(player.current).toMatchObject({ path: ["seven-layers", "two-hosts"], playing: false });
    for (const name of [" ", "Enter", "n", "ArrowDown"]) {
      press(name);
      if (player.current.playing) press(name);
    }
    expect(scene()).toBe("what-tcp-ip-implements");
  });

  test("goes back to the scene before as it ends, and to the first, the last, or a numbered scene", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    press("End");
    expect(player.current).toMatchObject({ timeMs: 0, playing: true });
    expect(scene()).toBe("what-tcp-ip-implements");
    press("PageUp");
    expect(player.current).toMatchObject({ playing: false });
    expect(scene()).toBe("up-the-receiver");
    expect(player.current.timeMs).toBe(plan("osi-model").stories[0]?.scenes[4]?.durationMs);
    for (const name of ["ArrowLeft", "ArrowUp", "Backspace", "p"]) press(name);
    expect(scene()).toBe("seven-layers");
    press("p"); // at the first scene: its start
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0 });
    press("3");
    expect(root.querySelector(".lc-show-typed")?.textContent).toBe("Go to scene 3: press Enter");
    press("Enter");
    expect(scene()).toBe("down-the-sender");
    expect(player.current.playing).toBe(true);
    expect(root.querySelector<HTMLElement>(".lc-show-typed")?.hidden).toBe(true);
    press("9");
    press("Enter");
    expect(status()).toBe("There is no scene 9: this story has 6 scenes.");
    expect(scene()).toBe("down-the-sender");
    // Another key forgets the number and does what it does.
    press("1");
    press("Home");
    expect(player.current.path).toEqual(["seven-layers"]);
    press("Enter");
    expect(player.current.timeMs).toBe(4300);
  });

  test("advances on a click on the stage, even on an entity, which it does not explore", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    player.goToScene(2);
    press("Enter");
    const transport = root.querySelector('.lc-stage svg [data-key="transport"] *') as Element;
    expect(transport).not.toBeNull();
    transport.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(player.current.exploring).toBeNull();
    expect(scene()).toBe("across-the-cable");
    press("Escape");
    // Outside the show a click explores again.
    root.querySelector('.lc-stage svg [data-key="physical"] *')?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(player.current.exploring).toBe("physical");
  });

  test("covers the stage with black or white until any key, which does nothing else", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    advance(0);
    advance(500);
    const curtain = root.querySelector<HTMLElement>(".lc-show-curtain") as HTMLElement;
    press("b");
    expect(player.presentation?.curtain).toBe("black");
    expect(curtain.hidden).toBe(false);
    expect(curtain.dataset["curtain"]).toBe("black");
    expect(bar("Black screen").getAttribute("aria-pressed")).toBe("true");
    expect(status()).toBe("Black screen. Press any key to return.");
    // The story waits behind the screen.
    expect(player.current.playing).toBe(false);
    press("ArrowRight");
    expect(player.presentation?.curtain).toBeNull();
    expect(curtain.hidden).toBe(true);
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 500, playing: true });
    press(",");
    expect(curtain.dataset["curtain"]).toBe("white");
    press("w");
    expect(player.presentation?.curtain).toBeNull();
    press(".");
    curtain.click();
    expect(player.presentation?.curtain).toBeNull();
    // A modifier alone does not lift it.
    press("B");
    press("Shift");
    expect(player.presentation?.curtain).toBe("black");
    press("Escape");
    expect(player.presentation).toBeNull();
  });

  test("shows the end of the show after the last scene, and leaves on the next press", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    press("End");
    press("Enter");
    press("Enter");
    expect(player.presentation?.curtain).toBe("end");
    expect(root.querySelector(".lc-show-curtain p")?.textContent).toBe("End of the show. Press Next or click to leave, Previous to go back, or Escape.");
    press("ArrowLeft");
    expect(player.presentation?.curtain).toBeNull();
    expect(scene()).toBe("what-tcp-ip-implements");
    press("ArrowRight");
    press("ArrowRight");
    expect(player.presentation).toBeNull();
  });

  test("offers a choice where a scene ends in one, and plays the scene chosen", () => {
    player = new Player(root, plan("checkpoints-and-choices"), theme, { reducedMotion: false });
    press("F5");
    press("Enter");
    press("Enter");
    const choices = [...root.querySelectorAll<HTMLButtonElement>(".lc-choices button")];
    expect(choices.map((button) => button.textContent)).toEqual(["What if the Pod fails?", "Continue"]);
    expect(document.activeElement).toBe(choices[0]);
    expect(status()).toBe("Choose what comes next: What if the Pod fails?, or Continue.");
    // Enter on the focused choice takes it, rather than Next.
    press("Enter");
    expect(choices[0]?.isConnected).toBe(true);
    choices[0]?.click();
    expect(player.current).toMatchObject({ path: ["scheduling", "failure"], playing: true });
    expect(document.activeElement).toBe(root.querySelector(".lc-show"));
  });

  test("has a toolbar whose every control works", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    expect([...root.querySelectorAll(".lc-show-bar button")].map((button) => button.textContent)).toEqual(["Previous", "Next", "Black screen", "Shortcuts", "End show"]);
    expect(root.querySelector(".lc-show-bar")?.getAttribute("aria-label")).toBe("Slide show controls");
    bar("Next").click();
    expect(player.current.timeMs).toBe(4300);
    bar("Next").click();
    expect(scene()).toBe("two-hosts");
    bar("Previous").click();
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 4300 });
    bar("Black screen").click();
    expect(player.presentation?.curtain).toBe("black");
    bar("Black screen").click();
    expect(player.presentation?.curtain).toBeNull();
    bar("Shortcuts").click();
    expect(player.presentation?.help).toBe(true);
    expect(bar("Shortcuts").getAttribute("aria-expanded")).toBe("true");
    root.querySelector<HTMLButtonElement>(".lc-show-help button")?.click();
    expect(player.presentation?.help).toBe(false);
    bar("End show").click();
    expect(player.presentation).toBeNull();
  });

  test("opens the shortcuts with F1 or ?, keeps the focus in them, and closes them", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    const help = root.querySelector<HTMLElement>(".lc-show-help") as HTMLElement;
    const close = help.querySelector("button") as HTMLButtonElement;
    expect(press("F1")).toBe(true);
    expect(help.hidden).toBe(false);
    expect(help.getAttribute("role")).toBe("dialog");
    expect(help.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(close);
    press("Tab");
    expect(document.activeElement).toBe(close);
    // Under the overlay the story does not move.
    const before = player.current;
    press("ArrowRight");
    press("b");
    expect(player.current).toEqual(before);
    expect(player.presentation?.curtain).toBeNull();
    press("?", { shiftKey: true });
    expect(help.hidden).toBe(true);
    expect(document.activeElement).toBe(root.querySelector(".lc-show"));
    press("F1");
    // Escape closes the overlay first; in full screen the browser also leaves full screen.
    press("Escape");
    expect(help.hidden).toBe(true);
    expect(player.presentation).not.toBeNull();
  });

  test("hides the pointer and the toolbar when idle, and on Ctrl+H, and shows them on A", () => {
    vi.useFakeTimers();
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    expect(root.classList.contains("lc-show-awake")).toBe(true);
    vi.advanceTimersByTime(IDLE_MS);
    expect(root.classList.contains("lc-show-awake")).toBe(false);
    expect(root.classList.contains("lc-show-no-pointer")).toBe(true);
    root.dispatchEvent(new Event("pointermove", { bubbles: true }));
    expect(root.classList.contains("lc-show-awake")).toBe(true);
    expect(root.classList.contains("lc-show-no-pointer")).toBe(false);
    expect(press("h", { ctrlKey: true })).toBe(true);
    expect(player.presentation?.pointer).toBe("hidden");
    root.dispatchEvent(new Event("pointermove", { bubbles: true }));
    expect(root.classList.contains("lc-show-no-pointer")).toBe(true);
    expect(root.classList.contains("lc-show-awake")).toBe(false);
    press("a");
    expect(player.presentation?.pointer).toBe("shown");
    vi.advanceTimersByTime(IDLE_MS);
    expect(root.classList.contains("lc-show-no-pointer")).toBe(false);
    press("a");
    expect(player.presentation?.pointer).toBe("auto");
    press("h", { ctrlKey: true });
    press("a", { ctrlKey: true });
    expect(player.presentation?.pointer).toBe("shown");
  });

  test("takes F5 inside the show without reloading, and leaves a field its keys", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    press("Enter");
    const before = player.current;
    expect(press("F5")).toBe(true);
    expect(player.current).toEqual(before);
    // Outside the show, a key typed in a field belongs to the field.
    press("Escape");
    const field = document.createElement("input");
    root.append(field);
    field.focus();
    expect(press("F5")).toBe(false);
    expect(player.presentation).toBeNull();
  });

  test("ends when the player is disposed, leaving full screen", async () => {
    const calls = grantFullscreen();
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    press("F5");
    await Promise.resolve();
    player.dispose();
    expect(calls.exits).toBe(1);
    expect(root.querySelector(".lc-show")).toBeNull();
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
  });
});
