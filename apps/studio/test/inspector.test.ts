// The inspector, on the answers the compiler gives: which parts a selection shows, how each
// key becomes a field, and what an edit of a field writes into the document.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import type { Operation, Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type InspectorField, fieldOperations, fieldsOf, followedPlace, followedSelection, inheritedOf, inspectedParts, shortcutsOf, wordsOf } from "../src/inspector.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl"), "utf8");
const LAID_OUT = [
  "lcl: 1.0",
  "document: {id: t, title: T}",
  "model:",
  "  entities:",
  "    - {id: web, title: Web}",
  "    - {id: db, title: Database}",
  "  relations:",
  "    - {id: reads, from: web, to: db}",
  "views:",
  "  - id: v",
  "    kind: canvas",
  "    layout: down",
  "    appearances:",
  "      - {entity: web, at: [300, 200]}",
  "      - {entity: db}",
  "      - {relation: reads}",
  "stories:",
  "  - id: s",
  "    scenes:",
  "      - id: see",
  "        title: The two parts",
  "        view: v",
  "        actions:",
  "          - reveal: [web, db, reads]",
  "",
].join("\n");

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")));
});

/** The fields of a part of a document, as the inspector shows them. */
function fields(source: string, path: string) {
  compiler.open(source);
  return fieldsOf(compiler.describe(path));
}

function field(list: readonly InspectorField[], key: string): InspectorField {
  const found = list.find((each) => each.key === key);
  if (!found) throw new Error(`no field ${key}`);
  return found;
}

/** The document after the operations, which must apply with no new error. */
function written(source: string, operations: readonly Operation[] | { refused: string }): string {
  if ("refused" in operations) throw new Error(operations.refused);
  compiler.open(source);
  const answer = compiler.apply({ operations: [...operations], acceptUnparsed: false });
  expect(answer.refused).toBeNull();
  expect(answer.applied?.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
  return compiler.source();
}

describe("the parts the inspector shows", () => {
  test("a box shows its appearance and the entity it shows; nothing selected shows the scene", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    const place = { story: plan.stories[0]?.id ?? "", scene: plan.stories[0]?.scenes[0]?.id ?? "" };
    expect(inspectedParts(plan, ["views/stack/appearances/transport"], place)).toEqual({
      title: "Transport",
      subtitle: "A box of the view stack",
      parts: [
        { path: "views/stack/appearances/transport", heading: "In this view", scope: "view" },
        { path: "model/entities/transport", heading: "Transport, in every view", scope: "everywhere" },
      ],
    });
    const nothing = inspectedParts(plan, [], place);
    expect(nothing).toMatchObject({ parts: [{ path: `stories/${place.story}/scenes/${place.scene}`, heading: "This scene", scope: "scene" }] });
    expect(inspectedParts(plan, ["views/hosts/appearances/sender-stack"], place)).toMatchObject({ subtitle: "A group of the view hosts", parts: [{ scope: "view" }] });
    expect(inspectedParts(plan, ["a", "b"], place)).toEqual({ message: "2 things are selected. Select one to see its properties." });
  });
});

describe("the fields of a part", () => {
  test("a box's basic keys come first, with the values the document writes", () => {
    const { basic, advanced } = fields(OSI, "views/stack/appearances/transport");
    expect(basic.map((each) => [each.key, each.kind, each.value])).toEqual([
      ["shape", "choice", "rectangle"],
      ["at", "pair", "[760, 490]"],
      ["size", "pair", "[400, 100]"],
      ["text", "text", "4 Transport"],
      ["fill", "source", ""],
      ["stroke", "source", ""],
    ]);
    expect(field(basic, "at")).toMatchObject({ pair: ["760", "490"], pairLabels: ["X", "Y"], label: "Position" });
    expect(field(basic, "size").pairLabels).toEqual(["Width", "Height"]);
    expect(field(basic, "shape").choices).toEqual(["rectangle", "ellipse", "text", "line"]);
    expect(advanced.map((each) => each.key)).toEqual(["entity", "relation", "id", "members", "asset", "from", "to", "stroke-width", "rotate", "connector"]);
    expect(field(advanced, "members").kind).toBe("structure");
  });

  test("a box drawn by an asset shows its asset first, and no shape or fill", () => {
    const placed = readFileSync(resolve(repository, "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl"), "utf8");
    const { basic, advanced } = fields(placed, "views/request/appearances/lock");
    expect(basic.map((each) => [each.key, each.value])).toEqual([
      ["asset", "infrastructure.lock"],
      ["at", "[450, 40]"],
      ["size", "[60, 70]"],
      ["text", ""],
      ["stroke", "accent"],
    ]);
    expect(field(basic, "asset").help).toContain("such as shapes.cylinder");
    expect([...basic, ...advanced].some((each) => each.key === "shape" || each.key === "fill")).toBe(false);
  });

  test("quoted words are shown without their quotes", () => {
    expect(wordsOf('"4 Transport: end to end"')).toBe("4 Transport: end to end");
    expect(wordsOf("'It''s'")).toBe("It's");
    expect(wordsOf("plain words")).toBe("plain words");
    expect(wordsOf("|\n  two\n  lines")).toBeNull();
  });
});

describe("an edit of a field", () => {
  test("sets a pair, a text, a choice; empties a key; renames an identifier everywhere", () => {
    const { basic, advanced } = fields(OSI, "views/stack/appearances/transport");
    const box = "views/stack/appearances/transport";
    expect(written(OSI, fieldOperations(box, field(basic, "at"), ["700", " 490 "]))).toContain("{entity: transport, shape: rectangle, at: [700, 490]");
    expect(written(OSI, fieldOperations(box, field(basic, "text"), "4 Transport: end to end"))).toContain('text: "4 Transport: end to end"}');
    expect(written(OSI, fieldOperations(box, field(basic, "shape"), "ellipse"))).toContain("shape: ellipse, at: [760, 490]");
    expect(written(OSI, fieldOperations(box, field(basic, "text"), ""))).toContain("size: [400, 100]}");
    expect(fieldOperations(box, field(basic, "at"), ["760", "490"])).toEqual([]);
    expect(fieldOperations(box, field(basic, "at"), ["760", "far"])).toEqual({ refused: "Y of position takes a number, such as 120." });
    expect(fieldOperations(box, field(advanced, "members"), "[a]")).toEqual({ refused: "Members is a list or a mapping. Change it in the code." });
    const entity = fields(OSI, "model/entities/transport");
    expect(fieldOperations("model/entities/transport", field(entity.advanced, "id"), "delivery")).toEqual([{ op: "rename", from: "transport", to: "delivery" }]);
    expect(fieldOperations("model/entities/transport", field(entity.advanced, "id"), "")).toEqual({ refused: "Identifier is required here, so it cannot be emptied." });
  });
});

describe("the shortcuts of a box", () => {
  test("a view that says it differently, and a box that writes its own place in a laid-out view", () => {
    const osi = compiler.compile(OSI).plan as Plan;
    const transport = shortcutsOf(osi, "views/stack/appearances/transport");
    expect(transport.map((each) => each.label)).toEqual(["Use the name everywhere"]);
    expect(transport[0]?.note).toBe('This view says it differently: "4 Transport", where the name is "Transport".');
    expect(transport[0]?.done).toBe("This view now says the name, Transport.");
    expect(written(OSI, transport[0]?.operations ?? [])).toContain("{entity: transport, shape: rectangle, at: [760, 490], size: [400, 100]}");
    const laid = compiler.compile(LAID_OUT).plan as Plan;
    const web = shortcutsOf(laid, "views/v/appearances/web");
    expect(web.map((each) => each.label)).toEqual(["Return to automatic layout"]);
    expect(written(LAID_OUT, web[0]?.operations ?? [])).toContain("- {entity: web}");
    expect(shortcutsOf(laid, "views/v/appearances/db")).toEqual([]);
    expect(web[0]?.done).toBe("Web returns to the automatic layout.");
    // An empty field says what the box uses instead: the name, and the theme's colors.
    expect(inheritedOf(laid, "views/v/appearances/db")).toEqual({ text: "Database, the name", fill: "From the theme", stroke: "From the theme" });
    // A scene that names no view says the one it starts in.
    expect(inheritedOf(compiler.compile(OSI).plan as Plan, "stories/main/scenes/across-the-cable")).toEqual({ view: "hosts, from before" });
    compiler.open(LAID_OUT);
    const db = fieldsOf(compiler.describe("views/v/appearances/db"), inheritedOf(laid, "views/v/appearances/db"));
    expect(field(db.basic, "text").placeholder).toBe("Database, the name");
    expect(field(db.basic, "shape").placeholder).toBe("Not set");
  });
});

describe("what follows a new name", () => {
  const identifier = (written: boolean) => ({ kind: "identifier", written, value: written ? "box" : "" }) as InspectorField;

  test("a rename keeps the selection on the thing renamed, in every selected path", () => {
    const rename: Operation[] = [{ op: "rename", from: "box", to: "kettle" }];
    expect(followedSelection(["views/canvas/appearances/box", "views/canvas/appearances/cup"], "model/entities/box", identifier(true), rename)).toEqual(["views/canvas/appearances/kettle", "views/canvas/appearances/cup"]);
  });

  test("an identifier written for the first time renames the part edited, which a view then names it by", () => {
    const set: Operation[] = [{ op: "set", path: "views/canvas/appearances/box/id", value: { source: "big-box" } }];
    expect(followedSelection(["views/canvas/appearances/box"], "views/canvas/appearances/box", identifier(false), set)).toEqual(["views/canvas/appearances/big-box"]);
  });

  test("an edit that names nothing leaves the selection as it is", () => {
    const set: Operation[] = [{ op: "set", path: "model/entities/box/title", value: { text: "Kettle" } }];
    expect(followedSelection(["views/canvas/appearances/box"], "model/entities/box", { kind: "text", written: true, value: "Box" } as InspectorField, set)).toBeUndefined();
  });

  test("a rename of the scene on screen, or of its story, keeps the canvas on it", () => {
    const place = { story: "main", scene: "scene-2" };
    expect(followedPlace(place, [{ op: "rename", from: "scene-2", to: "brew" }])).toEqual({ story: "main", scene: "brew" });
    expect(followedPlace(place, [{ op: "rename", from: "main", to: "tea" }])).toEqual({ story: "tea", scene: "scene-2" });
    expect(followedPlace(place, [{ op: "rename", from: "kettle", to: "pot" }])).toBe(place);
    expect(followedPlace(null, [{ op: "rename", from: "scene-2", to: "brew" }])).toBeNull();
  });
});
