// @vitest-environment jsdom
// The player inside another page: `?embed` in its address, the parts it leaves out, the
// picture it waits with, the side it opens over or beside the stage, and the keys it takes.
import { afterEach, beforeEach, describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";

import { Player } from "../src/player.ts";
import { EMBEDDED_STATES, embeddedTile } from "../src/showroom/embedded.ts";
import { embeddedOfAddress, rendererTheme } from "../src/theme.ts";

const theme = rendererTheme("light");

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
  player?.dispose();
  root.remove();
});

const embed = (name = "osi-model", reducedMotion = false) => new Player(root, plan(name), theme, { reducedMotion, embedded: true });
const button = (name: string) => [...root.querySelectorAll<HTMLButtonElement>(".lc-controls button")].find((each) => each.textContent === name) as HTMLButtonElement;
const side = () => root.querySelector(".lc-side") as HTMLElement;
const slider = () => root.querySelector('input[type="range"]') as HTMLInputElement;
const press = (target: EventTarget, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

describe("the address of an embedded player", () => {
  test("asks for it with `embed`, with or without a value", () => {
    expect(embeddedOfAddress("?embed")).toBe(true);
    expect(embeddedOfAddress("?theme=dark&embed=1")).toBe(true);
    expect(embeddedOfAddress("?theme=dark")).toBe(false);
    expect(embeddedOfAddress("")).toBe(false);
  });
});

describe("the embedded player", () => {
  test("keeps the controls that follow a story and leaves the others out", () => {
    player = embed();
    expect([...root.querySelectorAll(".lc-controls button")].map((each) => each.textContent)).toEqual(["Play", "Previous", "Next", "Outline", "Present"]);
    expect(root.querySelector(".lc-header, .lc-export, .lc-speed, #lc-reduce")).toBeNull();
    // The title is there for a screen reader, since the page around may not name the story.
    expect(root.querySelector("h1")?.textContent).toBe("The OSI model, and what TCP/IP implements");
    expect(root.querySelector("h1")?.className).toBe("lc-visually-hidden");
    expect(side().hidden).toBe(true);
  });

  test("waits with the first scene drawn, and plays it from its start", () => {
    player = embed();
    expect(root.querySelectorAll(".lc-stage [data-key]").length).toBeGreaterThan(0);
    expect(slider().value).toBe("0");
    expect(player.current.playing).toBe(false);
    player.play();
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0, playing: true });
    advance(1000);
    advance(1500);
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 500 });
  });

  test("still plays the first scene from its start after a viewer explored the waiting picture", () => {
    player = embed();
    player.explore("transport");
    expect(root.querySelector(".lc-explore .lc-muted")?.textContent).toBe("The story waits at Seven layers, 0.0 s.");
    player.returnToStory();
    expect(root.querySelector('[aria-live="polite"].lc-visually-hidden')?.textContent).toBe("Back in the story: Seven layers, at 0.0 seconds.");
    player.play();
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0 });
  });

  test("moves from the waiting picture as from the start of the story", () => {
    player = embed();
    player.previous();
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0 });
    player.dispose();
    player = embed();
    player.next();
    expect(player.current).toMatchObject({ path: ["seven-layers", "two-hosts"], timeMs: 0 });
    player.dispose();
    player = embed();
    player.advance();
    expect(player.current).toMatchObject({ path: ["seven-layers"], timeMs: 0, playing: true });
  });

  test("offers no choice before the first scene played", () => {
    const branching = plan("checkpoints-and-choices");
    const story = branching.stories[0];
    const chooser = story?.scenes.find((scene) => scene.choices.length > 0);
    if (!story || !chooser) throw new Error("the fixture has no choice");
    // The scene that ends in a choice, put first.
    story.scenes.sort((a, b) => Number(b === chooser) - Number(a === chooser));
    player = new Player(root, branching, theme, { reducedMotion: false, embedded: true });
    const choices = root.querySelector(".lc-choices") as HTMLElement;
    expect(choices.hidden).toBe(true);
    player.seek(Number.MAX_SAFE_INTEGER);
    expect(choices.hidden).toBe(false);
  });

  test("opens and closes the outline from its button, O and Escape", () => {
    player = embed();
    const toggle = button("Outline");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    toggle.click();
    expect(side().hidden).toBe(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(root.querySelector(".lc-outline"));
    press(document.activeElement as Element, "Escape");
    expect(side().hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);
    press(toggle, "o");
    expect(side().hidden).toBe(false);
    (root.querySelector(".lc-side-close") as HTMLButtonElement).click();
    expect(side().hidden).toBe(true);
  });

  test("opens the side for what is explored, and closes it on the return", () => {
    player = embed();
    player.explore("transport");
    expect(side().hidden).toBe(false);
    expect(root.querySelector(".lc-explore h2")?.textContent).toBe("Transport");
    (root.querySelector(".lc-side-close") as HTMLButtonElement).click();
    expect(player.explored).toBeNull();
    expect(side().hidden).toBe(true);
  });

  test("takes the keys typed in it and none of the page around", () => {
    player = embed();
    press(window, " ");
    expect(player.current.playing).toBe(false);
    press(root.querySelector(".lc-stage svg") as Element, " ");
    expect(player.current.playing).toBe(true);
  });

  test("leaves no class on its place when a whole player takes it", () => {
    player = embed();
    expect(root.classList.contains("lc-embedded")).toBe(true);
    player.dispose();
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    expect(root.classList.contains("lc-embedded")).toBe(false);
    expect(root.querySelector(".lc-header")).not.toBeNull();
    expect(side().hidden).toBe(false);
    expect(player.current.timeMs).toBe(0);
  });
});

describe("the tile of the showroom", () => {
  test("shows the player in each state and both themes, with no id of the page twice", () => {
    const players: Player[] = [];
    const tile = embeddedTile((host, name) => {
      const made = new Player(host, plan("osi-model"), rendererTheme(name), { reducedMotion: true, embedded: true });
      players.push(made);
      return made;
    });
    expect(tile.querySelectorAll(":scope > table > tbody > tr")).toHaveLength(EMBEDDED_STATES.length);
    expect(players).toHaveLength(2 * EMBEDDED_STATES.length);
    expect([...tile.querySelectorAll(":scope > table > tbody > tr")].map((row) => [...row.querySelectorAll<HTMLElement>(".lc-side")].map((each) => each.hidden))).toEqual([
      [true, true],
      [false, false],
      [true, true],
      [false, false],
    ]);
    const ids = [...tile.querySelectorAll("[id]")].filter((each) => !each.closest("svg")).map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const each of players) each.dispose();
  });
});
