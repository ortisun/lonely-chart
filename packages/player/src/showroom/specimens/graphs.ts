// The specimens of graphs: one tree laid out four ways, a directed graph of the steps of a work
// with a loop back, and the families of graphs the engine builds by a number.
import {
  BLUE,
  DiGraph,
  Graph,
  type EdgeKey,
  ORANGE,
  PURPLE,
  TEAL,
  Text,
  UP,
  VERMILION,
  balancedTree,
  completeGraph,
  create,
  cycleGraph,
  fadeIn,
  fadeOut,
  gridGraph,
  laggedStart,
  pathGraph,
  transform,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** The words of a layout, in the monospaced face at the top of the frame. */
const layoutName = (words: string): Text => new Text(words, { fontSize: 40, family: "mono" }).toEdge(UP, 0.4);

const layouts: Specimen = {
  id: "graphs-layouts",
  area: "graphs",
  title: "One graph, four layouts",
  description:
    "A Graph of ten vertices and nine edges is laid out on a circle, then by springs between its vertices, then as a tree from its root 0, and last as partite columns, one for each level. The edges follow their vertices.",
  shows: ["Graph"],
  construct(stage) {
    const vertices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const edges: EdgeKey[] = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
      [1, 5],
      [2, 6],
      [3, 7],
      [3, 8],
      [3, 9],
    ];
    const graph = new Graph(vertices, edges, { layout: "circular", layoutScale: 2.6, labels: true, vertexConfig: { fontSize: 32, color: BLUE } });
    graph.shift([0, -0.4, 0]);
    const levels = [[0], [1, 2, 3], [4, 5, 6, 7, 8, 9]];
    const names = [layoutName('layout: "circular"'), layoutName('layout: "spring"'), layoutName('layout: "tree"'), layoutName('layout: "partite"')] as const;
    const below: [number, number, number] = [0, -0.4, 0];

    stage.nextSection("Circular");
    stage.play(create(graph), write(names[0]), { runTime: 1.5, caption: "Ten vertices on a circle: the circle hides how they are joined." });
    stage.wait(0.3);

    stage.nextSection("Spring");
    stage.play(graph.animate.changeLayout({ layout: "spring", layoutScale: 2.6, seed: 3 }).shift(below), transform(names[0], names[1]), {
      runTime: 1.5,
      caption: "Springs pull joined vertices together and push the others apart.",
    });
    stage.wait(0.3);

    stage.nextSection("Tree");
    stage.play(graph.animate.changeLayout({ layout: "tree", rootVertex: 0, layoutScale: [5, 2.4] }).shift(below), transform(names[0], names[2]), {
      runTime: 1.5,
      caption: "As a tree from the root 0, the graph shows its three levels.",
    });
    stage.wait(0.3);

    stage.nextSection("Partite");
    // The partite layout centers the mean of the vertices, which lies toward the column of six, so the graph moves right to center its columns.
    stage.play(graph.animate.changeLayout({ layout: "partite", partitions: levels, layoutScale: [6, 2.4] }).shift([1.2, -0.4, 0]), transform(names[0], names[3]), {
      runTime: 1.5,
      caption: "In partite columns, one column for each level, the tree lies on its side.",
    });
    stage.wait(1);
  },
};

const directed: Specimen = {
  id: "graphs-digraph",
  area: "graphs",
  title: "A directed graph with a loop back",
  description:
    "A DiGraph of five steps of a piece of work, idea, plan, build, test and ship, joined by arrows. Between build and test the arrows go both ways on two arcs: a failed test sends the work back.",
  shows: ["DiGraph"],
  construct(stage) {
    const steps = ["idea", "plan", "build", "test", "ship"];
    const flow: EdgeKey[] = [
      ["idea", "plan"],
      ["plan", "build"],
      ["build", "test"],
      ["test", "build"],
      ["test", "ship"],
    ];
    const places = { idea: [-5.4, 0, 0], plan: [-2.7, 0, 0], build: [0, 0, 0], test: [2.7, 0, 0], ship: [5.4, 0, 0] } as const;
    const graph = new DiGraph(steps, flow, {
      layout: places,
      labels: true,
      vertexConfig: (key) => ({ fontSize: 32, color: key === "ship" ? TEAL : BLUE }),
      edgeConfig: ([u, v]) => (u === "test" && v === "build" ? { pathArc: 0.9, color: VERMILION } : u === "build" && v === "test" ? { pathArc: 0.9 } : {}),
    });
    const name = new Text("DiGraph", { fontSize: 40, family: "mono" }).toEdge(UP, 0.6);
    const back = new Text("a failed test goes back", { fontSize: 32, color: VERMILION }).nextTo(graph.edge("test", "build"), UP, { buff: 0.25 });

    stage.nextSection("The steps");
    stage.play(laggedStart(graph.vertexMobjects.map((vertex) => fadeIn(vertex, { scale: 0.5 })), { lagRatio: 0.2 }), write(name), { runTime: 1.5, caption: "Five steps of a piece of work." });

    stage.nextSection("The arrows");
    stage.play(laggedStart(graph.edgeMobjects.map((edge) => create(edge)), { lagRatio: 0.3 }), { runTime: 2, caption: "Each arrow goes one way, from a step to the next." });
    stage.play(fadeIn(back), { caption: "Between build and test the arrows go both ways, on two arcs." });
    stage.wait(1);
  },
};

const families: Specimen = {
  id: "graphs-families",
  area: "graphs",
  title: "Families of graphs made by a number",
  description:
    "Graphs built from a count: completeGraph(5), every vertex joined to every other; cycleGraph(6), a ring; pathGraph(5), a row. Then gridGraph(3, 4), a grid of three rows and four columns, and balancedTree(2, 3), a tree where every vertex has two children.",
  shows: ["completeGraph", "cycleGraph", "pathGraph", "gridGraph", "balancedTree"],
  construct(stage) {
    const complete = completeGraph(5, { layoutScale: 1.5, vertexConfig: { color: BLUE } }).moveTo([-4.4, 0.4, 0]);
    const cycle = cycleGraph(6, { layoutScale: 1.5, vertexConfig: { color: ORANGE } }).moveTo([0, 0.4, 0]);
    const path = pathGraph(5, { layoutScale: 1.6, vertexConfig: { color: TEAL } }).moveTo([4.4, 0.4, 0]);
    const grid = gridGraph(3, 4, { layoutScale: [1.8, 1.4], vertexConfig: { color: PURPLE } }).moveTo([-3.2, 0.3, 0]);
    const tree = balancedTree(2, 3, { layoutScale: [2.6, 1.4], vertexConfig: { color: VERMILION } }).moveTo([3.2, 0.3, 0]);
    const caption = (words: string, x: number): Text => new Text(words, { fontSize: 32, family: "mono" }).moveTo([x, -2, 0]);
    const firstNames = [caption("completeGraph(5)", -4.4), caption("cycleGraph(6)", 0), caption("pathGraph(5)", 4.4)];
    const secondNames = [caption("gridGraph(3, 4)", -3.2), caption("balancedTree(2, 3)", 3.2)];

    stage.nextSection("Complete, cycle, path");
    stage.play(create(complete), create(cycle), create(path), ...firstNames.map((name) => write(name)), {
      runTime: 2,
      caption: "Every vertex joined to every other, a ring, and a row: each made from a count.",
    });
    stage.wait(0.8);

    stage.nextSection("Grid and tree");
    stage.play(fadeOut(complete), fadeOut(cycle), fadeOut(path), ...firstNames.map((name) => fadeOut(name)), { runTime: 0.6 });
    stage.play(create(grid), create(tree), ...secondNames.map((name) => write(name)), {
      runTime: 2,
      caption: "A grid of three rows and four columns, and a tree where every vertex has two children.",
    });
    stage.wait(1);
  },
};

/** The specimens of the area "graphs". */
export const graphs: readonly Specimen[] = [layouts, directed, families];
