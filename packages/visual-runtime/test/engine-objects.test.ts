import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, test } from "vitest";

import {
  ACCENT,
  Arrow,
  BACKGROUND,
  BLUE,
  Circle,
  DEFAULT_DOT_RADIUS,
  DOWN,
  DoubleArrow,
  Dot,
  FOREGROUND,
  type ImageMark,
  LEFT,
  Line,
  type Mobject,
  ORIGIN,
  PI,
  RIGHT,
  Square,
  Text,
  UP,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  type Vec3,
  VMobject,
  bezier,
  create,
  fadeIn,
  flatProjection,
  rate,
  record,
  vec,
} from "../src/index.ts";
import {
  DiGraph,
  type EdgeKey,
  Graph,
  type LayoutName,
  type LayoutOptions,
  balancedTree,
  completeGraph,
  computeLayout,
  cycleGraph,
  gridGraph,
  pathGraph,
} from "../src/mobject/graph.ts";
import { ImageMobject, imageAddress } from "../src/mobject/image.ts";
import { AnnotationDot, BoxedLabel, LabeledArrow, LabeledDot, LabeledLine } from "../src/mobject/labeled.ts";
import { ArcPolygon, ConvexHull, CurvesAsSubmobjects, Cutout, Polygram, VDict } from "../src/mobject/polygram.ts";
import { MAX_SVG_ELEMENTS, SvgMobject, SvgPath } from "../src/mobject/svg.ts";
import {
  ArrowTip,
  arrowCircleFilledTip,
  arrowCircleTip,
  arrowSquareFilledTip,
  arrowSquareTip,
  arrowTriangleFilledTip,
  arrowTriangleTip,
  setArrowTip,
  stealthTip,
  unitTipPoints,
} from "../src/mobject/tips.ts";

const near = (a: Vec3, b: Vec3, digits = 6): void => {
  expect(a[0]).toBeCloseTo(b[0], digits);
  expect(a[1]).toBeCloseTo(b[1], digits);
  expect(a[2]).toBeCloseTo(b[2], digits);
};

const VERTICES = ["a", "b", "c", "d", "e"];
const TREE: EdgeKey[] = [
  ["a", "b"],
  ["a", "c"],
  ["b", "d"],
  ["b", "e"],
];

describe("graphs", () => {
  const layouts: Array<[string, LayoutOptions]> = [
    ["circular", { layout: "circular" }],
    ["spring", { layout: "spring" }],
    ["spring with a seed", { layout: "spring", seed: 7 }],
    ["tree", { layout: "tree", rootVertex: "a" }],
    ["tree that grows up", { layout: "tree", rootVertex: "a", orientation: "up", vertexSpacing: [1, 0.5] }],
    ["partite", { layout: "partite", partitions: [["a"], ["b", "c"]] }],
    ["shell", { layout: "shell", shells: [["a"], ["b", "c", "d", "e"]] }],
    ["spiral", { layout: "spiral" }],
    ["random", { layout: "random", seed: 3 }],
    ["a map", { layout: new Map(VERTICES.map((key, at) => [key, [at, at * at, 0] as Vec3])) }],
    ["a record", { layout: { a: [0, 0, 0], b: [1, 0, 0], c: [0, 1, 0], d: [1, 1, 0], e: [2, 2, 0] } }],
    ["a function", { layout: ({ vertices }) => new Map(vertices.map((key, at) => [key, [at, -at, 0] as Vec3])) }],
  ];

  test.each(layouts)("the %s layout gives each vertex a place of its own, the same on two runs", (_, options) => {
    const first = new Graph([...VERTICES], [...TREE], options);
    const second = new Graph([...VERTICES], [...TREE], options);
    const places = VERTICES.map((key) => first.vertex(key).getCenter());
    VERTICES.forEach((key, at) => near(second.vertex(key).getCenter(), places[at] as Vec3, 9));
    for (let i = 0; i < places.length; i += 1) {
      for (let j = i + 1; j < places.length; j += 1) expect(vec.distance(places[i] as Vec3, places[j] as Vec3)).toBeGreaterThan(1e-3);
    }
  });

  test("a layout reaches as far as its scale, along each axis when two are given", () => {
    const circle = new Graph([...VERTICES], [], { layout: "circular", layoutScale: 3 });
    for (const key of VERTICES) expect(vec.norm(circle.vertex(key).getCenter())).toBeCloseTo(3, 6);
    const places = computeLayout(VERTICES, TREE, { layout: "spring", layoutScale: [4, 1] });
    expect(Math.max(...[...places.values()].map((p) => Math.abs(p[0])), ...[...places.values()].map((p) => Math.abs(p[1]) * 4))).toBeCloseTo(4, 6);
    const tree = computeLayout(VERTICES, TREE, { layout: "tree", rootVertex: "a", layoutScale: 2 });
    // The root is at the top, and the tree is four units across at most.
    expect((tree.get("a") as Vec3)[1]).toBeCloseTo(2, 6);
    expect((tree.get("d") as Vec3)[1]).toBeCloseTo(-2, 6);
    const randoms = [...computeLayout(VERTICES, [], { layout: "random", layoutScale: 1 }).values()];
    for (const place of randoms) expect(Math.max(Math.abs(place[0]), Math.abs(place[1]))).toBeLessThanOrEqual(1);
    const seeded = (seed: number) => JSON.stringify([...computeLayout(VERTICES, [], { layout: "random", seed })]);
    expect(seeded(1)).toBe(seeded(1));
    expect(seeded(1)).not.toBe(seeded(2));
  });

  test("an edge joins the rims of its two vertices, and lies under them", () => {
    const graph = new Graph(["a", "b"], [["a", "b"]], {
      layout: { a: [-1, 0, 0], b: [2, 4, 0] },
      vertexConfig: { radius: 0.5 },
    });
    const edge = graph.edge("a", "b");
    expect(edge).toBeInstanceOf(Line);
    const direction = vec.normalize([3, 4, 0]);
    near(edge.getStart(), vec.add([-1, 0, 0], vec.scale(direction, 0.5)));
    near(edge.getEnd(), vec.sub([2, 4, 0], vec.scale(direction, 0.5)));
    expect(graph.submobjects[0]).toBe(edge);
    // The same edge either way round in a graph that is not directed.
    expect(graph.edge("b", "a")).toBe(edge);
    expect(graph.hasEdge("b", "a")).toBe(true);
  });

  test("a directed edge is an arrow whose tip stops at the rim of the vertex it points at", () => {
    const graph = new DiGraph(["a", "b"], [["a", "b"]], { layout: { a: [0, 0, 0], b: [4, 0, 0] }, vertexConfig: { radius: 0.5 } });
    const edge = graph.edge("a", "b") as Arrow;
    expect(edge).toBeInstanceOf(Arrow);
    expect(edge.getStart()[0]).toBeCloseTo(0.5, 6);
    expect(edge.tip.points[0]?.[0]).toBeCloseTo(3.5, 6);
    // The line ends at the base of the tip.
    expect(edge.getEnd()[0]).toBeCloseTo(3.5 - 0.25, 6);
    expect(edge.tip.getLeft()[0]).toBeCloseTo(3.25, 6);
    expect(() => graph.edge("b", "a")).toThrow('no edge ("b", "a")');
  });

  test("a directed edge takes a tip of its own and a bend, so that two edges do not lie on each other", () => {
    const graph = new DiGraph([1, 2], [[1, 2], [2, 1]], { layout: { 1: [-2, 0, 0], 2: [2, 0, 0] }, edgeConfig: { pathArc: 0.6, tipShape: stealthTip } });
    const there = graph.edge(1, 2) as Arrow;
    const back = graph.edge(2, 1) as Arrow;
    expect(there.tip).toBeInstanceOf(ArrowTip);
    // The two arcs bend to opposite sides.
    expect(Math.sign(there.pointFromProportion(0.5)[1])).toBe(-Math.sign(back.pointFromProportion(0.5)[1]));
    // The tip points at the rim of its vertex: the tip of the edge from 1 to 2 is near 2.
    expect(vec.distance(there.tip.points[0] as Vec3, [2, 0, 0])).toBeCloseTo(DEFAULT_DOT_RADIUS, 6);
  });

  test("edges follow a vertex that an animation moves, at every time the timeline shows", () => {
    let graph!: Graph;
    const timeline = record((stage) => {
      graph = new Graph([1, 2, 3], [[1, 2], [2, 3]], { layout: { 1: [-2, 0, 0], 2: [0, 0, 0], 3: [2, 0, 0] } });
      graph.name = "graph";
      stage.add(graph);
      stage.play(graph.vertex(2).animate.shift([0, 2, 0]), { rateFunc: rate.linear });
      stage.wait(1);
    });
    const check = (time: number, height: number): void => {
      timeline.seek(time);
      expect(graph.vertex(2).getCenter()[1]).toBeCloseTo(height, 6);
      const edge = graph.edge(1, 2);
      const toward = vec.normalize(vec.sub([0, height, 0], [-2, 0, 0]));
      near(edge.getEnd(), vec.sub([0, height, 0], vec.scale(toward, DEFAULT_DOT_RADIUS)));
      near(graph.edge(2, 3).getStart(), vec.add([0, height, 0], vec.scale(vec.normalize(vec.sub([2, 0, 0], [0, height, 0])), DEFAULT_DOT_RADIUS)));
    };
    check(500, 1);
    check(250, 0.5);
    check(1500, 2);
    check(0, 0);
    expect(JSON.stringify(timeline.frameAt(500))).toBe(JSON.stringify(timeline.frameAt(500)));
  });

  test("changeLayout moves the vertices and the edges with them, and animates", () => {
    let graph!: Graph;
    const timeline = record((stage) => {
      graph = new Graph([...VERTICES], [...TREE], { layout: "circular" });
      stage.add(graph);
      stage.play(graph.animate.changeLayout({ layout: "tree", rootVertex: "a" }));
    });
    const tree = computeLayout(VERTICES, TREE, { layout: "tree", rootVertex: "a" });
    timeline.seek(1000);
    for (const key of VERTICES) near(graph.vertex(key).getCenter(), tree.get(key) as Vec3);
    const edge = graph.edge("a", "b");
    expect(vec.distance(edge.getStart(), tree.get("a") as Vec3)).toBeCloseTo(DEFAULT_DOT_RADIUS, 6);
    // While the whole graph is transformed its edges travel with it, between their places at
    // the start and at the end, so they stay close to the rims.
    timeline.seek(500);
    expect(vec.distance(graph.edge("b", "d").getEnd(), graph.vertex("d").getCenter())).toBeCloseTo(DEFAULT_DOT_RADIUS, 2);
  });

  test("vertices and edges are added and removed, and the edges stay under the vertices", () => {
    const graph = new Graph([1, 2], [[1, 2]], { layout: "circular", labels: true });
    graph.addVertices([3, 4], { positions: { 3: [0, 3, 0] } });
    expect(graph.vertexKeys).toEqual([1, 2, 3, 4]);
    near(graph.vertex(3).getCenter(), [0, 3, 0]);
    expect(graph.vertex(3)).toBeInstanceOf(LabeledDot);
    graph.addEdges([
      [2, 3],
      [3, 4],
    ]);
    expect(graph.edgeKeys).toHaveLength(3);
    expect(graph.submobjects.slice(0, 3)).toEqual(graph.edgeMobjects);
    graph.removeVertices(3);
    expect(graph.vertexKeys).toEqual([1, 2, 4]);
    expect(graph.edgeKeys).toEqual([[1, 2]]);
    expect(graph.submobjects).toHaveLength(4);
    graph.removeEdges([2, 1]);
    expect(graph.edgeKeys).toEqual([]);
    expect(graph.vertices.size).toBe(3);
    expect(graph.edges).toEqual([]);
  });

  test("labels are native text inside the dots, in the color of the canvas", () => {
    const graph = new Graph(["x", "y"], [["x", "y"]], { labels: true, layout: "circular" });
    const vertex = graph.vertex("x") as LabeledDot;
    expect(vertex.label).toBeInstanceOf(Text);
    expect(vertex.label.text).toBe("x");
    expect(vertex.label.fillPaint).toBe(BACKGROUND);
    const own = new Graph(["x", "y"], [], { labels: { x: "first" }, vertexConfig: (key) => ({ color: key === "x" ? BLUE : ACCENT }), layout: "circular" });
    expect((own.vertex("x") as LabeledDot).label.text).toBe("first");
    expect(own.vertex("y")).toBeInstanceOf(Dot);
    expect(own.vertex("y")).not.toBeInstanceOf(LabeledDot);
    expect((own.vertex("y") as Dot).fillPaint).toBe(ACCENT);
  });

  test("objects of one's own are used as vertices, and the edges stop at their boxes", () => {
    const box = new Square({ sideLength: 1 });
    const graph = new Graph(["box", "dot"], [["box", "dot"]], { vertexMobjects: { box }, layout: { box: [0, 0, 0], dot: [3, 0, 0] } });
    expect(graph.vertex("box")).toBe(box);
    expect(graph.edge("box", "dot").getStart()[0]).toBeCloseTo(0.5, 6);
  });

  test("a copy of a graph finds its own vertices, and its edges follow them", () => {
    const graph = new Graph([1, 2], [[1, 2]], { layout: "circular" });
    const copy = graph.copy();
    expect(copy.vertex(1)).not.toBe(graph.vertex(1));
    expect(copy.submobjects).toContain(copy.vertex(1));
    copy.vertex(1).shift(UP);
    copy.updateEdges();
    expect(graph.edge(1, 2).getStart()[1]).toBeCloseTo(0, 6);
    expect(copy.edge(1, 2).getStart()[1]).toBeGreaterThan(0.5);
  });

  test("the small factories make the graphs they name", () => {
    expect(completeGraph(5).edgeKeys).toHaveLength(10);
    expect(cycleGraph(6).edgeKeys).toContainEqual([5, 0]);
    const path = pathGraph(3, { layoutScale: 1 });
    near(path.vertex(0).getCenter(), [-1, 0, 0]);
    near(path.vertex(2).getCenter(), [1, 0, 0]);
    const grid = gridGraph(3, 4);
    expect(grid.edgeKeys).toHaveLength(17);
    expect(grid.vertex(0).getCenter()[1]).toBeGreaterThan(grid.vertex(4).getCenter()[1]);
    const tree = balancedTree(2, 2);
    expect(tree.vertexKeys).toHaveLength(7);
    expect(tree.vertex(0).getCenter()[1]).toBeGreaterThan(tree.vertex(3).getCenter()[1]);
    expect(() => cycleGraph(2)).toThrow("3 or more");
    expect(() => balancedTree(2, -1)).toThrow("depth");
    expect(() => balancedTree(10, 5)).toThrow("10000 at most");
  });

  test("a graph is drawn edge by edge, and frames are the same after seeking", () => {
    const timeline = record((stage) => {
      const graph = completeGraph(4);
      graph.name = "k4";
      stage.play(create(graph));
    });
    expect(timeline.frameAt(0).marks).toEqual([]);
    expect(timeline.frameAt(1000).marks.length).toBe(10);
    const first = JSON.stringify(timeline.frameAt(400));
    timeline.frameAt(900);
    expect(JSON.stringify(timeline.frameAt(400))).toBe(first);
  });

  test("every error names what is wrong", () => {
    expect(() => new Graph([1, 1], [])).toThrow("vertex 1 is named twice");
    expect(() => new Graph([1, 2], [[1, 3]])).toThrow("names the vertex 3");
    expect(() => new Graph([1, 2], [[1, 1]])).toThrow("joins a vertex to itself");
    expect(() =>
      new Graph(
        [1, 2],
        [
          [1, 2],
          [2, 1],
        ],
      ),
    ).toThrow("is given twice");
    expect(
      () =>
        new DiGraph(
          [1, 2],
          [
            [1, 2],
            [2, 1],
          ],
        ),
    ).not.toThrow();
    expect(() => new Graph(VERTICES, TREE, { layout: "tree" })).toThrow("rootVertex");
    expect(() => new Graph(VERTICES, TREE, { layout: "tree", rootVertex: "z" })).toThrow('rootVertex "z"');
    expect(() => new Graph(VERTICES, [...TREE, ["c", "d"]], { layout: "tree", rootVertex: "a" })).toThrow("needs a tree");
    expect(() => new Graph(VERTICES, TREE, { layout: "partite" })).toThrow("partitions");
    expect(() => new Graph(VERTICES, TREE, { layout: "partite", partitions: [["a"], ["a"]] })).toThrow('"a" twice');
    expect(() => new Graph(VERTICES, TREE, { layout: "planar" as LayoutName })).toThrow('"planar" is not one');
    expect(() => new Graph(["a", "b"], [], { layout: { a: [0, 0, 0] } })).toThrow('no place to the vertex "b"');
    expect(() => new Graph(["a"], [], { layout: { a: [Number.NaN, 0, 0] } })).toThrow("finite");
    expect(() => new Graph(["a"], [], { layoutScale: -1 })).toThrow("layoutScale");
    expect(() => new Graph(["a"], [], { layout: "spring", iterations: -1 })).toThrow("iterations");
    const graph = new Graph([1, 2], [[1, 2]]);
    expect(() => graph.vertex(9)).toThrow("no vertex 9");
    expect(() => graph.edge(1, 9)).toThrow("no edge (1, 9)");
    expect(() => graph.addVertices([2])).toThrow("vertex 2 is named twice");
    expect(() => graph.addEdges([[2, 1]])).toThrow("given twice");
    expect(() => graph.removeVertices(7)).toThrow("no vertex 7");
    expect(() => graph.removeEdges([1, 7])).toThrow("no edge (1, 7) to remove");
  });
});

const SVG = (body: string, attributes = 'viewBox="0 0 100 100"'): string => `<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${body}</svg>`;

const shapesOf = (svg: SvgMobject): VMobject[] => svg.submobjects as VMobject[];

describe("objects made from SVG", () => {
  test("a path is flipped so that y goes up, centered, and scaled to a height", () => {
    // In SVG this line goes down to the right.
    const line = new SvgPath("M0 0 L10 10");
    expect(line.getHeight()).toBeCloseTo(2, 9);
    near(line.getCenter(), ORIGIN, 9);
    expect(line.getStart()[1]).toBeGreaterThan(line.getEnd()[1]);
    expect(line.strokePaint).toBe(FOREGROUND);
    const wide = new SvgPath("M0 0 H40 V10", { width: 4, center: false, color: BLUE });
    expect(wide.getWidth()).toBeCloseTo(4, 9);
    expect(wide.strokePaint).toBe(BLUE);
    expect(() => new SvgPath("M0 0 X1")).toThrow('"X"');
  });

  test("every shape is an inner object in the order of the file", () => {
    const svg = new SvgMobject(
      SVG(
        `<rect x="0" y="0" width="20" height="10"/>` +
          `<rect x="30" y="0" width="20" height="10" rx="3"/>` +
          `<circle cx="10" cy="40" r="5"/>` +
          `<ellipse cx="40" cy="40" rx="8" ry="4"/>` +
          `<line x1="0" y1="60" x2="20" y2="70" stroke="black"/>` +
          `<polyline points="30,60 40,70 50,60" stroke="black" fill="none"/>` +
          `<polygon points="60,60 70,70 80,60"/>` +
          `<path d="M60 0 h20 v20 z"/>`,
      ),
    );
    const shapes = shapesOf(svg);
    expect(shapes).toHaveLength(8);
    expect(svg.getHeight()).toBeCloseTo(2, 9);
    near(svg.getCenter(), ORIGIN, 9);
    // The first rectangle is above the circle: SVG's y goes down, the scene's up.
    expect((shapes[0] as VMobject).getY()).toBeGreaterThan((shapes[2] as VMobject).getY());
    // The rounded rectangle has curves, the plain one only lines.
    expect(bezier.curveCount((shapes[0] as VMobject).points)).toBe(4);
    expect(bezier.curveCount((shapes[1] as VMobject).points)).toBeGreaterThan(4);
    // A circle is as wide as it is high, an ellipse twice.
    expect((shapes[2] as VMobject).getWidth()).toBeCloseTo((shapes[2] as VMobject).getHeight(), 6);
    expect((shapes[3] as VMobject).getWidth()).toBeCloseTo(2 * (shapes[3] as VMobject).getHeight(), 6);
    expect(bezier.isClosed((shapes[6] as VMobject).points)).toBe(true);
    expect(bezier.isClosed((shapes[5] as VMobject).points)).toBe(false);
    // A fill that names none is the color of text; a line is not filled.
    expect((shapes[0] as VMobject).fillPaint).toBe(FOREGROUND);
    expect((shapes[0] as VMobject).fillOpacity).toBe(1);
    expect((shapes[0] as VMobject).strokeWidth).toBe(0);
    expect((shapes[4] as VMobject).fillOpacity).toBe(0);
    expect((shapes[4] as VMobject).strokePaint).toBe("#000000");
  });

  test("groups pass on their transforms and their look, and currentColor is the color of text", () => {
    const svg = new SvgMobject(
      SVG(
        `<title>Two squares</title>` +
          `<g transform="translate(50 0) scale(2)" fill="none" stroke="currentColor" stroke-width="2" opacity="0.5">` +
          `<rect width="10" height="10" stroke-opacity="0.5"/>` +
          `<g color="#ff0000"><rect y="20" width="10" height="10" fill="currentColor" style="fill-opacity: 0.25; stroke: blue"/></g>` +
          `</g>` +
          `<rect width="10" height="10" transform="rotate(45 5 5)" fill="rgb(0, 128, 0)"/>`,
      ),
      { center: false },
    );
    const [first, second, third] = shapesOf(svg) as [VMobject, VMobject, VMobject];
    expect(svg.title).toBe("Two squares");
    expect(first.fillOpacity).toBe(0);
    expect(first.strokePaint).toBe(FOREGROUND);
    expect(first.strokeOpacity).toBeCloseTo(0.25, 9);
    expect(second.fillPaint).toBe("#ff0000");
    expect(second.fillOpacity).toBeCloseTo(0.125, 9);
    expect(second.strokePaint).toBe("#0000ff");
    // Scaled by 2 in the file: twice as wide as the third square is high once turned.
    expect(first.getWidth()).toBeCloseTo(2 * (third.getWidth() / Math.SQRT2), 6);
    expect(third.fillPaint).toBe("#008000");
    // A stroke scales with the drawing: 2 units of the file, scaled twice by its group, in a
    // drawing 55 + 5√2 units high (from the turned square to the bottom of the second) made 2 high.
    expect(first.strokeWidth).toBeCloseTo((2 * 2 * 2 * 100) / (55 + 5 * Math.SQRT2), 6);
  });

  test("a style given replaces the one of the file", () => {
    const svg = new SvgMobject(SVG(`<rect width="10" height="10" fill="red"/>`), { color: ACCENT, strokeWidth: 3, fillOpacity: 0.5 });
    const [shape] = shapesOf(svg) as [VMobject];
    expect(shape.fillPaint).toBe(ACCENT);
    expect(shape.strokePaint).toBe(ACCENT);
    expect(shape.strokeWidth).toBe(3);
    expect(shape.fillOpacity).toBe(0.5);
  });

  test("what could run code, fetch a file or expand is refused with an error that names it", () => {
    const refusals: Array<[string, string]> = [
      [SVG(`<script>alert(1)</script>`), "<script>"],
      [SVG(`<foreignObject><div/></foreignObject>`), "<foreignObject>"],
      [SVG(`<use href="#a"/>`), "<use>"],
      [SVG(`<style>rect { fill: red }</style>`), "<style>"],
      [SVG(`<image href="a.png"/>`), "<image>"],
      [SVG(`<rect width="1" height="1" onclick="alert(1)"/>`), "onclick"],
      [SVG(`<rect width="1" height="1"/>`, 'onload="alert(1)"'), "onload"],
      [SVG(`<path d="M0 0" xlink:href="http://example.com/a.svg"/>`), "xlink:href"],
      [SVG(`<rect width="1" height="1" fill="url(#gradient)"/>`), "url(#gradient)"],
      [SVG(`<rect width="1" height="1" style="fill: url(https://example.com/a)"/>`), "a reference to another file"],
      [`<!DOCTYPE svg [<!ENTITY a "aaaa">]>${SVG("")}`, "doctype"],
      [SVG(`<title>&lol;</title>`), "&lol;"],
      [SVG(`<![CDATA[x]]>`), "CDATA"],
      [`<?xml-stylesheet href="a.css"?>${SVG("")}`, "xml-stylesheet"],
      [SVG(`<text>words</text>`), "<text> element"],
      [SVG(`<svg><rect width="1" height="1"/></svg>`), "inside another"],
      [SVG(`<rect width="1" height="1" fill="notacolor"/>`), '"notacolor", which is not a color'],
      [SVG(`<rect width="50%" height="1"/>`), '"50%"'],
      [SVG(`<rect width="1" height="1" transform="spin(3)"/>`), "spin"],
      [SVG(`<rect width="1" height="-1"/>`), "under 0"],
      [SVG(`<polygon points="1 2 3"/>`), "odd count"],
      [SVG(`<path d="M0 0 X3"/>`), '"X"'],
      [`<svg><rect></svg>`, "closes <svg>"],
      [`<svg>`, "does not close <svg>"],
      [`<rect/>`, "starts with a <rect>"],
      [`${SVG("")}${SVG("")}`, "more than one element"],
      ["", "holds no element"],
      [SVG(`<rect width=1/>`), "no quotes"],
    ];
    for (const [text, named] of refusals) expect(() => new SvgMobject(text), named).toThrow(named);
  });

  test("text over 1 MiB and too many elements are refused", () => {
    expect(() => new SvgMobject(SVG(`<!--${"x".repeat(1024 * 1024)}-->`))).toThrow("1 MiB");
    expect(() => new SvgMobject(SVG(`<g/>`.repeat(MAX_SVG_ELEMENTS)))).toThrow(`more than ${MAX_SVG_ELEMENTS} elements`);
    expect(() => new SvgMobject(SVG(`${"<g>".repeat(70)}${"</g>".repeat(70)}`))).toThrow("deep");
  });

  test("comments, the XML declaration, titles, descriptions and the five references of XML are read", () => {
    const svg = new SvgMobject(`<?xml version="1.0" encoding="UTF-8"?>\n<!-- made by hand -->\n${SVG(`<desc>a &amp; b</desc><title>A &lt;b&gt; &#65;&#x42;</title><defs/><rect width="1" height="1" display="none"/><rect width="2" height="1"/>`)}`);
    expect(svg.title).toBe("A <b> AB");
    expect(shapesOf(svg)).toHaveLength(1);
  });

  const assets = fileURLToPath(new URL("../../../libraries/assets/", import.meta.url));
  const files = ["shapes", "annotations"].flatMap((set) =>
    readdirSync(`${assets}${set}`)
      .filter((name) => name.endsWith(".svg"))
      .map((name) => `${set}/${name}`),
  );

  test("there are asset files to read", () => {
    expect(files.length).toBeGreaterThanOrEqual(20);
  });

  test.each(files)("the asset %s is read into strokes of the color of text", (file) => {
    const svg = new SvgMobject(readFileSync(`${assets}${file}`, "utf8"));
    const shapes = shapesOf(svg);
    expect(shapes.length).toBeGreaterThanOrEqual(1);
    expect(Math.max(svg.getHeight(), svg.getWidth())).toBeGreaterThan(1.99);
    near(svg.getCenter(), ORIGIN, 9);
    for (const shape of shapes) {
      expect(shape.points.length).toBeGreaterThanOrEqual(4);
      expect(shape.strokePaint).toBe(FOREGROUND);
      expect(shape.fillOpacity).toBe(0);
      // The files keep their strokes the same width on the screen, read as stroke widths of the engine.
      expect([2, 3]).toContain(shape.strokeWidth);
    }
  });
});

describe("images", () => {
  const PNG = "data:image/png;base64,iVBORw0KGgo=";

  test("an image is placed by its corners, and its mark carries the matrix that places it", () => {
    const image = new ImageMobject(PNG, { alt: "A dot", width: 4, height: 2 });
    expect(image.alt).toBe("A dot");
    const unit = VIEW_HEIGHT / 8;
    const mark = image.toMark(flatProjection(), "picture") as ImageMark;
    expect(mark).toEqual({
      kind: "image",
      key: "picture",
      href: PNG,
      matrix: [unit / 100, 0, 0, unit / 100, VIEW_WIDTH / 2 - 2 * unit, VIEW_HEIGHT / 2 - unit],
      width: 400,
      height: 200,
      opacity: 1,
      alt: "A dot",
    });
    image.scale(0.5).shift([1, 1, 0]);
    const moved = image.toMark(flatProjection(), "picture") as ImageMark;
    expect(moved.matrix[0]).toBeCloseTo(unit / 200, 6);
    expect(moved.matrix[4]).toBeCloseTo(VIEW_WIDTH / 2 + unit - unit, 3);
    expect(moved.matrix[5]).toBeCloseTo(VIEW_HEIGHT / 2 - unit - unit / 2, 3);
    image.rotate(PI / 2);
    const turned = image.toMark(flatProjection(), "picture") as ImageMark;
    // Turned a quarter: its own x runs up the screen.
    expect(turned.matrix[0]).toBeCloseTo(0, 6);
    expect(turned.matrix[1]).toBeCloseTo(-unit / 200, 6);
  });

  test("an image fades in through a timeline, and a frame shows it by its name", () => {
    const timeline = record((stage) => {
      const image = new ImageMobject("figures/orbit.png", { alt: "The orbit", width: 2, height: 2 });
      image.name = "orbit";
      stage.play(fadeIn(image, { rateFunc: rate.linear }));
    });
    expect(timeline.frameAt(0).marks).toEqual([]);
    expect(timeline.frameAt(500).marks[0]).toMatchObject({ kind: "image", key: "orbit", href: "figures/orbit.png", opacity: 0.5 });
    expect(timeline.frameAt(1000).marks[0]).toMatchObject({ opacity: 1 });
  });

  test("an address that could fetch from another place or run code is refused", () => {
    expect(imageAddress("/figures/a.png")).toBe("/figures/a.png");
    expect(imageAddress("data:image/svg+xml,%3Csvg%3E")).toBe("data:image/svg+xml,%3Csvg%3E");
    const refused: Array<[string, string]> = [
      ["https://example.com/a.png", '"https:"'],
      ["javascript:alert(1)", '"javascript:"'],
      ["data:text/html,<b>", '"data:"'],
      ["//example.com/a.png", "another host"],
      ["\\\\example.com\\a.png", "backslash"],
      [" javascript:alert(1)", "space at an end"],
      ["java\nscript:alert(1)", "control character"],
      ["", "needs an address"],
    ];
    for (const [href, named] of refused) expect(() => new ImageMobject(href, { alt: "", width: 1, height: 1 }), href).toThrow(named);
    expect(() => new ImageMobject(PNG, { width: 1, height: 1 } as unknown as { alt: string; width: number; height: number })).toThrow("needs alt");
    expect(() => new ImageMobject(PNG, { alt: "", width: 0, height: 1 })).toThrow("width of an image");
    expect(() => new ImageMobject(PNG, { alt: "", width: 1, height: Number.NaN })).toThrow("height of an image");
  });

  test("a new address given to an image is checked as the first one was", () => {
    const image = new ImageMobject(PNG, { alt: "", width: 1, height: 1 });
    expect(() => {
      image.href = "javascript:alert(1)";
    }).toThrow('"javascript:"');
    expect(image.href).toBe(PNG);
    image.href = "figures/next.png";
    const copy = image.copy();
    expect(copy.href).toBe("figures/next.png");
    expect(() => {
      copy.href = "//example.com/a.png";
    }).toThrow("another host");
    const other = new ImageMobject(PNG, { alt: "", width: 1, height: 1 });
    other.become(copy);
    expect(other.href).toBe("figures/next.png");
  });
});

describe("shapes with labels", () => {
  test("a labeled dot holds its label at its center, in the color of the canvas", () => {
    const dot = new LabeledDot("A", { point: [1, 1, 0] });
    near(dot.label.getCenter(), [1, 1, 0], 6);
    expect(dot.label.fillPaint).toBe(BACKGROUND);
    expect(dot.fillPaint).toBe(FOREGROUND);
    expect(dot.getRadius()).toBeGreaterThan(Math.hypot(dot.label.getWidth(), dot.label.getHeight()) / 2);
    const own = new LabeledDot(new Text("42", { color: BACKGROUND }), { radius: 1, color: BLUE });
    expect(own.getRadius()).toBeCloseTo(1, 6);
  });

  test("an annotation dot is larger, in the accent, with a rim of the color of text", () => {
    const dot = new AnnotationDot({ point: RIGHT });
    expect(dot.fillPaint).toBe(ACCENT);
    expect(dot.strokePaint).toBe(FOREGROUND);
    expect(dot.getRadius()).toBeCloseTo(DEFAULT_DOT_RADIUS * 1.3, 6);
  });

  test("a label on a line sits on a box of the color of the canvas, at its share of the way", () => {
    const line = new LabeledLine("12 ms", [-2, 0, 0], [2, 0, 0], { labelPosition: 0.75 });
    near(line.label.getCenter(), [1, 0, 0], 6);
    const [box, text, frame] = line.label.submobjects as [VMobject, Text, VMobject];
    expect(text).toBe(line.label.renderedLabel);
    expect(box.fillPaint).toBe(BACKGROUND);
    expect(box.fillOpacity).toBe(1);
    expect(frame.strokePaint).toBe(FOREGROUND);
    expect(line.submobjects).toContain(line.label);
    const bent = new LabeledLine("arc", LEFT, RIGHT, { pathArc: PI / 2 });
    expect(Math.abs(bent.label.getCenter()[1])).toBeGreaterThan(0.2);
    expect(new BoxedLabel("x", { frameConfig: { strokeWidth: 0 } }).frame.strokeWidth).toBe(0);
  });

  test("a label on an arrow sits between its start and the point of its tip", () => {
    const arrow = new LabeledArrow("calls", [-2, 0, 0], [2, 0, 0], { buff: 0 });
    near(arrow.label.getCenter(), [0, 0, 0], 6);
    expect(arrow.submobjects).toContain(arrow.tip);
  });
});

describe("tips of arrows", () => {
  const tips = { arrowTriangleFilledTip, arrowTriangleTip, arrowCircleFilledTip, arrowCircleTip, arrowSquareFilledTip, arrowSquareTip, stealthTip };

  test.each(Object.entries(tips))("%s points with its first point and has its base at its length", (_, make) => {
    const tip = make({ length: 0.5 });
    near(tip.getTipPoint(), ORIGIN, 6);
    near(tip.getBase(), [-0.5, 0, 0], 6);
    expect(tip.getLength()).toBeCloseTo(0.5, 6);
    expect(tip.getTipAngle()).toBeCloseTo(0, 6);
    const unit = unitTipPoints(tip);
    near(unit[0] as Vec3, ORIGIN, 6);
  });

  test("a tip put on an arrow sits where the old one was, in the color of the arrow, and the line does not change", () => {
    const arrow = new Arrow(ORIGIN, [3, 0, 0], { buff: 0, color: BLUE });
    const end = arrow.getEnd();
    const point = arrow.tip.points[0] as Vec3;
    setArrowTip(arrow, arrowCircleFilledTip());
    near(arrow.getEnd(), end, 9);
    expect(arrow.tip).toBeInstanceOf(ArrowTip);
    near((arrow.tip as ArrowTip).getTipPoint(), point, 6);
    near((arrow.tip as ArrowTip).getBase(), end, 6);
    expect(arrow.tip.fillPaint).toBe(BLUE);
    expect(arrow.submobjects).toContain(arrow.tip);
    const double = setArrowTip(new DoubleArrow(LEFT, RIGHT, { buff: 0 }), stealthTip(), { atStart: true });
    expect((double.startTip as ArrowTip).getTipAngle()).toBeCloseTo(PI, 6);
    expect(() => setArrowTip(new Arrow(), stealthTip(), { atStart: true })).toThrow("no tip at its start");
  });
});

describe("shapes of several outlines", () => {
  test("a polygram holds one closed outline for each group of corners", () => {
    const star = new Polygram([
      [
        [0, 2, 0],
        [-1.7, -1, 0],
        [1.7, -1, 0],
      ],
      [
        [0, -2, 0],
        [1.7, 1, 0],
        [-1.7, 1, 0],
      ],
    ]);
    expect(bezier.subpaths(star.points)).toHaveLength(2);
    expect(star.getVertexGroups().map((group) => group.length)).toEqual([3, 3]);
    expect(star.getVertices()).toHaveLength(6);
    expect(() => new Polygram([[ORIGIN]])).toThrow("has 1");
  });

  test("a cutout draws its holes the other way round, so that they are not filled", () => {
    const square = new Square({ sideLength: 4, fillOpacity: 1, color: BLUE });
    const hole = new Circle({ radius: 0.5 });
    const cut = new Cutout(square, [hole]);
    const strokes = bezier.subpaths(cut.points);
    expect(strokes).toHaveLength(2);
    expect(cut.fillOpacity).toBe(1);
    expect(cut.fillPaint).toBe(BLUE);
    // The turn of the outline and of the hole have opposite signs.
    const turnOf = (stroke: readonly Vec3[]): number => {
      let area = 0;
      for (let at = 0; at + 3 < stroke.length; at += 4) area += (stroke[at] as Vec3)[0] * (stroke[at + 3] as Vec3)[1] - (stroke[at + 3] as Vec3)[0] * (stroke[at] as Vec3)[1];
      return Math.sign(area);
    };
    expect(turnOf(strokes[0] as Vec3[])).toBe(-turnOf(strokes[1] as Vec3[]));
  });

  test("a convex hull keeps the corners on the outside", () => {
    const hull = new ConvexHull([
      [-2, 0, 0],
      [0, 1, 0],
      [1, -1, 0],
      [0, 0, 0],
      [2, 0.5, 0],
      [0.5, 0.2, 0],
    ]);
    expect(hull.getVertices()).toHaveLength(4);
    expect(() => new ConvexHull([ORIGIN, RIGHT, [2, 0, 0]])).toThrow("not on one line");
  });

  test("an arc polygon joins its corners by arcs of an angle or a radius", () => {
    const reuleaux = new ArcPolygon(
      [
        [-1, 0, 0],
        [1, 0, 0],
        [0, Math.sqrt(3), 0],
      ],
      { angle: PI / 3 },
    );
    expect(reuleaux.arcs).toHaveLength(3);
    expect(bezier.isClosed(reuleaux.points)).toBe(true);
    const byRadius = new ArcPolygon([LEFT, RIGHT], { radius: 1 });
    expect((byRadius.arcs[0] as VMobject).getHeight()).toBeCloseTo(1, 2);
    expect(() => new ArcPolygon([LEFT, RIGHT], { radius: 0.5 })).toThrow("at least 1");
    expect(() => new ArcPolygon([LEFT])).toThrow("given 1");
  });

  test("the curves of a shape become inner objects with its look", () => {
    const pieces = new CurvesAsSubmobjects(new Circle({ color: BLUE }));
    expect(pieces.submobjects).toHaveLength(4);
    expect((pieces.submobjects[0] as VMobject).strokePaint).toBe(BLUE);
  });

  test("a VDict finds its shapes by name", () => {
    const square = new Square();
    const circle = new Circle();
    const parts = new VDict({ square, circle });
    expect(parts.get("circle")).toBe(circle);
    const dot = new Dot();
    parts.addKeyValuePair("dot", dot).removeKey("square");
    expect(parts.dictKeys).toEqual(["circle", "dot"]);
    expect(parts.submobjects).toEqual([circle, dot]);
    const other = new Dot({ point: DOWN });
    parts.addKeyValuePair("dot", other);
    expect(parts.submobjects).toEqual([circle, other]);
    expect(parts.has("square")).toBe(false);
    expect(() => parts.get("square")).toThrow('nothing named "square"');
    expect(() => parts.removeKey("square")).toThrow('nothing named "square"');
    const copy = parts.copy();
    expect(copy.get("circle")).not.toBe(circle);
    expect(copy.submobjects).toContain(copy.get("circle"));
  });
});

// Keep the type of an object used by a helper above from being flagged as unused.
export type { Mobject };
