// @vitest-environment jsdom
// The showroom shows every control of the studio in each state and in both themes, from the
// markup the design system renders when the page is built.
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { renderSpecimens } from "@lonely-chart/design-system/specimens";

import { studioTiles } from "../src/showroom/studio.ts";
import { renderedControls } from "../src/studio-controls.ts";

describe("the controls of the studio in the showroom", () => {
  test("have a tile each, a row a state, the light and the dark theme side by side", () => {
    const controls = renderSpecimens();
    const tiles = studioTiles(controls);
    expect(tiles).toHaveLength(controls.length);
    for (const [at, tile] of tiles.entries()) {
      const control = controls[at];
      expect(tile.querySelector("h3")?.textContent).toBe(control?.title);
      const rows = [...tile.querySelectorAll("tbody tr")];
      expect(rows.map((row) => row.querySelector("th")?.textContent)).toEqual(control?.states.map((state) => state.name));
      for (const row of rows) {
        expect(row.querySelector("td.lc-light")?.innerHTML).toBe(row.querySelector("td.lc-dark")?.innerHTML);
        expect(row.querySelector("td.lc-light [class^='ds-'], td.lc-light [class*=' ds-']")).not.toBeNull();
      }
    }
    expect(tiles.find((tile) => tile.querySelector("h3")?.textContent === "Dialog")?.classList).toContain("sr-controls-wide");
  });

  test("are rendered by the build of the page, through Vite, as the tests render them", async () => {
    const built = await renderedControls(resolve(import.meta.dirname, "../../.."));
    expect(built).toEqual(renderSpecimens());
  });
});
