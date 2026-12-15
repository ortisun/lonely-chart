// Structure on the canvas (design 11), on fixture 127: a company holding two lanes, the shop
// with the order and the payment, the warehouse with the picking and the shipping, and a locked
// legend under them.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { Operation, Plan } from "@lonely-chart/contracts";
import { beforeAll, describe, expect, inject, test } from "vitest";

import { spaceBand } from "../src/canvas.tsx";
import { canvasMenu, LOCKED_MENU, nodeMenu } from "../src/context-pad.tsx";
import { containerKeys, droppedIn, dropOperations, frameAddition, innermostContainer, isContainer, laneAddition, layersOf, lockedKeys, lockOperations, spaceOperations, spaceWords } from "../src/structure.ts";
import { editableText } from "../src/text.ts";

const repository = resolve(import.meta.dirname, "../../..");
const COMPANY = readFileSync(resolve(repository, "tests/fixtures/valid/147-containers-lanes-and-a-lock/document.lcl.xml"), "utf8");
const SCENE = { story: "main", scene: "the-process" };

let plan: Plan;
let compiler: Awaited<ReturnType<typeof createCompiler>>;
beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  plan = compiler.compile(COMPANY).plan as Plan;
});

const view = () => plan.views.find((each) => each.id === "process")!;
const sets = (operations: readonly Operation[]) => operations.map((operation) => (operation.op === "set" ? `${operation.path} ${"source" in operation.value ? operation.value.source : ""}` : `${operation.op} ${"path" in operation ? operation.path : ""}`));

describe("a container", () => {
  test("is a group with its own place and size", () => {
    const names = view().appearances.filter(isContainer).map((each) => each.name);
    expect(names).toEqual(["company", "shop", "warehouse"]);
  });

  test("the innermost that holds an area wholly, leaving out what is excepted", () => {
    expect(innermostContainer(view(), { x: 760, y: 600, width: 280, height: 100 })?.name).toBe("warehouse");
    expect(innermostContainer(view(), { x: 760, y: 600, width: 280, height: 100 }, new Set(["warehouse"])))?.toMatchObject({ name: "company" });
    // Across the line between the two lanes: only the company holds it.
    expect(innermostContainer(view(), { x: 760, y: 420, width: 280, height: 100 })?.name).toBe("company");
    expect(innermostContainer(view(), { x: 20, y: 20, width: 50, height: 50 })).toBeNull();
  });
});

describe("a drop", () => {
  test("of a drag gives what the containers hold after it, from the new places of the boxes", () => {
    const dropped = droppedIn(plan, [{ key: "order", path: "views/process/appearances/order", at: [360, 280] }], [[360, 600]]);
    expect(dropped.said).toBe("Moved Take the order into The warehouse.");
    // A box a move of the story places keeps its container.
    expect(droppedIn(plan, [{ key: "order", path: "views/process/appearances/order", at: [360, 280], mover: { to: "x", story: "main", scene: "the-process", step: 0 } }], [[360, 600]]).operations).toEqual([]);
  });

  test("moves a box into the container it lands in, out of the one it left", () => {
    const dropped = dropOperations(plan, "process", [{ name: "order", area: { x: 360, y: 600, width: 280, height: 100 } }]);
    expect(sets(dropped.operations)).toEqual(["views/process/appearances/shop/members [pay]", "views/process/appearances/warehouse/members [pick, ship, order]"]);
    expect(dropped.said).toBe("Moved Take the order into The warehouse.");
  });

  test("takes a box out of every container when it lands outside them all", () => {
    const dropped = dropOperations(plan, "process", [{ name: "ship", area: { x: 1820, y: 600, width: 80, height: 100 } }]);
    expect(sets(dropped.operations)).toEqual(["views/process/appearances/warehouse/members [pick]"]);
    expect(dropped.said).toBe("Took Ship the parcel out of The warehouse.");
  });

  test("changes nothing for a box that stays in its container, or a container moved with what it holds", () => {
    expect(dropOperations(plan, "process", [{ name: "pay", area: { x: 900, y: 300, width: 280, height: 100 } }]).operations).toEqual([]);
    expect(dropOperations(plan, "process", [{ name: "warehouse", area: { x: 160, y: 520, width: 1600, height: 300 } }, { name: "pick", area: { x: 760, y: 620, width: 280, height: 100 } }]).operations).toEqual([]);
  });

  test("of a lane into the other lane makes it held by that lane, never by itself", () => {
    const dropped = dropOperations(plan, "process", [{ name: "shop", area: { x: 200, y: 520, width: 400, height: 100 } }]);
    expect(sets(dropped.operations)).toEqual(["views/process/appearances/company/members [warehouse]", "views/process/appearances/warehouse/members [pick, ship, shop]"]);
  });
});

describe("the tool Frame", () => {
  test("draws a container around what it covers, under it, in the container that held it", () => {
    const made = frameAddition(plan, { view: "process", scene: SCENE, area: { x: 300, y: 240, width: 800, height: 180 } });
    if ("refused" in made) throw new Error(made.refused);
    const add = made.operations[0];
    expect(add).toMatchObject({ op: "add", path: "views/process/appearances", position: 5, value: { source: "{id: frame, members: [order, pay], shape: rectangle, at: [300, 220], size: [800, 200], text: Frame}" } });
    // It grows upward from 240 so that its title stands 60 units above the boxes, which start at 280.
    expect(sets(made.operations.slice(1))).toEqual(["views/process/appearances/shop/members [frame]", "add stories/main/scenes/the-process/actions"]);
    expect(made.done).toBe("Added Frame around Take the order and Take the payment. Press Enter to write its title.");
    expect(made.path).toBe("views/process/appearances/frame");
  });

  test("over what a container holds takes the container, not what it holds, and leaves the locked legend out", () => {
    const made = frameAddition(plan, { view: "process", scene: null, area: { x: 100, y: 100, width: 1720, height: 1000 } });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations[0]).toMatchObject({ position: 2, value: { source: "{id: frame, members: [company], shape: rectangle, at: [100, 60], size: [1720, 1040], text: Frame}" } });
    expect(made.operations).toHaveLength(1);
  });

  test("on the empty canvas draws an empty container, first in the list", () => {
    const made = frameAddition(plan, { view: "process", scene: null, area: { x: 1840, y: 20, width: 60, height: 60 } });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations[0]).toMatchObject({ position: 1, value: { source: "{id: frame, members: [], shape: rectangle, at: [1840, 20], size: [60, 60], text: Frame}" } });
    expect(made.done).toBe("Added Frame. Press Enter to write its title.");
  });
});

describe("the space tool", () => {
  test("moves what stands beyond the line and widens the containers across it", () => {
    const space = spaceOperations(plan, "process", "x", 900, 120);
    expect(sets(space.operations)).toEqual([
      "views/process/appearances/company/size [1800, 720]",
      "views/process/appearances/shop/size [1720, 300]",
      "views/process/appearances/warehouse/size [1720, 300]",
      "views/process/appearances/ship/at [1280, 600]",
    ]);
    expect(spaceWords("x", 120, space.moved, space.grown)).toBe("Made 120 units of room across: moved 1 thing and widened 3 containers.");
  });

  test("takes room away, a container never below 40 units", () => {
    const space = spaceOperations(plan, "process", "y", 490, -500);
    expect(sets(space.operations)).toContain("views/process/appearances/company/size [1680, 220]");
    expect(sets(space.operations)).toContain("views/process/appearances/warehouse/at [160, 0]");
    expect(sets(space.operations)).toContain("views/process/appearances/legend/at [120, 400]");
    expect(spaceWords("y", -500, 4, 1)).toBe("Took 500 units of room away down: moved 4 things and narrowed 1 container.");
  });

  test("grows the view when what it moves passes its edge, and never shrinks it", () => {
    const space = spaceOperations(plan, "process", "x", 900, 300);
    // The company reaches 2100, past 1920; the view keeps its margin of 120 on the right.
    expect(sets(space.operations)).toContain("views/process/size [2220, 1080]");
    expect(space.view).toEqual([2220, 1080]);
    expect(spaceWords("x", 300, space.moved, space.grown, space.view)).toBe("Made 300 units of room across: moved 1 thing and widened 3 containers. The view is now 2220 by 1080.");
    compiler.open(COMPANY);
    const outcome = compiler.apply({ operations: space.operations });
    expect(outcome.refused).toBeNull();
    expect(outcome.applied?.diagnostics.filter((each) => each.severity === "error")).toEqual([]);
    expect(spaceOperations(plan, "process", "y", 490, -500).view).toBeNull();
  });

  test("with nothing beyond the line says so", () => {
    const space = spaceOperations(plan, "process", "x", 1900, 50);
    expect(space.operations).toEqual([]);
    expect(spaceWords("x", 50, 0, 0)).toBe("Made 50 units of room across: nothing stood beyond the line.");
  });
});

describe("a lane", () => {
  test("goes under a container, in its container, with room made under it", () => {
    const made = laneAddition(plan, "process", SCENE, "warehouse");
    if ("refused" in made) throw new Error(made.refused);
    expect(sets(made.operations)).toEqual([
      "views/process/appearances/legend/at [120, 1200]",
      "views/process/appearances/company/size [1680, 1020]",
      // The legend passes the bottom of the view, which grows to hold it with its margin of 80.
      "views/process/size [1920, 1380]",
      "add views/process/appearances",
      "views/process/appearances/company/members [shop, warehouse, lane]",
      "add stories/main/scenes/the-process/actions",
    ]);
    expect(made.operations[3]).toMatchObject({ position: 5, value: { source: "{id: lane, members: [], shape: rectangle, at: [160, 800], size: [1600, 300], text: Lane}" } });
    expect(made.done).toBe("Added a lane under The warehouse. The view is now 1920 by 1380.");
  });

  test("is refused under what is not a container", () => {
    expect(laneAddition(plan, "process", SCENE, "order")).toEqual({ refused: "Add a lane under a container: select one, or draw one with the tool Frame." });
  });
});

describe("the lock", () => {
  test("is written and removed, and what is already so is left", () => {
    expect(sets(lockOperations(plan, "process", ["order", "legend"], true))).toEqual(["views/process/appearances/order/locked true"]);
    expect(sets(lockOperations(plan, "process", ["order", "legend"], false))).toEqual(["remove views/process/appearances/legend/locked"]);
    expect([...lockedKeys(plan, "process")]).toEqual(["process/legend"]);
  });
});

describe("the layers", () => {
  test("list the view, the one on top first, each container with what it holds one step in", () => {
    const rows = layersOf(plan, "process").map((row) => `${"  ".repeat(row.depth)}${row.title} ${row.kind}${row.locked ? " locked" : ""}`);
    expect(rows).toEqual([
      "then-ship connector",
      "then-pick connector",
      "then-pay connector",
      "The company container",
      "  The warehouse container",
      "    Ship the parcel box",
      "    Pick the items box",
      "  The shop container",
      "    Take the payment box",
      "    Take the order box",
      "Each lane is one team. box locked",
    ]);
  });
});

describe("the operations", () => {
  test("of each change apply to the document and leave no error", () => {
    const made = (result: { readonly operations: Operation[] } | { readonly refused: string }) => {
      if ("refused" in result) throw new Error(result.refused);
      return result.operations;
    };
    const changes: Record<string, Operation[]> = {
      frame: made(frameAddition(plan, { view: "process", scene: SCENE, area: { x: 300, y: 240, width: 800, height: 180 } })),
      "empty frame": made(frameAddition(plan, { view: "process", scene: SCENE, area: { x: 1840, y: 20, width: 60, height: 60 } })),
      lane: made(laneAddition(plan, "process", SCENE, "warehouse")),
      drop: dropOperations(plan, "process", [{ name: "order", area: { x: 360, y: 600, width: 280, height: 100 } }]).operations,
      "out of every container": dropOperations(plan, "process", [{ name: "ship", area: { x: 1820, y: 600, width: 80, height: 100 } }]).operations,
      space: spaceOperations(plan, "process", "x", 900, 120).operations,
      lock: lockOperations(plan, "process", ["order"], true),
      unlock: lockOperations(plan, "process", ["legend"], false),
    };
    for (const [name, operations] of Object.entries(changes)) {
      expect(operations.length, name).toBeGreaterThan(0);
      compiler.open(COMPANY);
      const answer = compiler.apply({ operations });
      expect(answer.refused, `${name}: ${JSON.stringify(answer.refused)}`).toBeNull();
      expect(answer.applied?.diagnostics.filter((each) => each.severity === "error"), name).toEqual([]);
    }
  });
});

describe("the canvas around a container", () => {
  test("its title is its words, edited in place as a box's are", () => {
    expect(editableText(plan, "process", "process/shop")).toMatchObject({ path: "views/process/appearances/shop/text", value: "The shop", scope: "view", removable: true });
    expect(containerKeys(plan, "process")).toEqual(new Set(["process/company", "process/shop", "process/warehouse"]));
  });

  test("its menu adds a lane and locks; a locked thing's menu only unlocks; the canvas unlocks all", () => {
    const labels = (entries: readonly { readonly label: string }[]) => entries.map((each) => each.label);
    expect(labels(nodeMenu({ count: 1, connector: false, connectable: false, group: true, container: true }))).toContain("Add a lane");
    expect(labels(nodeMenu({ count: 1, connector: false, connectable: true, group: false }))).not.toContain("Add a lane");
    expect(labels(nodeMenu({ count: 2, connector: false, connectable: false, group: false })).at(-1)).toBe("Lock");
    expect(labels(LOCKED_MENU)).toEqual(["Unlock"]);
    expect(labels(canvasMenu(true)).at(-1)).toBe("Unlock all");
    expect(labels(canvasMenu(false))).not.toContain("Unlock all");
  });

  test("a drag of Space goes along the axis it goes most, from where it starts", () => {
    expect(spaceBand([900, 300], [1020, 320])).toEqual({ axis: "x", line: 900, delta: 120, area: { x: 900, y: -100_000, width: 120, height: 200_000 } });
    expect(spaceBand([900, 500], [890, 400])).toMatchObject({ axis: "y", line: 500, delta: -100, area: { x: -100_000, y: 400, width: 200_000, height: 100 } });
  });
});
