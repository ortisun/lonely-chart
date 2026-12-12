// @vitest-environment jsdom
// The behavior of the controls: their names, their keys, and what they announce.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { Undo2, MousePointer2 } from "lucide-react";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { Button, ChoiceField, IconButton, PRESSABLE_STYLE_ID, ProblemCount, SaveState, Splitter, ToolButton, keyLabel, problemsLabel, saveWords, sizeAfterKey } from "../src/index.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});
const render = (element: React.ReactElement) => act(() => root.render(element));
const key = (target: Element, name: string, shiftKey = false) =>
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, shiftKey, bubbles: true }));
  });

describe("the keys of a shortcut", () => {
  test("read as the person's system names them", () => {
    expect(keyLabel(["Mod", "K"], "other")).toBe("Ctrl+K");
    expect(keyLabel(["Mod", "Shift", "Z"], "mac")).toBe("⌘⇧Z");
    expect(keyLabel(["V"], "mac")).toBe("V");
  });
});

describe("an icon button and a tool", () => {
  test("are named by their label, and a tool says whether it is chosen", () => {
    function Rail() {
      const [on, setOn] = useState(false);
      return (
        <>
          <IconButton label="Undo" icon={Undo2} keys={["Mod", "Z"]} />
          <ToolButton label="Select" icon={MousePointer2} isSelected={on} onChange={setOn} />
        </>
      );
    }
    render(<Rail />);
    const [undo, select] = [...host.querySelectorAll("button")];
    expect(undo?.getAttribute("aria-label")).toBe("Undo");
    expect(select?.getAttribute("aria-pressed")).toBe("false");
    act(() => select?.click());
    expect(select?.getAttribute("aria-pressed")).toBe("true");
    expect(select?.hasAttribute("data-selected")).toBe(true);
  });
});

describe("a choice field", () => {
  test("names its button by its label and the word chosen, and opens its list by the keyboard", () => {
    const chosen: string[] = [];
    function Shape() {
      const [value, setValue] = useState<string | null>("rectangle");
      return (
        <ChoiceField
          label="Shape"
          items={["rectangle", "ellipse"].map((id) => ({ id, label: id }))}
          value={value}
          onChange={(id) => {
            chosen.push(id);
            setValue(id);
          }}
        />
      );
    }
    render(<Shape />);
    const button = host.querySelector("button");
    expect(button?.textContent).toContain("rectangle");
    const labelledBy = (button?.getAttribute("aria-labelledby") ?? "").split(" ");
    expect(labelledBy.map((id) => document.getElementById(id)?.textContent)).toContain("Shape");
    act(() => button?.focus());
    key(button as Element, "ArrowDown");
    const options = [...document.querySelectorAll('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual(["rectangle", "ellipse"]);
    act(() => (options[1] as HTMLElement).click());
    expect(chosen).toEqual(["ellipse"]);
    expect(host.querySelector("button")?.textContent).toContain("ellipse");
  });
});

describe("the save state", () => {
  test("says where the document stands, and Retry runs only when a save failed", () => {
    const retry = vi.fn();
    render(<SaveState status="saving" onRetry={retry} />);
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Saving");
    expect(host.querySelector("button")).toBeNull();
    render(<SaveState status="not-saved" onRetry={retry} />);
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Not saved");
    act(() => host.querySelector("button")?.click());
    expect(retry).toHaveBeenCalledOnce();
    expect(saveWords("saved")).toBe("Saved");
  });
});

describe("the count of problems", () => {
  test("names the problems in full and shows each kind by its number", () => {
    expect(problemsLabel(0, 0)).toBe("No problems");
    expect(problemsLabel(1, 0)).toBe("1 error");
    expect(problemsLabel(2, 1)).toBe("2 errors, 1 warning");
    expect(problemsLabel(0, 3)).toBe("3 warnings");
    render(<ProblemCount errors={2} warnings={1} />);
    const button = host.querySelector("button");
    expect(button?.getAttribute("aria-label")).toBe("2 errors, 1 warning");
    expect(button?.textContent).toBe("21");
    expect(button?.getAttribute("data-tone")).toBe("danger");
  });
});

describe("a splitter", () => {
  const props = { orientation: "vertical", pane: "end", value: 288, min: 240, max: 400 } as const;

  test("resizes its region by the arrows toward it or away, by four steps with Shift, and to its ends", () => {
    expect(sizeAfterKey("ArrowLeft", false, props)).toBe(296);
    expect(sizeAfterKey("ArrowRight", false, props)).toBe(280);
    expect(sizeAfterKey("ArrowLeft", true, props)).toBe(320);
    expect(sizeAfterKey("ArrowRight", true, { ...props, value: 250 })).toBe(240);
    expect(sizeAfterKey("Home", false, props)).toBe(240);
    expect(sizeAfterKey("End", false, props)).toBe(400);
    expect(sizeAfterKey("ArrowDown", false, props)).toBeNull();
    expect(sizeAfterKey("ArrowDown", false, { ...props, orientation: "horizontal", pane: "start" })).toBe(296);
  });

  test("is a separator with its value, folds with Enter and unfolds with an arrow", () => {
    function Frame() {
      const [width, setWidth] = useState(288);
      const [folded, setFolded] = useState(false);
      return <Splitter label="Resize the inspector" {...props} value={width} folded={folded} controls="inspector" onChange={setWidth} onFoldChange={setFolded} />;
    }
    render(<Frame />);
    const splitter = host.querySelector('[role="separator"]') as HTMLElement;
    expect(splitter.getAttribute("aria-label")).toBe("Resize the inspector");
    expect(splitter.getAttribute("aria-orientation")).toBe("vertical");
    expect(splitter.getAttribute("aria-controls")).toBe("inspector");
    expect(splitter.tabIndex).toBe(0);
    key(splitter, "ArrowLeft");
    expect(splitter.getAttribute("aria-valuenow")).toBe("296");
    key(splitter, "Enter");
    expect(splitter.getAttribute("aria-valuetext")).toBe("Folded");
    key(splitter, "ArrowLeft");
    expect(splitter.getAttribute("aria-valuetext")).toBe("304 pixels");
  });
});

describe("a page under a policy without inline styles", () => {
  const STYLES = readFileSync(resolve(import.meta.dirname, "../src/styles.css"), "utf8");
  // React Aria inserts its style everywhere but under NODE_ENV=test, which vitest sets.
  const environment = process.env.NODE_ENV;
  beforeEach(() => {
    process.env.NODE_ENV = "development";
  });
  afterEach(() => {
    process.env.NODE_ENV = environment;
    for (const element of document.head.querySelectorAll(`#${PRESSABLE_STYLE_ID}`)) element.remove();
  });

  test("gets from React Aria the rule the style sheet carries, under the id it names", () => {
    render(<Button onPress={() => {}}>Play</Button>);
    const inserted = document.getElementById(PRESSABLE_STYLE_ID);
    expect(inserted?.tagName).toBe("STYLE");
    const rule = (text: string) => text.replace(/\s+/g, " ").match(/@layer \{ \[data-react-aria-pressable\] \{ [^}]+\} \}/)?.[0];
    expect(rule(inserted?.textContent ?? "")).toBeDefined();
    expect(rule(STYLES)).toBe(rule(inserted?.textContent ?? ""));
  });

  test("inserts nothing when the page names the element", () => {
    const named = document.createElement("meta");
    named.id = PRESSABLE_STYLE_ID;
    document.head.append(named);
    render(<Button onPress={() => {}}>Play</Button>);
    expect(document.head.querySelectorAll("style")).toHaveLength(0);
  });
});

