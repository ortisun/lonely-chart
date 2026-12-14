// The layers of the studio: a dialog covers everything the page draws, the floating tools of
// the canvas included, so a layer added to the canvas never shows over a dialog again.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test } from "vitest";

const read = (path: string) => readFileSync(resolve(import.meta.dirname, path), "utf8");

/** The `z-index` of each rule of a stylesheet, by its selector. */
function layers(css: string): Map<string, number> {
  const found = new Map<string, number>();
  for (const rule of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const index = /z-index:\s*(-?\d+)/.exec(rule[2] ?? "");
    if (index) found.set((rule[1] ?? "").replace(/\/\*[^]*?\*\//g, "").trim(), Number(index[1]));
  }
  return found;
}

test("a dialog stands over every layer of the studio", () => {
  const overlay = layers(read("../../../packages/design-system/src/styles.css")).get(".ds-overlay");
  const studio = layers(read("../src/shell.css"));
  expect(studio.get(".studio-tools")).toBe(2);
  expect(overlay).toBeDefined();
  for (const [selector, index] of studio) expect(index, selector).toBeLessThan(overlay ?? 0);
});
