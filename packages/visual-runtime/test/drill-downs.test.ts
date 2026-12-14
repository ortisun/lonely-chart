// Drill-downs, design 30, decision 12, played on the fixture
// `139-bpmn-subprocess-dives-by-itself`: the BPMN view writes no hook, and its collapsed
// subprocess "Check the return", which the file draws in a diagram of its own, dives into it
// by itself; that diagram's "Compare the photos" dives one level deeper. Each frame comes
// from the plan, the path and the time alone.
//
// The timeline of the fixture: `inside-the-check` dives from 0 to 1,200 ms and again from
// 1,200 to 2,200 ms; `the-payment` rises from 0 to 1,200 ms and from 1,200 to 2,400 ms.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { PlanIndex, frameAt, hookOf, outlineAt, stateAt } from "../src/index.ts";

function plan(): Plan {
  const json = inject("plans")["drill-downs"];
  if (!json) throw new Error("no plan drill-downs");
  return JSON.parse(json) as Plan;
}

const index = new PlanIndex(plan());
const inside = (timeMs: number) => ({ story: "main", path: ["the-request", "inside-the-check"], timeMs });
const back = (timeMs: number) => ({ story: "main", path: ["the-request", "inside-the-check", "the-payment"], timeMs });

describe("a collapsed subprocess with a diagram of its own", () => {
  test("is a hook of its view that no line writes, named by its id, on its box", () => {
    const hook = hookOf(index, "process", "SubProcess_return");
    expect(hook?.kind).toBe("dive");
    expect(hook?.target).toBe("process.SubProcess_return");
    // The box of 100 by 80 in the file, drawn at twice its size.
    expect(hook?.region.slice(2)).toEqual([200, 160]);
  });

  test("dives into a view of its diagram, titled by the subprocess's name, whose parts are all of the backdrop", () => {
    const view = index.view("process.SubProcess_return");
    expect(view?.properties["title"]).toBe("Check the return");
    expect(view?.properties["diagram"]).toBe("SubProcess_return");
    expect(view?.appearances.every((appearance) => appearance.part?.backdrop === true)).toBe(true);
    const frame = frameAt(index, inside(1200));
    expect(frame.view).toBe("process.SubProcess_return");
    // Drawn from the first frame, though no scene reveals it.
    expect(frame.nodes.some((candidate) => candidate.key === "process.SubProcess_return/~Task_inspect")).toBe(true);
  });

  test("dives one level deeper from the subprocess's own diagram, and rises back level by level", () => {
    expect(stateAt(index, inside(2200)).view).toBe("process.SubProcess_photos");
    expect(stateAt(index, inside(2200)).dives.map((dive) => dive.view)).toEqual(["process", "process.SubProcess_return"]);
    expect(stateAt(index, back(1200)).view).toBe("process.SubProcess_return");
    const end = stateAt(index, back(2400));
    expect(end.view).toBe("process");
    expect(end.dives).toEqual([]);
  });

  test("is said in the outline by the subprocess's name", () => {
    expect(outlineAt(index, inside(2200)).changes).toEqual(["Dives into Check the return.", "Dives into Compare the photos."]);
    expect(outlineAt(index, back(2400)).changes.slice(0, 2)).toEqual(["Rises to Check the return.", "Rises to process."]);
  });
});
