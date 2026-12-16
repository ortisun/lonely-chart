// The golden presentations in a real browser: the offline file that `build --html` writes is
// opened in Google Chrome, played to its end and back on Chrome's own animation frames, and
// measured with Chrome's own layout. jsdom, where the other tests run, has no layout, no
// fonts, no style cascade and no policy: what this file checks only a browser can show
// (the architecture, "How it is tested": golden presentations played end to end in a
// browser, forward and backward).
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, inject, test } from "vitest";

import { Chrome, Page, findChrome } from "./chrome.ts";

/** The size of the window the page opens in, a common laptop screen. */
const WIDTH = 1280;
const HEIGHT = 800;

/**
 * How much faster than the wall clock the player's clock runs. Chrome draws every frame, and
 * the player reads the time of each frame times this factor, so a story of 22 seconds plays
 * in about 2 at the speed 2×.
 */
const CLOCK_FACTOR = 5;

/**
 * Runs before the page's own script: it scales the time each animation frame gives the
 * player, and keeps the longest time Chrome took between two frames.
 */
const CLOCK = `
  window.__lc = { longestFrameMs: 0, last: null };
  const request = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => request((now) => {
    if (window.__lc.last !== null) window.__lc.longestFrameMs = Math.max(window.__lc.longestFrameMs, now - window.__lc.last);
    window.__lc.last = now;
    callback(now * ${CLOCK_FACTOR});
  });
`;

/**
 * Functions the tests call in the page. They read the page as a person would see it: the
 * controls by their names, the canvas by its drawing, the colors as Chrome computes them.
 */
const PROBES = `
  window.__probe = {
    time: () => document.querySelector('input[aria-label="Time in the scene"]'),
    scene: () => document.querySelector(".lc-controls .lc-muted").textContent,
    button: (name) => [...document.querySelectorAll(".lc-controls button")].find((b) => b.textContent === name),
    canvas: () => [...document.querySelectorAll(".lc-stage svg > g")].map((g) => g.outerHTML).join(""),
    // Jumps to the end of the scene at index \`at\` by its button and the time slider.
    endOf(at) {
      document.querySelectorAll("nav.lc-chapters button[data-scene]")[at].click();
      const time = this.time();
      time.value = time.max;
      time.dispatchEvent(new Event("input", { bubbles: true }));
    },
    // Each label of a shape that its shape cannot hold in Chrome's measure. A label is
    // centered in its shape, so its shape is twice its position wide and high.
    overflowing() {
      const found = [];
      for (const text of document.querySelectorAll(".lc-stage svg g[data-key] > text")) {
        const group = text.parentElement;
        if (group.querySelector(":scope > path, :scope > line, :scope > polyline")) continue;
        const width = 2 * Number(text.getAttribute("x"));
        const height = 2 * Number(text.getAttribute("y"));
        const box = text.getBBox();
        const over = Math.max(-box.x, box.x + box.width - width, -box.y, box.y + box.height - height);
        if (over > 0.5) found.push({ key: group.dataset.key, text: text.textContent, width, measured: Math.round(box.width), over: Math.round(over) });
      }
      return found;
    },
    // The contrast of every text a person can see, page and canvas, against what is behind it.
    contrasts() {
      const parse = (color) => {
        const [r, g, b, a = 1] = color.match(/[\\d.]+/g).map(Number);
        return { r, g, b, a };
      };
      const over = (top, bottom, alpha) => ({
        r: top.r * alpha + bottom.r * (1 - alpha),
        g: top.g * alpha + bottom.g * (1 - alpha),
        b: top.b * alpha + bottom.b * (1 - alpha),
        a: 1,
      });
      const luminance = ({ r, g, b }) => {
        const channel = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      };
      const ratio = (a, b) => {
        const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (high + 0.05) / (low + 0.05);
      };
      const background = (element) => {
        const chain = [];
        for (let at = element; at; at = at.parentElement) chain.push(parse(getComputedStyle(at).backgroundColor));
        let color = { r: 255, g: 255, b: 255, a: 1 };
        for (const layer of chain.reverse()) if (layer.a > 0) color = over(layer, color, layer.a);
        return color;
      };
      const opacity = (element, stop) => {
        let product = 1;
        for (let at = element; at && at !== stop; at = at.parentElement) product *= Number(getComputedStyle(at).opacity);
        return product;
      };
      const found = [];
      for (const element of document.body.querySelectorAll("*")) {
        if (element.closest("svg, .lc-visually-hidden, [hidden]") || element.matches(":disabled")) continue;
        const own = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== "");
        if (!own || element.getClientRects().length === 0) continue;
        const style = getComputedStyle(element);
        const behind = background(element);
        const shown = over(parse(style.color), behind, parse(style.color).a * opacity(element, null));
        const size = parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        found.push({ where: "page", text: element.textContent.trim().slice(0, 40), ratio: ratio(shown, behind), needed: large ? 3 : 4.5 });
      }
      const svg = document.querySelector(".lc-stage svg");
      const canvas = parse(getComputedStyle(svg.querySelector(":scope > rect")).fill);
      for (const text of svg.querySelectorAll("g[data-key] > text")) {
        const shape = text.parentElement.querySelector(":scope > rect, :scope > ellipse, :scope > polygon");
        const alpha = opacity(text, svg);
        if (alpha === 0) continue;
        const fill = shape ? parse(getComputedStyle(shape).fill) : canvas;
        // A spotlight dims the shape alone, so the label is read against the shape at its
        // own opacity.
        const behind = over(fill, canvas, shape ? opacity(shape, svg) : 1);
        const shown = over(parse(getComputedStyle(text).fill), canvas, alpha);
        const size = Number(text.getAttribute("font-size")) * svg.getScreenCTM().a;
        found.push({ where: "canvas", text: text.textContent.slice(0, 40), ratio: ratio(shown, behind), needed: size >= 24 ? 3 : 4.5 });
      }
      return found;
    },
  };
  true
`;

const chromePath = findChrome();
// In continuous integration a missing browser is an error; on a machine without Chrome the
// tests are skipped, and say so.
const required = process.env.CI !== undefined;
// A real browser plays a real story, so a test takes seconds, and longer on a loaded machine.
// Each wait inside a test has its own budget of 20 seconds and fails with what it saw, so the
// limit of a test is larger than that: vitest's default of 5 seconds cut a playthrough short
// while the machine was busy, with no word of where the story was.
const BROWSER_TIMEOUT_MS = 60_000;

describe.skipIf(chromePath === undefined && !required)("the OSI model in Google Chrome", { timeout: BROWSER_TIMEOUT_MS }, () => {
  let chrome: Chrome;
  const file = (): string => {
    const path = inject("pages")["osi-model"];
    if (!path) throw new Error("no offline file osi-model");
    return `file://${path}`;
  };

  /** A page with the offline file open, its probes installed, in the appearance asked. */
  async function opened(scheme: "light" | "dark" = "light"): Promise<Page> {
    const page = await chrome.page(WIDTH, HEIGHT);
    await page.appearance(scheme);
    await page.beforeEveryDocument(CLOCK);
    await page.open(file());
    await page.until(`document.querySelector("h1")?.textContent !== ""`, 5000);
    await page.evaluate(PROBES);
    return page;
  }

  /** The frame inside the page at `url`: a sandboxed frame is a target of its own. */
  async function frameOf(page: Page, url: string): Promise<Page> {
    await page.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
    await page.open(url);
    const end = Date.now() + 20_000;
    for (;;) {
      const attached = page.events.find((event) => event.method === "Target.attachedToTarget")?.params as
        | { sessionId: string; targetInfo: { targetId: string } }
        | undefined;
      if (attached) return new Page(chrome, attached.sessionId, attached.targetInfo.targetId);
      if (Date.now() > end) throw new Error("the frame never became a target of its own");
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  beforeAll(async () => {
    if (chromePath === undefined) throw new Error("Chrome is required here: install it, or name it in LONELY_CHART_CHROME.");
    chrome = await Chrome.launch(chromePath);
  }, BROWSER_TIMEOUT_MS);

  afterAll(async () => {
    await chrome?.close();
  }, BROWSER_TIMEOUT_MS);

  test("opens under its own policy, asks for nothing, and reports no error", async () => {
    const page = await opened();
    const requests = page.events
      .filter((event) => event.method === "Network.requestWillBeSent")
      .map((event) => (event.params.request as { url: string }).url);
    expect(requests).toEqual([file()]);
    const problems = page.events.filter(
      (event) =>
        event.method === "Runtime.exceptionThrown" ||
        (event.method === "Log.entryAdded" && ["error", "warning"].includes((event.params.entry as { level: string }).level)) ||
        (event.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(event.params.type as string)),
    );
    expect(problems).toEqual([]);
    expect(await page.evaluate("document.querySelector('h1').textContent")).toBe("The OSI model, and what TCP/IP implements");
    await page.close();
  });

  test("plays to its end and back on Chrome's own frames, ending where a jump lands", async () => {
    const page = await opened();
    const start = await page.evaluate<string>("__probe.canvas()");
    await page.evaluate(`
      const speed = document.querySelector(".lc-speed");
      speed.value = "2";
      speed.dispatchEvent(new Event("change", { bubbles: true }));
      __probe.button("Play").click();
    `);
    const seen: string[] = [];
    const watch = async (done: string): Promise<void> => {
      const end = Date.now() + 20_000;
      for (;;) {
        const scene = await page.evaluate<string>("__probe.scene()");
        if (seen.at(-1) !== scene) seen.push(scene);
        if (await page.evaluate<boolean>(done)) return;
        if (Date.now() > end) throw new Error(`the story did not arrive: ${seen.join(", ")}`);
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };
    await watch(`__probe.scene() === "Scene 6 of 6" && __probe.time().value === __probe.time().max && __probe.button("Play") !== undefined`);
    expect(seen).toEqual([1, 2, 3, 4, 5, 6].map((at) => `Scene ${at} of 6`));
    const end = await page.evaluate<string>("__probe.canvas()");

    seen.length = 0;
    await page.evaluate(`__probe.button("Reverse").click(); __probe.button("Play").click();`);
    await watch(`__probe.scene() === "Scene 1 of 6" && __probe.time().value === "0" && __probe.button("Play") !== undefined`);
    expect(seen).toEqual([6, 5, 4, 3, 2, 1].map((at) => `Scene ${at} of 6`));
    // Back at the start, the canvas is the one the page opened with.
    expect(await page.evaluate<string>("__probe.canvas()")).toBe(start);
    const longest = await page.evaluate<number>("__lc.longestFrameMs");
    console.info(`The longest time between two frames while the story played: ${longest.toFixed(1)} ms.`);
    await page.close();

    // A second page that jumps to the end draws the same canvas as the one that played there.
    const jumped = await opened();
    await jumped.evaluate("__probe.endOf(5)");
    expect(await jumped.evaluate<string>("__probe.canvas()")).toBe(end);
    await jumped.close();
  });

  test("every label fits its shape in Chrome's own measure, at the end of every scene", async () => {
    const page = await opened();
    const found: Record<string, unknown[]> = {};
    for (let at = 0; at < 6; at++) {
      await page.evaluate(`__probe.endOf(${at})`);
      const over = await page.evaluate<unknown[]>("__probe.overflowing()");
      if (over.length > 0) found[`scene ${at + 1}`] = over;
    }
    expect(found).toEqual({});
    await page.close();
  });

  test("exports the frame on screen as SVG, PNG and PDF under the policy of the offline file", async () => {
    const page = await opened();
    await page.evaluate("__probe.endOf(5)");
    // The link the player clicks is caught, so the test reads the file the browser would save.
    // The policy of the page forbids fetching even a blob: address, so the Blob itself is kept.
    await page.evaluate(`
      window.__saved = [];
      const address = URL.createObjectURL;
      let last = null;
      URL.createObjectURL = (blob) => { last = blob; return address(blob); };
      HTMLAnchorElement.prototype.click = function () {
        const blob = last;
        window.__saved.push(blob.arrayBuffer().then((buffer) => ({ name: this.download, bytes: [...new Uint8Array(buffer)] })));
      };
      true
    `);
    const files: Record<string, { name: string; head: string; width?: number; height?: number; size: number }> = {};
    for (const format of ["svg", "png", "pdf"]) {
      const name = await page.evaluate<string | null>(`lonelyChart.exportFrame("${format}")`);
      expect(name).toBe(`the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.${format}`);
      const file = await page.evaluate<{ name: string; bytes: number[] }>("window.__saved.at(-1)");
      const view = new DataView(Uint8Array.from(file.bytes).buffer);
      files[format] = {
        name: file.name,
        head: String.fromCharCode(...file.bytes.slice(0, 8)),
        size: file.bytes.length,
        ...(format === "png" ? { width: view.getUint32(16), height: view.getUint32(20) } : {}),
      };
    }
    expect(files["svg"]?.head).toBe("<?xml ve");
    expect(files["png"]?.head).toBe("\x89PNG\r\n\x1a\n");
    // The camera of the OSI model is 1920 by 1080 units, drawn at two pixels a unit.
    expect([files["png"]?.width, files["png"]?.height]).toEqual([3840, 2160]);
    expect(files["pdf"]?.head).toBe("%PDF-1.7");
    expect(await page.evaluate("document.querySelector('.lc-export-status').textContent")).toBe(
      "Made the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.pdf. Your browser saves it.",
    );
    const refused = page.events.filter(
      (event) => event.method === "Log.entryAdded" && ["error", "warning"].includes((event.params.entry as { level: string }).level),
    );
    expect(refused).toEqual([]);
    await page.close();
  });

  // The sizes of a frame inside a page of text: a wide column, a common column and a phone.
  for (const [width, height] of [[1120, 700], [720, 480], [390, 300], [320, 260]] as const) {
    test(`plays inside a frame of ${width} by ${height}, sandboxed, with its stage in view and no control over another`, async () => {
      const page = await chrome.page(WIDTH, HEIGHT);
      const folder = mkdtempSync(join(tmpdir(), "lonely-chart-embed-"));
      const host = join(folder, "host.html");
      writeFileSync(
        host,
        `<!doctype html><title>A page</title><body style="margin:0"><iframe sandbox="allow-scripts" allow="fullscreen" style="border:0;width:${width}px;height:${height}px" src="${file()}?embed&theme=light"></iframe>`,
      );
      const frame = await frameOf(page, `file://${host}`);
      await frame.until("document.querySelectorAll('.lc-stage svg [data-key]').length > 0", 20_000);
      type Box = { left: number; top: number; right: number; bottom: number };
      type Measured = { stage: Box; side: Box | null; drawn: number; controls: Array<Box & { name: string }>; scrolls: boolean[] };
      const measure = () =>
        frame.evaluate<Measured>(`new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
          const box = (element) => { const { left, top, right, bottom } = element.getBoundingClientRect(); return { left, top, right, bottom }; };
          const side = document.querySelector(".lc-side");
          resolve({
            stage: box(document.querySelector(".lc-stage svg")),
            side: side.hidden ? null : box(side),
            drawn: document.querySelectorAll(".lc-stage svg [data-key]").length,
            controls: [...document.querySelectorAll(".lc-controls > *")]
              .filter((each) => each.getClientRects().length > 0)
              .map((each) => ({ name: each.textContent || each.getAttribute("aria-label"), ...box(each) })),
            scrolls: [document.documentElement.scrollWidth > innerWidth, document.documentElement.scrollHeight > innerHeight],
          });
        })))`);
      const waiting = await measure();
      await frame.evaluate(`[...document.querySelectorAll(".lc-controls button")].find((each) => each.textContent === "Outline").click()`);
      const outline = await measure();
      const overlap = (a: Box, b: Box) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      for (const [state, { stage, side, controls, scrolls, drawn }] of [["waiting", waiting], ["outline", outline]] as const) {
        expect(drawn, state).toBeGreaterThan(0);
        expect(scrolls, state).toEqual([false, false]);
        for (const control of controls) {
          expect(control.left, `${state}: ${control.name}`).toBeGreaterThanOrEqual(0);
          expect(control.right, `${state}: ${control.name}`).toBeLessThanOrEqual(width);
          expect(control.bottom, `${state}: ${control.name}`).toBeLessThanOrEqual(height);
          expect(control.bottom - control.top, `${state}: ${control.name}`).toBeGreaterThanOrEqual(24);
          for (const other of controls) if (other !== control) expect(overlap(control, other), `${state}: ${control.name} and ${other.name}`).toBe(false);
          if (side) expect(overlap(control, side), `${state}: ${control.name} and the side`).toBe(false);
        }
        // The stage keeps at least three fifths of the height, the controls the rest.
        expect((stage.bottom - stage.top) / height, state).toBeGreaterThanOrEqual(0.6);
      }
      expect(waiting.side).toBeNull();
      expect(waiting.stage.right).toBe(width);
      // Beside the stage when there is room, over it when there is not.
      expect(outline.side).not.toBeNull();
      if (width >= 640) expect(outline.stage.right).toBeLessThanOrEqual((outline.side?.left ?? 0) + 0.5);
      else expect(outline.side?.left).toBe(0);
      // It presents inside the frame too: only the stage stays, on the whole of it.
      await frame.evaluate(`[...document.querySelectorAll(".lc-controls button")].find((each) => each.textContent === "Present").click()`);
      await frame.until("lonelyChart.presentation !== null", 20_000);
      const shown = await measure();
      expect(shown.controls).toEqual([]);
      expect(shown.stage.right - shown.stage.left).toBeGreaterThan(0);
      await page.close();
    });
  }

  test("edits its own source, shows the change where the story was, and saves a copy that plays it", async () => {
    const page = await chrome.page(WIDTH, HEIGHT);
    // The browser's file picker, replaced so the test reads what the page writes.
    await page.beforeEveryDocument(`
      window.__written = [];
      window.showSaveFilePicker = async (options) => ({
        name: "copy.html",
        createWritable: async () => {
          let blob = null;
          return { write: async (data) => { blob = data; }, close: async () => { window.__written.push({ suggested: options.suggestedName, text: await blob.text() }); } };
        },
      });
      true
    `);
    await page.open(file());
    await page.until(`document.querySelector("h1")?.textContent !== ""`, 5000);
    await page.evaluate(PROBES);
    await page.evaluate(`__probe.endOf(2); window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", bubbles: true })); true`);
    await page.until(`document.querySelector("#lc-edit .cm-content") !== null`, 20_000);
    expect(await page.evaluate("document.activeElement.classList.contains('cm-content')")).toBe(true);
    const before = await page.evaluate<string>("__probe.time().value");
    // Typed into the code, as CodeMirror receives it.
    await page.evaluate(`
      const content = document.querySelector("#lc-edit .cm-content");
      const view = (content.cmView ?? content.cmTile).view;
      const text = view.state.doc.toString();
      const at = text.indexOf('title="Down the sender') + 'title="Down the sender'.length;
      view.dispatch({ changes: { from: at, insert: ", edited" } });
      true
    `);
    await page.until(`[...document.querySelectorAll("nav.lc-chapters button")].some((b) => b.textContent === "Down the sender, edited")`, 20_000);
    // The story is where it was: the same scene, the same moment, paused.
    expect(await page.evaluate("__probe.scene()")).toBe("Scene 3 of 6");
    expect(await page.evaluate("__probe.time().value")).toBe(before);
    expect(await page.evaluate("document.querySelector('.lc-edit-state').textContent")).toBe("Not saved");
    await page.evaluate(`[...document.querySelectorAll("#lc-edit button")].find((b) => b.textContent === "Save a copy…").click(); true`);
    await page.until("window.__written.length === 1", 20_000);
    expect(await page.evaluate("document.querySelector('.lc-edit-state').textContent")).toBe("Saved to copy.html.");
    const written = await page.evaluate<{ suggested: string; text: string }>("window.__written[0]");
    expect(written.suggested).toBe("document.html");
    const problems = (events: Page["events"]) =>
      events.filter(
        (event) =>
          event.method === "Runtime.exceptionThrown" ||
          (event.method === "Log.entryAdded" && ["error", "warning"].includes((event.params.entry as { level: string }).level)),
      );
    expect(problems(page.events)).toEqual([]);
    await page.close();

    // The copy opens under the same policy and plays the edited story.
    const folder = mkdtempSync(join(tmpdir(), "lonely-chart-copy-"));
    writeFileSync(join(folder, "copy.html"), written.text);
    const copy = await chrome.page(WIDTH, HEIGHT);
    await copy.open(`file://${join(folder, "copy.html")}`);
    await copy.until(`document.querySelector("h1")?.textContent !== ""`, 5000);
    expect(await copy.evaluate(`[...document.querySelectorAll("nav.lc-chapters button")].map((b) => b.textContent)[2]`)).toBe("Down the sender, edited");
    expect(problems(copy.events)).toEqual([]);
    await copy.close();
  });

  test("presents in full screen on F5, letterboxed on black, and ends on Escape", async () => {
    const page = await opened();
    // Keys as Chrome receives them from the keyboard, so that full screen is granted.
    const key = async (name: string, code: number): Promise<void> => {
      for (const type of ["rawKeyDown", "keyUp"]) await page.send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code });
    };
    await key("F5", 116);
    await page.until("lonelyChart.presentation?.screen === 'fullscreen'", 5000);
    const shown = await page.evaluate<{ fullscreen: boolean; header: string; stage: string; svg: { width: number; height: number; left: number; top: number }; window: { width: number; height: number } }>(`(() => {
      const box = document.querySelector(".lc-stage svg").getBoundingClientRect();
      return {
        fullscreen: document.fullscreenElement === document.getElementById("app"),
        header: getComputedStyle(document.querySelector(".lc-header")).display,
        stage: getComputedStyle(document.querySelector(".lc-stage")).backgroundColor,
        svg: { width: box.width, height: box.height, left: box.left, top: box.top },
        window: { width: innerWidth, height: innerHeight },
      };
    })()`);
    expect(shown.fullscreen).toBe(true);
    expect(shown.header).toBe("none");
    expect(shown.stage).toBe("rgb(0, 0, 0)");
    // The camera of the OSI model is 16 by 9: as wide as the window, centered between two bands.
    expect(shown.svg.width).toBe(shown.window.width);
    expect(Math.abs(shown.svg.height - Math.floor((shown.window.width * 9) / 16))).toBeLessThanOrEqual(1);
    expect(Math.abs(shown.svg.top * 2 + shown.svg.height - shown.window.height)).toBeLessThanOrEqual(1);
    await key("b", 66);
    expect(await page.evaluate("getComputedStyle(document.querySelector('.lc-show-curtain')).backgroundColor")).toBe("rgb(0, 0, 0)");
    await key("ArrowRight", 39);
    expect(await page.evaluate("lonelyChart.presentation.curtain")).toBeNull();
    await key("Escape", 27);
    await page.until("lonelyChart.presentation === null && document.fullscreenElement === null", 5000);
    expect(await page.evaluate("getComputedStyle(document.querySelector('.lc-header')).display")).toBe("flex");
    await page.close();
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`every text reaches its contrast in the ${scheme} theme, at the end of every scene`, async () => {
      const page = await opened(scheme);
      const failing = new Map<string, unknown>();
      let measured = 0;
      for (let at = 0; at < 6; at++) {
        await page.evaluate(`__probe.endOf(${at})`);
        const found = await page.evaluate<Array<{ where: string; text: string; ratio: number; needed: number }>>("__probe.contrasts()");
        // Every label counts, the context behind a spotlight included: it is read too.
        for (const item of found) {
          measured++;
          if (item.ratio < item.needed) failing.set(`${item.where}: ${item.text}`, { ratio: Number(item.ratio.toFixed(2)), needed: item.needed });
        }
      }
      expect(measured).toBeGreaterThan(50);
      expect(Object.fromEntries(failing)).toEqual({});
      await page.close();
    });
  }
});
