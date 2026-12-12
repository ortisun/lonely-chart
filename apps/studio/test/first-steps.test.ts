import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, inject, test } from "vitest";
import type { Plan } from "@lonely-chart/contracts";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";

import { FIRST_STEPS_KEPT, FIRST_STEPS_PREFERENCE, firstSteps, isBlank, keepFirstSteps, keptFirstSteps } from "../src/first-steps.ts";

const repository = resolve(import.meta.dirname, "../../..");
const read = (path: string) => readFileSync(resolve(repository, path), "utf8");
const BLANK = read("libraries/templates/blank/document.lcl.xml");
let compiler: Compiler;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

function planOf(source: string): Plan {
  const { plan } = compiler.compile(source);
  if (!plan) throw new Error("no plan");
  return plan;
}

/** The blank template with `text` put in place of an empty list. */
const blankWith = (from: string, to: string) => BLANK.replace(from, to);
const BOX = '    <entities>\n      <entity id="a" title="A"/>\n      <entity id="b" title="B"/>\n    </entities>\n    <relations>\n      <relation id="ab" from="a" to="b"/>\n    </relations>';
const SHOWN = '      <appearances>\n        <appearance entity="a" shape="rectangle" at="100, 100" size="320, 200"/>\n        <appearance entity="b" shape="rectangle" at="600, 100" size="320, 200"/>\n      </appearances>';

describe("the first steps", () => {
  test("are three, none done on the blank template, which is blank", () => {
    const plan = planOf(BLANK);
    expect(firstSteps(plan).map((step) => [step.id, step.label, step.done])).toEqual([
      ["thing", "Add your first thing", false],
      ["connection", "Connect it to another", false],
      ["scene", "Make it appear in a scene", false],
    ]);
    expect(isBlank(plan)).toBe(true);
  });

  test("tick from the plan: a box shown, then a connector, then a reveal in a later scene", () => {
    const shown = blankWith("    <entities/>", BOX).replace("      <appearances/>", SHOWN);
    expect(firstSteps(planOf(shown)).map((step) => step.done)).toEqual([true, false, false]);
    expect(isBlank(planOf(shown))).toBe(false);
    const joined = shown.replace('size="320, 200"/>\n      </appearances>', 'size="320, 200"/>\n        <appearance relation="ab"/>\n      </appearances>');
    expect(firstSteps(planOf(joined)).map((step) => step.done)).toEqual([true, true, false]);
    // A reveal in the first scene does not tick the third step; one in a later scene does.
    const first = joined.replace("          <actions/>", '          <actions>\n            <reveal target="a"/>\n          </actions>');
    expect(firstSteps(planOf(first)).map((step) => step.done)).toEqual([true, true, false]);
    const later = joined.replace("        </scene>\n      </scenes>", '        </scene>\n        <scene id="second" view="canvas">\n          <actions>\n            <reveal target="b"/>\n          </actions>\n        </scene>\n      </scenes>');
    expect(firstSteps(planOf(later)).map((step) => step.done)).toEqual([true, true, true]);
  });

  test("are all done in the golden presentation of the OSI Model, which is not blank", () => {
    const plan = planOf(read("examples/golden/osi-model/document.lcl.xml"));
    expect(firstSteps(plan).every((step) => step.done)).toBe(true);
    expect(isBlank(plan)).toBe(false);
  });
});

describe("the kept state of the first steps", () => {
  const storage = () => {
    const items = new Map<string, string>();
    return { items, getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) };
  };

  test("is kept by the path of the document", () => {
    const kept = storage();
    expect(keptFirstSteps(kept, "tea.lcl")).toBeNull();
    keepFirstSteps(kept, "tea.lcl", "open");
    keepFirstSteps(kept, "coffee.lcl", "folded");
    keepFirstSteps(kept, "tea.lcl", "closed");
    expect(keptFirstSteps(kept, "tea.lcl")).toBe("closed");
    expect(keptFirstSteps(kept, "coffee.lcl")).toBe("folded");
    expect(JSON.parse(kept.items.get(FIRST_STEPS_PREFERENCE) ?? "{}")).toEqual({ "coffee.lcl": "folded", "tea.lcl": "closed" });
  });

  test("forgets the oldest document past the limit, and reads a broken value as none", () => {
    const kept = storage();
    for (let at = 0; at <= FIRST_STEPS_KEPT; at += 1) keepFirstSteps(kept, `${at}.lcl`, "open");
    expect(keptFirstSteps(kept, "0.lcl")).toBeNull();
    expect(keptFirstSteps(kept, `${FIRST_STEPS_KEPT}.lcl`)).toBe("open");
    kept.items.set(FIRST_STEPS_PREFERENCE, "not json");
    expect(keptFirstSteps(kept, "1.lcl")).toBeNull();
    kept.items.set(FIRST_STEPS_PREFERENCE, JSON.stringify({ "a.lcl": "shown" }));
    expect(keptFirstSteps(kept, "a.lcl")).toBeNull();
  });
});
