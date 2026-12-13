// What the round handle edits, on the plans the compiler gives for the OSI Model and fixture 6,
// whose wheel is turned by 45 degrees: the `rotate` of a box.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type Rotatable, rotatable, rotateOperations, rotatedPlan, turned } from "../src/rotate.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const UNITS = readFileSync(resolve(repository, "tests/fixtures/valid/06-units/document.lcl.xml"), "utf8");

let compiler: Compiler;
let osi: Plan;
let units: Plan;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  osi = compiler.compile(OSI).plan as Plan;
  units = compiler.compile(UNITS).plan as Plan;
});

describe("what the round handle turns", () => {
  test("is a box of a canvas, with the angle it writes", () => {
    expect(rotatable(osi, "stack", "transport")).toEqual({ key: "transport", path: "views/stack/appearances/transport", angle: 0, written: false });
    expect(rotatable(units, "garage", "wheel")).toEqual({ key: "wheel", path: "views/garage/appearances/wheel", angle: 45, written: true });
    expect(rotatable(osi, "hosts", "hosts/sender-stack")).toMatchObject({ refused: "A group stands around its members. Turn the members." });
    expect(rotatable(osi, "models", "covers-session")).toMatchObject({ refused: "A connector follows the boxes it joins. Move one of them." });
  });

  test("gives whole degrees from -179 to 180, on steps of 15 with Shift", () => {
    const wheel = rotatable(units, "garage", "wheel") as Rotatable;
    expect(turned(wheel, 37.4, false)).toBe(82);
    expect(turned(wheel, 37.4, true)).toBe(75);
    expect(turned(wheel, 140, false)).toBe(-175);
    expect(turned(wheel, 135, false)).toBe(180);
    expect(turned(wheel, -45.2, false)).toBe(0);
  });

  test("writes the angle in degrees, and removes it when the box is turned back to 0", () => {
    const transport = rotatable(osi, "stack", "transport") as Rotatable;
    const operations = rotateOperations(transport, 30);
    expect(operations).toEqual([{ op: "set", path: "views/stack/appearances/transport/rotate", value: { source: "30deg" } }]);
    compiler.open(OSI);
    expect(compiler.apply({ operations, acceptUnparsed: false }).applied).toBeTruthy();
    expect(compiler.source()).toContain('<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100" text="4 Transport" rotate="30deg"/>');
    expect(rotateOperations(transport, 0)).toEqual([]);
    const wheel = rotatable(units, "garage", "wheel") as Rotatable;
    const back = rotateOperations(wheel, 0);
    expect(back).toEqual([{ op: "remove", path: "views/garage/appearances/wheel/rotate" }]);
    compiler.open(UNITS);
    expect(compiler.apply({ operations: back, acceptUnparsed: false }).applied).toBeTruthy();
    expect(compiler.source()).not.toContain('rotate="45deg"');
  });

  test("draws the turned plan while the handle is dragged", () => {
    const transport = rotatable(osi, "stack", "transport") as Rotatable;
    const after = rotatedPlan(osi, transport, 30);
    expect(after.views.find((view) => view.id === "stack")?.appearances.find((each) => each.name === "transport")?.properties["rotate"]).toBe(30);
    expect(after.views.find((view) => view.id === "hosts")).toBe(osi.views.find((view) => view.id === "hosts"));
  });
});
