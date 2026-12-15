import { describe, expect, test } from "vitest";

import { type Command, findCommands, RECENT_COUNT, remembered } from "../src/commands.ts";

const run = () => {};
const COMMANDS: readonly Command[] = [
  { id: "undo", label: "Undo", group: "Edit", keys: ["Mod", "Z"], run },
  { id: "group", label: "Group", group: "Arrange", keys: ["Mod", "G"], unavailable: "Select two things or more to group them.", run },
  { id: "zoom-in", label: "Zoom in", group: "View", keys: ["+"], words: ["magnify", "bigger"], run },
  { id: "zoom-out", label: "Zoom out", group: "View", keys: ["-"], run },
  { id: "whole", label: "Zoom to the whole scene", group: "View", keys: ["Shift", "1"], run },
  { id: "scene:two-hosts", label: "Go to the scene Two hosts", group: "Go to", run },
  { id: "keys", label: "Show the keys", group: "Help", keys: ["?"], run },
];

const labels = (query: string, recent: readonly string[] = []) => findCommands(COMMANDS, query, recent).map((found) => found.command.label);

describe("the commands the palette finds", () => {
  test("with no words, every command that can apply, the recent ones first", () => {
    expect(labels("")).toEqual(["Undo", "Zoom in", "Zoom out", "Zoom to the whole scene", "Go to the scene Two hosts", "Show the keys"]);
    expect(labels("", ["keys", "zoom-out"]).slice(0, 3)).toEqual(["Show the keys", "Zoom out", "Undo"]);
  });

  test("a label that starts with the words comes before one that holds them further on", () => {
    expect(labels("zoom")).toEqual(["Zoom in", "Zoom out", "Zoom to the whole scene"]);
    expect(labels("whole")).toEqual(["Zoom to the whole scene"]);
    expect(labels("sc tw")).toEqual(["Go to the scene Two hosts"]);
  });

  test("other words and the group find a command too, after those its label finds", () => {
    expect(labels("magnify")).toEqual(["Zoom in"]);
    expect(labels("help")).toEqual(["Show the keys"]);
    expect(labels("view")).toEqual(["Zoom in", "Zoom out", "Zoom to the whole scene"]);
  });

  test("case and accents do not count", () => {
    expect(labels("ZOÓM IN")).toEqual(["Zoom in"]);
  });

  test("a command that cannot apply is hidden, and shows with its reason when its label is typed whole", () => {
    expect(labels("gro")).toEqual([]);
    expect(findCommands(COMMANDS, "group", [])).toEqual([{ command: COMMANDS[1], reason: "Select two things or more to group them." }]);
  });

  test("the recent commands keep the last first, at most five", () => {
    expect(remembered(["zoom-in", "undo"], "undo")).toEqual(["undo", "zoom-in"]);
    expect(remembered(["a", "b", "c", "d", "e"], "f")).toEqual(["f", "a", "b", "c", "d"]);
    expect(RECENT_COUNT).toBe(5);
  });
});
