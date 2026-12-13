import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, inject, test } from "vitest";
import type { OfferedSet, Plan } from "@lonely-chart/contracts";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";

import { tileTitle } from "../src/asset-drawer.tsx";
import { FREE_STEP, PLACED_SIDE, SAMPLE, freePlace, placedSize, placement, searchAssets, shownAssets, viewOfScene } from "../src/drawer.ts";

const repository = resolve(import.meta.dirname, "../../..");
const OSI = readFileSync(resolve(repository, "examples/golden/osi-model/document.lcl.xml"), "utf8");
const PLACED = readFileSync(resolve(repository, "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml"), "utf8");
const BARE = "lcl: 1.0\ndocument: {id: bare, title: Bare}\nviews:\n  - id: board\n    kind: canvas\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - wait: 1s\n";
let compiler: Compiler;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
});

/** The sets the module offers for a document. */
function setsFor(source: string): OfferedSet[] {
  compiler.open(source);
  return compiler.assetSets().sets;
}

/** The set of this name. */
function named(sets: readonly OfferedSet[], name: string): OfferedSet {
  const found = sets.find((each) => each.name === name);
  if (!found) throw new Error(`no set ${name}`);
  return found;
}

/** Apply operations to a document and give its text and diagnostics. */
function applied(source: string, operations: unknown[]) {
  compiler.open(source);
  const answer = compiler.apply({ operations } as never);
  if (answer.refused) throw new Error(answer.refused.message);
  const text = compiler.source();
  return { text, diagnostics: compiler.compile(text).diagnostics };
}

describe("the sets of the drawer", () => {
  test("are every official set, with the alias and the import of the document", () => {
    const sets = setsFor(OSI);
    expect(sets.map((each) => [each.name, each.alias, each.imported, each.assets.length])).toEqual([
      ["lonely-chart/annotations", "annotations", false, 9],
      ["lonely-chart/aws", "aws", false, 763],
      ["lonely-chart/azure", "azure", false, 644],
      ["lonely-chart/badges", "badges", false, 3537],
      ["lonely-chart/brands", "brands", false, 2085],
      ["lonely-chart/gcp", "gcp", false, 216],
      ["lonely-chart/icons", "icons", false, 1430],
      ["lonely-chart/infrastructure", "infrastructure", false, 8],
      ["lonely-chart/logos", "logos", false, 3477],
      ["lonely-chart/messaging", "messaging", false, 8],
      ["lonely-chart/shapes", "shapes", false, 11],
    ]);
    expect(named(setsFor(PLACED), "lonely-chart/infrastructure").imported).toBe(true);
    const server = named(sets, "lonely-chart/infrastructure").assets.find((each) => each.id === "server");
    expect(server?.drawing.paths.every((path) => /^[MLCZ0-9.\s-]*$/.test(path.d))).toBe(true);
  });

  test("a search finds by the beginning of a word of the title, identifier, tags or set", () => {
    const sets = setsFor(OSI);
    expect(searchAssets(sets, "").flatMap((found) => found.assets).length).toBe(12188);
    expect(searchAssets(sets, "data").flatMap((found) => found.assets.map((asset) => asset.id))).toContain("cylinder");
    expect(searchAssets(sets, "ROUNDED call").flatMap((found) => found.assets.map((asset) => asset.id))).toEqual(["callout-rounded"]);
    expect(searchAssets(sets, "infra").map((found) => found.set.name)).toContain("lonely-chart/infrastructure");
    expect(searchAssets(sets, "qwxz")).toEqual([]);
  });

  test("offer the technology icons of Tabler under MIT, each found by its tags", () => {
    const icons = named(setsFor(OSI), "lonely-chart/icons");
    const database = icons.assets.find((each) => each.id === "database");
    expect(database?.title).toBe("Database");
    expect(database?.license).toBe("MIT");
    expect(database?.mark).toBeNull();
    expect(database?.drawing.paths.every((path) => path.stroked && !path.filled)).toBe(true);
    // Tabler's tags, such as "storage" for a database, and its category, find an icon.
    // The icons named by the word come before those only tagged with it.
    const ranked = (searchAssets([icons], "database")[0]?.assets ?? []).map((asset) => asset.id);
    expect(ranked[0]).toBe("database");
    expect(ranked.indexOf("column-insert-left")).toBeGreaterThan(ranked.indexOf("database-x"));
    expect(searchAssets([icons], "storage").flatMap((found) => found.assets.map((asset) => asset.id))).toContain("database");
    expect(searchAssets([icons], "version control").flatMap((found) => found.assets.map((asset) => asset.id))).toContain("git-branch");
    // No icon of Tabler's category Brand is in the set: those are other companies' logos.
    expect(icons.assets.some((each) => each.id.startsWith("brand-"))).toBe(false);
  });

  test("offer a badge of a product, its name and its color, placed at the height of a label", () => {
    const badges = named(setsFor(OSI), "lonely-chart/badges");
    const postgres = badges.assets.find((each) => each.id === "postgresql");
    expect(postgres?.badge).toEqual({ name: "PostgreSQL", color: "#4169E1" });
    expect(postgres?.license).toBe("CC0-1.0");
    expect(postgres?.drawing.paths).toEqual([]);
    expect(postgres ? placedSize(postgres) : null).toEqual([182, 48]);
    // A product the project names without a color, and a name found by its alias.
    expect(badges.assets.find((each) => each.id === "aws")?.badge).toEqual({ name: "AWS" });
    expect(searchAssets([badges], "amazon web").flatMap((found) => found.assets.map((asset) => asset.id))).toContain("aws");
  });

  test("show the first drawings of a large set until a word is typed", () => {
    const sets = setsFor(OSI);
    const badges = named(sets, "lonely-chart/badges");
    const all = { set: badges, assets: badges.assets };
    expect(shownAssets(all, "")).toEqual({ shown: badges.assets.slice(0, SAMPLE), more: 3537 - SAMPLE });
    expect(shownAssets(all, "post").more).toBe(0);
    const shapes = named(sets, "lonely-chart/shapes");
    expect(shownAssets({ set: shapes, assets: shapes.assets }, "").more).toBe(0);
  });

  test("offer the mark of a product with its owner and color, and a concept without", () => {
    const messaging = named(setsFor(OSI), "lonely-chart/messaging");
    const kafka = messaging.assets.find((each) => each.id === "kafka");
    expect(kafka?.mark).toEqual({ owner: "The Apache Software Foundation", color: "#231F20", guidelines: "https://www.apache.org/foundation/marks" });
    expect(kafka?.license).toBe("Apache-2.0");
    expect(messaging.assets.find((each) => each.id === "topic")?.mark).toBeNull();
    expect(searchAssets([messaging], "kafka").flatMap((found) => found.assets.map((asset) => asset.id))).toEqual(["kafka"]);
    expect(tileTitle("messaging", kafka as NonNullable<typeof kafka>)).toBe("messaging.kafka, Apache-2.0, a mark of The Apache Software Foundation");
  });

  test("offer a logo of lonely-chart/logos as a trademark of its owner, found by the product's name", () => {
    const logos = named(setsFor(OSI), "lonely-chart/logos");
    const postgres = logos.assets.find((each) => each.id === "postgresql");
    expect(postgres?.mark).toEqual({ color: "#4169E1", guidelines: "https://www.postgresql.org/about/policies/trademarks/" });
    expect(postgres?.license).toBe("LicenseRef-Trademark");
    expect(tileTitle("logos", postgres as NonNullable<typeof postgres>)).toBe("logos.postgresql, a trademark of its owner");
    const kafka = logos.assets.find((each) => each.id === "apache-kafka");
    expect(tileTitle("logos", kafka as NonNullable<typeof kafka>)).toBe("logos.apache-kafka, Apache-2.0, a mark of its owner");
    expect(searchAssets([logos], "postgres").flatMap((found) => found.assets.map((asset) => asset.id))).toContain("postgresql");
  });

  test("offer the icon of a service of a cloud in its owner's colors, each path in its own", () => {
    const sets = setsFor(OSI);
    const lambda = named(sets, "lonely-chart/aws").assets.find((each) => each.id === "aws-lambda");
    expect(lambda?.mark?.owner).toBe("Amazon Web Services");
    expect(lambda?.drawing.paths.map((path) => path.fill)).toEqual(expect.arrayContaining(["#ED7100", "#FFFFFF"]));
    expect(tileTitle("aws", lambda as NonNullable<typeof lambda>)).toBe("aws.aws-lambda, a trademark of Amazon Web Services");
    // A word finds a service in every cloud that has one.
    const found = searchAssets(sets, "functions").map((each) => each.set.name);
    expect(found).toEqual(expect.arrayContaining(["lonely-chart/azure", "lonely-chart/gcp"]));
    const python = named(sets, "lonely-chart/brands").assets.find((each) => each.id === "python");
    expect(new Set(python?.drawing.paths.map((path) => path.fill)).size).toBeGreaterThanOrEqual(2);
  });
});

describe("a placement", () => {
  test("goes to the free place nearest the middle, inside the view", () => {
    expect(freePlace([1920, 1080], [100, 120], [])).toEqual([910, 480]);
    // A box over the middle sends it a ring away, to the nearest side that is free.
    const middle = { x: 860, y: 440, width: 200, height: 200 };
    const [x, y] = freePlace([1920, 1080], [100, 120], [middle]);
    const clear = x + 100 + FREE_STEP <= middle.x || middle.x + middle.width + FREE_STEP <= x || y + 120 + FREE_STEP <= middle.y || middle.y + middle.height + FREE_STEP <= y;
    expect(clear).toBe(true);
    // A view filled to its edges keeps the middle.
    expect(freePlace([200, 200], [100, 120], [{ x: 0, y: 0, width: 200, height: 200 }])).toEqual([50, 40]);
  });

  test("keeps the proportions of the drawing in a box whose longer side is 120", () => {
    const server = named(setsFor(OSI), "lonely-chart/infrastructure").assets.find((each) => each.id === "server");
    if (!server) throw new Error("no server");
    expect(placedSize(server)).toEqual([101, PLACED_SIDE]);
  });

  test("adds the import to the list the document writes, the box in the middle of the view, and its reveal", () => {
    const sets = setsFor(OSI);
    const plan = compiler.compile(OSI).plan as Plan;
    const shapes = named(sets, "lonely-chart/shapes");
    const cylinder = shapes.assets.find((each) => each.id === "cylinder");
    if (!cylinder) throw new Error("no cylinder");
    const scene = { story: "main", scene: "seven-layers" };
    expect(viewOfScene(plan, "main", "seven-layers")).toBe("stack");
    const made = placement(plan, shapes, cylinder, null, { view: "stack", scene, importsWritten: true });
    if ("refused" in made) throw new Error(made.refused);
    const [width, height] = placedSize(cylinder);
    // The middle of the view is taken by the column of layers, so the box goes to the free place nearest it.
    const at = freePlace([1920, 1080], [width, height], plan.views.find((view) => view.id === "stack")?.appearances.flatMap((each) => {
      const place = each.properties["at"] as number[] | undefined;
      const extent = each.properties["size"] as number[] | undefined;
      return place && extent ? [{ x: place[0] ?? 0, y: place[1] ?? 0, width: extent[0] ?? 0, height: extent[1] ?? 0 }] : [];
    }) ?? []);
    expect(at).not.toEqual([Math.round((1920 - width) / 2), Math.round((1080 - height) / 2)]);
    expect(made.operations).toEqual([
      { op: "add", path: "imports", value: { source: "{assets: lonely-chart/shapes, version: 0.1.0}" } },
      { op: "add", path: "views/stack/appearances", value: { source: `{id: cylinder, asset: shapes.cylinder, at: [${at[0]}, ${at[1]}], size: [${width}, ${height}]}` } },
      { op: "add", path: "stories/main/scenes/seven-layers/actions", value: { source: "reveal: cylinder" } },
    ]);
    expect(made.done).toBe(`Placed Cylinder as cylinder at ${at[0]}, ${at[1]}, and imported lonely-chart/shapes.`);
    const { text, diagnostics } = applied(OSI, made.operations);
    expect(diagnostics.filter((each) => each.severity === "error")).toEqual([]);
    expect(text).toContain('    <import assets="lonely-chart/shapes" version="0.1.0"/>');
    // The plan draws it, and a second press places the next one beside it.
    const after = compiler.compile(text).plan as Plan;
    expect(after.assets?.map((each) => each.id)).toEqual(["shapes.cylinder"]);
    const again = placement(after, { ...shapes, imported: true }, cylinder, null, { view: "stack", scene, importsWritten: true });
    if ("refused" in again) throw new Error(again.refused);
    expect(again.name).toBe("cylinder-2");
    expect(again.operations).toHaveLength(2);
    expect(again.operations[0]).not.toMatchObject({ value: { source: expect.stringContaining(`at: [${at[0]}, ${at[1]}]`) } });
    // The patch of the placement carries the drawing, so a canvas that applies it draws the asset.
    compiler.open(OSI);
    const patch = compiler.apply({ operations: made.operations } as never).applied?.patch ?? [];
    expect(patch.map((change) => change.change)).toEqual(["plan"]);
    expect((patch[0] as unknown as { plan: Plan }).plan.assets?.map((each) => each.id)).toEqual(["shapes.cylinder"]);
  });

  test("writes the list imports when the document has none, and centers a drop on its point", () => {
    const sets = setsFor(BARE);
    const plan = compiler.compile(BARE).plan as Plan;
    const notes = named(sets, "lonely-chart/annotations");
    const check = notes.assets.find((each) => each.id === "check");
    if (!check) throw new Error("no check");
    const made = placement(plan, notes, check, [400, 300], { view: "board", scene: { story: "main", scene: "one" }, importsWritten: false });
    if ("refused" in made) throw new Error(made.refused);
    const [width, height] = placedSize(check);
    expect(made.operations[0]).toEqual({ op: "set", path: "imports", value: { source: "[{assets: lonely-chart/annotations, version: 0.1.0}]" } });
    expect(made.operations[1]).toMatchObject({ value: { source: expect.stringContaining(`at: [${Math.round(400 - width / 2)}, ${Math.round(300 - height / 2)}]`) } });
    const { diagnostics } = applied(BARE, made.operations);
    expect(diagnostics.filter((each) => each.severity === "error")).toEqual([]);
  });

  test("places a drawing on the blank template, whose lists are empty", () => {
    const blank = readFileSync(resolve(repository, "libraries/templates/blank/document.lcl.xml"), "utf8");
    const shapes = named(setsFor(blank), "lonely-chart/shapes");
    const cylinder = shapes.assets.find((each) => each.id === "cylinder");
    if (!cylinder) throw new Error("no cylinder");
    const made = placement(compiler.compile(blank).plan as Plan, shapes, cylinder, null, { view: "canvas", scene: { story: "main", scene: "first-scene" }, importsWritten: false });
    if ("refused" in made) throw new Error(made.refused);
    const { text, diagnostics } = applied(blank, made.operations);
    expect(diagnostics).toEqual([]);
    expect(text).toContain('          <actions>\n            <reveal target="cylinder"/>\n          </actions>\n');
  });

  test("writes the alias the document imports the set under", () => {
    const aliased = BARE.replace("views:", "imports:\n  - {assets: lonely-chart/shapes, version: 0.1.0, as: forms}\nviews:");
    const shapes = named(setsFor(aliased), "lonely-chart/shapes");
    expect(shapes).toMatchObject({ alias: "forms", imported: true });
    const plan = compiler.compile(aliased).plan as Plan;
    const diamond = shapes.assets.find((each) => each.id === "diamond");
    if (!diamond) throw new Error("no diamond");
    const made = placement(plan, shapes, diamond, null, { view: "board", scene: null, importsWritten: true });
    if ("refused" in made) throw new Error(made.refused);
    expect(made.operations).toHaveLength(1);
    expect(made.operations[0]).toMatchObject({ value: { source: expect.stringContaining("asset: forms.diamond") } });
  });

  test("is refused in a view that draws its parts from its source", () => {
    const sets = setsFor(OSI);
    const mermaid = { ...(compiler.compile(OSI).plan as Plan) };
    const views = mermaid.views.map((each) => (each.id === "stack" ? { ...each, kind: "mermaid" } : each));
    const shapes = named(sets, "lonely-chart/shapes");
    const made = placement({ ...mermaid, views } as Plan, shapes, shapes.assets[0] as never, null, { view: "stack", scene: null, importsWritten: true });
    expect(made).toEqual({ refused: "A view of kind mermaid draws its parts from its source. Place the asset in a canvas view." });
  });
});
