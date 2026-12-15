import { describe, expect, test } from "vitest";

import { MARKER_WORDS, notation, pagePath } from "../src/bpmn.ts";
import { pathData } from "../src/pdf.ts";

/** The markers the compiler's BPMN reader writes, `lcl::drawing::MARKERS`. */
const READER_MARKERS = [
  "message-catch", "message-throw", "timer-catch", "error-catch", "error-throw", "escalation-catch", "escalation-throw",
  "cancel-catch", "cancel-throw", "compensate-catch", "compensate-throw", "conditional-catch", "link-catch", "link-throw",
  "signal-catch", "signal-throw", "terminate-throw", "multiple-catch", "multiple-throw", "parallel-multiple-catch",
  "exclusive", "parallel", "inclusive", "event-based", "complex",
  "user-task", "service-task", "send-task", "receive-task", "manual-task", "business-rule-task", "script-task",
  "loop", "parallel-instances", "sequential-instances", "compensation", "collapsed", "ad-hoc", "data-input", "data-output",
];

describe("the notation of BPMN", () => {
  test("draws every marker the reader writes", () => {
    expect([...MARKER_WORDS].sort()).toEqual([...READER_MARKERS].sort());
  });

  test("writes every glyph as moves, lines and curves the PDF export reads", () => {
    for (const marker of MARKER_WORDS) {
      for (const shape of ["circle", "diamond", "rounded", "page"]) {
        const paths = notation({ shape, width: 200, height: 160, markers: [marker], border: "double", radius: 20 });
        const drawn = [paths.inner, paths.outline, paths.solid, paths.cut].filter((path) => path !== "");
        expect(drawn.length, `${marker} on ${shape}`).toBeGreaterThan(1);
        for (const path of drawn) expect(() => pathData(path), `${marker} on ${shape}`).not.toThrow();
      }
    }
  });

  test("places an event's marker in its middle, a task's kind at a corner and its loop at the bottom", () => {
    const event = notation({ shape: "circle", width: 72, height: 72, markers: ["terminate-throw"], radius: 0 });
    // A filled circle of radius 0.36 of a square of 0.55 of 72, centered at 36.
    expect(event.solid.startsWith("M 50.26 36 C")).toBe(true);
    const task = notation({ shape: "rounded", width: 200, height: 160, markers: ["user-task", "loop"], radius: 20 });
    const points = [...task.outline.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((match) => [Number(match[1]), Number(match[2])] as const);
    // The user's head and shoulders stand in the top-left corner, the loop at the bottom.
    expect(points[0]?.[0]).toBeLessThan(60);
    expect(points[0]?.[1]).toBeLessThan(60);
    expect(Math.max(...points.map(([, y]) => y))).toBeGreaterThan(130);
  });

  test("draws the inner line of a double outline inside the outline", () => {
    expect(notation({ shape: "circle", width: 72, height: 72, border: "double", radius: 0 }).inner).toMatch(/^M 66.24 36 C/);
    expect(notation({ shape: "frame", width: 300, height: 200, border: "thin", radius: 0 }).inner).toBe("");
  });

  test("folds the top-right corner of a page", () => {
    expect(pagePath(72, 100)).toBe("M 0 0 L 54 0 L 72 18 L 72 100 L 0 100 Z M 54 0 L 54 18 L 72 18");
  });
});
