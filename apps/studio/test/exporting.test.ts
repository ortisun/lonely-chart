// Out of the studio (design 13), on the plans the compiler gives: what a picture of a
// selection holds, the region it frames, its name and words, the keys and the words of the
// two modes, and the menus and the palette in each mode.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { type Frame, type NodeFrame, PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { type CommandContext, studioCommands } from "../src/commands.ts";
import { canvasMenu, nodeMenu, outwardMenu, viewingMenu } from "../src/context-pad.tsx";
import { EXPORT_PADDING, drawnRegion, pictureDescription, pictureFrame, pictureKeys, pictureName, pixelsOf } from "../src/exporting.ts";
import { EDITING_MODES, modeWords, outwardOfKey, toggled } from "../src/modes.ts";
import { SHORTCUTS } from "../src/shortcuts.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const STRUCTURED = readFileSync(resolve(repository, "tests/fixtures/valid/147-containers-lanes-and-a-lock/document.lcl.xml"), "utf8");
const PLACED = readFileSync(resolve(repository, "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml"), "utf8");

let compiler: Compiler;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

const planOf = (source: string): Plan => compiler.compile(source).plan as Plan;

/** The frame of the first scene of a story at its end, as the canvas draws it, faint nodes included. */
function frameOf(plan: Plan, scene?: string): Frame {
  const story = plan.stories[0];
  const shown = story?.scenes.find((each) => each.id === scene) ?? story?.scenes[0];
  if (!story || !shown) throw new Error("The plan has no scene.");
  return frameAt(new PlanIndex(plan), { story: story.id, path: [shown.id], timeMs: shown.durationMs }, { ghost: 0.3 });
}

const box = (partial: Partial<NodeFrame>): NodeFrame => ({ key: "a", shape: "rectangle", x: 0, y: 0, width: 100, height: 50, points: [], rotate: 0, labels: [], opacity: 1, dimmed: 0, focus: false, fill: null, stroke: null, strokeWidth: null, ...partial });

describe("what a picture holds", () => {
  test("a selection keeps the connector between two of its boxes, and no other", () => {
    const plan = planOf(OSI);
    expect([...pictureKeys(plan, "models", ["tcp-ip-transport", "transport"])].sort()).toEqual(["covers-transport", "tcp-ip-transport", "transport"]);
    expect([...pictureKeys(plan, "models", ["transport"])]).toEqual(["transport"]);
  });

  test("a container brings what it holds, its lanes and their boxes, with the arrows inside", () => {
    const plan = planOf(STRUCTURED);
    expect([...pictureKeys(plan, "process", ["process/shop"])].sort()).toEqual(["order", "pay", "process/shop", "then-pay"]);
    expect([...pictureKeys(plan, "process", ["process/company"])].sort()).toEqual(["order", "pay", "pick", "process/company", "process/shop", "process/warehouse", "ship", "then-pay", "then-pick", "then-ship"]);
  });

  test("a view the plan lacks keeps only what was selected", () => {
    expect([...pictureKeys(planOf(OSI), "nowhere", ["transport"])]).toEqual(["transport"]);
  });
});

describe("the region of a picture", () => {
  test("a box is its rectangle, a turned box its turned corners, a line its points", () => {
    expect(drawnRegion([box({})])).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    const turned = drawnRegion([box({ rotate: 90 })]);
    expect(turned?.x).toBeCloseTo(25);
    expect(turned?.y).toBeCloseTo(-25);
    expect(turned?.width).toBeCloseTo(50);
    expect(turned?.height).toBeCloseTo(100);
    expect(drawnRegion([box({ shape: "line", points: [[10, 20], [110, 70]] })])).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    expect(drawnRegion([])).toBeNull();
  });

  test("the words under a drawing of an asset stand inside the region", () => {
    const drawing = box({ shape: "asset", width: 60, height: 60, labels: [{ text: "A database of orders", opacity: 1 }] });
    const region = drawnRegion([drawing]);
    expect(region?.y).toBe(0);
    expect((region?.y ?? 0) + (region?.height ?? 0)).toBeGreaterThan(60);
    expect(region?.x).toBeLessThan(0);
  });

  test("the label beside a line, the label under an event and a lifeline stand inside the region", () => {
    const asks = drawnRegion([box({ shape: "connector", points: [[100, 0], [100, 200]], labels: [{ text: "asks for a page", opacity: 1 }] })]);
    expect(asks?.x).toBe(100);
    expect((asks?.x ?? 0) + (asks?.width ?? 0)).toBeGreaterThan(200);
    const event = drawnRegion([box({ shape: "ellipse", width: 72, height: 72, labelAt: [36, 100], labels: [{ text: "Order paid", opacity: 1 }] })]);
    expect((event?.y ?? 0) + (event?.height ?? 0)).toBeGreaterThan(105);
    const participant = drawnRegion([box({ lifeline: 300 })]);
    expect(participant?.height).toBe(350);
  });

  test("the frame of Transport and Session of the OSI model is their two boxes and 16 units around", () => {
    const plan = planOf(OSI);
    const frame = frameOf(plan);
    const picture = pictureFrame(frame, pictureKeys(plan, frame.view, ["transport", "session"]), new Set());
    expect(picture?.nodes.map((node) => node.key)).toEqual(["session", "transport"]);
    // Session at 760, 360 and Transport at 760, 490, each 400 by 100.
    expect(picture?.camera).toEqual({ x: 760 - EXPORT_PADDING, y: 360 - EXPORT_PADDING, width: 400 + 2 * EXPORT_PADDING, height: 230 + 2 * EXPORT_PADDING });
    expect(picture ? pixelsOf(picture, 2) : null).toEqual({ width: 864, height: 524 });
    expect(picture ? pictureDescription(picture) : "").toBe("Shown: 5 Session, 4 Transport.");
  });

  test("what the layers hide and what the moment has not revealed are left out", () => {
    const plan = planOf(OSI);
    const frame = frameOf(plan);
    const whole = pictureFrame(frame, null, new Set());
    expect(whole?.nodes.some((node) => node.ghost)).toBe(false);
    expect(whole?.nodes.map((node) => node.key)).not.toContain(frame.nodes.find((node) => node.ghost)?.key ?? "none");
    const hidden = pictureFrame(frame, null, new Set(["transport"]));
    expect(hidden?.nodes.map((node) => node.key)).not.toContain("transport");
    expect(pictureFrame(frame, new Set(["nothing"]), new Set())).toBeNull();
  });

  test("a drawing of an asset is pictured with its words", () => {
    const plan = planOf(PLACED);
    const frame = frameOf(plan);
    const picture = pictureFrame(frame, new Set(["server"]), new Set());
    const server = frame.nodes.find((node) => node.key === "server");
    expect(picture?.camera.x).toBeLessThanOrEqual((server?.x ?? 0) - EXPORT_PADDING);
    expect(picture?.camera.width).toBeGreaterThanOrEqual((server?.width ?? 0) + 2 * EXPORT_PADDING);
  });
});

describe("the name of a picture", () => {
  test("says the document, the scene, a selection, and a scale other than 2", () => {
    expect(pictureName({ title: "The OSI model, and what TCP/IP implements", scene: "Seven layers", scope: "selection", format: "png", scale: 3 })).toBe("the-osi-model-and-what-tcp-ip-implements-seven-layers-selection-3x.png");
    expect(pictureName({ title: "Café", scene: "One", scope: "scene", format: "png", scale: 2 })).toBe("cafe-one.png");
    expect(pictureName({ title: "", scene: "One", scope: "scene", format: "svg", scale: 3 })).toBe("story-one.svg");
  });
});

describe("the keys and the modes", () => {
  const key = (code: string, init: Partial<KeyboardEvent> = {}) => ({ code, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...init });

  test("Alt Z, Alt R and Ctrl Shift E, read by the physical key", () => {
    expect(outwardOfKey(key("KeyZ", { altKey: true }))).toBe("zen");
    expect(outwardOfKey(key("KeyR", { altKey: true }))).toBe("view");
    expect(outwardOfKey(key("KeyE", { ctrlKey: true, shiftKey: true }))).toBe("export");
    expect(outwardOfKey(key("KeyE", { metaKey: true, shiftKey: true }))).toBe("export");
    expect(outwardOfKey(key("KeyZ", { ctrlKey: true }))).toBeNull();
    expect(outwardOfKey(key("KeyR", { altKey: true, shiftKey: true }))).toBeNull();
  });

  test("a key typed into a field is its text", () => {
    const within = (found: boolean) => ({ closest: () => (found ? {} : null) }) as unknown as EventTarget;
    expect(outwardOfKey({ ...key("KeyR", { altKey: true }), target: within(true) })).toBeNull();
    expect(outwardOfKey({ ...key("KeyR", { altKey: true }), target: within(false) })).toBe("view");
  });

  test("each mode turns on and off alone, and says the way back", () => {
    const viewing = toggled(EDITING_MODES, "view");
    expect(viewing).toEqual({ zen: false, viewing: true });
    expect(toggled(viewing, "zen")).toEqual({ zen: true, viewing: true });
    expect(toggled(viewing, "export")).toBe(viewing);
    expect(modeWords(viewing, "view")).toBe("View only: the canvas moves and zooms, and nothing edits. Alt R edits again.");
    expect(modeWords(EDITING_MODES, "view")).toBe("Editing again.");
    expect(modeWords({ zen: true, viewing: false }, "zen")).toBe("The panels are hidden. Alt Z shows them.");
  });

  test("the keys dialog lists the three", () => {
    const view = SHORTCUTS.find((group) => group.name === "View")?.shortcuts.map((each) => each.does);
    expect(view).toEqual(expect.arrayContaining(["Export image", "Hide the panels, or show them", "View only, or edit again"]));
  });
});

describe("the menus and the palette in each mode", () => {
  test("the menus offer Export image… and each mode by what it does now", () => {
    expect(outwardMenu({ zen: true, viewing: false }).map((each) => each.label)).toEqual(["Export image…", "Show the panels", "View only"]);
    expect(viewingMenu({ zen: false, viewing: true }).map((each) => each.label)).toEqual(["Show the whole scene", "Export image…", "Hide the panels", "Edit again"]);
    expect(canvasMenu(false).map((each) => each.id)).not.toContain("export");
    expect(canvasMenu(false, EDITING_MODES).map((each) => each.id).slice(-3)).toEqual(["export", "zen", "view"]);
    expect(nodeMenu({ count: 1, connector: false, connectable: true, group: false, exportable: true }).map((each) => each.id)).toContain("export");
    expect(nodeMenu({ count: 1, connector: false, connectable: true, group: false }).map((each) => each.id)).not.toContain("export");
  });

  const context = (modes = EDITING_MODES): CommandContext => ({
    canUndo: true,
    canRedo: false,
    undo: () => {},
    redo: () => {},
    save: () => {},
    selected: 1,
    groupable: false,
    isGroup: false,
    clipboard: () => {},
    remove: () => {},
    group: () => {},
    layer: () => {},
    lock: () => {},
    anyLocked: false,
    unlockAll: () => {},
    container: false,
    addLane: () => {},
    tools: [{ tool: "box", label: "Rectangle", keys: ["R"] }],
    chooseTool: () => {},
    canvas: null,
    panels: [{ name: "code", open: false }],
    togglePanel: () => {},
    scenes: [],
    scene: null,
    goToScene: () => {},
    showKeys: () => {},
    play: null,
    home: () => {},
    theme: null,
    outward: { modes, run: () => {} },
  });

  test("editing, the palette offers Export image…, Hide the panels and View only besides every edit", () => {
    const ids = studioCommands(context()).map((command) => command.id);
    expect(ids).toEqual(expect.arrayContaining(["export", "zen", "view", "undo", "tool:box", "panel:code"]));
  });

  test("only viewing, the palette leaves out every edit, every tool and the panels", () => {
    const commands = studioCommands(context({ zen: false, viewing: true }));
    expect(commands.map((command) => command.group)).not.toContain("Edit");
    expect(commands.map((command) => command.group)).not.toContain("Tools");
    expect(commands.map((command) => command.id)).not.toContain("panel:code");
    expect(commands.find((command) => command.id === "view")?.label).toBe("Edit again");
  });

  test("without panels, the palette leaves out the panels and keeps the edits", () => {
    const commands = studioCommands(context({ zen: true, viewing: false }));
    expect(commands.map((command) => command.id)).not.toContain("panel:code");
    expect(commands.map((command) => command.id)).toContain("undo");
    expect(commands.find((command) => command.id === "zen")?.label).toBe("Show the panels");
  });
});
