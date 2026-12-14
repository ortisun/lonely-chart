// Making from what is selected (the brief of 2026-12-13, wave 2). The pad of the box selected
// offers what to make from it, beside it, as the context pad of the BPMN modelers offers the
// next element, a connection, a change of type and Delete; the menu of the right button offers
// the commands of what is under the pointer, or of the canvas, as draw.io does. The canvas
// places the pad beside the box on screen; the showroom places it from the scene, by its data
// attributes.
import { ChoiceGroup, IconButton, type MenuEntry, PopoverButton } from "@lonely-chart/design-system";
import { PORT_OFFSET_HANDLED_PIXELS, PORT_PIXELS, SELECTION_GAP_PIXELS } from "@lonely-chart/renderer-svg";
import { Circle, Diamond, Shapes, Spline, Square, SquarePlus, Trash2 } from "lucide-react";

/** The space, in pixels, between the port on the right of a box and the pad. */
export const PAD_GAP_PIXELS = 12;

/**
 * How far the pad stands right of the box selected, in pixels: past its outline, its handles
 * and its port, so none of them is covered.
 */
export const PAD_REACH_PIXELS = SELECTION_GAP_PIXELS + PORT_OFFSET_HANDLED_PIXELS + PORT_PIXELS / 2 + PAD_GAP_PIXELS;

/** The shapes the pad changes a box to: the three of a box that the language draws. */
export const PAD_SHAPES = [
  { value: "rectangle", label: "Rectangle", icon: Square },
  { value: "diamond", label: "Diamond", icon: Diamond },
  { value: "ellipse", label: "Ellipse", icon: Circle },
];

/** What the pad takes: the box it makes from, what it offers, and where it stands. */
export interface ContextPadProps {
  /** The words of the box, which name the pad for a screen reader: "Make from Sender". */
  readonly title: string;
  /** Whether the box can be connected, so Add a connected box and Connect to… are offered. */
  readonly canConnect: boolean;
  /** The shape of the box, rectangle or ellipse, so Change the shape is offered; null for another. */
  readonly shape: string | null;
  /** Where it stands: in pixels of the canvas region, or, in the showroom, at a point of the scene. */
  readonly place: { readonly left: number; readonly top: number } | { readonly sceneAt: readonly [number, number] };
  readonly onAddConnected: () => void;
  readonly onConnect: () => void;
  readonly onShape: (shape: string) => void;
  readonly onDelete: () => void;
}

/**
 * The column of buttons beside a box: Add a connected box, Connect to…, Change the shape and
 * Delete. A button that cannot apply to the box is left out rather than shown disabled, as the
 * BPMN modelers offer only what an element takes.
 *
 * @example
 * <ContextPad title="Sender" canConnect shape="rectangle" place={{ left: 420, top: 160 }} onAddConnected={add} onConnect={list} onShape={reshape} onDelete={remove} />
 */
export function ContextPad({ title, canConnect, shape, place, onAddConnected, onConnect, onShape, onDelete }: ContextPadProps) {
  const placed = "sceneAt" in place ? { "data-scene-at": place.sceneAt.join(","), "data-pixels-right": String(PAD_REACH_PIXELS) } : { style: { left: `${place.left}px`, top: `${place.top}px` } };
  return (
    <div className="studio-pad" role="toolbar" aria-label={`Make from ${title}`} aria-orientation="vertical" {...placed}>
      {canConnect ? <IconButton label="Add a connected box" icon={SquarePlus} onPress={onAddConnected} /> : null}
      {canConnect ? <IconButton label="Connect to…" icon={Spline} keys={["A"]} onPress={onConnect} /> : null}
      {shape === "rectangle" || shape === "ellipse" ? (
        <PopoverButton label="Change the shape" icon={Shapes} placement="right top">
          {(close) => (
            <ChoiceGroup
              label="Shape"
              value={shape}
              options={PAD_SHAPES}
              onChange={(next) => {
                close();
                onShape(next);
              }}
            />
          )}
        </PopoverButton>
      ) : null}
      <IconButton label="Delete" icon={Trash2} keys={["Delete"]} onPress={onDelete} />
    </div>
  );
}

/** What the menu of a node depends on: how many things it acts on and what the node is. */
export interface NodeMenuOf {
  /** How many things the menu acts on: the selection, when the node is in it. */
  readonly count: number;
  /** Whether the node is a connector, which is not copied. */
  readonly connector: boolean;
  /** Whether it is one box that can be connected. */
  readonly connectable: boolean;
  /** Whether it is a group, which Ungroup takes apart. */
  readonly group: boolean;
}

/**
 * The menu the right button opens on a node: the clipboard and Delete, then the words and the
 * connections, then the layers, then the groups, each group after a line, a command that does
 * not apply disabled, as draw.io's menu keeps its place.
 *
 * @example
 * nodeMenu({ count: 1, connector: false, connectable: true, group: false }).map((each) => each.id);
 * // ["cut", "copy", "duplicate", "delete", "edit", "connect", "add-connected", "front", "back", "group", "ungroup"]
 */
export function nodeMenu({ count, connector, connectable, group }: NodeMenuOf): MenuEntry[] {
  return [
    { id: "cut", label: "Cut", keys: ["Mod", "X"], isDisabled: connector },
    { id: "copy", label: "Copy", keys: ["Mod", "C"], isDisabled: connector },
    { id: "duplicate", label: "Duplicate", keys: ["Mod", "D"], isDisabled: connector },
    { id: "delete", label: "Delete", keys: ["Delete"] },
    { id: "edit", label: "Edit the words", keys: ["Enter"], isDisabled: count !== 1, divider: true },
    { id: "connect", label: "Connect to…", keys: ["A"], isDisabled: !connectable },
    { id: "add-connected", label: "Add a connected box", isDisabled: !connectable },
    { id: "front", label: "Bring to front", keys: ["Mod", "Shift", "]"], divider: true },
    { id: "back", label: "Send to back", keys: ["Mod", "Shift", "["] },
    { id: "group", label: "Group", keys: ["Mod", "G"], isDisabled: count < 2, divider: true },
    { id: "ungroup", label: "Ungroup", keys: ["Mod", "Shift", "G"], isDisabled: !(count === 1 && group) },
  ];
}

/** The menu the right button opens on the empty canvas. */
export const CANVAS_MENU: readonly MenuEntry[] = [
  { id: "paste", label: "Paste", keys: ["Mod", "V"] },
  { id: "select-all", label: "Select all", keys: ["Mod", "A"] },
  { id: "add-box", label: "Add a box here", divider: true },
  { id: "add-text", label: "Add a text here" },
  { id: "fit", label: "Show the whole scene", keys: ["Shift", "1"], divider: true },
];
