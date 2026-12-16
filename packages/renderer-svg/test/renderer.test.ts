// @vitest-environment jsdom
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { BLUE, type Frame, type Mark, type NodeFrame, ORANGE, type PathMark, PlanIndex, type TextMark, documentPaint, frameAt, mixPaint, pathTo, token } from "@lonely-chart/visual-runtime";

import darkTokens from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { CURSOR_GAP, DASH, DOTS, HANDLES, INSERT_HANDLE_OPACITY, ROUTE_HANDLE_PIXELS, routeHandles, roundDiamond, LINE_HIT_WIDTH, PORTS, PORT_PIXELS, portArrow, ROTATE_HANDLE_PIXELS, SIDE_POINT_CHOSEN_PIXELS, SIDE_POINT_PIXELS, SMALLEST_LABEL_PIXELS, TEXT_INSET, TIPS, TIP_STROKES, createRenderer, cylinderPath, exportSvg, fitted, labelSize, pdfFromSvg, textWidth, themeFromTokens, wordsAt, wrappedLabel } from "../src/index.ts";

const theme = themeFromTokens(tokens);

function svg(): SVGSVGElement {
  const element = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  document.body.append(element);
  return element;
}

function box(key: string, x: number, labels = ["Label"]): NodeFrame {
  return {
    key,
    shape: "rectangle",
    x,
    y: 100,
    width: 400,
    height: 100,
    points: [],
    rotate: 0,
    labels: labels.map((text) => ({ text, opacity: 1 })),
    opacity: 1,
    focus: false,
    dimmed: 0,
    fill: null,
    stroke: null,
    strokeWidth: null,
  };
}

function frame(nodes: NodeFrame[]): Frame {
  return { view: "v", camera: { x: 0, y: 0, width: 1920, height: 1080 }, background: null, nodes, marks: [] };
}

describe("the SVG renderer", () => {
  test("puts the label of a routed connector halfway along its route", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const routed: NodeFrame = {
      ...box("observed", 0, ["Observed"]),
      shape: "connector",
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      // Up 40, left 106, up 160, right 106, up 40: 452 long, so halfway is 226 along, in the
      // middle of the long run.
      points: [
        [666, 740],
        [666, 700],
        [560, 700],
        [560, 540],
        [666, 540],
        [666, 500],
      ],
    };
    renderer.render(frame([routed]));
    const label = element.querySelector('[data-key="observed"] text');
    // The middle of the run is at 620 on a segment that runs up, so the label stands 12 units
    // to its right, from its start, where the line does not cross it.
    expect(label?.getAttribute("x")).toBe("572");
    expect(label?.getAttribute("y")).toBe("620");
    expect(label?.getAttribute("text-anchor")).toBe("start");
    expect(element.querySelector('[data-key="observed"] polyline')?.getAttribute("points")).toBe("666,740 666,700 560,700 560,540 666,540 666,500");
  });

  test("draws each node in one group moved by one transform, and keeps it from frame to frame", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    const first = element.querySelector('[data-key="a"]');
    expect(first?.getAttribute("transform")).toBe("translate(100 100)");
    expect(first?.querySelector("rect")?.hasAttribute("x")).toBe(false);
    renderer.render(frame([box("a", 300), box("b", 600)]));
    const moved = element.querySelector('[data-key="a"]');
    // The same element, moved by its transform only.
    expect(moved).toBe(first);
    expect(moved?.getAttribute("transform")).toBe("translate(300 100)");
    expect(element.getAttribute("viewBox")).toBe("0 0 1920 1080");
  });

  test("draws the same frame again in another theme, keeping its elements", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const shown = frame([box("a", 100)]);
    renderer.render(shown);
    const group = element.querySelector('[data-key="a"]');
    expect(group?.querySelector("rect")?.getAttribute("fill")).toBe("#ffffff");
    renderer.setTheme(themeFromTokens(darkTokens));
    renderer.render(shown);
    expect(element.querySelector('[data-key="a"]')).toBe(group);
    expect(group?.querySelector("rect")?.getAttribute("fill")).toBe("#252a34");
    expect(group?.querySelector("rect")?.getAttribute("stroke")).toBe("#9aa3b3");
    expect(group?.querySelector("text")?.getAttribute("fill")).toBe("#e7e9ee");
    expect(element.querySelector("svg > rect")?.getAttribute("fill")).toBe("#15181e");
    expect(element.querySelector("marker path")?.getAttribute("fill")).toBe("#a7aebb");
  });

  test("dims the shape of what a spotlight does not name, and turns its label to the muted color at full opacity", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([{ ...box("a", 100), dimmed: 1 }, { ...box("b", 600), dimmed: 0.5 }, box("c", 1100)]));
    const shape = (key: string) => element.querySelector(`[data-key="${key}"] > rect`);
    const label = (key: string) => element.querySelector(`[data-key="${key}"] > text`);
    expect(shape("a")?.getAttribute("opacity")).toBe("0.5");
    expect(label("a")?.getAttribute("opacity")).toBe("1");
    expect(label("a")?.getAttribute("fill")).toBe(theme.muted);
    // Halfway through the dimming, the label is halfway between the two colors.
    expect(shape("b")?.getAttribute("opacity")).toBe("0.75");
    expect(label("b")?.getAttribute("fill")).toBe(mixPaint(theme.text, theme.muted, 0.5));
    expect(shape("c")?.hasAttribute("opacity")).toBe(false);
    expect(label("c")?.getAttribute("fill")).toBe(theme.text);
  });

  test("draws a color word of the document in the color of the current theme, and a hexadecimal as written", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const shown = frame([{ ...box("a", 100), stroke: "muted", fill: "blue" }, { ...box("b", 600), stroke: "#123456" }]);
    renderer.render(shown);
    const rect = (key: string) => element.querySelector(`[data-key="${key}"] rect`);
    expect(rect("a")?.getAttribute("stroke")).toBe(tokens.color.text.muted.$value);
    expect(rect("a")?.getAttribute("fill")).toBe(tokens.color.category.blue.$value);
    expect(rect("b")?.getAttribute("stroke")).toBe("#123456");
    renderer.setTheme(themeFromTokens(darkTokens));
    renderer.render(shown);
    expect(rect("a")?.getAttribute("stroke")).toBe(darkTokens.color.text.muted.$value);
  });

  test("rings the node of the keyboard cursor with a dashed line outside it, and follows it", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const ring = () => element.querySelector<SVGRectElement>("[data-cursor]");
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(ring()?.getAttribute("display")).toBe("none");
    renderer.setCursor("b");
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(ring()?.hasAttribute("display")).toBe(false);
    expect([ring()?.getAttribute("x"), ring()?.getAttribute("y")]).toEqual([String(600 - CURSOR_GAP), String(100 - CURSOR_GAP)]);
    expect(ring()?.getAttribute("width")).toBe(String(400 + 2 * CURSOR_GAP));
    expect(ring()?.getAttribute("stroke")).toBe(theme.focus);
    expect(ring()?.getAttribute("stroke-dasharray")).toBe("10 6");
    // Drawn above every node, so no node hides it; only the handles of a selection, which take
    // the pointer, come after it.
    const children = [...element.children];
    expect(children.indexOf(ring() as Element)).toBeGreaterThan(children.indexOf(element.querySelector("[data-key]")?.parentElement as Element));
    expect(element.lastElementChild?.previousElementSibling?.previousElementSibling).toBe(ring());
    renderer.render(frame([box("a", 100), box("b", 700)]));
    expect(ring()?.getAttribute("x")).toBe(String(700 - CURSOR_GAP));
    renderer.render(frame([box("a", 100)]));
    expect(ring()?.getAttribute("display")).toBe("none");
    renderer.setCursor(null);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(ring()?.getAttribute("display")).toBe("none");
  });

  test("outlines what is selected thinly, 4 pixels outside it, apart from a spotlight and the cursor", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const outlines = () => [...element.querySelectorAll<SVGRectElement>("[data-selection] rect")];
    // 1920 scene units on 960 pixels: 4 pixels are 8 scene units.
    renderer.setViewport(960, 540);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(outlines()).toHaveLength(0);
    renderer.setSelection(["b"]);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(outlines()).toHaveLength(1);
    const [outline] = outlines();
    expect([outline?.getAttribute("x"), outline?.getAttribute("y")]).toEqual(["592", "92"]);
    expect([outline?.getAttribute("width"), outline?.getAttribute("height")]).toEqual(["416", "116"]);
    expect(outline?.getAttribute("stroke")).toBe(theme.selection);
    // One pixel on screen, square and solid: not the thick border of a spotlight, not the
    // dashed and rounded ring of the cursor.
    expect(outline?.getAttribute("stroke-width")).toBe("1");
    expect(outline?.getAttribute("vector-effect")).toBe("non-scaling-stroke");
    expect(outline?.hasAttribute("stroke-dasharray")).toBe(false);
    expect(outline?.hasAttribute("rx")).toBe(false);
    expect(outline?.getAttribute("pointer-events")).toBe("none");
    // Over the nodes, so no node hides it.
    const children = [...element.children];
    const layer = element.querySelector("[data-key='b']")?.parentElement as Element;
    expect(children.indexOf(element.querySelector("[data-selection]") as Element)).toBeGreaterThan(children.indexOf(layer));
    // A connector is outlined around its points.
    const wire: NodeFrame = { ...box("w", 0), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [500, 300], [500, 700]] };
    renderer.setSelection(["a", "w", "gone"]);
    renderer.render(frame([box("a", 100), box("b", 600), wire]));
    expect(outlines().map((each) => each.getAttribute("x"))).toEqual(["92", "92"]);
    expect(outlines()[1]?.getAttribute("height")).toBe("416");
    renderer.setSelection([]);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(outlines()).toHaveLength(0);
  });

  test("draws eight square handles on the outline of one box, each a target of 24 pixels with its cursor", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const squares = () => [...element.querySelectorAll<SVGRectElement>("[data-handles] rect")].filter((_, at) => at % 2 === 1);
    const areas = () => [...element.querySelectorAll<SVGRectElement>("[data-handles] rect")].filter((_, at) => at % 2 === 0);
    // 1920 scene units on 960 pixels: a pixel is 2 units.
    renderer.setViewport(960, 540);
    renderer.setSelection(["b"]);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(squares()).toHaveLength(0);
    renderer.setHandles("b");
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(squares().map((each) => each.dataset["handle"])).toEqual([...HANDLES]);
    // The outline runs from 592 to 1008 and from 92 to 208; a handle of 8 pixels is 16 units.
    const [nw, , , e, se] = squares();
    expect([nw?.getAttribute("x"), nw?.getAttribute("y"), nw?.getAttribute("width")]).toEqual(["584", "84", "16"]);
    expect([e?.getAttribute("x"), e?.getAttribute("y")]).toEqual(["1000", "142"]);
    expect([se?.getAttribute("x"), se?.getAttribute("y")]).toEqual(["1000", "200"]);
    expect(nw?.getAttribute("fill")).toBe(theme.canvas);
    expect(nw?.getAttribute("stroke")).toBe(theme.selection);
    expect(areas()[0]?.getAttribute("width")).toBe("48");
    expect(areas()[0]?.getAttribute("pointer-events")).toBe("all");
    expect(areas().map((each) => each.getAttribute("cursor"))).toEqual(["nwse-resize", "ns-resize", "nesw-resize", "ew-resize", "nwse-resize", "ns-resize", "nesw-resize", "ew-resize"]);
    // Over everything, so the pointer reaches them.
    expect(element.lastElementChild?.previousElementSibling?.hasAttribute("data-handles")).toBe(true);
    expect(element.lastElementChild?.hasAttribute("data-connect")).toBe(true);
    // A connector and a turned box get none.
    const wire: NodeFrame = { ...box("w", 0), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [500, 300]] };
    renderer.setHandles("w");
    renderer.render(frame([box("a", 100), wire]));
    expect(squares()).toHaveLength(0);
    renderer.setHandles("a");
    renderer.render(frame([{ ...box("a", 100), rotate: 30 }]));
    expect(squares()).toHaveLength(0);
    renderer.setHandles(null);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(element.querySelectorAll("[data-handles] rect")).toHaveLength(0);
  });

  test("draws the handles of the route of a connector: its ends, its bends, and one halfway between each two that adds a bend", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(960, 540);
    const wire: NodeFrame = { ...box("w", 0), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [500, 300], [500, 700], [900, 700]], bends: [[500, 300]] };
    expect(routeHandles(wire)).toEqual({ ends: [[100, 300], [900, 700]], bends: [[500, 300]], inserts: [[300, 300], [500, 700]] });
    // Without bends, one handle in the middle of the line drawn.
    expect(routeHandles({ points: [[0, 0], [100, 0], [100, 100]] }).inserts).toEqual([[100, 0]]);
    renderer.setSelection(["w"]);
    renderer.setHandles("w", { route: true });
    renderer.render(frame([box("a", 100), wire]));
    const dots = (mark: string) => [...element.querySelectorAll<SVGCircleElement>(`[data-handles] circle[data-${mark}]`)].filter((_, at) => at % 2 === 1);
    expect(dots("end").map((each) => [each.dataset["end"], each.getAttribute("cx"), each.getAttribute("cy")])).toEqual([["from", "100", "300"], ["to", "900", "700"]]);
    expect(dots("bend").map((each) => [each.dataset["bend"], each.getAttribute("cx"), each.getAttribute("fill")])).toEqual([["0", "500", theme.selection]]);
    expect(dots("insert").map((each) => [each.dataset["insert"], each.getAttribute("cx"), each.getAttribute("cy"), each.getAttribute("opacity")])).toEqual([["0", "300", "300", String(INSERT_HANDLE_OPACITY)], ["1", "500", "700", String(INSERT_HANDLE_OPACITY)]]);
    // A dot of 10 pixels is 20 units across; its target, 24 pixels, 48.
    expect(dots("end")[0]?.getAttribute("r")).toBe(String(ROUTE_HANDLE_PIXELS));
    expect(element.querySelector("[data-handles] circle[data-end]")?.getAttribute("r")).toBe("24");
    expect(dots("end")[0]?.getAttribute("fill")).toBe(theme.canvas);
    expect(element.querySelector("[data-handles] circle[data-end] title")?.textContent).toBe("Start");
    // Without the route asked for, a connector shows none.
    renderer.setHandles("w", { resize: true, rotate: true });
    renderer.render(frame([box("a", 100), wire]));
    expect(element.querySelectorAll("[data-handles] circle")).toHaveLength(0);
  });

  test("draws a ghost faint and marked, and gives a drawing of lines a target over its whole box", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const drawing = { view_box: [0, 0, 120, 80] as [number, number, number, number], stroke_width: 2, paths: [{ d: "M2 2 L118 2 L118 78 L2 78 Z", filled: false, stroked: true }] };
    const outline: NodeFrame = { ...box("rectangle", 1000, []), shape: "asset", asset: "shapes.rectangle", drawing };
    renderer.render(frame([{ ...box("later", 100), opacity: 0.3, ghost: true }, outline]));
    const later = element.querySelector('[data-key="later"]');
    expect(later?.getAttribute("data-ghost")).toBe("true");
    expect(later?.getAttribute("opacity")).toBe("0.3");
    // The drawing fills nothing, so the press inside it lands on the rectangle of its box,
    // painted nowhere but answering the pointer.
    const hit = element.querySelector('[data-key="rectangle"] rect[data-hit]');
    expect([hit?.getAttribute("width"), hit?.getAttribute("height"), hit?.getAttribute("fill"), hit?.getAttribute("pointer-events")]).toEqual(["400", "100", "none", "all"]);
    expect(element.querySelector('[data-key="later"] rect[data-hit]')).toBeNull();
    // Shown again, it is no ghost.
    renderer.render(frame([box("later", 100)]));
    expect(element.querySelector('[data-key="later"]')?.hasAttribute("data-ghost")).toBe(false);
  });

  test("ends a connector with a notched arrowhead TIP_STROKES of its widths long, its turns joined round", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const wire: NodeFrame = { ...box("w", 0, []), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [300, 300], [300, 500], [500, 500]] };
    renderer.render(frame([wire]));
    const line = element.querySelector('[data-key="w"] polyline');
    expect([line?.getAttribute("marker-end"), line?.getAttribute("stroke-linejoin"), line?.getAttribute("stroke-linecap")]).toEqual(["url(#lc-arrow)", "round", "round"]);
    const marker = element.querySelector("#lc-arrow");
    expect([marker?.getAttribute("markerWidth"), marker?.getAttribute("markerHeight")]).toEqual([String(TIP_STROKES), String(TIP_STROKES)]);
    expect(marker?.querySelector("path")?.getAttribute("d")).toBe("M 0 0 L 10 5 L 0 10 L 3 5 z");
  });

  test("draws the line and the two ends a connector or a line asks for", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const points: NodeFrame["points"] = [[100, 300], [500, 300]];
    const wire: NodeFrame = { ...box("w", 0, []), shape: "connector", x: 0, y: 0, width: 0, height: 0, points };
    renderer.render(
      frame([
        wire,
        { ...wire, key: "dotted", line: "dotted", head: "open", tail: "cross" },
        { ...wire, key: "bare", line: "dashed", head: "none" },
        { ...wire, key: "line", shape: "line" },
        { ...wire, key: "two-way", shape: "line", head: "arrow", tail: "arrow" },
      ]),
    );
    const look = (key: string) => {
      const line = element.querySelector(`[data-key="${key}"] polyline, [data-key="${key}"] line`);
      return [line?.getAttribute("stroke-dasharray") ?? "", line?.getAttribute("marker-start") ?? "", line?.getAttribute("marker-end") ?? ""];
    };
    expect(look("w")).toEqual(["", "", "url(#lc-arrow)"]);
    expect(look("dotted")).toEqual([DOTS, "url(#lc-cross)", "url(#lc-open)"]);
    expect(look("bare")[2]).toBe("");
    expect(look("bare")[0]).not.toBe("");
    expect(look("line")).toEqual(["", "", ""]);
    expect(look("two-way")).toEqual(["", "url(#lc-arrow)", "url(#lc-arrow)"]);
  });

  test("draws a sharp box with square corners, a diamond of a canvas round, and multiplies the opacity a canvas writes", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(
      frame([
        { ...box("round", 0, []), x: 0, y: 0, width: 400, height: 200 },
        { ...box("sharp", 0, []), x: 0, y: 300, width: 400, height: 200, edges: "sharp" },
        { ...box("decision", 0, []), shape: "diamond", x: 600, y: 0, width: 400, height: 280, edges: "round", alpha: 0.4 },
        { ...box("mermaid", 0, []), shape: "diamond", x: 600, y: 400, width: 400, height: 280 },
      ]),
    );
    const at = (key: string) => element.querySelector(`[data-key="${key}"]`);
    expect(at("round")?.querySelector("rect")?.getAttribute("rx")).toBe(String(theme.radius));
    expect(at("sharp")?.querySelector("rect")?.hasAttribute("rx")).toBe(false);
    expect(at("decision")?.querySelector("path")?.getAttribute("d")).toBe(roundDiamond(400, 280, theme.radius));
    expect(at("decision")?.querySelector("path")?.getAttribute("d")).toContain(" Q 200 0 ");
    expect(at("decision")?.getAttribute("opacity")).toBe("0.4");
    // A diamond of a Mermaid file writes no edges, and keeps its sharp corners.
    expect(at("mermaid")?.querySelector("path")?.getAttribute("d")).toBe("M 200 0 L 400 140 L 200 280 L 0 140 Z");
    expect(at("mermaid")?.getAttribute("opacity")).toBe("1");
  });

  test("draws a box by hand over its ground, its fill as lines, and goes back to a clean one", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const plain: NodeFrame = { ...box("idea", 0, []), x: 0, y: 0, width: 400, height: 200, fill: "soft-blue", labels: [{ text: "An idea", opacity: 1 }] };
    const soft = tokens.color.soft.blue.$value;
    const look = () => [...(element.querySelector("[data-key='idea']")?.children ?? [])].map((each) => [each.localName, each.getAttribute("fill"), each.getAttribute("stroke")]);
    renderer.render(frame([plain]));
    const clean = look();
    expect(clean[0]).toEqual(["rect", soft, theme.nodeStroke]);
    renderer.render(frame([{ ...plain, hatch: "hachure", hand: "artist", font: "hand" }]));
    // The box keeps its ground, which hides what is behind it and takes the pointer; its fill and its outline are paths over it.
    expect(look().slice(0, 3)).toEqual([["rect", theme.nodeFill, "none"], ["path", "none", soft], ["path", "none", theme.nodeStroke]]);
    expect(element.querySelector("[data-key='idea'] text")?.getAttribute("font-family")).toBe(theme.handFamily);
    const drawn = element.querySelector("[data-key='idea']")?.innerHTML;
    // Moved, it keeps its lines; a spotlight recolors the line drawn.
    renderer.render(frame([{ ...plain, x: 300, hatch: "hachure", hand: "artist", font: "hand" }]));
    expect(element.querySelector("[data-key='idea']")?.innerHTML).toBe(drawn);
    renderer.render(frame([{ ...plain, hatch: "hachure", hand: "artist", focus: true }]));
    expect(look()[2]).toEqual(["path", "none", theme.spotlight]);
    renderer.render(frame([plain]));
    expect(look()).toEqual(clean);
  });

  test("draws a connector by hand, its tip where it was, and writes it in a PDF", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const wire: NodeFrame = { ...box("asks", 0, []), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [500, 300]], hand: "cartoonist" };
    renderer.render(frame([wire]));
    const shape = element.querySelector("[data-key='asks'] polyline");
    expect([shape?.getAttribute("stroke"), shape?.getAttribute("marker-end")]).toEqual(["none", "url(#lc-arrow)"]);
    const line = element.querySelector("[data-key='asks'] path:nth-of-type(2)")?.getAttribute("d") ?? "";
    expect(line.startsWith("M 100 300 C ")).toBe(true);
    expect(line.endsWith(" 500 300")).toBe(true);
    const picture = exportSvg(frame([wire]), theme, { title: "Asks", description: "" }, document);
    expect(() => pdfFromSvg(picture, { title: "Asks", producer: "lonely-chart test" })).not.toThrow();
  });

  test("draws every tip of TIPS in the color of its line, hollow ones filled with the canvas and lines stroked only", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const wire: NodeFrame = { ...box("w", 0, []), shape: "connector", x: 0, y: 0, width: 0, height: 0, points: [[100, 300], [500, 300]] };
    renderer.render(frame(TIPS.map((tip, at) => ({ ...wire, key: tip.head, head: tip.head as "arrow", tail: "circle-outline", stroke: at % 2 === 0 ? "vermilion" : null }))));
    const vermilion = tokens.color.category.vermilion.$value;
    for (const [at, tip] of TIPS.entries()) {
      const line = element.querySelector(`[data-key="${tip.head}"] polyline`);
      const id = /^url\(#([\w-]+)\)$/.exec(line?.getAttribute("marker-end") ?? "")?.[1] ?? "";
      expect(id).toBe(at % 2 === 0 ? `${tip.id}-${vermilion.slice(1).toLowerCase()}` : tip.id);
      const path = element.querySelector(`marker[id="${id}"] path`);
      const ink = at % 2 === 0 ? vermilion : theme.connector;
      expect(path?.getAttribute("d")).toBe(tip.d);
      expect([path?.getAttribute("fill"), path?.getAttribute("stroke")]).toEqual(
        tip.paint === "ink" ? [ink, null] : tip.paint === "outline" ? [theme.canvas, ink] : ["none", ink],
      );
    }
    // The start takes its tip in the same color, the hollow circle filled with the canvas.
    expect(element.querySelector('[data-key="arrow"] polyline')?.getAttribute("marker-start")).toBe(`url(#lc-circle-outline-${vermilion.slice(1).toLowerCase()})`);
  });

  test("stands the words of a box where its text-align and vertical-align say, half their size from the side", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(
      frame([
        box("middle", 0),
        { ...box("top-left", 500), textAlign: "left", verticalAlign: "top" },
        { ...box("bottom-right", 1000), textAlign: "right", verticalAlign: "bottom" },
      ]),
    );
    const place = (key: string) => {
      const text = element.querySelector(`[data-key="${key}"] text`);
      return [text?.getAttribute("x"), text?.getAttribute("y"), text?.getAttribute("text-anchor")];
    };
    // "Label" in a box of 400 by 100 is 38 units high, so it stands 19 from a side.
    expect(labelSize(box("middle", 0))).toBe(38);
    expect(place("middle")).toEqual(["200", "50", "middle"]);
    expect(place("top-left")).toEqual(["19", "38", "start"]);
    expect(place("bottom-right")).toEqual(["381", "62", "end"]);
  });

  test("leaves out the words of the node being typed, and draws them again after", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const nodes = [box("typed", 0), box("other", 500)];
    renderer.render(frame(nodes));
    renderer.setHiddenWords("typed");
    renderer.render(frame(nodes));
    expect(element.querySelector('[data-key="typed"] text')).toBeNull();
    expect(element.querySelector('[data-key="other"] text')?.textContent).toBe("Label");
    renderer.setHiddenWords(null);
    renderer.render(frame(nodes));
    expect(element.querySelector('[data-key="typed"] text')?.textContent).toBe("Label");
  });

  test("takes a press near a connector on a band LINE_HIT_WIDTH pixels wide at every zoom, which a picture leaves out", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const line = { ...box("joins", 0), shape: "connector" as const, points: [[0, 0], [400, 0], [400, 300]] as [number, number][] };
    renderer.render(frame([line]));
    const band = element.querySelector('[data-key="joins"] polyline[data-hit]');
    expect(band?.getAttribute("points")).toBe("0,0 400,0 400,300");
    expect([band?.getAttribute("stroke"), band?.getAttribute("pointer-events"), band?.getAttribute("stroke-width"), band?.getAttribute("vector-effect")]).toEqual(["none", "stroke", String(LINE_HIT_WIDTH), "non-scaling-stroke"]);
  });

  test("colors the words of a text with its stroke, and the words of a box with the theme's text", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([{ ...box("words", 0), shape: "text" as const, stroke: "blue" }, { ...box("boxed", 500), stroke: "blue" }]));
    expect(element.querySelector('[data-key="words"] text')?.getAttribute("fill")).toBe(tokens.color.category.blue.$value);
    expect(element.querySelector('[data-key="boxed"] text')?.getAttribute("fill")).toBe(tokens.color.text.default.$value);
  });

  test("keeps small words TEXT_INSET from the side, and the words of an asset under, over or on its drawing", () => {
    const small = { shape: "rectangle" as const, width: 400, height: 100, textAlign: "left" as const, verticalAlign: "top" as const };
    expect(wordsAt(small, 10)).toEqual({ x: TEXT_INSET, y: TEXT_INSET + 5, anchor: "start" });
    const asset = { shape: "asset" as const, width: 60, height: 70 };
    expect(wordsAt(asset, 20)).toEqual({ x: 30, y: 86, anchor: "middle" });
    expect(wordsAt({ ...asset, verticalAlign: "top" }, 20)).toEqual({ x: 30, y: -16, anchor: "middle" });
    expect(wordsAt({ ...asset, verticalAlign: "middle", textAlign: "left" }, 20)).toEqual({ x: 0, y: 35, anchor: "start" });
  });

  test("gives a text the width that draws its words at their full size, as labelSize measures them", () => {
    const width = textWidth("A browser asks a server", 80);
    expect(width).toBe(687);
    const text = { ...box("t", 0, ["A browser asks a server"]), shape: "text" as const, width, height: 80 };
    expect(labelSize(text)).toBeCloseTo(48, 1);
    // A text that writes its font size is as wide as its words at that size, and keeps it.
    expect(textWidth("A browser asks a server", 80, 24)).toBe(344);
    expect(labelSize({ ...text, fontSize: 24 })).toBe(24);
  });

  test("draws the line of a box dashed or dotted, and the words at the size it writes", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([{ ...box("planned", 0), line: "dashed", fontSize: 56 }, { ...box("outside", 500), line: "dotted" }, box("plain", 1000)]));
    const shape = (key: string) => element.querySelector(`[data-key="${key}"] rect`);
    expect(shape("planned")?.getAttribute("stroke-dasharray")).toBe(DASH);
    expect(shape("outside")?.getAttribute("stroke-dasharray")).toBe(DOTS);
    expect(shape("outside")?.getAttribute("stroke-linecap")).toBe("round");
    expect(shape("plain")?.getAttribute("stroke-dasharray")).toBeNull();
    expect(element.querySelector('[data-key="planned"] text')?.getAttribute("font-size")).toBe("56");
  });

  test("draws a round handle up and to the right of the outline, and turns the outline and the handles with a turned box", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const round = () => [...element.querySelectorAll<SVGCircleElement>("[data-handles] circle[data-handle='rotate']")];
    renderer.setViewport(960, 540);
    renderer.setSelection(["b"]);
    renderer.setHandles("b", { resize: true, rotate: true });
    renderer.render(frame([box("b", 600)]));
    // The outline's top right corner is at 1008, 92; 24 pixels up and right are 48 units each
    // way: the handle's center at 1056, 44, off the middle of the top, where the port stands.
    const [area, dot] = round();
    expect([dot?.getAttribute("cx"), dot?.getAttribute("cy"), dot?.getAttribute("r")]).toEqual([String(1008 + ROTATE_HANDLE_PIXELS * 2), String(92 - ROTATE_HANDLE_PIXELS * 2), "8"]);
    expect(area?.getAttribute("r")).toBe("24");
    expect(area?.getAttribute("cursor")).toBe("grab");
    const stem = element.querySelector("[data-handles] [data-stem]");
    expect([stem?.getAttribute("x1"), stem?.getAttribute("y1")]).toEqual(["1016", "84"]);
    expect(element.querySelector("[data-handles]")?.getAttribute("transform") ?? "").toBe("");
    // Turned by 30 degrees: the outline and the handles turn around the box's center, and the
    // square handles go, since a turned box is not resized from them.
    renderer.render(frame([{ ...box("b", 600), rotate: 30 }]));
    expect(element.querySelector("[data-selection] rect")?.getAttribute("transform")).toBe("rotate(30 800 150)");
    expect(element.querySelector("[data-handles]")?.getAttribute("transform")).toBe("rotate(30 800 150)");
    expect(element.querySelectorAll("[data-handles] rect")).toHaveLength(0);
    expect(round()).toHaveLength(2);
    // Only the kinds asked for.
    renderer.setHandles("b", { resize: true, rotate: false });
    renderer.render(frame([box("b", 600)]));
    expect(round()).toHaveLength(0);
    expect(element.querySelectorAll("[data-handles] rect")).toHaveLength(16);
    renderer.setHandles("b", { resize: false, rotate: false });
    renderer.render(frame([box("b", 600)]));
    expect(element.querySelectorAll("[data-handles] *")).toHaveLength(0);
  });

  test("draws the four ports of a box beyond its handles, which stay, the line of a drag and the place to drop", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(960, 540);
    renderer.setSelection(["b"]);
    renderer.setHandles("b");
    renderer.setConnecting({ from: "b" });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    const dots = [...element.querySelectorAll<SVGCircleElement>("[data-connect] circle[data-port]")].filter((_, at) => at % 2 === 1);
    expect(dots.map((dot) => dot.getAttribute("data-port"))).toEqual([...PORTS]);
    // Two units a pixel: the outline stands 8 units outside the box, and a port of a box that
    // shows its handles 56 more, beyond the targets of the handles.
    expect(dots.map((dot) => [dot.getAttribute("cx"), dot.getAttribute("cy")])).toEqual([
      ["800", "36"],
      ["1064", "150"],
      ["800", "264"],
      ["536", "150"],
    ]);
    expect(dots[0]?.getAttribute("r")).toBe(String(PORT_PIXELS));
    expect(element.querySelector("[data-connect] circle[data-port='n']")?.getAttribute("cursor")).toBe("crosshair");
    // Inside each dot, an arrow points away from the box: a click adds a connected copy that way.
    expect(element.querySelector("[data-connect] path[data-port-arrow='e']")?.getAttribute("d")).toBe(portArrow("e", 1064, 150, PORT_PIXELS / 2));
    expect(element.querySelector("[data-connect] path[data-port-arrow='e']")?.getAttribute("pointer-events")).toBe("none");
    // The handles stay, so the box under the pointer can be resized.
    expect(element.querySelectorAll("[data-handles] rect")).toHaveLength(16);
    expect(element.querySelector<SVGLineElement>("[data-connect-line]")?.getAttribute("display")).toBe("none");
    renderer.setConnecting({ from: "b", port: "e", to: [1300, 160], target: "c" });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    const line = element.querySelector<SVGLineElement>("[data-connect-line]");
    expect([line?.getAttribute("x1"), line?.getAttribute("y1"), line?.getAttribute("x2"), line?.getAttribute("y2")]).toEqual(["1064", "150", "1300", "160"]);
    const drop = element.querySelector<SVGRectElement>("[data-drop-target]");
    expect([drop?.getAttribute("x"), drop?.getAttribute("display"), drop?.getAttribute("stroke-width")]).toEqual(["1192", "inline", "3"]);
    renderer.setConnecting(null);
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    expect(element.querySelectorAll("[data-connect] *")).toHaveLength(0);
    expect(element.querySelectorAll("[data-handles] rect")).toHaveLength(16);
    // A box without handles shows its ports closer, 28 units outside its outline.
    renderer.setHandles(null);
    renderer.setConnecting({ from: "b" });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    expect(element.querySelector("[data-connect] circle[data-port='n']")?.getAttribute("cy")).toBe("64");
  });

  test("draws the route a connection will take, the middles of the target's sides, and the copy a drop on no box adds", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(960, 540);
    // Over Box c, fixed to its left side: the route in place of the straight line, and four
    // points, the left one filled and larger.
    renderer.setConnecting({ from: "b", port: "e", to: [1190, 150], target: "c", side: "left", route: [[1000, 150], [1194, 150]] });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    expect(element.querySelector("[data-connect-line]")?.getAttribute("display")).toBe("none");
    const route = element.querySelector("[data-connect-route]");
    expect([route?.getAttribute("points"), route?.getAttribute("display"), route?.getAttribute("stroke-dasharray")]).toEqual(["1000,150 1194,150", "inline", "6 4"]);
    const points = [...element.querySelectorAll<SVGCircleElement>("[data-side-point]")];
    expect(points.map((point) => [point.getAttribute("data-side-point"), point.getAttribute("cx"), point.getAttribute("cy"), point.getAttribute("data-chosen")])).toEqual([
      ["top", "1400", "100", "false"],
      ["right", "1600", "150", "false"],
      ["bottom", "1400", "200", "false"],
      ["left", "1200", "150", "true"],
    ]);
    // Two units a pixel: the chosen point is 12 pixels across, the others 8.
    expect([points[3]?.getAttribute("r"), points[0]?.getAttribute("r")]).toEqual([String(SIDE_POINT_CHOSEN_PIXELS), String(SIDE_POINT_PIXELS)]);
    expect(element.querySelector("[data-drop-ghost]")?.getAttribute("display")).toBe("none");
    // Over no box: the copy a drop adds, dashed, and no target.
    renderer.setConnecting({ from: "b", port: "s", to: [800, 500], target: null, route: [[800, 200], [800, 444]], ghost: { x: 600, y: 450, width: 400, height: 100 } });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    const ghost = element.querySelector("[data-drop-ghost]");
    expect(["x", "y", "width", "height", "display", "stroke-dasharray"].map((name) => ghost?.getAttribute(name))).toEqual(["600", "450", "400", "100", "inline", "6 4"]);
    expect(element.querySelector("[data-drop-target]")?.getAttribute("display")).toBe("none");
    expect([...element.querySelectorAll("[data-side-point]")].map((point) => point.getAttribute("display"))).toEqual(["none", "none", "none", "none"]);
    // An end of a connector dragged onto Box c: its sides, with no port over the tip.
    renderer.setConnecting({ from: "c", target: "c", side: null });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    expect(element.querySelector("[data-connect] circle[data-port]")?.parentElement?.getAttribute("display")).toBe("none");
    expect(element.querySelector("[data-side-point='top']")?.getAttribute("display")).toBe("inline");
  });

  test("draws the grid of a drag behind the nodes and its guides over them, in the guide color", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(960, 540);
    renderer.setGuides({
      grid: 20,
      lines: [
        { kind: "line", x1: 600, y1: 0, x2: 600, y2: 400 },
        { kind: "gap", x1: 1000, y1: 150, x2: 1200, y2: 150 },
      ],
    });
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    const grid = element.querySelector<SVGRectElement>("[data-grid]");
    expect([grid?.getAttribute("display"), grid?.getAttribute("fill"), grid?.getAttribute("width")]).toEqual(["inline", "url(#lc-grid)", "1920"]);
    expect(element.querySelector("#lc-grid")?.getAttribute("width")).toBe("20");
    // Two units a pixel: a dot of 1.5 pixels has a radius of 1.5 units.
    expect(element.querySelector("#lc-grid circle")?.getAttribute("r")).toBe("1.5");
    // The grid is behind the nodes, the guides over them.
    const order = [...element.children].map((child) => (child as SVGElement).dataset["grid"] !== undefined ? "grid" : (child as SVGElement).dataset["guides"] !== undefined ? "guides" : child.querySelector("[data-key]") ? "nodes" : "");
    expect(order.indexOf("grid")).toBeLessThan(order.indexOf("nodes"));
    expect(order.indexOf("guides")).toBeGreaterThan(order.indexOf("nodes"));
    const lines = [...element.querySelectorAll<SVGLineElement>("[data-guides] line")];
    expect(lines.map((line) => line.dataset["guide"])).toEqual(["line", "gap", "tick", "tick"]);
    expect(lines.every((line) => line.getAttribute("stroke") === theme.guide)).toBe(true);
    // A tick of 4 pixels each side, 8 units at two units a pixel, across each end of the gap.
    expect([lines[2]?.getAttribute("y1"), lines[2]?.getAttribute("y2")]).toEqual(["142", "158"]);
    renderer.setGuides(null);
    renderer.render(frame([box("b", 600), box("c", 1200)]));
    expect(element.querySelector("[data-grid]")?.getAttribute("display")).toBe("none");
    expect(element.querySelectorAll("[data-guides] *")).toHaveLength(0);
  });

  test("removes what the frame no longer has and keeps the order of the frame", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([box("a", 0), box("b", 500), box("c", 1000)]));
    renderer.render(frame([box("c", 1000), box("a", 0)]));
    const keys = [...element.querySelectorAll("[data-key]")].map((g) => g.getAttribute("data-key"));
    expect(keys).toEqual(["c", "a"]);
  });

  test("does not draw a node outside the camera", () => {
    const renderer = createRenderer(svg(), theme);
    renderer.render(frame([box("in", 100), box("out", 5000)]));
    expect(renderer.drawn).toBe(1);
  });

  test("does not draw a label too small to read", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    // 1920 scene units on 1920 pixels: a label of 38 units is 38 pixels.
    renderer.setViewport(1920, 1080);
    renderer.render(frame([box("a", 100)]));
    expect(element.querySelectorAll("text")).toHaveLength(1);
    // On 100 pixels the same label would be 2 pixels high.
    renderer.setViewport(100, 56);
    renderer.render(frame([box("a", 100)]));
    expect(element.querySelectorAll("text")).toHaveLength(0);
    expect(38 * (100 / 1920)).toBeLessThan(SMALLEST_LABEL_PIXELS);
  });

  test("writes a title that looks like markup as text", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([box("a", 100, ['<img src=x onerror="alert(1)">'])]));
    expect(element.querySelector("img")).toBeNull();
    expect(element.querySelector("text")?.textContent).toBe('<img src=x onerror="alert(1)">');
  });

  test("draws the last scene of the OSI model with its connectors and the focus of its spotlight", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["osi-model"] as string) as Plan);
    const path = pathTo(index.story("main"), "what-tcp-ip-implements") as string[];
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(1920, 1080);
    renderer.render(frameAt(index, { story: "main", path, timeMs: 5200 }));
    expect(element.querySelectorAll("polyline:not([data-hit])")).toHaveLength(7);
    const internet = element.querySelector('[data-key="internet"] rect');
    expect(internet?.getAttribute("stroke")).toBe(theme.focus);
    const texts = [...element.querySelectorAll("text")].map((t) => t.textContent);
    expect(texts).toContain("Internet: IP");
    expect(texts).toContain("covers");
  });

  test("draws a Draw.io view as its file draws it: a store, rounded corners, wrapped labels, the ends and the dots of its lines", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["drawio-routes"] as string) as Plan);
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(1920, 1080);
    renderer.render(frameAt(index, { story: "main", path: ["the-request", "the-payment"], timeMs: 5000 }));
    // The ledger is a store: a body and a lid.
    expect(element.querySelector('[data-key="ledger"] path')?.getAttribute("d")).toBe(cylinderPath(200, 240));
    // A rounded box of Draw.io has corners of 15% of its shorter side, not a pill's.
    expect(element.querySelector('[data-key="payment"] rect')?.getAttribute("rx")).toBe("18");
    // The line to the ledger is dotted, with a round start and a hollow diamond at its end.
    const records = element.querySelector('[data-key="records"] polyline');
    expect(records?.getAttribute("stroke-dasharray")).toBe(DOTS);
    expect(records?.getAttribute("marker-start")).toBe("url(#lc-circle)");
    expect(records?.getAttribute("marker-end")).toBe("url(#lc-hollow-diamond)");
    // The note's label wraps to its box, a text a line; the lane's title stands at its top.
    const note = [...element.querySelectorAll('[data-key="refunds/~note"] text')].map((text) => text.textContent);
    expect(note).toEqual(["Only paid orders", "are refunded."]);
    const title = element.querySelector('[data-key="refunds/~support-lane"] text');
    expect(Number(title?.getAttribute("y"))).toBeLessThan(60);
    // A label of a line keeps the line under it, on a halo of the ground.
    const yes = element.querySelector('[data-key="approves"] text');
    expect(yes?.textContent).toBe("yes");
    expect(yes?.getAttribute("paint-order")).toBe("stroke");
  });

  test("draws an Excalidraw view with Excalidraw's corners and its frame's title at its top", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["excalidraw-view"] as string) as Plan);
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(1920, 1080);
    renderer.render(frameAt(index, { story: "main", path: ["the-request", "the-decision"], timeMs: 5000 }));
    // "Pay back" is 180 by 90: corners of a quarter of its shorter side, as Excalidraw rounds it.
    expect(element.querySelector('[data-key="payment"] rect')?.getAttribute("rx")).toBe("22.5");
    // The frame's title is its name without the tag `#journey`.
    expect(element.querySelector('[data-key="journey/~journey"] text')?.textContent).toBe("Refund journey");
  });

  test("draws a BPMN view in its notation: events, markers, titles along a pool and labels under events", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["bpmn-view"] as string) as Plan);
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(1920, 1080);
    renderer.render(frameAt(index, { story: "main", path: ["the-request", "the-decision", "the-return", "the-payment"], timeMs: 9000 }));
    // The end event is a circle with a thick outline.
    const end = element.querySelector('[data-key="process/~EndEvent_closed"] ellipse');
    expect(end?.getAttribute("rx")).toBe(end?.getAttribute("ry"));
    expect(Number(end?.getAttribute("stroke-width"))).toBeGreaterThan(Number(element.querySelector('[data-key="request"] ellipse')?.getAttribute("stroke-width")));
    // The boundary timer does not interrupt: its two outlines are dashed, with a clock inside.
    const timer = element.querySelectorAll('[data-key="process/~Event_reminder"] path');
    expect(timer[0]?.getAttribute("stroke-dasharray")).toBe("10 6");
    expect(timer[1]?.getAttribute("d")).not.toBe("");
    // The pool writes its title along its left side, read from bottom to top.
    const shop = element.querySelector('[data-key="process/~Participant_shop"] text');
    expect(shop?.textContent).toBe("Shop");
    expect(shop?.getAttribute("transform")).toMatch(/^rotate\(-90 /);
    // The closed pool has square corners.
    expect(element.querySelector('[data-key="process/~Participant_customer"] rect')?.getAttribute("rx")).toBeNull();
    // The start event's label stands under it.
    const label = element.querySelector('[data-key="request"] text');
    const circle = element.querySelector('[data-key="request"] ellipse');
    expect(Number(label?.getAttribute("y"))).toBeGreaterThan(Number(circle?.getAttribute("cy")) + Number(circle?.getAttribute("ry")));
  });

  test("wraps the label of a box of a drawing between words, at the largest size that fits", () => {
    const note = { shape: "note" as const, width: 320, height: 160, labels: [{ text: "Only paid orders are refunded.", opacity: 1 }] };
    expect(wrappedLabel(note)).toEqual({ size: 28, lines: ["Only paid orders", "are refunded."] });
    // Its own lines are kept, and a small box shrinks the text before it overflows.
    expect(wrappedLabel({ ...note, labels: [{ text: "Ask for\na refund", opacity: 1 }] }).lines).toEqual(["Ask for", "a refund"]);
    const small = wrappedLabel({ ...note, width: 120, height: 40 });
    expect(small.size).toBeLessThan(28);
  });

  test("draws an asset fitted into its box, in its stroke, with its label under it", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["asset-on-a-canvas"] as string) as Plan);
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(960, 400);
    renderer.render(frameAt(index, { story: "main", path: ["ask"], timeMs: 5000 }));
    const server = element.querySelector('[data-key="server"]');
    const paths = [...(server?.querySelectorAll("g > path") ?? [])];
    // The server of the set is nine paths: its frame, two lines, three dots and three slots.
    expect(paths).toHaveLength(9);
    // 101 by 120 fitted into 120 by 140: scaled by 140/120, centered across.
    const frame = paths[0]?.getAttribute("d") ?? "";
    expect(frame.startsWith("M")).toBe(true);
    expect(frame).not.toMatch(/[AHVSQ]/);
    expect(paths[0]?.getAttribute("stroke")).toBe(theme.nodeStroke);
    expect(paths[0]?.getAttribute("fill")).toBe("none");
    // The dots are filled with the color of the line.
    expect(paths[3]?.getAttribute("fill")).toBe(theme.nodeStroke);
    const label = server?.querySelector("text");
    expect(label?.textContent).toBe("Server");
    expect(Number(label?.getAttribute("y"))).toBeGreaterThan(140);
    // The lock writes the word accent, so it is drawn in the accent color of the theme.
    const lock = element.querySelector('[data-key="request/lock"] g > path');
    expect(lock?.getAttribute("stroke")).toBe(tokens.color.accent.$value);
    expect(element.querySelector("[style]")).toBeNull();
  });

  test("draws a logo of lonely-chart/logos, which records no owner, in its color, the near-black of Kafka on a plate in the dark", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["product-logos"] as string) as Plan);
    const drawn = (tokensOfTheme: typeof tokens) => {
      const element = svg();
      const renderer = createRenderer(element, themeFromTokens(tokensOfTheme));
      renderer.setViewport(1000, 460);
      renderer.render(frameAt(index, { story: "main", path: ["order"], timeMs: 5000 }));
      return element;
    };
    const light = drawn(tokens);
    expect(light.querySelector('[data-key="store"] g > path')?.getAttribute("fill")).toBe("#4169E1");
    expect(light.querySelector('[data-key="cluster"] g > path')?.getAttribute("fill")).toBe("#326CE5");
    expect(light.querySelector('[data-key="events"] g > rect')?.getAttribute("display")).toBe("none");
    const dark = drawn(darkTokens);
    expect(dark.querySelector('[data-key="events"] g > path')?.getAttribute("fill")).toBe("#231F20");
    expect(dark.querySelector('[data-key="events"] g > rect')?.getAttribute("display")).not.toBe("none");
  });

  test("draws a drawing that keeps its colors with each path in its own, the icons of three clouds and a logo of two colors", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["cloud-icons"] as string) as Plan);
    const drawn = (scene: string) => {
      const element = svg();
      const renderer = createRenderer(element, themeFromTokens(darkTokens));
      renderer.setViewport(1100, 480);
      renderer.render(frameAt(index, { story: "main", path: [scene], timeMs: 5000 }));
      return (key: string) => [...element.querySelectorAll(`[data-key="${key}"] g > path`)].map((path) => path.getAttribute("fill"));
    };
    const order = drawn("order");
    // The orange of the compute services of AWS, and the white of the function drawn on it.
    expect(order("handler")).toEqual(expect.arrayContaining(["#ED7100", "#FFFFFF"]));
    // Python is the blue and the yellow of its owner, whatever the dark theme gives a line.
    const python = new Set(order("code"));
    expect(python.size).toBeGreaterThanOrEqual(2);
    expect([...python].every((fill) => /^#[0-9A-F]{6}$/.test(fill ?? ""))).toBe(true);
    // A gradient of Azure is drawn in the mean color of its stops: one color a path.
    const events = drawn("events");
    expect(events("hub").length).toBeGreaterThan(0);
    expect(events("hub").every((fill) => fill === "none" || /^#[0-9A-F]{6}$/.test(fill ?? ""))).toBe(true);
    expect(new Set(events("warehouse")).size).toBeGreaterThanOrEqual(2);
  });

  test("draws the mark of a product in its owner's color, on a plate only where the canvas hides it", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["product-mark"] as string) as Plan);
    const drawn = (tokensOfTheme: typeof tokens) => {
      const element = svg();
      const renderer = createRenderer(element, themeFromTokens(tokensOfTheme));
      renderer.setViewport(960, 400);
      renderer.render(frameAt(index, { story: "main", path: ["write"], timeMs: 5000 }));
      return element;
    };
    const light = drawn(tokens);
    const kafka = light.querySelector('[data-key="broker"]');
    const mark = kafka?.querySelector("g > path");
    // The black of the Kafka mark, whatever the theme gives a line.
    expect(mark?.getAttribute("fill")).toBe("#231F20");
    expect(mark?.getAttribute("stroke")).toBe("none");
    // It has 15.1:1 against the light canvas, so it stands on no plate.
    expect(kafka?.querySelector("g > rect")?.getAttribute("display")).toBe("none");
    // A concept of the same set takes the accent color its appearance writes.
    expect(light.querySelector('[data-key="orders"] g > path')?.getAttribute("stroke")).toBe(tokens.color.accent.$value);

    const dark = drawn(darkTokens);
    const darkKafka = dark.querySelector('[data-key="broker"]');
    expect(darkKafka?.querySelector("g > path")?.getAttribute("fill")).toBe("#231F20");
    // On the dark canvas the black has 1.1:1, so the mark stands on a plate of the text color.
    const plate = darkKafka?.querySelector("g > rect");
    expect(plate?.hasAttribute("display")).toBe(false);
    expect(plate?.getAttribute("fill")).toBe(darkTokens.color.text.default.$value);
    // The plate and the mark's clear space stay inside the box of 200 by 100, which selection
    // and layout read.
    const [x = 0, y = 0, width = 0, height = 0] = ["x", "y", "width", "height"].map((name) => Number(plate?.getAttribute(name)));
    expect(width).toBeGreaterThan(0);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(200);
    expect(y + height).toBeLessThanOrEqual(100);
    // The mark has the same size in both themes, plate or not.
    expect(darkKafka?.querySelector("g > path")?.getAttribute("d")).toBe(mark?.getAttribute("d"));
  });

  test("measures a mark against the background of its view, and rings it in the spotlight", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["product-mark"] as string) as Plan);
    const frame = frameAt(index, { story: "main", path: ["write"], timeMs: 5000 });
    const element = svg();
    const renderer = createRenderer(element, themeFromTokens(tokens));
    renderer.setViewport(960, 400);
    // A view of a dark background in the light theme hides the black mark: it takes the plate
    // of the theme's color farthest from black, the light canvas.
    renderer.render({ ...frame, background: documentPaint("#1A1A1A") });
    const plate = element.querySelector('[data-key="broker"] g > rect');
    expect(plate?.hasAttribute("display")).toBe(false);
    expect(plate?.getAttribute("fill")).toBe(tokens.color.canvas.$value);
    // In the spotlight a mark keeps its color, and a ring of the spotlight color shows it.
    renderer.render({ ...frame, nodes: frame.nodes.map((node) => (node.key === "broker" ? { ...node, focus: true } : node)) });
    const ring = element.querySelector('[data-key="broker"] g > rect');
    expect(ring?.hasAttribute("display")).toBe(false);
    expect(ring?.getAttribute("fill")).toBe("none");
    expect(ring?.getAttribute("stroke")).toBe(themeFromTokens(tokens).spotlight);
    expect(element.querySelector('[data-key="broker"] g > path')?.getAttribute("fill")).toBe("#231F20");
  });

  test("draws a badge as the product's name on its color, in black or white, outlined where the canvas hides it", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["name-badges"] as string) as Plan);
    const drawn = (tokensOfTheme: typeof tokens) => {
      const element = svg();
      const renderer = createRenderer(element, themeFromTokens(tokensOfTheme));
      renderer.setViewport(1000, 460);
      renderer.render(frameAt(index, { story: "main", path: ["order"], timeMs: 5000 }));
      return element;
    };
    const light = drawn(tokens);
    const postgres = light.querySelector('[data-key="store"] g');
    const box = postgres?.querySelector("rect");
    const name = postgres?.querySelector("text");
    // The blue of PostgreSQL, with the name in white, which has 5.0:1 on it.
    expect(box?.getAttribute("fill")).toBe("#4169E1");
    expect(name?.textContent).toBe("PostgreSQL");
    expect(name?.getAttribute("fill")).toBe("#FFFFFF");
    expect(name?.getAttribute("stroke")).toBe("none");
    // The blue stands out from the light canvas, so the badge has no outline.
    expect(box?.getAttribute("stroke")).toBe("none");
    // The badge keeps the proportions of its frame, 152 by 40, inside the box of 240 by 56,
    // and is as round as it is high.
    const [x = 0, width = 0, height = 0] = ["x", "width", "height"].map((key) => Number(box?.getAttribute(key)));
    expect(height).toBe(56);
    expect(width).toBeCloseTo((152 / 40) * 56, 0);
    expect(x).toBeCloseTo((240 - width) / 2, 0);
    expect(box?.getAttribute("rx")).toBe("28");
    // AWS has no color of its own: a box of the theme, with the name in the theme's text.
    const aws = light.querySelector('[data-key="cloud"] g');
    expect(aws?.querySelector("rect")?.getAttribute("fill")).toBe(theme.nodeFill);
    expect(aws?.querySelector("rect")?.getAttribute("stroke")).toBe(theme.nodeStroke);
    expect(aws?.querySelector("text")?.getAttribute("fill")).toBe(theme.text);
    // A badge has no paths.
    expect(postgres?.querySelector("path")).toBeNull();

    // On the dark canvas the near-black of Kafka has 1.1:1, so the badge takes an outline; its
    // name stays white.
    const dark = drawn(darkTokens);
    const kafka = dark.querySelector('[data-key="events"] g');
    expect(kafka?.querySelector("rect")?.getAttribute("fill")).toBe("#231F20");
    expect(kafka?.querySelector("rect")?.getAttribute("stroke")).toBe(themeFromTokens(darkTokens).nodeStroke);
    expect(kafka?.querySelector("text")?.getAttribute("fill")).toBe("#FFFFFF");
    expect(light.querySelector('[data-key="events"] g rect')?.getAttribute("stroke")).toBe("none");
  });

  test("rings a badge in the spotlight, and draws a drawing again after a badge in the same box", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["name-badges"] as string) as Plan);
    const frame = frameAt(index, { story: "main", path: ["order"], timeMs: 5000 });
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(1000, 460);
    renderer.render({ ...frame, nodes: frame.nodes.map((node) => (node.key === "store" ? { ...node, focus: true } : node)) });
    const box = element.querySelector('[data-key="store"] g > rect');
    expect(box?.getAttribute("stroke")).toBe(theme.spotlight);
    expect(box?.getAttribute("fill")).toBe("#4169E1");
    // The same box, now drawn by a drawing: the badge's name is gone and its paths are drawn.
    const drawing = { view_box: [0, 0, 10, 10] as [number, number, number, number], stroke_width: 1, paths: [{ d: "M0 0 L10 10", filled: false, stroked: true }] };
    renderer.render({
      ...frame,
      nodes: frame.nodes.map((node) => {
        if (node.key !== "store") return node;
        const { badge: _, ...rest } = node;
        return { ...rest, drawing };
      }),
    });
    const group = element.querySelector('[data-key="store"] g');
    expect(group?.querySelector("text")).toBeNull();
    expect(group?.querySelector("path")?.getAttribute("d")).toBeTruthy();
  });

  test("refuses the drawing of an asset that holds path data the compiler does not write", () => {
    expect(fitted("M0 0 L10 10 Z", "shapes.box", 2, 5, 0)).toBe("M5 0 L25 20 Z");
    expect(() => fitted("M0 0 A5 5 0 0 1 10 10", "shapes.box", 1, 0, 0)).toThrow('The drawing of the asset "shapes.box" holds path data the renderer does not draw');
  });
});

function path(key: string, change: Partial<PathMark> = {}): PathMark {
  return { kind: "path", key, d: "M0 0L10 0L10 5Z", fill: BLUE, fillOpacity: 0, stroke: BLUE, strokeOpacity: 1, strokeWidth: 5.4, dash: null, ...change };
}

function words(key: string, change: Partial<TextMark> = {}): TextMark {
  return {
    kind: "text",
    key,
    text: "clock",
    matrix: [0.5, 0, 0, 0.5, 960, 540],
    fontSize: 100,
    family: "sans",
    weight: "normal",
    italic: false,
    fill: token("text.default"),
    opacity: 1,
    drawn: 1,
    ...change,
  };
}

function marked(marks: Mark[], background: Frame["background"] = null): Frame {
  return { view: null, camera: { x: 0, y: 0, width: 1920, height: 1080 }, background, nodes: [], marks };
}

describe("the marks of a timeline", () => {
  test("a path is one element with the paints of the theme, kept from frame to frame", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(marked([path("shape")]));
    const first = element.querySelector('path[data-key="shape"]');
    expect(first?.getAttribute("d")).toBe("M0 0L10 0L10 5Z");
    expect(first?.getAttribute("stroke")).toBe("#0072b2");
    expect(first?.getAttribute("stroke-width")).toBe("5.4");
    expect(first?.getAttribute("fill")).toBe("none");
    expect(first?.hasAttribute("stroke-opacity")).toBe(false);
    renderer.render(marked([path("shape", { d: "M0 0L20 0", fillOpacity: 0.5, strokeOpacity: 0.25, dash: [8, 4] })]));
    const second = element.querySelector('path[data-key="shape"]');
    expect(second).toBe(first);
    expect(second?.getAttribute("d")).toBe("M0 0L20 0");
    expect(second?.getAttribute("fill")).toBe("#0072b2");
    expect(second?.getAttribute("fill-opacity")).toBe("0.5");
    expect(second?.getAttribute("stroke-opacity")).toBe("0.25");
    expect(second?.getAttribute("stroke-dasharray")).toBe("8 4");
    expect(renderer.drawn).toBe(1);
  });

  test("a path with no stroke has no stroke attributes", () => {
    const element = svg();
    createRenderer(element, theme).render(marked([path("dot", { strokeWidth: 0, fillOpacity: 1 })]));
    const dot = element.querySelector('path[data-key="dot"]');
    expect(dot?.hasAttribute("stroke")).toBe(false);
    expect(dot?.hasAttribute("stroke-width")).toBe(false);
    expect(dot?.hasAttribute("fill-opacity")).toBe(false);
  });

  test("a mix of two paints is resolved with the theme, and again in another theme", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const frame = marked([path("shape", { stroke: mixPaint(BLUE, ORANGE, 0.5) })], token("panel"));
    renderer.render(frame);
    // Halfway between #0072b2 and #b35f00.
    expect(element.querySelector('path[data-key="shape"]')?.getAttribute("stroke")).toBe("#5a6959");
    expect(element.querySelector("rect")?.getAttribute("fill")).toBe("#ffffff");
    renderer.setTheme(themeFromTokens(darkTokens));
    renderer.render(frame);
    // Halfway between #5aa9e6 and #e69f00.
    expect(element.querySelector('path[data-key="shape"]')?.getAttribute("stroke")).toBe("#a0a473");
  });

  test("a paint the theme does not have is an error that names its token", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    expect(() => renderer.render(marked([path("shape", { stroke: token("category.pink") })]))).toThrow("`category.pink`");
  });

  test("a text is placed by one matrix around the middle of its baseline, in the font of the theme", () => {
    const element = svg();
    createRenderer(element, theme).render(marked([words("word", { weight: "bold", italic: true }), words("code", { family: "mono", opacity: 0.5 })]));
    const word = element.querySelector('text[data-key="word"]');
    expect(word?.textContent).toBe("clock");
    expect(word?.getAttribute("transform")).toBe("matrix(0.5 0 0 0.5 960 540)");
    expect(word?.getAttribute("text-anchor")).toBe("middle");
    expect(word?.getAttribute("font-size")).toBe("100");
    expect(word?.getAttribute("font-family")).toBe(theme.fontFamily);
    expect(word?.getAttribute("font-weight")).toBe("bold");
    expect(word?.getAttribute("font-style")).toBe("italic");
    expect(word?.getAttribute("fill")).toBe(theme.colors["text.default"]);
    const code = element.querySelector('text[data-key="code"]');
    expect(code?.getAttribute("font-family")).toBe(theme.monoFamily);
    expect(code?.getAttribute("opacity")).toBe("0.5");
    expect(code?.hasAttribute("font-weight")).toBe(false);
  });

  test("a text that is being written shows its first letters and keeps the rest in place", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(marked([words("word", { drawn: 0.5 })]));
    const word = element.querySelector('text[data-key="word"]');
    // Two letters and a half of five: the third is half shown, the rest takes its room unseen.
    expect([...(word?.querySelectorAll("tspan") ?? [])].map((span) => [span.textContent, span.getAttribute("fill-opacity")])).toEqual([
      ["cl", null],
      ["o", "0.5"],
      ["ck", "0"],
    ]);
    expect(word?.textContent).toBe("clock");
    renderer.render(marked([words("word")]));
    expect(word?.querySelector("tspan")).toBeNull();
    expect(word?.textContent).toBe("clock");
  });

  test("a text that looks like markup is written as text", () => {
    const element = svg();
    createRenderer(element, theme).render(marked([words("word", { text: "<script>alert(1)</script>" })]));
    expect(element.querySelector("script")).toBeNull();
    expect(element.querySelector('text[data-key="word"]')?.textContent).toBe("<script>alert(1)</script>");
  });

  test("an image is drawn from the page or from its own address, and from nowhere else", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const image = (href: string): Mark => ({ kind: "image", key: "picture", href, matrix: [1, 0, 0, 1, 10, 20], width: 300, height: 200, opacity: 1, alt: "" });
    renderer.render(marked([image("data:image/png;base64,iVBORw0KGgo=")]));
    const drawn = element.querySelector('image[data-key="picture"]');
    expect(drawn?.getAttribute("width")).toBe("300");
    expect(drawn?.getAttribute("transform")).toBe("matrix(1 0 0 1 10 20)");
    renderer.render(marked([image("pictures/layers.png")]));
    expect(drawn?.getAttribute("href")).toBe("pictures/layers.png");
    // The renderer holds a mark to the same rule as the engine, imageAddress: a backslash, a
    // control character or space at an end could turn a relative address into another host.
    for (const address of ["https://example.com/a.png", "//example.com/a.png", "javascript:alert(1)", "data:text/html,<script>", "data:image/x-icon;base64,AAAB", "/\\example.com/a.png", " //example.com/a.png", "\t//example.com/a.png", "java\nscript:alert(1)", ""]) {
      expect(() => renderer.render(marked([image(address)])), JSON.stringify(address)).toThrow("does not draw");
    }
  });

  test("marks are drawn in the order of the frame, over the nodes, and leave when the frame drops them", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render({ ...marked([path("a"), words("b"), path("c")]), nodes: [box("node", 100)] });
    const keys = () => [...element.querySelectorAll("[data-key]")].map((drawn) => (drawn as SVGElement).dataset["key"]);
    expect(keys()).toEqual(["node", "a", "b", "c"]);
    const a = element.querySelector('[data-key="a"]');
    renderer.render(marked([path("c"), path("a")]));
    expect(keys()).toEqual(["c", "a"]);
    expect(element.querySelector('[data-key="a"]')).toBe(a);
    // A key that changes its kind gets the element of its new kind.
    renderer.render(marked([words("a")]));
    expect(element.querySelector('[data-key="a"]')?.tagName).toBe("text");
    expect(element.querySelector("[style]")).toBeNull();
    renderer.dispose();
    expect(element.childElementCount).toBe(0);
  });
});
