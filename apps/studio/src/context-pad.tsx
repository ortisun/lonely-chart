// Making from what is selected (the brief of 2026-12-13, wave 2). The pad of the box selected
// offers what to make from it, beside it, as the context pad of the BPMN modelers offers the
// next element, a connection, a change of type and Delete; the menu of the right button offers
// the commands of what is under the pointer, or of the canvas, as draw.io does. The canvas
// places the pad beside the box on screen; the showroom places it from the scene, by its data
// attributes.
import { ChoiceGroup, IconButton, type MenuEntry, PopoverButton } from "@lonely-chart/design-system";
import { PORT_OFFSET_HANDLED_PIXELS, PORT_PIXELS, SELECTION_GAP_PIXELS } from "@lonely-chart/renderer-svg";
import { BetweenHorizontalEnd, Circle, Diamond, Replace, Shapes, Spline, Square, SquarePlus, Trash2 } from "lucide-react";

import { type Modes, OUTWARD_KEYS } from "./modes.ts";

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
  /**
   * The shape of the box, rectangle, diamond or ellipse, so Change the shape is offered with it
   * chosen; empty for a drawing of an asset, which it turns back into a shape; null for another.
   */
  readonly shape: string | null;
  /** Where it stands: in pixels of the canvas region, or, in the showroom, at a point of the scene. */
  readonly place: { readonly left: number; readonly top: number } | { readonly sceneAt: readonly [number, number] };
  readonly onAddConnected: () => void;
  readonly onConnect: () => void;
  readonly onShape: (shape: string) => void;
  readonly onDelete: () => void;
  /** For a container: adds a lane under it (design 11, decision 4); absent for another box. */
  readonly onAddLane?: (() => void) | undefined;
  /** Opens the drawer to draw the box with an asset (design 12, decision 5); absent for what cannot be replaced. */
  readonly onReplace?: (() => void) | undefined;
}

/**
 * The column of buttons beside a box: Add a connected box, Connect to…, Change the shape and
 * Delete. A button that cannot apply to the box is left out rather than shown disabled, as the
 * BPMN modelers offer only what an element takes.
 *
 * @example
 * <ContextPad title="Sender" canConnect shape="rectangle" place={{ left: 420, top: 160 }} onAddConnected={add} onConnect={list} onShape={reshape} onDelete={remove} />
 */
export function ContextPad({ title, canConnect, shape, place, onAddConnected, onConnect, onShape, onDelete, onAddLane, onReplace }: ContextPadProps) {
  const placed = "sceneAt" in place ? { "data-scene-at": place.sceneAt.join(","), "data-pixels-right": String(PAD_REACH_PIXELS) } : { style: { left: `${place.left}px`, top: `${place.top}px` } };
  return (
    <div className="studio-pad" role="toolbar" aria-label={`Make from ${title}`} aria-orientation="vertical" {...placed}>
      {onAddLane ? <IconButton label="Add a lane" icon={BetweenHorizontalEnd} onPress={onAddLane} /> : null}
      {canConnect ? <IconButton label="Add a connected box" icon={SquarePlus} onPress={onAddConnected} /> : null}
      {canConnect ? <IconButton label="Connect to…" icon={Spline} keys={["A"]} onPress={onConnect} /> : null}
      {shape !== null ? (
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
      {onReplace ? <IconButton label="Replace with an asset…" icon={Replace} onPress={onReplace} /> : null}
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
  /** Whether it is a container, under which Add a lane adds one (design 11). */
  readonly container?: boolean;
  /** Whether it is one box whose drawing Replace with an asset… changes (design 12). */
  readonly replaceable?: boolean;
  /** Whether Export image… is offered, for a canvas that can export (design 13). */
  readonly exportable?: boolean;
}

/**
 * The menu the right button opens on a node: the clipboard and Delete, then the words and the
 * connections, then the layers, then the groups, each group after a line, a command that does
 * not apply disabled, as draw.io's menu keeps its place.
 *
 * @example
 * nodeMenu({ count: 1, connector: false, connectable: true, group: false }).map((each) => each.id);
 * // ["cut", "copy", "duplicate", "delete", "keep", "edit", "connect", "add-connected", "replace", "front", "back", "group", "ungroup", "lock"]
 */
export function nodeMenu({ count, connector, connectable, group, container = false, replaceable = false, exportable = false }: NodeMenuOf): MenuEntry[] {
  return [
    { id: "cut", label: "Cut", keys: ["Mod", "X"], isDisabled: connector },
    { id: "copy", label: "Copy", keys: ["Mod", "C"], isDisabled: connector },
    { id: "duplicate", label: "Duplicate", keys: ["Mod", "D"], isDisabled: connector },
    { id: "delete", label: "Delete", keys: ["Delete"] },
    { id: "keep", label: "Add to library", isDisabled: connector },
    ...(exportable ? [{ id: "export", label: "Export image…", keys: OUTWARD_KEYS.export }] : []),
    { id: "edit", label: "Edit the words", keys: ["Enter"], isDisabled: count !== 1, divider: true },
    { id: "connect", label: "Connect to…", keys: ["A"], isDisabled: !connectable },
    { id: "add-connected", label: "Add a connected box", isDisabled: !connectable },
    ...(container ? [{ id: "add-lane", label: "Add a lane" }] : []),
    { id: "replace", label: "Replace with an asset…", isDisabled: !replaceable },
    { id: "front", label: "Bring to front", keys: ["Mod", "Shift", "]"], divider: true },
    { id: "back", label: "Send to back", keys: ["Mod", "Shift", "["] },
    { id: "group", label: "Group", keys: ["Mod", "G"], isDisabled: count < 2, divider: true },
    { id: "ungroup", label: "Ungroup", keys: ["Mod", "Shift", "G"], isDisabled: !(count === 1 && group) },
    { id: "lock", label: "Lock", keys: ["Mod", "Shift", "L"], divider: true },
  ];
}

/** The menu the right button opens on a locked thing (design 11, decision 3): only Unlock. */
export const LOCKED_MENU: readonly MenuEntry[] = [{ id: "unlock", label: "Unlock", keys: ["Mod", "Shift", "L"] }];

/**
 * The menu the right button opens on the empty canvas, with Unlock all while anything of the
 * view is locked, and with `modes`, Export image… and the two modes of design 13.
 */
export function canvasMenu(anyLocked: boolean, modes: Modes | null = null): readonly MenuEntry[] {
  const locked: readonly MenuEntry[] = anyLocked ? [...CANVAS_MENU, { id: "unlock-all", label: "Unlock all", divider: true }] : CANVAS_MENU;
  return modes ? [...locked, ...outwardMenu(modes)] : locked;
}

/**
 * Export image… and the two modes, each named for what it does now (design 13).
 *
 * @example
 * outwardMenu({ zen: true, viewing: false }).map((each) => each.label); // ["Export image…", "Show the panels", "View only"]
 */
export function outwardMenu(modes: Modes): MenuEntry[] {
  return [
    { id: "export", label: "Export image…", keys: OUTWARD_KEYS.export, divider: true },
    { id: "zen", label: modes.zen ? "Show the panels" : "Hide the panels", keys: OUTWARD_KEYS.zen },
    { id: "view", label: modes.viewing ? "Edit again" : "View only", keys: OUTWARD_KEYS.view },
  ];
}

/** The menu the right button opens anywhere on the canvas while only viewing: the view, and the way out. */
export function viewingMenu(modes: Modes): MenuEntry[] {
  return [{ id: "fit", label: "Show the whole scene", keys: ["Shift", "1"] }, ...outwardMenu(modes)];
}

/** The menu the right button opens on the empty canvas. */
export const CANVAS_MENU: readonly MenuEntry[] = [
  { id: "paste", label: "Paste", keys: ["Mod", "V"] },
  { id: "select-all", label: "Select all", keys: ["Mod", "A"] },
  { id: "add-box", label: "Add a box here", divider: true },
  { id: "add-text", label: "Add a text here" },
  { id: "fit", label: "Show the whole scene", keys: ["Shift", "1"], divider: true },
];
