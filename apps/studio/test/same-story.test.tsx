// @vitest-environment jsdom
// The same story twice (design 2, verification 2; design 10, build step 12): How tea is made,
// made on the canvas of the studio from the blank template with the commands a person uses,
// and written by hand in XML, the spelling of the template, compiles to the same plan. The
// compiler is the real module; `serve` is a fake that keeps what the studio saves.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { EditorView } from "@codemirror/view";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import type { CompilerSession } from "@lonely-chart/editor";
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect, inject, test, vi } from "vitest";

import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { Studio } from "../src/app.tsx";
import { SAVE_DELAY_MS } from "../src/save.ts";
import { TEMPLATES, madeFrom } from "../src/templates.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
}

/** The story written by hand, in XML as the blank template is. */
const IN_CODE = readFileSync(resolve(import.meta.dirname, "same-story/how-tea-is-made.lcl.xml"), "utf8");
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
  describe: async (path) => compiler.describe(path),
  assetSets: async () => compiler.assetSets(),
  assetCatalog: async () => compiler.assetCatalog(),
  assetDrawings: async (name, ids) => compiler.assetDrawings(name, ids),
  assetImports: async () => compiler.assetImports(),
});

/** A fake `serve` holding one document, which keeps what the studio saves. */
function fakeServe(document: { text: string }) {
  const digest = () => `${document.text.length}-${[...document.text].reduce((hash, c) => (hash * 31 + c.charCodeAt(0)) >>> 0, 7)}`;
  return (async (_url: string, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    if (init?.method === "PUT") {
      if (headers["If-Match"] !== digest()) return Response.json({ message: "changed", digest: digest() }, { status: 412 });
      document.text = (JSON.parse(String(init.body)) as { text: string }).text;
      return Response.json({ path: "how-tea-is-made.lcl.xml", digest: digest() });
    }
    if (headers["If-None-Match"] === digest()) return new Response(null, { status: 304 });
    return Response.json({ path: "how-tea-is-made.lcl.xml", text: document.text, digest: digest(), version: digest(), files: [], texts: {} });
  }) as typeof fetch;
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

const settle = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const codeText = () => (EditorView.findFromDOM(host.querySelector(".cm-editor") as HTMLElement) as EditorView).state.doc.toString();
const said = () => host.querySelector(".studio-announce")?.textContent ?? "";
const button = (words: string) => [...host.querySelectorAll<HTMLButtonElement>("button")].find((element) => element.textContent === words);
const inspector = () => host.querySelector("#studio-inspector") as HTMLElement;
/**
 * The input of the inspector labelled `label`: in the group `group` when it is a pair, and in
 * the section whose heading ends with `section` when one is given.
 */
const input = (label: string, group?: string, section?: string): HTMLInputElement => {
  // A part shows its basic keys in its section, and the others under Advanced, in a section
  // named after it.
  const parts = [...inspector().querySelectorAll<HTMLElement>("section")].filter((each) => !section || (each.getAttribute("aria-label") ?? each.querySelector("h3")?.textContent ?? "").replace(/, advanced$/, "").endsWith(section));
  const scopes = parts.length > 0 ? parts : [inspector()];
  const found = scopes
    .map((within) => (group ? ([...within.querySelectorAll("fieldset")].find((each) => each.querySelector("legend")?.textContent === group) ?? null) : within))
    .flatMap((scope) => (scope ? [...scope.querySelectorAll("label")] : []))
    .find((each) => each.textContent === label);
  const field = document.getElementById(found?.getAttribute("for") ?? "") as HTMLInputElement | null;
  if (!field) throw new Error(`The inspector has no field ${label}${group ? ` in ${group}` : ""}: ${inspector().textContent}; ${said()}`);
  return field;
};

/** A person's gestures, each followed by the compiler's answer. */
const person = {
  /** Add a box as a person without a pointer does: the tool Box in the toolbar over the canvas, then Enter. */
  addBox: async () => {
    await act(async () => {
      [...host.querySelectorAll<HTMLButtonElement>(".studio-tools button")].find((each) => each.getAttribute("aria-label") === "Rectangle")?.click();
    });
    await act(async () => {
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
  },
  press: async (words: string) => {
    await act(async () => {
      button(words)?.click();
    });
    await settle();
  },
  /** Type into a field of the inspector and press Enter. */
  type: async (field: HTMLInputElement, value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, value);
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
  },
  /** Click the box of `key` on the canvas. */
  click: async (key: string) => {
    await act(async () => {
      const target = host.querySelector(`[data-key='${key}']`);
      const at = { bubbles: true, pointerId: 1, button: 0, clientX: 100, clientY: 100 };
      target?.dispatchEvent(new PointerEvent("pointerdown", at));
      target?.dispatchEvent(new PointerEvent("pointerup", at));
    });
    await settle();
  },
  /** Press Escape on the canvas, so nothing is selected and the inspector shows the scene. */
  deselect: async () => {
    await act(async () => {
      const canvas = host.querySelector<HTMLElement>(".studio-canvas");
      canvas?.focus();
      canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    await settle();
  },
  /** With a box selected, press A and choose `title` in the list Connect ... to. */
  connect: async (title: string) => {
    await act(async () => {
      const canvas = host.querySelector<HTMLElement>(".studio-canvas");
      canvas?.focus();
      canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true }));
    });
    await settle();
    await act(async () => {
      const item = [...host.querySelectorAll<HTMLElement>("[role='menuitem']")].find((each) => each.textContent === title);
      if (!item) throw new Error(`The list Connect ... to has no ${title}.`);
      item.focus();
      item.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      item.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle();
  },
  /** Name the selected box: its identifier, its title in every view, its place in this view. */
  name: async (id: string, title: string, at: readonly [number, number]) => {
    await person.type(input("Identifier", undefined, ", in every view"), id);
    await person.type(input("Title", undefined, ", in every view"), title);
    await person.type(input("Text"), "");
    await person.type(input("X", "Position"), String(at[0]));
    await person.type(input("Y", "Position"), String(at[1]));
  },
  /** Name the scene on screen, with nothing selected. */
  nameScene: async (id: string, title: string) => {
    await person.deselect();
    await person.type(input("Title"), title);
    await person.type(input("Identifier"), id);
  },
};

// It drives the whole shell through a story of three scenes: about 2 seconds alone, and over
// the default 5 when every test file runs at once on a busy machine, so it has 20.
test("How tea is made, made on the canvas, compiles to the plan of the same story written in code", async () => {
  vi.useFakeTimers();
  // The home page makes the story from the blank template under the title the person types.
  const blank = TEMPLATES.find((template) => template.id === "blank");
  if (!blank) throw new Error("No blank template.");
  const made = await madeFrom(session(), blank, "How tea is made");
  if (!("text" in made)) throw new Error(made.refused);
  const disk = { text: made.text };
  await act(() => root.render(<Studio address={{ root: ROOT, path: "how-tea-is-made.lcl.xml" }} fetcher={fakeServe(disk)} session={session} tokens={light} storage={{ getItem: () => null, setItem: () => {} }} />));
  await settle();

  // Scene 1: the kettle boils the water.
  await person.nameScene("boil", "Boil the water");
  await person.addBox();
  await person.name("kettle", "Kettle", [200, 440]);
  // Scene 2: the water goes into the teapot.
  await person.press("Add a scene");
  await person.nameScene("brew", "Brew the tea");
  await person.addBox();
  await person.name("teapot", "Teapot", [800, 440]);
  await person.click("kettle");
  await person.connect("Teapot");
  expect(said()).toBe("Connected Kettle to Teapot.");
  // Scene 3: the tea goes into the cup.
  await person.press("Add a scene");
  await person.nameScene("pour", "Pour a cup");
  await person.addBox();
  await person.name("cup", "Cup", [1400, 440]);
  await person.click("teapot");
  await person.connect("Cup");
  expect(said()).toBe("Connected Teapot to Cup.");
  await settle(SAVE_DELAY_MS);

  const onCanvas = codeText();
  expect(disk.text).toBe(onCanvas);
  const canvasPlan = compiler.compile(onCanvas);
  const codePlan = compiler.compile(IN_CODE);
  expect(canvasPlan.diagnostics).toEqual([]);
  expect(codePlan.diagnostics).toEqual([]);
  expect(canvasPlan.plan).toEqual(codePlan.plan);
  // The texts differ only in their comments: the canvas keeps the blank template's.
  const uncommented = (text: string) => text.replace(/\n *<!--[\s\S]*?-->/g, "");
  expect(uncommented(onCanvas)).toBe(uncommented(IN_CODE));
}, 20_000);

test("the story written in code is in the canonical form, as the studio writes", () => {
  expect(compiler.format(IN_CODE).text).toBe(IN_CODE);
});
