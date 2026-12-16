// The next box, connected, on the plans the compiler gives: a copy of the box beside it, a new
// thing of the model like it, joined by a relation and its connector, all revealed.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import type { Clip } from "../src/clipboard.ts";
import { CONNECTED_GAP, type ConnectedCopy, connectedCopy, connectedPlace, spokenCopy } from "../src/pad.ts";

const LONE = [
  "lcl: 1.0",
  "document: {id: l, title: L, language: en}",
  "model:",
  "  entities:",
  "    - {id: pod, title: Pod}",
  "    - {id: node, title: Node}",
  "views:",
  "  - id: v",
  "    kind: canvas",
  "    size: [1920, 1080]",
  "    appearances:",
  "      - {entity: pod, shape: ellipse, fill: pale-blue, at: [100, 100], size: [200, 100]}",
  "      - {entity: node, shape: rectangle, at: [420, 100], size: [200, 100]}",
  "      - {id: note, shape: rectangle, at: [100, 600], size: [200, 60], text: A note}",
  "stories:",
  "  - id: main",
  "    audience: anyone",
  "    objectives:",
  "      - {id: see, statement: See the pod.}",
  "    scenes:",
  "      - id: only",
  "        view: v",
  "        covers: [see]",
  "        actions:",
  "          - reveal: [pod, node, note]",
  "",
].join("\n");

const POD: Clip = {
  items: [{ name: "pod", title: "Pod", at: [100, 100], text: "{entity: pod, shape: ellipse, fill: pale-blue, at: [100, 100], size: [200, 100]}", entity: { id: "pod", text: "{id: pod, title: Pod}" } }],
};
const NOTE: Clip = { items: [{ name: "note", title: "A note", at: [100, 600], text: "{id: note, shape: rectangle, at: [100, 600], size: [200, 60], text: A note}" }] };

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

function applied(made: ConnectedCopy): { text: string; errors: string[] } {
  compiler.open(LONE);
  const answer = compiler.apply({ operations: [...made.operations], acceptUnparsed: false });
  if (!answer.applied) throw new Error(answer.refused?.message);
  return { text: compiler.source(), errors: answer.applied.diagnostics.filter((each) => each.severity === "error").map((each) => each.message) };
}

describe("the place of a connected copy", () => {
  const VIEW = [1920, 1080] as const;

  test("stands the gap beyond the box on the side asked", () => {
    const box = { x: 600, y: 400, width: 320, height: 200 };
    expect(connectedPlace(box, "e", [], VIEW)).toEqual([600 + 320 + CONNECTED_GAP, 400]);
    expect(connectedPlace(box, "s", [], VIEW)).toEqual([600, 400 + 200 + CONNECTED_GAP]);
    expect(connectedPlace(box, "w", [], VIEW)).toEqual([600 - 320 - CONNECTED_GAP, 400]);
    expect(connectedPlace(box, "n", [], VIEW)).toEqual([600, 400 - 200 - CONNECTED_GAP]);
  });

  test("goes further while the place is taken, as a row of steps grows", () => {
    const box = { x: 0, y: 0, width: 100, height: 100 };
    const taken = [{ x: 220, y: 50, width: 100, height: 100 }];
    expect(connectedPlace(box, "e", taken, VIEW)).toEqual([440, 0]);
  });

  test("tries the lanes beside a full line, nearest first", () => {
    // Left of a box at 1180: 740 and 300 are taken, -140 is outside the view; the lane below
    // has room at 740.
    const box = { x: 1180, y: 400, width: 320, height: 200 };
    const taken = [
      { x: 740, y: 400, width: 320, height: 200 },
      { x: 300, y: 400, width: 320, height: 200 },
    ];
    expect(connectedPlace(box, "w", taken, VIEW)).toEqual([740, 720]);
  });

  test("takes the free place of the grid nearest, when no lane has room", () => {
    // Below a box at the top: the column and the lanes beside it are full or leave the view.
    const box = { x: 740, y: 80, width: 320, height: 200 };
    const taken = [300, 740, 1180].flatMap((x) => [400, 720].map((y) => ({ x, y, width: 320, height: 200 })));
    const [x, y] = connectedPlace(box, "s", [...taken, box], VIEW);
    expect([...taken, box].some((other) => x < other.x + other.width && x + 320 > other.x && y < other.y + other.height && y + 200 > other.y)).toBe(false);
    expect(x + 320).toBeLessThanOrEqual(1920);
    expect(y + 200).toBeLessThanOrEqual(1080);
  });

  test("never leaves the view: with no free place on that side, the first, moved inside", () => {
    const box = { x: 300, y: 720, width: 320, height: 200 };
    // To the left, the first place would start at -140: it is moved to the edge.
    expect(connectedPlace(box, "w", [], VIEW)).toEqual([0, 720]);
    // Below, the box already stands near the bottom: the copy stands at the bottom edge.
    expect(connectedPlace(box, "s", [], VIEW)).toEqual([300, 880]);
  });
});

describe("a connected copy", () => {
  test("copies the box as a new thing beside it, connected and revealed, in one edit", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    const made = connectedCopy(plan, "v", "pod", "s", POD, { story: "main", scene: "only" }) as ConnectedCopy;
    expect(made).toMatchObject({ name: "pod-2", relation: "pod-to-pod-2", at: [100, 320], path: "views/v/appearances/pod-2" });
    const { text, errors } = applied(made);
    expect(errors).toEqual([]);
    expect(text).toContain("{id: pod-2, title: Pod}");
    // The copy keeps the shape and the fill of its box.
    expect(text).toContain("{entity: pod-2, shape: ellipse, fill: pale-blue, at: [100, 320], size: [200, 100]}");
    expect(text).toContain("{id: pod-to-pod-2, from: pod, to: pod-2}");
    expect(text).toContain("{relation: pod-to-pod-2, connector: elbow}");
    expect(text).toContain("- reveal: [pod-2, pod-to-pod-2]");
  });

  test("steps past a box that stands where the copy would go", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    // Node stands 120 units to the right of Pod; the copy goes past it.
    expect((connectedCopy(plan, "v", "pod", "e", POD) as ConnectedCopy).at).toEqual([740, 100]);
  });

  test("stands where it is dropped, inside the view, when a place is given", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    expect((connectedCopy(plan, "v", "pod", "s", POD, undefined, [420, 600]) as ConnectedCopy).at).toEqual([420, 600]);
    // Dropped past the edge of the view, 1920 by 1080, it comes back inside.
    expect((connectedCopy(plan, "v", "pod", "e", POD, undefined, [1900, 1050]) as ConnectedCopy).at).toEqual([1720, 980]);
  });

  test("gives a box with no thing of the model, and its copy, a thing each", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    const made = connectedCopy(plan, "v", "v/note", "e", NOTE) as ConnectedCopy;
    const { text, errors } = applied(made);
    expect(errors).toEqual([]);
    expect(text).toContain("{id: note, title: A note}");
    expect(text).toContain("{id: note-2, title: A note}");
    expect(text).toContain("{id: note-to-note-2, from: note, to: note-2}");
    expect(spokenCopy(made, "e")).toBe("Added note-2 to the right of A note, connected.");
  });

  test("refuses a connector", () => {
    const plan = compiler.compile(LONE).plan as Plan;
    const first = connectedCopy(plan, "v", "pod", "s", POD) as ConnectedCopy;
    compiler.open(LONE);
    compiler.apply({ operations: [...first.operations], acceptUnparsed: false });
    const after = compiler.compile(compiler.source()).plan as Plan;
    expect(connectedCopy(after, "v", "pod-to-pod-2", "e", POD)).toMatchObject({ refused: "A connector joins two boxes; connect the boxes themselves." });
  });
});
