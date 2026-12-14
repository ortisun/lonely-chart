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
      "What TCP/IP implements",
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

  test("moves to the time the slider is dragged to, paused or playing", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const time = root.querySelector<HTMLInputElement>('input[aria-label="Time in the scene"]');
    if (!time) throw new Error("no time slider");
    // As a browser does while the slider is dragged: the value first, then the event.
    const drag = (value: number): void => {
      time.value = String(value);
      time.dispatchEvent(new Event("input", { bubbles: true }));
    };
    drag(2000);
    expect(player.current.timeMs).toBe(2000);
    expect(time.value).toBe("2000");
    expect(text(".lc-clock")).toBe("2.0 / 4.3 s");
    player.play();
    drag(3000);
    expect(player.current).toMatchObject({ timeMs: 3000, playing: false });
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

  test("explores an entity from the keyboard, drills down, changes the view, and returns to the same frame", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const canvas = root.querySelector<SVGSVGElement>(".lc-stage svg") as SVGSVGElement;
    const status = root.querySelector(".lc-stage .lc-visually-hidden");
    const panel = root.querySelector<HTMLElement>(".lc-explore") as HTMLElement;
    const on = (key: string) => canvas.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    // The nodes drawn; the ring of the keyboard is left out, since the canvas keeps the focus.
    const drawing = () => canvas.querySelector(":scope > g")?.outerHTML;
    player.jump("down-the-sender");
    player.seek(2_000);
    player.play();
    advance(1000);
    advance(1100);
    const left = { path: player.current.path, timeMs: player.current.timeMs };
    player.pause();
    const before = drawing();
    expect(panel.hidden).toBe(true);
    canvas.focus();
    for (let step = 0; step < 4; step += 1) on("ArrowDown");
    expect(status?.textContent).toBe("Transport.");
    on("Enter");
    // Exploring: the story waits, and the panel tells about Transport.
    expect(player.current.exploring).toBe("transport");
    expect(player.current.playing).toBe(false);
    expect(panel.hidden).toBe(false);
    expect(panel.querySelector("h2")?.textContent).toBe("Transport");
    expect(panel.textContent).toContain("Delivery from one program to another");
    expect(panel.textContent).toContain("The story waits at Down the sender, 2.1 s.");
    expect(status?.textContent).toBe("Transport, selected, in the view Hosts. 1 relation. Escape returns to the story.");
    expect(canvas.querySelector('[data-key="network"] > rect')?.getAttribute("opacity")).toBe("0.5");
    const views = () => [...panel.querySelectorAll<HTMLButtonElement>(".lc-explore-list button")].slice(1);
    expect(views().map((button) => button.textContent)).toEqual(["Stack", "Hosts", "Models"]);
    expect(views()[1]?.getAttribute("aria-current")).toBe("true");
    // Drill down along the relation: the TCP/IP layer is only in the view Models.
    const relation = panel.querySelector<HTMLButtonElement>(".lc-explore-list button") as HTMLButtonElement;
    expect(relation.textContent).toBe("TCP/IP transport layer covers Transport");
    relation.click();
    expect(player.explored).toEqual({ entity: "tcp-ip-transport", view: "models" });
    // The button is gone with the panel it was in: the focus is on the new title.
    expect(document.activeElement).toBe(panel.querySelector("h2"));
    expect(panel.querySelector("h2")?.textContent).toBe("TCP/IP transport layer");
    expect(canvas.querySelector('[data-key="covers-transport"]')).not.toBeNull();
    // Back retraces the trail; at its start it stays.
    on("Backspace");
    expect(player.explored).toEqual({ entity: "transport", view: "hosts" });
    player.showIn("stack");
    expect(player.explored?.view).toBe("stack");
    player.back();
    player.back();
    expect(player.explored).toEqual({ entity: "transport", view: "hosts" });
    // Escape returns to the very frame the viewer left (design 2, verification 3).
    on("Escape");
    expect(player.current.exploring).toBeNull();
    expect(panel.hidden).toBe(true);
    expect({ path: player.current.path, timeMs: player.current.timeMs }).toEqual(left);
    expect(drawing()).toBe(before);
    expect(status?.textContent).toBe("Back in the story: Down the sender, at 2.1 seconds.");
  });

  test("explores what a click selects, and leaves exploring for any control of the story", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const canvas = root.querySelector<SVGSVGElement>(".lc-stage svg") as SVGSVGElement;
    player.jump("down-the-sender");
    player.seek(99_999);
    const click = (key: string) =>
      canvas.querySelector(`[data-key="${key}"] *`)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    canvas.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    canvas.focus();
    click("message");
    expect(player.current.exploring).toBe("message");
    // A pointer selects without the ring of the keyboard.
    expect(canvas.querySelector("[data-cursor]")?.getAttribute("display")).toBe("none");
    expect(root.querySelector(".lc-explore")?.textContent).toContain("Now: 0110 1001 0011 1010 1100 0101");
    expect(root.querySelector(".lc-explore")?.textContent).toContain("No relations.");
    // A drawing of its own is not an entity: clicking it does nothing.
    click("hosts/receiver-transport");
    expect(player.current.exploring).toBe("message");
    expect(player.explore("hosts/receiver-transport")).toBe(false);
    // Any control of the story returns to it first.
    press(" ");
    expect(player.current.exploring).toBeNull();
    player.explore("physical");
    player.next();
    expect(player.current.exploring).toBeNull();
    expect(player.current.path.at(-1)).toBe("across-the-cable");
    player.explore("physical");
    root.querySelector<HTMLButtonElement>(".lc-explore .lc-primary")?.click();
    expect(player.current.exploring).toBeNull();
  });

  test("lists the evidence an entity cites, as text, with a link only to a host it knows", () => {
    const cited = plan("evidence");
    // A note written as markup, and a repository on a host the player knows no link for.
    const capture = cited.evidence.find((record) => record.id === "capture-test");
    if (capture) capture.note = '<img src="x" onerror="alert(1)"> Read in the file, not run.';
    cited.repositories.push({ id: "elsewhere", revision: "2222222222222222222222222222222222222222", url: "https://example.org/acme/shop" });
    cited.evidence.push({ id: "elsewhere-source", kind: "source", claim: "inferred", repository: "elsewhere", path: "src/a.ts", symbol: "authorize" });
    cited.model.entities.find((entity) => entity.id === "authorize")?.evidence.push("elsewhere-source");
    player = new Player(root, cited, theme, { reducedMotion: false });
    player.explore("capture");
    const list = root.querySelector(".lc-explore .lc-evidence") as HTMLElement;
    expect(list.hidden).toBe(false);
    const items = [...list.querySelectorAll("li")].map((item) => [...item.querySelectorAll("p")].map((line) => line.textContent));
    expect(items).toEqual([
      ["Cited as source-backed", "capturePayment, lines 58 to 65", "src/payments.ts on github.com, at 076d833"],
      ["Cited as documented", "POST /payments/{id}/capture", "openapi.json on github.com, at 076d833"],
      ["Cited as unverified", "a captured payment cannot be captured again", "test/payments.test.ts on github.com, at 076d833", '<img src="x" onerror="alert(1)"> Read in the file, not run.'],
    ]);
    expect(list.querySelector("img")).toBeNull();
    const link = list.querySelector("a") as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe(
      "https://github.com/ortisun/lonely-chart/blob/076d833c88aebe2da6ed245dddd7b36daf2badcd/examples/repositories/payment-platform/src/payments.ts#L58-L65",
    );
    expect([link.rel, link.target, link.referrerPolicy]).toEqual(["noopener noreferrer", "_blank", "no-referrer"]);
    player.explore("authorize");
    const second = [...list.querySelectorAll("li")];
    expect(second.map((item) => item.querySelector("a")?.textContent ?? null)).toEqual(["src/payments.ts", null]);
    expect(second[1]?.textContent).toContain("src/a.ts in elsewhere, at 2222222");
  });

  test("shows the picture of a capture the page carries, cropped around the element it outlines", () => {
    const cited = plan("evidence");
    const png = "data:image/png;base64,iVBORw0KGgo=";
    cited.evidence.push(
      { id: "seen", kind: "capture", claim: "observed", repository: cited.repositories[0]?.id ?? "", path: "src/page.ts", image: "generated/captures/root.png", route: "GET /", selector: '[data-test="pay"]', region: [864, 859, 832, 81], requests: ["POST /payments/{id}/capture"] },
      { id: "elsewhere", kind: "capture", claim: "observed", repository: cited.repositories[0]?.id ?? "", path: "src/page.ts", image: "generated/captures/other.png", route: "GET /other" },
    );
    cited.model.entities.find((entity) => entity.id === "capture")?.evidence.push("seen", "elsewhere");
    const pictures = { "generated/captures/root.png": png, "generated/captures/other.png": "https://example.com/x.png" };
    player = new Player(root, cited, theme, { reducedMotion: false, pictures });
    player.explore("capture");
    const items = [...root.querySelectorAll(".lc-explore .lc-evidence li")];
    const seen = items[3] as HTMLElement;
    expect([...seen.querySelectorAll("p")].map((line) => line.textContent).slice(0, 2)).toEqual([
      "Cited as observed",
      '[data-test="pay"] on GET /, which sent POST /payments/{id}/capture',
    ]);
    const image = seen.querySelector(".lc-capture img") as HTMLImageElement;
    expect(image.getAttribute("src")).toBe(png);
    expect(image.alt).toBe('The page GET / as a browser saw it, with the element [data-test="pay"] outlined.');
    expect(seen.querySelector("figcaption")?.textContent).toBe("Seen at GET /, the element outlined.");
    // Once the picture's size is known, the crop and the outline are placed as shares of it.
    Object.defineProperty(image, "naturalWidth", { value: 2560 });
    Object.defineProperty(image, "naturalHeight", { value: 1600 });
    image.dispatchEvent(new Event("load"));
    const outline = seen.querySelector(".lc-capture-outline") as HTMLElement;
    expect(outline.hidden).toBe(false);
    expect(outline.style.width).not.toBe("");
    // A picture at another address than a data:image/png one is not drawn.
    expect((items[4] as HTMLElement).querySelector("img")).toBeNull();
    expect(items[4]?.textContent).toContain("The page GET /other");
  });

  test("shows no list of evidence for a plan that has none", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    player.explore("transport");
    expect((root.querySelector(".lc-explore .lc-evidence") as HTMLElement).hidden).toBe(true);
  });

  test("exports the frame on screen from a menu that keeps its keys and pauses the story", async () => {
    const saved: Array<{ name: string; type: string; text: Promise<string> }> = [];
    URL.createObjectURL = (blob: Blob) => {
      saved.push({ name: "", type: blob.type, text: blob.text() });
      return "blob:test";
    };
    URL.revokeObjectURL = () => {};
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      (saved.at(-1) as { name: string }).name = this.download;
    };
    try {
      player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
      const button = root.querySelector<HTMLButtonElement>("header button[aria-haspopup=menu]") as HTMLButtonElement;
      const menu = root.querySelector<HTMLElement>("[role=menu]") as HTMLElement;
      expect(button.textContent).toBe("Export frame");
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(menu.hidden).toBe(true);
      expect([...menu.querySelectorAll("[role=menuitem]")].map((item) => item.textContent)).toEqual([
        "SVG, vector",
        "PNG, image",
        "PDF, light, for printing",
      ]);

      player.play();
      button.click();
      expect(player.current.playing).toBe(false);
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(document.activeElement?.textContent).toBe("SVG, vector");
      // The arrows move in the menu and never reach the scenes of the player.
      const key = (name: string) => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
      key("ArrowDown");
      expect(document.activeElement?.textContent).toBe("PNG, image");
      key("End");
      expect(document.activeElement?.textContent).toBe("PDF, light, for printing");
      key("ArrowDown");
      expect(document.activeElement?.textContent).toBe("SVG, vector");
      key("ArrowRight");
      expect(player.current.path).toEqual(["seven-layers"]);
      key("Escape");
      expect(menu.hidden).toBe(true);
      expect(document.activeElement).toBe(button);

      // Enter on an item exports the frame, at its time in the scene.
      player.seek(1200);
      button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      key("Enter");
      await Promise.resolve();
      expect(saved.at(-1)?.name).toBe("the-osi-model-and-what-tcp-ip-implements-seven-layers-at-1-2s.svg");
      expect(saved.at(-1)?.type).toBe("image/svg+xml");
      const svg = await (saved.at(-1)?.text as Promise<string>);
      expect(svg).toContain("<title id=\"lc-title\">The OSI model, and what TCP/IP implements: Seven layers</title>");
      expect(svg).not.toContain("data-key");
      expect(root.querySelector(".lc-export-status")?.textContent).toBe(
        "Made the-osi-model-and-what-tcp-ip-implements-seven-layers-at-1-2s.svg. Your browser saves it.",
      );

      // The PDF is light whatever the theme on screen; the SVG of the dark theme says so.
      player.setTheme(themeFromTokens(darkTokens));
      player.jump("what-tcp-ip-implements");
      player.seek(1e9);
      expect(await player.exportFrame("pdf")).toBe("the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.pdf");
      const pdf = await (saved.at(-1)?.text as Promise<string>);
      expect(pdf.startsWith("%PDF-1.7")).toBe(true);
      // The canvas of the light theme, #f6f6f3, fills the page.
      expect(pdf).toContain("0.965 0.965 0.953 rg");
      expect(await player.exportFrame("svg")).toBe("the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements-dark.svg");
      player.explore("transport");
      expect(await player.exportFrame("svg")).toMatch(/-exploring-transport-dark\.svg$/);
    } finally {
      HTMLAnchorElement.prototype.click = click;
    }
  });

  test("resumes a story where an earlier plan of the same document was, at the same moment and speed", () => {
    const before = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    before.jump("across-the-cable");
    before.seek(1200);
    before.setSpeed(1.5);
    before.setReverse(true);
    const left = before.current;
    before.dispose();
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    player.resume(left);
    expect(player.current).toMatchObject({ path: left.path, timeMs: 1200, speed: 1.5, reverse: true, playing: false });
    expect(text(".lc-outline h2")).toContain("Across the cable");
    // Asked to, it plays on from there.
    player.resume(left, { play: true });
    expect(player.current.playing).toBe(true);
  });

  test("resumes at the last scene left that still exists, and inside the bounds of a scene made shorter", () => {
    const before = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    before.jump("up-the-receiver");
    before.seek(2000);
    const left = before.current;
    before.dispose();
    // The edit removed the scene the viewer was on: the story resumes at the scene before it, from its start.
    const removed = plan("osi-model");
    const story = removed.stories[0];
    if (!story) throw new Error("no story");
    story.scenes = story.scenes.filter((scene) => scene.id !== "up-the-receiver");
    for (const scene of story.scenes) {
      scene.next = scene.next.map((next) => (next === "up-the-receiver" ? "what-tcp-ip-implements" : next));
    }
    player = new Player(root, removed, theme, { reducedMotion: false });
    player.resume(left);
    expect(player.current.path.at(-1)).toBe("across-the-cable");
    expect(player.current.timeMs).toBe(0);
    player.dispose();
    // The edit made the scene shorter than the moment left: the story waits at its end.
    const shorter = plan("osi-model");
    const scene = shorter.stories[0]?.scenes.find((candidate) => candidate.id === "up-the-receiver");
    if (!scene) throw new Error("no scene");
    scene.durationMs = 500;
    player = new Player(root, shorter, theme, { reducedMotion: false });
    player.resume(left);
    expect(player.current).toMatchObject({ path: left.path, timeMs: 500 });
  });

  test("leaves the keys typed in the code of the editor, or anywhere in its panel, to them", () => {
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
    const panel = document.createElement("aside");
    panel.className = "lc-edit";
    const code = document.createElement("div");
    code.setAttribute("contenteditable", "true");
    const close = document.createElement("button");
    panel.append(code, close);
    document.body.append(panel);
    for (const target of [code, close]) {
      for (const key of [" ", "k", "l", "r", "o", "Home"]) target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    }
    expect(player.current).toMatchObject({ path: ["seven-layers"], playing: false, reverse: false });
    panel.remove();
  });

  test("refuses a plan without a story with a sentence", () => {
    const empty = { ...plan("osi-model"), stories: [] };
    expect(() => new Player(root, empty, theme, { reducedMotion: false })).toThrow(
      "This plan has no story to play.",
    );
    player = new Player(root, plan("osi-model"), theme, { reducedMotion: false });
  });
});
