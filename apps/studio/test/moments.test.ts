// The moments of a scene, on the plan the compiler gives for the OSI Model: each action in
// words, its timing, and the moment after it.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { momentsOf, spokenMoment, timingLabel } from "../src/moments.ts";

const OSI = readFileSync(resolve(import.meta.dirname, "../../../examples/golden/osi-model/document.lcl.xml"), "utf8");

let plan: Plan;
beforeAll(async () => {
  const compiler: Compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  plan = compiler.compile(OSI).plan as Plan;
});

describe("the moments of a scene", () => {
  test("are its actions in words, in the order of the timeline, a wait being none", () => {
    const moments = momentsOf(plan, { story: "main", scene: "seven-layers" });
    expect(moments.map((moment) => moment.label)).toEqual([
      "Reveal Stack title",
      "Reveal Application",
      "Reveal Presentation",
      "Reveal Session",
      "Reveal Transport",
      "Reveal Network",
      "Reveal Data link",
      "Reveal Physical",
    ]);
    expect(moments[1]).toEqual({ source: "stories/main/scenes/seven-layers/actions/#2", action: "reveal", label: "Reveal Application", startMs: 500, durationMs: 400, endMs: 900 });
    expect(timingLabel(moments[1] as (typeof moments)[number])).toBe("at 0.5 s · 400 ms");
    expect(spokenMoment(moments[1] ?? null)).toBe("The canvas shows the moment after Reveal Application, at 0.9 seconds.");
    expect(spokenMoment(null)).toBe("The canvas shows the end of the scene.");
    expect(momentsOf(plan, null)).toEqual([]);
  });

  test("say a move, a change of state, a spotlight, a zoom and a change of view", () => {
    const labels = momentsOf(plan, { story: "main", scene: "down-the-sender" }).map((moment) => moment.label);
    expect(labels).toContain("Move The message to 560, 270");
    expect(labels.some((label) => label.startsWith("Set The message to the state "))).toBe(true);
    expect(labels.some((label) => label.startsWith("Spotlight "))).toBe(true);
    const across = momentsOf(plan, { story: "main", scene: "across-the-cable" }).map((moment) => moment.label);
    expect(across.some((label) => label.startsWith("Zoom to "))).toBe(true);
    const hosts = momentsOf(plan, { story: "main", scene: "two-hosts" }).map((moment) => moment.label);
    expect(hosts[0]).toMatch(/^Change to the view hosts, by /);
    // A step inside a group names the action of the group's list.
    expect(momentsOf(plan, { story: "main", scene: "down-the-sender" }).some((moment) => moment.source.includes("/together/"))).toBe(true);
  });
});
