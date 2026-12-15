// Find on the canvas, on the frame of fixture 123: a client, a firewall and a server in a row,
// a monitor above, and the connectors between them.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { type NodeFrame, PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { findThings, foundWords, nextFound } from "../src/find.ts";

const repository = resolve(import.meta.dirname, "../../..");
const NETWORK = readFileSync(resolve(repository, "tests/fixtures/valid/143-connectors-bent-fixed-and-routed-around/document.lcl.xml"), "utf8");

let nodes: readonly NodeFrame[];
beforeAll(async () => {
  const compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  const plan = compiler.compile(NETWORK).plan as Plan;
  const scene = plan.stories[0]!.scenes[0]!;
  nodes = frameAt(new PlanIndex(plan), { story: plan.stories[0]!.id, path: [scene.id], timeMs: scene.durationMs }).nodes;
});

describe("find on the canvas", () => {
  test("finds the things whose words hold the query, in reading order: the row above first, then left to right", () => {
    // The watch runs above the row, the request rises over it, and the reply runs under it.
    expect(findThings(nodes, "e").map((thing) => thing.key)).toEqual(["watches", "request", "client", "firewall", "server", "reply"]);
    const rows = findThings(nodes, "r").map((thing) => thing.key);
    expect(rows.indexOf("monitor")).toBeLessThan(rows.indexOf("firewall"));
    expect(rows.indexOf("firewall")).toBeLessThan(rows.indexOf("server"));
  });

  test("ignores case and accents, and says where the words start", () => {
    expect(findThings(nodes, "FÍRE")).toEqual([{ key: "firewall", text: "Firewall", at: 0 }]);
    expect(findThings(nodes, "wall")).toEqual([{ key: "firewall", text: "Firewall", at: 4 }]);
  });

  test("finds a connector by its label", () => {
    expect(findThings(nodes, "watch").map((thing) => thing.key)).toEqual(["watches"]);
  });

  test("finds nothing for no words", () => {
    expect(findThings(nodes, "  ")).toEqual([]);
    expect(findThings(nodes, "router")).toEqual([]);
  });

  test("goes round from the last to the first, and back", () => {
    expect(nextFound(3, -1, false)).toBe(0);
    expect(nextFound(3, -1, true)).toBe(2);
    expect(nextFound(3, 2, false)).toBe(0);
    expect(nextFound(3, 0, true)).toBe(2);
    expect(nextFound(0, -1, false)).toBe(-1);
  });

  test("says how many were found, and which one is shown", () => {
    expect(foundWords(3, -1)).toBe("3 found");
    expect(foundWords(3, 0)).toBe("1 of 3");
    expect(foundWords(0, -1)).toBe("Nothing on this scene holds these words.");
  });
});
