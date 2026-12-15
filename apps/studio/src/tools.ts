// The tools of the canvas (design 10, decision 11: the tool rail), as Excalidraw and draw.io
// offer them, in Excalidraw's order: the Hand, which only pans; Selection, the default;
// Rectangle, Diamond and Ellipse, which put a box where the canvas is clicked or drawn; Arrow,
// which connects the box a drag starts on to the box it ends on; Line, a straight line from
// the press to the release; Draw, a line drawn by hand; Text; Frame, which draws a container
// around what it covers (design 11, decision 2); the Eraser, which deletes what it passes over;
// and Space, which makes room or takes it away (design 11, decision 6). A tool is used once and
// gives the canvas back to Selection, as in Excalidraw, unless the lock keeps it. Each has a
// letter, and the tools of Excalidraw's first row a number, the keys Excalidraw gives them;
// Space takes S, the key of the space tool of the BPMN modelers.

/** A tool of the canvas. */
export type Tool = "hand" | "select" | "box" | "diamond" | "ellipse" | "arrow" | "line" | "draw" | "text" | "frame" | "eraser" | "space";

/** A tool, the label its button and the status line say, and its keys: a letter, then a number when it has one. */
export interface ToolOffer {
  readonly tool: Tool;
  readonly label: string;
  readonly keys: readonly string[];
}

/** The tools in the order of the toolbar, after the lock. */
export const TOOLS: readonly ToolOffer[] = [
  { tool: "hand", label: "Hand", keys: ["H"] },
  { tool: "select", label: "Selection", keys: ["V", "1"] },
  { tool: "box", label: "Rectangle", keys: ["R", "2"] },
  { tool: "diamond", label: "Diamond", keys: ["D", "3"] },
  { tool: "ellipse", label: "Ellipse", keys: ["O", "4"] },
  { tool: "arrow", label: "Arrow", keys: ["A", "5"] },
  { tool: "line", label: "Line", keys: ["L", "6"] },
  { tool: "draw", label: "Draw", keys: ["P", "7"] },
  { tool: "text", label: "Text", keys: ["T", "8"] },
  { tool: "frame", label: "Frame", keys: ["F"] },
  { tool: "eraser", label: "Eraser", keys: ["E", "0"] },
  { tool: "space", label: "Space", keys: ["S"] },
];

/** The key of the lock, which keeps the tool in use after it is used, as Excalidraw's Q. */
export const LOCK_KEY = "Q";

/** The shape a tool of boxes writes: Rectangle a `rectangle`, Diamond a `diamond`, Ellipse an `ellipse`; null for the other tools. */
export function shapeOfTool(tool: Tool): "rectangle" | "diamond" | "ellipse" | null {
  return tool === "box" ? "rectangle" : tool === "diamond" || tool === "ellipse" ? tool : null;
}

/**
 * The tool of a key pressed on the canvas, without Shift, Ctrl, Cmd or Alt, or null.
 *
 * @example
 * toolOfKey("t"); // "text"
 * toolOfKey("5"); // "arrow"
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
    case "hand":
      return "Hand: drag to move the view. Nothing is selected or moved.";
    case "select":
      return "Selection: click a box to select it, or drag over the empty canvas to select by area.";
    case "box":
      return "Rectangle: click where the box goes, or drag its size; Shift makes it square. Enter puts it in the middle.";
    case "diamond":
      return "Diamond: click where the diamond goes, or drag its size; Shift makes it even. Enter puts it in the middle.";
    case "ellipse":
      return "Ellipse: click where the ellipse goes, or drag its size; Shift makes it a circle. Enter puts it in the middle.";
    case "arrow":
      return "Arrow: drag from a box to another box to connect them.";
    case "line":
      return "Line: drag from where the line starts to where it ends; Shift keeps its angle to steps of 15 degrees.";
    case "draw":
      return "Draw: drag to draw a line by hand.";
    case "text":
      return "Text: click where the words go, or press Enter to put them in the middle.";
    case "frame":
      return "Frame: drag around boxes to hold them in a container; boxes dropped in it later join it.";
    case "eraser":
      return "Eraser: click a thing, or drag over things, to delete them. Escape stops.";
    case "space":
      return "Space: drag across or down from where room is needed; a drag back takes room away.";
  }
}
