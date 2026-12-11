// Graphs of vertices and edges, as Manim's Graph and DiGraph. A vertex is any object, a Dot
// by default, found by its key; an edge is a Line, or an Arrow in a directed graph, that runs
// from the rim of one vertex to the rim of the other. The layouts are computed here with no
// randomness that is not seeded: the spring layout runs the forces of d3-force for a fixed
// number of ticks without the timer of a d3 simulation, and the tree layout is the tidy tree
// of d3-hierarchy.
//
// An edge follows its vertices by a step of `update` that runs after the updaters of the
// vertices and sets each edge from the places of its two vertices. It is an updater in all
// but name, so an edge follows a vertex that an animation moves, at any time the timeline
// shows (rule 3: it sets, it does not add). The methods that move vertices, `changeLayout`
// and the ones that add or remove, also redraw the edges at once, so that the copy that
// `animate` makes has its edges in place and a transformation moves them there.
import { type SimulationLinkDatum, type SimulationNodeDatum, forceCenter, forceLink, forceManyBody } from "d3-force";
import { hierarchy, tree } from "d3-hierarchy";

import { type Points, arcPath, cornersPath, partial, pathLength } from "../math/bezier.ts";
import { LEFT, RIGHT, type Vec3, add, distance, dot, norm, normalize, scale, sub } from "../math/vec.ts";
import { BACKGROUND, type Paint } from "../paint.ts";
import { Arrow, Circle, DEFAULT_TIP_LENGTH, Dot, Line } from "./geometry.ts";
import { LabeledDot } from "./labeled.ts";
import { Mobject } from "./mobject.ts";
import type { Text } from "./text.ts";
import { type ArrowTip, type TipOptions, placeTipPoints, setArrowTip, unitTipPoints } from "./tips.ts";
import { type StyleOptions, VMobject, boundaryPoint } from "./vmobject.ts";

/** The name of a vertex: a string or a number. */
export type VertexKey = string | number;

/** An edge, as the pair of the vertices it joins: from the first to the second when directed. */
export type EdgeKey = readonly [VertexKey, VertexKey];

/** The layouts a graph computes itself. */
export type LayoutName = "circular" | "spring" | "tree" | "partite" | "shell" | "spiral" | "random";

/** Places of vertices by their keys, as a map, or as a record for keys that are strings. */
export type Positions = ReadonlyMap<VertexKey, Vec3> | Readonly<Record<string, Vec3>>;

/** What a layout function is given. */
export interface LayoutContext {
  /** The vertices, in the order they were added. */
  readonly vertices: readonly VertexKey[];
  /** The edges, in the order they were added. */
  readonly edges: readonly EdgeKey[];
  /** How far from the center the layout reaches, along x and along y, in scene units. */
  readonly scale: readonly [number, number];
}

/** A layout of one's own: the places of the vertices, from the vertices and edges. */
export type LayoutFunction = (context: LayoutContext) => Positions;

/** A layout by name, places given by key, or a function that computes them. */
export type Layout = LayoutName | Positions | LayoutFunction;

/** How a graph places its vertices. Each option is read by the layouts that name it. */
export interface LayoutOptions {
  /** The layout: `"spring"` by default, as in Manim. */
  readonly layout?: Layout;
  /** How far from the center the layout reaches, in scene units, or along x and y: 2 by default. */
  readonly layoutScale?: number | readonly [number, number];
  /** The vertex at the top of a `"tree"` layout, which needs one. */
  readonly rootVertex?: VertexKey;
  /** The way a `"tree"` grows from its root: `"down"` by default. */
  readonly orientation?: "down" | "up";
  /** The gaps between the vertices of a `"tree"`, along x and y, in place of `layoutScale`. */
  readonly vertexSpacing?: readonly [number, number];
  /** The columns of a `"partite"` layout, which needs them. A vertex in none gets a column of its own. */
  readonly partitions?: ReadonlyArray<readonly VertexKey[]>;
  /** The rings of a `"shell"` layout, from the inside: one ring of every vertex by default. */
  readonly shells?: ReadonlyArray<readonly VertexKey[]>;
  /** The seed of the `"random"` layout, and of the starting places of the `"spring"` layout. */
  readonly seed?: number;
  /** The number of steps of the forces of the `"spring"` layout: 300 by default. */
  readonly iterations?: number;
  /** The turn between two vertices of the `"spiral"` layout, in radians: 0.35 by default. */
  readonly resolution?: number;
}

/** The look of a vertex made by the graph: a Dot, or a LabeledDot when it has a label. */
export interface VertexConfig extends StyleOptions {
  readonly radius?: number;
  /** The size of a label given as a string. */
  readonly fontSize?: number;
  /** The paint of a label given as a string. */
  readonly labelColor?: Paint;
  /** The gap between a label and the rim of its dot. */
  readonly buff?: number;
}

/** The look of an edge. */
export interface EdgeConfig extends StyleOptions {
  /** A gap left between the edge and the rim of each vertex, in scene units: 0 by default. */
  readonly buff?: number;
  /** A bend of the edge as an arc that turns by this angle, in radians: 0 by default. */
  readonly pathArc?: number;
  /** The length of the tip of a directed edge: 0.25 by default, never more than a quarter of the edge. */
  readonly tipLength?: number;
  /** The tip of a directed edge, as one of the functions of the tips: the filled triangle by default. */
  readonly tipShape?: (options: TipOptions) => ArrowTip;
}

/** Labels of vertices: their keys as text, or a text or a string by key. */
export type Labels = boolean | ReadonlyMap<VertexKey, string | Text> | Readonly<Record<string, string | Text>>;

/** How the vertices that a graph makes, when it is made or later, look. */
export interface VertexOptions {
  /** Labels inside the vertices, as native text. */
  readonly labels?: Labels;
  /** The paint of the labels made from the keys: the color of the canvas, to read on a dot. */
  readonly labelFillColor?: Paint;
  /** The look of every vertex, or of each by its key. */
  readonly vertexConfig?: VertexConfig | ((vertex: VertexKey) => VertexConfig);
  /** Objects of one's own to use as vertices, by key, in place of the dots. */
  readonly vertexMobjects?: ReadonlyMap<VertexKey, Mobject> | Readonly<Record<string, Mobject>>;
}

/** How the edges that a graph makes look. */
export interface EdgeOptions {
  /** The look of every edge, or of each by its pair. */
  readonly edgeConfig?: EdgeConfig | ((edge: EdgeKey) => EdgeConfig);
}

/** How a graph is made. */
export interface GraphOptions extends LayoutOptions, VertexOptions, EdgeOptions {}

/** What an edge keeps to be drawn again between its vertices. */
interface EdgeShape {
  readonly buff: number;
  readonly pathArc: number;
  readonly tipLength: number;
}

const DEFAULT_EDGE_TIP_LENGTH = 0.25;

/** A generator of numbers from 0 to 1 by a seed (mulberry32): the same seed, the same numbers. */
function seededRandom(seed: number): () => number {
  let state = Math.floor(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function keyText(key: VertexKey): string {
  return typeof key === "string" ? `"${key}"` : String(key);
}

function edgeText(edge: EdgeKey): string {
  return `(${keyText(edge[0])}, ${keyText(edge[1])})`;
}

/** The value of a map or a record at a key, or undefined. */
function lookUp<T>(source: ReadonlyMap<VertexKey, T> | Readonly<Record<string, T>> | undefined, key: VertexKey): T | undefined {
  if (source === undefined) return undefined;
  if (source instanceof Map) return (source as ReadonlyMap<VertexKey, T>).get(key);
  const record = source as Readonly<Record<string, T>>;
  return Object.prototype.hasOwnProperty.call(record, String(key)) ? record[String(key)] : undefined;
}

function scaleOf(given: number | readonly [number, number] | undefined): readonly [number, number] {
  if (given === undefined) return [2, 2];
  const pair: readonly [number, number] = typeof given === "number" ? [given, given] : given;
  if (!pair.every((value) => Number.isFinite(value) && value >= 0)) {
    throw new Error(`layoutScale is a distance of 0 or more in scene units, or two of them, and it is ${JSON.stringify(given)}.`);
  }
  return pair;
}

/** Center flat places on their mean and scale them so that the farthest coordinate is the scale, as networkx does. */
function rescale(places: Array<[number, number]>, [sx, sy]: readonly [number, number]): Vec3[] {
  if (places.length === 0) return [];
  const mean = places.reduce<[number, number]>((sum, [x, y]) => [sum[0] + x / places.length, sum[1] + y / places.length], [0, 0]);
  const centered = places.map(([x, y]): [number, number] => [x - mean[0], y - mean[1]]);
  const limit = Math.max(...centered.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))));
  return centered.map(([x, y]): Vec3 => (limit > 0 ? [(x * sx) / limit, (y * sy) / limit, 0] : [0, 0, 0]));
}

function circularLayout(vertices: readonly VertexKey[], scaleXY: readonly [number, number]): Vec3[] {
  if (vertices.length === 1) return [[0, 0, 0]];
  return rescale(
    vertices.map((_, at): [number, number] => [Math.cos((at * 2 * Math.PI) / vertices.length), Math.sin((at * 2 * Math.PI) / vertices.length)]),
    scaleXY,
  );
}

function spiralLayout(vertices: readonly VertexKey[], scaleXY: readonly [number, number], resolution: number): Vec3[] {
  if (vertices.length === 1) return [[0, 0, 0]];
  return rescale(
    vertices.map((_, at): [number, number] => [at * Math.cos(resolution * at), at * Math.sin(resolution * at)]),
    scaleXY,
  );
}

function randomLayout(vertices: readonly VertexKey[], [sx, sy]: readonly [number, number], seed: number): Vec3[] {
  const random = seededRandom(seed);
  return vertices.map((): Vec3 => [2 * sx * (random() - 0.5), 2 * sy * (random() - 0.5), 0]);
}

/** Group the vertices by the lists given, with the ones in none in a last group of their own. */
function groupsOf(vertices: readonly VertexKey[], lists: ReadonlyArray<readonly VertexKey[]>, what: string): VertexKey[][] {
  const known = new Set(vertices);
  const placed = new Set<VertexKey>();
  const groups = lists.map((list) =>
    list.map((key) => {
      if (!known.has(key)) throw new Error(`The ${what} name the vertex ${keyText(key)}, which the graph does not have.`);
      if (placed.has(key)) throw new Error(`The ${what} name the vertex ${keyText(key)} twice: each vertex is in one of them.`);
      placed.add(key);
      return key;
    }),
  );
  const rest = vertices.filter((key) => !placed.has(key));
  if (rest.length > 0) groups.push(rest);
  return groups.filter((group) => group.length > 0);
}

function shellLayout(vertices: readonly VertexKey[], [sx, sy]: readonly [number, number], shells: ReadonlyArray<readonly VertexKey[]> | undefined): Map<VertexKey, Vec3> {
  const rings = groupsOf(vertices, shells ?? [vertices], "shells");
  const result = new Map<VertexKey, Vec3>();
  if (rings.length === 0) return result;
  const bump = 1 / rings.length;
  const turn = Math.PI / rings.length;
  let radius = (rings[0] as VertexKey[]).length === 1 ? 0 : bump;
  let first = turn;
  for (const ring of rings) {
    ring.forEach((key, at) => {
      const angle = (at * 2 * Math.PI) / ring.length + first;
      result.set(key, [radius * sx * Math.cos(angle), radius * sy * Math.sin(angle), 0]);
    });
    radius += bump;
    first += turn;
  }
  return result;
}

function partiteLayout(vertices: readonly VertexKey[], scaleXY: readonly [number, number], partitions: ReadonlyArray<readonly VertexKey[]> | undefined): Map<VertexKey, Vec3> {
  if (!partitions || partitions.length === 0) {
    throw new Error('The "partite" layout puts the vertices in columns: give the columns as partitions, such as [["a", "b"], ["c"]].');
  }
  const columns = groupsOf(vertices, partitions, "partitions");
  const keys: VertexKey[] = [];
  const places: Array<[number, number]> = [];
  columns.forEach((column, x) => {
    column.forEach((key, y) => {
      keys.push(key);
      // The first vertex of a column is at its top.
      places.push([x - (columns.length - 1) / 2, (column.length - 1) / 2 - y]);
    });
  });
  const scaled = rescale(places, scaleXY);
  return new Map(keys.map((key, at) => [key, scaled[at] as Vec3]));
}

interface SpringNode extends SimulationNodeDatum {
  x: number;
  y: number;
}

function springLayout(vertices: readonly VertexKey[], edges: readonly EdgeKey[], scaleXY: readonly [number, number], iterations: number, seed: number | undefined): Vec3[] {
  if (vertices.length === 1) return [[0, 0, 0]];
  const index = new Map(vertices.map((key, at) => [key, at]));
  // The starting places of d3: a sunflower spiral, the same every time; or seeded ones.
  const start = seed === undefined ? null : seededRandom(seed);
  const nodes: SpringNode[] = vertices.map((_, at) => {
    const radius = 10 * Math.sqrt(0.5 + at);
    const angle = at * Math.PI * (3 - Math.sqrt(5));
    return start
      ? { index: at, x: (start() - 0.5) * 20 * Math.sqrt(vertices.length), y: (start() - 0.5) * 20 * Math.sqrt(vertices.length), vx: 0, vy: 0 }
      : { index: at, x: radius * Math.cos(angle), y: radius * Math.sin(angle), vx: 0, vy: 0 };
  });
  const links: Array<SimulationLinkDatum<SpringNode>> = edges.map(([u, v]) => ({ source: index.get(u) as number, target: index.get(v) as number }));
  // The steps of a d3 simulation, run here so that no timer starts: the same forces, the
  // same cooling, the same damping, and the generator d3 seeds itself with.
  const random = seededRandom(seed ?? 1);
  const forces = [forceLink<SpringNode, SimulationLinkDatum<SpringNode>>(links), forceManyBody<SpringNode>(), forceCenter<SpringNode>(0, 0)];
  for (const force of forces) force.initialize?.(nodes, random);
  let alpha = 1;
  const decay = 1 - 0.001 ** (1 / 300);
  for (let step = 0; step < iterations; step += 1) {
    alpha += (0 - alpha) * decay;
    for (const force of forces) force(alpha);
    for (const node of nodes) {
      node.vx = (node.vx ?? 0) * 0.6;
      node.vy = (node.vy ?? 0) * 0.6;
      node.x += node.vx;
      node.y += node.vy;
    }
  }
  return rescale(
    nodes.map((node): [number, number] => [node.x, node.y]),
    scaleXY,
  );
}

interface TreeDatum {
  readonly key: VertexKey;
  readonly children: TreeDatum[];
}

function treeLayout(vertices: readonly VertexKey[], edges: readonly EdgeKey[], options: LayoutOptions, scaleXY: readonly [number, number]): Map<VertexKey, Vec3> {
  const root = options.rootVertex;
  if (root === undefined) throw new Error('The "tree" layout grows from one vertex: give it as rootVertex.');
  if (!vertices.includes(root)) throw new Error(`The rootVertex ${keyText(root)} is not a vertex of the graph.`);
  const notTree = 'The "tree" layout needs a tree: every vertex joined to the root by one way only, with no cycle. Use another layout, such as "spring".';
  if (edges.length !== vertices.length - 1) throw new Error(notTree);
  const neighbors = new Map<VertexKey, VertexKey[]>(vertices.map((key) => [key, []]));
  for (const [u, v] of edges) {
    (neighbors.get(u) as VertexKey[]).push(v);
    (neighbors.get(v) as VertexKey[]).push(u);
  }
  const seen = new Set<VertexKey>([root]);
  const made: TreeDatum = { key: root, children: [] };
  const queue: TreeDatum[] = [made];
  for (let at = 0; at < queue.length; at += 1) {
    const datum = queue[at] as TreeDatum;
    for (const next of neighbors.get(datum.key) as VertexKey[]) {
      if (seen.has(next)) continue;
      seen.add(next);
      const child: TreeDatum = { key: next, children: [] };
      datum.children.push(child);
      queue.push(child);
    }
  }
  if (seen.size !== vertices.length) throw new Error(notTree);
  const laid = tree<TreeDatum>()
    .nodeSize([1, 1])
    .separation(() => 1)(hierarchy(made, (datum) => datum.children));
  const sign = options.orientation === "up" ? 1 : -1;
  const raw = laid.descendants().map((node) => ({ key: node.data.key, x: node.x, y: sign * node.y }));
  const xs = raw.map((node) => node.x);
  const ys = raw.map((node) => node.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const width = maxX - minX;
  const height = maxY - minY;
  let factor: readonly [number, number];
  if (options.vertexSpacing) {
    factor = options.vertexSpacing;
  } else if (options.layoutScale === undefined || typeof options.layoutScale === "number") {
    const largest = Math.max(width, height);
    const f = largest > 0 ? (2 * scaleXY[0]) / largest : 1;
    factor = [f, f];
  } else {
    factor = [width > 0 ? (2 * scaleXY[0]) / width : 1, height > 0 ? (2 * scaleXY[1]) / height : 1];
  }
  return new Map(raw.map((node) => [node.key, [(node.x - (minX + maxX) / 2) * factor[0], (node.y - (minY + maxY) / 2) * factor[1], 0] as Vec3]));
}

/**
 * The places of the vertices of a graph by a layout, by their keys.
 *
 * @example
 * computeLayout(["a", "b", "c"], [["a", "b"]], { layout: "circular", layoutScale: 3 });
 *
 * @throws Error when the layout is not known, when it lacks what it needs (a root for a
 * tree, partitions for a partite layout), or when places given or computed leave a vertex
 * out or are not finite numbers.
 */
export function computeLayout(vertices: readonly VertexKey[], edges: readonly EdgeKey[], options: LayoutOptions = {}): Map<VertexKey, Vec3> {
  const layout = options.layout ?? "spring";
  const scaleXY = scaleOf(options.layoutScale);
  let found: Positions;
  if (typeof layout === "function") {
    found = layout({ vertices, edges, scale: scaleXY });
  } else if (typeof layout === "string") {
    const listed = (places: Vec3[]): Map<VertexKey, Vec3> => new Map(vertices.map((key, at) => [key, places[at] as Vec3]));
    switch (layout) {
      case "circular":
        found = listed(circularLayout(vertices, scaleXY));
        break;
      case "spiral":
        found = listed(spiralLayout(vertices, scaleXY, options.resolution ?? 0.35));
        break;
      case "random":
        found = listed(randomLayout(vertices, scaleXY, options.seed ?? 0));
        break;
      case "shell":
        found = shellLayout(vertices, scaleXY, options.shells);
        break;
      case "partite":
        found = partiteLayout(vertices, scaleXY, options.partitions);
        break;
      case "spring": {
        const iterations = options.iterations ?? 300;
        if (!Number.isInteger(iterations) || iterations < 0) throw new Error(`The spring layout runs a whole number of steps, 0 or more, and iterations is ${iterations}.`);
        found = listed(springLayout(vertices, edges, scaleXY, iterations, options.seed));
        break;
      }
      case "tree":
        found = treeLayout(vertices, edges, options, scaleXY);
        break;
      default:
        throw new Error(
          `The layout "${String(layout)}" is not one a graph knows: use "circular", "spring", "tree", "partite", "shell", "spiral" or "random", places by key, or a function.`,
        );
    }
  } else {
    found = layout;
  }
  const result = new Map<VertexKey, Vec3>();
  for (const key of vertices) {
    const place = lookUp(found, key);
    if (!place) throw new Error(`The layout gives no place to the vertex ${keyText(key)}: give a place to every vertex.`);
    if (!place.every((value) => Number.isFinite(value))) throw new Error(`The layout gives the vertex ${keyText(key)} the place ${JSON.stringify(place)}, which is not three finite numbers.`);
    result.set(key, [place[0], place[1], place[2] ?? 0]);
  }
  return result;
}

/** The point where a ray from the center of a vertex leaves it: on the ellipse of a circle or a dot, on the box of anything else. */
function rimPoint(vertex: Mobject, direction: Vec3): Vec3 {
  const center = vertex.getCenter();
  if (vertex instanceof Circle) {
    const a = vertex.getWidth() / 2;
    const b = vertex.getHeight() / 2;
    if (a < 1e-12 || b < 1e-12) return center;
    return add(center, scale(direction, 1 / Math.hypot(direction[0] / a, direction[1] / b)));
  }
  return boundaryPoint(vertex, direction);
}

/** A flat vector turned by an angle, counterclockwise. */
function turn(vector: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [vector[0] * c - vector[1] * s, vector[0] * s + vector[1] * c, vector[2]];
}

/** The points of an arc that turns by an angle, moved, turned and scaled to run from one point to another. */
function arcBetween(from: Vec3, to: Vec3, angle: number): Points {
  const unit = arcPath(0, angle);
  const s = unit[0] as Vec3;
  const e = unit.at(-1) as Vec3;
  const [ex, ey] = [e[0] - s[0], e[1] - s[1]];
  const [wx, wy] = [to[0] - from[0], to[1] - from[1]];
  const length = ex * ex + ey * ey;
  // The complex ratio of the wanted chord to the chord of the unit arc.
  const rx = (wx * ex + wy * ey) / length;
  const ry = (wy * ex - wx * ey) / length;
  return unit.map((p, at): Vec3 => {
    const [x, y] = [p[0] - s[0], p[1] - s[1]];
    return [from[0] + x * rx - y * ry, from[1] + x * ry + y * rx, from[2] + ((to[2] - from[2]) * at) / Math.max(1, unit.length - 1)];
  });
}

/** The shape of the filled triangle, for a tip whose path has lost its length. */
const UNIT_TRIANGLE = cornersPath([
  [0, 0, 0],
  [-1, 0.5, 0],
  [-1, -0.5, 0],
  [0, 0, 0],
]);

/** Draw an edge between the rims of two vertices: its path, and its tip when it is an arrow. */
function placeEdge(edge: VMobject, from: Mobject, to: Mobject, shape: EdgeShape): void {
  const tip = edge instanceof Arrow ? edge.tip : null;
  const hide = (): void => {
    edge.points = [];
    if (tip) tip.points = [];
  };
  const centers = sub(to.getCenter(), from.getCenter());
  if (norm(centers) < 1e-9) return hide();
  const direction = normalize(centers);
  // A bent edge leaves and enters its vertices along the tangents of its arc.
  const leaving = turn(direction, -shape.pathArc / 2);
  const entering = turn(scale(direction, -1), shape.pathArc / 2);
  const start = add(rimPoint(from, leaving), scale(leaving, shape.buff));
  const end = add(rimPoint(to, entering), scale(entering, shape.buff));
  // Vertices that touch or overlap leave no room for an edge.
  if (distance(start, end) < 1e-9 || dot(sub(end, start), direction) <= 0) return hide();
  const path = Math.abs(shape.pathArc) > 1e-9 ? arcBetween(start, end, shape.pathArc) : cornersPath([start, end]);
  if (!tip) {
    edge.points = path;
    return;
  }
  const length = pathLength(path);
  const tipLength = Math.min(shape.tipLength, length / 4);
  const line = partial(path, 0, 1 - tipLength / length);
  const base = line.at(-1) ?? start;
  let unit: Points;
  try {
    unit = unitTipPoints(tip);
  } catch {
    unit = UNIT_TRIANGLE;
  }
  edge.points = line;
  tip.points = placeTipPoints(unit, end, normalize(sub(end, base), direction), tipLength);
}

function styleOf(config: StyleOptions): StyleOptions {
  const style: { -readonly [K in keyof StyleOptions]: StyleOptions[K] } = {};
  if (config.color !== undefined) style.color = config.color;
  if (config.fillColor !== undefined) style.fillColor = config.fillColor;
  if (config.fillOpacity !== undefined) style.fillOpacity = config.fillOpacity;
  if (config.strokeColor !== undefined) style.strokeColor = config.strokeColor;
  if (config.strokeWidth !== undefined) style.strokeWidth = config.strokeWidth;
  if (config.strokeOpacity !== undefined) style.strokeOpacity = config.strokeOpacity;
  return style;
}

/**
 * A graph of vertices joined by edges. A vertex is found by its key with `vertex(key)` and
 * an edge by its pair with `edge(u, v)`; in this undirected graph an edge is the same either
 * way round. The edges are drawn under the vertices and run from rim to rim, and they follow
 * the vertices wherever they move.
 *
 * @example
 * const graph = new Graph([1, 2, 3, 4], [[1, 2], [2, 3], [3, 4], [4, 1]], { layout: "circular", labels: true });
 * stage.play(create(graph));
 * stage.play(graph.vertex(1).animate.shift(UP)); // its two edges follow it
 *
 * @throws Error when a vertex is named twice, when an edge names a vertex the graph does not
 * have, joins a vertex to itself or is given twice, or when the layout cannot place the
 * vertices.
 */
export class Graph extends VMobject {
  /** The keys of the vertices, in the order they were added. */
  vertexKeys: readonly VertexKey[] = [];
  /** The objects of the vertices, in the order of their keys. */
  vertexMobjects: readonly Mobject[] = [];
  /** The pairs of the edges, in the order they were added. */
  edgeKeys: readonly EdgeKey[] = [];
  /** The objects of the edges, in the order of their pairs: a Line, or an Arrow when directed. */
  edgeMobjects: readonly VMobject[] = [];
  /** What each edge keeps to be drawn again. */
  private edgeShapes: readonly EdgeShape[] = [];
  /** How vertices added later look, unless told otherwise. */
  private readonly vertexDefaults: VertexOptions;
  /** How edges added later look, unless told otherwise. */
  private readonly edgeDefaults: EdgeOptions;

  constructor(vertices: VertexKey[], edges: EdgeKey[], options: GraphOptions = {}) {
    super();
    this.vertexDefaults = options;
    this.edgeDefaults = options;
    const places = computeLayout(this.checkVertices(vertices, []), this.checkEdges(edges, vertices, []), options);
    this.insertVertices(vertices, places, options);
    this.insertEdges(edges, options);
  }

  /** True for a graph whose edges go from one vertex to the other. */
  protected isDirected(): boolean {
    return false;
  }

  // ----- Finding vertices and edges -----

  /** The vertices by their keys. */
  get vertices(): ReadonlyMap<VertexKey, Mobject> {
    return new Map(this.vertexKeys.map((key, at) => [key, this.vertexMobjects[at] as Mobject]));
  }

  /** The edges with their pairs, in the order they were added. */
  get edges(): ReadonlyArray<readonly [EdgeKey, VMobject]> {
    return this.edgeKeys.map((key, at) => [key, this.edgeMobjects[at] as VMobject] as const);
  }

  /**
   * The object of a vertex.
   *
   * @throws Error when the graph has no vertex of that key.
   */
  vertex(key: VertexKey): Mobject {
    const at = this.vertexKeys.indexOf(key);
    if (at < 0) throw new Error(`The graph has no vertex ${keyText(key)}.`);
    return this.vertexMobjects[at] as Mobject;
  }

  /**
   * The object of an edge: a Line, or an Arrow in a directed graph.
   *
   * @throws Error when the graph has no edge between the two vertices.
   */
  edge(u: VertexKey, v: VertexKey): VMobject {
    const at = this.edgeIndex([u, v]);
    if (at < 0) throw new Error(`The graph has no edge ${edgeText([u, v])}.`);
    return this.edgeMobjects[at] as VMobject;
  }

  /** True when the graph has a vertex of that key. */
  hasVertex(key: VertexKey): boolean {
    return this.vertexKeys.includes(key);
  }

  /** True when the graph has an edge between the two vertices, in that order when directed. */
  hasEdge(u: VertexKey, v: VertexKey): boolean {
    return this.edgeIndex([u, v]) >= 0;
  }

  private edgeIndex([u, v]: EdgeKey): number {
    return this.edgeKeys.findIndex(([a, b]) => (a === u && b === v) || (!this.isDirected() && a === v && b === u));
  }

  // ----- Changing the graph -----

  /**
   * Add vertices, at places given by key or at the center of the graph.
   *
   * @example
   * graph.addVertices([5, 6], { positions: { 5: [2, 0, 0], 6: [3, 0, 0] } });
   *
   * @throws Error when a key is already a vertex or is given twice.
   */
  addVertices(vertices: VertexKey[], options: VertexOptions & { readonly positions?: Positions } = {}): this {
    this.checkVertices(vertices, this.vertexKeys);
    const center = this.getCenter();
    const places = new Map(vertices.map((key) => [key, lookUp(options.positions, key) ?? center]));
    this.insertVertices(vertices, places, { ...this.vertexDefaults, ...options });
    return this.updateEdges();
  }

  /**
   * Remove vertices, and the edges that touch them.
   *
   * @throws Error when the graph has no vertex of a key.
   */
  removeVertices(...vertices: VertexKey[]): this {
    for (const key of vertices) this.vertex(key);
    const gone = new Set(vertices);
    const keep = this.vertexKeys.map((key) => !gone.has(key));
    const leaving = this.vertexMobjects.filter((_, at) => !keep[at]);
    this.vertexKeys = this.vertexKeys.filter((_, at) => keep[at]);
    this.vertexMobjects = this.vertexMobjects.filter((_, at) => keep[at]);
    this.dropEdges((key) => gone.has(key[0]) || gone.has(key[1]), leaving);
    return this;
  }

  /**
   * Add edges between vertices the graph has.
   *
   * @example
   * graph.addEdges([[1, 3]], { edgeConfig: { color: ACCENT } });
   *
   * @throws Error when an edge names a vertex the graph does not have, joins a vertex to
   * itself, or is already an edge.
   */
  addEdges(edges: EdgeKey[], options: EdgeOptions = {}): this {
    this.checkEdges(edges, this.vertexKeys, this.edgeKeys);
    this.insertEdges(edges, { ...this.edgeDefaults, ...options });
    return this;
  }

  /**
   * Remove edges.
   *
   * @throws Error when the graph has no such edge.
   */
  removeEdges(...edges: EdgeKey[]): this {
    const indices = new Set(
      edges.map((key) => {
        const at = this.edgeIndex(key);
        if (at < 0) throw new Error(`The graph has no edge ${edgeText(key)} to remove.`);
        return at;
      }),
    );
    this.dropEdges((_, at) => indices.has(at));
    return this;
  }

  /**
   * Place the vertices again by a layout, and draw the edges between them. Animated with
   * `animate`, the vertices travel to their new places and the edges with them.
   *
   * @example
   * stage.play(graph.animate.changeLayout({ layout: "tree", rootVertex: 1 }));
   *
   * @throws Error when the layout cannot place the vertices.
   */
  changeLayout(options: LayoutOptions = {}): this {
    const places = computeLayout(this.vertexKeys, this.edgeKeys, options);
    this.vertexKeys.forEach((key, at) => (this.vertexMobjects[at] as Mobject).moveTo(places.get(key) as Vec3));
    return this.updateEdges();
  }

  /** Draw every edge again between the rims of its two vertices, as they are now. */
  updateEdges(): this {
    this.edgeKeys.forEach(([u, v], at) => {
      placeEdge(this.edgeMobjects[at] as VMobject, this.vertex(u), this.vertex(v), this.edgeShapes[at] as EdgeShape);
    });
    return this;
  }

  /**
   * Run the updaters of the graph and of what is inside it, then set the edges from the
   * vertices, so that an edge follows a vertex moved by an animation or by its own updater.
   */
  override update(time: number): this {
    super.update(time);
    if (!this.updatingSuspended) this.updateEdges();
    return this;
  }

  // ----- Inside -----

  private checkVertices(vertices: readonly VertexKey[], existing: readonly VertexKey[]): VertexKey[] {
    const seen = new Set(existing);
    for (const key of vertices) {
      if (typeof key !== "string" && !(typeof key === "number" && Number.isFinite(key))) {
        throw new Error(`A vertex is named by a string or a finite number, and one is named ${String(key)}.`);
      }
      if (seen.has(key)) throw new Error(`The vertex ${keyText(key)} is named twice: each vertex has a key of its own.`);
      seen.add(key);
    }
    return [...vertices];
  }

  private checkEdges(edges: readonly EdgeKey[], vertices: readonly VertexKey[], existing: readonly EdgeKey[]): EdgeKey[] {
    const known = new Set(vertices);
    const taken: EdgeKey[] = [...existing];
    for (const edge of edges) {
      const [u, v] = edge;
      for (const key of [u, v]) {
        if (!known.has(key)) throw new Error(`The edge ${edgeText(edge)} names the vertex ${keyText(key)}, which the graph does not have: add the vertex first.`);
      }
      if (u === v) throw new Error(`The edge ${edgeText(edge)} joins a vertex to itself, which a graph does not draw.`);
      const same = taken.some(([a, b]) => (a === u && b === v) || (!this.isDirected() && a === v && b === u));
      if (same) throw new Error(`The edge ${edgeText(edge)} is given twice${this.isDirected() ? "" : " (an edge of an undirected graph is the same either way round)"}.`);
      taken.push(edge);
    }
    return [...edges];
  }

  private insertVertices(vertices: readonly VertexKey[], places: ReadonlyMap<VertexKey, Vec3>, options: VertexOptions): void {
    const made = vertices.map((key) => {
      const own = lookUp(options.vertexMobjects, key);
      const vertex = own ?? this.makeVertex(key, options);
      return vertex.moveTo(places.get(key) as Vec3);
    });
    this.vertexKeys = [...this.vertexKeys, ...vertices];
    this.vertexMobjects = [...this.vertexMobjects, ...made];
    this.arrangeInside();
  }

  private makeVertex(key: VertexKey, options: VertexOptions): Mobject {
    const config = (typeof options.vertexConfig === "function" ? options.vertexConfig(key) : options.vertexConfig) ?? {};
    const labels = options.labels ?? false;
    let label: string | Text | undefined;
    if (labels === true) label = String(key);
    else if (labels !== false) label = lookUp(labels, key);
    if (label === undefined) return new Dot(config);
    return new LabeledDot(label, { labelColor: options.labelFillColor ?? BACKGROUND, ...config });
  }

  private insertEdges(edges: readonly EdgeKey[], options: EdgeOptions): void {
    const directed = this.isDirected();
    const made: VMobject[] = [];
    const shapes: EdgeShape[] = [];
    for (const key of edges) {
      const config = (typeof options.edgeConfig === "function" ? options.edgeConfig(key) : options.edgeConfig) ?? {};
      const shape: EdgeShape = {
        buff: config.buff ?? 0,
        pathArc: config.pathArc ?? 0,
        tipLength: config.tipLength ?? DEFAULT_EDGE_TIP_LENGTH,
      };
      if (!(shape.buff >= 0) || !Number.isFinite(shape.pathArc) || !(shape.tipLength >= 0)) {
        throw new Error(`The edge ${edgeText(key)} has a buff or a tipLength under 0, or a pathArc that is not a number.`);
      }
      let edge: VMobject;
      if (directed) {
        const arrow = new Arrow(LEFT, RIGHT, { strokeWidth: 4, ...styleOf(config), buff: 0, tipLength: DEFAULT_TIP_LENGTH });
        if (config.tipShape) setArrowTip(arrow, config.tipShape({}));
        edge = arrow;
      } else {
        edge = new Line(LEFT, RIGHT, styleOf(config));
      }
      placeEdge(edge, this.vertex(key[0]), this.vertex(key[1]), shape);
      made.push(edge);
      shapes.push(shape);
    }
    this.edgeKeys = [...this.edgeKeys, ...edges];
    this.edgeMobjects = [...this.edgeMobjects, ...made];
    this.edgeShapes = [...this.edgeShapes, ...shapes];
    this.arrangeInside();
  }

  private dropEdges(drop: (key: EdgeKey, at: number) => boolean, leaving: readonly Mobject[] = []): void {
    const keep = this.edgeKeys.map((key, at) => !drop(key, at));
    const gone = this.edgeMobjects.filter((_, at) => !keep[at]);
    this.edgeKeys = this.edgeKeys.filter((_, at) => keep[at]);
    this.edgeMobjects = this.edgeMobjects.filter((_, at) => keep[at]);
    this.edgeShapes = this.edgeShapes.filter((_, at) => keep[at]);
    this.arrangeInside([...leaving, ...gone]);
  }

  /**
   * Put the edges first, so that they are drawn under the vertices, then anything else added
   * to the graph by hand, without the objects that leave.
   */
  private arrangeInside(leaving: readonly Mobject[] = []): void {
    const skip = new Set<Mobject>([...this.edgeMobjects, ...this.vertexMobjects, ...leaving]);
    const others = this.submobjects.filter((inner) => !skip.has(inner));
    this.submobjects = [...this.edgeMobjects, ...this.vertexMobjects, ...others];
  }
}

/**
 * A graph whose edges go from one vertex to another: each edge is an Arrow whose tip stops at
 * the rim of the vertex it points at. The edges `(u, v)` and `(v, u)` are two edges; give one
 * a `pathArc` so that they do not lie on each other.
 *
 * @example
 * const flow = new DiGraph(["in", "work", "out"], [["in", "work"], ["work", "out"]], { layout: "tree", rootVertex: "in", labels: true });
 * new DiGraph([1, 2], [[1, 2], [2, 1]], { edgeConfig: { pathArc: 0.4, tipShape: stealthTip } });
 *
 * @throws Error in the cases of {@link Graph}.
 */
export class DiGraph extends Graph {
  protected override isDirected(): boolean {
    return true;
  }
}

/**
 * The graph of a number of vertices, each joined to every other, on a circle.
 *
 * @example
 * new VGroup(completeGraph(5), completeGraph(6)).arrange(RIGHT);
 *
 * @throws Error when the number is not a whole number of 1 or more.
 */
export function completeGraph(count: number, options: GraphOptions = {}): Graph {
  const vertices = range(count, "completeGraph");
  const edges: EdgeKey[] = [];
  for (const u of vertices) for (const v of vertices) if (u < v) edges.push([u, v]);
  return new Graph(vertices, edges, { layout: "circular", ...options });
}

/**
 * The graph of a number of vertices joined in a ring, on a circle.
 *
 * @example
 * cycleGraph(6, { labels: true });
 *
 * @throws Error when the number is not a whole number of 3 or more.
 */
export function cycleGraph(count: number, options: GraphOptions = {}): Graph {
  const vertices = range(count, "cycleGraph", 3);
  return new Graph(
    vertices,
    vertices.map((u): EdgeKey => [u, (u + 1) % count]),
    { layout: "circular", ...options },
  );
}

/**
 * The graph of a number of vertices joined in a row, from left to right.
 *
 * @example
 * pathGraph(4, { layoutScale: 3 });
 *
 * @throws Error when the number is not a whole number of 1 or more.
 */
export function pathGraph(count: number, options: GraphOptions = {}): Graph {
  const vertices = range(count, "pathGraph");
  const row: LayoutFunction = ({ scale: [sx] }) => new Map(vertices.map((u) => [u, [count === 1 ? 0 : -sx + (2 * sx * u) / (count - 1), 0, 0] as Vec3]));
  return new Graph(
    vertices,
    vertices.slice(1).map((u): EdgeKey => [u - 1, u]),
    { layout: row, ...options },
  );
}

/**
 * The graph of a grid of rows and columns, each vertex joined to its neighbors. The vertex of
 * row `r` and column `c`, both from 0 and from the top left, is `r * cols + c`.
 *
 * @example
 * gridGraph(3, 4);
 *
 * @throws Error when a number is not a whole number of 1 or more.
 */
export function gridGraph(rows: number, cols: number, options: GraphOptions = {}): Graph {
  const vertices = range(rows * cols, "gridGraph");
  range(rows, "gridGraph");
  range(cols, "gridGraph");
  const edges: EdgeKey[] = [];
  for (const u of vertices) {
    if (u % cols < cols - 1) edges.push([u, u + 1]);
    if (u + cols < rows * cols) edges.push([u, u + cols]);
  }
  const grid: LayoutFunction = ({ scale: [sx, sy] }) => {
    const step = Math.min(cols > 1 ? (2 * sx) / (cols - 1) : Infinity, rows > 1 ? (2 * sy) / (rows - 1) : Infinity);
    const gap = Number.isFinite(step) ? step : 0;
    return new Map(vertices.map((u) => [u, [((u % cols) - (cols - 1) / 2) * gap, ((rows - 1) / 2 - Math.floor(u / cols)) * gap, 0] as Vec3]));
  };
  return new Graph(vertices, edges, { layout: grid, ...options });
}

/**
 * The tree in which every vertex but the leaves has the same number of children, to a depth,
 * drawn as a tree from its root 0.
 *
 * @example
 * balancedTree(2, 3, { labels: true });
 *
 * @throws Error when the number of children is not a whole number of 1 or more, or the
 * depth is not a whole number of 0 or more.
 */
export function balancedTree(children: number, depth: number, options: GraphOptions = {}): Graph {
  range(children, "balancedTree");
  if (!Number.isInteger(depth) || depth < 0) throw new Error(`balancedTree takes a depth that is a whole number of 0 or more, and it is ${depth}.`);
  const count = children === 1 ? depth + 1 : (children ** (depth + 1) - 1) / (children - 1);
  if (count > 10_000) throw new Error(`balancedTree would make ${count} vertices, and a graph drawn by the engine holds 10000 at most.`);
  const vertices = range(count, "balancedTree");
  const edges = vertices.slice(1).map((v): EdgeKey => [Math.floor((v - 1) / children), v]);
  return new Graph(vertices, edges, { layout: "tree", rootVertex: 0, ...options });
}

function range(count: number, name: string, least = 1): number[] {
  if (!Number.isInteger(count) || count < least) throw new Error(`${name} takes a whole number of ${least} or more, and it was given ${count}.`);
  return Array.from({ length: count }, (_, at) => at);
}
