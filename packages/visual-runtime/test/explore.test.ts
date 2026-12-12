import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import {
  PlanIndex,
  type Position,
  detailsOf,
  drillTo,
  exploreFrame,
  explorable,
  frameAt,
  objectsIn,
  exploreState,
  pathTo,
  startExploring,
  viewsOf,
} from "../src/index.ts";

const osi = new PlanIndex(JSON.parse(inject("plans")["osi-model"] as string) as Plan);
const story = osi.story("main");
const at = (scene: string, timeMs = 99_999): Position => {
  const path = pathTo(story, scene);
  if (!path) throw new Error(`no path to ${scene}`);
  return { story: "main", path, timeMs: Math.min(timeMs, osi.scene(story, scene).durationMs) };
};
const node = (frame: ReturnType<typeof frameAt>, key: string) => frame.nodes.find((item) => item.key === key);

describe("leaving the story to explore", () => {
  test("keeps the story's view when it shows the entity", () => {
    expect(startExploring(osi, at("down-the-sender"), "transport")).toEqual({ entity: "transport", view: "hosts" });
    expect(startExploring(osi, at("seven-layers"), "transport")).toEqual({ entity: "transport", view: "stack" });
  });

  test("selects only entities, never a drawing of its own", () => {
    expect(explorable(osi, "transport")).toBe(true);
    expect(explorable(osi, "transport~before")).toBe(true);
    expect(explorable(osi, "hosts/receiver-transport")).toBe(false);
    expect(explorable(osi, "covers-transport")).toBe(false);
    expect(() => startExploring(osi, at("down-the-sender"), "nothing")).toThrow("The plan has no entity `nothing` to explore.");
  });

  test("points at the selection over the whole view and dims the rest", () => {
    const frame = exploreFrame(osi, at("down-the-sender"), { entity: "transport", view: "hosts" });
    expect(frame.camera).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
    expect(node(frame, "transport")).toMatchObject({ focus: true, opacity: 1, dimmed: 0 });
    // The rest is dimmed apart from its opacity: the renderer dims its shape, not its label.
    expect(node(frame, "network")).toMatchObject({ focus: false, opacity: 1, dimmed: 1 });
    expect(node(frame, "message")?.labels.at(-1)?.text).toBe(node(frameAt(osi, at("down-the-sender")), "message")?.labels.at(-1)?.text);
  });

  test("shows the story's frame again on return, at every scene and time (design 2, verification 3)", () => {
    for (const scene of story.scenes) {
      for (const timeMs of [0, 700, 2000, 99_999]) {
        const position = at(scene.id, timeMs);
        const before = JSON.stringify(frameAt(osi, position));
        for (const entity of ["transport", "message", "tcp-ip-transport"]) {
          const exploration = startExploring(osi, position, entity);
          exploreFrame(osi, position, exploration);
          exploreFrame(osi, position, drillTo(osi, exploration, "link"));
        }
        expect(JSON.stringify(frameAt(osi, position))).toBe(before);
      }
    }
  });
});

describe("drilling down and changing the view", () => {
  test("goes to a view that shows an entity the current view does not", () => {
    const transport = startExploring(osi, at("down-the-sender"), "transport");
    const tcp = drillTo(osi, transport, "tcp-ip-transport");
    expect(tcp).toEqual({ entity: "tcp-ip-transport", view: "models" });
    expect(drillTo(osi, tcp, "transport")).toEqual({ entity: "transport", view: "models" });
  });

  test("shows the whole of another view, with the relations of the selection pointed at", () => {
    const frame = exploreFrame(osi, at("down-the-sender"), { entity: "tcp-ip-transport", view: "models" });
    expect(frame.view).toBe("models");
    expect(node(frame, "tcp-ip-transport")).toMatchObject({ focus: true, opacity: 1, dimmed: 0 });
    expect(node(frame, "covers-transport")).toMatchObject({ focus: true, opacity: 1, dimmed: 0 });
    expect(node(frame, "transport")).toMatchObject({ focus: false, opacity: 1, dimmed: 0.5 });
    expect(node(frame, "internet")).toMatchObject({ focus: false, opacity: 1, dimmed: 1 });
  });

  test("reveals the selection in the story's view before the story does", () => {
    const state = exploreState(osi, at("seven-layers", 0), { entity: "transport", view: "stack" });
    expect(objectsIn(osi, state).map((object) => object.name)).toEqual(["Transport"]);
  });

  test("lists the views of an entity in the order of the document", () => {
    expect(viewsOf(osi, "transport").map((view) => view.title)).toEqual(["Stack", "Hosts", "Models"]);
    expect(viewsOf(osi, "message").map((view) => view.id)).toEqual(["hosts"]);
  });
});

describe("the details of an entity", () => {
  test("give its title, description, relations, views and evidence", () => {
    expect(detailsOf(osi, at("down-the-sender"), "transport")).toEqual({
      entity: "transport",
      title: "Transport",
      description: "Delivery from one program to another",
      state: null,
      relations: [
        {
          relation: "covers-transport",
          sentence: "TCP/IP transport layer covers Transport",
          entity: "tcp-ip-transport",
          title: "TCP/IP transport layer",
        },
      ],
      views: [
        { id: "stack", title: "Stack" },
        { id: "hosts", title: "Hosts" },
        { id: "models", title: "Models" },
      ],
      evidence: [],
    });
  });

  test("give the state its component is in at the position", () => {
    expect(detailsOf(osi, at("down-the-sender"), "message").state).toBe("0110 1001 0011 1010 1100 0101");
    expect(detailsOf(osi, at("up-the-receiver"), "message").state).not.toBe("0110 1001 0011 1010 1100 0101");
    expect(detailsOf(osi, at("down-the-sender"), "message").description).toBeNull();
    expect(detailsOf(osi, at("down-the-sender"), "link").relations.map((related) => related.title)).toEqual(["Data link", "Physical"]);
  });
});
