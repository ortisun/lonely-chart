// The tools of the canvas (design 10, decision 11: the tool rail), as Excalidraw and draw.io
// offer them: Selection, the default; Box and Text, which put a box or a text where the canvas
// is clicked; and Arrow, which connects the box a drag starts on to the box it ends on. A tool
// is used once and gives the canvas back to Selection, as in Excalidraw. Each has a letter and
// a number, the keys Excalidraw gives them.

/** A tool of the canvas. */
export type Tool = "select" | "box" | "arrow" | "text";

/** A tool, the label its button and the status line say, and its keys. */
export interface ToolOffer {
  readonly tool: Tool;
  readonly label: string;
  readonly keys: readonly [string, string];
}

/** The tools in the order of the toolbar. */
export const TOOLS: readonly ToolOffer[] = [
  { tool: "select", label: "Selection", keys: ["V", "1"] },
  { tool: "box", label: "Box", keys: ["R", "2"] },
  { tool: "arrow", label: "Arrow", keys: ["A", "3"] },
  { tool: "text", label: "Text", keys: ["T", "4"] },
];

/**
 * The tool of a key pressed on the canvas, without Shift, Ctrl, Cmd or Alt, or null.
 *
 * @example
 * toolOfKey("t"); // "text"
 * toolOfKey("3"); // "arrow"
 */
export function toolOfKey(key: string): Tool | null {
  const pressed = key.toUpperCase();
  return TOOLS.find((offer) => offer.keys.includes(pressed))?.tool ?? null;
}

/**
 * What the status line says when a tool is chosen: how to use it.
 *
 * @example
 * toolHint("text"); // "Text: click where the words go, or press Enter to put them in the middle."
 */
export function toolHint(tool: Tool): string {
  switch (tool) {
    case "select":
      return "Selection: click a box to select it, or drag over the empty canvas to select by area.";
    case "box":
      return "Box: click where the box goes, or press Enter to put it in the middle.";
    case "arrow":
      return "Arrow: drag from a box to another box to connect them.";
    case "text":
      return "Text: click where the words go, or press Enter to put them in the middle.";
  }
}
