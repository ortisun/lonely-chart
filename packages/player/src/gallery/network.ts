// Graphs and indication: a small network is laid out as a ring, then as a tree from its
// root, and the animations that point at something show a path through it.
import { ACCENT, Graph, Text, circumscribe, create, fadeIn, flash, indicate, showPassingFlash, succession } from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

const VERTICES = ["root", "a", "b", "c", "d", "e", "f"];
const EDGES: [string, string][] = [
  ["root", "a"],
  ["root", "b"],
  ["a", "c"],
  ["a", "d"],
  ["b", "e"],
  ["b", "f"],
];

export const network: GalleryEntry = {
  id: "network",
  title: "A network, laid out and pointed at",
  description:
    "Seven vertices joined by six edges are laid out as a ring, then as a tree from their root. The vertex d is pointed at, a flash runs along the path from the root to it, and the path is circled.",
  construct(stage) {
    const graph = new Graph([...VERTICES], [...EDGES], { layout: "circular", layoutScale: 2.6, labels: true });
    graph.name = "graph";
    const title = new Text("A tree with seven vertices", { fontSize: 36 }).toEdge([0, 1, 0], 0.5);
    title.name = "title";

    stage.nextSection("A ring");
    stage.play(create(graph), fadeIn(title), { runTime: 2, caption: "Seven vertices and six edges, laid out on a ring. The ring hides how they are joined." });
    stage.wait(0.5);

    stage.nextSection("A tree");
    stage.play(graph.animate.changeLayout({ layout: "tree", rootVertex: "root", layoutScale: [5, 2.2] }), {
      runTime: 2,
      caption: "Laid out as a tree from the root, the same graph shows its levels: the edges follow their vertices.",
    });
    stage.wait(0.5);

    stage.nextSection("A path");
    stage.play(indicate(graph.vertex("d")), { caption: "The vertex d, one of the leaves." });
    const path = [graph.edge("root", "a"), graph.edge("a", "d")];
    stage.play(succession(path.map((edge) => showPassingFlash(edge.copy().setStroke(ACCENT, { width: 10 }), { timeWidth: 0.5 }))), {
      runTime: 1.5,
      caption: "The path from the root to d runs through a.",
    });
    stage.play(flash(graph.vertex("d"), { color: ACCENT }), { caption: "d is reached." });
    stage.play(circumscribe(graph, { color: ACCENT }), { runTime: 1.5, caption: "The whole tree: seven vertices, six edges, three levels." });
    stage.wait(0.5);
  },
};
