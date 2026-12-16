import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import {
  CONNECTOR_END_GAP,
  CURVE_PIECES,
  ROUTE_CLEARANCE,
  ELBOW_STRAIGHT_OVERLAP,
  type NodeFrame,
  PlanIndex,
  connect,
  crosses,
  curved,
  documentPaint,
  facingSide,
  PlanVersionError,
  ease,
  frameAt,
  handPoints,
  outlineAt,
  pathTo,
  routeAround,
  sceneTitle,
  sideMiddle,
  stateAt,
  throughBends,
} from "../src/index.ts";
import { placeOf } from "../src/state.ts";

function load(name: string): PlanIndex {
  const plans = inject("plans");
  const json = plans[name];
  if (!json) throw new Error(`no plan ${name}`);
  return new PlanIndex(JSON.parse(json) as Plan);
}

function node(nodes: readonly NodeFrame[], key: string): NodeFrame {
  const found = nodes.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`no node ${key} among ${nodes.map((n) => n.key).join(", ")}`);
  return found;
}

const osi = load("osi-model");
const story = "main";
const at = (scene: string, timeMs: number) => {
  const path = pathTo(osi.story(story), scene);
  if (!path) throw new Error(`no path to ${scene}`);
  return { story, path, timeMs };
};

function shape(kind: NodeFrame["shape"], x: number, y: number, width: number, height: number): NodeFrame {
  return { key: kind, shape: kind, x, y, width, height, points: [], rotate: 0, labels: [], opacity: 1, dimmed: 0, focus: false, fill: null, stroke: null, strokeWidth: null };
}

describe("a connector between two boxes", () => {
  test("runs straight between the outlines of the shapes, an ellipse's and a diamond's own, and stops short of the end", () => {
    // Two boxes on one line: the start on the right edge of the first, the end a gap before
    // the left edge of the second.
    expect(connect(shape("rectangle", 0, 0, 200, 100), shape("rectangle", 400, 0, 200, 100), false)).toEqual([
      [200, 50],
      [400 - CONNECTOR_END_GAP, 50],
    ]);
    // A diagonal from an ellipse leaves its curve, not the corner of the box around it.
    const [start] = connect(shape("ellipse", 0, 0, 200, 100), shape("rectangle", 400, 400, 200, 100), false);
    const [cx, cy, rx, ry] = [100, 50, 100, 50];
    expect(((start?.[0] ?? 0) - cx) ** 2 / rx ** 2 + ((start?.[1] ?? 0) - cy) ** 2 / ry ** 2).toBeCloseTo(1, 6);
    // Into a diamond along a diagonal: the end lies a gap outside its edge, inside its box.
    const end = connect(shape("rectangle", 0, 0, 200, 100), shape("diamond", 400, 300, 200, 200), false).at(-1) ?? [0, 0];
    expect(Math.abs(end[0] - 500) / 100 + Math.abs(end[1] - 400) / 100).toBeGreaterThan(1);
    expect(Math.abs(end[0] - 500) / 100 + Math.abs(end[1] - 400) / 100).toBeLessThan(1.1);
  });

  test("an elbow fixed to the sides it takes by itself turns halfway all the same", () => {
    const [from, to] = [shape("rectangle", 0, 0, 100, 60), shape("rectangle", 300, 200, 100, 60)];
    const free = connect(from, to, true);
    expect(connect(from, to, true, { toSide: "left" })).toEqual(free);
    expect(connect(from, to, true, { fromSide: "right", toSide: "left" })).toEqual(free);
    // Another side, or a box in the way, still takes the way around.
    expect(connect(from, to, true, { toSide: "top" }).at(-1)).toEqual([350, 194]);
    expect(connect(from, to, true, { toSide: "left", around: [{ x: 180, y: 80, width: 40, height: 40 }] })).not.toEqual(free);
  });

  test("runs as an elbow from the facing sides: straight through what the boxes share, otherwise turning halfway", () => {
    // Side by side, sharing all of their height: one straight segment.
    expect(connect(shape("rectangle", 0, 0, 200, 100), shape("rectangle", 400, 20, 200, 100), true)).toEqual([
      [200, 60],
      [400 - CONNECTOR_END_GAP, 60],
    ]);
    // Apart on both axes, further across: out of the right side, turning halfway between them.
    expect(connect(shape("rectangle", 0, 0, 100, 60), shape("rectangle", 300, 200, 100, 60), true)).toEqual([
      [100, 30],
      [200, 30],
      [200, 230],
      [300 - CONNECTOR_END_GAP, 230],
    ]);
    // One above the other, sharing less than ELBOW_STRAIGHT_OVERLAP of their width: down from
    // the bottom, across halfway, down into the top.
    const shared = ELBOW_STRAIGHT_OVERLAP - 4;
    expect(connect(shape("rectangle", 0, 0, 100, 60), shape("rectangle", 100 - shared, 300, 100, 60), true)).toEqual([
      [50, 60],
      [50, 180],
      [150 - shared, 180],
      [150 - shared, 300 - CONNECTOR_END_GAP],
    ]);
  });
});

describe("the line and the ends of a connector", () => {
  test("come from its line, head and tail, only when written, and a connector of a canvas is not a link of Mermaid", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const position = { story: "main", path: pathTo(new PlanIndex(plan).story("main"), "what-tcp-ip-implements") as string[], timeMs: 1e9 };
    const before = frameAt(new PlanIndex(plan), position);
    const first = before.nodes.find((each) => each.shape === "connector") as NodeFrame;
    const view = plan.views.find((each) => each.id === before.view) as Plan["views"][number];
    const styled = view.appearances.find((each) => each.relation === first.key) as Plan["views"][number]["appearances"][number];
    Object.assign(styled.properties, { line: "dotted", head: "open", tail: "cross" });
    const frame = frameAt(new PlanIndex(plan), position);
    const connectors = frame.nodes.filter((each) => each.shape === "connector");
    const drawn = connectors.find((each) => each.key === styled.relation);
    expect(drawn).toMatchObject({ line: "dotted", head: "open", tail: "cross" });
    expect(drawn?.link).toBeUndefined();
    // A connector that writes none of them keeps none: the renderer gives it a solid line and an arrow.
    const plain = connectors.find((each) => each.key !== styled.relation);
    expect([plain?.line, plain?.head, plain?.tail]).toEqual([undefined, undefined, undefined]);
  });
});

describe("a diamond and a line drawn by hand", () => {
  test("a diamond is its own shape, and a connector stops at its outline", () => {
    const index = load("diamond-and-a-line-drawn-by-hand");
    const frame = frameAt(index, { story: "main", path: ["the-page"], timeMs: index.story("main").scenes[0]?.durationMs ?? 0 });
    expect(node(frame.nodes, "paid").shape).toBe("diamond");
    // The elbow reaches the left corner of the diamond, at 1040, 520, short by its gap.
    const end = node(frame.nodes, "order-to-paid").points.at(-1);
    expect(end?.[1]).toBe(520);
    expect(end?.[0]).toBeLessThan(1040);
  });

  test("a line takes its points from its at, and its box is the box around them", () => {
    const index = load("diamond-and-a-line-drawn-by-hand");
    const frame = frameAt(index, { story: "main", path: ["the-page"], timeMs: index.story("main").scenes[0]?.durationMs ?? 0 });
    const circled = node(frame.nodes, "page/circled");
    expect(circled.shape).toBe("line");
    // A loop around the diamond, whose middle is 1240, 520.
    expect(circled.points).toHaveLength(13);
    expect(circled.points[0]).toEqual([1240, 340]);
    expect(circled.points[3]).toEqual([1480, 520]);
    expect([circled.x, circled.y, circled.width, circled.height]).toEqual([1000, 340, 480, 360]);
    expect(circled.stroke).toBe("vermilion");
    expect(handPoints([[0, 0], [12, 4]], [100, 50])).toEqual([[100, 50], [112, 54]]);
    expect(handPoints([[0, 0]], [100, 50])).toBeNull();
  });
});

describe("connectors bent, fixed and routed around", () => {
  const index = load("connectors-bent-fixed-and-routed-around");
  const frame = frameAt(index, { story: "main", path: ["the-network"], timeMs: index.story("main").scenes[0]?.durationMs ?? 0 });
  const firewall = node(frame.nodes, "firewall");

  test("an elbow that would cross a box of its view goes around it, at right angles", () => {
    const request = node(frame.nodes, "request").points;
    // From the right side of the client to the left side of the server, never through the firewall.
    expect(request[0]).toEqual([480, 540]);
    expect(request.at(-1)?.[1]).toBe(540);
    expect(crosses(request, [firewall])).toBe(false);
    for (let index = 1; index < request.length; index += 1) {
      const [a, b] = [request[index - 1]!, request[index]!];
      expect(a[0] === b[0] || a[1] === b[1]).toBe(true);
    }
    // It keeps the clearance from the firewall: its top runs 24 above it.
    expect(Math.min(...request.map((point) => point[1]))).toBe(firewall.y - ROUTE_CLEARANCE);
  });

  test("an end fixed to a side leaves and enters the middle of that side", () => {
    const reply = node(frame.nodes, "reply").points;
    // The bottom of the server, then under the firewall, into the bottom of the client, short by the gap of its arrowhead.
    expect(reply[0]).toEqual([1600, 640]);
    expect(reply.at(-1)).toEqual([320, 640 + CONNECTOR_END_GAP]);
    expect(Math.max(...reply.map((point) => point[1]))).toBe(firewall.y + firewall.height + ROUTE_CLEARANCE);
    expect(crosses(reply, [firewall])).toBe(false);
  });

  test("a straight connector passes through its bends, which its node names", () => {
    const watches = node(frame.nodes, "watches");
    expect(watches.bends).toEqual([[1600, 180]]);
    expect(watches.points[1]).toEqual([1600, 180]);
    // It leaves the ellipse of the monitor on its outline toward the bend, at its right end.
    expect(watches.points[0]).toEqual([1120, 180]);
    // And enters the top of the server from above, short by its gap.
    expect(watches.points[2]).toEqual([1600, 440 - CONNECTOR_END_GAP]);
    expect(node(frame.nodes, "request").bends).toBeUndefined();
  });

  test("an elbow through bends runs along one axis and turns once onto the other", () => {
    const box = (x: number) => ({ x, y: 0, width: 100, height: 60 });
    expect(throughBends(box(0), box(400), [[250, 200]], true)).toEqual([[50, 60], [50, 200], [250, 200], [450, 200], [450, 60]]);
    // A bend level with a box leaves its side straight toward it.
    expect(throughBends(box(0), box(400), [[250, 30]], true)).toEqual([[100, 30], [250, 30], [400, 30]]);
    // A fixed side wins over the side that faces the bend, at its middle.
    expect(throughBends(box(0), box(400), [[250, 30]], true, "top", null)[0]).toEqual([50, 0]);
    // A bend dragged under the firewall: out of the bottom of the client and into the bottom of
    // the server, never back along the line it came by, nor through the firewall.
    const client = { x: 160, y: 440, width: 320, height: 200 };
    const server = { x: 1440, y: 440, width: 320, height: 200 };
    expect(throughBends(client, server, [[960, 860]], true, null, null, [firewall])).toEqual([[320, 640], [320, 860], [960, 860], [1600, 860], [1600, 640]]);
  });

  test("a route around finds none when the box it leaves is walled in, and the elbow then runs as before", () => {
    const a = { x: 0, y: 0, width: 100, height: 60 };
    const b = { x: 600, y: 0, width: 100, height: 60 };
    // A box that overlaps an end, such as a frame drawn around it, is not gone around.
    expect(routeAround(a, b, [{ x: -50, y: -50, width: 200, height: 160 }])).toEqual([[100, 30], [600, 30]]);
    expect(connect(a, b, true, { around: [{ x: 300, y: 200, width: 50, height: 50 }] })).toEqual([[100, 30], [594, 30]]);
    expect(sideMiddle(a, "bottom")).toEqual([50, 60]);
    expect(facingSide(a, [400, 40])).toBe("right");
  });
});

describe("the background of a view", () => {
  test("is a token for a word of the theme, as written for a hexadecimal, and null when the view writes none", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const position = { story: "main", path: pathTo(new PlanIndex(plan).story("main"), "what-tcp-ip-implements") as string[], timeMs: 1e9 };
    const shown = frameAt(new PlanIndex(plan), position);
    expect(shown.background).toBeNull();
    const view = plan.views.find((each) => each.id === shown.view) as Plan["views"][number];
    Object.assign(view.properties, { background: "pale-yellow" });
    expect(frameAt(new PlanIndex(plan), position).background).toEqual(documentPaint("pale-yellow"));
    expect(documentPaint("pale-yellow")).toBe("token:pale.yellow");
    Object.assign(view.properties, { background: "#fdf6e3" });
    expect(frameAt(new PlanIndex(plan), position).background).toBe("#fdf6e3");
  });
});

describe("a curved connector", () => {
  test("bends through the turns of its elbow, from the same start to the same end", () => {
    const elbow: [number, number][] = [[0, 0], [50, 0], [50, 100], [100, 100]];
    const curve = curved(elbow);
    expect(curve).toHaveLength(CURVE_PIECES + 1);
    expect([curve[0], curve.at(-1)]).toEqual([[0, 0], [100, 100]]);
    // It leaves level, as the elbow does, and passes the middle of the elbow.
    expect(curve[1]?.[1]).toBeLessThan(2);
    expect(curve[CURVE_PIECES / 2]).toEqual([50, 50]);
    // Two points stay a straight line; more than four round each turn.
    expect(curved([[0, 0], [10, 0]])).toEqual([[0, 0], [10, 0]]);
    const five = curved([[0, 0], [40, 0], [40, 40], [80, 40], [80, 80]]);
    expect([five[0], five.at(-1)]).toEqual([[0, 0], [80, 80]]);
    expect(five).toHaveLength(3 * CURVE_PIECES + 1);
  });

  test("is what a canvas writes as connector curved, and a head of Excalidraw is kept", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const position = { story: "main", path: pathTo(new PlanIndex(plan).story("main"), "what-tcp-ip-implements") as string[], timeMs: 1e9 };
    const before = frameAt(new PlanIndex(plan), position);
    const first = before.nodes.find((each) => each.shape === "connector") as NodeFrame;
    const view = plan.views.find((each) => each.id === before.view) as Plan["views"][number];
    const styled = view.appearances.find((each) => each.relation === first.key) as Plan["views"][number]["appearances"][number];
    Object.assign(styled.properties, { connector: "curved", head: "crowfoot-many", tail: "diamond-outline" });
    const drawn = frameAt(new PlanIndex(plan), position).nodes.find((each) => each.key === styled.relation);
    expect(drawn).toMatchObject({ head: "crowfoot-many", tail: "diamond-outline" });
    // A curve is drawn in pieces, unless its two boxes are joined straight.
    expect(drawn?.points.length === 2 || drawn?.points.length === CURVE_PIECES + 1).toBe(true);
  });
});

describe("where the words of a box stand", () => {
  test("come from its text-align and vertical-align, only when written and known", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const position = { story: "main", path: ["seven-layers"], timeMs: 1e9 };
    const view = plan.views.find((each) => each.id === "stack") as Plan["views"][number];
    const [first, second] = view.appearances.filter((each) => each.entity);
    if (!first || !second) throw new Error("The stack has no two boxes.");
    Object.assign(first.properties, { "text-align": "left", "vertical-align": "top" });
    Object.assign(second.properties, { "text-align": "sideways" });
    const frame = frameAt(new PlanIndex(plan), position);
    expect(frame.nodes.find((each) => each.key === first.entity)).toMatchObject({ textAlign: "left", verticalAlign: "top" });
    const plain = frame.nodes.find((each) => each.key === second.entity);
    expect([plain?.textAlign, plain?.verticalAlign]).toEqual([undefined, undefined]);
  });

  test("a box takes the line and the font size its canvas writes, and leaves out a size that is not a length", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const position = { story: "main", path: ["seven-layers"], timeMs: 1e9 };
    const view = plan.views.find((each) => each.id === "stack") as Plan["views"][number];
    const [first, second] = view.appearances.filter((each) => each.entity);
    if (!first || !second) throw new Error("The stack has no two boxes.");
    Object.assign(first.properties, { line: "dashed", "font-size": 48 });
    Object.assign(second.properties, { "font-size": 0 });
    const frame = frameAt(new PlanIndex(plan), position);
    expect(frame.nodes.find((each) => each.key === first.entity)).toMatchObject({ line: "dashed", fontSize: 48 });
    const plain = frame.nodes.find((each) => each.key === second.entity);
    expect([plain?.line, plain?.fontSize]).toEqual([undefined, undefined]);
  });
  test("a box takes the drawn look its canvas writes, and nothing for the clean one", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const view = plan.views.find((each) => each.id === "stack") as Plan["views"][number];
    const [first, second, third] = view.appearances.filter((each) => each.entity);
    if (!first || !second || !third) throw new Error("The stack has no three boxes.");
    Object.assign(first.properties, { fill: "soft-blue", "fill-style": "cross-hatch", sloppiness: "cartoonist", "font-family": "hand-drawn" });
    // A fill of lines without a fill draws nothing, and the words of an architect and of the theme say nothing.
    Object.assign(second.properties, { "fill-style": "hachure", sloppiness: "artist", "font-family": "code" });
    Object.assign(third.properties, { fill: "soft-blue", "fill-style": "solid", sloppiness: "architect", "font-family": "normal" });
    const frame = frameAt(new PlanIndex(plan), { story: "main", path: ["seven-layers"], timeMs: 1e9 });
    const look = (key: string | null | undefined) => {
      const node = frame.nodes.find((each) => each.key === key);
      return [node?.hatch, node?.hand, node?.font];
    };
    expect(look(first.entity)).toEqual(["cross-hatch", "cartoonist", "hand"]);
    expect(look(second.entity)).toEqual([undefined, "artist", "code"]);
    expect(look(third.entity)).toEqual([undefined, undefined, undefined]);
  });
  test("an appearance takes its opacity as a fraction apart from how far it is shown, and a box its sharp edges", () => {
    const plan = JSON.parse(inject("plans")["osi-model"] as string) as Plan;
    const position = { story: "main", path: ["seven-layers"], timeMs: 1e9 };
    const view = plan.views.find((each) => each.id === "stack") as Plan["views"][number];
    const [first, second, third] = view.appearances.filter((each) => each.entity);
    if (!first || !second || !third) throw new Error("The stack has no three boxes.");
    Object.assign(first.properties, { opacity: 40, edges: "sharp" });
    Object.assign(second.properties, { opacity: 0, shape: "diamond" });
    Object.assign(third.properties, { opacity: 100, shape: "diamond", edges: "sharp" });
    const frame = frameAt(new PlanIndex(plan), position);
    const node = (key: string | null | undefined) => frame.nodes.find((each) => each.key === key);
    // Drawn at 0, a box is still in the frame, revealed, for an editor to select.
    expect(node(first.entity)).toMatchObject({ opacity: 1, alpha: 0.4, edges: "sharp" });
    expect(node(second.entity)).toMatchObject({ opacity: 1, alpha: 0, edges: "round" });
    expect(node(third.entity)).toMatchObject({ opacity: 1, edges: "sharp" });
    expect(node(third.entity)?.alpha).toBeUndefined();
    const plain = frame.nodes.find((each) => each.shape === "rectangle" && each.key !== first.entity);
    expect([plain?.alpha, plain?.edges]).toEqual([undefined, undefined]);
  });
});

describe("a frame for an editor", () => {
  test("draws what the moment does not show as ghosts at the opacity asked for, and the player leaves them out", () => {
    const first = { story: "main", path: ["seven-layers"], timeMs: 0 };
    const played = frameAt(osi, first);
    const edited = frameAt(osi, first, { ghost: 0.3 });
    expect(played.nodes.some((each) => each.ghost)).toBe(false);
    const ghosts = edited.nodes.filter((each) => each.ghost);
    expect(ghosts.length).toBeGreaterThan(0);
    expect(ghosts.every((each) => each.opacity === 0.3)).toBe(true);
    // Every node the player draws is drawn by the editor too, as it is.
    for (const shown of played.nodes) expect(edited.nodes.find((each) => each.key === shown.key)).toEqual(shown);
  });
});

describe("a view the compiler laid out", () => {
  const laid = load("automatic-layout");
  const end = { story: "main", path: ["the-loop"], timeMs: 99_999 };

  test("draws each box where the plan placed it, at the size it was given", () => {
    const frame = frameAt(laid, end);
    expect(node(frame.nodes, "desired")).toMatchObject({ x: 600, y: 260, width: 200, height: 80 });
    expect(node(frame.nodes, "scheduler")).toMatchObject({ width: 240, height: 80 });
  });

  test("joins the boxes with their connectors, and zooms to where they stand", () => {
    const frame = frameAt(laid, end);
    const reads = node(frame.nodes, "reads");
    const desired = node(frame.nodes, "desired");
    // The connector leaves Desired from its bottom edge, toward Compare below.
    expect(reads.points[0]?.[1]).toBe(desired.y + desired.height);
    expect(placeOf(laid, "loop", "observe")).toEqual([600, 740]);
  });

  test("draws a connector along the route the plan gives it, around the box between", () => {
    const observed = node(frameAt(laid, end).nodes, "observed");
    // From the top of Observe, left of Act, into the bottom of Compare.
    expect(observed.points).toEqual([
      [666, 740],
      [666, 700],
      [560, 700],
      [560, 540],
      [666, 540],
      [666, 500],
    ]);
  });

  test("leaves the route for a line from edge to edge once a box it joins has moved", () => {
    const plan = JSON.parse(inject("plans")["automatic-layout"] ?? "null") as Plan;
    const scene = plan.stories[0]?.scenes[0];
    if (!scene) throw new Error("the fixture has a scene");
    const last = scene.steps.at(-1);
    const startMs = (last?.startMs ?? 0) + (last?.durationMs ?? 0);
    scene.steps.push({ startMs, durationMs: 500, easing: "ease-in-out", action: "move", targets: ["node"], to: [1300, 700] } as (typeof scene.steps)[number]);
    scene.durationMs = startMs + 500;
    const frame = frameAt(new PlanIndex(plan), end);
    const binds = node(frame.nodes, "binds");
    const moved = node(frame.nodes, "node");
    expect(moved).toMatchObject({ x: 1300, y: 700 });
    // Two points, the last a gap short of the edge of the box where it now stands.
    expect(binds.points).toHaveLength(2);
    expect(binds.points[1]?.[1]).toBeGreaterThanOrEqual(700 - CONNECTOR_END_GAP - 0.001);
    // A connector whose boxes stayed keeps its route.
    expect(node(frame.nodes, "observed").points).toHaveLength(6);
  });
});

describe("the name of a scene", () => {
  const titled = load("scene-title").story("main");

  test("is its title as written, which the plan carries", () => {
    expect(titled.scenes.map((scene) => scene.title)).toEqual(["What TCP/IP implements", null, "no"]);
    expect(sceneTitle(titled.scenes[0]!)).toBe("What TCP/IP implements");
    // A title is text: a word that YAML 1.1 reads as false stays a word.
    expect(sceneTitle(titled.scenes[2]!)).toBe("no");
  });

  test("is its identifier as words when it has no title", () => {
    expect(sceneTitle(titled.scenes[1]!)).toBe("The network");
  });

  test("is what the outline announces", () => {
    expect(outlineAt(osi, at("what-tcp-ip-implements", 0)).scene).toBe("What TCP/IP implements");
  });
});

describe("easing", () => {
  test("follows the CSS curves", () => {
    expect(ease("linear", 0.3)).toBe(0.3);
    expect(ease("ease-in-out", 0.5)).toBeCloseTo(0.5, 6);
    // cubic-bezier(0, 0, 0.58, 1) at 0.5, solved apart from this code to 0.684643187.
    expect(ease("ease-out", 0.5)).toBeCloseTo(0.684643187, 8);
    expect(ease("ease-in", 0)).toBe(0);
    expect(ease("ease-in", 1)).toBe(1);
  });
});

describe("the OSI model", () => {
  test("the same position always gives the same frame", () => {
    const position = at("down-the-sender", 1234);
    expect(frameAt(osi, position)).toEqual(frameAt(osi, position));
  });

  test("starts with nothing shown and reveals the seven layers from the top", () => {
    expect(frameAt(osi, at("seven-layers", 0)).nodes).toEqual([]);
    const end = frameAt(osi, at("seven-layers", 4300));
    expect(end.view).toBe("stack");
    expect(end.nodes.map((n) => n.key)).toEqual([
      "stack/stack-title",
      "application",
      "presentation",
      "session",
      "transport",
      "network",
      "data-link",
      "physical",
    ]);
    // The title takes 500 ms and each layer 400 ms, so the presentation layer is revealed
    // from 900 to 1300 ms, and halfway at 1100.
    const half = frameAt(osi, at("seven-layers", 1100));
    expect(node(half.nodes, "presentation").opacity).toBeCloseTo(ease("ease-out", 0.5), 6);
  });

  test("a morph moves each layer from its place in the stack to the sender's side", () => {
    // The morph lasts 1.2 s with ease-in-out, so at 600 ms each layer is halfway.
    const middle = frameAt(osi, at("two-hosts", 600));
    const application = node(middle.nodes, "application");
    expect(application.x).toBeCloseTo((760 + 160) / 2, 6);
    expect(application.width).toBeCloseTo((400 + 360) / 2, 6);
    expect(application.opacity).toBe(1);
    // The title, which the new view does not show, fades out.
    expect(node(middle.nodes, "stack/stack-title").opacity).toBeCloseTo(0.5, 6);
    // The label changes from "7 Application" to "Application" without the two overlapping.
    for (let time = 0; time <= 1200; time += 50) {
      const labels = node(frameAt(osi, at("two-hosts", time)).nodes, "application").labels;
      expect(labels.filter((label) => label.opacity > 0).length).toBeLessThanOrEqual(1);
    }
    const end = frameAt(osi, at("two-hosts", 1200));
    expect(end.view).toBe("hosts");
    expect(node(end.nodes, "application").x).toBe(160);
  });

  test("the packet gains a header at each layer and the frame at a checkpoint is exact", () => {
    const state = stateAt(osi, at("down-the-sender", 2600));
    expect(state.states["message"]).toEqual({ from: "data", to: "segment", progress: 1 });
    expect(state.moved["hosts|message"]).toEqual([560, 490]);
    const bits = frameAt(osi, at("down-the-sender", 4400));
    expect(node(bits.nodes, "message").labels).toEqual([
      { text: "0110 1001 0011 1010 1100 0101", opacity: 1 },
    ]);
    // During a change of state the two texts crossfade.
    const changing = frameAt(osi, at("down-the-sender", 2300));
    expect(node(changing.nodes, "message").labels.map((l) => l.text)).toEqual([
      "DATA",
      "TCP | DATA",
    ]);
  });

  test("a component whose appearance writes a text shows the text and its state", () => {
    const k8s = load("kubernetes-internals");
    const into = (scene: string, timeMs: number) => {
      const path = pathTo(k8s.story(story), scene);
      if (!path) throw new Error(`no path to ${scene}`);
      return { story, path, timeMs };
    };
    // Three Pods wait for a node: each is named, so they can be told apart.
    const waiting = frameAt(k8s, into("the-control-loop", 99_000));
    expect(["web-1", "web-2", "web-3"].map((pod) => node(waiting.nodes, pod).labels)).toEqual([
      [{ text: "web-1: Pending", opacity: 1 }],
      [{ text: "web-2: Pending", opacity: 1 }],
      [{ text: "web-3: Pending", opacity: 1 }],
    ]);
    const running = frameAt(k8s, into("into-a-pod", 99_000));
    expect(node(running.nodes, "web-2").labels).toEqual([{ text: "web-2: Running", opacity: 1 }]);
    expect(node(running.nodes, "web").labels).toEqual([{ text: "web: Running", opacity: 1 }]);
  });

  test("a spotlight dims what it does not name and marks what it names", () => {
    const frame = frameAt(osi, at("down-the-sender", 4400));
    expect(node(frame.nodes, "physical").focus).toBe(true);
    expect(node(frame.nodes, "physical").opacity).toBe(1);
    // The dimming stands apart from the opacity: the renderer dims the shape and turns the
    // label to the muted color, so the label stays readable.
    expect(node(frame.nodes, "application").opacity).toBe(1);
    expect(node(frame.nodes, "application").dimmed).toBeCloseTo(1, 6);
    expect(node(frame.nodes, "physical").dimmed).toBe(0);
    expect(node(frame.nodes, "application").focus).toBe(false);
  });

  test("the receiver's layers are named through their view", () => {
    const frame = frameAt(osi, at("up-the-receiver", 2700));
    expect(node(frame.nodes, "hosts/receiver-application").focus).toBe(true);
    expect(stateAt(osi, at("up-the-receiver", 2700)).states["message"]?.to).toBe("data");
  });

  test("reduced motion crossfades in 200 ms and highlights the layers for the length of the morph", () => {
    const reduced = { reducedMotion: true };
    const early = frameAt(osi, at("two-hosts", 250), reduced);
    expect(early.view).toBe("hosts");
    // No layer is between two places.
    expect(node(early.nodes, "application").x).toBe(160);
    expect(node(early.nodes, "application").focus).toBe(true);
    const later = frameAt(osi, at("two-hosts", 1300), reduced);
    expect(node(later.nodes, "application").focus).toBe(false);
  });

  test("the outline says what is shown and what the scene did", () => {
    const outline = outlineAt(osi, at("down-the-sender", 4400));
    expect(outline.scene).toBe("Down the sender");
    expect(outline.shown).toContain("Application");
    expect(outline.shown).toContain("The message");
    expect(outline.changes[0]).toBe("Shows The message.");
    expect(outline.changes).toContain("The message becomes TCP | DATA.");
  });

  test("the last scene draws a connector between each OSI layer and the TCP/IP layer that covers it", () => {
    const frame = frameAt(osi, at("what-tcp-ip-implements", 5200));
    const connector = node(frame.nodes, "covers-network");
    expect(connector.shape).toBe("connector");
    // From the right edge of Internet to a gap short of the left edge of Network, at 660.
    expect(connector.points).toEqual([
      [1200, 670],
      [660 + CONNECTOR_END_GAP, 670],
    ]);
    expect(frame.nodes.some((n) => n.key === "message")).toBe(false);
    const outline = outlineAt(osi, at("what-tcp-ip-implements", 5200));
    // In the order the document reveals them.
    expect(outline.changes).toContain(
      "Shows TCP/IP transport layer covers Transport, TCP/IP internet layer covers Network, TCP/IP link layer covers Data link, TCP/IP link layer covers Physical.",
    );
  });
});

describe("paths and checkpoints", () => {
  const plan = load("checkpoints-and-choices");
  const main = plan.story("main");

  test("a scene reached by a choice starts where its checkpoint says, so a branch leaves no trace", () => {
    const direct = { story: "main", path: ["scheduling", "summary"], timeMs: 0 };
    const through = { story: "main", path: ["scheduling", "failure", "summary"], timeMs: 0 };
    expect(frameAt(plan, through)).toEqual(frameAt(plan, direct));
    expect(pathTo(main, "summary")).toEqual(["scheduling", "summary"]);
  });

  test("a first scene starts in the view it names", () => {
    expect(frameAt(plan, { story: "main", path: ["scheduling"], timeMs: 0 }).view).toBe("cluster");
  });

  test("a plan of another form is refused with what to do", () => {
    const other = { ...plan.plan, plan: 1 } as Plan;
    expect(() => new PlanIndex(other)).toThrow(PlanVersionError);
    expect(() => new PlanIndex(other)).toThrow(/reads the form 0/);
  });
});

describe("the fixture of a morph", () => {
  test("a crossfade between views that share no entity draws both, keyed apart", () => {
    const plan = load("morph-between-views");
    const path = pathTo(plan.story("main"), "the-end") as string[];
    const middle = frameAt(plan, { story: "main", path, timeMs: 400 });
    const keys = middle.nodes.map((n) => n.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
