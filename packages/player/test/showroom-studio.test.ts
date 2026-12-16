// @vitest-environment jsdom
// The showroom shows every control of the studio in each state and in both themes, from the
// markup the design system renders when the page is built.
import type { Plan } from "@lonely-chart/contracts";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { renderSpecimens } from "@lonely-chart/design-system/specimens";

import { homeTile, shellTile, studioTiles } from "../src/showroom/studio.ts";
import { renderedControls, renderedHome, renderedShell } from "../src/studio-controls.ts";

describe("the controls of the studio in the showroom", () => {
  test("have a tile each, a row a state, the light and the dark theme side by side", () => {
    const controls = renderSpecimens();
    const tiles = studioTiles(controls);
    expect(tiles).toHaveLength(controls.length);
    for (const [at, tile] of tiles.entries()) {
      const control = controls[at];
      expect(tile.querySelector("h3")?.textContent).toBe(control?.title);
      const rows = [...tile.querySelectorAll("tbody tr")];
      expect(rows.map((row) => row.querySelector("th")?.textContent)).toEqual(control?.states.map((state) => state.name));
      for (const row of rows) {
        expect(row.querySelector("td.lc-light")?.innerHTML).toBe(row.querySelector("td.lc-dark")?.innerHTML);
        expect(row.querySelector("td.lc-light [class^='ds-'], td.lc-light [class*=' ds-']")).not.toBeNull();
      }
    }
    expect(tiles.find((tile) => tile.querySelector("h3")?.textContent === "Dialog")?.classList).toContain("sr-controls-wide");
  });

  test("are rendered by the build of the page, through Vite, as the tests render them", async () => {
    const built = await renderedControls(resolve(import.meta.dirname, "../../.."));
    expect(built).toEqual(renderSpecimens());
  });
});

describe("the shell of the studio in the showroom", () => {
  // It compiles three documents and renders the shell in every state and both themes: 1.4
  // seconds alone, 2.1 to 2.4 with every test file at once, and up to 3.5 with the machine
  // busy with other work (the note of 2026-12-12 on the tests that failed at random). The
  // limit is above the default of 5 seconds only for that busy machine.
  test("shows every state in both themes, with the scene drawn where the studio draws one", async () => {
    const shell = await renderedShell(resolve(import.meta.dirname, "../../.."));
    const drawn: string[] = [];
    const coded: string[] = [];
    const outlined: string[] = [];
    const spans: string[] = [];
    const handled: string[] = [];
    const joined: string[] = [];
    const guided: number[] = [];
    const cameras: number[] = [];
    const times: number[] = [];
    const scenes: string[] = [];
    const areas: number[] = [];
    const ghosts: number[] = [];
    const routed: string[] = [];
    const pictured: string[] = [];
    const tile = shellTile(shell.states, {
      scene: (stage, theme, plan, selected, handles, kinds, connecting, guides, camera, timeMs, scene, ghost, marquee) => {
        if (kinds?.route) routed.push(handles ?? "");
        if (marquee) areas.push(marquee.width);
        if (ghost !== undefined) ghosts.push(ghost);
        if (camera) cameras.push(camera.width);
        if (timeMs != null) times.push(timeMs);
        if (scene != null) scenes.push(scene);
        if (guides) guided.push(guides.lines?.length ?? 0);
        drawn.push(`${theme} ${plan}`);
        if (handles) handled.push(handles);
        if (connecting) joined.push(`${connecting.from} ${connecting.target}`);
        outlined.push(...selected);
        stage.dataset.drawn = theme;
      },
      picture: (preview, theme, plan, picture) => {
        pictured.push(`${theme} ${plan} ${picture.keys.join(" ")} ${picture.camera.width}`);
        preview.dataset.drawn = theme;
      },
      code: (_mount, code, selection) => {
        coded.push(code.text);
        if (selection) spans.push(code.text.slice(selection.from, selection.to));
      },
    });
    const rows = [...tile.querySelectorAll("tbody tr")];
    expect(rows.map((row) => row.querySelector("th")?.textContent)).toEqual(["No document", "Opening, after 300 ms", "Could not be opened", "Does not compile", "On the canvas", "A selection", "Moved", "A selection by area", "A styled connector", "Words aligned, Text chosen", "Inspector, advanced", "Moving a scene", "A moment of the scene", "Moved by its move", "Connecting", "Making from a box", "The menu of the right button", "Finding on the canvas", "The command palette", "The keys", "Snapping", "Zoomed in", "Last plan kept", "Not saved", "Changed on disk", "A list of parts", "A list of parts as text", "A Mermaid view", "Lanes of a choice", "Asset drawer", "Asset drawer, searched", "Asset drawer, a set that did not arrive", "First steps", "First steps, all done", "Drawing with the tools", "The style of a diamond", "Changing the route of a connector", "Containers, lanes and layers", "Your library", "Replace with an asset", "A connector over no box", "Export image", "Only viewing", "Without panels", "Proposals of an agent", "Proposals, reviewed"]);
    expect(drawn).toEqual(["light 0", "dark 0", "light 0", "dark 0", "light 2", "dark 2", "light 0", "dark 0", "light 6", "dark 6", "light 6", "dark 6", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 3", "dark 3", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 1", "dark 1", "light 4", "dark 4", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 5", "dark 5", "light 0", "dark 0", "light 7", "dark 7", "light 7", "dark 7", "light 8", "dark 8", "light 9", "dark 9", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0", "light 0", "dark 0"]);
    // Every state with a document shows its code, in both themes, but the two drags of a
    // connector, which keep it folded: forty-one states.
    expect(coded).toHaveLength(82);
    // "Export image" pictures Transport and Session alone, 400 units wide with 16 on each side.
    expect(pictured).toEqual(["light 0 session transport 432", "dark 0 session transport 432"]);
    // Every canvas draws what the moment does not show faint, as the studio does; the selection
    // by area draws its rectangle, 480 units wide, in both themes.
    expect(new Set(ghosts)).toEqual(new Set([0.3]));
    expect(ghosts).toHaveLength(drawn.length);
    expect(areas).toEqual([480, 480]);
    // "A moment of the scene" draws the moment after the reveal of Transport, and "Moved by its
    // move" the moment after the first move of the message, in Down the sender, in both themes.
    expect(times).toEqual([2100, 2100, 1500, 1500]);
    expect(scenes).toEqual(["what-tcp-ip-implements", "what-tcp-ip-implements", "what-tcp-ip-implements", "what-tcp-ip-implements", "down-the-sender", "down-the-sender", "down-the-sender", "down-the-sender", "into-a-pod", "into-a-pod", "two-hosts", "two-hosts", "two-hosts", "two-hosts", "two-hosts", "two-hosts"]);
    // The selection, in both themes: Transport outlined, and its text selected; then Transport and Session moved, Session and Transport taken by area, the styled connector, and the box whose words stand at its top left.
    expect(outlined).toEqual(["transport", "transport", "transport", "session", "transport", "session", "session", "transport", "session", "transport", "covers-transport", "covers-transport", "tcp-ip-application", "tcp-ip-application", "transport", "transport", "message", "message", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "hosts/same-layer", "hosts/same-layer", "carried-by", "carried-by", "process/shop", "process/shop", "transport", "transport", "transport", "session", "transport", "session"]);
    // One box selected shows its handles; two moved together show none; a drag from a port
    // of Transport, whose ports take the place of its handles, joins it to Physical, and one
    // over no box shows the copy it would add.
    expect(handled).toEqual(["transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "transport", "hosts/same-layer", "hosts/same-layer", "carried-by", "carried-by", "process/shop", "process/shop", "transport", "transport"]);
    // "Changing the route of a connector" draws the handles of the route of the connector from Transport to the cable.
    expect(routed).toEqual(["carried-by", "carried-by"]);
    // "Making from a box" shows the ports of Transport, with their arrows, and no drag.
    expect(joined).toEqual(["transport physical", "transport physical", "transport undefined", "transport undefined", "transport null", "transport null"]);
    // Transport held over its column draws the grid and its guides, in both themes.
    expect(guided).toHaveLength(2);
    expect(guided[0]).toBeGreaterThan(3);
    // Zoomed in on Transport, the canvas shows 480 units of the scene across, in both themes.
    expect(cameras).toEqual([480, 480]);
    expect(spans).toEqual([
      ...Array(2).fill('<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100" text="4 Transport"/>'),
      ...Array(2).fill('<appearance entity="transport" shape="rectangle" at="920, 490" size="400, 100" text="4 Transport"/>'),
      ...Array(2).fill('<appearance entity="session" shape="rectangle" at="760, 360" size="400, 100" text="5 Session"/>'),
      ...Array(2).fill('<appearance relation="covers-transport" connector="straight" line="dashed" head="open" tail="arrow"/>'),
      ...Array(2).fill('<appearance entity="tcp-ip-application" shape="rectangle" at="1200, 100" size="460, 360" text="Application: HTTP, DNS, TLS" text-align="left" vertical-align="top"/>'),
      ...Array(2).fill('<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100" text="4 Transport"/>'),
      ...Array(2).fill('<move target="message" to="720, 270" duration="500ms"/>'),
      ...Array(12).fill('<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100" text="4 Transport"/>'),
      ...Array(2).fill('<appearance id="same-layer" shape="diamond" at="760, 400" size="400, 240" text="Same layer?" font-family="hand-drawn" fill="soft-yellow" fill-style="hachure" sloppiness="artist"/>'),
      ...Array(2).fill('<appearance relation="carried-by" connector="elbow"/>'),
      ...Array(2).fill('<appearance id="shop" members="order pay" shape="rectangle" at="160, 180" size="1600, 300" text="The shop"/>'),
      ...Array(4).fill('<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100" text="4 Transport"/>'),
    ]);
    expect(coded.filter((text) => text.includes('title="<The OSI model'))).toHaveLength(4);
    for (const row of rows) {
      expect(row.querySelector("td.lc-light .studio-shell")).not.toBeNull();
      expect(row.querySelector("td.lc-dark .studio-shell")).not.toBeNull();
    }
    expect(shell.plans.map((plan) => JSON.parse(plan).document.title)).toEqual(["The OSI model, and what TCP/IP implements", "How an order is paid", "The OSI model, and what TCP/IP implements", "The OSI model, and what TCP/IP implements", "Kubernetes internals, from a Deployment to a running container", "How tea is made", "The OSI model, and what TCP/IP implements", "The OSI model, and what TCP/IP implements", "The OSI model, and what TCP/IP implements", "An order between a shop and its warehouse"]);
    // A selection by area offers Group and Delete; a connector selected shows its style first.
    const buttons = (row: number) => [...(tile.querySelector(`tbody tr:nth-child(${row}) td.lc-light .studio-inspector-actions`)?.querySelectorAll("button") ?? [])].map((each) => each.textContent?.trim());
    expect(buttons(8)).toEqual(["Group", "Delete"]);
    expect(buttons(9)).toEqual(["Delete"]);
    const labels = [...(tile.querySelector("tbody tr:nth-child(9) td.lc-dark .studio-inspector")?.querySelectorAll(".ds-label") ?? [])].map((each) => each.textContent);
    expect(labels.slice(0, 5)).toEqual(["Route", "Line", "End", "Start", "Stroke"]);
    const styled = JSON.parse(shell.plans[6] ?? "{}") as Plan;
    expect(styled.views.find((view) => view.id === "models")?.appearances.find((each) => each.relation === "covers-transport")?.properties).toMatchObject({ line: "dashed", head: "open", tail: "arrow" });
    // The first steps under way show one step of three done, and the OSI Model all three.
    const steps = (row: number) => [...(tile.querySelectorAll(`tbody tr:nth-child(${row}) td.lc-light .studio-step`) ?? [])].map((each) => each.hasAttribute("data-done"));
    expect(steps(33)).toEqual([true, false, false]);
    expect(tile.querySelector("tbody tr:nth-child(33) td.lc-dark .studio-steps")?.textContent).toContain("Add a second box, select the first, press A and choose the second.");
    expect(steps(34)).toEqual([true, true, true]);
    expect(tile.querySelector("tbody tr:nth-child(34) td.lc-dark .studio-steps")?.textContent).toContain("Close");
    expect(tile.querySelector("tbody tr:nth-child(30) .studio-steps")).toBeNull();
    // The fourth plan has the `to` of the first move of the message changed by the drag, and the appearance as written.
    const retargeted = JSON.parse(shell.plans[3] ?? "{}") as Plan;
    expect(retargeted.stories[0]?.scenes.find((scene) => scene.id === "down-the-sender")?.steps.find((step) => step.action === "move")).toMatchObject({ to: [720, 270] });
    // The command line read the Mermaid file, so the view's parts are in the plan, and no warning says it was not read.
    const order = JSON.parse(shell.plans[1] ?? "null");
    expect(order.views.find((view: { id: string }) => view.id === "order").appearances.some((appearance: { part?: unknown }) => appearance.part)).toBe(true);
    expect(tile.querySelector("tbody tr:nth-child(28) .studio-top")?.textContent).toContain("How an order is paid");
    expect(tile.querySelector("tbody tr:nth-child(24)")?.textContent).toContain("Not saved: The studio cannot reach lonely-chart serve.");
    expect(tile.querySelector("tbody tr:nth-child(25)")?.textContent).toContain("Keep my version");
    // The inspector stands beside the canvas in both themes; its own state opens "Advanced".
    expect(tile.querySelector("tbody tr:nth-child(6) td.lc-light .studio-inspector")?.textContent).toContain("In this view");
    expect(tile.querySelector("tbody tr:nth-child(11) td.lc-dark details.studio-inspector-advanced[open]")).not.toBeNull();
    // The storyboard stands under the canvas; its own state holds the last card two places to the left.
    expect(tile.querySelector("tbody tr:nth-child(5) td.lc-light .studio-storyboard")?.querySelectorAll(".studio-card")).toHaveLength(6);
    expect(tile.querySelector("tbody tr:nth-child(12) td.lc-dark .studio-card[data-picked]")?.getAttribute("data-card")).toBe("what-tcp-ip-implements");
    // "In this scene" lists the actions of the scene with nothing selected; its own state chooses the reveal of Transport.
    expect(tile.querySelector("tbody tr:nth-child(5) td.lc-light section[aria-label='In this scene']")?.querySelectorAll(".studio-moment")).toHaveLength(9);
    expect(tile.querySelector("tbody tr:nth-child(13) td.lc-dark .studio-moment[aria-selected='true']")?.textContent).toContain("Reveal Transport");
    // "In this scene" offers the actions to add: for the scene with nothing selected, for Transport when it is selected.
    expect([...(tile.querySelector("tbody tr:nth-child(5) td.lc-light .studio-adding")?.querySelectorAll("button") ?? [])].map((each) => each.textContent)).toEqual(["Wait 1 second", "Zoom out to the whole view", "Add a choice"]);
    expect([...(tile.querySelector("tbody tr:nth-child(6) td.lc-dark .studio-adding")?.querySelectorAll("button") ?? [])].map((each) => each.textContent)).toEqual(["Hide it", "Put it in the spotlight", "Move it", "Zoom to it"]);
    // "Lanes of a choice" shows Kubernetes Internals: the two other ways of Into a Pod's choice in lanes, back to Every part is a loop.
    const lanes = tile.querySelector("tbody tr:nth-child(29) td.lc-light .studio-filmstrip");
    expect(lanes?.hasAttribute("data-lanes")).toBe(true);
    expect([...(lanes?.querySelectorAll(".studio-card[data-lane]") ?? [])].map((each) => each.getAttribute("data-card"))).toEqual(["a-container-crashes", "a-node-is-lost"]);
    expect(lanes?.querySelector(".studio-card[data-lane] .studio-card-then")?.textContent).toBe("then: Every part is a loop");
    expect(lanes?.querySelector(".studio-card[aria-selected='true']")?.getAttribute("data-card")).toBe("into-a-pod");
    // "Moved by its move" chooses Down the sender in the storyboard, and selects the message.
    expect(tile.querySelector("tbody tr:nth-child(14) td.lc-light .studio-card[aria-selected='true']")?.getAttribute("data-card")).toBe("down-the-sender");
    expect(tile.querySelector("tbody tr:nth-child(14) td.lc-light .studio-inspector-title")?.textContent).toBe("The message");
    expect(tile.querySelector("tbody tr:nth-child(5) .studio-top")?.textContent).toContain("The OSI model, and what TCP/IP implements");
    // A state with a scene offers the tools over the canvas, Selection in use, and Add a scene in the storyboard.
    const tools = (row: number) => [...(tile.querySelector(`tbody tr:nth-child(${row}) td.lc-light .studio-tools`)?.querySelectorAll("button") ?? [])].map((each) => `${each.getAttribute("aria-label")}${each.getAttribute("aria-pressed") === "true" ? " in use" : ""}`);
    // The tools come in Excalidraw's order, after the lock that keeps the tool in use.
    expect(tools(5)).toEqual(["Keep the tool in use", "Hand", "Selection in use", "Rectangle", "Diamond", "Ellipse", "Arrow", "Line", "Draw", "Text", "Frame", "Eraser", "Space", "Assets"]);
    // "Words aligned, Text chosen" has Text in use, and the inspector shows where the words of the box stand.
    expect(tools(10)).toEqual(["Keep the tool in use", "Hand", "Selection", "Rectangle", "Diamond", "Ellipse", "Arrow", "Line", "Draw", "Text in use", "Frame", "Eraser", "Space", "Assets"]);
    // "Drawing with the tools" has the lock on and Draw in use, over a diamond and a line drawn by hand around it.
    expect(tools(35)).toEqual(["Keep the tool in use in use", "Hand", "Selection", "Rectangle", "Diamond", "Ellipse", "Arrow", "Line", "Draw in use", "Text", "Frame", "Eraser", "Space", "Assets"]);
    // "The style of a diamond" selects the diamond drawn by hand: Fill on Hachure, Sloppiness on Artist, Edges on Round and Font family on Hand-drawn.
    const diamond = tile.querySelector("tbody tr:nth-child(36) td.lc-light");
    expect([...(diamond?.querySelectorAll(".studio-style [data-choice]") ?? [])].map((each) => each.getAttribute("data-choice"))).toEqual(expect.arrayContaining(["Stroke", "Background", "Edges", "Opacity"]));
    for (const [row, choice] of [["Fill", "Hachure"], ["Sloppiness", "Artist"], ["Edges", "Round"], ["Font family", "Hand-drawn"]]) {
      expect(diamond?.querySelector(`.studio-style [data-choice='${row}'] [aria-label='${choice}']`)?.getAttribute("aria-checked"), row).toBe("true");
    }
    // "Containers, lanes and layers": the panel of the layers lists the view front first, each
    // container's parts one step in, the legend locked; the button Layers of the top bar is on.
    const layerRows = [...(tile.querySelector("tbody tr:nth-child(38) td.lc-light .studio-layers")?.querySelectorAll(".studio-layers-row") ?? [])].map((row) => `${row.getAttribute("data-depth")} ${row.querySelector(".studio-layers-name")?.textContent}${row.querySelector("[aria-label^='Lock '][aria-pressed='true']") ? " locked" : ""}`);
    expect(layerRows).toEqual(["0 then-ship", "0 then-pick", "0 then-pay", "0 The company", "1 The warehouse", "2 Ship the parcel", "2 Pick the items", "1 The shop", "2 Take the payment", "2 Take the order", "0 Each lane is one team. locked"]);
    expect(tile.querySelector("tbody tr:nth-child(38) td.lc-dark .studio-top [aria-label='Layers'][aria-pressed='true']")).not.toBeNull();
    expect(tile.querySelector("tbody tr:nth-child(5) .studio-layers")).toBeNull();
    // "Your library" shows the author's entries first in the drawer, each with a sketch of its
    // boxes; "Replace with an asset" names the box replaced and offers no library.
    const kept = tile.querySelector("tbody tr:nth-child(39) td.lc-light #studio-drawer [aria-label='Your library']");
    expect([...(kept?.querySelectorAll(".studio-drawer-tile-title") ?? [])].map((each) => each.textContent)).toEqual(["Transport and Session", "Application, Presentation and 5 more"]);
    expect(kept?.querySelectorAll(".studio-drawer-sketch")[1]?.querySelectorAll("rect")).toHaveLength(7);
    expect(tile.querySelector("tbody tr:nth-child(40) td.lc-dark #studio-drawer h2")?.textContent).toBe("Replace Transport");
    expect(tile.querySelector("tbody tr:nth-child(40) #studio-drawer [aria-label='Your library']")).toBeNull();
    // "Export image" draws its picture in the dialog; "Only viewing" has no tool and hides the
    // inspector, and "Without panels" hides the top bar and keeps the tools.
    expect(tile.querySelector<HTMLElement>("tbody tr:nth-child(42) td.lc-dark .studio-export-preview")?.dataset.drawn).toBe("dark");
    expect(tile.querySelector("tbody tr:nth-child(43) .studio-tools")).toBeNull();
    expect(tile.querySelector("tbody tr:nth-child(43) #studio-inspector")?.hasAttribute("hidden")).toBe(true);
    expect(tile.querySelector("tbody tr:nth-child(44) .studio-top")?.hasAttribute("hidden")).toBe(true);
    expect(tile.querySelector("tbody tr:nth-child(44) .studio-tools")).not.toBeNull();
    const aligned = [...(tile.querySelector("tbody tr:nth-child(10) td.lc-light .studio-inspector")?.querySelectorAll(".ds-label") ?? [])].map((each) => each.textContent);
    expect(aligned).toEqual(expect.arrayContaining(["Text align", "Text position"]));
    expect(styled.views.find((view) => view.id === "models")?.appearances.find((each) => each.entity === "tcp-ip-application")?.properties).toMatchObject({ "text-align": "left", "vertical-align": "top" });
    expect(tile.querySelector("tbody tr:nth-child(5) td.lc-dark .studio-storyboard-head")?.textContent).toContain("Add a scene");
    // "Asset drawer" opens the drawer over the left of the canvas, with every drawing of the three sets, in both themes.
    for (const theme of ["lc-light", "lc-dark"]) {
      const drawer = tile.querySelector(`tbody tr:nth-child(30) td.${theme} #studio-drawer`);
      expect(drawer?.querySelectorAll(".studio-drawer-tile")).toHaveLength(456);
      expect(drawer?.querySelector(".studio-drawer-tile path")).not.toBeNull();
    }
    expect(tile.querySelector("tbody tr:nth-child(29) #studio-drawer")).toBeNull();
    // "Asset drawer, searched" shows the word database, and the icon Database first of the icons.
    const searched = tile.querySelector("tbody tr:nth-child(31) td.lc-light #studio-drawer");
    expect(searched?.querySelector("input")?.getAttribute("value")).toBe("database");
    expect(searched?.querySelector('[aria-label="lonely-chart/icons"] .studio-drawer-tile-title')?.textContent).toBe("Database");
    // "Asset drawer, a set that did not arrive" names the set, in both themes, and draws the others.
    for (const theme of ["lc-light", "lc-dark"]) {
      const drawer = tile.querySelector(`tbody tr:nth-child(32) td.${theme} #studio-drawer`);
      expect(drawer?.querySelector(".studio-drawer-absent")?.textContent).toContain("lonely-chart/icons did not arrive");
      expect(drawer?.querySelector('[aria-label="lonely-chart/icons"]')).toBeNull();
      expect(drawer?.querySelector('[aria-label="lonely-chart/shapes"] .studio-drawer-tile')).not.toBeNull();
    }
    // It draws 38 states in both themes: 4 seconds alone, three times that under the parallel
    // load of make check.
  }, 30_000);
});

describe("the home page of the studio in the showroom", () => {
  test("shows every state in both themes, with the picture of each template drawn in its card", async () => {
    const home = await renderedHome(resolve(import.meta.dirname, "../../.."));
    expect(home.templates.map((template) => template.id)).toEqual(["blank", "an-order-on-the-web", "parts-of-a-whole", "a-process-with-a-decision"]);
    expect(home.templates.every((template) => (JSON.parse(template.plan) as Plan).stories[0]?.scenes.some((scene) => scene.id === template.picture))).toBe(true);
    const pictures: string[] = [];
    const tile = homeTile(home.states, (frame, theme, which) => pictures.push(`${theme} ${which} ${frame.className}`));
    const rows = [...tile.querySelectorAll("tbody tr")];
    expect(rows.map((row) => row.querySelector("th")?.textContent)).toEqual(["Templates and documents", "No document yet", "Reading the list, after 300 ms", "The list failed", "One file served", "Start from a template", "Opening a bundle", "A bundle came in", "A bundle refused"]);
    // Eight states offer the four templates, in each theme; one file served offers none.
    expect(pictures).toHaveLength(8 * 4 * 2);
    expect(pictures[0]).toBe("light 0 studio-home-picture");
    expect(rows[0]?.querySelectorAll("td.lc-dark .studio-home-document")).toHaveLength(2);
    expect(rows[0]?.querySelector("td.lc-light .studio-home-document")?.textContent).toContain("changed 5 minutes ago");
    expect(rows[1]?.textContent).toContain("No document in stories yet. Start from a template above.");
    expect(rows[2]?.textContent).toContain("Reading the documents of the folder…");
    expect(rows[3]?.querySelector("td.lc-light [role='alert']")?.textContent).toContain("Try again");
    expect(rows[4]?.querySelectorAll(".studio-template")).toHaveLength(0);
    expect(rows[5]?.querySelector("td.lc-light .ds-dialog")?.textContent).toContain("Saved as how-a-cafe-takes-an-order.lcl.xml in stories.");
    // Open a bundle is offered with the templates, and says what it does while it imports.
    expect(rows[0]?.querySelector("td.lc-light .studio-home-import")?.textContent).toContain("Open a bundle…");
    expect(rows[4]?.querySelector(".studio-home-import")).toBeNull();
    expect(rows[6]?.querySelector("td.lc-dark [role='status']")?.textContent).toBe("Importing Payment lifecycle.lcpkg…");
    expect(rows[7]?.querySelector("td.lc-light .ds-dialog")?.textContent).toContain("3 files, into the new folder payment-lifecycle:");
    expect(rows[7]?.querySelector("td.lc-dark .ds-dialog")?.textContent).toContain("Open in the studio");
    expect(rows[8]?.querySelector("td.lc-light .ds-dialog")?.textContent).toContain("Nothing was imported from payments.lcpkg");
  });
});
