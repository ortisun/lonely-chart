// Before the tests, compile the documents they play with the command line of this
// repository, so that the tests read the plan and the offline file it writes today.
import { execFileSync } from "node:child_process";
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import type { TestProject } from "vitest/node";

const repository = resolve(import.meta.dirname, "../../..");

/** The documents the tests play, by the name a test asks for. */
const DOCUMENTS: Record<string, string> = {
  "osi-model": "examples/golden/osi-model/document.lcl.xml",
  "kubernetes-internals": "examples/golden/kubernetes-internals/document.lcl.xml",
  "refund-journey": "examples/golden/refund-journey/document.lcl.xml",
  "morph-between-views": "tests/fixtures/valid/05-morph-between-views/document.lcl.xml",
  "checkpoints-and-choices": "tests/fixtures/valid/09-checkpoints-and-choices/document.lcl.xml",
  "expressions-and-signals": "tests/fixtures/valid/10-expressions-and-signals/document.lcl.xml",
  "groups-and-pan": "tests/fixtures/valid/35-groups-and-pan/document.lcl.xml",
  "scene-title": "tests/fixtures/valid/44-scene-title/document.lcl.xml",
  "automatic-layout": "tests/fixtures/valid/55-automatic-layout/document.lcl.xml",
  evidence: "tests/fixtures/valid/96-evidence/document.lcl.xml",
  "asset-on-a-canvas": "tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml",
  "product-mark": "tests/fixtures/valid/100-product-mark/document.lcl.xml",
  "name-badges": "tests/fixtures/valid/103-name-badges/document.lcl.xml",
  "product-logos": "tests/fixtures/valid/108-product-logos/document.lcl.xml",
  "cloud-icons": "tests/fixtures/valid/116-cloud-icons/document.lcl.xml",
  "diamond-and-a-line-drawn-by-hand": "tests/fixtures/valid/141-diamond-and-a-line-drawn-by-hand/document.lcl.xml",
  "drawio-routes": "tests/fixtures/valid/121-drawio-pages-containers-and-routes/document.lcl.xml",
  "excalidraw-view": "tests/fixtures/valid/126-excalidraw-view/document.lcl.xml",
  "bpmn-view": "tests/fixtures/valid/130-bpmn-view/document.lcl.xml",
  hooks: "tests/fixtures/valid/134-hooks-open-a-view-and-dive/document.lcl.xml",
  "image-hooks": "tests/fixtures/valid/137-hook-opens-an-image/document.lcl.xml",
  "drill-downs": "tests/fixtures/valid/139-bpmn-subprocess-dives-by-itself/document.lcl.xml",
  "connectors-bent-fixed-and-routed-around": "tests/fixtures/valid/143-connectors-bent-fixed-and-routed-around/document.lcl.xml",
  "containers-lanes-and-a-lock": "tests/fixtures/valid/147-containers-lanes-and-a-lock/document.lcl.xml",
};

declare module "vitest" {
  export interface ProvidedContext {
    plans: Record<string, string>;
    /** The path of the offline file of each document, as `build --html` writes it. */
    pages: Record<string, string>;
  }
}

export default function setup(project: TestProject): void {
  const folder = mkdtempSync(join(tmpdir(), "lonely-chart-plans-"));
  const plans: Record<string, string> = {};
  const pages: Record<string, string> = {};
  for (const [name, document] of Object.entries(DOCUMENTS)) {
    const target = join(folder, name);
    mkdirSync(target);
    // The document and the files its views name, such as a Mermaid file, never a link.
    cpSync(dirname(join(repository, document)), target, {
      recursive: true,
      filter: (source) => !lstatSync(source).isSymbolicLink() && !source.endsWith(".plan.json"),
    });
    execFileSync("cargo", ["run", "-q", "-p", "lonely-chart", "--", "build", "--html", target], {
      cwd: repository,
      stdio: ["ignore", "ignore", "inherit"],
    });
    plans[name] = readFileSync(join(target, "document.plan.json"), "utf8");
    pages[name] = join(target, "document.html");
  }
  project.provide("plans", plans);
  project.provide("pages", pages);
}
