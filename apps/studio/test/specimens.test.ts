// The states of the shell the showroom shows: every state of contract 4, and a diagnostic that
// is the one the compiler gives.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Plan } from "@lonely-chart/contracts";
import { describe, expect, inject, test } from "vitest";

import { PlanIndex, frameAt } from "@lonely-chart/visual-runtime";

import { resizable } from "../src/resize.ts";
import { rotatable } from "../src/rotate.ts";
import { connection } from "../src/connect.ts";
import { CONNECTING, MOVED_KEYS, SELECTED_PATH, BROKEN_TITLE, movedDocument, renderShellStates, broken } from "../src/specimens.tsx";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const ORDER = resolve(repository, "tests/fixtures/valid/82-mermaid-flowchart-and-canvas");

describe("the states of the shell in the showroom", () => {
  test("carry the diagnostic the compiler gives for the OSI Model with a < typed in its title", async () => {
    const compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
    const first = compiler.compile(broken(OSI)).diagnostics[0];
    expect({ code: first?.code, severity: first?.severity, message: first?.message, line: first?.start.line, column: first?.start.column }).toEqual({
      code: BROKEN_TITLE.code,
      severity: BROKEN_TITLE.severity,
      message: BROKEN_TITLE.message,
      line: BROKEN_TITLE.start.line,
      column: BROKEN_TITLE.start.column,
    });
  });

  test("are every state, each with what it says, and the canvas drawn only where there is a plan", async () => {
    const compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
    const plan = compiler.compile(OSI).plan as Plan;
    const texts = { "diagrams/order.mmd": readFileSync(resolve(ORDER, "diagrams/order.mmd"), "utf8") };
    const orderSource = readFileSync(resolve(ORDER, "document.lcl.xml"), "utf8");
    const order = compiler.compile(orderSource, Object.keys(texts), texts);
    expect(order.diagnostics).toEqual([]);
    const describeIn = (source: string, path: string) => {
      compiler.open(source);
      return compiler.describe(path);
    };
    const assetSets = compiler.assetSets().sets;
    const states = renderShellStates({ document: { plan, source: OSI }, mermaid: { plan: order.plan as Plan, source: orderSource }, describe: describeIn, assetSets });
    expect(states.map((state) => [state.name, state.plan, state.code !== null])).toEqual([
      ["No document", null, false],
      ["Opening, after 300 ms", null, false],
      ["Could not be opened", null, false],
      ["Does not compile", null, true],
      ["On the canvas", 0, true],
      ["A selection", 0, true],
      ["Moved", 2, true],
      ["A selection by area", 0, true],
      ["A styled connector", 6, true],
      ["Words aligned, Text chosen", 6, true],
      ["Inspector, advanced", 0, true],
      ["Moving a scene", 0, true],
      ["A moment of the scene", 0, true],
      ["Moved by its move", 3, true],
      ["Connecting", 0, false],
      ["Making from a box", 0, true],
      ["The menu of the right button", 0, true],
      ["Finding on the canvas", 0, true],
      ["The command palette", 0, true],
      ["The keys", 0, true],
      ["Snapping", 0, true],
      ["Zoomed in", 0, true],
      ["Last plan kept", 0, true],
      ["Not saved", 0, true],
      ["Changed on disk", 0, true],
      ["A list of parts", 0, true],
      ["A list of parts as text", 0, true],
      ["A Mermaid view", 1, true],
      ["Asset drawer", 0, true],
      ["Asset drawer, searched", 0, true],
      ["Asset drawer, a set that did not arrive", 0, true],
      ["First steps, all done", 0, true],
      ["Your library", 0, true],
      ["Replace with an asset", 0, true],
      ["A connector over no box", 0, false],
      ["Export image", 0, true],
      ["Only viewing", 0, true],
      ["Without panels", 0, true],
      ["Proposals of an agent", 0, true],
      ["Proposals, reviewed", 0, true],
    ]);
    expect(renderShellStates({ document: { plan, source: OSI } })).toHaveLength(32);
    // The code of a broken text underlines the error the compiler gives, at the same place.
    const compiled = compiler.compile(broken(OSI)).diagnostics[0];
    expect(states[3]?.code?.diagnostics[0]?.start.index).toBe(compiled?.start.index);
    const said = (name: string) => states.find((state) => state.name === name)?.html ?? "";
    expect(said("No document")).toContain("No document is open.");
    expect(said("Opening, after 300 ms")).toContain("Opening osi-model/document.lcl.xml…");
    expect(said("Could not be opened")).toContain("There is no document drafts/payment.lcl in");
    expect(said("Does not compile")).toContain("line 6: A value cannot hold");
    expect(said("On the canvas")).toContain(plan.document.title);
    expect(said("On the canvas")).toContain('class="studio-stage"');
    expect(said("Last plan kept")).toContain("The canvas shows the last plan that compiled.");
    expect(said("A Mermaid view")).toContain("How an order is paid");
    expect(said("A Mermaid view")).toContain("No problems");
    expect(said("On the canvas")).toContain("Saved");
    expect(said("On the canvas")).toContain('class="studio-code-mount"');
    expect(said("Not saved")).toContain("Retry");
    expect(said("Changed on disk")).toContain("Take the file&#x27;s version");
    // Out of the studio (design 13): the dialog pictures Transport and Session, 400 by 230 units
    // with 16 around; only viewing keeps no tool and no panel, and without panels keeps the tools.
    expect(states.find((state) => state.name === "Export image")?.picture).toEqual({ keys: ["session", "transport"], camera: { x: 744, y: 344, width: 432, height: 262 } });
    expect(said("Export image")).toContain("PNG of 864 by 524 pixels.");
    expect(said("Export image")).toContain("Save SVG");
    expect(said("Only viewing")).toContain("Edit again");
    expect(said("Only viewing")).not.toContain("studio-tools");
    expect(said("Only viewing")).not.toContain("Undo");
    expect(said("Without panels")).toContain("Show the panels");
    expect(said("Without panels")).toContain("studio-tools");
    expect(said("On the canvas")).not.toContain("studio-mode-exit");
    // The library (design 12): the drawer shows Your library first, each entry with its sketch;
    // opened to replace Transport, it names the box and offers no library.
    expect(said("Your library")).toContain('aria-label="Your library"');
    expect(said("Your library")).toContain("Transport and Session");
    expect(said("Your library")).toContain("Application, Presentation and 5 more");
    expect(said("Replace with an asset")).toContain("Replace Transport</h2>");
    expect(said("Replace with an asset")).toContain("Its name, its words and its connections stay.");
    expect(said("Replace with an asset")).not.toContain('aria-label="Your library"');
    // The proposals of an agent: the banner counts them, and the dialog shows the one ready with
    // its difference in words and Accept, and why the other no longer applies.
    expect(said("Proposals of an agent")).toContain("An agent proposes a change to this document, and 1 no longer applies.");
    expect(said("Proposals of an agent")).not.toContain("ds-overlay");
    expect(said("Proposals, reviewed")).toContain("Proposals of an agent</h2>");
    expect(said("Proposals, reviewed")).toContain('<span class="studio-visually-hidden">Added: </span>');
    expect(said("Proposals, reviewed")).toContain("title=&quot;Transport, end to end&quot;");
    expect(said("Proposals, reviewed").match(/>Accept</g)).toHaveLength(1);
    expect(said("Proposals, reviewed")).toContain("Ask the agent for a new proposal");
    // The drawer shows every set and the button Assets is pressed only in its own state.
    expect(said("Asset drawer")).toContain('id="studio-drawer"');
    expect(said("Asset drawer").match(/class="studio-drawer-tile"/g)).toHaveLength(456);
    expect(said("Asset drawer")).toContain("Placed Cylinder as cylinder");
    // With the word database, the badges named by it come first, Azure SQL Database among them,
    // and among the icons the icon Database, before those only tagged with it.
    const searched = said("Asset drawer, searched");
    expect(searched).toContain('value="database"');
    // A badge is its name on its color, written at the drawer's size.
    expect(/class="studio-drawer-pill[^"]*"[^>]*>([^<]+)</.exec(searched)?.[1]).toBe("Azure SQL Database");
    expect(searched).toContain('class="studio-drawer-pills"');
    expect(/class="studio-drawer-tile-title">([^<]+)</.exec(searched.slice(searched.indexOf('aria-label="lonely-chart/icons"')))?.[1]).toBe("Database");
    // A set whose bundle did not reach the compiler is named, with what to do, and shows no drawing.
    const absent = said("Asset drawer, a set that did not arrive");
    expect(absent).toContain("The set lonely-chart/icons did not arrive. Reload the page,");
    expect(absent).not.toContain('aria-label="lonely-chart/icons"');
    expect(said("Asset drawer")).not.toContain("did not arrive");
    expect(said("On the canvas")).toContain('aria-label="Assets"');
    expect(said("On the canvas")).not.toContain('id="studio-drawer"');
    // The selection outlines Transport, selects the text the compiler locates for it, and is said.
    const selected = states.find((state) => state.name === "A selection")?.selection;
    expect(selected?.keys).toEqual(["transport"]);
    compiler.open(OSI);
    const located = compiler.locate(SELECTED_PATH);
    expect([selected?.from, selected?.to]).toEqual([located.start?.index, located.end?.index]);
    expect(said("A selection")).toContain("Transport is selected.");
    // The handles are drawn where the studio would draw them: on the one box it can resize.
    expect(selected?.handles).toBe("transport");
    expect(resizable(plan, "stack", plan.stories[0]?.id ?? "", plan.stories[0]?.scenes[0]?.id ?? "", "transport")).not.toHaveProperty("refused");
    expect(rotatable(plan, "stack", "transport")).not.toHaveProperty("refused");
    expect(said("Moved")).toContain("Moved Transport to 920, 490; Session to 920, 360.");
    expect(states.find((state) => state.name === "Moved")?.selection?.keys).toEqual(["transport", "session"]);
    expect(states.filter((state) => state.selection !== null).map((state) => state.name)).toEqual(["A selection", "Moved", "A selection by area", "A styled connector", "Words aligned, Text chosen", "Inspector, advanced", "Moved by its move", "Connecting", "Making from a box", "The menu of the right button", "Finding on the canvas", "The command palette", "Snapping", "Zoomed in", "Replace with an asset", "A connector over no box", "Export image"]);
    // The pad stands beside Transport, with its four buttons; the menu, on Transport.
    const html = (name: string) => states.find((state) => state.name === name)?.html ?? "";
    expect(html("Making from a box")).toContain('aria-label="Make from Transport"');
    expect(html("Making from a box")).toMatch(/data-scene-at="[\d.]+,[\d.]+"/);
    expect(html("The menu of the right button")).toContain('aria-label="Menu of Transport"');
    expect(html("The menu of the right button")).toContain("Add a connected box");
    // Find holds its words, says which thing of how many, and marks the words in the thing found;
    // the palette lists the commands of the view its words find, each with its keys; the keys
    // show every group.
    expect(html("Finding on the canvas")).toContain('value="trans"');
    expect(html("Finding on the canvas")).toContain("1 of 1");
    expect(html("Finding on the canvas")).toContain("4 <mark>Trans</mark>port");
    expect(html("The command palette")).toContain('value="zoom"');
    expect(html("The command palette").match(/class="ds-palette-label"[^>]*>([^<]+)</g)?.map((label) => label.replace(/.*>|<$/g, ""))).toEqual(["Zoom in", "Zoom out", "Zoom to the whole scene", "Zoom to what is selected"]);
    expect(html("The keys").match(/class="studio-shortcuts-name"[^>]*>([^<]+)</g)?.map((name) => name.replace(/.*>|<$/g, ""))).toEqual(["Tools", "Edit", "Arrange", "View"]);
    // Every state with a document offers the palette in its top bar, and the keys in its menu.
    expect(html("On the canvas")).toContain('aria-label="Search or run a command"');
    // The inspector shows what the studio shows: the scene with nothing selected, Transport and
    // its entity when it is selected, "Advanced" open in its own state, and why it is empty
    // when the document does not compile or parse.
    expect(said("On the canvas")).toContain("This scene");
    expect(said("A selection")).toContain("In this view");
    expect(said("A selection")).toContain("This view says it differently: &quot;4 Transport&quot;, where the name is &quot;Transport&quot;.");
    expect(said("A selection")).not.toContain("<details class=\"studio-inspector-advanced\" open");
    expect(said("Inspector, advanced")).toContain("<details class=\"studio-inspector-advanced\" open");
    expect(said("Moved")).toContain("2 things are selected. Select one to see its properties.");
    expect(said("Does not compile")).toContain("The document does not compile yet");
    expect(said("Last plan kept")).toContain("The text does not parse.");
    // The storyboard stands under the canvas in every state with a document, the first scene
    // chosen; in its own state the last card is held two places to the left, and it is said.
    expect(said("On the canvas")).toContain('aria-label="Scenes of Main"');
    expect(said("On the canvas")).toContain('id="studio-card-seven-layers" class="studio-card" aria-selected="true"');
    expect(said("Moving a scene")).toContain("Picked up What TCP/IP implements, scene 6 of 6.");
    const held = said("Moving a scene").match(/data-card="([a-z-]+)"/g)?.map((each) => each.slice(11, -1));
    expect(held).toEqual(["seven-layers", "two-hosts", "down-the-sender", "what-tcp-ip-implements", "across-the-cable", "up-the-receiver"]);
    expect(said("Moving a scene")).toContain("data-picked");
    expect(said("Does not compile")).toContain("This document has no story yet.");
    // "In this scene" stands in the inspector with nothing selected, never with a box; its own
    // state shows the moment after the reveal of Transport, on the canvas and in what is said.
    expect(said("On the canvas")).toContain('aria-label="In this scene"');
    // With Transport selected, "In this scene" offers the actions for it instead of the list.
    expect(said("A selection")).not.toContain('aria-label="The actions of this scene"');
    expect(said("A selection")).toMatch(/aria-label="Add an action".*Hide it.*Put it in the spotlight.*Move it.*Zoom to it/);
    expect(said("On the canvas")).toMatch(/New actions go at the end of the scene\..*Wait 1 second.*Zoom out to the whole view.*Add a choice/);
    expect(said("A moment of the scene")).toContain("New actions go after Reveal Transport.");
    expect(said("A moment of the scene")).toContain("The canvas shows the moment after Reveal Transport, at 2.1 seconds.");
    expect(said("A moment of the scene")).toMatch(/aria-selected="true"[^>]*data-moment="stories\/main\/scenes\/seven-layers\/actions\/#5"/);
    expect(states.find((state) => state.name === "A moment of the scene")?.timeMs).toBe(2100);
    // Under the list stand the fields of the action chosen, as the XML of the document writes
    // them: its target, its duration and its easing; a box shows its place as two numbers.
    expect(said("A moment of the scene")).toMatch(/aria-label="Reveal Transport".*value="transport".*value="400ms".*Easing/);
    expect(said("A moment of the scene").indexOf('aria-label="Reveal Transport"')).toBeGreaterThan(said("A moment of the scene").indexOf('aria-label="The actions of this scene"'));
    expect(said("A selection")).toMatch(/Position.*value="760".*value="490"/);
    expect(said("A selection")).toContain("A color of the theme, such as accent, or a hexadecimal color, such as #1f6feb.");
    expect(states.find((state) => state.name === "On the canvas")?.timeMs).toBeNull();
    // "Moved by its move" stands in Down the sender after the first move of the message, which
    // its drag changed: the text has the new `to`, selected, and the appearance keeps its `at`.
    const retargeted = states.find((state) => state.name === "Moved by its move");
    expect(retargeted?.scene).toBe("down-the-sender");
    expect(retargeted?.timeMs).toBe(1500);
    expect(retargeted?.code?.text).toContain('<move target="message" to="720, 270" duration="500ms"/>');
    expect(retargeted?.code?.text).toContain('<appearance entity="message" at="560, 160" size="560, 70"/>');
    expect(retargeted?.code?.text.slice(retargeted.selection?.from, retargeted.selection?.to)).toBe('<move target="message" to="720, 270" duration="500ms"/>');
    expect(said("Moved by its move")).toContain("Moved The message to 720, 270, the end of its move.");
    expect(said("Moved by its move")).toContain("At this moment a move of this scene places it at 720, 270, not at its Position. A drag changes where that move takes it.");
    expect(said("A selection")).not.toContain("Show the move");
    expect(renderShellStates({ document: { plan, source: OSI } })[4]?.html).not.toContain("studio-inspector");
    // The drag of "Connecting" joins two boxes the studio can connect.
    const drag = states.find((state) => state.name === "Connecting")?.selection?.connecting;
    expect(drag).toEqual(CONNECTING);
    expect(connection(plan, "stack", CONNECTING.from, CONNECTING.target ?? "")).not.toHaveProperty("refused");
    // "Snapping" holds Transport 7 units right of its column: it snaps back, with the guides of
    // the left edges, centers and right edges of the layers, and the equal gaps either side.
    const guides = states.find((state) => state.name === "Snapping")?.selection?.guides;
    expect(guides?.grid).toBe(20);
    expect(guides?.lines?.filter((line) => line.kind === "line").map((line) => line.x1).sort((a, b) => a - b)).toEqual([760, 960, 1160]);
    expect(guides?.lines?.filter((line) => line.kind === "gap").map((line) => [line.y1, line.y2])).toContainEqual([460, 490]);
    expect(guides?.lines?.filter((line) => line.kind === "gap").map((line) => [line.y1, line.y2])).toContainEqual([590, 620]);
    // "Zoomed in" is Shift 2 on Transport: four times, on its middle, with the zoom in a corner.
    const zoomed = states.find((state) => state.name === "Zoomed in");
    expect(zoomed?.selection?.view).toEqual({ zoom: 4, x: 0, y: 0 });
    expect(zoomed?.selection?.camera).toEqual({ x: 720, y: 405, width: 480, height: 270 });
    expect(zoomed?.html).toContain('<span class="studio-corner-zoom">400%</span>');
    expect(zoomed?.html).toContain('class="studio-minimap-view" x="720" y="405" width="480" height="270"');
    expect(said("Zoomed in")).toContain("Zoom 400%, on what is selected.");
    // "A list of parts" opens the actions of Down the sender on its first together, with its
    // tools and its own list of three actions; the other states keep every list closed.
    const parts = said("A list of parts");
    expect(parts).toContain("9 items");
    expect(parts).toMatch(/aria-expanded="true"[^>]*>.*?Together/);
    expect(parts).toContain('aria-label="Move Together up"');
    expect(parts).toContain('aria-label="Remove Together"');
    expect(parts).toContain("Move The message to 560, 490");
    expect(parts).toContain("Set The message to the state segment");
    expect(said("On the canvas")).not.toContain('aria-expanded="true"');
    // "A list of parts as text" shows the appearances of the view stack as the element of XML.
    const asText = said("A list of parts as text");
    expect(asText).toContain("Appearances, as text");
    expect(asText).toContain("&lt;appearances&gt;\n  &lt;appearance id=&quot;stack-title&quot;");
    expect(asText).toContain("Ctrl or Cmd with Enter applies it; Escape cancels.");
    // It renders every state of the shell several times: 2 seconds alone, four times that under
    // the parallel load of make check.
  }, 30_000);

  test("show a move whose text compiles to the places its canvas draws", async () => {
    const compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
    const plan = compiler.compile(OSI).plan as Plan;
    const moved = movedDocument({ plan, source: OSI });
    expect(moved.source).toContain('<appearance entity="transport" shape="rectangle" at="920, 490" size="400, 100" text="4 Transport"/>');
    const compiled = compiler.compile(moved.source);
    expect(compiled.diagnostics).toEqual([]);
    const end = (which: Plan) => {
      const scene = which.stories[0]?.scenes[0];
      return frameAt(new PlanIndex(which), { story: which.stories[0]?.id ?? "", path: [scene?.id ?? ""], timeMs: scene?.durationMs ?? 0 }).nodes;
    };
    const drawn = end(moved.plan);
    const real = end(compiled.plan as Plan);
    for (const key of [...MOVED_KEYS, "network"]) {
      expect(drawn.find((node) => node.key === key)?.x).toBe(real.find((node) => node.key === key)?.x);
    }
  });
});
