// Change the route of a connector, on the plan the compiler gives for the request around a
// firewall: bends added, moved and removed, an end fixed to a side or moved to another box, and
// the edits applied to the XML by the compiler.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Operation, Plan } from "@lonely-chart/contracts";
import { PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { BEND_SNAP_PIXELS, type Routable, SIDE_SNAP_PIXELS, movedBends, routable, routeChange, routedPlan, routeOperations, sideNear, spokenRoute, withoutBend } from "../src/route.ts";

const repository = resolve(import.meta.dirname, "../../..");
const NETWORK = readFileSync(resolve(repository, "tests/fixtures/valid/143-connectors-bent-fixed-and-routed-around/document.lcl.xml"), "utf8");
const SERVER = { x: 1440, y: 440, width: 320, height: 200 };
const MONITOR = { x: 800, y: 100, width: 320, height: 160 };

let compiler: Compiler;
let plan: Plan;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  plan = compiler.compile(NETWORK).plan as Plan;
});

function applied(operations: readonly Operation[]): { text: string; errors: string[] } {
  compiler.open(NETWORK);
  const answer = compiler.apply({ operations: [...operations], acceptUnparsed: false });
  if (!answer.applied) throw new Error(answer.refused?.message);
  return { text: compiler.source(), errors: answer.applied.diagnostics.filter((each) => each.severity === "error").map((each) => each.message) };
}

const node = (key: string) => routable(plan, "network", key) as Routable;

describe("what has a route", () => {
  test("a connector of a canvas, with its relation, its bends and its sides", () => {
    expect(node("watches")).toMatchObject({ path: "views/network/appearances/watches", relation: "watches", from: "monitor", to: "server", via: [[1600, 180]], fromSide: null, toSide: null });
    expect(node("reply")).toMatchObject({ from: "server", to: "client", via: [], fromSide: "bottom", toSide: "bottom" });
    expect(routable(plan, "network", "server")).toEqual({ key: "server", refused: "Only a connector has a route to change." });
  });
});

describe("bends", () => {
  test("a bend dragged takes the point, rounded, and snaps level with its neighbor", () => {
    expect(movedBends([[600, 200]], { kind: "bend", index: 0 }, [603.4, 340], [480, 205], [1440, 540], BEND_SNAP_PIXELS)).toEqual([[603, 340]]);
    // Within 8 units of the start's height, the bend stands level with it.
    expect(movedBends([], { kind: "insert", index: 0 }, [700, 532], [480, 540], [1440, 540], BEND_SNAP_PIXELS)).toEqual([[700, 540]]);
    // The handle before a bend adds one before it.
    expect(movedBends([[1000, 900]], { kind: "insert", index: 0 }, [700, 700], [480, 540], [1440, 540], 0)).toEqual([[700, 700], [1000, 900]]);
    expect(withoutBend([[600, 200], [700, 300]], 0)).toEqual([[700, 300]]);
  });

  test("are written as the via of the connector, in the spelling of the document, and taken away when none is left", () => {
    const watches = node("watches");
    const moved = routeOperations(plan, "network", watches, { via: [[1600, 160], [1500, 300]] }) as Operation[];
    expect(moved).toEqual([{ op: "set", path: "views/network/appearances/watches/via", value: { source: "[[1600, 160], [1500, 300]]" } }]);
    const { text, errors } = applied(moved);
    expect(errors).toEqual([]);
    expect(text).toContain('<appearance relation="watches" line="dotted" via="1600,160 1500,300"/>');
    const none = routeOperations(plan, "network", watches, { via: [] }) as Operation[];
    expect(none).toEqual([{ op: "remove", path: "views/network/appearances/watches/via" }]);
    expect(applied(none).text).toContain('<appearance relation="watches" line="dotted"/>');
    expect(routeOperations(plan, "network", watches, { via: [[1600, 180]] })).toEqual([]);
  });

  test("the plan drawn while a bend is dragged passes through it", () => {
    const request = node("request");
    const bent = routedPlan(plan, request, { via: [[960, 860]] });
    const index = new PlanIndex(bent);
    const frame = frameAt(index, { story: "main", path: ["the-network"], timeMs: index.story("main").scenes[0]?.durationMs ?? 0 });
    const drawn = frame.nodes.find((each) => each.key === "request");
    expect(drawn?.bends).toEqual([[960, 860]]);
    expect(drawn?.points).toContainEqual([960, 860]);
  });
});

describe("ends", () => {
  test("an end dropped near the middle of a side of its own box is fixed to that side, and freed further in", () => {
    const request = node("request");
    const ends = [[480, 540], [1434, 540]] as const;
    expect(routeChange(request, { kind: "end", end: "to" }, [1600, 650], { key: "server", box: SERVER }, ends, 1)).toEqual({ toSide: "bottom" });
    expect(routeChange(request, { kind: "end", end: "to" }, [1500, 540], { key: "server", box: SERVER }, ends, 1)).toEqual({ toSide: null });
    expect(sideNear(SERVER, [1600, 640 + SIDE_SNAP_PIXELS + 1], SIDE_SNAP_PIXELS)).toBeNull();
    const fixed = routeOperations(plan, "network", request, { toSide: "bottom" }) as Operation[];
    expect(applied(fixed).text).toContain('<appearance relation="request" connector="elbow" to-side="bottom"/>');
    const freed = routeOperations(plan, "network", node("reply"), { fromSide: null }) as Operation[];
    expect(freed).toEqual([{ op: "remove", path: "views/network/appearances/reply/from-side" }]);
  });

  test("an end dropped on another box joins it, and the relation of the model joins it too", () => {
    const reply = node("reply");
    const change = routeChange(reply, { kind: "end", end: "from" }, [1124, 180], { key: "monitor", box: MONITOR }, [[1600, 640], [320, 646]], 1);
    expect(change).toEqual({ end: { end: "from", target: "monitor" }, fromSide: "right" });
    const operations = routeOperations(plan, "network", reply, change ?? {}) as Operation[];
    const { text, errors } = applied(operations);
    expect(errors).toEqual([]);
    expect(text).toContain('<relation id="reply" from="monitor" to="client" label="reply"/>');
    expect(text).toContain('<appearance relation="reply" connector="elbow" line="dashed" from-side="right" to-side="bottom"/>');
    expect(spokenRoute(plan, "network", reply, { kind: "end", end: "from" }, change ?? {})).toBe("Connected the start of reply to Monitor at the middle of its right side.");
  });

  test("an end dropped on no box, or on the box at its other end, changes nothing", () => {
    const reply = node("reply");
    const ends = [[1600, 640], [320, 646]] as const;
    expect(routeChange(reply, { kind: "end", end: "from" }, [1300, 980], null, ends, 1)).toBeNull();
    expect(routeChange(reply, { kind: "end", end: "from" }, [320, 540], { key: "client", box: { x: 160, y: 440, width: 320, height: 200 } }, ends, 1)).toBeNull();
  });
});
