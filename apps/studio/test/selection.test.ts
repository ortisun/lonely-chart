// The selection said as paths, as keys of the canvas and as a sentence, on the plan the
// compiler gives for the OSI Model.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { keysOf, pathOfKey, selectable, spokenSelection } from "../src/selection.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");

let plan: Plan;
beforeAll(async () => {
  const compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  plan = compiler.compile(OSI).plan as Plan;
});

describe("the selection", () => {
  test("is the appearance, the entity or the relation that holds a place in the code", () => {
    expect(selectable("views/stack/appearances/transport/properties/at")).toBe("views/stack/appearances/transport");
    expect(selectable("views/stack/appearances/transport")).toBe("views/stack/appearances/transport");
    expect(selectable("model/entities/transport/title")).toBe("model/entities/transport");
    expect(selectable("model/relations/covers-session")).toBe("model/relations/covers-session");
    expect(selectable("views/stack")).toBeNull();
    expect(selectable("document/title")).toBeNull();
    expect(selectable(null)).toBeNull();
  });

  test("outlines the node of an appearance, and the nodes of an entity in every view", () => {
    expect(keysOf(plan, "views/stack/appearances/transport")).toEqual(["transport"]);
    expect(keysOf(plan, "views/stack/appearances/stack-title")).toEqual(["stack/stack-title"]);
    expect(keysOf(plan, "model/entities/transport")).toEqual(["transport"]);
    expect(keysOf(plan, "model/relations/covers-session")).toEqual(["covers-session"]);
    expect(keysOf(plan, "views/stack/appearances/nothing")).toEqual([]);
    expect(keysOf(plan, "document/title")).toEqual([]);
  });

  test("is found from a node of the canvas, in the view on screen first", () => {
    expect(pathOfKey(plan, "stack", "transport")).toBe("views/stack/appearances/transport");
    expect(pathOfKey(plan, "models", "transport")).toBe("views/models/appearances/transport");
    expect(pathOfKey(plan, "stack", "stack/stack-title")).toBe("views/stack/appearances/stack-title");
    expect(pathOfKey(plan, "stack", "no-such-node")).toBeNull();
    // Each path found from a key outlines that key again.
    for (const view of plan.views) {
      for (const appearance of view.appearances) {
        const key = appearance.entity ?? appearance.relation ?? `${view.id}/${appearance.name}`;
        const path = pathOfKey(plan, view.id, key) as string;
        expect(keysOf(plan, path)).toEqual([key]);
      }
    }
  });

  test("is said by the title of what is selected", () => {
    expect(spokenSelection(plan, [])).toBe("Nothing is selected.");
    expect(spokenSelection(plan, ["views/stack/appearances/transport"])).toBe("Transport is selected.");
    expect(spokenSelection(plan, ["model/relations/covers-session"])).toBe("covers is selected.");
    expect(spokenSelection(plan, ["views/stack/appearances/transport", "views/stack/appearances/session", "views/stack/appearances/network"])).toBe(
      "Transport, Session and Network are selected.",
    );
    expect(spokenSelection(plan, ["views/stack/appearances/stack-title", "model/entities/session"])).toBe("The seven layers of the OSI model and Session are selected.");
  });
});
