// The editor of a presentation as the showroom shows it: the two edits still behave as its
// tile says, compiled by the compiler the editor runs.
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { COMPILING_EDIT, EDITED_SCENE, edited, excerpt } from "../src/showroom/presentation-edit.ts";
import { renderedPresentationEdit } from "../src/studio-controls.ts";

const repository = resolve(import.meta.dirname, "../../..");

describe("the editor of a presentation in the showroom", () => {
  test("shows an edit that compiles in the story, and an edit with an error over the version before", async () => {
    const { compiling, failing } = await renderedPresentationEdit(repository);
    const title = (plan: typeof compiling.plan) => plan.stories[0]?.scenes.find((scene) => scene.id === EDITED_SCENE.scene)?.title;
    expect(compiling.shown).toBe("edit");
    expect(title(compiling.plan)).toBe("Down the sender, layer by layer");
    expect(compiling.diagnostics.filter((diagnostic) => diagnostic.severity === "error")).toEqual([]);
    expect(compiling.code.startsWith('        <scene id="down-the-sender" title="Down the sender, layer by layer"')).toBe(true);
    expect(failing.shown).toBe("last");
    expect(title(failing.plan)).toBe("Down the sender");
    expect(failing.diagnostics).toHaveLength(1);
    // The underline falls on the misspelled name, counted from the start of the excerpt.
    const [error] = failing.diagnostics;
    expect(failing.code.slice(error?.start.index, error?.end.index)).toBe("mesage");
    expect(failing.firstLine).toBe(compiling.firstLine);
  });

  test("refuses an edit that does not find its text, and cuts the excerpt at a line", () => {
    expect(() => edited('<scene id="a"/>\n', "a", COMPILING_EDIT)).toThrow("has no scene a");
    expect(excerpt('x\n<scene id="s">\na\nb\n', "s", [], 2)).toEqual({ code: '<scene id="s">\na', firstLine: 2, diagnostics: [] });
    // A document of YAML is found by its scene too.
    expect(excerpt("x\n- id: s\na\nb\n", "s", [], 2)).toEqual({ code: "- id: s\na", firstLine: 2, diagnostics: [] });
  });
});
