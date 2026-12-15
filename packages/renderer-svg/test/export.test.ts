// @vitest-environment jsdom
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { type Frame, type NodeFrame, PlanIndex, frameAt, pathTo } from "@lonely-chart/visual-runtime";

import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { ADOBE_NOTICE, HELVETICA } from "../src/core-fonts.ts";
import { POINTS_PER_UNIT, PdfRefusal, createRenderer, exportSvg, pdfFromSvg, svgFile, themeFromTokens } from "../src/index.ts";
import { parseTransform, pathData } from "../src/pdf.ts";

const theme = themeFromTokens(tokens);
const words = { title: "OSI Model: what TCP/IP implements", description: "Seven layers, and the four of TCP/IP beside them." };

function osiFrame(timeMs = 5200): Frame {
  const index = new PlanIndex(JSON.parse(inject("plans")["osi-model"] as string) as Plan);
  const path = pathTo(index.story("main"), "what-tcp-ip-implements") as string[];
  return frameAt(index, { story: "main", path, timeMs });
}

function box(key: string, label: string, change: Partial<NodeFrame> = {}): NodeFrame {
  return {
    key,
    shape: "rectangle",
    x: 100,
    y: 100,
    width: 400,
    height: 100,
    points: [],
    rotate: 0,
    labels: [{ text: label, opacity: 1 }],
    opacity: 1,
    focus: false,
    dimmed: 0,
    fill: null,
    stroke: null,
    strokeWidth: null,
    ...change,
  };
}

function frame(nodes: NodeFrame[]): Frame {
  return { view: "v", camera: { x: 0, y: 0, width: 1920, height: 1080 }, background: null, nodes, marks: [] };
}

const text = (bytes: Uint8Array): string => String.fromCharCode(...bytes);

describe("the SVG export", () => {
  test("is the same file each time, whatever the player drew before", () => {
    const live = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const renderer = createRenderer(live, theme);
    for (const time of [0, 900, 2400, 5200]) renderer.render(osiFrame(time));
    const first = svgFile(exportSvg(osiFrame(), theme, words));
    expect(svgFile(exportSvg(osiFrame(), theme, words))).toBe(first);
    expect(first.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg')).toBe(true);
  });

  test("stands alone: a size, a background the size of the camera, words, no data and no cursor", () => {
    const svg = exportSvg(osiFrame(), theme, words);
    const file = svgFile(svg);
    expect(svg.getAttribute("width")).toBe("1920");
    expect(svg.getAttribute("height")).toBe("1080");
    expect(svg.getAttribute("viewBox")).toBe("0 0 1920 1080");
    expect(file.match(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g)).toHaveLength(1);
    const parsed = new DOMParser().parseFromString(file, "image/svg+xml");
    expect(parsed.querySelector("parsererror")).toBeNull();
    expect(parsed.documentElement.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(parsed.documentElement.getAttributeNS("http://www.w3.org/XML/1998/namespace", "lang")).toBe("en");
    expect(file).not.toContain("data-");
    expect(file).not.toContain("-100000");
    expect(file).not.toContain("dominant-baseline");
    expect(svg.querySelector("title")?.textContent).toBe(words.title);
    expect(svg.querySelector("desc")?.textContent).toBe(words.description);
    expect(svg.getAttribute("aria-labelledby")).toBe("lc-title");
    expect(svg.querySelectorAll("polyline")).toHaveLength(7);
    expect([...svg.querySelectorAll("text")].map((t) => t.textContent)).toContain("Internet: IP");
  });

  test("draws a label that would be too small to read on a small screen", () => {
    const tiny = box("tiny", "Fine print", { width: 40, height: 10 });
    const svg = exportSvg(frame([tiny]), theme, { title: "Small", description: "" });
    expect(svg.querySelector("text")?.textContent).toBe("Fine print");
    expect(svg.querySelector("desc")).toBeNull();
  });

  test("writes text as text, never as markup", () => {
    const svg = exportSvg(frame([box("a", '<script>alert(1)</script>')]), theme, { title: "</title><script>", description: "" });
    const file = svgFile(svg);
    expect(file).not.toContain("<script>");
    expect(file).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("the PDF export", () => {
  test("is a PDF whose cross-reference table points at each object", () => {
    const bytes = pdfFromSvg(exportSvg(osiFrame(), theme, words), { title: words.title, producer: "lonely-chart test" });
    const file = text(bytes);
    expect(file.startsWith("%PDF-1.7\n")).toBe(true);
    expect(file.endsWith("%%EOF\n")).toBe(true);
    const start = Number(/startxref\n(\d+)\n/.exec(file)?.[1]);
    expect(file.slice(start, start + 4)).toBe("xref");
    const offsets = [...file.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    expect(offsets.length).toBeGreaterThan(5);
    offsets.forEach((offset, at) => expect(file.slice(offset, offset + `${at + 1} 0 obj`.length)).toBe(`${at + 1} 0 obj`));
    for (const match of file.matchAll(/\/Length (\d+) >>\nstream\n/g)) {
      const data = (match.index as number) + match[0].length;
      expect(file.slice(data + Number(match[1]), data + Number(match[1]) + 9)).toBe("endstream");
    }
  });

  test("has the page of the camera, the title, the language and the fonts every reader holds", () => {
    const file = text(pdfFromSvg(exportSvg(osiFrame(), theme, words), { title: "Café: OSI", producer: "lonely-chart test" }));
    expect(file).toContain(`/MediaBox [0 0 ${1920 * POINTS_PER_UNIT} ${1080 * POINTS_PER_UNIT}]`);
    expect(file).toContain("/BaseFont /Helvetica /Encoding /WinAnsiEncoding");
    expect(file).not.toContain("/FontFile");
    expect(file).toContain("/Lang (en)");
    expect(file).toContain("/DisplayDocTitle true");
    // The title in UTF-16BE: C a f é.
    expect(file).toContain("/Title <feff0043006100660065003a0020004f00530049>".replace("0065003a", "00e9003a"));
  });

  test("draws each label in WinAnsiEncoding, centered by the widths of Helvetica", () => {
    const svg = exportSvg(frame([box("a", "Transport")]), theme, { title: "One box", description: "" });
    const file = text(pdfFromSvg(svg, { title: "One box", producer: "test" }));
    const hex = [..."Transport"].map((c) => c.charCodeAt(0).toString(16)).join("");
    const shown = new RegExp(`/F1 ([\\d.]+) Tf 1 0 0 -1 ([\\d.]+) ([\\d.]+) Tm <${hex}> Tj`).exec(file);
    expect(shown).not.toBeNull();
    const [, size, x] = shown as unknown as [string, string, string];
    const width = [..."Transport"].reduce((sum, c) => sum + (HELVETICA[c.charCodeAt(0) - 32] as number), 0) * (Number(size) / 1000);
    // The box is 400 wide and its group is moved to x = 100: in the group, its middle is at 200.
    expect(file).toContain("1 0 0 1 100 100 cm");
    expect(Number(x) + width / 2).toBeCloseTo(200, 1);
  });

  test("draws both tips of a connector with two ends, and the round caps of its dots", () => {
    const wire: NodeFrame = { ...box("w", ""), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [500, 300]], line: "dotted", tail: "arrow" };
    const file = text(pdfFromSvg(exportSvg(frame([wire]), theme, { title: "Two ends", description: "" }), { title: "Two ends", producer: "test" }));
    // Two tips, each a filled path placed by its own matrix at its point (the page has its own at 0): one at the end, one turned back at the start.
    const tips = [...file.matchAll(/^(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+) cm 1 0 0 1/gm)].map((match) => [Number(match[1]), Number(match[5])]).filter(([, x]) => x !== 0);
    expect(tips.map(([cos]) => Math.sign(cos as number))).toEqual([1, -1]);
    expect(tips.map(([, x]) => x)).toEqual([500, 100]);
    expect(file).toContain("1 J\n");
    expect(file).toContain("[0 9] 0 d\n");
  });

  test("draws the last scene of each golden presentation", () => {
    for (const name of ["osi-model", "kubernetes-internals"]) {
      const index = new PlanIndex(JSON.parse(inject("plans")[name] as string) as Plan);
      const story = index.story(index.plan.stories[0]?.id as string);
      const last = story.scenes.at(-1)?.id as string;
      const end = frameAt(index, { story: story.id, path: pathTo(story, last) as string[], timeMs: 1e9 });
      const file = text(pdfFromSvg(exportSvg(end, theme, { title: name, description: "" }), { title: name, producer: "test" }));
      expect(file.startsWith("%PDF-1.7"), name).toBe(true);
      expect(file.match(/ Tj ET/g)?.length ?? 0, name).toBeGreaterThan(8);
    }
  });

  test("draws the paths of an asset in a PDF, its curves as curves", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["asset-on-a-canvas"] as string) as Plan);
    const end = frameAt(index, { story: "main", path: ["ask"], timeMs: 1e9 });
    const svg = exportSvg(end, theme, { title: "Assets", description: "" });
    // The user, the server and the lock: 2, 9 and 3 paths, inside the group of each drawing.
    expect(svg.querySelectorAll("g > g > path").length).toBeGreaterThanOrEqual(14);
    const file = text(pdfFromSvg(svg, { title: "Assets", producer: "test" }));
    expect(file.startsWith("%PDF-1.7")).toBe(true);
    // The rounded corners of the server and the round head of the user are cubic curves.
    expect(file.match(/ c /g)?.length ?? 0).toBeGreaterThan(20);
    // The labels are text, written in hexadecimal: "Server" is 536572766572.
    expect(file).toContain("<536572766572> Tj");
  });

  test("draws the shapes, lines and tips of a Mermaid file", () => {
    const nodes = [
      box("decide", "Any node left?", { shape: "diamond", width: 200, height: 140 }),
      box("api", "API server", { x: 600, lifeline: 400 }),
      box("reply", "created", {
        shape: "connector",
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        points: [
          [600, 300],
          [300, 300],
        ],
        line: "dashed",
        head: "cross",
      }),
    ];
    const svg = exportSvg(frame(nodes), theme, { title: "Mermaid", description: "" });
    expect(svg.querySelector("path:not(marker path)")?.getAttribute("d")).toMatch(/^M /);
    expect(svg.querySelectorAll("polyline[stroke-dasharray]")).toHaveLength(2);
    expect(svg.querySelector('polyline[marker-end="url(#lc-cross)"]')).not.toBeNull();
    const file = text(pdfFromSvg(svg, { title: "Mermaid", producer: "test" }));
    // The two dashed lines, the lifeline and the reply, and the filled cross at the reply's end.
    expect(file.match(/\[10 6\] 0 d/g)).toHaveLength(2);
    expect(file).toMatch(/ rg\n[^Q]*f\nQ/);
  });

  test("draws a store, a dotted line and the tips at both ends of a line of a drawing", () => {
    const nodes = [
      box("ledger", "Ledger", { shape: "cylinder", x: 600, width: 200, height: 240 }),
      box("records", "records", {
        shape: "connector",
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        points: [
          [200, 300],
          [600, 300],
        ],
        line: "dotted",
        head: "hollow-diamond",
        tail: "circle",
      }),
    ];
    const svg = exportSvg(frame(nodes), theme, { title: "Draw.io", description: "" });
    const file = text(pdfFromSvg(svg, { title: "Draw.io", producer: "test" }));
    // The store's curves, the hollow diamond filled and outlined (B), and the filled circle at the start (f).
    expect(file).toMatch(/ c\n/);
    expect(file).toMatch(/ RG\n[^Q]*B\nQ/);
    expect(file.match(/ rg\n[^Q]*f\nQ/g)?.length).toBeGreaterThanOrEqual(1);
  });

  test("draws the notation of BPMN: an event's circles and marker, and a pool's title turned upright", () => {
    const nodes = [
      box("pool", "Shop", { shape: "frame", width: 900, height: 400, titled: true, titleSide: "left" }),
      box("timer", "2 days", { shape: "circle", x: 200, y: 100, width: 72, height: 72, border: "dashed-double", markers: ["timer-catch"], labelAt: [236, 200] }),
      box("end", "Closed", { shape: "circle", x: 400, y: 100, width: 72, height: 72, border: "thick", markers: ["message-throw"] }),
      box("check", "Check", { shape: "rounded", x: 600, y: 80, width: 200, height: 160, rounding: 0.125, markers: ["user-task", "collapsed"], wrap: true }),
    ];
    const svg = exportSvg(frame(nodes), theme, { title: "BPMN", description: "" });
    const file = text(pdfFromSvg(svg, { title: "BPMN", producer: "test" }));
    // The circles are curves, the inner one dashed; the thrown envelope is filled (f).
    expect(file).toMatch(/ c h/);
    expect(file).toMatch(/\[10 6\] 0 d/);
    expect(file.match(/ rg\n[^Q]*f\nQ/g)?.length).toBeGreaterThanOrEqual(1);
    // The pool's title is turned a quarter, so its matrix holds a sine of 1.
    expect(file).toMatch(/0 -1 1 0 /);
  });

  test("is the same file each time", () => {
    const make = () => text(pdfFromSvg(exportSvg(osiFrame(), theme, words), { title: words.title, producer: "test" }));
    expect(make()).toBe(make());
  });

  test("draws a node faded as a whole as one transparency group", () => {
    const svg = exportSvg(frame([box("a", "Half", { opacity: 0.5 })]), theme, { title: "Fading", description: "" });
    const file = text(pdfFromSvg(svg, { title: "Fading", producer: "test" }));
    expect(file).toContain("/Subtype /Form");
    expect(file).toContain("/Group << /S /Transparency >>");
    expect(file).toContain("/ca 0.5 /CA 0.5");
  });

  test("refuses text the core fonts do not hold, and says what to do", () => {
    const svg = exportSvg(frame([box("a", "Δ latency")]), theme, { title: "Greek", description: "" });
    expect(() => pdfFromSvg(svg, { title: "Greek", producer: "test" })).toThrow(PdfRefusal);
    expect(() => pdfFromSvg(svg, { title: "Greek", producer: "test" })).toThrow(/U\+0394.*Export the scene as SVG or PNG/);
  });

  test("refuses an image and an element the renderer does not write", () => {
    const svg = exportSvg(frame([]), theme, { title: "Empty", description: "" });
    const image = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "image");
    svg.append(image);
    expect(() => pdfFromSvg(svg, { title: "x", producer: "test" })).toThrow(/image/);
    image.remove();
    svg.append(svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "foreignObject"));
    expect(() => pdfFromSvg(svg, { title: "x", producer: "test" })).toThrow(/foreignObject/);
  });

  test("reads the path data and the transforms the renderer writes, and refuses the rest", () => {
    expect(pathData("M0 0L10 0C10 5 5 10 0 10Z")).toBe("0 0 m 10 0 l 10 5 5 10 0 10 c h\n");
    expect(() => pathData("M0 0A5 5 0 0 1 10 10")).toThrow(/command `A`/);
    expect(parseTransform("translate(10 20)")).toEqual([1, 0, 0, 1, 10, 20]);
    const turned = parseTransform("translate(100 100) rotate(90 50 25)");
    expect(turned.map((value) => Math.round(value * 1000) / 1000)).toEqual([0, 1, -1, 0, 175, 75]);
    expect(() => parseTransform("skewX(30)")).toThrow(/skewX/);
  });

  test("draws an open callout: the view it shows placed by its own matrix, the region's outline and the caption", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["hooks"] as string) as Plan);
    const open = frameAt(index, { story: "main", path: ["the-request", "the-policy"], timeMs: 1300 });
    const svg = exportSvg(open, theme, { title: "A refund", description: "" });
    // A box of the policy: placed at a scale of 0.375 from the corner of the callout, then at
    // its own place in the policy.
    const transforms = [...svg.querySelectorAll("g")].map((group) => group.getAttribute("transform"));
    expect(transforms).toContain("matrix(0.375 0 0 0.375 720 610) translate(160 400)");
    expect(transforms).toContain("matrix(0.375 0 0 0.375 720 610) translate(1060 400)");
    expect(svg.textContent).toContain("The refund policy");
    const file = text(pdfFromSvg(svg, { title: "A refund", producer: "test" }));
    // The two transforms of the box as one matrix: 720 + 0.375 × 160 and 610 + 0.375 × 400.
    expect(file).toContain("0.375 0 0 0.375 780 760 cm");
    // The caption, written in the hexadecimal of its bytes.
    const caption = [..."The refund policy"].map((letter) => letter.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    expect(file.toLowerCase()).toContain(`<${caption}> tj`);
  });

  test("carries Adobe's notice of the metrics", () => {
    expect(ADOBE_NOTICE).toContain("may be used, copied, \nand distributed for any purpose");
  });
});
