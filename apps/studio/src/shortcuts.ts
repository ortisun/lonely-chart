// The keys of the studio, as `?` lists them (design 10, decision 12; the brief of 2026-12-13,
// wave 5), grouped as Excalidraw's help groups them. The keys of the tools come from the
// toolbar's own list, so the two never disagree; the others are those the canvas and the
// shell answer, each tested where it is handled.
import { LOCK_KEY, TOOLS } from "./tools.ts";

/** A key or a gesture, and what it does. */
export interface Shortcut {
  /** Each way to do it, each a list of keys in the names of `keyLabel`, such as ["Mod", "Z"]. */
  readonly keys: readonly (readonly string[])[];
  /** A gesture of the pointer, such as "Drag with Alt", when it is one. */
  readonly gesture?: string;
  readonly does: string;
}

/** A group of keys, under its name. */
export interface ShortcutGroup {
  readonly name: string;
  readonly shortcuts: readonly Shortcut[];
}

/** Every key of the studio, in the groups `?` shows. */
export const SHORTCUTS: readonly ShortcutGroup[] = [
  {
    name: "Tools",
    shortcuts: [
      ...TOOLS.map((offer) => ({ keys: offer.keys.map((key) => [key]), does: offer.label })),
      { keys: [[LOCK_KEY]], does: "Keep the tool in use" },
      { keys: [["Escape"]], does: "Back to Selection" },
    ],
  },
  {
    name: "Edit",
    shortcuts: [
      { keys: [["Mod", "Z"]], does: "Undo" },
      { keys: [["Mod", "Shift", "Z"], ["Mod", "Y"]], does: "Redo" },
      { keys: [["Mod", "S"]], does: "Save now" },
      { keys: [["Mod", "C"]], does: "Copy" },
      { keys: [["Mod", "X"]], does: "Cut" },
      { keys: [["Mod", "V"]], does: "Paste" },
      { keys: [["Mod", "D"]], does: "Duplicate" },
      { keys: [["Delete"], ["Backspace"]], does: "Delete" },
      { keys: [["Mod", "A"]], does: "Select all" },
      { keys: [["Enter"]], does: "Edit the words of what is selected" },
      { keys: [["A"]], does: "Connect the box selected to another" },
      { keys: [["Mod", "↑"], ["Mod", "→"], ["Mod", "↓"], ["Mod", "←"]], does: "Add the next box that way, connected" },
      { keys: [["Tab"]], does: "Select the next thing" },
      { keys: [["Escape"]], does: "Select nothing" },
      { keys: [["←"], ["→"], ["↑"], ["↓"]], does: "Nudge by 1 unit; with Shift, by 10" },
      { keys: [], gesture: "Drag with Alt", does: "Copy what is dragged" },
      { keys: [], gesture: "Drag with Shift", does: "Move along one axis" },
    ],
  },
  {
    name: "Arrange",
    shortcuts: [
      { keys: [["Mod", "G"]], does: "Group" },
      { keys: [["Mod", "Shift", "G"]], does: "Ungroup" },
      { keys: [["Mod", "Shift", "L"]], does: "Lock or unlock what is selected" },
      { keys: [["Mod", "]"]], does: "Bring forward" },
      { keys: [["Mod", "["]], does: "Send backward" },
      { keys: [["Mod", "Shift", "]"]], does: "Bring to front" },
      { keys: [["Mod", "Shift", "["]], does: "Send to back" },
      { keys: [["Alt", "A"]], does: "Align left" },
      { keys: [["Alt", "H"]], does: "Align centers across" },
      { keys: [["Alt", "D"]], does: "Align right" },
      { keys: [["Alt", "W"]], does: "Align top" },
      { keys: [["Alt", "V"]], does: "Align middles" },
      { keys: [["Alt", "S"]], does: "Align bottom" },
      { keys: [["Alt", "Shift", "H"]], does: "Space evenly across" },
      { keys: [["Alt", "Shift", "V"]], does: "Space evenly down" },
    ],
  },
  {
    name: "View",
    shortcuts: [
      { keys: [["+"], ["="]], does: "Zoom in" },
      { keys: [["-"]], does: "Zoom out" },
      { keys: [["Shift", "1"]], does: "Zoom to the whole scene" },
      { keys: [["Shift", "2"]], does: "Zoom to what is selected" },
      { keys: [], gesture: "Hold Space and drag, or drag with the middle button", does: "Move the view" },
      { keys: [], gesture: "Wheel with Ctrl, or pinch", does: "Zoom under the pointer" },
      { keys: [["Mod", "F"]], does: "Find on the canvas" },
      { keys: [["Mod", "K"]], does: "Search or run a command" },
      { keys: [["Mod", "Shift", "E"]], does: "Export image" },
      { keys: [["Alt", "Z"]], does: "Hide the panels, or show them" },
      { keys: [["Alt", "R"]], does: "View only, or edit again" },
      { keys: [["?"]], does: "Show the keys" },
      { keys: [["F6"], ["Shift", "F6"]], does: "Go to the next region, or the one before" },
    ],
  },
];
