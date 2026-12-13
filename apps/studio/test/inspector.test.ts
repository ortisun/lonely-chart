// The inspector, on the answers the compiler gives: which parts a selection shows, how each
// key becomes a field, and what an edit of a field writes into the document.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Operation, Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type InspectorField, fieldOperations, fieldsOf, followedPlace, followedSelection, inheritedOf, inspectedParts, shortcutsOf, wordsOf } from "../src/inspector.ts";
import { momentsOf } from "../src/moments.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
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
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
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
      ["at", "pair", "760, 490"],
      ["size", "pair", "400, 100"],
      ["text", "text", "4 Transport"],
      ["fill", "source", ""],
      ["stroke", "source", ""],
    ]);
    expect(field(basic, "at")).toMatchObject({ pair: ["760", "490"], pairLabels: ["X", "Y"], label: "Position" });
    expect(field(basic, "size").pairLabels).toEqual(["Width", "Height"]);
    expect(field(basic, "shape").choices).toEqual(["rectangle", "ellipse", "text", "line"]);
    expect(advanced.map((each) => each.key)).toEqual(["entity", "relation", "id", "members", "asset", "from", "to", "stroke-width", "rotate", "connector"]);
    expect(field(advanced, "members")).toMatchObject({ kind: "source", help: "The names of the boxes it frames, separated by spaces, such as web database." });
    expect(field(basic, "at").spelling).toBe("xml");
  });

  test("a box drawn by an asset shows its asset first, and no shape or fill", () => {
    const placed = readFileSync(resolve(repository, "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml"), "utf8");
    const { basic, advanced } = fields(placed, "views/request/appearances/lock");
    expect(basic.map((each) => [each.key, each.value])).toEqual([
      ["asset", "infrastructure.lock"],
      ["at", "450, 40"],
      ["size", "60, 70"],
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
    expect(written(OSI, fieldOperations(box, field(basic, "at"), ["700", " 490 "]))).toContain('<appearance entity="transport" shape="rectangle" at="700, 490"');
    expect(written(OSI, fieldOperations(box, field(basic, "text"), "4 Transport: end to end"))).toContain('text="4 Transport: end to end"/>');
    expect(written(OSI, fieldOperations(box, field(basic, "shape"), "ellipse"))).toContain('shape="ellipse" at="760, 490"');
    expect(written(OSI, fieldOperations(box, field(basic, "text"), ""))).toContain('size="400, 100"/>');
    expect(fieldOperations(box, field(basic, "at"), ["760", "490"])).toEqual([]);
    expect(fieldOperations(box, field(basic, "at"), ["760", "far"])).toEqual({ refused: "Y of position takes a number, such as 120." });
    const view = fields(OSI, "views/stack");
    expect(fieldOperations("views/stack", field(view.advanced, "appearances"), "x")).toEqual({ refused: "Appearances holds elements of its own. Change it in the code." });
    const entity = fields(OSI, "model/entities/transport");
    expect(fieldOperations("model/entities/transport", field(entity.advanced, "id"), "delivery")).toEqual([{ op: "rename", from: "transport", to: "delivery" }]);
    expect(fieldOperations("model/entities/transport", field(entity.advanced, "id"), "")).toEqual({ refused: "Identifier is required here, so it cannot be emptied." });
  });
});

describe("a document of XML shows and takes each value as its attributes write it", () => {
  const MOVE = "stories/main/scenes/down-the-sender/actions/#3/move";
  const SPOTLIGHT = "stories/main/scenes/down-the-sender/actions/#2/spotlight";

  test("choosing an action in the scene shows its fields under its name", () => {
    const plan = compiler.compile(OSI).plan as Plan;
    const place = { story: "main", scene: "down-the-sender" };
    const moment = momentsOf(plan, place).find((each) => each.source.endsWith("/actions/#3")) ?? null;
    expect(moment).toMatchObject({ action: "move", label: "Move The message to 560, 270" });
    const inspected = inspectedParts(plan, [], place, moment);
    expect(inspected).toMatchObject({
      parts: [
        { path: "stories/main/scenes/down-the-sender", heading: "This scene", scope: "scene" },
        { path: MOVE, heading: "Move The message to 560, 270", scope: "action" },
      ],
    });
    const { basic, advanced } = fields(OSI, MOVE);
    expect(basic.map((each) => [each.key, each.kind, each.value])).toEqual([
      ["target", "source", "message"],
      ["to", "pair", "560, 270"],
      ["duration", "source", "500ms"],
      ["easing", "choice", ""],
    ]);
    expect(advanced).toEqual([]);
  });

  test("a point is two numbers, written back as the attribute's text", () => {
    const { basic } = fields(OSI, MOVE);
    const to = field(basic, "to");
    expect(to).toMatchObject({ pair: ["560", "270"], pairLabels: ["X", "Y"], spelling: "xml" });
    expect(fieldOperations(MOVE, to, ["600", "270"])).toEqual([{ op: "set", path: `${MOVE}/to`, value: { written: "600, 270" } }]);
    expect(written(OSI, fieldOperations(MOVE, to, ["600", "270"]))).toContain('<move target="message" to="600, 270" duration="500ms"/>');
    expect(fieldOperations(MOVE, to, ["600", "far"])).toEqual({ refused: "Y of to takes a number, such as 120." });
  });

  test("a list of targets is names separated by spaces", () => {
    const { basic } = fields(OSI, SPOTLIGHT);
    const target = field(basic, "target");
    expect(target).toMatchObject({ kind: "source", value: "application message", help: "What it acts on: one name, or several separated by spaces, such as application message." });
    expect(fieldOperations(SPOTLIGHT, target, "message application")).toEqual([{ op: "set", path: `${SPOTLIGHT}/target`, value: { written: "message application" } }]);
    expect(written(OSI, fieldOperations(SPOTLIGHT, target, "message application"))).toContain('<spotlight target="message application"/>');
    // A short action, which writes only its target, takes a duration and keeps its target.
    const reveal = "stories/main/scenes/down-the-sender/actions/#1/reveal";
    const duration = field(fields(OSI, reveal).basic, "duration");
    expect(duration).toMatchObject({ written: false, placeholder: "Not set", help: "A time with its unit, such as 400ms or 1.5s." });
    expect(written(OSI, fieldOperations(reveal, duration, "300ms"))).toContain('<reveal target="message" duration="300ms"/>');
  });

  test("a duration is the attribute's text, and a wrong one is told as the compiler says it", () => {
    const duration = field(fields(OSI, MOVE).basic, "duration");
    expect(written(OSI, fieldOperations(MOVE, duration, "1.5s"))).toContain('<move target="message" to="560, 270" duration="1.5s"/>');
    expect(written(OSI, fieldOperations(MOVE, duration, ""))).toContain('<move target="message" to="560, 270"/>');
    const operations = fieldOperations(MOVE, duration, "slow");
    if ("refused" in operations) throw new Error(operations.refused);
    compiler.open(OSI);
    const answer = compiler.apply({ operations: [...operations], acceptUnparsed: false });
    expect(answer.applied?.diagnostics.find((each) => each.code === "LCL-S006")?.message).toBe("`duration` takes a duration such as `400ms`, and `slow` is not one.");
  });

  test("help and hints are written in the document's spelling", () => {
    const xml = fields(OSI, "views/stack/appearances/transport");
    expect(field(xml.basic, "fill").help).toBe("A color of the theme, such as accent, or a hexadecimal color, such as #1f6feb.");
    expect(written(OSI, fieldOperations("views/stack/appearances/transport", field(xml.basic, "fill"), "#1f6feb"))).toContain('fill="#1f6feb"');
    const yaml = fields(LAID_OUT, "views/v/appearances/web");
    expect(field(yaml.basic, "fill").help).toBe('A color of the theme, such as accent, or a color in quotes, such as "#1f6feb".');
    expect(field(yaml.basic, "at")).toMatchObject({ value: "[300, 200]", pair: ["300", "200"], spelling: "yaml" });
    expect(fieldOperations("views/v/appearances/web", field(yaml.basic, "at"), ["310", "200"])).toEqual([{ op: "set", path: "views/v/appearances/web/at", value: { written: "[310, 200]" } }]);
    compiler.open(LAID_OUT);
    const reveal = fieldsOf(compiler.describe("stories/s/scenes/see/actions/#1/reveal"));
    expect(field(reveal.basic, "target")).toMatchObject({ value: "[web, db, reads]", help: "What it acts on: one name, or several in brackets, such as [application, message]." });
    // A color that names nothing gives the compiler's message, with its hint in XML.
    const operations = fieldOperations("views/stack/appearances/transport", field(xml.basic, "fill"), "bright");
    if ("refused" in operations) throw new Error(operations.refused);
    compiler.open(OSI);
    const answer = compiler.apply({ operations: [...operations], acceptUnparsed: false });
    expect(answer.applied?.diagnostics.find((each) => each.code === "LCL-S014")?.message).toContain("Write a hexadecimal color such as `#6B7280`");
  });
});

describe("the shortcuts of a box", () => {
  test("a view that says it differently, and a box that writes its own place in a laid-out view", () => {
    const osi = compiler.compile(OSI).plan as Plan;
    const transport = shortcutsOf(osi, "views/stack/appearances/transport");
    expect(transport.map((each) => each.label)).toEqual(["Use the name everywhere"]);
    expect(transport[0]?.note).toBe('This view says it differently: "4 Transport", where the name is "Transport".');
    expect(transport[0]?.done).toBe("This view now says the name, Transport.");
    expect(written(OSI, transport[0]?.operations ?? [])).toContain('<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100"/>');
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
