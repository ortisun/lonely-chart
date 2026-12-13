import { readFileSync } from "node:fs";

import { describe, expect, inject, test } from "vitest";

import type { Expression, Plan } from "@lonely-chart/contracts";
import { type NodeFrame, PlanIndex, bound, ease, evaluate, frameAt, signalReader, stateAt } from "../src/index.ts";

interface Case {
  expression: string;
  signals: Record<string, number>;
  tree: Expression;
  value: number | "NaN" | "Infinity" | "-Infinity";
}

const cases = JSON.parse(readFileSync(new URL("./expressions.json", import.meta.url), "utf8")) as Case[];

function numberOf(value: Case["value"]): number {
  return typeof value === "number" ? value : Number(value);
}

function node(nodes: readonly NodeFrame[], key: string): NodeFrame {
  const found = nodes.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`no node ${key} among ${nodes.map((n) => n.key).join(", ")}`);
  return found;
}

describe("an expression evaluated by the runtime", () => {
  test.each(cases.map((each) => [each.expression, each] as const))("gives what the compiler gives for %s", (_, each) => {
    const value = evaluate(each.tree, (name) => each.signals[name] ?? Number.NaN);
    const expected = numberOf(each.value);
    if (Number.isNaN(expected) || !Number.isFinite(expected)) {
      expect(Object.is(value, expected)).toBe(true);
    } else {
      // Exact for arithmetic; the sines and logarithms of two libraries may differ in the
      // last digit.
      expect(value).toBeCloseTo(expected, 12);
    }
  });

  test("has a case for every operator and function", () => {
    const ops = new Set<string>();
    const walk = (tree: Expression): void => {
      if ("op" in tree) {
        ops.add(tree.op);
        tree.args.forEach(walk);
      }
    };
    cases.forEach((each) => walk(each.tree));
    expect([...ops].sort()).toEqual(
      ["!=", "%", "*", "+", "-", "/", "<", "<=", "==", ">", ">=", "^", "abs", "atan2", "ceil", "clamp", "cos", "exp", "floor", "if", "lerp", "ln", "max", "min", "neg", "round", "sin", "sqrt", "tan"].sort(),
    );
  });

  test("gives no number for a tree deeper than its bound, an operator it does not know, or a call given the wrong count", () => {
    let deep: Expression = { number: 1 };
    for (let level = 0; level < 1100; level += 1) deep = { op: "neg", args: [deep] };
    expect(evaluate(deep, () => 0)).toBeNaN();
    // A sum of 500 terms, as long as the compiler accepts, is 499 levels deep.
    let sum: Expression = { signal: "h" };
    for (let term = 1; term < 500; term += 1) sum = { op: "+", args: [sum, { signal: "h" }] };
    expect(evaluate(sum, () => 2)).toBe(1000);
    expect(evaluate({ op: "fetch", args: [] }, () => 0)).toBeNaN();
    expect(evaluate({ op: "clamp", args: [{ number: 1 }] }, () => 0)).toBeNaN();
    expect(evaluate({ op: "max", args: [{ number: 1 }] }, () => 0)).toBeNaN();
  });

  test("works out derived signals from the inputs, and gives no number for a cycle", () => {
    const tree = (op: string, ...args: Expression[]): Expression => ({ op, args });
    const read = signalReader(
      [
        { id: "h", initial: 1, range: null, value: null },
        { id: "twice", initial: null, range: null, value: { expression: "=h * 2", tree: tree("*", { signal: "h" }, { number: 2 }) } },
        { id: "a", initial: null, range: null, value: { expression: "=b", tree: { signal: "b" } } },
        { id: "b", initial: null, range: null, value: { expression: "=a", tree: { signal: "a" } } },
        { id: "unset", initial: null, range: null, value: null },
      ],
      { h: 0.25 },
    );
    expect(read("twice")).toBe(0.5);
    expect(read("unset")).toBe(0);
    expect(read("a")).toBeNaN();
    expect(read("missing")).toBeNaN();
  });

  test("leaves out a value that is not a finite number", () => {
    const divided = { expression: "=1 / h", tree: { op: "/", args: [{ number: 1 }, { signal: "h" }] } };
    expect(bound([divided, 540], () => 0)).toBeUndefined();
    expect(bound([divided, 540], () => 4)).toEqual([0.25, 540]);
    expect(bound("rectangle", () => 0)).toBe("rectangle");
  });
});

describe("the secant line of fixture 10", () => {
  const json = inject("plans")["expressions-and-signals"];
  if (!json) throw new Error("no plan expressions-and-signals");
  const index = new PlanIndex(JSON.parse(json) as Plan);
  const at = (timeMs: number) => frameAt(index, { story: "main", path: ["shrink"], timeMs });
  // The `set` of h runs from 1000 to 4000 milliseconds, from 1 to 0.05, easing in and out.
  const ends = (h: number): [number, number] => [960 + h * 100, 540 - (2 * h + h * h) * 100];

  test("draws the end of the line where its signals put it before h moves", () => {
    const frame = at(1000);
    const end = node(frame.nodes, "graph/end-point");
    expect([end.x, end.y]).toEqual([ends(1)[0] - 10, ends(1)[1] - 10]);
    expect(node(frame.nodes, "graph/secant-line").points).toEqual([[960, 540], ends(1)]);
  });

  test("moves it with h while the set plays, and stops where h stops", () => {
    const h = 1 + (0.05 - 1) * ease("ease-in-out", 0.5);
    const middle = node(at(2500).nodes, "graph/secant-line").points[1] as readonly number[];
    expect(middle[0]).toBeCloseTo(ends(h)[0], 9);
    expect(middle[1]).toBeCloseTo(ends(h)[1], 9);
    const last = node(at(5000).nodes, "graph/end-point");
    expect(last.x).toBeCloseTo(ends(0.05)[0] - 10, 9);
    expect(last.y).toBeCloseTo(ends(0.05)[1] - 10, 9);
    expect(stateAt(index, { story: "main", path: ["shrink"], timeMs: 5000 }).signals["h"]).toBeCloseTo(0.05, 12);
  });

  test("gives the same frame for the same time, forward and back", () => {
    const forward = [500, 1500, 2500, 3500, 4500].map((time) => at(time));
    const backward = [4500, 3500, 2500, 1500, 500].map((time) => at(time)).reverse();
    expect(backward).toEqual(forward);
  });
});
