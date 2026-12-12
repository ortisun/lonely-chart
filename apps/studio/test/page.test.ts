// The page of the studio runs under the policy of design 10, decision 8, with no inline style:
// it names the element React Aria would otherwise insert, and an icon that asks for nothing.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { PRESSABLE_STYLE_ID } from "@lonely-chart/design-system";
import { describe, expect, test } from "vitest";

const page = readFileSync(resolve(import.meta.dirname, "../index.html"), "utf8");

describe("the page of the studio", () => {
  test("names React Aria's style element, so no inline style is inserted", () => {
    expect(page).toContain(`<meta id="${PRESSABLE_STYLE_ID}" />`);
    expect(page).not.toMatch(/<style|style="/);
  });

  test("has an icon of its own, so the browser asks the server for none", () => {
    expect(page).toContain('<link rel="icon" href="data:," />');
  });
});
