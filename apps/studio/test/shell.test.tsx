// @vitest-environment jsdom
// The shell of the studio in each state of design 2, contract 4: an empty state that names the
// next action, a loading state only after 300 milliseconds, an error state that says what failed
// and what to do, and the document drawn on the canvas, followed on disk. The compiler is the
// real module; `serve` is a fake that answers as the binary does.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { EditorView } from "@codemirror/view";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { CompilerSession } from "@lonely-chart/editor";
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, inject, test, vi } from "vitest";

import dark from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { CODE_PREFERENCE, LOADING_DELAY_MS, Studio } from "../src/app.tsx";
import { POLL_MS } from "../src/disk.ts";
import { SAVE_DELAY_MS } from "../src/save.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom lays nothing out, and CodeMirror measures a range to scroll a selection into view.
if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
}

const repository = resolve(import.meta.dirname, "../../..");
const FIXTURE = readFileSync(resolve(repository, "tests/fixtures/valid/02-comments-and-layout/document.lcl"), "utf8");
const BROKEN = "lcl: 1.0\ndocument:\n  id: shop\n  title: [unclosed\n";
const ROOT = "/0123456789abcdef0123456789abcdef/";

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});
const session = (): CompilerSession => ({
  open: async (source, files, texts) => compiler.open(source, files, texts),
  apply: async (transaction) => compiler.apply(transaction),
  locate: async (path) => compiler.locate(path),
  pathAt: async (index) => compiler.pathAt(index),
  describe: async (path) => compiler.describe(path),
  assetSets: async () => compiler.assetSets(),
  assetCatalog: async () => compiler.assetCatalog(),
  assetDrawings: async (name, ids) => compiler.assetDrawings(name, ids),
  assetImports: async () => compiler.assetImports(),
});

/** A fake `serve` holding one document and the texts it reads, which a test may change. */
function fakeServe(document: { text: string; texts?: Record<string, string> } | null, status = 404) {
  const hash = (text: string) => `${text.length}-${[...text].reduce((hash, c) => (hash * 31 + c.charCodeAt(0)) >>> 0, 7)}`;
  const digest = () => hash(document?.text ?? "");
  const version = () => {
    const texts = Object.entries(document?.texts ?? {});
    return texts.length === 0 ? digest() : `${digest()}+${hash(JSON.stringify(texts))}`;
  };
  const calls: Array<{ url: string; method: string; ifNoneMatch?: string | undefined }> = [];
  const fetcher = (async (url: string, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    // The proposals of the document, read beside it: none, as serve lists them when the folder
    // has no `proposals/`. They are not calls of the document.
    if (url.includes("/api/proposals/")) return Response.json({ document: "document.lcl", proposals: [] });
    calls.push({ url, method: init?.method ?? "GET", ifNoneMatch: headers["If-None-Match"] });
    if (headers["X-Lonely-Chart"] !== "1") return new Response("no marker", { status: 403 });
    if (!document) return new Response("There is nothing at this address.", { status });
    if (init?.method === "PUT") {
      if (headers["If-Match"] !== digest()) return Response.json({ message: "The file changed on disk since the studio read it. Read it again before saving.", digest: digest() }, { status: 412 });
      document.text = (JSON.parse(String(init.body)) as { text: string }).text;
      return Response.json({ path: "document.lcl", digest: digest() });
    }
    if (headers["If-None-Match"] === version()) return new Response(null, { status: 304 });
    const texts = document.texts ?? {};
    return Response.json({ path: "document.lcl", text: document.text, digest: digest(), version: version(), files: Object.keys(texts), texts });
  }) as typeof fetch;
  return { fetcher, calls };
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  globalThis.ResizeObserver = class {
    observe(): void {}
    disconnect(): void {}
    unobserve(): void {}
  };
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

/** A storage of the browser's kind, kept in memory. */
function memoryStorage(): Pick<Storage, "getItem" | "setItem"> & { readonly items: Map<string, string> } {
  const items = new Map<string, string>();
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

/** A storage that keeps the inspector open, as a person who opened it once finds it again. */
function inspectorOpen(): ReturnType<typeof memoryStorage> {
  const storage = memoryStorage();
  storage.setItem("lonely-chart:studio:inspector", JSON.stringify({ open: true, width: 288 }));
  return storage;
}

const render = (path: string | null, fetcher: typeof fetch, storage = memoryStorage()) =>
  act(() => root.render(<Studio address={{ root: ROOT, path }} fetcher={fetcher} session={session} tokens={light} storage={storage} />));
/** The code editor of the page. */
const codeView = () => EditorView.findFromDOM(host.querySelector(".cm-editor") as HTMLElement) as EditorView;
/** A tool of the toolbar over the canvas, by its label. */
const tool = (label: string) => [...host.querySelectorAll<HTMLButtonElement>(".studio-tools button")].find((element) => element.getAttribute("aria-label") === label);
/** The tool Box, then Enter: a box at the free place nearest the middle, as without a pointer. */
const addBox = async () => {
  await act(async () => {
    tool("Rectangle")?.click();
  });
  await act(async () => {
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  });
};
/** Let the promises of reading and compiling settle. */
const settle = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const text = () => host.textContent ?? "";

describe("the empty state", () => {
  test("names the next action when the address names no document", async () => {
    await render(null, fakeServe(null).fetcher);
    const status = host.querySelector('[role="status"]');
    expect(status?.textContent).toContain("No document is open.");
    expect(host.querySelector<HTMLAnchorElement>('main a[href]')?.getAttribute("href")).toBe(`${ROOT}studio/`);
    // No control that does nothing: without a document there is no Play and no count.
    expect(host.querySelector("button")).toBeNull();
  });
});

describe("the loading state", () => {
  test("appears only after 300 milliseconds", async () => {
    vi.useFakeTimers();
    let release: (value: Response) => void = () => {};
    const slow = (() => new Promise<Response>((resolve) => (release = resolve))) as unknown as typeof fetch;
    await render("document.lcl", slow);
    await settle(LOADING_DELAY_MS - 1);
    expect(text()).not.toContain("Opening");
    await settle(1);
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Opening document.lcl…");
    release(Response.json({ path: "document.lcl", text: FIXTURE, digest: "1", files: [] }));
    await settle();
    expect(text()).not.toContain("Opening");
    expect(host.querySelector("main svg")).not.toBeNull();
  });
});

describe("the error state", () => {
  test("says that the document is not in the folder, and what to do", async () => {
    vi.useFakeTimers();
    await render("missing.lcl", fakeServe(null).fetcher);
    await settle();
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("The document could not be opened.");
    expect(alert?.textContent).toContain("There is no document missing.lcl in the folder that lonely-chart serve serves.");
    expect(alert?.querySelector("a")?.textContent).toBe("Choose a document");
  });

  test("says that serve cannot be reached", async () => {
    vi.useFakeTimers();
    const down = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    await render("document.lcl", down);
    await settle();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("The studio cannot reach lonely-chart serve. Start it again, then reload this page.");
  });

  test("names the first error of a document that does not compile", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: BROKEN }).fetcher);
    await settle();
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("The document does not compile yet.");
    expect(alert?.textContent).toMatch(/line \d+: .+ Correct it in the code; the studio saves it\./);
    expect(host.querySelector("header button")?.getAttribute("aria-label")).toMatch(/1 error/);
  });
});

describe("the document", () => {
  test("is drawn on the canvas with its title, its problems and Play", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const title = JSON.parse(JSON.stringify(compiler.compile(FIXTURE).plan?.document.title));
    expect(host.querySelector("header")?.textContent).toContain(title);
    const svg = host.querySelector("main svg");
    expect(svg?.getAttribute("aria-label")).toMatch(/^The canvas: .+, at the end of the scene$/);
    expect(svg?.childElementCount).toBeGreaterThan(0);
    const buttons = [...host.querySelectorAll("header button")].map((button) => button.getAttribute("aria-label") ?? button.textContent);
    expect(buttons).toContain("Play");
    expect(buttons.some((label) => /problem|error|warning/i.test(label ?? ""))).toBe(true);
  });

  test("follows the file: a change on disk is read at the next poll, an unchanged file costs a 304", async () => {
    vi.useFakeTimers();
    const document = { text: FIXTURE };
    const serve = fakeServe(document);
    await render("document.lcl", serve.fetcher);
    await settle();
    await settle(POLL_MS);
    expect(serve.calls.at(-1)?.ifNoneMatch).toBeDefined();
    document.text = BROKEN;
    await settle(POLL_MS);
    // The text no longer parses: the canvas keeps the last plan, and a banner names the line.
    expect(host.querySelector("main svg")).not.toBeNull();
    expect([...host.querySelectorAll("header button")].map((button) => button.textContent)).not.toContain("Play");
    expect(text()).toMatch(/The text does not parse at line \d+: [^]+?\.(?<!\.\.) The canvas shows the last plan that compiled\./);
  });

  test("draws a Mermaid view from the text serve gives, and opens it again when only that file changes", async () => {
    vi.useFakeTimers();
    const fixture = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");
    const mermaid = readFileSync(resolve(fixture, "diagrams/order.mmd"), "utf8");
    const document = { text: readFileSync(resolve(fixture, "document.lcl.xml"), "utf8"), texts: { "diagrams/order.mmd": mermaid } };
    await render("document.lcl.xml", fakeServe(document).fetcher);
    await settle();
    // With the text, the view is drawn from the Mermaid file: no LCL-R042, no problem at all.
    const count = () => host.querySelector("header .ds-problems")?.getAttribute("aria-label");
    expect(count()).toBe("No problems");
    document.texts = { "diagrams/order.mmd": "flowchart TD\n  cart([Cart]) --> pay[Pay]\n" };
    await settle(POLL_MS);
    // The parts the document binds are gone from the file: the next read reports them.
    expect(count()).toMatch(/^\d+ errors?/);
  });

  test("says when serve stops answering, and stops saying it when it answers again", async () => {
    vi.useFakeTimers();
    const serve = fakeServe({ text: FIXTURE });
    let down = false;
    const fetcher = (async (url: string, init?: RequestInit) => {
      if (down) throw new TypeError("Failed to fetch");
      return serve.fetcher(url, init);
    }) as typeof fetch;
    await render("document.lcl", fetcher);
    await settle();
    down = true;
    await settle(POLL_MS);
    expect(text()).toContain("lonely-chart serve does not answer.");
    down = false;
    await settle(POLL_MS);
    expect(text()).not.toContain("lonely-chart serve does not answer.");
  });
});

describe("the selection", () => {
  const outlines = () => host.querySelectorAll("[data-selection] rect").length;
  // A press of the pointer on a node, or on the empty canvas, dragged by `dx`, `dy` pixels.
  const press = async (key: string | null, options: { dx?: number; dy?: number; shift?: boolean } = {}) =>
    act(async () => {
      const target = key === null ? host.querySelector(".studio-stage svg") : host.querySelector(`[data-key='${key}']`);
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100, shiftKey: options.shift ?? false };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      if (options.dx || options.dy) {
        target?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 100 + (options.dx ?? 0) / 2, clientY: 100 + (options.dy ?? 0) / 2 }));
        target?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 100 + (options.dx ?? 0), clientY: 100 + (options.dy ?? 0) }));
      }
      target?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 100 + (options.dx ?? 0), clientY: 100 + (options.dy ?? 0) }));
    });
  const clickNode = (key: string) => press(key);
  const key = async (name: string, shift = false) =>
    act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: name, shiftKey: shift, bubbles: true, cancelable: true }));
    });
  const said = () => host.querySelector(".studio-announce")?.textContent;

  test("a click on the canvas selects the node, outlines it, shows its text in the code and says it", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    expect(outlines()).toBe(0);
    await clickNode("receiver");
    await settle();
    expect(outlines()).toBe(1);
    const shown = codeView().state.selection.main;
    expect(FIXTURE.slice(shown.from, shown.to)).toBe("{entity: receiver, shape: rectangle, at: [1240, 480], size: [360, 120], text: Receiver}");
    expect(host.querySelector(".studio-announce")?.textContent).toBe("Receiver is selected.");
    // The empty canvas lets go of it.
    await press(null);
    await settle();
    expect(outlines()).toBe(0);
    expect(host.querySelector(".studio-announce")?.textContent).toBe("Nothing is selected.");
  });

  test("the style panel shows with the selection, writes a choice on every thing selected, and changes the layers", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const panel = () => host.querySelector<HTMLElement>("aside.studio-style");
    const option = (group: string, name: string) => panel()?.querySelector<HTMLElement>(`[data-choice='${group}'] [aria-label='${name}']`) ?? null;
    const choose = async (group: string, name: string) => {
      await act(async () => {
        option(group, name)?.click();
      });
      await settle();
    };
    expect(panel()).toBeNull();
    await clickNode("sender");
    await press("receiver", { shift: true });
    await settle();
    // Two boxes: the rows of a box, with its defaults pressed, and the alignment of two things.
    expect([...(panel()?.querySelectorAll("[data-choice], section") ?? [])].map((each) => each.getAttribute("data-choice") ?? each.getAttribute("aria-label"))).toEqual(["Stroke", "Background", "Stroke width", "Stroke style", "Sloppiness", "Edges", "Font family", "Font size", "Text align", "Text position", "Opacity", "Layers", "Align", "Actions"]);
    expect(option("Stroke style", "Solid")?.getAttribute("aria-checked")).toBe("true");
    await choose("Stroke style", "Dashed");
    await choose("Background", "Pale blue");
    const text = () => codeView().state.doc.toString();
    expect(text()).toContain("{entity: sender, shape: rectangle, at: [320, 480], size: [360, 120], text: Sender, line: dashed, fill: pale-blue}");
    expect(text()).toContain("{entity: receiver, shape: rectangle, at: [1240, 480], size: [360, 120], text: Receiver, line: dashed, fill: pale-blue}");
    expect(said()).toBe("Background: Pale blue, on 2 things.");
    // The default removes the key, so the document keeps only what differs from the theme.
    await choose("Stroke style", "Solid");
    expect(text()).toContain("text: Sender, fill: pale-blue}");
    // Sharp edges, as Excalidraw's Edges; the default, Round, is pressed until then.
    expect(option("Edges", "Round")?.getAttribute("aria-checked")).toBe("true");
    await choose("Edges", "Sharp");
    expect(text()).toContain("text: Sender, fill: pale-blue, edges: sharp}");
    // The fill takes a style once there is one, with Solid pressed; the drawn look and the font.
    expect(option("Fill", "Solid")?.getAttribute("aria-checked")).toBe("true");
    await choose("Fill", "Cross-hatch");
    await choose("Sloppiness", "Artist");
    await choose("Font family", "Hand-drawn");
    expect(text()).toContain("text: Sender, fill: pale-blue, edges: sharp, fill-style: cross-hatch, sloppiness: artist, font-family: hand-drawn}");
    expect(said()).toBe("Font family: Hand-drawn, on 2 things.");
    await choose("Fill", "Solid");
    await choose("Sloppiness", "Architect");
    await choose("Font family", "Normal");
    expect(text()).toContain("text: Sender, fill: pale-blue, edges: sharp}");
    // The color picker: the color chosen opens the grid, a letter takes a color, a digit a shade of its hue.
    await act(async () => {
      panel()?.querySelector<HTMLElement>("[data-choice-color='Stroke'] .ds-option-more")?.click();
    });
    await settle();
    const picker = document.querySelector<HTMLElement>("[role='dialog'][aria-label='Stroke color']");
    expect([...(picker?.querySelectorAll(".ds-choices-label") ?? [])].map((each) => each.textContent)).toEqual(["Colors", "Shades"]);
    expect(picker?.querySelector("input")?.labels?.[0]?.textContent).toBe("Hex code");
    const key = async (letter: string) => {
      await act(async () => {
        // The dialog holds the focus when it opens, as in a browser, so the keys come from it.
        (picker as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: letter, bubbles: true, cancelable: true }));
      });
      await settle();
    };
    await key("z");
    expect(said()).toBe("Stroke: Blue, on 2 things.");
    expect([...(picker?.querySelectorAll(".ds-choices:nth-of-type(2) [aria-label]") ?? [])].map((each) => each.getAttribute("aria-label")?.split(",")[0])).toEqual(["Faint blue", "Pale blue", "Soft blue", "Blue", "Deep blue"]);
    await key("5");
    expect(text()).toContain("text: Sender, fill: pale-blue, edges: sharp, stroke: deep-blue}");
    await act(async () => {
      picker?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(document.querySelector("[role='dialog'][aria-label='Stroke color']")).toBeNull();
    // The opacity, from 0 to 100 by tens: an arrow on the thumb is one change.
    const thumb = panel()?.querySelector<HTMLInputElement>("[data-choice='Opacity'] input[type='range']");
    expect(thumb?.value).toBe("100");
    await act(async () => {
      thumb?.focus();
      thumb?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(text()).toContain("edges: sharp, stroke: deep-blue, opacity: 90}");
    expect(said()).toBe("Opacity: 90, on 2 things.");
    thumb?.blur();
    // A connector alone: its own rows, and the arrowheads of Excalidraw.
    await press(null);
    await settle();
    expect(panel()).toBeNull();
    await clickNode("sends-to");
    await settle();
    expect(option("Arrow type", "Straight")).not.toBeNull();
    expect(panel()?.querySelector("[data-choice='Background']")).toBeNull();
    await choose("Arrow type", "Curved");
    await choose("End", "Triangle");
    expect(text()).toContain("{relation: sends-to, connector: curved, head: triangle}");
    // The layers: the connector goes to the back of the view.
    await act(async () => {
      panel()?.querySelector<HTMLElement>("[aria-label='Send to back']")?.click();
    });
    await settle();
    expect(text().indexOf("relation: sends-to")).toBeLessThan(text().indexOf("entity: sender, shape"));
    expect(said()).toBe("Sent it to the back.");
    // Ctrl or Cmd with Shift and ] brings it to the front, as in Excalidraw.
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "}", code: "BracketRight", ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(text().indexOf("relation: sends-to")).toBeGreaterThan(text().indexOf("entity: receiver, shape"));
    expect(said()).toBe("Brought it to the front.");
  });

  test("the main menu goes home, chooses the theme, and writes the background of the canvas", async () => {
    vi.useFakeTimers();
    const chosen: string[] = [];
    await act(() =>
      root.render(<Studio address={{ root: ROOT, path: "document.lcl" }} fetcher={fakeServe({ text: FIXTURE }).fetcher} session={session} tokens={light} storage={memoryStorage()} theme={{ value: "system", onChange: (theme) => chosen.push(theme) }} />),
    );
    await settle();
    const button = host.querySelector<HTMLElement>(".studio-menu-place [aria-label='Main menu']");
    expect(button).not.toBeNull();
    await act(async () => {
      button?.click();
    });
    const panel = () => document.querySelector<HTMLElement>(".studio-menu-panel");
    expect([...(panel()?.querySelectorAll("a") ?? [])].map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["All documents", ROOT + "studio/"],
      ["Play", expect.stringContaining("document.lcl")],
    ]);
    expect(panel()?.querySelector("[data-choice='Theme'] [aria-label='As the system']")?.getAttribute("aria-checked")).toBe("true");
    await act(async () => {
      panel()?.querySelector<HTMLElement>("[data-choice='Theme'] [aria-label='Dark']")?.click();
    });
    expect(chosen).toEqual(["dark"]);
    await act(async () => {
      panel()?.querySelector<HTMLElement>("[data-choice='Canvas background'] [aria-label='Pale yellow']")?.click();
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("  kind: canvas\n  size: [1920, 1080]\n  background: pale-yellow\n");
    expect(said()).toBe("Canvas background: pale-yellow.");
  });

  test("Escape on the canvas lets go of what is selected", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await clickNode("sender");
    await settle();
    expect(outlines()).toBe(1);
    const canvas = host.querySelector("main") as HTMLElement;
    canvas.focus();
    await act(async () => {
      canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    await settle();
    expect(outlines()).toBe(0);
  });

  test("Shift adds a node to the selection and takes it out again", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await clickNode("sender");
    await press("receiver", { shift: true });
    await settle();
    expect(outlines()).toBe(2);
    expect(said()).toBe("Sender → network and Receiver are selected.");
    await press("sender", { shift: true });
    await settle();
    expect(outlines()).toBe(1);
    expect(said()).toBe("Receiver is selected.");
    // A click without Shift on a selected node makes it the only one.
    await press("sender", { shift: true });
    await clickNode("receiver");
    await settle();
    expect(outlines()).toBe(1);
  });

  test("Tab goes from object to object, and a second Escape lets Tab leave the canvas", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    (host.querySelector("main") as HTMLElement).focus();
    await key("Tab");
    await settle();
    expect(said()).toBe("Sender → network is selected.");
    await key("Tab");
    await settle();
    expect(said()).toBe("Receiver is selected.");
    await key("Tab");
    await settle();
    expect(said()).toBe("Sender → network is selected.");
    await key("Tab", true);
    await settle();
    expect(said()).toBe("Receiver is selected.");
    await key("Escape");
    await settle();
    expect(outlines()).toBe(0);
    const leaves = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    await act(async () => {
      host.querySelector("main")?.dispatchEvent(leaves);
      host.querySelector("main")?.dispatchEvent(tab);
    });
    expect(tab.defaultPrevented).toBe(false);
  });
});

describe("the move", () => {
  const press = async (key: string, dx: number, dy: number) =>
    act(async () => {
      const target = host.querySelector(`[data-key='${key}']`);
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 100 + dx, clientY: 100 + dy }));
      target?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 100 + dx, clientY: 100 + dy }));
    });
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const nudge = async (name: string, shift = false) =>
    act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: name, shiftKey: shift, bubbles: true, cancelable: true }));
    });

  test("a drag writes the at of the box as one step of undo, and saves it", async () => {
    vi.useFakeTimers();
    const disk = { text: FIXTURE };
    await render("document.lcl", fakeServe(disk).fetcher);
    await settle();
    // The canvas is 960 pixels wide in jsdom for a scene of 1920: a pixel is two units.
    await press("receiver", 30, -20);
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: receiver, shape: rectangle, at: [1300, 440], size: [360, 120], text: Receiver}");
    expect(said()).toBe("Moved Receiver to 1300, 440.");
    // The outline, 4 pixels outside the box, follows it to its new place.
    expect(host.querySelector("[data-selection] rect")?.getAttribute("x")).toBe(String(1300 - 4 * 2));
    await settle(SAVE_DELAY_MS);
    expect(disk.text).toContain("at: [1300, 440]");
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("a drag snaps to the edges of another box with a guide, to the grid otherwise, and not with Ctrl", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const target = () => host.querySelector("[data-key='receiver']");
    const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
    // 4 pixels up is 8 units: the top of Receiver, at 472, is 8 units from Sender's, within 6 pixels.
    await act(async () => {
      target()?.dispatchEvent(new PointerEvent("pointerdown", at));
      target()?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 131, clientY: 96 }));
    });
    // The preview is drawn at the next frame.
    await settle(20);
    const lines = [...host.querySelectorAll<SVGLineElement>("[data-guides] line")];
    expect(lines.map((line) => [line.dataset["guide"], line.getAttribute("y1"), line.getAttribute("x1"), line.getAttribute("x2")])).toEqual([
      ["line", "480", "320", "1660"],
      ["line", "540", "320", "1660"],
      ["line", "600", "320", "1660"],
    ]);
    expect(host.querySelector("[data-grid]")?.getAttribute("display")).toBe("inline");
    // The ports of the box under the pointer give way to the move.
    expect(host.querySelectorAll("[data-connect] [data-port]")).toHaveLength(0);
    await act(async () => {
      target()?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 131, clientY: 96 }));
    });
    await settle();
    // Across, nothing is near: the left goes from 1302 to the grid, at 1300.
    expect(codeView().state.doc.toString()).toContain("{entity: receiver, shape: rectangle, at: [1300, 480], size: [360, 120], text: Receiver}");
    expect(host.querySelectorAll("[data-guides] line")).toHaveLength(0);
    expect(host.querySelector("[data-grid]")?.getAttribute("display")).toBe("none");
    // With Ctrl, the box goes where the pointer says, and no guide shows.
    await act(async () => {
      target()?.dispatchEvent(new PointerEvent("pointerdown", at));
      target()?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 101.5, clientY: 96, ctrlKey: true }));
    });
    await settle(20);
    expect(host.querySelectorAll("[data-guides] line")).toHaveLength(0);
    expect(host.querySelector("[data-grid]")?.getAttribute("display")).toBe("none");
    await act(async () => {
      target()?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 101.5, clientY: 96, ctrlKey: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: receiver, shape: rectangle, at: [1303, 472], size: [360, 120], text: Receiver}");
  });

  test("Alt with A aligns the left edges of the boxes selected, and Alt Shift H spaces three evenly", async () => {
    vi.useFakeTimers();
    const three = [
      "lcl: 1.0",
      "document: {id: three, title: Three, language: en}",
      "views:",
      "  - id: v",
      "    kind: canvas",
      "    size: [1920, 1080]",
      "    appearances:",
      "      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}",
      "      - {id: b, shape: rectangle, at: [460, 300], size: [100, 100], text: B}",
      "      - {id: c, shape: rectangle, at: [1000, 500], size: [200, 100], text: C}",
      "stories:",
      "  - id: main",
      "    audience: anyone",
      "    objectives:",
      "      - {id: see, statement: See the three.}",
      "    scenes:",
      "      - id: all",
      "        view: v",
      "        covers: [see]",
      "        actions:",
      "          - reveal: [a, b, c]",
      "",
    ].join("\n");
    await render("document.lcl", fakeServe({ text: three }).fetcher);
    await settle();
    // A box with only an id is keyed by its view and its name.
    await press("v/a", 0, 0);
    for (const key of ["v/b", "v/c"]) {
      await act(async () => {
        const target = host.querySelector(`[data-key='${key}']`);
        const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100, shiftKey: true };
        target?.dispatchEvent(new PointerEvent("pointerdown", at));
        target?.dispatchEvent(new PointerEvent("pointerup", at));
      });
    }
    await settle();
    const alt = async (code: string, shiftKey = false) =>
      act(async () => {
        (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "å", code, altKey: true, shiftKey, bubbles: true, cancelable: true }));
      });
    // Across, A runs from 100 to 300 and C from 1000 to 1200; with B's 100, that leaves 600
    // for two equal gaps of 300, so B goes to 600.
    await alt("KeyH", true);
    await settle();
    expect(codeView().state.doc.toString()).toContain("{id: b, shape: rectangle, at: [600, 300], size: [100, 100], text: B}");
    expect(said()).toBe("Spaced A, B and C evenly across.");
    await alt("KeyA");
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain("{id: b, shape: rectangle, at: [100, 300], size: [100, 100], text: B}");
    expect(text).toContain("{id: c, shape: rectangle, at: [100, 500], size: [200, 100], text: C}");
    expect(said()).toBe("Aligned the left edges of A, B and C.");
    await alt("KeyA");
    await settle();
    expect(said()).toBe("Aligned the left edges of A, B and C: they already are.");
    // Each arrangement is one step of undo.
    for (const _ of [1, 2]) {
      await act(async () => {
        document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
      });
      await settle();
    }
    expect(codeView().state.doc.toString()).toBe(three);
  });

  test("plus zooms, the wheel pans, Shift 2 zooms to what is selected and Shift 1 shows the whole scene, editing nothing", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const svg = () => host.querySelector(".studio-stage svg");
    expect(svg()?.getAttribute("viewBox")).toBe("0 0 1920 1080");
    expect(host.querySelector(".studio-corner-zoom")?.textContent).toBe("100%");
    expect(host.querySelector(".studio-minimap")).toBeNull();
    await nudge("+");
    await settle();
    expect(svg()?.getAttribute("viewBox")).toBe("480 270 960 540");
    expect(said()).toBe("Zoom 200%.");
    expect(host.querySelector(".studio-corner-zoom")?.textContent).toBe("200%");
    // The minimap shows the part of the scene on screen.
    const view = host.querySelector(".studio-minimap [data-minimap-view]");
    expect([view?.getAttribute("x"), view?.getAttribute("y"), view?.getAttribute("width"), view?.getAttribute("height")]).toEqual(["480", "270", "960", "540"]);
    // The wheel pans: 50 pixels down is 50 units at 200% on a canvas of 960 pixels.
    await act(async () => {
      host.querySelector(".studio-stage")?.dispatchEvent(new WheelEvent("wheel", { deltaY: 50, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(svg()?.getAttribute("viewBox")).toBe("480 320 960 540");
    // A drag at this zoom moves by fewer units: 30 pixels are 30 units, from 1240 to 1270, and
    // the grid takes it to 1280.
    await press("receiver", 30, 0);
    await settle();
    expect(codeView().state.doc.toString()).toContain("at: [1280, 480], size: [360, 120], text: Receiver}");
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "@", code: "Digit2", shiftKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    // Receiver, 360 by 120 at 1280 and 480: 432 by 144 with its margins, so 4.44 times across, centered on it.
    expect(said()).toBe("Zoom 444%, on what is selected.");
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "!", code: "Digit1", shiftKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(svg()?.getAttribute("viewBox")).toBe("0 0 1920 1080");
    expect(said()).toBe("Zoom 100%, the whole scene.");
    expect(host.querySelector(".studio-corner-zoom")?.textContent).toBe("100%");
    expect(host.querySelector(".studio-minimap")).toBeNull();
  });

  test("a press that moves less than the threshold is a click, and moves nothing", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("sender", 1, 1);
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    expect(said()).toBe("Sender → network is selected.");
  });

  test("the arrows nudge what is selected by one unit, and by ten with Shift", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("sender", 0, 0);
    await nudge("ArrowRight");
    await settle();
    await nudge("ArrowDown", true);
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: sender, shape: rectangle, at: [321, 490], size: [360, 120], text: Sender}");
    expect(said()).toBe("Moved Sender → network to 321, 490.");
  });

  test("a drag on the frame of a group moves its members, as one step of undo", async () => {
    vi.useFakeTimers();
    const grouped = [
      "lcl: 1.0",
      "document: {id: grouped, title: Grouped, language: en}",
      "views:",
      "  - id: v",
      "    kind: canvas",
      "    size: [1920, 1080]",
      "    appearances:",
      "      - {id: pair, members: [a, b], shape: rectangle}",
      "      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}",
      "      - {id: b, shape: rectangle, at: [100, 300], size: [200, 100], text: B}",
      "stories:",
      "  - id: main",
      "    audience: anyone",
      "    objectives:",
      "      - {id: see, statement: See the pair.}",
      "    scenes:",
      "      - id: only",
      "        view: v",
      "        covers: [see]",
      "        actions:",
      "          - reveal: [pair, a, b]",
      "",
    ].join("\n");
    await render("document.lcl", fakeServe({ text: grouped }).fetcher);
    await settle();
    expect(host.querySelector("[data-key='v/pair']")).not.toBeNull();
    await press("v/pair", 50, 0);
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain("{id: a, shape: rectangle, at: [200, 100], size: [200, 100], text: A}");
    expect(text).toContain("{id: b, shape: rectangle, at: [200, 300], size: [200, 100], text: B}");
    expect(said()).toBe("Moved A to 200, 100; B to 200, 300.");
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(grouped);
  });

  test("one box selected shows eight handles; a drag of one resizes the box as one step of undo", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const squares = () => host.querySelectorAll("[data-handles] rect").length / 2;
    expect(squares()).toBe(0);
    await press("receiver", 0, 0);
    await settle();
    expect(squares()).toBe(8);
    // Two boxes selected have no handles.
    await act(async () => {
      const sender = host.querySelector("[data-key='sender']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100, shiftKey: true };
      sender?.dispatchEvent(new PointerEvent("pointerdown", at));
      sender?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    expect(squares()).toBe(0);
    await press("receiver", 0, 0);
    await settle();
    // The corner at the bottom right, dragged 20 and 10 pixels: 40 and 20 units.
    await act(async () => {
      const handle = host.querySelector("[data-handles] rect[data-handle='se']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
      handle?.dispatchEvent(new PointerEvent("pointerdown", at));
      handle?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 120, clientY: 110 }));
      handle?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 120, clientY: 110 }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: receiver, shape: rectangle, at: [1240, 480], size: [400, 140], text: Receiver}");
    expect(said()).toBe("Resized Receiver to 400 by 140.");
    expect(squares()).toBe(8);
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("the round handle turns the box around its center, as one step of undo", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("receiver", 0, 0);
    await settle();
    expect(host.querySelectorAll("[data-handles] circle[data-handle='rotate']")).toHaveLength(2);
    // Receiver's center is at 1420 and 540, 710 and 270 pixels at half size. A press straight
    // above it, dragged to its right, turns it by a quarter.
    await act(async () => {
      const handle = host.querySelector("[data-handles] circle[data-handle='rotate']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 710, clientY: 200 };
      handle?.dispatchEvent(new PointerEvent("pointerdown", at));
      handle?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 760, clientY: 220 }));
      handle?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 780, clientY: 270 }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: receiver, shape: rectangle, at: [1240, 480], size: [360, 120], text: Receiver, rotate: 90deg}");
    expect(said()).toBe("Turned Receiver to 90 degrees.");
    // A turned box keeps its round handle and its outline turns; its square handles go.
    expect(host.querySelector("[data-selection] rect")?.getAttribute("transform")).toBe("rotate(90 1420 540)");
    expect(host.querySelectorAll("[data-handles] rect")).toHaveLength(0);
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("Delete removes the box selected with its connector, as one step of undo", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("receiver", 0, 0);
    await settle();
    await nudge("Delete");
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).not.toContain("{entity: receiver, shape: rectangle");
    expect(text).not.toContain("{relation: sends-to, connector: straight}");
    // The entity stays in the model; the actions that revealed the box and its connector, which
    // no view draws any more, go with them.
    expect(text).toContain("- id: receiver");
    expect(said()).toBe("Deleted Receiver and its connector. 2 actions no longer name them.");
    expect(host.querySelector("[data-key='receiver']")).toBeNull();
    expect(host.querySelectorAll("[data-selection] rect")).toHaveLength(0);
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("Delete takes a member out of its group and out of the actions that name it", async () => {
    vi.useFakeTimers();
    const grouped = [
      "lcl: 1.0",
      "document: {id: grouped, title: Grouped, language: en}",
      "views:",
      "  - id: v",
      "    kind: canvas",
      "    size: [1920, 1080]",
      "    appearances:",
      "      - {id: pair, members: [a, b], shape: rectangle}",
      "      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}",
      "      - {id: b, shape: rectangle, at: [100, 300], size: [200, 100], text: B}",
      "stories:",
      "  - id: main",
      "    audience: anyone",
      "    objectives:",
      "      - {id: see, statement: See the pair.}",
      "    scenes:",
      "      - id: only",
      "        view: v",
      "        covers: [see]",
      "        actions:",
      "          - reveal: [pair, a, b]",
      "",
    ].join("\n");
    await render("document.lcl", fakeServe({ text: grouped }).fetcher);
    await settle();
    await press("v/a", 0, 0);
    await settle();
    await nudge("Backspace");
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain("{id: pair, members: [b], shape: rectangle}");
    expect(text).toContain("- reveal: [pair, b]");
    expect(text).not.toContain("{id: a,");
    expect(said()).toBe("Deleted A. 1 action no longer names it.");
  });

  test("Delete refuses what would break the document, with the compiler's reason, and changes nothing", async () => {
    vi.useFakeTimers();
    // The only action of a `together` names the box: without it the `together` would hold
    // nothing, which the compiler refuses.
    const together = [
      "lcl: 1.0",
      "document: {id: together, title: Together, language: en}",
      "views:",
      "  - id: v",
      "    kind: canvas",
      "    size: [1920, 1080]",
      "    appearances:",
      "      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}",
      "stories:",
      "  - id: main",
      "    audience: anyone",
      "    objectives:",
      "      - {id: see, statement: See it.}",
      "    scenes:",
      "      - id: only",
      "        view: v",
      "        covers: [see]",
      "        actions:",
      "          - together: [{reveal: a}]",
      "",
    ].join("\n");
    await render("document.lcl", fakeServe({ text: together }).fetcher);
    await settle();
    await press("v/a", 0, 0);
    await settle();
    await nudge("Backspace");
    await settle();
    expect(codeView().state.doc.toString()).toBe(together);
    expect(said()).toMatch(/^Not deleted: /);
    expect(host.querySelector(".ds-save")?.textContent).toContain("Saved");
  });

  const chord = async (key: string) =>
    act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey: true, bubbles: true, cancelable: true }));
    });

  test("Ctrl D duplicates the box selected, moved by 20 units, and selects the copy", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("receiver", 0, 0);
    await settle();
    await chord("d");
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: receiver-2, shape: rectangle, at: [1260, 500], size: [360, 120], text: Receiver}");
    expect(said()).toBe("Duplicated Receiver as receiver-2.");
    expect(codeView().state.doc.toString()).toContain("          - reveal: receiver-2\n");
    const cursor = codeView().state.selection.main;
    expect(codeView().state.doc.sliceString(cursor.from, cursor.to)).toBe("{entity: receiver-2, shape: rectangle, at: [1260, 500], size: [360, 120], text: Receiver}");
    expect(host.querySelectorAll("[data-selection] rect")).toHaveLength(1);
    expect(host.querySelector("[data-key='receiver-2']")).not.toBeNull();
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("Ctrl C then Ctrl V pastes a copy, each paste 20 units further; Ctrl X cuts", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await chord("v");
    await settle();
    expect(said()).toBe("Nothing is copied yet. Select boxes on the canvas and press Ctrl C.");
    await press("receiver", 0, 0);
    await settle();
    await chord("c");
    await settle();
    expect(said()).toBe("Copied Receiver.");
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    await chord("v");
    await settle();
    await chord("v");
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain("{entity: receiver-2, shape: rectangle, at: [1260, 500], size: [360, 120], text: Receiver}");
    expect(text).toContain("{entity: receiver-3, shape: rectangle, at: [1280, 520], size: [360, 120], text: Receiver}");
    expect(text).toContain("    - id: receiver-3\n");
    expect(said()).toBe("Pasted Receiver as receiver-3.");
    // A cut copies, then removes the box and its connector.
    await press("sender", 0, 0);
    await settle();
    await chord("x");
    await settle();
    expect(said()).toBe("Cut Sender → network and its connector. 2 actions no longer name them.");
    expect(codeView().state.doc.toString()).not.toContain("{entity: sender, shape");
  });

  test("Ctrl G groups the boxes selected, revealed at the end of the scene; Ctrl Shift G takes the group apart", async () => {
    vi.useFakeTimers();
    const pair = [
      "lcl: 1.0",
      "document: {id: g, title: G, language: en}",
      "views:",
      "  - id: v",
      "    kind: canvas",
      "    size: [1920, 1080]",
      "    appearances:",
      "      - {id: a, shape: rectangle, at: [100, 100], size: [200, 100], text: A}",
      "      - {id: b, shape: rectangle, at: [100, 300], size: [200, 100], text: B}",
      "stories:",
      "  - id: main",
      "    audience: anyone",
      "    objectives:",
      "      - {id: see, statement: See the pair.}",
      "    scenes:",
      "      - id: only",
      "        view: v",
      "        covers: [see]",
      "        actions:",
      "          - reveal: [a, b]",
      "",
    ].join("\n");
    await render("document.lcl", fakeServe({ text: pair }).fetcher);
    await settle();
    const pick = async (key: string, shift: boolean) =>
      act(async () => {
        const target = host.querySelector(`[data-key='${key}']`);
        const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100, shiftKey: shift };
        target?.dispatchEvent(new PointerEvent("pointerdown", at));
        target?.dispatchEvent(new PointerEvent("pointerup", at));
      });
    await pick("v/a", false);
    await pick("v/b", true);
    await settle();
    await chord("g");
    await settle();
    const grouped = codeView().state.doc.toString();
    expect(grouped).toContain("      - {id: group, members: [a, b], shape: rectangle}\n      - {id: a,");
    expect(grouped).toContain("          - reveal: group\n");
    expect(said()).toBe("Grouped A and B as group.");
    const cursor = codeView().state.selection.main;
    expect(codeView().state.doc.sliceString(cursor.from, cursor.to)).toBe("{id: group, members: [a, b], shape: rectangle}");
    expect(host.querySelector("[data-key='v/group']")).not.toBeNull();
    expect(host.querySelectorAll("[data-selection] rect")).toHaveLength(1);
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "G", ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    const apart = codeView().state.doc.toString();
    expect(apart).not.toContain("members");
    expect(apart).toContain("          - reveal: [a, b]\n          - reveal: [a, b]\n");
    expect(said()).toBe("Ungrouped group: A and B.");
    expect(host.querySelectorAll("[data-selection] rect")).toHaveLength(2);
    // Two steps of undo give back the first text.
    for (const _ of [1, 2]) {
      await act(async () => {
        document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
      });
      await settle();
    }
    expect(codeView().state.doc.toString()).toBe(pair);
  });

  test("only viewing takes away the ports of the box under the pointer", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await act(async () => {
      (host.querySelector(".studio-stage") as HTMLElement).dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 250, clientY: 270 }));
    });
    expect(host.querySelectorAll("[data-connect] circle[data-port]")).toHaveLength(8);
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "r", code: "KeyR", altKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(host.querySelectorAll("[data-connect] circle[data-port]")).toHaveLength(0);
  });

  test("a box under the pointer shows four ports; a drag from one dropped on a box connects them", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    // Sender's center is at 500 and 540 in the scene, 250 and 270 pixels at half size.
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 250, clientY: 270 }));
    });
    expect(host.querySelectorAll("[data-connect] circle[data-port]")).toHaveLength(8);
    // Out to a port, the ports stay; far away, they go.
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 358, clientY: 270 }));
    });
    expect(host.querySelectorAll("[data-connect] circle[data-port]")).toHaveLength(8);
    // A port that stands over another box keeps the ports of its own: here the pointer is over
    // Receiver, but on the port of Sender.
    await act(async () => {
      host.querySelector("[data-connect] circle[data-port='e']")?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 710, clientY: 270 }));
    });
    expect(host.querySelector("[data-connect] circle[data-port='e']")?.getAttribute("cx")).toBe("716");
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 480, clientY: 60 }));
    });
    expect(host.querySelectorAll("[data-connect] *")).toHaveLength(0);
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 250, clientY: 270 }));
    });
    await act(async () => {
      const port = host.querySelector("[data-connect] circle[data-port='e']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 358, clientY: 270 };
      port?.dispatchEvent(new PointerEvent("pointerdown", at));
      port?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 600 }));
      port?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 710 }));
    });
    await act(async () => {
      vi.advanceTimersByTime(20);
    });
    expect(host.querySelector("[data-drop-target]")?.getAttribute("display")).toBe("inline");
    // The line is the connector as it will be drawn, an elbow from Sender to Receiver, and the
    // middles of Receiver's sides show where its end can be fixed, none of them chosen.
    expect(host.querySelector("[data-connect-line]")?.getAttribute("display")).toBe("none");
    expect(host.querySelector("[data-connect-route]")?.getAttribute("points")).toBe("680,540 1234,540");
    expect([...host.querySelectorAll("[data-side-point]")].map((each) => each.getAttribute("display"))).toEqual(["inline", "inline", "inline", "inline"]);
    expect(host.querySelectorAll("[data-side-point][data-chosen='true']")).toHaveLength(0);
    await act(async () => {
      host.querySelector("[data-connect] circle[data-port='e']")?.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, button: 0, clientX: 710, clientY: 270 }));
    });
    await settle();
    const text = codeView().state.doc.toString();
    // The model has a relation from Sender to Receiver that this view draws: a second one.
    expect(text).toContain("{id: sender-to-receiver, from: sender, to: receiver}");
    expect(text).toContain("  - {relation: sender-to-receiver, connector: elbow}\n");
    expect(text).toContain("reveal: sender-to-receiver");
    expect(said()).toBe("Connected Sender → network to Receiver.");
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("a box pulls a connector dragged near it, and the middle of a side fixes its end there", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 250, clientY: 270 }));
    });
    // Released 10 pixels before Receiver's left side, at its middle: outside the box, as an arrow
    // of Excalidraw binds before it touches a shape.
    await act(async () => {
      const port = host.querySelector("[data-connect] circle[data-port='e']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 358, clientY: 270 };
      port?.dispatchEvent(new PointerEvent("pointerdown", at));
      port?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 500 }));
      port?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 610 }));
    });
    await act(async () => {
      vi.advanceTimersByTime(20);
    });
    expect(host.querySelector("[data-drop-target]")?.getAttribute("display")).toBe("inline");
    expect(host.querySelector("[data-side-point='left']")?.getAttribute("data-chosen")).toBe("true");
    expect(host.querySelector("[data-connect-route]")?.getAttribute("points")).toBe("680,540 1234,540");
    await act(async () => {
      host.querySelector("[data-connect] circle[data-port='e']")?.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, button: 0, clientX: 610, clientY: 270 }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("  - {relation: sender-to-receiver, connector: elbow, to-side: left}\n");
    expect(said()).toBe("Connected Sender → network to Receiver at the middle of its left side.");
  });

  test("a connector dropped on no box brings a copy of its box there, connected", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 250, clientY: 270 }));
    });
    await act(async () => {
      const port = host.querySelector("[data-connect] circle[data-port='s']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 250, clientY: 330 };
      port?.dispatchEvent(new PointerEvent("pointerdown", at));
      port?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientY: 400 }));
      port?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientY: 450 }));
    });
    await act(async () => {
      vi.advanceTimersByTime(20);
    });
    // The copy shows where it will stand, its middle at the pointer, its corner on the grid.
    const ghost = host.querySelector("[data-drop-ghost]");
    expect(ghost?.getAttribute("display")).toBe("inline");
    expect(["x", "y", "width", "height"].map((name) => ghost?.getAttribute(name))).toEqual(["320", "840", "360", "120"]);
    expect(host.querySelector("[data-drop-target]")?.getAttribute("display")).toBe("none");
    await act(async () => {
      host.querySelector("[data-connect] circle[data-port='s']")?.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, button: 0, clientX: 250, clientY: 450 }));
    });
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain("{entity: sender-2, shape: rectangle, at: [320, 840], size: [360, 120], text: Sender}");
    expect(text).toContain("{id: sender-to-sender-2, from: sender, to: sender-2}");
    expect(said()).toBe("Added sender-2 below Sender → network, connected.");
    // One step of undo takes it all away.
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("Ctrl or Cmd with an arrow adds the next box that way, connected, and goes on from it", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await act(async () => {
      const target = host.querySelector("[data-key='sender']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 250, clientY: 270 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", metaKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: sender-2, shape: rectangle, at: [320, 720], size: [360, 120], text: Sender}");
    expect(said()).toBe("Added sender-2 below Sender → network, connected.");
    // The copy is selected: the next press goes on from it.
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", ctrlKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{id: sender-2-to-sender-3, from: sender-2, to: sender-3}");
    expect(said()).toBe("Added sender-3 to the right of Sender → network, connected.");
  });

  test("a click on a port adds a connected copy that way; the pad and the right button make from the box selected", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    const sourceText = () => codeView().state.doc.toString();
    // A click, with no drag, on the port below Sender, as on the arrows of draw.io.
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientX: 250, clientY: 270 }));
    });
    expect(host.querySelectorAll("[data-connect] path[data-port-arrow]")).toHaveLength(4);
    await act(async () => {
      const port = host.querySelector("[data-connect] circle[data-port='s']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 250, clientY: 330 };
      port?.dispatchEvent(new PointerEvent("pointerdown", at));
      port?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    expect(sourceText()).toContain('    - id: sender-2\n      title: "Sender \\u2192 network"\n');
    expect(sourceText()).toContain("{entity: sender-2, shape: rectangle, at: [320, 720], size: [360, 120], text: Sender}");
    expect(sourceText()).toContain("{id: sender-to-sender-2, from: sender, to: sender-2}");
    expect(said()).toBe("Added sender-2 below Sender → network, connected.");
    // The copy is selected, and its pad stands beside it.
    const pad = () => host.querySelector<HTMLElement>(".studio-pad");
    expect(pad()?.getAttribute("aria-label")).toBe("Make from Sender");
    expect([...(pad()?.querySelectorAll("button") ?? [])].map((each) => each.getAttribute("aria-label"))).toEqual(["Add a connected box", "Connect to…", "Change the shape", "Replace with an asset…", "Delete"]);
    // One step of undo takes the copy, its thing and its connector away.
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(sourceText()).toBe(FIXTURE);
    // The pad of Sender, selected: Change the shape, then Add a connected box, to its right.
    await act(async () => {
      const target = host.querySelector("[data-key='sender']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 250, clientY: 270 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    await act(async () => {
      pad()?.querySelector<HTMLButtonElement>("[aria-label='Change the shape']")?.click();
    });
    await settle();
    // The three shapes of a box that the language draws.
    expect([...document.querySelectorAll("[data-choice='Shape'] [aria-label]")].map((each) => each.getAttribute("aria-label"))).toEqual(["Rectangle", "Diamond", "Ellipse"]);
    await act(async () => {
      document.querySelector<HTMLElement>("[data-choice='Shape'] [aria-label='Ellipse']")?.click();
    });
    await settle();
    expect(sourceText()).toContain("{entity: sender, shape: ellipse, at: [320, 480]");
    await act(async () => {
      pad()?.querySelector<HTMLButtonElement>("[aria-label='Add a connected box']")?.click();
    });
    await settle();
    expect(sourceText()).toContain("{entity: sender-2, shape: ellipse, at: [800, 480], size: [360, 120], text: Sender}");
    // The right button on Receiver selects it and opens its menu; Delete deletes it.
    await act(async () => {
      host.querySelector("[data-key='receiver']")?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 700, clientY: 270 }));
    });
    await settle();
    const menu = () => document.querySelector<HTMLElement>("[role='menu'][aria-label='Menu of Receiver']");
    expect([...(menu()?.querySelectorAll("[role='menuitem']") ?? [])].map((each) => each.textContent?.replace(/[⌘⇧]|Ctrl|Shift|Delete$|Enter$/g, "").trim())).toContain("Add a connected box");
    expect(menu()?.querySelectorAll("[role='separator']").length).toBe(4);
    await act(async () => {
      [...(menu()?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])].find((each) => each.textContent?.startsWith("Delete"))?.click();
    });
    await settle();
    expect(sourceText()).not.toContain("{entity: receiver,");
    expect(menu()).toBeNull();
    // On the empty canvas, the menu of the canvas: Add a box here puts one at the pointer.
    await act(async () => {
      stageOf().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 100, clientY: 500 }));
    });
    await settle();
    const canvasMenu = document.querySelector<HTMLElement>("[role='menu'][aria-label='Menu of the canvas']");
    expect([...(canvasMenu?.querySelectorAll("[role='menuitem']") ?? [])].map((each) => each.querySelector(".ds-menu-label")?.textContent)).toEqual(["Paste", "Select all", "Add a box here", "Add a text here", "Show the whole scene", "Export image…", "Hide the panels", "View only"]);
    await act(async () => {
      [...(canvasMenu?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])].find((each) => each.textContent?.startsWith("Select all"))?.click();
    });
    await settle();
    expect(host.querySelectorAll("[data-selection] rect, [data-selection] *").length).toBeGreaterThan(0);
  });

  test("the tools: Arrow connects by a drag from a box to a box, Text and a double click put words where they are", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    expect([...host.querySelectorAll(".studio-tools button")].map((each) => each.getAttribute("aria-label"))).toEqual(["Keep the tool in use", "Hand", "Selection", "Rectangle", "Diamond", "Ellipse", "Arrow", "Line", "Draw", "Text", "Frame", "Eraser", "Space", "Assets"]);
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    // Arrow: a drag from anywhere inside Sender, at 250 and 270 pixels, to Receiver.
    await act(async () => {
      tool("Arrow")?.click();
    });
    expect(said()).toBe("Arrow: drag from a box to another box to connect them.");
    expect(stageOf().style.cursor).toBe("crosshair");
    await act(async () => {
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 250, clientY: 270 };
      stageOf().dispatchEvent(new PointerEvent("pointerdown", at));
      stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 600 }));
      stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 710 }));
    });
    await act(async () => {
      vi.advanceTimersByTime(20);
    });
    expect(host.querySelector("[data-drop-target]")?.getAttribute("display")).toBe("inline");
    await act(async () => {
      stageOf().dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, button: 0, clientX: 710, clientY: 270 }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{id: sender-to-receiver, from: sender, to: receiver}");
    expect(said()).toBe("Connected Sender → network to Receiver.");
    // The tool is used once.
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    expect(stageOf().style.cursor).toBe("");
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    // Text: a click on the empty canvas, at 960 and 120 in the scene, puts a text there with its
    // field open, its words selected so that typing replaces them.
    await act(async () => {
      tool("Text")?.click();
    });
    await act(async () => {
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 480, clientY: 60 };
      stageOf().dispatchEvent(new PointerEvent("pointerdown", at));
      stageOf().dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{id: text, shape: text, at: [800, 80], size: [320, 80], text: Text}");
    const field = host.querySelector<HTMLInputElement>("input.studio-text-field");
    expect(field?.value).toBe("Text");
    expect(document.activeElement).toBe(field);
    await act(async () => {
      if (field) field.value = "A note";
      field?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("text: A note}");
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    // A double click on the empty canvas puts a text there too, as in Excalidraw.
    document.elementFromPoint = () => null;
    await act(async () => {
      stageOf().dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: 480, clientY: 500 }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{id: text-2, shape: text, at: [800, 960], size: [320, 80], text: Text}");
    expect(host.querySelector<HTMLInputElement>("input.studio-text-field")?.value).toBe("Text");
  });

  test("a drag of Box or Text draws the size of what it makes, and the words typed stand alone", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    const drag = async (from: readonly [number, number], to: readonly [number, number]) => {
      await act(async () => {
        const at = { bubbles: true, pointerId: 1, button: 0, clientX: from[0], clientY: from[1] };
        stageOf().dispatchEvent(new PointerEvent("pointerdown", at));
        stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: (from[0] + to[0]) / 2, clientY: (from[1] + to[1]) / 2 }));
        stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: to[0], clientY: to[1] }));
      });
      await act(async () => {
        vi.advanceTimersByTime(20);
      });
      return async () => {
        await act(async () => {
          stageOf().dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, button: 0, clientX: to[0], clientY: to[1] }));
        });
        await settle();
      };
    };
    // Box: a drag from 100, 380 to 300, 480 pixels, at half size, is 400 by 200 units from 200, 760.
    await act(async () => {
      tool("Rectangle")?.click();
    });
    const release = await drag([100, 380], [300, 480]);
    expect(host.querySelector("[data-marquee]")?.getAttribute("display")).not.toBe("none");
    await release();
    expect(codeView().state.doc.toString()).toContain("shape: rectangle, at: [200, 760], size: [400, 200]}");
    expect(host.querySelector("[data-marquee]")?.getAttribute("display")).toBe("none");
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    // Text: a drag across the top makes a text as wide; its field opens over it, and while it
    // is open the canvas leaves its words out, so only the words typed show.
    await act(async () => {
      tool("Text")?.click();
    });
    await (await drag([400, 40], [700, 80]))();
    expect(codeView().state.doc.toString()).toContain("{id: text, shape: text, at: [800, 80], size: [600, 80], text: Text}");
    const field = host.querySelector<HTMLInputElement>("input.studio-text-field");
    expect(field?.value).toBe("Text");
    expect(host.querySelector("[data-key='v/text'] text, [data-key='text'] text")).toBeNull();
    await act(async () => {
      if (field) field.value = "Title";
      field?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(host.querySelector("input.studio-text-field")).toBeNull();
    expect([...host.querySelectorAll("[data-key] text")].map((each) => each.textContent)).toContain("Title");
  });

  test("the tools of the toolbar draw a diamond, an ellipse, a line and a stroke by hand, and the Eraser deletes", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    const code = () => codeView().state.doc.toString();
    // A stroke through points on screen: a pixel is two units, from the top left corner.
    const stroke = async (points: readonly (readonly [number, number])[], shiftKey = false) => {
      await act(async () => {
        const [first, ...rest] = points;
        const at = { bubbles: true, pointerId: 1, button: 0, shiftKey, clientX: first?.[0] ?? 0, clientY: first?.[1] ?? 0 };
        stageOf().dispatchEvent(new PointerEvent("pointerdown", at));
        for (const [x, y] of rest) stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: x, clientY: y }));
        const last = points.at(-1) ?? [0, 0];
        stageOf().dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: last[0], clientY: last[1] }));
      });
      await settle();
    };
    const choose = async (label: string) =>
      act(async () => {
        tool(label)?.click();
      });
    // Diamond with Shift: a drag of 200 by 40 pixels is a square of 400 units.
    await choose("Diamond");
    await stroke([[100, 380], [200, 400], [300, 420]], true);
    expect(code()).toContain("{entity: box, shape: diamond, at: [200, 760], size: [400, 400]}");
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    await choose("Ellipse");
    await stroke([[600, 40], [650, 60], [700, 90]]);
    expect(code()).toContain("{entity: box-2, shape: ellipse, at: [1200, 80], size: [200, 100]}");
    // Line with Shift: a drag a little off the level is level.
    await choose("Line");
    await stroke([[100, 100], [200, 104], [300, 110]], true);
    expect(code()).toMatch(/\{id: line, shape: line, from: \[200, 200\], to: \[60\d, 200\]\}/);
    // Draw keeps the turns of the stroke, from the top left corner of their box.
    await choose("Draw");
    await stroke([[100, 300], [110, 310], [120, 320], [140, 300], [160, 280]]);
    expect(code()).toContain("{id: sketch, shape: line, at: [200, 560], points: [[0, 40], [40, 80], [120, 0]]}");
    // The Eraser deletes what a drag passes over, and stays the tool.
    await choose("Eraser");
    await act(async () => {
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 300, clientY: 280 };
      host.querySelector("[data-key='wire/sketch']")?.dispatchEvent(new PointerEvent("pointerdown", at));
      host.querySelector("[data-key='wire/line']")?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 200, clientY: 100 }));
      stageOf().dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 200, clientY: 100 }));
    });
    await settle();
    expect(code()).not.toContain("id: sketch");
    expect(code()).not.toContain("id: line");
    expect(tool("Eraser")?.getAttribute("aria-pressed")).toBe("true");
  });

  test("Frame holds what it is drawn around, the lock lets a click pass, Space makes room, and Layers lists and hides", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const stageOf = () => host.querySelector(".studio-stage") as HTMLElement;
    const code = () => codeView().state.doc.toString();
    const said = () => host.querySelector(".studio-announce")?.textContent;
    const stroke = async (from: readonly [number, number], to: readonly [number, number]) => {
      await act(async () => {
        const at = { bubbles: true, pointerId: 1, button: 0, clientX: from[0], clientY: from[1] };
        stageOf().dispatchEvent(new PointerEvent("pointerdown", at));
        stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: (from[0] + to[0]) / 2, clientY: (from[1] + to[1]) / 2 }));
        stageOf().dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: to[0], clientY: to[1] }));
        stageOf().dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: to[0], clientY: to[1] }));
      });
      await settle();
    };
    // Frame, F: a drag around Sender draws a container that holds it, in front of it in the list.
    await act(async () => {
      tool("Frame")?.click();
    });
    await stroke([150, 230], [360, 320]);
    expect(code()).toContain("{id: frame, members: [sender], shape: rectangle, at: [300, 420], size: [420, 220], text: Frame}");
    expect(code().indexOf("id: frame,")).toBeLessThan(code().indexOf("{entity: sender,"));
    expect(said()).toBe("Added Frame around Sender. Press Enter to write its title.");
    // Ctrl Shift L locks the container selected, and lets go of it.
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "L", ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(code()).toContain("text: Frame, locked: true}");
    expect(said()).toBe("Locked Frame: a click passes it by. The right button on it unlocks it.");
    // The right button on what is locked offers only Unlock, and the canvas offers Unlock all.
    await act(async () => {
      host.querySelector("[data-key='wire/frame']")?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 160, clientY: 232 }));
    });
    await settle();
    const items = () => [...document.querySelectorAll<HTMLElement>("[role='menu'] [role='menuitem']")].map((each) => each.textContent?.split(/Ctrl|⌘/)[0]?.trim());
    expect(items()).toEqual(["Unlock"]);
    await act(async () => {
      document.querySelector<HTMLElement>("[role='menu'] [role='menuitem']")?.click();
    });
    await settle();
    expect(code()).not.toContain("locked: true");
    // Space, S: a drag to the right from between the boxes moves Receiver 120 units right.
    await act(async () => {
      tool("Space")?.click();
    });
    await stroke([500, 200], [560, 210]);
    expect(code()).toContain("{entity: receiver, shape: rectangle, at: [1360, 480], size: [360, 120], text: Receiver}");
    expect(said()).toBe("Made 120 units of room across: moved 1 thing.");
    // Layers lists the container with what it holds one step in; its eye hides it on the canvas only.
    await act(async () => {
      [...host.querySelectorAll<HTMLButtonElement>("button")].find((each) => each.getAttribute("aria-label") === "Layers")?.click();
    });
    await settle();
    const rows = () => [...host.querySelectorAll<HTMLElement>(".studio-layers-row")].map((row) => `${row.dataset.depth}:${row.querySelector(".studio-layers-name")?.textContent}`);
    // Front first: the connector, written last, is drawn on top.
    expect(rows()).toEqual(["0:sends a message", "0:Receiver", "0:Frame", "1:Sender"]);
    const before = code();
    await act(async () => {
      host.querySelector<HTMLButtonElement>(".studio-layers [aria-label='Hide Receiver']")?.click();
    });
    await settle();
    expect(host.querySelector("[data-key='receiver']")).toBeNull();
    expect(code()).toBe(before);
    expect(said()).toBe("Receiver is hidden on the canvas while you work. The story still shows it.");
  });

  test("a drag with Alt copies what it moves, Shift keeps a move on one axis, and the Hand only pans", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const code = () => codeView().state.doc.toString();
    const drag = async (key: string, dx: number, dy: number, keys: { altKey?: boolean; shiftKey?: boolean } = {}) => {
      await act(async () => {
        const target = host.querySelector(`[data-key='${key}']`);
        const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100, ...keys };
        target?.dispatchEvent(new PointerEvent("pointerdown", at));
        target?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: 100 + dx, clientY: 100 + dy }));
        target?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 100 + dx, clientY: 100 + dy }));
      });
      await settle();
    };
    // Alt: the receiver stays, and a copy of it, a new thing, goes 60 units right and 400 down.
    await drag("receiver", 30, 200, { altKey: true });
    expect(code()).toContain("{entity: receiver, shape: rectangle, at: [1240, 480], size: [360, 120], text: Receiver}");
    expect(code()).toMatch(/\{entity: receiver-2, shape: rectangle, at: \[1300, 880\], size: \[360, 120\], text: Receiver\}/);
    expect(host.querySelector(".studio-announce")?.textContent).toBe("Duplicated Receiver as receiver-2.");
    // Shift: a drag mostly to the right moves only to the right.
    await drag("sender", 40, 6, { shiftKey: true });
    expect(code()).toContain("{entity: sender, shape: rectangle, at: [400, 480], size: [360, 120], text: Sender}");
    // The Hand pans the view, and a drag on a box moves nothing.
    await act(async () => {
      tool("Hand")?.click();
    });
    const before = code();
    const viewBox = host.querySelector(".studio-stage svg")?.getAttribute("viewBox");
    await drag("sender", 50, 50);
    expect(code()).toBe(before);
    expect(host.querySelector(".studio-stage svg")?.getAttribute("viewBox")).not.toBe(viewBox);
  });

  test("a connector selected shows the handles of its route: the one between its ends adds a bend, and a double click on a bend removes it", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const code = () => codeView().state.doc.toString();
    const at = { bubbles: true, pointerId: 1, button: 0, clientX: 300, clientY: 200 };
    await act(async () => {
      const wire = host.querySelector("[data-key='sends-to']");
      wire?.dispatchEvent(new PointerEvent("pointerdown", at));
      wire?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    expect(host.querySelectorAll("[data-handles] circle[data-end]")).toHaveLength(4);
    expect(host.querySelectorAll("[data-handles] circle[data-insert]")).toHaveLength(2);
    expect(host.querySelector("[data-handles] circle[data-bend]")).toBeNull();
    // The handle halfway along the connector, dragged 100 pixels down, is a bend.
    await act(async () => {
      const insert = host.querySelector("[data-handles] circle[data-insert='0']");
      insert?.dispatchEvent(new PointerEvent("pointerdown", at));
      insert?.dispatchEvent(new PointerEvent("pointermove", { ...at, clientY: 300 }));
      insert?.dispatchEvent(new PointerEvent("pointerup", { ...at, clientY: 300 }));
    });
    await settle();
    expect(code()).toMatch(/\{relation: sends-to, [^}]*via: \[\[-?\d+, -?\d+\]\]\}/);
    expect(said()).toBe("Added a bend to sends a message.");
    expect(host.querySelectorAll("[data-handles] circle[data-bend]")).toHaveLength(2);
    // A double click on the bend takes it away, and the connector writes no bends.
    await act(async () => {
      host.querySelector("[data-handles] circle[data-bend='0']")?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: 300, clientY: 300 }));
    });
    await settle();
    expect(code()).not.toContain("via:");
    expect(said()).toBe("Removed bend 1 of sends a message.");
  });

  test("T, Escape and the numbers choose the tools, Q keeps the tool, and Enter puts a text in the middle", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const key = async (name: string) =>
      act(async () => {
        const canvas = host.querySelector<HTMLElement>("main.studio-canvas");
        canvas?.focus();
        canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
      });
    await key("t");
    expect(tool("Text")?.getAttribute("aria-pressed")).toBe("true");
    expect(said()).toBe("Text: click where the words go, or press Enter to put them in the middle.");
    await key("Escape");
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    await key("5");
    expect(tool("Arrow")?.getAttribute("aria-pressed")).toBe("true");
    await key("1");
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    for (const [name, label] of [["h", "Hand"], ["d", "Diamond"], ["o", "Ellipse"], ["l", "Line"], ["p", "Draw"], ["e", "Eraser"], ["0", "Eraser"]] as const) {
      await key(name);
      expect(tool(label)?.getAttribute("aria-pressed")).toBe("true");
    }
    // The lock keeps the tool once it is used, as Excalidraw's Q.
    await key("q");
    expect(tool("Keep the tool in use")?.getAttribute("aria-pressed")).toBe("true");
    await key("8");
    await key("Enter");
    await settle();
    expect(codeView().state.doc.toString()).toMatch(/\{id: text, shape: text, at: \[\d+, \d+\], size: \[320, 80\], text: Text\}/);
    expect(host.querySelector<HTMLInputElement>("input.studio-text-field")?.value).toBe("Text");
    expect(tool("Text")?.getAttribute("aria-pressed")).toBe("true");
  });

  test("A opens the list Connect ... to; Enter connects, Escape closes it", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("receiver", 0, 0);
    await settle();
    await nudge("a");
    await settle();
    const list = host.querySelector("section.studio-connect");
    expect(list?.getAttribute("aria-label")).toBe("Connect Receiver to");
    const items = [...host.querySelectorAll("[role='menuitem']")];
    expect(items.map((item) => item.textContent)).toEqual(["Sender → network"]);
    expect(host.querySelectorAll("[data-connect] circle[data-port]")).toHaveLength(8);
    await act(async () => {
      items[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(host.querySelector("section.studio-connect")).toBeNull();
    expect(document.activeElement).toBe(host.querySelector("main"));
    await nudge("a");
    await settle();
    await act(async () => {
      const item = host.querySelector("[role='menuitem']") as HTMLElement;
      item.focus();
      item.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      item.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{id: receiver-to-sender, from: receiver, to: sender}");
    expect(said()).toBe("Connected Receiver to Sender → network.");
    expect(host.querySelector("section.studio-connect")).toBeNull();
  });

  test("Enter edits the words of the box in place; Enter keeps them, as one step of undo", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("receiver", 0, 0);
    await settle();
    await nudge("Enter");
    await settle();
    const field = host.querySelector("input.studio-text-field") as HTMLInputElement;
    expect(field.value).toBe("Receiver");
    expect(field.getAttribute("aria-label")).toBe("Text of Receiver");
    expect(document.getElementById(field.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "Changes the text this view writes for the box. Enter keeps it, Escape leaves it as it was.",
    );
    expect(document.activeElement).toBe(field);
    // Receiver is 360 by 120 units at 1240 and 480: 180 by 60 pixels at half size.
    expect([field.style.left, field.style.top, field.style.width, field.style.height]).toEqual(["620px", "240px", "180px", "60px"]);
    // Ctrl Z in the field is the field's own: the document is not undone.
    await act(async () => {
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    });
    await act(async () => {
      field.value = "Receiver: the far end";
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain('{entity: receiver, shape: rectangle, at: [1240, 480], size: [360, 120], text: "Receiver: the far end"}');
    expect(said()).toBe("Changed the text of Receiver to Receiver: the far end.");
    expect(host.querySelector("input.studio-text-field")).toBeNull();
    expect(document.activeElement).toBe(host.querySelector("main"));
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("while an input method composes, Enter takes its candidate and edits nothing; Escape leaves the words", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await act(async () => {
      host.querySelector("[data-key='receiver']")?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    });
    await settle();
    const field = host.querySelector("input.studio-text-field") as HTMLInputElement;
    expect(field.value).toBe("Receiver");
    await act(async () => {
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      field.value = "受信";
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(host.querySelector("input.studio-text-field")).not.toBeNull();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    await act(async () => {
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "受信" }));
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("text: 受信}");
    // Escape leaves the words as they were. A double click aimed at the stage, as a browser
    // aims it after the press captured the pointer, finds the box under its point.
    const receiver = host.querySelector("[data-key='receiver']");
    document.elementFromPoint = () => receiver;
    await act(async () => {
      host.querySelector(".studio-stage svg")?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: 710, clientY: 270 }));
    });
    await settle();
    await act(async () => {
      const again = host.querySelector("input.studio-text-field") as HTMLInputElement;
      again.value = "Gone";
      again.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("text: 受信}");
    expect(host.querySelector("input.studio-text-field")).toBeNull();
    // The edit kept is one step of undo, after an edit left with Escape too.
    await act(async () => {
      (host.querySelector("main") as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "z", metaKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
  });

  test("a connector is not moved, and the studio says why", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await press("sends-to", 40, 0);
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    expect(said()).toBe("A connector follows the boxes it joins. Move one of them.");
  });
});

describe("the inspector", () => {
  const inspector = () => host.querySelector("#studio-inspector") as HTMLElement;
  const click = async (key: string) =>
    act(async () => {
      const target = host.querySelector(`[data-key='${key}']`);
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointerup", at));
    });
  /** The input of the inspector labelled `label`, in the group `group` when it is a pair. */
  const input = (label: string, group?: string): HTMLInputElement => {
    const scope = group ? ([...inspector().querySelectorAll("fieldset")].find((each) => each.querySelector("legend")?.textContent === group) as HTMLElement) : inspector();
    const found = [...scope.querySelectorAll("label")].find((each) => each.textContent === label);
    return document.getElementById(found?.getAttribute("for") ?? "") as HTMLInputElement;
  };
  /** Type into a field of React Aria and press a key in it. */
  const type = async (field: HTMLInputElement, value: string, key = "Enter") =>
    act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(field, value);
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  const said = () => host.querySelector(".studio-announce")?.textContent;

  test("shows the scene when nothing is selected, and the box and its entity when one is", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    expect(inspector().querySelector("h2")?.textContent).toBe("only-scene");
    // The scene, the view it shows, and under "Advanced" the keys of each that are not basic.
    expect([...inspector().querySelectorAll("h3")].map((each) => each.textContent)).toEqual(["This scene", "The view wire", "In this scene", "This scene", "The view wire"]);
    expect(input("View").value).toBe("wire");
    // A value that would add an error is refused with the compiler's words, and changes nothing.
    await type(input("View"), "wir");
    await settle();
    expect(inspector().textContent).toContain("Nothing in this document is named `wir`. Did you mean `wire`?");
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    await click("receiver");
    await settle();
    expect(inspector().querySelector("h2")?.textContent).toBe("Receiver");
    expect(inspector().textContent).toContain("A box of the view wire");
    expect([...inspector().querySelectorAll(".studio-inspector-body > section > h3")].map((each) => each.textContent)).toEqual(["In this view", "Receiver, in every view", "In this scene"]);
    expect([input("X", "Position").value, input("Y", "Position").value]).toEqual(["1240", "480"]);
    expect([input("Width", "Size").value, input("Height", "Size").value]).toEqual(["360", "120"]);
    expect(input("Text").value).toBe("Receiver");
    expect(input("Title").value).toBe("Receiver");
    // The keys that are not basic wait under Advanced.
    expect(inspector().querySelector("details summary")?.textContent).toBe("Advanced");
    expect(inspector().querySelector("details")?.hasAttribute("open")).toBe(false);
  });

  test("a field writes its value on Enter as one step of undo; a value it cannot take is refused under it", async () => {
    vi.useFakeTimers();
    const disk = { text: FIXTURE };
    await render("document.lcl", fakeServe(disk).fetcher);
    await settle();
    await click("receiver");
    await settle();
    await type(input("X", "Position"), "1200");
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: receiver, shape: rectangle, at: [1200, 480], size: [360, 120], text: Receiver}");
    expect(said()).toBe("Changed position of Receiver to 1200, 480.");
    expect(input("X", "Position").value).toBe("1200");
    await type(input("Y", "Position"), "far");
    await settle();
    expect(inspector().textContent).toContain("Y of position takes a number, such as 120.");
    expect(codeView().state.doc.toString()).toContain("at: [1200, 480]");
    // Escape puts back the value, and the error goes.
    await type(input("Y", "Position"), "far", "Escape");
    expect(input("Y", "Position").value).toBe("480");
    expect(inspector().textContent).not.toContain("takes a number");
    await settle(SAVE_DELAY_MS);
    expect(disk.text).toContain("at: [1200, 480]");
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    expect(input("X", "Position").value).toBe("1240");
  });

  test("the title of the entity changes everywhere; a view that says it differently offers the name", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await click("sender");
    await settle();
    expect(inspector().textContent).toContain('This view says it differently: "Sender", where the name is "Sender → network".');
    const use = [...inspector().querySelectorAll("button")].find((each) => each.textContent === "Use the name everywhere") as HTMLButtonElement;
    await act(async () => {
      use.click();
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain("{entity: sender, shape: rectangle, at: [320, 480], size: [360, 120]}");
    expect(inspector().textContent).not.toContain("says it differently");
    expect(said()).toBe("This view now says the name, Sender → network.");
    // The empty field says what the box shows instead.
    expect(input("Text").value).toBe("");
    expect(input("Text").placeholder).toBe("Sender → network, the name");
    await type(input("Title"), "Sender of the message");
    await settle();
    expect(codeView().state.doc.toString()).toContain("title: Sender of the message");
    expect(said()).toBe("Changed title of Sender → network to Sender of the message.");
  });

  test("opens folded, since the style panel styles the canvas, unfolds with its button and keeps its place for the next visit", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher, storage);
    await settle();
    expect(inspector().hidden).toBe(true);
    const toggle = host.querySelector("header [aria-label='Inspector']") as HTMLButtonElement;
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await act(async () => {
      toggle.click();
    });
    expect(inspector().hidden).toBe(false);
    expect(JSON.parse(storage.items.get("lonely-chart:studio:inspector") ?? "null")).toEqual({ open: true, width: 288 });
    const splitter = host.querySelector("[aria-label='Resize the inspector']");
    expect(splitter?.getAttribute("aria-valuemin")).toBe("240");
    expect(splitter?.getAttribute("aria-valuemax")).toBe("400");
  });
});

describe("a key that holds parts, in the inspector", () => {
  const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
  const inspector = () => host.querySelector("#studio-inspector") as HTMLElement;
  const said = () => host.querySelector(".studio-announce")?.textContent;
  /** The group of the key labelled `label` in the inspector, the last when nested ones share it. */
  const group = (label: string) => {
    const groups = [...inspector().querySelectorAll<HTMLElement>(".studio-inspector-parts")].filter((each) => each.querySelector(".studio-inspector-parts-head .ds-label")?.textContent === label);
    return groups.at(-1) as HTMLElement;
  };
  const rows = (scope: HTMLElement) => [...scope.querySelectorAll<HTMLButtonElement>(":scope > ol > li > .studio-inspector-item-row")];
  const button = (scope: HTMLElement, name: string) => [...scope.querySelectorAll<HTMLButtonElement>("button")].find((each) => each.textContent === name || each.getAttribute("aria-label") === name) as HTMLButtonElement;
  const press = async (target: HTMLElement) =>
    act(async () => {
      target.click();
    });
  /** Type into a field of several lines and press a key in it, with Ctrl when asked. */
  const typeArea = async (area: HTMLTextAreaElement, value: string, key: string, ctrlKey = false) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(area, value);
      area.dispatchEvent(new Event("input", { bubbles: true }));
      area.dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey, bubbles: true, cancelable: true }));
    });
  const chooseScene = async (id: string) => {
    await act(async () => {
      host.querySelector<HTMLElement>(`.studio-card[data-card='${id}']`)?.click();
    });
    await settle();
  };

  test("a row opens an item on its fields and tools; up, copy and remove change the list as one step of undo", async () => {
    vi.useFakeTimers();
    const disk = { text: OSI };
    await render("osi/document.lcl", fakeServe(disk).fetcher);
    await settle();
    await chooseScene("down-the-sender");
    const actions = group("Actions");
    expect(actions.querySelector(".studio-inspector-parts-head .studio-muted")?.textContent).toBe("9 items");
    expect(rows(actions).map((row) => row.textContent)).toEqual([
      "Reveal The message",
      "Spotlight Application and The message",
      "Move The message to 560, 270",
      "Move The message to 560, 380",
      "Together",
      "Checkpoint segment-built",
      "Together",
      "Together",
      "Together",
    ]);
    // A row is a button that opens its item, with its tools and its own fields under it.
    await press(rows(actions)[3] as HTMLElement);
    await settle();
    expect(rows(actions)[3]?.getAttribute("aria-expanded")).toBe("true");
    const opened = actions.querySelector("[role='group'][aria-label='Move The message to 560, 380']") as HTMLElement;
    expect([...opened.querySelectorAll(".studio-inspector-item-tools button")].map((each) => each.getAttribute("aria-label"))).toEqual([
      "Move Move The message to 560, 380 up",
      "Move Move The message to 560, 380 down",
      "Copy Move The message to 560, 380",
      "Remove Move The message to 560, 380",
    ]);
    expect([...opened.querySelectorAll("label")].map((each) => each.textContent).slice(0, 4)).toEqual(["Target", "X", "Y", "Duration"]);
    expect(opened.textContent).toContain("Easing");
    await press(button(opened, "Move Move The message to 560, 380 up"));
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain('<spotlight target="application message"/>\n            <move target="message" to="560, 380" duration="500ms"/>\n            <move target="message" to="560, 270" duration="500ms"/>');
    expect(said()).toBe("Moved Move The message to 560, 380 up in actions.");
    // The item stays open in its new place.
    expect(rows(group("Actions"))[2]?.getAttribute("aria-expanded")).toBe("true");
    // A copy of a checkpoint would name it twice: the compiler says so, and nothing changes.
    await press(rows(group("Actions"))[5] as HTMLElement);
    await settle();
    await press(button(group("Actions"), "Copy Checkpoint segment-built"));
    await settle();
    expect(group("Actions").textContent).toContain("The identifier `segment-built` already names a checkpoint.");
    expect(codeView().state.doc.toString()).toBe(text);
    await press(button(group("Actions"), "Remove Checkpoint segment-built"));
    await settle();
    expect(codeView().state.doc.toString()).not.toContain("segment-built");
    expect(said()).toBe("Removed Checkpoint segment-built from actions.");
    // Each is one step of undo, and the rest of the file is as it was.
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(OSI);
  });

  test("a together opened shows its own actions, as a list of its own", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await chooseScene("down-the-sender");
    await press(rows(group("Actions"))[4] as HTMLElement);
    await settle();
    // The last group named Actions is the together's own, inside the item opened.
    const inner = group("Actions");
    expect(inner.closest(".studio-inspector-item-body")).not.toBeNull();
    expect(rows(inner).map((row) => row.textContent)).toEqual(["Move The message to 560, 490", "Set The message to the state segment", "Spotlight Transport and The message"]);
    await press(rows(inner)[2] as HTMLElement);
    await settle();
    await press(button(inner, "Move Spotlight Transport and The message up"));
    await settle();
    expect(codeView().state.doc.toString()).toContain('<move target="message" to="560, 490" duration="600ms"/>\n              <spotlight target="transport message"/>\n              <set-state target="message" state="segment" duration="600ms"/>');
  });

  test("Edit as text shows the key as its element of XML; Ctrl Enter writes it with its comments, a mistake is said where it is", async () => {
    vi.useFakeTimers();
    const disk = { text: OSI };
    await render("osi/document.lcl", fakeServe(disk).fetcher, inspectorOpen());
    await settle();
    const appearances = () => group("Appearances");
    // The key waits under "Advanced" of the view.
    await act(async () => {
      appearances().closest("details")?.setAttribute("open", "");
    });
    await press(button(appearances(), "Edit as text"));
    await settle();
    const area = () => appearances().querySelector("textarea") as HTMLTextAreaElement;
    expect(document.activeElement).toBe(area());
    expect(area().value.split("\n")[0]).toBe("<appearances>");
    expect(area().value).toContain('\n  <appearance entity="physical" shape="rectangle" at="760, 880" size="400, 100" text="1 Physical"/>\n');
    const typed = area().value.replace('<appearance entity="physical" shape="rectangle" at="760, 880"', '<!-- The wire. -->\n  <appearance entity="physical" shape="rectangle" at="760, 900"');
    // A mistake is said under the field, with its line and its column, and nothing changes.
    await typeArea(area(), "<appearances><appearance entity=\"physical\"></appearances>", "Enter", true);
    await settle();
    expect(appearances().textContent).toContain("Line 1, column 44: `</appearances>` does not close `<appearance>`");
    expect(codeView().state.doc.toString()).toBe(OSI);
    await typeArea(area(), typed, "Enter", true);
    await settle();
    expect(codeView().state.doc.toString()).toContain('        <!-- The wire. -->\n        <appearance entity="physical" shape="rectangle" at="760, 900" size="400, 100" text="1 Physical"/>');
    expect(appearances().querySelector("textarea")).toBeNull();
    expect(document.activeElement?.textContent).toBe("Edit as text");
    expect(said()).toBe("Changed appearances of Seven layers.");
    // Escape leaves the text as it was.
    await press(button(appearances(), "Edit as text"));
    await settle();
    await typeArea(area(), "<appearances/>", "Escape");
    await settle();
    expect(appearances().querySelector("textarea")).toBeNull();
    expect(codeView().state.doc.toString()).toContain("at=\"760, 900\"");
  });

  test("a description is written over several lines, Enter a line break, Ctrl Enter the change", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await act(async () => {
      const target = host.querySelector("[data-key='transport']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    const label = [...inspector().querySelectorAll("label")].find((each) => each.textContent === "Description");
    const area = document.getElementById(label?.getAttribute("for") ?? "") as HTMLTextAreaElement;
    expect(area.tagName).toBe("TEXTAREA");
    await typeArea(area, "Delivery from one program to another.\nIt numbers the segments.", "Enter");
    await settle();
    expect(codeView().state.doc.toString()).toBe(OSI);
    await typeArea(area, "Delivery from one program to another.\nIt numbers the segments.", "Enter", true);
    await settle();
    expect(codeView().state.doc.toString()).toContain("<description>Delivery from one program to another.\nIt numbers the segments.</description>");
    expect(said()).toBe("Changed description of Transport.");
  });
});

describe("the storyboard", () => {
  const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
  const strip = () => host.querySelector(".studio-filmstrip") as HTMLElement;
  const cards = () => [...host.querySelectorAll<HTMLElement>(".studio-card")];
  const current = () => cards().find((card) => card.getAttribute("aria-selected") === "true")?.dataset.card;
  const canvasLabel = () => host.querySelector(".studio-canvas [aria-label^='The canvas']")?.getAttribute("aria-label");
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const press = async (key: string, options: KeyboardEventInit = {}) =>
    act(async () => {
      (document.activeElement ?? strip()).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options }));
    });
  const order = (text: string) => [...text.matchAll(/^ {8}<scene id="([a-z-]+)"/gm)].map((match) => match[1]);

  test("shows the scenes of the story as cards; a click shows that scene on the canvas and in the inspector", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    expect(cards().map((card) => card.dataset.card)).toEqual(["seven-layers", "two-hosts", "down-the-sender", "across-the-cable", "up-the-receiver", "what-tcp-ip-implements"]);
    expect(cards()[0]?.textContent).toContain("Seven layers");
    expect(cards()[0]?.getAttribute("aria-label")).toMatch(/^Scene 1 of 6, Seven layers, view stack · 8 steps · /);
    expect(current()).toBe("seven-layers");
    expect(canvasLabel()).toBe("The canvas: Seven layers, at the end of the scene");
    await act(async () => {
      cards()[3]?.click();
    });
    await settle();
    expect(current()).toBe("across-the-cable");
    expect(canvasLabel()).toBe("The canvas: Across the cable, at the end of the scene");
    expect(host.querySelector("#studio-inspector h2")?.textContent).toBe("Across the cable");
  });

  test("the arrows choose a scene; Space, the arrows and Space move it as one step of undo, each step said", async () => {
    vi.useFakeTimers();
    const disk = { text: OSI };
    await render("osi/document.lcl", fakeServe(disk).fetcher);
    await settle();
    await act(async () => {
      cards()[0]?.focus();
    });
    await press("ArrowRight");
    await settle();
    expect(current()).toBe("two-hosts");
    expect(document.activeElement?.getAttribute("data-card")).toBe("two-hosts");
    await press("End");
    await settle();
    expect(current()).toBe("what-tcp-ip-implements");
    await press(" ");
    expect(said()).toBe("Picked up What TCP/IP implements, scene 6 of 6. The arrows move it, Space puts it down, Escape cancels.");
    await press("ArrowLeft");
    expect(said()).toBe("What TCP/IP implements, now scene 5 of 6.");
    await press("ArrowLeft");
    expect(cards().map((card) => card.dataset.card).indexOf("what-tcp-ip-implements")).toBe(3);
    // Nothing is written until the card is put down.
    expect(codeView().state.doc.toString()).toBe(OSI);
    await press(" ");
    await settle();
    expect(said()).toBe("Moved What TCP/IP implements to scene 4 of 6.");
    expect(order(codeView().state.doc.toString())).toEqual(["seven-layers", "two-hosts", "down-the-sender", "what-tcp-ip-implements", "across-the-cable", "up-the-receiver"]);
    await settle(SAVE_DELAY_MS);
    expect(order(disk.text)[3]).toBe("what-tcp-ip-implements");
    await act(async () => {
      globalThis.document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle(SAVE_DELAY_MS);
    expect(codeView().state.doc.toString()).toBe(OSI);
  });

  test("Escape puts a card back where it was, and writes nothing", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await act(async () => {
      cards()[1]?.focus();
    });
    await press(" ");
    await press("ArrowRight");
    await press("Escape");
    await settle();
    expect(said()).toBe("Two hosts stays where it was.");
    expect(cards()[1]?.dataset.card).toBe("two-hosts");
    expect(codeView().state.doc.toString()).toBe(OSI);
  });

  test("counts the problems of each scene on its card", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    // A misspelled target: the canvas and the storyboard keep the last plan that compiled.
    const at = OSI.indexOf('target="application" duration') + 'target="applica'.length;
    await act(async () => {
      codeView().dispatch({ changes: { from: at, to: at + 1 }, userEvent: "input.type" });
    });
    await settle(600);
    expect(cards()[0]?.querySelector(".studio-card-problems")?.textContent).toBe("! 1");
    expect(cards()[0]?.getAttribute("aria-label")).toMatch(/, 1 error$/);
    expect(cards()[1]?.querySelector(".studio-card-problems")).toBeNull();
  });

  test("folds with its button and keeps its place for the next visit", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher, storage);
    await settle();
    const region = host.querySelector("#studio-storyboard") as HTMLElement;
    expect(region.hidden).toBe(false);
    const toggle = host.querySelector("header [aria-label='Storyboard']") as HTMLButtonElement;
    await act(async () => {
      toggle.click();
    });
    expect(region.hidden).toBe(true);
    expect(JSON.parse(storage.items.get("lonely-chart:studio:storyboard") ?? "null")).toEqual({ open: false, width: 136 });
    const splitter = host.querySelector("[aria-label='Resize the storyboard']");
    expect(splitter?.getAttribute("aria-orientation")).toBe("horizontal");
    expect([splitter?.getAttribute("aria-valuemin"), splitter?.getAttribute("aria-valuemax")]).toEqual(["112", "320"]);
  });
});

describe("the lanes of a choice", () => {
  const FOLDER = resolve(repository, "examples/golden/kubernetes-internals");
  const K8S = readFileSync(resolve(FOLDER, "document.lcl.xml"), "utf8");
  const texts = { "diagrams/apply.mmd": readFileSync(resolve(FOLDER, "diagrams/apply.mmd"), "utf8"), "diagrams/scheduling.mmd": readFileSync(resolve(FOLDER, "diagrams/scheduling.mmd"), "utf8") };
  const card = (id: string) => host.querySelector<HTMLElement>(`[data-card='${id}']`);
  const current = () => host.querySelector<HTMLElement>(".studio-card[aria-selected='true']")?.dataset.card;
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const press = async (key: string) =>
    act(async () => {
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });

  test("puts each other way of a choice in a lane under the scene that offers it, reached by the arrows down and up", async () => {
    vi.useFakeTimers();
    await render("k8s/document.lcl", fakeServe({ text: K8S, texts }).fetcher);
    await settle();
    // The main path in the first row, the two lanes in rows of their own, starting under the card after Into a Pod.
    expect(card("into-a-pod")?.style.gridRow).toBe("1");
    expect(card("into-a-pod")?.style.gridColumn).toBe("8");
    expect(card("every-part-is-a-loop")?.style.gridColumn).toBe("9");
    expect([card("a-container-crashes")?.style.gridRow, card("a-container-crashes")?.style.gridColumn]).toEqual(["2", "9"]);
    expect([card("a-node-is-lost")?.style.gridRow, card("a-node-is-lost")?.style.gridColumn]).toEqual(["3", "9"]);
    expect(card("a-node-is-lost")?.querySelector(".studio-card-choice")?.textContent).toBe("What if a node is lost?");
    expect(card("a-node-is-lost")?.querySelector(".studio-card-then")?.textContent).toBe("then: Every part is a loop");
    expect(card("a-node-is-lost")?.hasAttribute("data-lane")).toBe(true);
    // Down from Into a Pod enters the first lane, down again the second; up goes back to Into a Pod.
    await act(async () => {
      card("into-a-pod")?.click();
      card("into-a-pod")?.focus();
    });
    await settle();
    await press("ArrowDown");
    await settle();
    expect(current()).toBe("a-container-crashes");
    await press("ArrowDown");
    await settle();
    expect(current()).toBe("a-node-is-lost");
    expect(document.activeElement?.getAttribute("data-card")).toBe("a-node-is-lost");
    await press("ArrowUp");
    await press("ArrowUp");
    await settle();
    expect(current()).toBe("into-a-pod");
    // Right on the main row goes to the scene the choices return to.
    await press("ArrowRight");
    await settle();
    expect(current()).toBe("every-part-is-a-loop");
    // A card of a lane is not picked up: it follows its choice.
    await act(async () => {
      card("a-node-is-lost")?.click();
      card("a-node-is-lost")?.focus();
    });
    await press(" ");
    await settle();
    expect(said()).toBe("A node is lost follows a choice, so it stays in its lane. Change where the choice leads in the code.");
    expect(host.querySelector("[data-picked]")).toBeNull();
    expect(codeView().state.doc.toString()).toBe(K8S);
  });

  test("moves a scene of the main row by its place in the order written, and says why a move that breaks the story is refused", async () => {
    vi.useFakeTimers();
    await render("k8s/document.lcl", fakeServe({ text: K8S, texts }).fetcher);
    await settle();
    const ids = () => [...codeView().state.doc.toString().matchAll(/^ {8}<scene id="([a-z-]+)"/gm)].map((match) => match[1]);
    // Before Every part is a loop, which leads to it, no path would reach The whole path.
    await act(async () => {
      card("the-whole-path")?.click();
      card("the-whole-path")?.focus();
    });
    await press(" ");
    await press("ArrowLeft");
    await press(" ");
    await settle();
    expect(said()).toBe("Not moved: No path through the story reaches `the-whole-path`. Lead to it with `next` or a choice from another scene, or remove it.");
    expect(codeView().state.doc.toString()).toBe(K8S);
    // Into a node, one place to the left on the row, is written one place earlier.
    await act(async () => {
      card("into-a-node")?.click();
      card("into-a-node")?.focus();
    });
    await press(" ");
    await press("ArrowLeft");
    await press(" ");
    await settle();
    expect(said()).toBe("Moved Into a node to scene 6 of 12.");
    const scenes = ids().slice(ids().indexOf("the-control-plane"));
    expect(scenes.slice(4, 8)).toEqual(["scheduling", "into-a-node", "how-the-scheduler-chooses", "into-a-pod"]);
  });
});

describe("in this scene", () => {
  const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
  const rows = () => [...host.querySelectorAll<HTMLElement>("#studio-inspector .studio-moment")];
  const chosen = () => rows().find((row) => row.getAttribute("aria-selected") === "true")?.querySelector(".studio-moment-label")?.textContent;
  const canvasLabel = () => host.querySelector(".studio-canvas [aria-label^='The canvas']")?.getAttribute("aria-label");
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const press = async (key: string) =>
    act(async () => {
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });

  test("lists the actions of the scene; choosing one shows the moment after it and its text in the code", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher, inspectorOpen());
    await settle();
    expect(host.querySelector("#studio-inspector section[aria-label='In this scene'] h3")?.textContent).toBe("In this scene");
    expect(rows().map((row) => row.querySelector(".studio-moment-label")?.textContent)).toEqual([
      "Reveal Stack title",
      "Reveal Application",
      "Reveal Presentation",
      "Reveal Session",
      "Reveal Transport",
      "Reveal Network",
      "Reveal Data link",
      "Reveal Physical",
      "The end of the scene",
    ]);
    expect(rows()[1]?.querySelector(".studio-moment-timing")?.textContent).toBe("at 0.5\u00a0s · 400\u00a0ms");
    expect(chosen()).toBe("The end of the scene");
    await act(async () => {
      rows()[1]?.click();
    });
    await settle();
    expect(chosen()).toBe("Reveal Application");
    expect(canvasLabel()).toBe("The canvas: Seven layers, after Reveal Application");
    expect(said()).toBe("The canvas shows the moment after Reveal Application, at 0.9 seconds.");
    const { from, to } = codeView().state.selection.main;
    expect(codeView().state.sliceDoc(from, to)).toBe('<reveal target="application" duration="400ms"/>');
    // The arrows choose the next moment, End the end of the scene; nothing is written.
    await act(async () => {
      rows()[1]?.focus();
    });
    await press("ArrowDown");
    await settle();
    expect(canvasLabel()).toBe("The canvas: Seven layers, after Reveal Presentation");
    expect(document.activeElement?.getAttribute("data-moment")).toBe("stories/main/scenes/seven-layers/actions/#3");
    await press("End");
    await settle();
    expect(canvasLabel()).toBe("The canvas: Seven layers, at the end of the scene");
    expect(said()).toBe("The canvas shows the end of the scene.");
    expect(codeView().state.doc.toString()).toBe(OSI);
  });

  test("goes back to the end when another scene is chosen, and is not shown with a box selected", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await act(async () => {
      rows()[2]?.click();
    });
    await settle();
    await act(async () => {
      host.querySelector<HTMLElement>("[data-card='two-hosts']")?.click();
    });
    await settle();
    expect(canvasLabel()).toBe("The canvas: Two hosts, at the end of the scene");
    expect(rows()[0]?.querySelector(".studio-moment-label")?.textContent).toMatch(/^Change to the view hosts, by morph$/);
    await act(async () => {
      const target = host.querySelector("[data-key='cable']");
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
    // With a box selected, "In this scene" offers the actions for it, not the list of moments.
    const section = host.querySelector("#studio-inspector section[aria-label='In this scene']");
    expect(section?.querySelector("[role='listbox']")).toBeNull();
    expect([...(section?.querySelectorAll("button") ?? [])].map((button) => button.textContent)).toEqual(["Hide it", "Put it in the spotlight", "Move it", "Zoom to it"]);
    expect(section?.querySelector(".studio-adding p")?.textContent).toBe("New actions go at the end of the scene.");
  });

  test("adds an action after the moment shown, which becomes the moment; one step of undo takes it back", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    const button = (label: string) => [...host.querySelectorAll<HTMLButtonElement>("#studio-inspector .studio-adding button")].find((each) => each.textContent === label);
    // With nothing selected: a wait and a zoom out, after the moment chosen.
    await act(async () => {
      rows()[1]?.click();
    });
    await settle();
    expect(host.querySelector("#studio-inspector .studio-adding p")?.textContent).toBe("New actions go after Reveal Application.");
    expect([...host.querySelectorAll("#studio-inspector .studio-adding button")].map((each) => each.textContent)).toEqual(["Wait 1 second", "Zoom out to the whole view", "Add a choice"]);
    await act(async () => {
      button("Zoom out to the whole view")?.click();
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain('<reveal target="application" duration="400ms"/>\n            <zoom/>\n            <reveal target="presentation" duration="400ms"/>');
    expect(said()).toBe("Added Zoom out to the whole view.");
    expect(chosen()).toBe("Zoom out to the whole view");
    expect(canvasLabel()).toBe("The canvas: Seven layers, after Zoom out to the whole view");
    const { from, to } = codeView().state.selection.main;
    expect(codeView().state.sliceDoc(from, to)).toBe("<zoom/>");
    // One step of undo gives back the document.
    await act(async () => {
      host.querySelector<HTMLElement>(".studio-canvas")?.dispatchEvent(new KeyboardEvent("keydown", { key: "z", metaKey: true, ctrlKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(OSI);
  });

  test("adds a choice: a new scene in a lane under the scene, chosen, and one step of undo takes it back", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await act(async () => {
      host.querySelector<HTMLElement>("[data-card='two-hosts']")?.click();
    });
    await settle();
    await act(async () => {
      [...host.querySelectorAll<HTMLButtonElement>("#studio-inspector .studio-adding button")].find((each) => each.textContent === "Add a choice")?.click();
    });
    await settle();
    expect(said()).toBe("Added the choice Another way to Two hosts: it leads to the new scene Another way, which returns to Down the sender. Change their words in the code.");
    expect(codeView().state.doc.toString()).toContain('<choices>\n            <choice label="Continue" scene="down-the-sender"/>\n            <choice label="Another way" scene="another-way"/>\n          </choices>');
    expect(host.querySelector("[data-card='another-way']")?.hasAttribute("data-lane")).toBe(true);
    expect(host.querySelector(".studio-card[aria-selected='true']")?.getAttribute("data-card")).toBe("another-way");
    expect(canvasLabel()).toBe("The canvas: Another way, at the end of the scene");
    await act(async () => {
      host.querySelector<HTMLElement>(".studio-canvas")?.dispatchEvent(new KeyboardEvent("keydown", { key: "z", metaKey: true, ctrlKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(OSI);
    // At the end of the story a choice has nowhere to come back to.
    await act(async () => {
      host.querySelector<HTMLElement>("[data-card='what-tcp-ip-implements']")?.click();
    });
    await settle();
    await act(async () => {
      [...host.querySelectorAll<HTMLButtonElement>("#studio-inspector .studio-adding button")].find((each) => each.textContent === "Add a choice")?.click();
    });
    await settle();
    expect(said()).toBe("What TCP/IP implements ends the story, so a choice would have nowhere to come back to. Add a scene after it first.");
  });

  test("says that a scene of a generated layer is told in a scene of the author's own", async () => {
    vi.useFakeTimers();
    const folder = resolve(repository, "tests/fixtures/valid/46-generated-layer");
    const text = readFileSync(resolve(folder, "document.lcl.xml"), "utf8");
    const layer = readFileSync(resolve(folder, "generated/payment-platform.lcl.xml"), "utf8");
    await render("pay/document.lcl.xml", fakeServe({ text, texts: { "generated/payment-platform.lcl.xml": layer } }).fetcher);
    await settle();
    const story = [...host.querySelectorAll<HTMLElement>(".studio-storyboard [role='option']")];
    expect(story.length).toBeGreaterThan(0);
    // The author's story comes first: its scene offers the actions.
    const where = () => host.querySelector("#studio-inspector .studio-adding p")?.textContent;
    expect(where()).toBe("New actions go at the end of the scene.");
    // The generated story, chosen in the storyboard, offers none, and says why.
    const select = host.querySelector<HTMLSelectElement>(".studio-storyboard select");
    await act(async () => {
      if (!select) return;
      select.value = "main";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await settle();
    expect(where()).toBe("This scene comes from a generated layer; tell the story in a scene of your own.");
    expect(host.querySelectorAll("#studio-inspector .studio-adding button")).toHaveLength(0);
  });
});

describe("the asset drawer", () => {
  const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const toggle = () => [...host.querySelectorAll<HTMLButtonElement>(".studio-tools button")].find((element) => element.getAttribute("aria-label") === "Assets");
  const drawer = () => host.querySelector<HTMLElement>("#studio-drawer");
  const tiles = () => [...host.querySelectorAll<HTMLButtonElement>("#studio-drawer .studio-drawer-tile")];
  const undo = async () =>
    act(async () => {
      host.querySelector<HTMLElement>(".studio-canvas")?.dispatchEvent(new KeyboardEvent("keydown", { key: "z", metaKey: true, ctrlKey: true, bubbles: true, cancelable: true }));
    });

  test("opens from the tools over the canvas, finds by a word, places a drawing in the middle of the view, and one undo takes it back", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    expect(drawer()).toBeNull();
    await act(async () => {
      toggle()?.click();
    });
    await settle();
    expect(toggle()?.getAttribute("aria-pressed")).toBe("true");
    expect([...host.querySelectorAll("#studio-drawer .studio-drawer-set")].map((each) => each.getAttribute("aria-label"))).toEqual(["Your library", "lonely-chart/annotations", "lonely-chart/aws", "lonely-chart/azure", "lonely-chart/badges", "lonely-chart/brands", "lonely-chart/gcp", "lonely-chart/icons", "lonely-chart/infrastructure", "lonely-chart/logos", "lonely-chart/messaging", "lonely-chart/shapes"]);
    // A large set shows its first 60 drawings, and says how many more a word finds.
    expect(tiles()).toHaveLength(456);
    expect([...host.querySelectorAll("#studio-drawer .studio-drawer-more")].map((each) => each.textContent)).toEqual(["And 703 more. Type a name to find one.", "And 584 more. Type a name to find one.", "And 3,477 more. Type a name to find one.", "And 2,025 more. Type a name to find one.", "And 156 more. Type a name to find one.", "And 1,370 more. Type a name to find one.", "And 3,417 more. Type a name to find one."]);
    // The mark of a product is drawn in its owner's color, and says whose mark it is.
    const kafka = tiles().find((each) => each.textContent === "Apache Kafka");
    expect(kafka?.querySelector("path")?.getAttribute("fill")).toBe("#231F20");
    expect(kafka?.getAttribute("title")).toBe("messaging.kafka, Apache-2.0, a mark of The Apache Software Foundation");
    // A badge is the product's name on its color, in white or black, whichever reads on it.
    const abb = tiles().find((each) => each.textContent === "ABB");
    const pill = abb?.querySelector<HTMLElement>(".studio-drawer-pill");
    expect(pill?.style.backgroundColor).toBe("rgb(255, 0, 15)");
    expect(pill?.style.color).toBe("rgb(0, 0, 0)");
    expect(abb?.getAttribute("title")).toBe("badges.abb, CC0-1.0, a badge");
    expect(abb?.closest("ul")?.className).toBe("studio-drawer-pills");
    // The search field has the focus; a word keeps the drawings it begins a word of.
    const search = document.activeElement as HTMLInputElement;
    expect(search.tagName).toBe("INPUT");
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(search, "cylind");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(tiles().map((each) => each.textContent)).toEqual(["Cylinder"]);
    expect(tiles()[0]?.querySelectorAll("path").length).toBeGreaterThan(0);
    await act(async () => {
      tiles()[0]?.click();
    });
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain('    <import assets="lonely-chart/shapes" version="0.1.0"/>');
    expect(text).toMatch(/<appearance id="cylinder" asset="shapes\.cylinder" at="\d+, \d+" size="\d+, \d+"\/>/);
    expect(said()).toMatch(/^Placed Cylinder as cylinder at \d+, \d+, and imported lonely-chart\/shapes\.$/);
    // The new box is selected, so the inspector shows it.
    expect(host.querySelector("#studio-inspector h2")?.textContent).toBe("cylinder");
    await undo();
    await settle();
    expect(codeView().state.doc.toString()).toBe(OSI);
    // Escape closes the drawer and gives the focus back to its button.
    await act(async () => {
      tiles()[0]?.focus();
      tiles()[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(drawer()).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });

  test("reads the catalog once, from the pointer on its button, and only the imports and the drawings on screen after", async () => {
    vi.useFakeTimers();
    const catalog = vi.spyOn(compiler, "assetCatalog");
    const whole = vi.spyOn(compiler, "assetSets");
    const imports = vi.spyOn(compiler, "assetImports");
    const drawings = vi.spyOn(compiler, "assetDrawings");
    try {
      await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
      await settle();
      // The pointer on Assets starts reading the catalog before the drawer opens.
      await act(async () => {
        toggle()?.closest("[data-drawer-toggle]")?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
      });
      await settle();
      expect(catalog).toHaveBeenCalledTimes(1);
      for (let round = 0; round < 2; round += 1) {
        await act(async () => {
          toggle()?.click();
        });
        await settle();
        expect(tiles()).toHaveLength(456);
        await act(async () => {
          toggle()?.click();
        });
        await settle();
      }
      expect(catalog).toHaveBeenCalledTimes(1);
      expect(whole).not.toHaveBeenCalled();
      expect(imports).toHaveBeenCalledTimes(2);
      // The drawings were asked for once, for the tiles on screen and not the 12,000 of the sets.
      const asked = drawings.mock.calls.reduce((sum, [, ids]) => sum + ids.length, 0);
      expect(asked).toBeGreaterThan(300);
      expect(asked).toBeLessThan(456);
    } finally {
      for (const spy of [catalog, whole, imports, drawings]) spy.mockRestore();
    }
  });

  test("places a drawing dragged onto the canvas where it is let go", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await act(async () => {
      toggle()?.click();
    });
    await settle();
    const data = new Map<string, string>();
    const transfer = { types: [] as string[], setData: (type: string, value: string) => { data.set(type, value); transfer.types.push(type); }, getData: (type: string) => data.get(type) ?? "", effectAllowed: "", dropEffect: "" };
    const server = tiles().find((each) => each.getAttribute("title")?.startsWith("infrastructure.server,"));
    const drag = (type: string, target: Element | null | undefined) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, { dataTransfer: { value: transfer }, clientX: { value: 0 }, clientY: { value: 0 } });
      target?.dispatchEvent(event);
      return event;
    };
    await act(async () => {
      drag("dragstart", server);
    });
    expect(transfer.types).toEqual(["application/x-lonely-chart-asset"]);
    const stage = host.querySelector(".studio-stage");
    expect(drag("dragover", stage).defaultPrevented).toBe(true);
    await act(async () => {
      drag("drop", stage);
    });
    await settle();
    expect(codeView().state.doc.toString()).toMatch(/<appearance id="server" asset="infrastructure\.server" at="-?\d+, -?\d+" size="101, 120"\/>/);
    expect(codeView().state.doc.toString()).toContain('            <reveal target="server"/>\n');
  });

  test("keeps a box in the library, places it in another document, removes it, and replaces a box by a drawing with its connector kept", async () => {
    vi.useFakeTimers();
    const PLACED = readFileSync(resolve(repository, "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml"), "utf8");
    const storage = memoryStorage();
    const menuOn = async (key: string, title: string) => {
      await act(async () => {
        host.querySelector(`[data-key='${key}']`)?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 300, clientY: 300 }));
      });
      await settle();
      return document.querySelector<HTMLElement>(`[role='menu'][aria-label='Menu of ${title}']`);
    };
    const choose = async (menu: HTMLElement | null, label: string) => {
      await act(async () => {
        [...(menu?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])].find((each) => each.textContent?.startsWith(label))?.click();
      });
      await settle();
    };
    // Add to library, in the menu of Transport, keeps it in the browser's storage.
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher, storage);
    await settle();
    await choose(await menuOn("transport", "4 Transport"), "Add to library");
    expect(said()).toBe("Kept Transport in your library. Open Assets to place it in any document.");
    const kept = JSON.parse(storage.getItem("lonely-chart:studio:library") ?? "[]") as { title: string }[];
    expect(kept.map((entry) => entry.title)).toEqual(["Transport"]);
    // In another document, the drawer shows it first; a press places it with its entity.
    await act(async () => root.render(<></>));
    await render("request/document.lcl", fakeServe({ text: PLACED }).fetcher, storage);
    await settle();
    await act(async () => {
      toggle()?.click();
    });
    await settle();
    const library = () => host.querySelector<HTMLElement>("#studio-drawer [aria-label='Your library']");
    const entry = () => library()?.querySelector<HTMLButtonElement>(".studio-drawer-tile");
    expect(entry()?.textContent).toBe("Transport");
    expect(entry()?.querySelectorAll("rect")).toHaveLength(1);
    await act(async () => {
      entry()?.click();
    });
    await settle();
    const text = () => codeView().state.doc.toString();
    expect(text()).toContain('<entity id="transport" title="Transport">');
    expect(text()).toMatch(/<appearance entity="transport" shape="rectangle" at="\d+, \d+" size="400, 100" text="4 Transport"\/>/);
    expect(said()).toBe("Placed Transport as transport.");
    // The cross on the tile removes the entry.
    await act(async () => {
      library()?.querySelector<HTMLButtonElement>("[aria-label='Remove Transport from your library']")?.click();
    });
    await settle();
    expect(said()).toBe("Removed Transport from your library.");
    expect(storage.getItem("lonely-chart:studio:library")).toBe("[]");
    expect(library()?.textContent).toContain("Select boxes, then choose Add to library");
    await act(async () => {
      toggle()?.click();
    });
    await settle();
    // Replace with an asset…, in the menu of Server, opens the drawer to replace it.
    await choose(await menuOn("server", "Server"), "Replace with an asset…");
    expect(drawer()?.querySelector("h2")?.textContent).toBe("Replace Server");
    expect(library()).toBeNull();
    const search = document.activeElement as HTMLInputElement;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(search, "cylind");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      tiles()[0]?.click();
    });
    await settle();
    // Server, 120 by 140 at 680, 110, keeps its middle, 740, 180: the cylinder, 100 by 120, stands at 690, 120.
    expect(text()).toContain('<appearance entity="server" asset="shapes.cylinder" at="690, 120" size="100, 120" text="Server"/>');
    expect(text()).toContain('<appearance relation="asks"/>');
    expect(said()).toBe("Replaced Server with Cylinder and imported lonely-chart/shapes. Its connections stay.");
    expect(drawer()).toBeNull();
  });
});

describe("adding a box and a scene", () => {
  const BLANK = readFileSync(resolve(repository, "libraries/templates/blank/document.lcl.xml"), "utf8");
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const button = (words: string) => [...host.querySelectorAll<HTMLButtonElement>("button")].find((element) => element.textContent === words);
  const canvasKey = async (key: string, extra: KeyboardEventInit = {}) =>
    act(async () => {
      const canvas = host.querySelector<HTMLElement>(".studio-canvas");
      canvas?.focus();
      canvas?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra }));
    });

  test("the tool Box and Enter put a box in the middle of a blank canvas, selected, and R and Enter a second beside it", async () => {
    vi.useFakeTimers();
    await render("story.lcl.xml", fakeServe({ text: BLANK }).fetcher);
    await settle();
    await addBox();
    await settle();
    const text = codeView().state.doc.toString();
    expect(text).toContain('    <entities>\n      <entity id="box" title="Box"/>\n    </entities>\n');
    expect(text).toContain('      <appearances>\n        <appearance entity="box" shape="rectangle" at="800, 440" size="320, 200"/>\n      </appearances>\n');
    expect(text).toContain('          <actions>\n            <reveal target="box"/>\n          </actions>\n');
    expect(said()).toBe("Added Box at 800, 440. Press Enter to write its words, or A to connect it.");
    expect(host.querySelector("#studio-inspector h2")?.textContent).toBe("Box");
    // The canvas has the focus, so Enter writes the words of the box, as the status line says.
    expect(document.activeElement).toBe(host.querySelector("main.studio-canvas"));
    await act(async () => {
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    const words = host.querySelector<HTMLInputElement>("input.studio-text-field");
    expect(words?.value).toBe("Box");
    // The box writes no text of its own, so its words name the thing in every view.
    await act(async () => {
      if (words) words.value = "Kettle";
      words?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain('    <entities>\n      <entity id="box" title="Kettle"/>\n    </entities>\n');
    expect(said()).toBe("Renamed Box to Kettle in every view.");
    await canvasKey("z", { metaKey: true, ctrlKey: true });
    await settle();
    await canvasKey("r");
    expect(tool("Rectangle")?.getAttribute("aria-pressed")).toBe("true");
    expect(said()).toBe("Rectangle: click where the box goes, or drag its size; Shift makes it square. Enter puts it in the middle.");
    await canvasKey("Enter");
    await settle();
    // The tool is used once: the canvas is back to Selection.
    expect(tool("Selection")?.getAttribute("aria-pressed")).toBe("true");
    expect(codeView().state.doc.toString()).toContain('<entity id="box-2" title="Box 2"/>');
    expect(said()).toMatch(/^Added Box 2 at \d+, \d+\./);
    // One undo takes the second box back, the next the first.
    await canvasKey("z", { metaKey: true, ctrlKey: true });
    await canvasKey("z", { metaKey: true, ctrlKey: true });
    await settle();
    expect(codeView().state.doc.toString()).toBe(BLANK);
  });

  test("Add a scene puts Scene 2 after the scene on screen and shows it", async () => {
    vi.useFakeTimers();
    await render("story.lcl.xml", fakeServe({ text: BLANK }).fetcher);
    await settle();
    await act(async () => {
      button("Add a scene")?.click();
    });
    await settle();
    expect(codeView().state.doc.toString()).toContain('        <scene id="scene-2" title="Scene 2" view="canvas">\n          <actions/>\n        </scene>\n');
    expect([...host.querySelectorAll(".studio-storyboard [role='option']")].map((each) => each.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(said()).toBe("Added Scene 2 after First scene. It starts where First scene ends; add a box, or move one, to show something new.");
    // A box added now is revealed in Scene 2.
    await addBox();
    await settle();
    expect(codeView().state.doc.toString()).toContain('        <scene id="scene-2" title="Scene 2" view="canvas">\n          <actions>\n            <reveal target="box"/>\n          </actions>\n');
  });
});

describe("the first steps", () => {
  const BLANK = readFileSync(resolve(repository, "libraries/templates/blank/document.lcl.xml"), "utf8");
  const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
  const steps = () => host.querySelector<HTMLElement>(".studio-steps");
  const button = (words: string) => [...host.querySelectorAll<HTMLButtonElement>("button")].find((element) => element.textContent === words);
  const done = () => [...host.querySelectorAll(".studio-step")].map((each) => each.hasAttribute("data-done"));

  test("a blank canvas lists the three steps, which tick as a box and a scene are added", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    await render("tea.lcl.xml", fakeServe({ text: BLANK }).fetcher, storage);
    await settle();
    expect(steps()?.querySelector("h2")?.textContent).toBe("First steps");
    expect(steps()?.textContent).toContain("0 of 3 done");
    expect(done()).toEqual([false, false, false]);
    // Only the next step says how.
    expect([...host.querySelectorAll(".studio-step-how")].map((each) => each.textContent)).toEqual(["Choose Box in the tools over the canvas, or press R, and click where it goes. Enter names it."]);
    expect(JSON.parse(storage.items.get("lonely-chart:studio:first-steps") ?? "{}")).toEqual({ "tea.lcl.xml": "open" });
    await addBox();
    await settle();
    expect(done()).toEqual([true, false, false]);
    expect(steps()?.textContent).toContain("1 of 3 done");
    await act(async () => {
      button("Add a scene")?.click();
    });
    await settle();
    await addBox();
    await settle();
    expect(done()).toEqual([true, false, true]);
    // An undo unticks what it takes back.
    await act(async () => {
      host.querySelector<HTMLElement>(".studio-canvas")?.dispatchEvent(new KeyboardEvent("keydown", { key: "z", metaKey: true, ctrlKey: true, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(done()).toEqual([true, false, false]);
  });

  test("folds to one line kept for the next visit, and is hidden while the document has an error", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    await render("tea.lcl.xml", fakeServe({ text: BLANK }).fetcher, storage);
    await settle();
    await act(async () => {
      button("Fold")?.click();
    });
    expect(button("First steps, 0 of 3 done")).toBeDefined();
    expect(host.querySelector(".studio-step")).toBeNull();
    expect(JSON.parse(storage.items.get("lonely-chart:studio:first-steps") ?? "{}")).toEqual({ "tea.lcl.xml": "folded" });
    await act(async () => root.render(<></>));
    await render("tea.lcl.xml", fakeServe({ text: BLANK }).fetcher, storage);
    await settle();
    expect(button("First steps, 0 of 3 done")).toBeDefined();
    await act(async () => {
      codeView().dispatch({ changes: { from: BLANK.indexOf('view="canvas"'), to: BLANK.indexOf('view="canvas"') + 13, insert: 'view="nothing"' } });
    });
    await settle(1500);
    expect(steps()).toBeNull();
  });

  test("a document that was not blank when first opened is offered none; one kept open says when all are done, and Close puts it away", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    await render("osi.lcl", fakeServe({ text: OSI }).fetcher, storage);
    await settle();
    expect(steps()).toBeNull();
    expect(storage.items.get("lonely-chart:studio:first-steps")).toBeUndefined();
    await act(async () => root.render(<></>));
    storage.setItem("lonely-chart:studio:first-steps", JSON.stringify({ "osi.lcl": "open" }));
    await render("osi.lcl", fakeServe({ text: OSI }).fetcher, storage);
    await settle();
    expect(steps()?.textContent).toContain("3 of 3 done");
    expect(steps()?.textContent).toContain("Your story has a thing, a connection and a scene of its own. Press Play to watch it.");
    await act(async () => {
      button("Close")?.click();
    });
    expect(steps()).toBeNull();
    expect(JSON.parse(storage.items.get("lonely-chart:studio:first-steps") ?? "{}")).toEqual({ "osi.lcl": "closed" });
  });
});

describe("the cursor", () => {
  const outlines = () => host.querySelectorAll("[data-selection] rect").length;
  test("the cursor in the code outlines the thing it is in, and nothing outside one", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await act(async () => {
      codeView().dispatch({ selection: { anchor: FIXTURE.indexOf("text: Sender") }, userEvent: "select" });
    });
    await settle();
    expect(outlines()).toBe(1);
    expect(host.querySelector("[data-selection] rect")?.getAttribute("x")).toBe(String(320 - 4 * (1920 / 960)));
    // An entity of the model is outlined in the view too.
    await act(async () => {
      codeView().dispatch({ selection: { anchor: FIXTURE.indexOf("id: receiver") + 4 }, userEvent: "select" });
    });
    await settle();
    expect(outlines()).toBe(1);
    await act(async () => {
      codeView().dispatch({ selection: { anchor: FIXTURE.indexOf("language: en") }, userEvent: "select" });
    });
    await settle();
    expect(outlines()).toBe(0);
  });
});

describe("the code", () => {
  test("shows the document's text, and saves what is typed one second after the last key", async () => {
    vi.useFakeTimers();
    const document = { text: FIXTURE };
    const serve = fakeServe(document);
    await render("document.lcl", serve.fetcher);
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    expect(host.querySelector(".ds-save")?.textContent).toContain("Saved");
    await act(async () => {
      codeView().dispatch({ changes: { from: FIXTURE.length, insert: "# Edited in the studio.\n" }, userEvent: "input.type" });
    });
    await settle();
    expect(host.querySelector(".ds-save")?.textContent).toContain("Saving");
    expect(serve.calls.some((call) => call.method === "PUT")).toBe(false);
    await settle(SAVE_DELAY_MS);
    expect(document.text).toBe(`${FIXTURE}# Edited in the studio.\n`);
    expect(host.querySelector(".ds-save")?.textContent).toContain("Saved");
    // The studio's own write, read back at the next poll, changes nothing.
    await settle(POLL_MS);
    expect(codeView().state.doc.toString()).toBe(document.text);
  });

  test("keeps the document, its history and its place when the system changes theme", async () => {
    vi.useFakeTimers();
    const disk = { text: FIXTURE };
    const serve = fakeServe(disk);
    await render("document.lcl", serve.fetcher);
    await settle();
    await act(async () => {
      codeView().dispatch({ changes: { from: 0, insert: "# A first line.\n" }, userEvent: "input.type" });
    });
    await settle();
    const view = codeView();
    const reads = serve.calls.filter((call) => call.method === "GET").length;
    // The page gives a new fetcher and the dark tokens when the system turns dark.
    const again: typeof fetch = (input, init) => serve.fetcher(input, init);
    await act(() => root.render(<Studio address={{ root: ROOT, path: "document.lcl" }} fetcher={again} session={session} tokens={dark} storage={memoryStorage()} />));
    await settle();
    expect(codeView()).toBe(view);
    expect(serve.calls.filter((call) => call.method === "GET").length).toBe(reads);
    await settle(SAVE_DELAY_MS);
    expect(disk.text.startsWith("# A first line.")).toBe(true);
    await act(async () => {
      globalThis.document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle(SAVE_DELAY_MS);
    expect(disk.text).toBe(FIXTURE);
  });

  test("undoes with Ctrl Z from anywhere, and the undone text is saved too", async () => {
    vi.useFakeTimers();
    const document = { text: FIXTURE };
    await render("document.lcl", fakeServe(document).fetcher);
    await settle();
    await act(async () => {
      codeView().dispatch({ changes: { from: 0, insert: "# A first line.\n" }, userEvent: "input.type" });
    });
    await settle(SAVE_DELAY_MS);
    expect(document.text.startsWith("# A first line.")).toBe(true);
    await act(async () => {
      globalThis.document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    await settle(SAVE_DELAY_MS);
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    expect(document.text).toBe(FIXTURE);
  });

  test("on a change on disk while text is unsaved, writes nothing until the person chooses", async () => {
    vi.useFakeTimers();
    const document = { text: FIXTURE };
    await render("document.lcl", fakeServe(document).fetcher);
    await settle();
    await act(async () => {
      codeView().dispatch({ changes: { from: 0, insert: "# Mine.\n" }, userEvent: "input.type" });
    });
    document.text = `# Theirs.\n${FIXTURE}`;
    await settle(POLL_MS);
    expect(text()).toContain("The file changed on disk since the studio read it. Nothing is written until you choose.");
    expect(host.querySelector(".ds-save")?.textContent).toContain("Not saved");
    await settle(SAVE_DELAY_MS);
    expect(document.text).toBe(`# Theirs.\n${FIXTURE}`);
    const take = [...host.querySelectorAll("button")].find((button) => button.textContent === "Take the file's version") as HTMLButtonElement;
    await act(async () => {
      take.click();
    });
    await settle();
    expect(codeView().state.doc.toString()).toBe(document.text);
    expect(host.querySelector(".ds-save")?.textContent).toContain("Saved");
    expect(text()).not.toContain("Nothing is written until you choose.");
  });

  test("keeps the person's version over the file when asked", async () => {
    vi.useFakeTimers();
    const document = { text: FIXTURE };
    await render("document.lcl", fakeServe(document).fetcher);
    await settle();
    await act(async () => {
      codeView().dispatch({ changes: { from: 0, insert: "# Mine.\n" }, userEvent: "input.type" });
    });
    document.text = `# Theirs.\n${FIXTURE}`;
    await settle(POLL_MS);
    const keep = [...host.querySelectorAll("button")].find((button) => button.textContent === "Keep my version") as HTMLButtonElement;
    await act(async () => {
      keep.click();
    });
    await settle();
    expect(document.text).toBe(`# Mine.\n${FIXTURE}`);
    expect(host.querySelector(".ds-save")?.textContent).toContain("Saved");
  });

  test("shows a problem of the list in the code, selected", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: BROKEN }).fetcher);
    await settle();
    await act(async () => {
      (host.querySelector(".ds-problems") as HTMLButtonElement).click();
    });
    const show = [...globalThis.document.querySelectorAll('[role="dialog"] button')].find((button) => button.textContent === "Show in the code") as HTMLButtonElement;
    await act(async () => {
      show.click();
    });
    await settle();
    const error = compiler.compile(BROKEN).diagnostics[0];
    expect(codeView().state.selection.main.from).toBe(error?.start.index);
    expect(codeView().hasFocus).toBe(true);
  });

  test("opens hidden, unfolds with its button, folds with its divider, and keeps its width for the next visit", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    // Kept open by an earlier visit, the code still opens hidden: a person opens it on purpose.
    storage.items.set(CODE_PREFERENCE, JSON.stringify({ open: true, width: 480 }));
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher, storage);
    await settle();
    const region = host.querySelector("#studio-code") as HTMLElement;
    expect(region.hidden).toBe(true);
    const toggle = [...host.querySelectorAll("header button")].find((element) => element.getAttribute("aria-label") === "Code") as HTMLButtonElement;
    await act(async () => {
      toggle.click();
    });
    const divider = host.querySelector('[role="separator"]') as HTMLElement;
    expect(region.hidden).toBe(false);
    expect(divider.getAttribute("aria-valuenow")).toBe("480");
    await act(async () => {
      divider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(divider.getAttribute("aria-valuenow")).toBe("488");
    await act(async () => {
      divider.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(region.hidden).toBe(true);
    expect(JSON.parse(storage.items.get(CODE_PREFERENCE) ?? "null")).toEqual({ open: false, width: 488 });
    const button = [...host.querySelectorAll("header button")].find((element) => element.getAttribute("aria-label") === "Code") as HTMLButtonElement;
    expect(button.getAttribute("aria-pressed")).toBe("false");
    await act(async () => {
      button.click();
    });
    expect(region.hidden).toBe(false);
  });
});

describe("the keys between regions", () => {
  test("F6 goes from the top bar to the code, the canvas, the inspector and the storyboard and back, Shift F6 the other way, skipping folded code", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher, inspectorOpen());
    await settle();
    const top = host.querySelector("header") as HTMLElement;
    const code = host.querySelector("#studio-code") as HTMLElement;
    const canvas = host.querySelector("main") as HTMLElement;
    const inspector = host.querySelector("#studio-inspector") as HTMLElement;
    const storyboard = host.querySelector("#studio-storyboard") as HTMLElement;
    const press = (shiftKey = false) =>
      act(() => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "F6", shiftKey, bubbles: true }));
      });
    // The code opens hidden; its button shows it.
    const toggle = host.querySelector("header [aria-label='Code']") as HTMLButtonElement;
    await act(async () => {
      toggle.click();
    });
    await press();
    expect(document.activeElement).toBe(top);
    await press();
    expect(document.activeElement).toBe(code);
    await press();
    expect(document.activeElement).toBe(canvas);
    await press();
    expect(document.activeElement).toBe(inspector);
    await press();
    expect(document.activeElement).toBe(storyboard);
    await press();
    expect(document.activeElement).toBe(top);
    await press(true);
    expect(document.activeElement).toBe(storyboard);
    await press(true);
    expect(document.activeElement).toBe(inspector);
    await press(true);
    expect(document.activeElement).toBe(canvas);
    expect(inspector.getAttribute("aria-label")).toBe("Inspector");
    expect(storyboard.getAttribute("aria-label")).toBe("Storyboard");
    expect(top.getAttribute("aria-label")).toBe("Top bar");
    expect(code.getAttribute("aria-label")).toBe("Code");
    expect(canvas.getAttribute("aria-label")).toBe("Canvas");
    // Folded, the code is skipped: the focus goes from the top bar to the canvas.
    await act(async () => {
      toggle.click();
    });
    expect(code.hidden).toBe(true);
    top.focus();
    await press();
    expect(document.activeElement).toBe(canvas);
    await press(true);
    expect(document.activeElement).toBe(top);
  });

  test("opens the problems from the count, each with its code and its line", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: BROKEN }).fetcher);
    await settle();
    const count = host.querySelector("header button") as HTMLButtonElement;
    await act(async () => {
      count.click();
    });
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.textContent).toContain("Problems");
    expect(dialog?.textContent).toMatch(/error LCL-[A-Z]\d{3}, line \d+, column \d+/);
  });
});

describe("out of the studio", () => {
  const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const key = async (target: Element | null, init: KeyboardEventInit) =>
    act(async () => {
      target?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
    });
  const menuOn = async (key: string | null) => {
    await act(async () => {
      const target = key ? host.querySelector(`[data-key='${key}']`) : host.querySelector(".studio-stage svg");
      target?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 300, clientY: 300 }));
    });
    await settle();
    return document.querySelector<HTMLElement>("[role='menu']");
  };
  const labels = (menu: HTMLElement | null) => [...(menu?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])].map((each) => each.querySelector("span")?.textContent ?? each.firstChild?.textContent ?? "");
  const choose = async (menu: HTMLElement | null, label: string) => {
    await act(async () => {
      [...(menu?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])].find((each) => each.textContent?.startsWith(label))?.click();
    });
    await settle();
  };
  const dialog = () => [...document.querySelectorAll<HTMLElement>("[role='dialog']")].find((each) => each.querySelector("h2, [slot='title']")?.textContent === "Export image") ?? null;
  const button = (within: Element | null, label: string) => [...(within?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((each) => each.textContent === label);

  test("exports what is selected as a picture of its own, from the menu of the right button", async () => {
    vi.useFakeTimers();
    const made: { name: string; blob: Blob }[] = [];
    const addresses = new Map<string, Blob>();
    const createObjectURL = URL.createObjectURL;
    const revokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = (blob: Blob | MediaSource) => {
      const address = `blob:${addresses.size}`;
      addresses.set(address, blob as Blob);
      return address;
    };
    URL.revokeObjectURL = () => {};
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      const blob = addresses.get(this.href);
      if (this.download && blob) made.push({ name: this.download, blob });
    });
    try {
      await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
      await settle();
      const menu = await menuOn("transport");
      expect(labels(menu)).toContain("Export image…");
      await choose(menu, "Export image…");
      const open = dialog();
      expect(open).not.toBeNull();
      // Transport alone, 400 by 100 at 760, 490, with 16 units around it.
      const picture = open?.querySelector<SVGSVGElement>(".studio-export-preview > svg");
      expect(picture?.getAttribute("viewBox")).toBe("744 474 432 132");
      expect(open?.textContent).toContain("PNG of 864 by 264 pixels.");
      expect(open?.textContent).toContain("Selection");
      await act(async () => {
        button(open, "Save SVG")?.click();
      });
      await settle();
      expect(made.map((each) => each.name)).toEqual(["the-osi-model-and-what-tcp-ip-implements-seven-layers-selection.svg"]);
      expect(open?.querySelector("[role='status']")?.textContent).toBe("Made the-osi-model-and-what-tcp-ip-implements-seven-layers-selection.svg. Your browser saves it.");
      // With no background, the canvas's rectangle is gone from the picture.
      await act(async () => {
        [...(open?.querySelectorAll<HTMLElement>("[role='radio'], input[type='radio']") ?? [])].find((each) => each.getAttribute("aria-label") === "Transparent" || (each as HTMLInputElement).value === "none")?.click();
      });
      await settle();
      expect(open?.querySelector(".studio-export-preview")?.classList.contains("studio-export-clear")).toBe(true);
      // What was said of the picture before the choice is gone.
      expect(open?.querySelector("[role='status']")?.textContent).toBe("");
      expect(open?.querySelector(".studio-export-preview > svg > rect:not([display='none'])")).toBeNull();
      await act(async () => {
        button(open, "Close")?.click();
      });
      await settle(500);
      expect(dialog()).toBeNull();
    } finally {
      click.mockRestore();
      URL.createObjectURL = createObjectURL;
      URL.revokeObjectURL = revokeObjectURL;
    }
  });

  test("Ctrl Shift E opens the export of the whole scene when nothing is selected", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
    await settle();
    await key(host.querySelector("main"), { key: "E", code: "KeyE", ctrlKey: true, shiftKey: true });
    await settle();
    expect(dialog()?.textContent).toContain("Shows the whole scene: nothing is selected.");
  });

  test("Alt R only views: the tools and the panels go, the canvas moves the view, and nothing edits", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher, inspectorOpen());
    await settle();
    const before = codeView().state.doc.toString();
    await key(host.querySelector("main"), { key: "Tab" });
    await settle();
    expect(host.querySelector(".studio-tools")).not.toBeNull();
    await key(host.querySelector("main"), { key: "r", code: "KeyR", altKey: true });
    await settle();
    expect(said()).toBe("View only: the canvas moves and zooms, and nothing edits. Alt R edits again.");
    expect(host.querySelector(".studio-tools")).toBeNull();
    expect(host.querySelector<HTMLElement>("#studio-inspector")?.hidden).toBe(true);
    expect(host.querySelector(".studio-top")?.textContent).not.toContain("Inspector");
    expect([...host.querySelectorAll(".studio-mode-exit button")].map((each) => each.firstChild?.textContent)).toEqual(["Edit again"]);
    // Nothing edits: Delete, a nudge and undo leave the text as it was.
    await key(host.querySelector("main"), { key: "Delete" });
    await key(host.querySelector("main"), { key: "ArrowRight" });
    await key(document.body, { key: "z", ctrlKey: true });
    await settle();
    expect(codeView().state.doc.toString()).toBe(before);
    // The arrows move the view by a tenth of what is in sight, and Tab leaves the canvas, which
    // has nothing to select: it holds the focus in no mode.
    const svg = host.querySelector(".studio-stage svg");
    expect(svg?.getAttribute("viewBox")).toBe("192 0 1920 1080");
    await key(host.querySelector("main"), { key: "ArrowUp" });
    expect(svg?.getAttribute("viewBox")).toBe("192 -108 1920 1080");
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    host.querySelector("main")?.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(host.querySelector("main"));
    // The right button offers the view and the way out, and selects nothing.
    const menu = await menuOn("transport");
    expect(menu?.getAttribute("aria-label")).toBe("Menu of the canvas");
    expect(menu?.querySelectorAll("[role='menuitem']")).toHaveLength(4);
    await choose(menu, "Edit again");
    expect(host.querySelector(".studio-tools")).not.toBeNull();
    expect(host.querySelector<HTMLElement>("#studio-inspector")?.hidden).toBe(false);
    expect(said()).toBe("Editing again.");
  });

  test("the pad stays beside its box when a mode or a panel changes the size of the canvas", async () => {
    vi.useFakeTimers();
    const observed: { element: Element; tell: () => void }[] = [];
    const before = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(readonly callback: ResizeObserverCallback) {}
      observe(element: Element) {
        observed.push({ element, tell: () => this.callback([], this as unknown as ResizeObserver) });
      }
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher);
      await settle();
      const stage = host.querySelector<HTMLElement>(".studio-stage");
      await key(host.querySelector("main"), { key: "Tab" });
      await settle();
      const pad = () => host.querySelector<HTMLElement>(".studio-pad")?.style.left;
      const placed = pad();
      expect(placed).toBeDefined();
      // The canvas twice as wide and tall: its box stands elsewhere, and the pad with it.
      Object.defineProperty(stage, "clientWidth", { configurable: true, value: 1920 });
      Object.defineProperty(stage, "clientHeight", { configurable: true, value: 1080 });
      await act(async () => {
        for (const each of observed) if (each.element === stage) each.tell();
      });
      await settle();
      expect(pad()).not.toBe(placed);
    } finally {
      globalThis.ResizeObserver = before;
    }
  });

  test("Alt Z hides the top bar and the panels and keeps the tools, and its button brings them back", async () => {
    vi.useFakeTimers();
    await render("osi/document.lcl", fakeServe({ text: OSI }).fetcher, inspectorOpen());
    await settle();
    await key(host.querySelector("main"), { key: "Ω", code: "KeyZ", altKey: true });
    await settle();
    expect(host.querySelector<HTMLElement>(".studio-top")?.hidden).toBe(true);
    expect(host.querySelector<HTMLElement>("#studio-inspector")?.hidden).toBe(true);
    expect(host.querySelector(".studio-tools")).not.toBeNull();
    await act(async () => {
      host.querySelector<HTMLButtonElement>(".studio-mode-exit button")?.click();
    });
    await settle();
    expect(host.querySelector<HTMLElement>(".studio-top")?.hidden).toBe(false);
    expect(host.querySelector<HTMLElement>("#studio-inspector")?.hidden).toBe(false);
    expect(host.querySelector(".studio-mode-exit")).toBeNull();
    // The button that left the mode is gone, and the canvas has the focus it held.
    expect(document.activeElement).toBe(host.querySelector("main"));
  });
});

describe("finding the way", () => {
  const said = () => host.querySelector(".studio-announce")?.textContent;
  const svg = () => host.querySelector(".studio-stage svg");
  const corner = (label: string) => host.querySelector<HTMLButtonElement>(`.studio-corner button[aria-label^="${label}"]`);
  const key = async (target: Element | null, init: KeyboardEventInit) =>
    act(async () => {
      target?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
    });
  const type = async (input: HTMLInputElement | null, value: string) =>
    act(async () => {
      if (!input) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

  test("the buttons of the lower left zoom, show the whole scene, undo and redo", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    expect(corner("Undo")?.disabled).toBe(true);
    expect(corner("Redo")?.disabled).toBe(true);
    await act(async () => corner("Zoom in")?.click());
    await settle();
    expect(svg()?.getAttribute("viewBox")).toBe("480 270 960 540");
    expect(said()).toBe("Zoom 200%.");
    await act(async () => corner("Zoom 200%")?.click());
    await settle();
    expect(svg()?.getAttribute("viewBox")).toBe("0 0 1920 1080");
    // An edit: Undo can apply, and undoes it; Redo can apply then.
    await key(host.querySelector("main"), { key: "Tab" });
    await key(host.querySelector("main"), { key: "ArrowRight" });
    await settle();
    expect(codeView().state.doc.toString()).not.toBe(FIXTURE);
    expect(corner("Undo")?.disabled).toBe(false);
    await act(async () => corner("Undo")?.click());
    await settle();
    expect(codeView().state.doc.toString()).toBe(FIXTURE);
    expect(corner("Redo")?.disabled).toBe(false);
  });

  test("Ctrl F finds a box by its words, selects it and says which one of how many, and Escape closes", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await key(host.querySelector("main"), { key: "f", ctrlKey: true });
    const panel = () => host.querySelector(".studio-find");
    expect(panel()).not.toBeNull();
    // The connector is found by its label, in the row of the boxes it joins, between them.
    await type(panel()?.querySelector("input") ?? null, "e");
    expect(panel()?.querySelector(".studio-find-count")?.textContent).toBe("3 found");
    expect([...(panel()?.querySelectorAll(".studio-find-item") ?? [])].map((item) => item.textContent)).toEqual(["Sender", "sends a message", "Receiver"]);
    await key(panel()?.querySelector("input") ?? null, { key: "Enter" });
    await settle();
    expect(said()).toBe("1 of 3: Sender.");
    expect(host.querySelector("[data-selection] rect")).not.toBeNull();
    // Shift Enter goes back, round to the last.
    await key(panel()?.querySelector("input") ?? null, { key: "Enter", shiftKey: true });
    await settle();
    expect(said()).toBe("3 of 3: Receiver.");
    await type(panel()?.querySelector("input") ?? null, "router");
    expect(panel()?.querySelector(".studio-find-count")?.textContent).toBe("Nothing on this scene holds these words.");
    await key(panel()?.querySelector("input") ?? null, { key: "Escape" });
    expect(panel()).toBeNull();
  });

  test("? shows every key, in groups", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await key(host.querySelector("main"), { key: "?", shiftKey: true });
    const keys = document.querySelector(".studio-shortcuts");
    expect([...(keys?.querySelectorAll(".studio-shortcuts-name") ?? [])].map((name) => name.textContent)).toEqual(["Tools", "Edit", "Arrange", "View"]);
    expect(keys?.textContent).toContain("Search or run a command");
  });

  test("Ctrl K finds a command by its words and runs it; a command that cannot apply says why", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    await key(document.body, { key: "k", ctrlKey: true });
    const input = () => document.querySelector<HTMLInputElement>(".ds-palette input");
    expect(input()).not.toBeNull();
    await type(input(), "group");
    const items = () => [...document.querySelectorAll(".ds-palette-item")];
    expect(items().map((item) => item.textContent)).toEqual(["GroupSelect two things or more to group them.ArrangeCtrl+G"]);
    expect(items()[0]?.getAttribute("aria-disabled")).toBe("true");
    await type(input(), "zoom in");
    expect(items()[0]?.textContent).toContain("Zoom in");
    await act(async () => (items()[0] as HTMLElement).click());
    await settle();
    expect(document.querySelector(".ds-palette")).toBeNull();
    expect(svg()?.getAttribute("viewBox")).toBe("480 270 960 540");
  });
});
