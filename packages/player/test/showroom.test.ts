// @vitest-environment jsdom
// The showroom shows every capability. These tests hold the owner's rule that it follows every
// creation and correction: a name of the engine that no specimen shows is refused, each
// specimen plays as a timeline of the gallery must, and the golden presentations and the
// assets are all there.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { beforeAll, describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { createRenderer, themeFromTokens } from "@lonely-chart/renderer-svg";
import * as runtime from "@lonely-chart/visual-runtime";
import { COLOR_WORDS, PlanIndex, type RecordOptions, type Timeline, record } from "@lonely-chart/visual-runtime";
import { createMathJaxRenderer } from "@lonely-chart/visual-runtime/mathjax";

import darkTokens from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import lightTokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { GALLERY } from "../src/gallery/index.ts";
import { AREAS, ASSETS, BADGES, SPECIMENS, badgesOf, colorsOf, marksOf } from "../src/showroom/index.ts";
import { showroomFile } from "../src/showroom/file.ts";
import { shownComponents } from "../src/showroom/components.ts";
import { handTour, hasDive } from "../src/showroom/hooks.ts";
import { assetDocuments, bindingDocuments, hookDocuments, layoutDocuments, picturesOf, repositoryDocuments } from "../src/golden-stories.ts";
import { ASSET_FIXTURES, BINDING_FIXTURES, HOOK_FIXTURES, LAYOUT_FIXTURES, REPOSITORY_DOCUMENTS, didacticFindings, didacticLines, storyFeatures } from "../src/showroom/stories.ts";
import { dimmedLabel, swatches } from "../src/showroom/swatches.ts";

const repository = `${resolve(import.meta.dirname, "../../..")}/`;
const specimensFolder = `${repository}packages/player/src/showroom/specimens/`;

/**
 * The names of the engine that need no specimen of their own, each with its reason. A name
 * enters this list only when it draws nothing by itself or is drawn by every specimen.
 */
export const EXEMPT: Readonly<Record<string, string>> = {
  Animation: "the base of every animation: every specimen plays one",
  toAnimation: "turns an `animate` builder into an animation: every specimen that writes `.animate` uses it",
  Mobject: "the base of every object: every specimen draws one",
  VMobject: "the base of every object made of paths: every specimen draws one",
  ThreeDVMobject: "the base of the solids, each of which has a specimen",
  TexGlyph: "a glyph of a formula: every TeX specimen draws them",
  TexPart: "a part of a formula: every TeX specimen draws them",
  TransformMatching: "the animation behind transformMatchingShapes, transformMatchingStrings and transformMatchingTex",
  ArrowTip: "the tip behind the tip functions, each of which has a specimen",
  boundaryPoint: "computes a point; draws nothing",
  pointOf: "computes a point; draws nothing",
  formatNumber: "writes a number as characters; DecimalNumber draws it",
  decimalPlacesOf: "computes a count of decimal places; draws nothing",
  smoothPath: "computes the points of a curve; the function graphs draw it",
  seededRandom: "a source of numbers; draws nothing",
  computeLayout: "computes the positions of vertices; Graph draws them",
  imageAddress: "checks an address; ImageMobject draws the image",
  braceOutline: "computes the points of a brace; Brace draws it",
  bracketOutline: "computes the points of a bracket; Matrix draws it",
  shapeKey: "computes the key that matches shapes; transformMatchingShapes uses it",
  placeTipPoints: "computes the points of a tip; the arrows draw it",
  unitTipPoints: "computes the points of a tip; the arrows draw it",
};

/** The value exports of the objects, the animations and the camera moves, read from the index of the engine. */
function namesToShow(): string[] {
  const index = readFileSync(`${repository}packages/visual-runtime/src/index.ts`, "utf8");
  const names: string[] = [];
  for (const [, body, path] of index.matchAll(/export\s*\{([^}]*)\}\s*from\s*"\.\/([^"]+)"/g)) {
    if (!(path?.startsWith("mobject/") || path?.startsWith("animation/") || path === "timeline/solid.ts")) continue;
    for (const raw of (body ?? "").split(",")) {
      const name = raw.trim();
      if (name === "" || name.startsWith("type ") || /^[A-Z][A-Z0-9_]+$/.test(name)) continue;
      names.push(name);
    }
  }
  return names;
}

/** The other spelling of a name that has a class and a function, such as `Create` and `create`. */
const twin = (name: string): string => (name[0] === name[0]?.toUpperCase() ? name[0]?.toLowerCase() : name[0]?.toUpperCase()) + name.slice(1);

/** The source of the file that defines a specimen, without its import lines. */
const sources = new Map(readdirSync(specimensFolder).map((file) => [file, readFileSync(`${specimensFolder}${file}`, "utf8")]));
function bodyOf(id: string): string {
  for (const source of sources.values()) {
    if (source.includes(`id: "${id}"`)) return source.replace(/^import[\s\S]*?;$/gm, "");
  }
  throw new Error(`no file defines the specimen ${id}`);
}

const themes = { light: themeFromTokens(lightTokens), dark: themeFromTokens(darkTokens) };
let texOptions: RecordOptions = {};
beforeAll(async () => {
  texOptions = { tex: await createMathJaxRenderer() };
});
const recorded = new Map<string, Timeline>();
function timelineOf(id: string): Timeline {
  const specimen = SPECIMENS.find((candidate) => candidate.id === id);
  if (!specimen) throw new Error(`no specimen ${id}`);
  let timeline = recorded.get(id);
  if (!timeline) {
    timeline = record(specimen.construct, specimen.tex ? texOptions : {});
    recorded.set(id, timeline);
  }
  return timeline;
}
const times = (timeline: Timeline): number[] => [...timeline.steps.flatMap((step) => [step.startMs, step.startMs + step.durationMs / 2]), timeline.durationMs];

describe("the showroom", () => {
  test("shows every object, animation and camera move of the engine, or says why not", () => {
    const shown = new Set(SPECIMENS.flatMap((specimen) => specimen.shows));
    const missing = namesToShow().filter((name) => !(name in EXEMPT) && !shown.has(name) && !shown.has(twin(name)));
    expect(missing, "add a specimen that shows each of these names, or give the reason it needs none in EXEMPT").toEqual([]);
  });

  test("exempts only names the engine has", () => {
    const names = new Set(namesToShow());
    expect(Object.keys(EXEMPT).filter((name) => !names.has(name))).toEqual([]);
  });

  test("names each timeline once, across the gallery and the specimens", () => {
    const ids = [...GALLERY, ...SPECIMENS].map((entry) => entry.id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  test("puts every specimen in an area, and every area has a specimen", () => {
    const areas = new Set(AREAS.map((area) => area.id));
    expect(SPECIMENS.filter((specimen) => !areas.has(specimen.area)).map((specimen) => specimen.id)).toEqual([]);
    expect(AREAS.filter((area) => !SPECIMENS.some((specimen) => specimen.area === area.id)).map((area) => area.id)).toEqual([]);
  });

  test("records the example of the guide, Browse the showroom", () => {
    const { Star, YELLOW, create } = runtime;
    const five = new Star(5, { color: YELLOW, fillOpacity: 0.4 }).shift([-2, 0, 0]);
    const timeline = record((stage) => {
      stage.nextSection("Draw");
      stage.play(create(five), { caption: "A star of five points is drawn." });
    });
    expect(timeline.durationMs).toBe(1000);
    expect(timeline.captionAt(500)).toBe("A star of five points is drawn.");
    expect(timeline.frameAt(1000).marks.length).toBe(1);
  });

  test("has every SVG file of the asset sets", () => {
    const sets = readdirSync(`${repository}libraries/assets`, { withFileTypes: true }).filter((entry) => entry.isDirectory());
    const files = sets.flatMap((set) => readdirSync(`${repository}libraries/assets/${set.name}`).filter((file) => file.endsWith(".svg")).map((file) => `${set.name}/${file.replace(/\.svg$/, "")}`));
    expect(ASSETS.map((asset) => `${asset.set}/${asset.id}`)).toEqual(files.sort());
  });

  test("has every badge of the set of badges, each with its color or none", () => {
    const manifest = readFileSync(`${repository}libraries/assets/badges/manifest.xml`, "utf8");
    expect(BADGES).toHaveLength(manifest.split("\n").filter((line) => line.startsWith("  <badge ")).length);
    expect(BADGES.find((badge) => badge.id === "postgresql")).toEqual({ id: "postgresql", name: "PostgreSQL", color: "#4169E1" });
    expect(BADGES.find((badge) => badge.id === "aws")).toEqual({ id: "aws", name: "AWS" });
    // A name with a quote or a backslash is read back as written.
    expect(badgesOf('kind: badges\nassets:\n  - {id: "a", title: "Say \\"hi\\" \\\\ bye", color: "#000000", tags: [x, y]}\n')).toEqual([{ id: "a", name: 'Say "hi" \\ bye', color: "#000000" }]);
    expect(() => badgesOf("kind: badges\nassets:\n  - {id: a}\n")).toThrow(/not written in the form/);
    // In XML, the five entities and the references of a character are read back.
    expect(badgesOf('<manifest>\n  <!-- <badge id="gone" title="Gone"/> -->\n  <badge id="a" title="Say &quot;hi&quot; &amp; &#x2192;" color="#000000" tags="x y"/>\n</manifest>\n')).toEqual([{ id: "a", name: 'Say "hi" & \u2192', color: "#000000" }]);
    expect(() => badgesOf('<manifest><badge id="a" color="#000"/></manifest>')).toThrow(/gives no id or name/);
  });

  test("shows a drawing that keeps its colors in every color of its file, and none in the mark's", () => {
    const lambda = ASSETS.find((asset) => asset.set === "aws" && asset.id === "aws-lambda");
    expect(lambda?.mark).toEqual({ owner: "Amazon Web Services", color: "#ED7100" });
    expect(lambda?.colors).toEqual(["#ED7100", "#FFFFFF"]);
    const python = ASSETS.find((asset) => asset.set === "brands" && asset.id === "python");
    expect(python?.colors?.length).toBeGreaterThanOrEqual(2);
    // A logo of one color has no colors of its own: it is drawn in its mark's.
    expect(ASSETS.find((asset) => asset.set === "logos" && asset.id === "postgresql")?.colors).toBeUndefined();
    expect(colorsOf('<svg><path fill="#ed7100" d="M0 0"/><path fill="#FFFFFF" stroke="#ED7100" d="M1 1"/></svg>')).toEqual(["#ED7100", "#FFFFFF"]);
  });

  test("shows a product mark in its owner's color, and a concept in the theme's", () => {
    const kafka = ASSETS.find((asset) => asset.set === "messaging" && asset.id === "kafka");
    expect(kafka?.mark).toEqual({ owner: "The Apache Software Foundation", color: "#231F20" });
    expect(decodeURIComponent(kafka?.url ?? "")).toContain('fill="#231F20"');
    // A logo of lonely-chart/logos is written on one line and records no owner.
    const postgres = ASSETS.find((asset) => asset.set === "logos" && asset.id === "postgresql");
    expect(postgres?.mark).toEqual({ color: "#4169E1" });
    expect(decodeURIComponent(postgres?.url ?? "")).toContain('fill="#4169E1"');
    expect(marksOf('assets:\n  - {id: "a", file: "a.svg", title: "A", trademark: true, color: "#000000", owner: "Say \\"hi\\""}\n').get("a.svg")).toEqual({ owner: 'Say \\"hi\\"', color: "#000000" });
    expect(() => marksOf('assets:\n  - {id: "a", file: "a.svg", trademark: true}\n')).toThrow(/gives no file or color/);
    // In XML a mark is the `<mark>` of an `<asset>`, or a `<logo>`, which records no owner.
    const xml = '<manifest>\n  <asset id="k" file="k.svg" title="K">\n    <mark owner="Say &quot;hi&quot;" color="#231F20"/>\n  </asset>\n  <asset id="t" file="t.svg"/>\n  <logo id="g" file="g.svg" color="#00ADD8"/>\n</manifest>\n';
    expect([...marksOf(xml)]).toEqual([["k.svg", { owner: 'Say "hi"', color: "#231F20" }], ["g.svg", { color: "#00ADD8" }]]);
    expect(() => marksOf('<manifest><logo id="g" file="g.svg" color="#00add8"/></manifest>')).toThrow(/gives no file or color/);
    const topic = ASSETS.find((asset) => asset.set === "messaging" && asset.id === "topic");
    expect(topic?.mark).toBeUndefined();
    expect(decodeURIComponent(topic?.url ?? "")).toContain("currentColor");
  });

  test("refuses a product mark its manifest gives no color for", () => {
    const entry = "assets:\n  - id: kafka\n    file: kafka.svg\n    trademark: true\n    owner: The ASF\n";
    expect(() => marksOf(entry)).toThrow(/gives no file or color/);
    expect(() => marksOf(`${entry}    color: '#231F20'\n`)).toThrow(/gives no file or color/);
    expect(marksOf(`${entry}    color: "#231F20"\n`.replaceAll("\n", "\r\n")).get("kafka.svg")).toEqual({ owner: "The ASF", color: "#231F20" });
  });

  describe.each(SPECIMENS.map((specimen) => [specimen.id] as const))("%s", (id) => {
    const specimen = SPECIMENS.find((candidate) => candidate.id === id) as (typeof SPECIMENS)[number];

    test("has words that describe it, and names of the engine that its program uses", () => {
      expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(specimen.title.length).toBeGreaterThan(3);
      expect(specimen.description.length).toBeGreaterThan(20);
      expect(specimen.shows.length).toBeGreaterThan(0);
      const body = bodyOf(id);
      for (const name of specimen.shows) {
        expect(name in runtime, `${name} is not a name of the engine`).toBe(true);
        expect(new RegExp(`\\b${name}\\b`).test(body), `${id} says it shows ${name}, which its file does not use`).toBe(true);
      }
    });

    test("is recorded, lasts some time and ends with something to see", () => {
      const timeline = timelineOf(id);
      expect(timeline.durationMs).toBeGreaterThan(1000);
      expect(timeline.durationMs).toBeLessThanOrEqual(20000);
      expect(timeline.sections.length).toBeGreaterThan(0);
      expect(timeline.frameAt(timeline.durationMs).marks.length).toBeGreaterThan(0);
    });

    test("says in words what each step that plays shows", () => {
      const timeline = timelineOf(id);
      const silent = timeline.steps.filter((step) => step.animations > 0 && step.durationMs >= 1000 && timeline.captionAt(step.startMs) === null);
      expect(silent.map((step) => step.startMs)).toEqual([]);
    });

    test("gives the same frame at the same time, forward and backward", () => {
      const timeline = timelineOf(id);
      const all = times(timeline);
      const forward = all.map((time) => JSON.stringify(timeline.frameAt(time)));
      const backward = [...all].reverse().map((time) => JSON.stringify(timeline.frameAt(time)));
      expect(backward.reverse()).toEqual(forward);
    });

    test("is drawn in both themes", () => {
      const timeline = timelineOf(id);
      for (const theme of Object.values(themes)) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        const renderer = createRenderer(svg, theme);
        for (const time of times(timeline)) renderer.render(timeline.frameAt(time));
        expect(svg.querySelectorAll("path, text, image").length).toBeGreaterThan(0);
        renderer.dispose();
      }
    });
  });
});

describe("the colors of the showroom", () => {
  test("name, beside each token a document can write, the word it writes", () => {
    for (const name of ["light", "dark"] as const) {
      const shown = swatches(name);
      expect(shown.find((swatch) => swatch.token === "color.text.muted")?.word).toBe("muted");
      expect(shown.find((swatch) => swatch.token === "color.panel")?.word).toBeNull();
      const words = shown.flatMap((swatch) => (swatch.word === null ? [] : [swatch.word]));
      expect(words.sort()).toEqual(Object.keys(COLOR_WORDS).sort());
    }
  });

  test("give the contrast of a label behind a spotlight, above 4.5:1 in both themes", () => {
    expect(dimmedLabel("light")).toBeCloseTo(6.32, 2);
    expect(dimmedLabel("dark")).toBeCloseTo(7.23, 2);
  });
});

describe("the stories of the showroom", () => {
  test("list what each golden presentation uses, the groups and the pan of the OSI Model among it", () => {
    const osi = JSON.parse(inject("plans")["osi-model"] ?? "null") as Plan;
    expect(storyFeatures(osi)).toEqual(["groups", "reveal", "spotlight", "move", "zoom", "pan", "states of a component", "morph", "checkpoints"]);
  });

  test("name automatic layout and routed connectors first when the compiler placed a box", () => {
    const laid = JSON.parse(inject("plans")["automatic-layout"] ?? "null") as Plan;
    expect(storyFeatures(laid)).toEqual(["automatic layout", "routed connectors", "reveal"]);
  });

  test("name Draw.io views, and no automatic layout, when the parts of a view stand where its file put them", () => {
    const drawn = JSON.parse(inject("plans")["drawio-routes"] ?? "null") as Plan;
    expect(storyFeatures(drawn)).toEqual(["routed connectors", "Draw.io views", "reveal", "spotlight"]);
  });

  test("name Excalidraw views when a view is drawn from an Excalidraw file", () => {
    const sketched = JSON.parse(inject("plans")["excalidraw-view"] ?? "null") as Plan;
    expect(storyFeatures(sketched)).toEqual(["routed connectors", "Excalidraw views", "reveal", "spotlight"]);
  });

  test("name BPMN views when a view is drawn from a BPMN file", () => {
    const process = JSON.parse(inject("plans")["bpmn-view"] ?? "null") as Plan;
    // Its collapsed subprocess has a diagram of its own, so it is a hook by itself.
    expect(storyFeatures(process)).toEqual(["routed connectors", "BPMN views", "hooks", "reveal", "spotlight"]);
  });

  test("name bindings when a place of a view is an expression of signals", () => {
    const bound = JSON.parse(inject("plans")["expressions-and-signals"] ?? "null") as Plan;
    expect(storyFeatures(bound)).toEqual(["bindings", "reveal", "signals"]);
  });

  test("name evidence last when the story's claims cite records", () => {
    const cited = JSON.parse(inject("plans")["evidence"] ?? "null") as Plan;
    expect(storyFeatures(cited)).toEqual(["reveal", "evidence"]);
  });

  test("show in Repositories documents of the repository whose plans cite evidence", () => {
    const documents = repositoryDocuments(repository.slice(0, -1));
    expect(documents.map((document) => document.slice(repository.length))).toEqual([...REPOSITORY_DOCUMENTS]);
    // A document of YAML lists `evidence:`, one of XML `<evidence>`.
    for (const document of documents) expect(readFileSync(document, "utf8")).toMatch(/^(evidence:|\s*<evidence>)$/m);
  });

  test("carry the picture of a capture to the player, and no file that is not a picture", () => {
    const folder = resolve(repository, "tests/fixtures/valid/118-capture");
    const plan = (images: string[]) => JSON.stringify({ evidence: images.map((image) => ({ image })) });
    const pictures = picturesOf(folder, plan(["captures/checkout.png", "captures/checkout.png", "document.lcl.xml", "captures/none.png"]));
    expect(Object.keys(pictures)).toEqual(["captures/checkout.png"]);
    expect(pictures["captures/checkout.png"]).toMatch(/^data:image\/png;base64,iVBORw0KGgo/);
    expect(picturesOf(folder, "{}")).toEqual({});
  });

  test("say under each story what the didactic pass found, from the output of the command line", () => {
    const output = [
      "info[LCL-D002]: A viewer can finish the story without meeting the objective `recovery`.",
      "  --> document.lcl:132:13",
      "warning[LCL-S011]: No installed plugin declares `acme-review`, so its data is kept and not checked.",
      "warning[LCL-D004]: The scene `the-cluster` shows 8 new things.",
      "Checked 1 file: 0 errors, 2 warnings, 1 info. Built 1 plan.",
    ].join("\n");
    const findings = didacticFindings(output);
    expect(findings).toEqual([
      { severity: "info", code: "LCL-D002", message: "A viewer can finish the story without meeting the objective `recovery`." },
      { severity: "warning", code: "LCL-D004", message: "The scene `the-cluster` shows 8 new things." },
    ]);
    expect(didacticLines(findings)).toEqual([
      "Info LCL-D002: A viewer can finish the story without meeting the objective `recovery`.",
      "Warning LCL-D004: The scene `the-cluster` shows 8 new things.",
    ]);
    expect(didacticLines([])).toEqual(["The didactic pass finds nothing to correct."]);
  });

  test("show laid-out fixtures that exist and compile", () => {
    const documents = layoutDocuments(repository);
    expect(documents.map((document) => document.split(/[\\/]/).at(-2))).toEqual([...LAYOUT_FIXTURES]);
    for (const document of documents) expect(existsSync(document)).toBe(true);
  });

  test("show a drawing with hooks, from a fixture that exists and writes them", () => {
    const documents = hookDocuments(repository);
    expect(documents.map((document) => document.split(/[\\/]/).at(-2))).toEqual([...HOOK_FIXTURES]);
    for (const document of documents) {
      expect(existsSync(document)).toBe(true);
      // A story that opens a hook: one the document writes, or a drill-down of a BPMN view.
      expect(readFileSync(document, "utf8")).toContain("<open hook=");
    }
  });

  test("show a viewer two dives down by hand, with the breadcrumb and the marks", () => {
    const hooked = new PlanIndex(JSON.parse(inject("plans")["hooks"] ?? "null") as Plan);
    const tour = handTour(hooked);
    expect(tour?.breadcrumb).toEqual(["Journey", "Process", "Check the return"]);
    expect(tour?.marks).toEqual(["Diagram: The refund policy", "Zoom into: Process"]);
    expect(tour?.exploration.view).toBe("process.SubProcess_return");
    // The story's own dive is said with the title the breadcrumb gives the view.
    expect(tour?.said).toEqual(["Dives into Process."]);
    // A story whose first view has no dive has no tour.
    const images = new PlanIndex(JSON.parse(inject("plans")["image-hooks"] ?? "null") as Plan);
    expect(hasDive(images.plan)).toBe(false);
    expect(handTour(images)).toBeUndefined();
  });

  test("name hooks, open and close, and the dive and the rise of a story that uses them", () => {
    const hooked = JSON.parse(inject("plans")["hooks"] ?? "null") as Plan;
    expect(storyFeatures(hooked)).toEqual(["routed connectors", "Excalidraw views", "BPMN views", "hooks", "reveal", "spotlight", "open", "close", "dive", "rise"]);
  });

  test("show a canvas bound to signals, from a fixture that exists and writes expressions", () => {
    const documents = bindingDocuments(repository);
    expect(documents.map((document) => document.split(/[\\/]/).at(-2))).toEqual([...BINDING_FIXTURES]);
    for (const document of documents) {
      expect(existsSync(document)).toBe(true);
      // A place that is an expression: `at="=x, ..."` in XML, `at: [=x, ...]` in YAML.
      expect(readFileSync(document, "utf8")).toMatch(/at="=|: \[=/);
    }
  });

  test("show a canvas drawn with assets, from a fixture that exists and imports a set", () => {
    const documents = assetDocuments(repository);
    expect(documents.map((document) => document.split(/[\\/]/).at(-2))).toEqual([...ASSET_FIXTURES]);
    for (const document of documents) {
      expect(existsSync(document)).toBe(true);
      // The import of a set: `<import assets="lonely-chart/...">` in XML, `- assets: lonely-chart/...` in YAML.
      expect(readFileSync(document, "utf8")).toMatch(/<import assets="lonely-chart\/|- assets: lonely-chart\//);
    }
  });
});

describe("the components of the showroom", () => {
  const plan = (name: string) => JSON.parse(inject("plans")[name] ?? "null") as Plan;
  const components = shownComponents([
    { id: "osi-model", plan: plan("osi-model") },
    { id: "kubernetes-internals", plan: plan("kubernetes-internals") },
  ]);

  test("list every component of the golden presentations once, with its states", () => {
    expect(components.map((component) => [component.id, component.story, component.example])).toEqual([
      ["networking.packet", "osi-model", null],
      ["kubernetes.pod", "kubernetes-internals", "web-1"],
      ["kubernetes.container", "kubernetes-internals", "web"],
    ]);
  });

  test("draw a named thing with its name before its state, and an unnamed one with its state", () => {
    const [packet, pod] = components;
    expect(packet?.states[0]).toEqual({ name: "data", text: "DATA", label: "DATA" });
    expect(pod?.states.map((state) => state.label)).toEqual(["web-1: Pending", "web-1: Running", "web-1: Succeeded", "web-1: Failed", "web-1: Unknown"]);
  });
});

describe("the offline showroom", () => {
  test("holds its script and style sheet, and lets in nothing else", () => {
    const page = showroomFile({ script: "console.log(1)", style: "body{margin:0}", scriptHash: "c2NyaXB0", styleHash: "c3R5bGU=" });
    expect(page).toContain('<script type="module">console.log(1)</script>');
    expect(page).toContain("<style>body{margin:0}</style>");
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(page)?.[1] ?? "";
    expect(policy.split("; ")).toEqual([
      "default-src 'none'",
      "script-src 'sha256-c2NyaXB0'",
      "style-src-elem 'sha256-c3R5bGU='",
      "style-src-attr 'unsafe-inline'",
      "img-src data: blob:",
      "base-uri 'none'",
      "form-action 'none'",
    ]);
    expect(page).not.toMatch(/\ssrc="|\shref="/);
  });

  test("refuses a script that would close its element early", () => {
    expect(() => showroomFile({ script: "a</script>b", style: "", scriptHash: "", styleHash: "" })).toThrow("The built script holds `</script`");
    expect(() => showroomFile({ script: 'a("<!--")', style: "", scriptHash: "", styleHash: "" })).toThrow("The built script holds `<!--`");
    expect(() => showroomFile({ script: 'a("\\x3C!--")', style: "", scriptHash: "", styleHash: "" })).not.toThrow();
  });
});
