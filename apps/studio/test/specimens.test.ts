// The states of the shell the showroom shows: every state of contract 4, and a diagnostic that
// is the one the compiler gives.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createCompiler } from "@lonely-chart/compiler";
import type { Plan } from "@lonely-chart/contracts";
import { describe, expect, inject, test } from "vitest";

import { UNCLOSED_TITLE, renderShellStates } from "../src/specimens.tsx";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl"), "utf8");
const ORDER = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");

describe("the states of the shell in the showroom", () => {
  test("carry the diagnostic the compiler gives for the OSI Model with its title left open", async () => {
    const compiler = await createCompiler(readFileSync(inject("compilerModule")));
    const broken = OSI.replace("  title: The OSI model", "  title: [The OSI model");
    const first = compiler.compile(broken).diagnostics[0];
    expect({ code: first?.code, severity: first?.severity, message: first?.message, line: first?.start.line, column: first?.start.column }).toEqual({
      code: UNCLOSED_TITLE.code,
      severity: UNCLOSED_TITLE.severity,
      message: UNCLOSED_TITLE.message,
      line: UNCLOSED_TITLE.start.line,
      column: UNCLOSED_TITLE.start.column,
    });
  });

  test("are every state, each with what it says, and the canvas drawn only where there is a plan", async () => {
    const compiler = await createCompiler(readFileSync(inject("compilerModule")));
    const plan = compiler.compile(OSI).plan as Plan;
    const texts = { "diagrams/order.mmd": readFileSync(resolve(ORDER, "diagrams/order.mmd"), "utf8") };
    const order = compiler.compile(readFileSync(resolve(ORDER, "document.lcl"), "utf8"), Object.keys(texts), texts);
    expect(order.diagnostics).toEqual([]);
    const states = renderShellStates(plan, undefined, order.plan as Plan);
    expect(states.map((state) => [state.name, state.plan])).toEqual([
      ["No document", null],
      ["Opening, after 300 ms", null],
      ["Could not be opened", null],
      ["Does not compile", null],
      ["On the canvas", 0],
      ["Last plan kept", 0],
      ["A Mermaid view", 1],
    ]);
    expect(renderShellStates(plan)).toHaveLength(6);
    const said = (name: string) => states.find((state) => state.name === name)?.html ?? "";
    expect(said("No document")).toContain("No document is open.");
    expect(said("Opening, after 300 ms")).toContain("Opening osi-model/document.lcl…");
    expect(said("Could not be opened")).toContain("There is no document drafts/payment.lcl in");
    expect(said("Does not compile")).toContain("line 4: This collection continues on the next line.");
    expect(said("On the canvas")).toContain(plan.document.title);
    expect(said("On the canvas")).toContain('class="studio-stage"');
    expect(said("Last plan kept")).toContain("The canvas shows the last plan that compiled.");
    expect(said("A Mermaid view")).toContain("How an order is paid");
    expect(said("A Mermaid view")).toContain("No problems");
  });
});
