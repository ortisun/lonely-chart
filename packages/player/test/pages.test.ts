// The defenses of the pages served while developing, and of the build of the golden
// presentations (the threat model: the plans the player opens, the development server of the
// player, the build of a contributor's branch).
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { describe, expect, test } from "vitest";

import config from "../vite.config.ts";
import { diagramDocuments, goldenDocuments } from "../src/golden-stories.ts";

const player = resolve(import.meta.dirname, "..");

describe("the pages of the player", () => {
  test.each(["index.html", "play.html", "timelines.html"])("%s sets no base and sends no form", (page) => {
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(resolve(player, page), "utf8"))?.[1] ?? "";
    const directives = policy.split(";").map((directive) => directive.trim());
    expect(directives).toContain("base-uri 'none'");
    expect(directives).toContain("form-action 'none'");
  });

  test.each(["index.html", "play.html"])("%s draws the PNG of Export frame from a blob image", (page) => {
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(resolve(player, page), "utf8"))?.[1] ?? "";
    expect(policy).toContain("img-src 'self' data: blob:");
  });

  test("the development server answers no page of another origin", () => {
    expect(config.server?.cors).toBe(false);
  });
});

describe("the golden documents the pages compile", () => {
  test("a document.lcl that is a link is refused, and a folder that is a link is skipped", () => {
    const outside = mkdtempSync(join(tmpdir(), "lonely-chart-outside-"));
    writeFileSync(join(outside, "secret.lcl"), "lcl: 1.0\n");
    const repository = mkdtempSync(join(tmpdir(), "lonely-chart-repository-"));
    const golden = join(repository, "examples", "golden");
    mkdirSync(join(golden, "plain"), { recursive: true });
    writeFileSync(join(golden, "plain", "document.lcl"), "lcl: 1.0\n");
    symlinkSync(outside, join(golden, "folder-link"));
    expect(goldenDocuments(repository)).toEqual([join(golden, "plain", "document.lcl")]);
    mkdirSync(join(golden, "linked"));
    symlinkSync(join(outside, "secret.lcl"), join(golden, "linked", "document.lcl"));
    expect(() => goldenDocuments(repository)).toThrow(/linked[/\\]document\.lcl is not a regular file/);
  });

  test("a folder's document in XML is found before one in YAML, and the repository's goldens are in XML", () => {
    const repository = mkdtempSync(join(tmpdir(), "lonely-chart-repository-"));
    const golden = join(repository, "examples", "golden");
    mkdirSync(join(golden, "both"), { recursive: true });
    mkdirSync(join(golden, "yaml"));
    writeFileSync(join(golden, "both", "document.lcl.xml"), "<lcl/>\n");
    writeFileSync(join(golden, "both", "document.lcl"), "lcl: 1.0\n");
    writeFileSync(join(golden, "yaml", "document.lcl"), "lcl: 1.0\n");
    expect(goldenDocuments(repository)).toEqual([join(golden, "both", "document.lcl.xml"), join(golden, "yaml", "document.lcl")]);
    const ours = goldenDocuments(resolve(player, "../.."));
    expect(ours.map((document) => document.split(/[\\/]/).slice(-2).join("/"))).toEqual([
      "kubernetes-internals/document.lcl.xml",
      "osi-model/document.lcl.xml",
      "refund-journey/document.lcl.xml",
    ]);
  });

  test("the references of the diagram gallery follow the same rule", () => {
    const outside = mkdtempSync(join(tmpdir(), "lonely-chart-outside-"));
    writeFileSync(join(outside, "secret.lcl"), "lcl: 1.0\n");
    const repository = mkdtempSync(join(tmpdir(), "lonely-chart-repository-"));
    const gallery = join(repository, "libraries", "diagrams");
    mkdirSync(join(gallery, "flowchart"), { recursive: true });
    writeFileSync(join(gallery, "flowchart", "document.lcl"), "lcl: 1.0\n");
    mkdirSync(join(gallery, "notes"));
    symlinkSync(outside, join(gallery, "folder-link"));
    expect(diagramDocuments(repository)).toEqual([join(gallery, "flowchart", "document.lcl")]);
    mkdirSync(join(gallery, "linked"));
    symlinkSync(join(outside, "secret.lcl"), join(gallery, "linked", "document.lcl"));
    expect(() => diagramDocuments(repository)).toThrow(/linked[/\\]document\.lcl is not a regular file/);
  });

  test("the gallery of the repository holds its six references", () => {
    const repository = resolve(player, "../..");
    expect(diagramDocuments(repository).map((document) => document.split(/[\\/]/).at(-2))).toEqual(["block-diagram", "bpmn", "drawio", "excalidraw", "flowchart", "sequence"]);
  });
});
