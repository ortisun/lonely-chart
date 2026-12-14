// The asset sets reach the compiler in WebAssembly as bundles (decision record 42): the module
// knows each set by its name and version, and a page gives it the drawings of the sets a
// document imports. Each test makes its own compiler, so no set given in one is seen in another.
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, inject, test } from "vitest";

import { createCompiler, joinRefresh, setFile, waitsForSets } from "../src/index.ts";
import { SETS_FOLDER, bundleOf, folderSets, versionOf } from "../src/folder.ts";

const module = () => readFileSync(inject("compilerModule"));

const IMPORTS = "lcl: 1.0\ndocument:\n  id: shop\n  title: A shop\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\n";
const PLACED = `${IMPORTS}model:\n  entities:\n    - {id: db, title: Orders}\nviews:\n  - id: canvas\n    kind: canvas\n    size: [400, 300]\n    appearances:\n      - {entity: db, asset: shapes.cylinder, at: [40, 40], size: [80, 100]}\n`;

describe("a compiler given no set", () => {
  test("knows every set by name and version, and holds none of their drawings", async () => {
    const compiler = await createCompiler(module());
    compiler.open(IMPORTS);
    const sets = compiler.assetSets().sets;
    expect(sets.map((set) => set.name)).toEqual([
      "lonely-chart/annotations",
      "lonely-chart/aws",
      "lonely-chart/azure",
      "lonely-chart/badges",
      "lonely-chart/brands",
      "lonely-chart/gcp",
      "lonely-chart/icons",
      "lonely-chart/infrastructure",
      "lonely-chart/logos",
      "lonely-chart/messaging",
      "lonely-chart/shapes",
    ]);
    expect(sets.every((set) => !set.loaded && set.assets.length === 0)).toBe(true);
    expect(compiler.missingSets()).toHaveLength(11);
    expect(compiler.missingSets(IMPORTS)).toEqual(["lonely-chart/shapes"]);
  });

  test("says once that the set has not arrived, and checks no asset under its alias", async () => {
    const compiler = await createCompiler(module());
    const { diagnostics, plan } = compiler.compile(PLACED);
    expect(diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["LCL-R063"]);
    expect(diagnostics[0]?.message).toContain("`lonely-chart/shapes`");
    expect(waitsForSets(diagnostics)).toBe(true);
    expect(plan).toBeNull();
  });

  test("compiles the document once the bundle is given, as the native compiler does", async () => {
    const compiler = await createCompiler(module());
    const bundle = bundleOf("lonely-chart/shapes") as string;
    expect(compiler.provideSet(bundle)).toEqual({ provided: "lonely-chart/shapes", refused: null });
    expect(compiler.provideSet(bundle)).toEqual({ provided: "lonely-chart/shapes", refused: null });
    expect(compiler.compile(PLACED).diagnostics).toEqual([]);
    expect(compiler.missingSets(PLACED)).toEqual([]);
  });

  test("refuses a bundle of another version, and a text that is not a bundle", async () => {
    const compiler = await createCompiler(module());
    const other = JSON.stringify({ ...JSON.parse(bundleOf("lonely-chart/shapes") as string), version: "9.0.0" });
    expect(compiler.provideSet(other).refused).toBe("The bundle holds `lonely-chart/shapes` 9.0.0, and the compiler knows it at version 0.1.0.");
    expect(compiler.provideSet("<html>").refused).toMatch(/^The asset set is not in the form of a bundle/);
    expect(compiler.missingSets(IMPORTS)).toEqual(["lonely-chart/shapes"]);
  });
});

describe("a compiler given a source of sets", () => {
  test("takes the sets a document imports before it compiles or opens it, and no other", async () => {
    const asked: string[] = [];
    const sets = folderSets();
    const compiler = await createCompiler(module(), {
      sets: (name) => {
        asked.push(name);
        return sets(name);
      },
    });
    expect(compiler.open(PLACED).diagnostics).toEqual([]);
    expect(asked).toEqual(["lonely-chart/shapes"]);
    const offered = compiler.assetSets().sets;
    expect(offered.every((set) => set.loaded)).toBe(true);
    expect(offered.find((set) => set.name === "lonely-chart/shapes")?.imported).toBe(true);
  });

  test("gives a drawer the catalog without paths, the drawings it asks for, and the imports after each edit", async () => {
    const compiler = await createCompiler(module(), { sets: folderSets() });
    compiler.open("lcl: 1.0\ndocument:\n  id: shop\n  title: A shop\n");
    const catalog = compiler.assetCatalog().sets;
    const shapes = catalog.find((set) => set.name === "lonely-chart/shapes");
    const cylinder = shapes?.assets.find((asset) => asset.id === "cylinder");
    // The catalog keeps what a placement needs, the frame of the drawing, and leaves its paths out.
    expect(cylinder?.drawing.paths).toEqual([]);
    expect(cylinder?.drawing.view_box).toHaveLength(4);
    expect(catalog.every((set) => set.loaded)).toBe(true);
    expect(JSON.stringify(catalog).length).toBeLessThan(JSON.stringify(compiler.assetSets().sets).length / 5);
    const asked = compiler.assetDrawings("lonely-chart/shapes", ["cylinder", "no-such-drawing"]);
    expect(Object.keys(asked.drawings)).toEqual(["cylinder"]);
    expect(asked.drawings["cylinder"]?.paths.length).toBeGreaterThan(0);
    expect(compiler.assetImports().sets.find((set) => set.name === "lonely-chart/shapes")).toEqual({ name: "lonely-chart/shapes", alias: "shapes", imported: false });
    // An edit that imports the set is seen by the next answer, though the sets are read once.
    compiler.apply({ operations: [{ op: "set", path: "imports", value: { source: "[{assets: lonely-chart/shapes, version: 0.1.0, as: forms}]" } }] });
    expect(compiler.assetImports().sets.find((set) => set.name === "lonely-chart/shapes")).toEqual({ name: "lonely-chart/shapes", alias: "forms", imported: true });
    expect(compiler.assetCatalog().sets.find((set) => set.name === "lonely-chart/shapes")).toMatchObject({ alias: "forms", imported: true });
    expect(compiler.assetSets().sets.find((set) => set.name === "lonely-chart/shapes")).toMatchObject({ alias: "forms", imported: true });
  });

  test("compiles a transaction that imports a set again once the set is taken", async () => {
    const compiler = await createCompiler(module(), { sets: folderSets() });
    compiler.open("lcl: 1.0\ndocument:\n  id: shop\n  title: A shop\n");
    const answer = compiler.apply({
      operations: [{ op: "set", path: "imports", value: { source: "[{assets: lonely-chart/messaging, version: 0.1.0}]" } }],
    });
    expect(answer.refused).toBeNull();
    expect(answer.applied?.diagnostics).toEqual([]);
    expect(answer.applied?.splices.length).toBeGreaterThan(0);
    expect(answer.applied?.inverse.operations.length).toBeGreaterThan(0);
  });

  test("leaves a set the source does not have missing, and says so", async () => {
    const compiler = await createCompiler(module(), { sets: () => undefined });
    expect(compiler.compile(PLACED).diagnostics.map((diagnostic) => diagnostic.code)).toEqual(["LCL-R063"]);
    expect(compiler.missingSets(PLACED)).toEqual(["lonely-chart/shapes"]);
  });
});

describe("the helpers of the sets", () => {
  test("name the file of a set and join a refresh to the transaction before it", async () => {
    expect(setFile("lonely-chart/icons")).toBe("icons.json");
    const compiler = await createCompiler(module());
    compiler.open(PLACED);
    compiler.provideSet(bundleOf("lonely-chart/shapes") as string);
    const refreshed = compiler.refresh();
    expect(refreshed.applied?.diagnostics).toEqual([]);
    expect(refreshed.applied?.splices).toEqual([]);
    expect(refreshed.applied?.inverse.operations).toEqual([]);
    expect(refreshed.applied?.patch?.[0]?.change).toBe("plan");
    const first = { applied: { splices: [], inverse: { operations: [] }, diagnostics: [], patch: null }, refused: null };
    expect(joinRefresh(first, refreshed).applied?.patch).toEqual(refreshed.applied?.patch);
  });
});

describe("the manifest of a set in its folder", () => {
  test("is read in XML, and in the YAML of a set written before decision record 45", async () => {
    const shapes = JSON.parse(bundleOf("lonely-chart/shapes") as string) as { manifest: string; version: string };
    expect(shapes.manifest).toContain('<manifest xmlns="https://github.com/ortisun/lonely-chart/asset-manifest/1.0"');
    expect(shapes.version).toBe("0.1.0");
    expect(versionOf("set: lonely-chart/shapes\nversion: 0.2.0\n")).toBe("0.2.0");
    expect(versionOf('<!-- version="9.9.9" -->\n<manifest set="lonely-chart/shapes" version=\'0.3.0\'/>')).toBe("0.3.0");
    // A folder whose manifest is YAML gives a bundle the module reads as it reads one of XML.
    const root = mkdtempSync(join(tmpdir(), "sets-"));
    try {
      cpSync(join(SETS_FOLDER, "shapes"), join(root, "shapes"), { recursive: true });
      const entries = [...shapes.manifest.matchAll(/<asset id="([^"]+)" file="([^"]+)" title="([^"]+)" tags="([^"]+)"/g)];
      const yaml = `set: lonely-chart/shapes\nversion: 0.1.0\nlicense: CC0-1.0\nassets:\n${entries.map(([, id, file, title, tags]) => `  - id: ${id}\n    file: ${file}\n    title: ${title}\n    tags: [${(tags ?? "").split(" ").join(", ")}]\n`).join("")}`;
      renameSync(join(root, "shapes", "manifest.xml"), join(root, "shapes", "manifest.yaml"));
      writeFileSync(join(root, "shapes", "manifest.yaml"), yaml);
      const compiler = await createCompiler(module(), { sets: folderSets(root) });
      compiler.open(PLACED);
      expect(compiler.provideSet(bundleOf("lonely-chart/shapes", root) as string)).toEqual({ provided: "lonely-chart/shapes", refused: null });
      expect(compiler.compile(PLACED).diagnostics).toEqual([]);
      // Both spellings in one folder are refused: the two may say different things.
      writeFileSync(join(root, "shapes", "manifest.xml"), shapes.manifest);
      expect(() => bundleOf("lonely-chart/shapes", root)).toThrow(/in both spellings/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
