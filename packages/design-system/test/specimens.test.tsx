// Every control of the design system has a specimen in each of its states, and each renders
// to static markup with the state it shows, so the showroom can show them in both themes.
import { describe, expect, test } from "vitest";

import * as system from "../src/index.ts";
import { SPECIMENS, force, renderSpecimens } from "../src/specimens.tsx";

/** The controls the package exports: the names that begin with a capital and are functions. */
const CONTROLS = Object.entries(system)
  .filter(([name, value]) => /^[A-Z]/.test(name) && typeof value === "function")
  .map(([name]) => name);

/** Controls with no specimen of their own, each with its reason. */
const EXEMPT: Readonly<Record<string, string>> = {
  Keys: "the keys of a shortcut: the tooltip, the icon button and the menu show them",
  MenuList: "the list of a menu: the open menu shows it",
  DialogBody: "the box of a dialog: the dialog shows it",
  PaletteBody: "the box of the command palette: the palette shows it",
  TooltipBody: "the words of a tooltip: the tooltip shows them",
  ToolDivider: "the line between two sets of tools: the row of tools shows it",
};

describe("the specimens of the design system", () => {
  test("show every control the package exports", () => {
    const shown = new Set(SPECIMENS.map((specimen) => specimen.component));
    for (const name of CONTROLS) {
      if (name in EXEMPT) continue;
      expect(shown, `${name} has no specimen in packages/design-system/src/specimens.tsx`).toContain(name);
    }
    for (const name of shown) expect(CONTROLS).toContain(name);
  });

  test("render each state to markup, with the attribute of the state it shows", () => {
    const rendered = renderSpecimens();
    const states = rendered.flatMap((specimen) => specimen.states.map((state) => ({ ...state, title: specimen.title })));
    expect(states.length).toBeGreaterThanOrEqual(40);
    for (const state of states) expect(state.html, `${state.title}, ${state.name}`).toMatch(/class="ds-/);
    const of = (title: string, name: string) => states.find((state) => state.title === title && state.name === name)?.html ?? "";
    expect(of("Main button", "hovered")).toContain('data-hovered="true"');
    expect(of("Main button", "disabled")).toContain("data-disabled");
    expect(of("Tool", "selected")).toContain("data-selected");
    expect(of("Field", "invalid")).toContain("An identifier has no space");
    expect(of("Choice field", "not set")).toContain("Not set");
    expect(of("Field", "empty")).toContain('placeholder="Transport, the name"');
    expect(of("Save state", "not saved")).toContain("Retry");
    expect(of("Problems", "errors")).toContain('aria-label="2 errors, 1 warning"');
    expect(of("Menu", "open")).toContain("Duplicate scene");
    expect(of("Splitter", "rest")).toContain('role="separator"');
  });

  test("force a state on the element of a class, and refuse a class that is not there", () => {
    expect(force('<b class="x ds-button">Play</b>', [{ className: "ds-button", attributes: ["data-hovered"] }])).toBe('<b class="x ds-button" data-hovered="true">Play</b>');
    expect(() => force("<b>Play</b>", [{ className: "ds-button", attributes: ["data-hovered"] }])).toThrow(/ds-button/);
  });
});
