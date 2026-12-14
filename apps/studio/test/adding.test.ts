import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, inject, test } from "vitest";
import type { Plan } from "@lonely-chart/contracts";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";

import { BOX_SIZE, TEXT_SIZE, boxAddition, sceneAddition, textAddition } from "../src/adding.ts";

const repository = resolve(import.meta.dirname, "../../..");
const BLANK = readFileSync(resolve(repository, "libraries/templates/blank/document.lcl.xml"), "utf8");
const DECISION = readFileSync(resolve(repository, "libraries/templates/a-process-with-a-decision/document.lcl.xml"), "utf8");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const NO_MODEL = "lcl: 1.0\ndocument: {id: bare, title: Bare}\nmodel: {}\nviews:\n  - id: board\n    kind: canvas\nstories:\n  - id: main\n    scenes:\n      - id: one\n        view: board\n        actions: []\n";
let compiler: Compiler;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

/** The plan of a document. */
function planOf(source: string): Plan {
  const { plan } = compiler.compile(source);
  if (!plan) throw new Error("no plan");
  return plan;
}

/** Apply operations to a document and give its text, its diagnostics and its plan. */
function applied(source: string, operations: unknown[]) {
  compiler.open(source);
  const answer = compiler.apply({ operations } as never);
  if (answer.refused) throw new Error(answer.refused.message);
  const text = compiler.source();
  const { diagnostics, plan } = compiler.compile(text);
  return { text, diagnostics, plan: plan as Plan };
}

const FIRST = { story: "main", scene: "first-scene" };

describe("Add a box", () => {
  test("puts an entity and its rectangle in the middle of a blank canvas, revealed in the scene", () => {
    const made = boxAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.name).toBe("box");
    expect(made.path).toBe("views/canvas/appearances/box");
    expect(made.done).toBe("Added Box at 800, 440. Press Enter to write its words, or A to connect it.");
    const { text, diagnostics, plan } = applied(BLANK, made.operations);
    expect(diagnostics).toEqual([]);
    expect(text).toContain('<entities>\n      <entity id="box" title="Box"/>\n    </entities>');
    expect(text).toContain('<appearance entity="box" shape="rectangle" at="800, 440" size="320, 200"/>');
    expect(text).toContain('<actions>\n            <reveal target="box"/>');
    expect(plan.views[0]?.appearances).toHaveLength(1);
  });

  test("names the second box Box 2 and puts it beside the first", () => {
    const first = boxAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true });
    if ("refused" in first) throw new Error(first.refused);
    const once = applied(BLANK, first.operations);
    const second = boxAddition(once.plan, { view: "canvas", scene: FIRST, entitiesWritten: true });
    if ("refused" in second) throw new Error(second.refused);
    expect(second.name).toBe("box-2");
    const twice = applied(once.text, second.operations);
    expect(twice.diagnostics).toEqual([]);
    expect(twice.text).toContain('<entity id="box-2" title="Box 2"/>');
    const [a, b] = twice.plan.views[0]?.appearances ?? [];
    const at = (each: typeof a) => each?.properties.at as [number, number];
    // The second box overlaps nothing: it stands at least the box's width away across, or its height down.
    const [ax, ay] = at(a);
    const [bx, by] = at(b);
    expect(Math.abs(bx - ax) >= BOX_SIZE[0] || Math.abs(by - ay) >= BOX_SIZE[1]).toBe(true);
  });

  test("puts the box where a tool was clicked, its middle on the point", () => {
    const made = boxAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true, center: [400, 300] });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.done).toBe("Added Box at 240, 200. Press Enter to write its words, or A to connect it.");
    expect(applied(BLANK, made.operations).text).toContain('<appearance entity="box" shape="rectangle" at="240, 200" size="320, 200"/>');
  });

  test("takes the size a drag of the tool drew, its middle on the middle of the drag", () => {
    const made = boxAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true, center: [400, 300], size: [200, 120] });
    if ("refused" in made) throw new Error(made.refused);
    expect(applied(BLANK, made.operations).text).toContain('<appearance entity="box" shape="rectangle" at="300, 240" size="200, 120"/>');
    const text = textAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true, center: [960, 300], size: [600, 120] });
    if ("refused" in text) throw new Error(text.refused);
    expect(applied(BLANK, text.operations).text).toContain('<appearance id="text" shape="text" at="660, 240" size="600, 120" text="Text"/>');
  });

  test("writes the list of entities when the model has none", () => {
    const made = boxAddition(planOf(NO_MODEL), { view: "board", scene: { story: "main", scene: "one" }, entitiesWritten: false });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations[0]).toEqual({ op: "set", path: "model/entities", value: { source: "[{id: box, title: Box}]" } });
    expect(applied(NO_MODEL, made.operations).diagnostics).toEqual([]);
  });

  test("is refused in a view the studio cannot add to", () => {
    expect(boxAddition(planOf(BLANK), { view: "nowhere", scene: FIRST, entitiesWritten: true })).toEqual({ refused: "There is no view on screen to add a box to. Add a scene that shows a canvas view first." });
  });
});

describe("Add a scene", () => {
  test("puts Scene 2 after the only scene, in its view, and the story goes through it", () => {
    const made = sceneAddition(planOf(BLANK), "main", "first-scene", null);
    if ("refused" in made) throw new Error(made.refused);
    expect(made.name).toBe("scene-2");
    expect(made.done).toBe("Added Scene 2 after First scene. It starts where First scene ends; add a box, or move one, to show something new.");
    const { diagnostics, plan, text } = applied(BLANK, made.operations);
    expect(diagnostics).toEqual([]);
    expect(text).toContain('        <scene id="scene-2" title="Scene 2" view="canvas">\n          <actions/>\n        </scene>\n');
    expect(plan.stories[0]?.scenes.map((each) => each.id)).toEqual(["first-scene", "scene-2"]);
    expect(plan.stories[0]?.scenes[0]?.next).toEqual(["scene-2"]);
  });

  test("goes between two scenes of the OSI Model, which then lead through it", () => {
    const plan = planOf(OSI);
    const story = plan.stories[0];
    const [one, two] = story?.scenes ?? [];
    if (!story || !one || !two) throw new Error("no scenes");
    const made = sceneAddition(plan, story.id, one.id, null);
    if ("refused" in made) throw new Error(made.refused);
    const after = applied(OSI, made.operations);
    expect(after.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
    const scenes = after.plan.stories[0]?.scenes ?? [];
    expect(scenes.map((each) => each.id).slice(0, 3)).toEqual([one.id, "scene-2", two.id]);
    expect(scenes[1]?.next).toEqual([two.id]);
  });

  test("takes over the next of a scene that writes one", () => {
    const plan = planOf(DECISION);
    const story = plan.stories[0];
    const lane = story?.scenes.find((each) => each.id === "solved-at-once");
    if (!story || !lane) throw new Error("no lane");
    const made = sceneAddition(plan, story.id, lane.id, "the-end");
    if ("refused" in made) throw new Error(made.refused);
    const after = applied(DECISION, made.operations);
    expect(after.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
    const scenes = after.plan.stories[0]?.scenes ?? [];
    expect(scenes.find((each) => each.id === "solved-at-once")?.next).toEqual([made.name]);
    expect(scenes.find((each) => each.id === made.name)?.next).toEqual(["the-end"]);
  });

  test("is refused after a scene that ends in a choice", () => {
    const plan = planOf(DECISION);
    const story = plan.stories[0];
    const choosing = story?.scenes.find((each) => each.choices.length > 0);
    if (!story || !choosing) throw new Error("no choice");
    const made = sceneAddition(plan, story.id, choosing.id, null);
    expect("refused" in made && made.refused).toContain("ends in a choice, so its choices say where it leads.");
  });
});

describe("Add a text", () => {
  test("puts a text where the tool was clicked, with words to replace, and no entity", () => {
    const made = textAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true, center: [960, 300] });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.name).toBe("text");
    expect(made.path).toBe("views/canvas/appearances/text");
    expect(made.done).toBe("Added a text at 800, 260. Type its words, then press Enter.");
    const { text, diagnostics, plan } = applied(BLANK, made.operations);
    expect(diagnostics).toEqual([]);
    expect(text).toContain('<appearance id="text" shape="text" at="800, 260" size="320, 80" text="Text"/>');
    expect(text).toContain('<reveal target="text"/>');
    expect(plan.model.entities).toEqual([]);
  });

  test("names the second text text-2 and, without a point, keeps it off the first", () => {
    const first = textAddition(planOf(BLANK), { view: "canvas", scene: FIRST, entitiesWritten: true });
    if ("refused" in first) throw new Error(first.refused);
    const once = applied(BLANK, first.operations);
    const second = textAddition(once.plan, { view: "canvas", scene: FIRST, entitiesWritten: true });
    if ("refused" in second) throw new Error(second.refused);
    expect(second.name).toBe("text-2");
    const twice = applied(once.text, second.operations);
    expect(twice.diagnostics).toEqual([]);
    const [a, b] = (twice.plan.views[0]?.appearances ?? []).map((each) => each.properties.at as [number, number]);
    expect(Math.abs((b?.[0] ?? 0) - (a?.[0] ?? 0)) >= TEXT_SIZE[0] || Math.abs((b?.[1] ?? 0) - (a?.[1] ?? 0)) >= TEXT_SIZE[1]).toBe(true);
  });

  test("is refused in a view the studio cannot add to", () => {
    const made = textAddition(planOf(OSI), { view: "nowhere", scene: null, entitiesWritten: true });
    expect(made).toEqual({ refused: "There is no view on screen to add a text to. Add a scene that shows a canvas view first." });
  });
});
