import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { type CanvasObject, PlanIndex, describeObject, nearest, objectsAt, pathTo } from "../src/index.ts";

const osi = new PlanIndex(JSON.parse(inject("plans")["osi-model"] as string) as Plan);
const objects = (scene: string, timeMs: number): CanvasObject[] => {
  const story = osi.story("main");
  const path = pathTo(story, scene);
  if (!path) throw new Error(`no path to ${scene}`);
  return objectsAt(osi, { story: "main", path, timeMs: Math.min(timeMs, osi.scene(story, scene).durationMs) });
};
const walk = (list: readonly CanvasObject[], from: string, ...steps: Array<"left" | "right" | "up" | "down">) => {
  let at: string | undefined = from;
  const names: string[] = [];
  for (const step of steps) {
    at = nearest(list, at as string, step)?.key;
    names.push(list.find((object) => object.key === at)?.name ?? "nothing");
    if (!at) break;
  }
  return names;
};

describe("the objects of the canvas", () => {
  test("are the named nodes on screen, in reading order, without connectors", () => {
    expect(objects("seven-layers", 99_999).map((object) => object.name)).toEqual([
      "The seven layers of the OSI model",
      "Application",
      "Presentation",
      "Session",
      "Transport",
      "Network",
      "Data link",
      "Physical",
    ]);
  });

  test("are none before anything is shown", () => {
    expect(objects("seven-layers", 0)).toEqual([]);
  });

  test("read a row from the left, and carry the text a state gives", () => {
    const list = objects("down-the-sender", 99_999);
    const row = list.filter((object) => object.y >= 800 && object.y < 900).map(describeObject);
    expect(row).toEqual([
      "Physical, pointed at.",
      "The message: 0110 1001 0011 1010 1100 0101, pointed at.",
      "Physical.",
    ]);
  });
});

describe("an arrow key", () => {
  const list = objects("down-the-sender", 99_999);

  test("goes down a column and across a row", () => {
    expect(walk(list, "application", "down", "down", "down")).toEqual(["Presentation", "Session", "Transport"]);
    expect(walk(list, "physical", "right", "right")).toEqual(["The message", "Physical"]);
    expect(walk(list, "hosts/receiver-physical", "left", "left")).toEqual(["The message", "Physical"]);
  });

  test("keeps to its row rather than jumping to a closer object aside", () => {
    // From the sender's Transport, right goes to the receiver's Transport on the same row,
    // not to the message, which is closer but three rows below.
    expect(walk(list, "transport", "right")).toEqual(["Transport"]);
    expect(nearest(list, "transport", "right")?.key).toBe("hosts/receiver-transport");
  });

  test("reaches what lies below the stacks", () => {
    expect(walk(list, "message", "down")).toEqual(["The cable between the two hosts"]);
  });

  test("finds nothing past the edge, and nothing from an object that is gone", () => {
    expect(nearest(list, "hosts/sender-label", "up")).toBeNull();
    expect(nearest(list, "hosts/receiver-physical", "right")).toBeNull();
    expect(nearest(list, "no-such-object", "down")).toBeNull();
  });
});
