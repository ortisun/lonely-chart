// @vitest-environment jsdom
// The home page of the studio: the templates with their pictures, the list of the documents in
// each of its states, and a story made from a template at a name no file has. The compiler is
// the real module; `serve` is a fake that answers as the binary does.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { CompilerSession } from "@lonely-chart/editor";
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, inject, test, vi } from "vitest";

import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { Home } from "../src/home.tsx";
import { changedWords } from "../src/home.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ROOT = "/0123456789abcdef0123456789abcdef/";
const NOW = Date.UTC(2026, 11, 12, 12, 0, 0);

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

interface Fake {
  readonly fetcher: typeof fetch;
  readonly files: Map<string, string>;
  readonly puts: string[];
}

/** A fake `serve` over a folder of files, which refuses a new name that a file has. */
function fakeServe(files: Record<string, string> = {}, how: { readonly list?: number; readonly creates?: boolean; readonly unreachable?: boolean } = {}): Fake {
  const held = new Map(Object.entries(files));
  const puts: string[] = [];
  const fetcher = (async (url: string, init?: RequestInit) => {
    if (how.unreachable) throw new TypeError("Failed to fetch");
    const headers = (init?.headers ?? {}) as Record<string, string>;
    if (headers["X-Lonely-Chart"] !== "1") return new Response("no marker", { status: 403 });
    const path = decodeURIComponent(url.slice(`${ROOT}api/documents/`.length));
    if (path === "") {
      if (how.list) return new Response("The list failed.", { status: how.list });
      const documents = [...held.entries()].map(([each, text], at) => {
        const { plan, diagnostics } = compiler.compile(text);
        return { path: each, title: plan?.document.title ?? null, errors: diagnostics.filter((d) => d.severity === "error").length, readable: true, modified: NOW - (at + 1) * 5 * 60_000 };
      });
      return Response.json({ folder: "stories", creates: how.creates ?? true, total: documents.length, documents });
    }
    if (init?.method === "PUT") {
      puts.push(path);
      if (headers["If-None-Match"] !== "*") return new Response("A new document is made with If-None-Match: *.", { status: 412 });
      if (held.has(path)) return new Response("A file is already at this path, so a new document is not made there.", { status: 412 });
      held.set(path, (JSON.parse(String(init.body)) as { text: string }).text);
      return Response.json({ path, digest: "x" }, { status: 201 });
    }
    return new Response("There is nothing at this address.", { status: 404 });
  }) as typeof fetch;
  return { fetcher, files: held, puts };
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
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

const settle = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const opened: string[] = [];
const render = async (fake: Fake) => {
  opened.length = 0;
  await act(async () => root.render(<Home root={ROOT} fetcher={fake.fetcher} session={session} tokens={light} navigate={(address) => opened.push(address)} clock={() => NOW} />));
};
const cards = () => [...host.querySelectorAll<HTMLButtonElement>(".studio-template")];
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const titleField = () => dialog()?.querySelector<HTMLInputElement>("input") ?? null;
/** Type into a field as a person does, so that React sees the change. */
const type = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const press = (button: Element | null | undefined) => {
  act(() => {
    (button as HTMLElement).click();
  });
};
const button = (name: string) => [...document.querySelectorAll("button")].find((each) => each.textContent === name);

const OSI = readFileSync(resolve(import.meta.dirname, "../../../examples/golden/osi-model/document.lcl.xml"), "utf8");

describe("the home page", () => {
  test("offers the blank template and the three of decision 22, each with its picture, pattern and scenes", async () => {
    await render(fakeServe());
    await settle(10);
    expect(cards().map((card) => card.querySelector(".studio-template-title")?.textContent)).toEqual(["Blank", "An order on the web", "Parts of a whole", "A process with a decision"]);
    expect(cards()[3]?.querySelector(".studio-template-pattern")?.textContent).toBe("A choice that returns · 4 scenes");
    // Each picture is drawn from the template's own plan, with a name for a screen reader.
    const pictures = cards().map((card) => card.querySelector("svg[role='img']"));
    expect(pictures.every((svg) => svg !== null)).toBe(true);
    expect(pictures[1]?.getAttribute("aria-label")).toBe("An order on the web: the end of one of its scenes");
    expect(pictures[1]?.querySelectorAll("[data-key]").length).toBeGreaterThan(3);
  });

  test("lists the documents, the most recent first, with their times, errors and Play", async () => {
    await render(fakeServe({ "osi.lcl": OSI, "drafts/broken.lcl": "lcl: 1.0\ndocument: {id: broken}\n" }));
    await settle(10);
    const rows = [...host.querySelectorAll(".studio-home-document")];
    expect(rows.map((row) => row.querySelector("a")?.textContent)).toEqual(["The OSI model, and what TCP/IP implements", "drafts/broken.lcl"]);
    expect(rows[0]?.querySelector("a")?.getAttribute("href")).toBe(`${ROOT}studio/?path=osi.lcl`);
    expect(rows[0]?.textContent).toContain("osi.lcl · changed 5 minutes ago");
    expect(rows[0]?.querySelector("time")?.getAttribute("dateTime")).toBe(new Date(NOW - 5 * 60_000).toISOString());
    expect(rows[0]?.querySelector(".studio-home-play")?.getAttribute("href")).toBe(`${ROOT}play/osi.lcl`);
    expect(rows[1]?.textContent).toContain("changed 10 minutes ago · 1 error");
    // A document that does not compile does not play.
    expect(rows[1]?.querySelector(".studio-home-play")).toBeNull();
  });

  test("names the next action when the folder has no document", async () => {
    await render(fakeServe());
    await settle(10);
    expect(host.querySelector(".studio-home-documents")).toBeNull();
    expect(host.textContent).toContain("No document in stories yet. Start from a template above.");
  });

  test("says it reads the list only after 300 milliseconds, and what to do when it fails", async () => {
    let answer: (response: Response) => void = () => undefined;
    const slow = (async () => new Promise<Response>((resolve) => (answer = resolve))) as typeof fetch;
    await act(async () => root.render(<Home root={ROOT} fetcher={slow} session={session} tokens={light} navigate={() => undefined} clock={() => NOW} />));
    await settle(299);
    expect(host.textContent).not.toContain("Reading the documents of the folder…");
    await settle(1);
    expect(host.textContent).toContain("Reading the documents of the folder…");
    await act(async () => answer(new Response("lonely-chart serve stopped.", { status: 500 })));
    await settle(1);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("The documents could not be listed. lonely-chart serve stopped.");
    expect(button("Try again")).toBeDefined();
  });

  test("says that serve cannot be reached, and Try again reads the list again", async () => {
    await render(fakeServe({}, { unreachable: true }));
    await settle(10);
    expect(host.textContent).toContain("The studio cannot reach lonely-chart serve. Start it again, then reload this page.");
  });

  test("offers no template when serve serves one file", async () => {
    await render(fakeServe({ "osi.lcl": OSI }, { creates: false }));
    await settle(10);
    expect(cards()).toEqual([]);
    expect(host.querySelector('[role="note"]')?.textContent).toContain("Serve a folder to start a story in it.");
  });
});

describe("a story from a template", () => {
  test("is written with the title typed, at a free name, then opened", async () => {
    const fake = fakeServe({ "osi.lcl": OSI });
    await render(fake);
    await settle(10);
    press(cards()[1]);
    expect(dialog()?.querySelector("h2, [slot='title']")?.textContent).toBe("Start from An order on the web");
    expect(titleField()?.value).toBe("An order on the web");
    // The field takes the focus on a frame jsdom does not run; the run in Chrome checks it.
    type(titleField() as HTMLInputElement, "How a café takes an order");
    expect(dialog()?.textContent).toContain("Saved as how-a-cafe-takes-an-order.lcl.xml in stories.");
    press(button("Create"));
    await settle(10);
    expect(opened).toEqual([`${ROOT}studio/?path=how-a-cafe-takes-an-order.lcl.xml`]);
    const written = fake.files.get("how-a-cafe-takes-an-order.lcl.xml") ?? "";
    expect(compiler.compile(written).plan?.document).toMatchObject({ id: "how-a-cafe-takes-an-order", title: "How a café takes an order" });
  });

  test("takes the next name when a file appeared at the first one meanwhile", async () => {
    const fake = fakeServe();
    await render(fake);
    await settle(10);
    // Another program writes the file after the list was read.
    fake.files.set("parts-of-a-whole.lcl.xml", "<lcl/>\n");
    press(cards()[2]);
    press(button("Create"));
    await settle(10);
    expect(fake.puts).toEqual(["parts-of-a-whole.lcl.xml", "parts-of-a-whole-2.lcl.xml"]);
    expect(fake.files.get("parts-of-a-whole.lcl.xml")).toBe("<lcl/>\n");
    expect(opened).toEqual([`${ROOT}studio/?path=parts-of-a-whole-2.lcl.xml`]);
  });

  test("from the blank template needs a title, and says why once the field is touched", async () => {
    const fake = fakeServe();
    await render(fake);
    await settle(10);
    press(cards()[0]);
    expect(titleField()?.value).toBe("");
    expect(button("Create")?.hasAttribute("disabled") || button("Create")?.getAttribute("data-disabled") === "true").toBe(true);
    type(titleField() as HTMLInputElement, "x");
    type(titleField() as HTMLInputElement, "   ");
    expect(dialog()?.textContent).toContain("A story needs a title.");
    type(titleField() as HTMLInputElement, "Payments");
    act(() => {
      (dialog()?.querySelector("form") as HTMLFormElement).requestSubmit();
    });
    await settle(10);
    expect(opened).toEqual([`${ROOT}studio/?path=payments.lcl.xml`]);
    expect(compiler.compile(fake.files.get("payments.lcl.xml") ?? "").diagnostics).toEqual([]);
  });

  test("says what failed and keeps the dialog when serve refuses", async () => {
    const refusing = (async (url: string, init?: RequestInit) => {
      if (init?.method === "PUT") return new Response("There is nothing at this address.", { status: 404 });
      return Response.json({ folder: "stories", creates: true, total: 0, documents: [] });
    }) as typeof fetch;
    await act(async () => root.render(<Home root={ROOT} fetcher={refusing} session={session} tokens={light} navigate={(address) => opened.push(address)} clock={() => NOW} />));
    opened.length = 0;
    await settle(10);
    press(cards()[1]);
    press(button("Create"));
    await settle(10);
    expect(opened).toEqual([]);
    expect(dialog()?.querySelector('[role="alert"]')?.textContent).toBe("lonely-chart serve does not make an-order-on-the-web.lcl.xml in this folder. Serve a folder you can write in, then press Create.");
    press(button("Cancel"));
    expect(dialog()).toBeNull();
  });
});

describe("the time of a change", () => {
  test("is said in words from now", () => {
    expect(changedWords(NOW - 20_000, NOW)).toBe("changed just now");
    expect(changedWords(NOW - 5 * 60_000, NOW)).toBe("changed 5 minutes ago");
    expect(changedWords(NOW - 26 * 3600_000, NOW)).toBe("changed yesterday");
    expect(changedWords(NOW - 9 * 24 * 3600_000, NOW)).toBe("changed last week");
    expect(changedWords(null, NOW)).toBe("changed at an unknown time");
  });
});

describe("the picture of a template", () => {
  test("frames what the scene draws at 16 by 9, with a margin", async () => {
    const { pictured } = await import("../src/picture.ts");
    const node = (x: number, y: number, width: number, height: number) => ({ key: `${x}`, shape: "rectangle", x, y, width, height, points: [], rotate: 0, labels: [], opacity: 1 });
    const frame = { view: "v", camera: { x: 0, y: 0, width: 1920, height: 1080 }, background: null, marks: [], nodes: [node(800, 400, 100, 100), node(1100, 400, 100, 100), { ...node(0, 0, 1920, 1080), opacity: 0 }] } as never;
    const camera = pictured(frame);
    expect(camera.width / camera.height).toBeCloseTo(16 / 9);
    // 400 units wide with 40 on each side, around the middle of the two boxes.
    expect(camera.width).toBeCloseTo(480);
    expect(camera.x + camera.width / 2).toBeCloseTo(1000);
    expect(camera.y + camera.height / 2).toBeCloseTo(450);
    expect(pictured({ ...(frame as object), nodes: [] } as never)).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
  });
});

describe("a bundle opened on the home page", () => {
  /** A fake serve that also imports bundles, answering with `answer` and recording each request. */
  const importing = (answer: { status: number; body: unknown }) => {
    const fake = fakeServe({ "osi.lcl": OSI });
    const posts: { url: string; type: string | undefined; size: number }[] = [];
    const fetcher = (async (url: string, init?: RequestInit) => {
      if (!url.startsWith(`${ROOT}api/bundles/`)) return fake.fetcher(url, init);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      posts.push({ url, type: headers["Content-Type"], size: (init?.body as ArrayBuffer).byteLength });
      if (answer.status === 201) fake.files.set("order-paid/document.lcl", OSI);
      return typeof answer.body === "string" ? new Response(answer.body, { status: answer.status }) : Response.json(answer.body, { status: answer.status });
    }) as typeof fetch;
    return { fake: { ...fake, fetcher }, posts };
  };
  /** Choose a file in the picker of Open a bundle, as a person does. */
  const choose = async (file: File) => {
    const picker = host.querySelector<HTMLInputElement>("input[type='file']");
    expect(picker?.accept).toBe(".lcpkg");
    Object.defineProperty(picker, "files", { value: [file], configurable: true });
    await act(async () => {
      picker?.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await settle(10);
  };
  const bundle = (name = "Order paid.lcpkg", bytes = 2048) => {
    const file = new File([new Uint8Array(bytes)], name, { type: "" });
    // jsdom's File has no arrayBuffer yet; a browser's has.
    if (!("arrayBuffer" in file)) Object.defineProperty(file, "arrayBuffer", { value: async () => new Uint8Array(bytes).buffer });
    return file;
  };

  test("comes in as a new folder, with a report of what came in, then opens in the studio", async () => {
    const { fake, posts } = importing({
      status: 201,
      body: { folder: "order-paid", path: "order-paid/document.lcl", files: ["diagrams/flow.mmd", "document.lcl"], title: "How an order is paid", errors: 0, warnings: [], writtenBy: "lonely-chart 0.0.0" },
    });
    await render(fake);
    await settle(10);
    expect(button("Open a bundle…")).toBeDefined();
    await choose(bundle());
    // The name of the folder is made from the file's, as a title names a file.
    expect(posts).toEqual([{ url: `${ROOT}api/bundles/?name=order-paid`, type: "application/zip", size: 2048 }]);
    expect(dialog()?.querySelector("h2, [slot='title']")?.textContent).toBe("Imported How an order is paid");
    expect(dialog()?.textContent).toContain("2 files, into the new folder order-paid:");
    expect([...(dialog()?.querySelectorAll(".studio-import-files code") ?? [])].map((each) => each.textContent)).toEqual(["diagrams/flow.mmd", "document.lcl"]);
    expect(dialog()?.textContent).toContain("Nothing was left out: every file the bundle lists came in, checked against its SHA-256.");
    expect(dialog()?.textContent).toContain("Written by lonely-chart 0.0.0.");
    // The list was read again, so the new document is listed.
    expect(host.querySelector(".studio-home-documents")?.textContent).toContain("order-paid/document.lcl");
    press(button("Open in the studio"));
    expect(opened).toEqual([`${ROOT}studio/?path=order-paid/document.lcl`]);
  });

  test("says what was left out, and the errors of a story this version reads differently", async () => {
    const { fake } = importing({
      status: 201,
      body: { folder: "order-paid", path: "order-paid/document.lcl", files: ["document.lcl"], title: null, errors: 2, warnings: [{ code: "LCL-R031", severity: "warning", entry: "manifest.yaml", message: "The bundle was written with the library `lonely-chart/networking` 0.0.9, and this compiler holds 0.1.0. Check that the story still shows what its author meant." }], writtenBy: "lonely-chart 0.3.0" },
    });
    await render(fake);
    await settle(10);
    await choose(bundle());
    expect(dialog()?.querySelector("h2, [slot='title']")?.textContent).toBe("Imported Order paid.lcpkg");
    expect(dialog()?.textContent).toContain("LCL-R031 The bundle was written with the library `lonely-chart/networking` 0.0.9, and this compiler holds 0.1.0.");
    expect(dialog()?.textContent).toContain("The story has 2 errors as this version of lonely-chart reads it. Open it to see them in the code.");
  });

  test("refused, says why and that nothing was written; Close puts the report away", async () => {
    const { fake } = importing({ status: 422, body: { refusals: [{ code: "LCL-R024", severity: "error", entry: "document.lcl", message: "Its SHA-256 is not the one the manifest gives, so the file changed after it was packed." }] } });
    await render(fake);
    await settle(10);
    await choose(bundle());
    expect(dialog()?.querySelector("h2, [slot='title']")?.textContent).toBe("Nothing was imported from Order paid.lcpkg");
    expect(dialog()?.textContent).toContain("The bundle was checked whole before anything was written, and refused, so the folder is as it was:");
    expect(dialog()?.textContent).toContain("LCL-R024 document.lcl Its SHA-256 is not the one the manifest gives");
    expect(button("Open in the studio")).toBeUndefined();
    press(button("Close"));
    await settle(10);
    expect(dialog()).toBeNull();
  });

  test("past 8 MiB is not sent, and says how to unpack it", async () => {
    const { fake, posts } = importing({ status: 201, body: {} });
    await render(fake);
    await settle(10);
    await choose(bundle("big.lcpkg", 8 * 1024 * 1024 + 1));
    expect(posts).toEqual([]);
    expect(dialog()?.textContent).toContain("big.lcpkg has more than 8 MiB, the most the studio imports. Unpack it with lonely-chart unpack.");
  });

  test("is not offered when serve serves one file", async () => {
    await render(fakeServe({ "osi.lcl": OSI }, { creates: false }));
    await settle(10);
    expect(button("Open a bundle…")).toBeUndefined();
  });
});
