// @vitest-environment jsdom
// The shell of the studio in each state of design 2, contract 4: an empty state that names the
// next action, a loading state only after 300 milliseconds, an error state that says what failed
// and what to do, and the document drawn on the canvas, followed on disk. The compiler is the
// real module; `serve` is a fake that answers as the binary does.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import type { CompilerSession } from "@lonely-chart/editor";
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, inject, test, vi } from "vitest";

import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { LOADING_DELAY_MS, Studio } from "../src/app.tsx";
import { POLL_MS } from "../src/disk.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const repository = resolve(import.meta.dirname, "../../..");
const FIXTURE = readFileSync(resolve(repository, "tests/fixtures/valid/02-comments-and-layout/document.lcl"), "utf8");
const BROKEN = "lcl: 1.0\ndocument:\n  id: shop\n  title: [unclosed\n";
const ROOT = "/0123456789abcdef0123456789abcdef/";

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")));
});
const session = (): CompilerSession => ({
  open: async (source, files, texts) => compiler.open(source, files, texts),
  apply: async (transaction) => compiler.apply(transaction),
  locate: async (path) => compiler.locate(path),
  pathAt: async (index) => compiler.pathAt(index),
});

/** A fake `serve` holding one document and the texts it reads, which a test may change. */
function fakeServe(document: { text: string; texts?: Record<string, string> } | null, status = 404) {
  const hash = (text: string) => `${text.length}-${[...text].reduce((hash, c) => (hash * 31 + c.charCodeAt(0)) >>> 0, 7)}`;
  const digest = () => hash(document?.text ?? "");
  const version = () => {
    const texts = Object.entries(document?.texts ?? {});
    return texts.length === 0 ? digest() : `${digest()}+${hash(JSON.stringify(texts))}`;
  };
  const calls: Array<{ url: string; ifNoneMatch?: string | undefined }> = [];
  const fetcher = (async (url: string, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ url, ifNoneMatch: headers["If-None-Match"] });
    if (headers["X-Lonely-Chart"] !== "1") return new Response("no marker", { status: 403 });
    if (!document) return new Response("There is nothing at this address.", { status });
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

const render = (path: string | null, fetcher: typeof fetch) =>
  act(() => root.render(<Studio address={{ root: ROOT, path }} fetcher={fetcher} session={session} tokens={light} />));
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
    expect(host.querySelector<HTMLAnchorElement>('main a[href]')?.getAttribute("href")).toBe(ROOT);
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
    expect(alert?.textContent).toMatch(/line \d+: .+ Correct it in your editor; the studio follows the file\./);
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
    const document = { text: readFileSync(resolve(fixture, "document.lcl"), "utf8"), texts: { "diagrams/order.mmd": mermaid } };
    await render("document.lcl", fakeServe(document).fetcher);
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

describe("the keys between regions", () => {
  test("F6 goes from the top bar to the canvas and back, Shift F6 the other way", async () => {
    vi.useFakeTimers();
    await render("document.lcl", fakeServe({ text: FIXTURE }).fetcher);
    await settle();
    const top = host.querySelector("header") as HTMLElement;
    const canvas = host.querySelector("main") as HTMLElement;
    const press = (shiftKey = false) =>
      act(() => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "F6", shiftKey, bubbles: true }));
      });
    await press();
    expect(document.activeElement).toBe(top);
    await press();
    expect(document.activeElement).toBe(canvas);
    await press();
    expect(document.activeElement).toBe(top);
    await press(true);
    expect(document.activeElement).toBe(canvas);
    expect(top.getAttribute("aria-label")).toBe("Top bar");
    expect(canvas.getAttribute("aria-label")).toBe("Canvas");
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
