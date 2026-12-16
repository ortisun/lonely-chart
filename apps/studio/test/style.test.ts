// The style panel reads the style of what is selected and writes a choice as one edit of
// every appearance that takes the key, a default by removing it (the brief of 2026-12-13).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, inject, test } from "vitest";
import type { Plan } from "@lonely-chart/contracts";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";

import { FONT_SIZES, STROKE_WIDTHS, keysOf, layerOperations, sharedHex, sharedWord, spokenLayering, styleOperations, styledOf } from "../src/style.ts";

const repository = resolve(import.meta.dirname, "../../..");
const STYLED = readFileSync(resolve(repository, "tests/fixtures/valid/140-style-of-a-box/document.lcl.xml"), "utf8");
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

/** Apply operations to a document and give its text and its plan. */
function applied(source: string, operations: unknown[]): { text: string; plan: Plan } {
  compiler.open(source);
  const answer = compiler.apply({ operations } as never);
  if (answer.refused) throw new Error(answer.refused.message);
  if (answer.applied?.diagnostics.some((each) => each.severity === "error")) throw new Error(JSON.stringify(answer.applied.diagnostics));
  const text = compiler.source();
  return { text, plan: planOf(text) };
}

const path = (name: string) => `views/page/appearances/${name}`;

describe("the style panel reads", () => {
  test("each kind of thing selected, and the keys any of them takes, in the order of Excalidraw", () => {
    const plan = planOf(STYLED);
    const targets = styledOf(plan, [path("zone"), path("queue-to-worker"), path("title"), "model/entities/queue"]);
    expect(targets.map((each) => [each.name, each.kind])).toEqual([
      ["zone", "box"],
      ["queue-to-worker", "connector"],
      ["title", "text"],
    ]);
    expect(keysOf(targets)).toEqual(["stroke", "fill", "stroke-width", "line", "sloppiness", "edges", "connector", "head", "tail", "font-family", "font-size", "text-align", "vertical-align", "opacity"]);
    expect(keysOf(styledOf(plan, [path("queue-to-worker")]))).toEqual(["stroke", "stroke-width", "line", "sloppiness", "connector", "head", "tail", "font-family", "opacity"]);
  });

  test("the style of a fill only where one is written, and the font of a connector only where it has a label", () => {
    const plan = planOf(STYLED);
    const keys = (name: string) => keysOf(styledOf(plan, [path(name)]));
    expect(keys("queue")).toContain("fill-style");
    expect(keys("zone")).not.toContain("fill-style");
    const relation = plan.model.relations.find((each) => each.id === "queue-to-worker");
    Object.assign(relation as object, { label: null });
    expect(keys("queue-to-worker")).not.toContain("font-family");
    Object.assign(relation as object, { label: "hands over" });
    expect(keys("queue-to-worker")).toContain("font-family");
  });

  test("the word the things selected share, their default when none writes it, and null when they differ", () => {
    const plan = planOf(STYLED);
    const zone = styledOf(plan, [path("zone")]);
    const queue = styledOf(plan, [path("queue")]);
    expect([sharedWord(zone, "line"), sharedWord(zone, "stroke"), sharedWord(zone, "fill"), sharedWord(zone, "font-size"), sharedWord(zone, "text-align")]).toEqual(["dashed", "gray", "default", "s", "left"]);
    expect([sharedWord(queue, "line"), sharedWord(queue, "stroke-width"), sharedWord(queue, "fill"), sharedWord(queue, "vertical-align")]).toEqual(["solid", "bold", "pale-blue", "middle"]);
    // The queue and the zone differ in their line, so no line is pressed.
    expect(sharedWord([...zone, ...queue], "line")).toBeNull();
    const arrow = styledOf(plan, [path("queue-to-worker")]);
    expect([sharedWord(arrow, "connector"), sharedWord(arrow, "head"), sharedWord(arrow, "tail"), sharedWord(arrow, "stroke-width")]).toEqual(["curved", "triangle-outline", "circle", "thin"]);
    expect(sharedHex(arrow, "stroke")).toBeNull();
  });
});

describe("a choice of the style panel", () => {
  test("writes the key on every thing that takes it, and the words, sizes and colors as the document writes them", () => {
    const plan = planOf(STYLED);
    const targets = styledOf(plan, [path("queue"), path("worker"), path("queue-to-worker")]);
    const fill = styleOperations(targets, "fill", "pale-teal", "xml");
    // The connector takes no fill.
    expect(fill.map((each) => ("path" in each ? each.path : ""))).toEqual([`${path("queue")}/fill`, `${path("worker")}/fill`]);
    const width = styleOperations(targets, "stroke-width", "extra", "xml");
    expect(width).toEqual([
      { op: "set", path: `${path("queue")}/stroke-width`, value: { written: String(STROKE_WIDTHS.box.extra) } },
      { op: "set", path: `${path("worker")}/stroke-width`, value: { written: String(STROKE_WIDTHS.box.extra) } },
      { op: "set", path: `${path("queue-to-worker")}/stroke-width`, value: { written: String(STROKE_WIDTHS.line.extra) } },
    ]);
    const { text } = applied(STYLED, [...fill, ...width, ...styleOperations(targets, "stroke", "#1f6feb", "xml")]);
    expect(text).toContain('<appearance entity="queue" shape="rectangle" at="320, 420" size="480, 240" fill="pale-teal" stroke="#1f6feb" stroke-width="6"/>');
    expect(text).toContain('stroke="#1f6feb"');
    expect(text).toMatch(/<appearance relation="queue-to-worker" stroke="#1f6feb" stroke-width="8"/);
    // YAML quotes a color of its own, where `#` would begin a comment.
    expect(styleOperations(targets.slice(0, 1), "stroke", "#1f6feb", "yaml")).toEqual([{ op: "set", path: `${path("queue")}/stroke`, value: { written: '"#1f6feb"' } }]);
  });

  test("writes the edges of a rectangle or a diamond only, and the opacity of any thing, 100 removing it", () => {
    const plan = planOf(STYLED);
    const view = plan.views.find((each) => each.appearances.some((appearance) => appearance.name === "queue"));
    const worker = view?.appearances.find((appearance) => appearance.name === "worker");
    if (!worker) throw new Error("No worker.");
    Object.assign(worker.properties, { shape: "ellipse" });
    const targets = styledOf(plan, [path("queue"), path("worker"), path("queue-to-worker")]);
    expect(keysOf(targets.slice(1, 2))).not.toContain("edges");
    expect(styleOperations(targets, "edges", "sharp", "xml")).toEqual([{ op: "set", path: `${path("queue")}/edges`, value: { written: "sharp" } }]);
    expect(styleOperations(targets, "edges", "round", "xml")).toEqual([]);
    expect(sharedWord(targets, "opacity")).toBe("100");
    const half = styleOperations(targets, "opacity", "50", "yaml");
    expect(half.map((each) => ("path" in each ? each.path : ""))).toEqual([`${path("queue")}/opacity`, `${path("worker")}/opacity`, `${path("queue-to-worker")}/opacity`]);
    const { text } = applied(STYLED, styleOperations(styledOf(planOf(STYLED), [path("queue")]), "opacity", "50", "xml"));
    expect(text).toContain('opacity="50"');
    const written = styledOf(planOf(text), [path("queue")]);
    expect(sharedWord(written, "opacity")).toBe("50");
    expect(styleOperations(written, "opacity", "100", "xml")).toEqual([{ op: "remove", path: `${path("queue")}/opacity` }]);
  });

  test("removes the key for a default, and changes nothing that already has the word", () => {
    const plan = planOf(STYLED);
    const zone = styledOf(plan, [path("zone")]);
    expect(styleOperations(zone, "line", "solid", "xml")).toEqual([{ op: "remove", path: `${path("zone")}/line` }]);
    expect(styleOperations(zone, "stroke", "default", "xml")).toEqual([{ op: "remove", path: `${path("zone")}/stroke` }]);
    expect(styleOperations(zone, "text-align", "center", "xml")).toEqual([{ op: "remove", path: `${path("zone")}/text-align` }]);
    expect(styleOperations(zone, "line", "dashed", "xml")).toEqual([]);
    expect(styleOperations(zone, "font-size", "xl", "xml")).toEqual([{ op: "set", path: `${path("zone")}/font-size`, value: { written: String(FONT_SIZES.xl) } }]);
    const arrow = styledOf(plan, [path("queue-to-worker")]);
    expect(styleOperations(arrow, "head", "arrow", "xml")).toEqual([{ op: "remove", path: `${path("queue-to-worker")}/head` }]);
    const { text } = applied(STYLED, [...styleOperations(arrow, "head", "crowfoot-many", "xml"), ...styleOperations(arrow, "connector", "elbow", "xml")]);
    expect(text).toContain('connector="elbow" line="dashed" head="crowfoot-many" tail="circle"');
  });
});

describe("the layers", () => {
  test("move what is selected to the front, the back, or one place past the next thing not selected", () => {
    const plan = planOf(STYLED);
    const order = (source: string) => planOf(source).views[0]?.appearances.map((each) => each.name);
    expect(order(STYLED)).toEqual(["zone", "queue", "worker", "queue-to-worker", "title"]);
    expect(order(applied(STYLED, layerOperations(plan, [path("zone")], "front")).text)).toEqual(["queue", "worker", "queue-to-worker", "title", "zone"]);
    expect(order(applied(STYLED, layerOperations(plan, [path("title"), path("worker")], "back")).text)).toEqual(["worker", "title", "zone", "queue", "queue-to-worker"]);
    expect(order(applied(STYLED, layerOperations(plan, [path("zone")], "forward")).text)).toEqual(["queue", "zone", "worker", "queue-to-worker", "title"]);
    expect(order(applied(STYLED, layerOperations(plan, [path("worker")], "backward")).text)).toEqual(["zone", "worker", "queue", "queue-to-worker", "title"]);
    expect(layerOperations(plan, [path("title")], "front")).toEqual([]);
    expect(spokenLayering("front", 2)).toBe("Brought 2 things to the front.");
  });
});
