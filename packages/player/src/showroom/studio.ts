// The section of the showroom that shows the controls of the studio: each control of the
// design system in each of its states, side by side in the light and the dark theme, so a
// reader compares a state across the themes at a glance.
import type { RenderedSpecimen } from "@lonely-chart/design-system/specimens";

/** The controls wider than half the section, whose tiles take the whole row. */
const WIDE = new Set(["ModalDialog", "Banner"]);

/** An element with its attributes and children, as the rest of the showroom builds them. */
function make(tag: string, attributes: Record<string, string>, ...children: Array<Node | string>): HTMLElement {
  const created = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) created.setAttribute(name, value);
  created.append(...children);
  return created;
}

/**
 * The tiles of the controls of the studio: for each control its title, what it is for, and
 * one row a state, with the control in the light theme and in the dark one. The markup was
 * rendered from the design system when the page was built.
 *
 * @example
 * studioTiles(CONTROLS)[0].querySelector("h3")?.textContent; // "Main button"
 */
export function studioTiles(controls: readonly RenderedSpecimen[]): HTMLElement[] {
  return controls.map((control) => {
    const rows = control.states.map((state) => {
      const shown = (theme: "light" | "dark") => {
        const cell = make("td", { class: `sr-control lc-${theme}` });
        // Markup rendered from the design system's own source when the page was built.
        cell.innerHTML = state.html;
        return cell;
      };
      return make("tr", {}, make("th", { scope: "row" }, state.name), shown("light"), shown("dark"));
    });
    return make(
      "article",
      { class: WIDE.has(control.component) ? "sr-tile sr-controls sr-controls-wide" : "sr-tile sr-controls", id: `control-${control.title.toLowerCase().replaceAll(" ", "-")}` },
      make("h3", {}, control.title),
      make("p", { class: "sr-muted" }, control.description, " ", make("code", {}, control.component)),
      make("table", {}, make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "State"), make("th", { scope: "col" }, "Light"), make("th", { scope: "col" }, "Dark"))), make("tbody", {}, ...rows)),
    );
  });
}
