import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, inject, test } from "vitest";
import { type Compiler, createCompiler } from "@lonely-chart/compiler";
import { folderSets } from "@lonely-chart/compiler/folder";
import type { CompilerSession } from "@lonely-chart/editor";

import { TEMPLATES, TEMPLATES_VERSION, TITLE_MAX, freeFileName, madeFrom, nameOf, nextFileName, titleProblem } from "../src/templates.ts";

const repository = resolve(import.meta.dirname, "../../..");
let compiler: Compiler;
let session: CompilerSession;

beforeAll(async () => {
  compiler = await createCompiler(readFileSync(inject("compilerModule")), { sets: folderSets() });
  session = {
    open: async (source) => compiler.open(source),
    apply: async (transaction) => compiler.apply(transaction),
    locate: async (path) => compiler.locate(path),
    pathAt: async (index) => compiler.pathAt(index),
    describe: async (path) => compiler.describe(path),
    assetSets: async () => compiler.assetSets(),
    assetCatalog: async () => compiler.assetCatalog(),
    assetDrawings: async (name, ids) => compiler.assetDrawings(name, ids),
    assetImports: async () => compiler.assetImports(),
  };
});

describe("the templates", () => {
  test("are the blank one and the three of decision 22, in the order of the home page", () => {
    expect(TEMPLATES.map((template) => template.id)).toEqual(["blank", "an-order-on-the-web", "parts-of-a-whole", "a-process-with-a-decision"]);
    expect(TEMPLATES_VERSION).toBe("0.1.0");
  });

  test("each carries the text of its document in the library, written in XML", () => {
    for (const template of TEMPLATES) {
      expect(template.text).toBe(readFileSync(resolve(repository, `libraries/templates/${template.id}/document.lcl.xml`), "utf8"));
    }
  });

  test("each compiles with no problem, with the scenes, the title and the picture its manifest says", () => {
    for (const template of TEMPLATES) {
      const { diagnostics, plan } = compiler.compile(template.text);
      expect(diagnostics, template.id).toEqual([]);
      expect(plan?.document.title).toBe(template.title);
      const scenes = plan?.stories.flatMap((story) => story.scenes) ?? [];
      expect(scenes.length, template.id).toBe(template.scenes);
      expect(scenes.map((scene) => scene.id), template.id).toContain(template.picture);
    }
  });

  test("a process with a decision offers a choice whose ways come back to one scene", () => {
    const template = TEMPLATES.find((each) => each.id === "a-process-with-a-decision");
    const scenes = compiler.compile(template?.text ?? "").plan?.stories[0]?.scenes ?? [];
    expect(scenes[0]?.choices?.map((choice) => choice.scene)).toEqual(["solved-at-once", "to-an-expert"]);
    expect(scenes.filter((scene) => scene.next?.includes("the-end")).map((scene) => scene.id)).toEqual(["solved-at-once", "to-an-expert"]);
  });
});

describe("a title", () => {
  test("is needed, and has at most 120 characters", () => {
    expect(titleProblem("")).toBe("A story needs a title.");
    expect(titleProblem("   ")).toBe("A story needs a title.");
    expect(titleProblem("x".repeat(TITLE_MAX))).toBeNull();
    expect(titleProblem("x".repeat(TITLE_MAX + 1))).toBe("A title has at most 120 characters.");
  });

  test("gives a name of plain letters, digits and hyphens that starts with a letter", () => {
    expect(nameOf("Payments")).toBe("payments");
    expect(nameOf("Café: how an order travels!")).toBe("cafe-how-an-order-travels");
    expect(nameOf("  .hidden story ")).toBe("hidden-story");
    expect(nameOf("2026 plan")).toBe("story-2026-plan");
    expect(nameOf("Ωμέγα")).toBe("story");
    expect(nameOf("../../etc/passwd")).toBe("etc-passwd");
    const long = nameOf("a very long title that goes on and on about the parts of the payment platform");
    expect(long.length).toBeLessThanOrEqual(60);
    expect(long).toBe("a-very-long-title-that-goes-on-and-on-about-the-parts-of-the");
  });

  test("gives the first file name the folder does not have, and the next one after a refusal", () => {
    expect(freeFileName("Payments", [])).toBe("payments.lcl.xml");
    expect(freeFileName("Payments", ["payments.lcl.xml", "payments-2.lcl", "drafts/payments-3.lcl.xml"])).toBe("payments-3.lcl.xml");
    expect(nextFileName("payments.lcl.xml")).toBe("payments-2.lcl.xml");
    expect(nextFileName("payments-9.lcl.xml")).toBe("payments-10.lcl.xml");
    // A document of YAML keeps its spelling.
    expect(nextFileName("payments.lcl")).toBe("payments-2.lcl");
  });
});

describe("a new document", () => {
  test("is the template with the title as the document's title, its identifier and the story's title", async () => {
    const template = TEMPLATES[1];
    if (!template) throw new Error("no template");
    const made = await madeFrom(session, template, "  How a café takes an order ");
    if (!("text" in made)) throw new Error(made.refused);
    const { diagnostics, plan } = compiler.compile(made.text);
    expect(diagnostics).toEqual([]);
    expect(plan?.document).toMatchObject({ id: "how-a-cafe-takes-an-order", title: "How a café takes an order" });
    expect(plan?.stories[0]?.title).toBe("How a café takes an order");
    // The rest of the template, its comments included, is as it was.
    expect(made.text).toContain("<!-- A template of lonely-chart: a flow from left to right.");
    expect(made.text.replace(/How a café takes an order/g, "An order on the web").replace("how-a-cafe-takes-an-order", "an-order-on-the-web")).toBe(template.text);
  });

  test("keeps a title that XML must escape", async () => {
    const blank = TEMPLATES[0];
    if (!blank) throw new Error("no template");
    const made = await madeFrom(session, blank, "Yes: a title, with commas # and a hash, <tags> & \"quotes\"");
    if (!("text" in made)) throw new Error(made.refused);
    const { diagnostics, plan } = compiler.compile(made.text);
    expect(diagnostics).toEqual([]);
    expect(plan?.document.title).toBe("Yes: a title, with commas # and a hash, <tags> & \"quotes\"");
    expect(made.text).toContain("&lt;tags> &amp; &quot;quotes&quot;");
    expect(plan?.document.id).toBe("yes-a-title-with-commas-and-a-hash-tags-quotes");
  });

  test("is refused without a title", async () => {
    const blank = TEMPLATES[0];
    if (!blank) throw new Error("no template");
    expect(await madeFrom(session, blank, " ")).toEqual({ refused: "A story needs a title." });
  });
});
