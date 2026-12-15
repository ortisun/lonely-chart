// Groups and pan, design 6, played on the fixture `35-groups-and-pan`: an action on a group
// acts on its members, a move of a group keeps each member's place in it, the frame follows
// its members, and a pan keeps the size of the camera and ends where its target ends.
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { type NodeFrame, PlanIndex, frameAt, outlineAt, stateAt } from "../src/index.ts";

function load(name: string): PlanIndex {
  const json = inject("plans")[name];
  if (!json) throw new Error(`no plan ${name}`);
  return new PlanIndex(JSON.parse(json) as Plan);
}

const index = load("groups-and-pan");
const first = (timeMs: number) => ({ story: "main", path: ["the-hosts"], timeMs });
const across = (timeMs: number) => ({ story: "main", path: ["the-hosts", "across"], timeMs });

function node(nodes: readonly NodeFrame[], key: string): NodeFrame | undefined {
  return nodes.find((candidate) => candidate.key === key);
}

const middle = (rect: { x: number; y: number; width: number; height: number }) => [rect.x + rect.width / 2, rect.y + rect.height / 2];

describe("a group", () => {
  test("is revealed with its members and the groups it holds", () => {
    const state = stateAt(index, first(500));
    for (const key of ["hosts/both-hosts", "hosts/sender", "hosts/receiver", "sender-transport", "sender-network", "receiver-transport", "receiver-network"]) {
      expect(state.shown[key], key).toBe(1);
    }
    // The message is not a member of any group revealed.
    expect(state.shown["message"]).toBeUndefined();
  });

  test("draws its frame around its members, under the members written after it", () => {
    const nodes = frameAt(index, first(500)).nodes;
    const frame = node(nodes, "hosts/sender");
    expect(frame).toMatchObject({ shape: "frame", x: 140, y: 280, width: 400, height: 250, opacity: 1, labels: [] });
    // The frame comes first in the list of appearances, so it is drawn before its members.
    const order = nodes.map((candidate) => candidate.key);
    expect(order.indexOf("hosts/sender")).toBeLessThan(order.indexOf("sender-transport"));
    // A group without a shape draws nothing.
    expect(node(nodes, "hosts/receiver")).toBeUndefined();
    expect(node(nodes, "hosts/both-hosts")).toBeUndefined();
  });

  test("never draws its frame while every member is hidden", () => {
    expect(node(frameAt(index, first(0)).nodes, "hosts/sender")).toBeUndefined();
    // Halfway through the reveal, the frame is as present as its members.
    const halfway = frameAt(index, first(250)).nodes;
    expect(node(halfway, "hosts/sender")?.opacity).toBeCloseTo(node(halfway, "sender-transport")?.opacity ?? -1, 9);
  });

  test("is pointed at as its members: a spotlight on a group lights each of them", () => {
    const state = stateAt(index, first(1000));
    expect(state.emphasis["sender-network"]).toBe(1);
    expect(state.emphasis["receiver-network"]).toBe(1);
    expect(state.emphasis["sender-transport"]).toBe(0);
  });

  test("moves as one: the corner of its bounds goes to `to` and each member keeps its place in it", () => {
    const end = stateAt(index, across(2000));
    expect(end.moved["hosts|receiver-transport"]).toEqual([1400, 600]);
    expect(end.moved["hosts|receiver-network"]).toEqual([1400, 720]);
    for (const timeMs of [1500, 1600, 1750, 1900, 2000]) {
      const state = stateAt(index, across(timeMs));
      const top = state.moved["hosts|receiver-transport"] ?? [1400, 300];
      const bottom = state.moved["hosts|receiver-network"] ?? [1400, 420];
      expect(bottom[1] - top[1], `at ${timeMs} ms`).toBeCloseTo(120, 9);
      expect(bottom[0] - top[0], `at ${timeMs} ms`).toBeCloseTo(0, 9);
    }
  });

  test("is read by a screen reader as its members, each once, through the groups it holds", () => {
    // both-hosts holds sender and receiver, which show the same two layers.
    expect(outlineAt(index, first(2000)).changes[0]).toBe("Shows Transport, Network.");
  });

  test("is read in the same list as the other targets of its action", () => {
    const osi = load("osi-model");
    const hosts = outlineAt(osi, { story: "main", path: ["seven-layers", "two-hosts"], timeMs: 2700 });
    expect(hosts.changes[1]).toBe("Shows Sender, Application, Presentation, Session, Transport, Network, Data link, Physical.");
  });
});

describe("a pan", () => {
  const before = stateAt(index, across(0)).camera;

  test("starts from the camera a zoom set", () => {
    expect(before).not.toBeNull();
  });

  test("keeps the width and the height of the camera at every time", () => {
    for (let timeMs = 0; timeMs <= 1000; timeMs += 50) {
      const camera = stateAt(index, across(timeMs)).camera;
      expect(camera?.width, `at ${timeMs} ms`).toBeCloseTo(before?.width ?? -1, 9);
      expect(camera?.height, `at ${timeMs} ms`).toBeCloseTo(before?.height ?? -1, 9);
    }
  });

  test("ends with its middle on the target where the target ends", () => {
    const camera = stateAt(index, across(1000)).camera;
    if (!camera) throw new Error("no camera");
    const [x, y] = middle(camera);
    expect(x).toBeCloseTo(1440 + 280 / 2, 9);
    expect(y).toBeCloseTo(440 + 50 / 2, 9);
  });

  test("follows a target that moves with the same duration and easing, at every time", () => {
    for (let timeMs = 0; timeMs <= 1000; timeMs += 50) {
      const state = stateAt(index, across(timeMs));
      const camera = state.camera;
      const message = state.moved["hosts|message"] ?? [200, 440];
      if (!camera) throw new Error("no camera");
      expect(middle(camera)[0], `at ${timeMs} ms`).toBeCloseTo(message[0] + 280 / 2, 9);
    }
  });

  test("gives the same camera for the same time, after a seek and backward", () => {
    const forward = stateAt(index, across(730)).camera;
    stateAt(index, across(1000));
    stateAt(index, across(100));
    expect(stateAt(index, across(730)).camera).toEqual(forward);
  });

  test("is said in the outline", () => {
    expect(outlineAt(index, across(1000)).changes).toContain("Pans to The message.");
  });
});

describe("a zoom", () => {
  test("keeps its frame inside the view, so the pan after it moves only along the cable", () => {
    const osi = load("osi-model");
    const cable = (timeMs: number) => ({
      story: "main",
      path: ["seven-layers", "two-hosts", "down-the-sender", "across-the-cable"],
      timeMs,
    });
    const zoomed = stateAt(osi, cable(1500)).camera;
    const panned = stateAt(osi, cable(2500)).camera;
    if (!zoomed || !panned) throw new Error("no camera");
    expect(zoomed.y + zoomed.height).toBeLessThanOrEqual(1080);
    expect(panned.y).toBeCloseTo(zoomed.y, 9);
    expect(panned.x).toBeGreaterThan(zoomed.x);
  });
});

// Containers, design 11, decision 1, played on the fixture `127-containers-lanes-and-a-lock`: a
// company holding two lanes, each a container holding two steps of an order.
describe("a container", () => {
  const company = load("containers-lanes-and-a-lock");
  const at = (timeMs: number) => ({ story: "main", path: ["the-process"], timeMs });
  const end = company.scene(company.story("main"), "the-process").durationMs;

  test("draws its frame where it is written, with its title at its top left, not around its members", () => {
    const nodes = frameAt(company, at(end)).nodes;
    expect(node(nodes, "process/company")).toMatchObject({ shape: "frame", x: 120, y: 120, width: 1680, height: 720, labels: [{ text: "The company", opacity: 1 }], textAlign: "left", verticalAlign: "top", opacity: 1 });
    expect(node(nodes, "process/shop")).toMatchObject({ x: 160, y: 180, width: 1600, height: 300, labels: [{ text: "The shop", opacity: 1 }] });
  });

  test("is drawn as soon as it is revealed, and its lanes with it", () => {
    expect(node(frameAt(company, at(0)).nodes, "process/company")?.opacity ?? 0).toBe(0);
    const revealed = frameAt(company, at(end)).nodes;
    for (const key of ["process/company", "process/shop", "process/warehouse", "order", "pay", "pick", "ship"]) {
      expect(node(revealed, key)?.opacity, key).toBe(1);
    }
  });

  test("moves with its members, its frame taking `to` and each member keeping its place in it", () => {
    const nodes = frameAt(company, at(end)).nodes;
    // The warehouse lane is moved 40 units down, from 160, 500 to 160, 540: its frame and the two
    // steps in it go down by 40; the shop lane stays.
    expect(node(nodes, "process/warehouse")).toMatchObject({ x: 160, y: 540, width: 1600, height: 300 });
    expect(node(nodes, "pick")).toMatchObject({ x: 760, y: 640 });
    expect(node(nodes, "ship")).toMatchObject({ x: 1160, y: 640 });
    expect(node(nodes, "order")).toMatchObject({ x: 360, y: 280 });
  });

  test("keeps `locked` in the plan as the word it is written with, which the player does not read", () => {
    const legend = company.view("process")?.appearances.find((each) => each.name === "legend");
    expect(legend?.properties["locked"]).toBe("true");
    expect(node(frameAt(company, at(end)).nodes, "process/legend")).toMatchObject({ x: 120, y: 900, opacity: 1 });
  });
});
