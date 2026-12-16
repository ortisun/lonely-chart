// The canvas region: the scene drawn by the runtime and the renderer in a `div` React never
// renders into (design 10, decision 2). It shows the end of the scene the storyboard chose, or
// the moment after an action of it chosen in the inspector,
// outlines what is selected, and is the select and move tool of design 2, decision 3: a click
// selects, Shift adds or removes, a drag moves what is selected and becomes one transaction at
// the drop, snapping to the edges, centers and gaps of the other boxes or to the grid
// (design 10, decision 16), Tab goes from object to object, the arrows nudge, and Escape lets go (design 10,
// decision 12), and Delete or Backspace removes what is selected, Ctrl or Cmd with C, X, V and D copy, cut, paste and duplicate it, and with G, and Shift G, group and ungroup it. With one box selected, its eight handles resize it, Shift keeping its
// proportions from a corner, and its round handle turns it, Shift snapping the angle. Alt with
// a letter aligns what is selected, and Alt Shift with H or V spaces it evenly. The wheel pans
// and, with Ctrl or a pinch, zooms under the pointer; Space held or the middle button drags the
// view; plus and minus zoom, Shift 1 shows the whole scene and Shift 2 what is selected. The
// corner at its lower left holds the zoom and the history, a minimap at its lower right shows
// where the view is while it is zoomed or moved, and Ctrl F finds things of the scene by their
// words (the brief of 2026-12-13, wave 5). How the canvas looks at the scene is its own, never
// the document's.
import type { Plan } from "@lonely-chart/contracts";
import { ContextMenu, MenuList } from "@lonely-chart/design-system";
import { type Connecting, type Handle, labelSize, letterWidth, type HandleKinds, HANDLES, PORT_OFFSET_HANDLED_PIXELS, PORT_OFFSET_PIXELS, PORT_TARGET_PIXELS, PORTS, type Port, type Renderer, SELECTION_GAP_PIXELS, createRenderer, themeFromTokens, wordsAt } from "@lonely-chart/renderer-svg";
import { type Frame, type NodeFrame, PlanIndex, type Side as RuntimeSide, frameAt, objectsAt, pathTo } from "@lonely-chart/visual-runtime";

import { ARRANGE_KEYS, type Arrangement, DISTRIBUTE_KEYS, type Placed } from "./align.ts";
import type { Layering } from "./style.ts";
import { ASSET_DRAG_TYPE } from "./drawer.ts";
import { LIBRARY_DRAG_TYPE } from "./library.ts";
import { canReplace, padShape } from "./replace.ts";
import { canvasMenu, ContextPad, LOCKED_MENU, nodeMenu, PAD_REACH_PIXELS, viewingMenu } from "./context-pad.tsx";
import { EDITING_MODES, type Modes, type Outward } from "./modes.ts";
import { type Area, type Axis, containerKeys, lockedKeys } from "./structure.ts";
import { areaBetween, keysInside } from "./marquee.ts";
import { centeredOn, FIT, inSight, panBy, type View, viewedCamera, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP, zoomAt, zoomLabel, zoomTo } from "./viewport.ts";
import { Corner, type HistoryControls, type MiniThing, Minimap } from "./corner.tsx";
import { FindPanel } from "./find-panel.tsx";
import { findThings, foundWords, nextFound } from "./find.ts";
import { type Box, boundsOf, GRID, SNAP_PIXELS, type Snapped, snapMove } from "./snap.ts";
import { LOCK_KEY, shapeOfTool, type Tool, toolOfKey } from "./tools.ts";
import { simplified, snapAngle } from "./drawn.ts";
import { COPY_LEVEL_PIXELS, copyAt, type Joinable, MAGNET_PIXELS, portToward, previewRoute, pullAt, pulling } from "./magnet.ts";
import { type Grip, type RouteTarget, SIDE_SNAP_PIXELS, sideNear } from "./route.ts";
import { type MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/** How far, in pixels on screen, a press must travel before it is a drag and not a click. */
export const DRAG_THRESHOLD_PIXELS = 3;
/**
 * The opacity of a box of the view that the moment on screen does not show: one a later scene
 * reveals, or one hidden or faded out. It is drawn faint rather than left out, so it can be
 * seen, selected, moved, resized and deleted at any moment, as an editor of slides shows every
 * object of a slide whatever its animations.
 */
export const GHOST_OPACITY = 0.3;
const EDITING = { ghost: GHOST_OPACITY } as const;

/** The smallest side of a box or a text drawn by a drag of its tool, in scene units: a shorter drag gives this much. */
export const SMALLEST_MADE = 20;

/** How far an arrow nudges what is selected, in scene units, and with Shift. */
export const NUDGE = 1;
export const NUDGE_FAR = 10;

/** A move under way: the plan to draw while it goes on, and the edit at its end. */
export interface MoveSession {
  /** The plan with what is moved moved by `dx`, `dy` scene units, to draw before the drop. */
  preview(dx: number, dy: number): Plan;
  /** The one edit of the move. */
  commit(dx: number, dy: number): void;
}

/** A resize under way, from one handle: the plan to draw while it goes on, and the edit at its end. */
export interface ResizeSession {
  /** The plan with the box resized by a drag of `dx`, `dy` scene units, keeping its proportions with `keepRatio`. */
  preview(dx: number, dy: number, keepRatio: boolean): Plan;
  /** The one edit of the resize. */
  commit(dx: number, dy: number, keepRatio: boolean): void;
}

/**
 * A drag of a handle of the route of a connector: the plan to draw while it goes on and the
 * edit at its end, for the pointer at `at` in scene units, over the box `over` when an end is
 * dragged, `scale` scene units a pixel. The commit says whether it asked for an edit, so that
 * the canvas keeps the route drawn until the edit lands, or draws it back as it was.
 */
export interface RouteSession {
  preview(at: readonly [number, number], over: RouteTarget | null, scale: number): Plan;
  commit(at: readonly [number, number], over: RouteTarget | null, scale: number): boolean;
}

/** What Ctrl or Cmd with C, X, V or D asks of the selection. */
export type ClipboardVerb = "copy" | "cut" | "paste" | "duplicate";

const CLIPBOARD_KEYS: Readonly<Record<string, ClipboardVerb>> = { c: "copy", x: "cut", v: "paste", d: "duplicate" };

/** A turn under way, from the round handle: the plan to draw while it goes on, and the edit at its end. */
export interface RotateSession {
  /** The plan with the box turned by `delta` degrees, snapped with `snap`. */
  preview(delta: number, snap: boolean): Plan;
  /** The one edit of the turn. */
  commit(delta: number, snap: boolean): void;
}

/** What the canvas draws: a plan, the story and scene of it, and the tokens of the theme. */
export interface CanvasProps {
  readonly plan: Plan;
  readonly story: string;
  readonly scene: string;
  /** The time of the scene to draw, from its start; its end when null. */
  readonly timeMs?: number | null;
  readonly tokens: unknown;
  readonly label: string;
  /** The keys of the nodes to outline as selected. */
  readonly selected?: readonly string[];
  /**
   * Told the key of the node picked, or null for nothing, with the view on screen; `additive`
   * when Shift adds the node to the selection or takes it out.
   */
  readonly onPick?: (key: string | null, view: string | null, additive: boolean) => void;
  /** Select these nodes, by a drag over the empty canvas; with `additive`, besides what is selected. */
  readonly onPickMany?: (keys: readonly string[], view: string | null, additive: boolean) => void;
  /** Asked to move these nodes; null when one of them cannot move, which the studio says. */
  readonly onMoveStart?: (keys: readonly string[], view: string | null) => MoveSession | null;
  /** The key of the box whose handles are drawn, or null for none. */
  readonly handles?: string | null;
  /** Which of its handles are drawn: the eight that resize, the round one that turns. */
  readonly handleKinds?: HandleKinds;
  /** Asked to turn the box `key`; null when it cannot be turned, which the studio says. */
  readonly onRotateStart?: (key: string, view: string | null) => RotateSession | null;
  /** Asked to delete these nodes, by Delete or Backspace while the canvas has the focus. */
  readonly onDelete?: (keys: readonly string[], view: string | null) => void;
  /** The keys of the boxes that can be connected, which show their ports under the pointer. */
  readonly connectables?: ReadonlySet<string>;
  /** Asked to connect the box `from` to the box `to`, by a drag from a port dropped on a box or by the list of A. */
  readonly onConnect?: (from: string, to: string, view: string | null, toSide?: RuntimeSide | null) => void;
  /** The list that A opens: the box it connects from, and the boxes it can connect to, by key and title. */
  readonly connectList?: { readonly from: string; readonly title: string; readonly targets: readonly { readonly key: string; readonly title: string }[] } | null;
  /** Asked to open the list of A for the one box selected, or to close it with null. */
  readonly onConnectList?: (from: string | null, view: string | null) => void;
  /** Add a box to the view on screen: its middle at `center`, where the tool Box was clicked, or at a free place for Enter. */
  readonly onAddBox?: (view: string | null, center?: readonly [number, number] | null, size?: readonly [number, number] | null, shape?: "rectangle" | "diamond" | "ellipse") => void;
  /** Add a straight line from `from` to `to`, in scene units, drawn by the tool Line. */
  readonly onAddLine?: (view: string | null, from: readonly [number, number], to: readonly [number, number]) => void;
  /** Add a line drawn by hand through `points`, in scene units, by the tool Draw. */
  readonly onAddSketch?: (view: string | null, points: readonly (readonly [number, number])[]) => void;
  /** Draw a container over `area`, in scene units: a drag of the tool Frame (design 11, decision 2). */
  readonly onAddFrame?: (view: string | null, area: Area) => void;
  /** Make room, or take it away, from `line` on `axis` by `delta` scene units: a drag of the tool Space (design 11, decision 6). */
  readonly onSpace?: (view: string | null, axis: Axis, line: number, delta: number) => void;
  /** Lock the things `keys`, or unlock them: Ctrl Shift L, and Lock and Unlock of the menu (design 11, decision 3). */
  readonly onLockKeys?: (keys: readonly string[], view: string | null, lock: boolean) => void;
  /** Add a lane under the container `key` (design 11, decision 4). */
  readonly onAddLane?: (key: string, view: string | null) => void;
  /** The keys the panel of the layers hides while the author works; drawn by the player still. */
  readonly hidden?: ReadonlySet<string>;
  /** Copy the boxes `keys` moved by `offset`, in scene units, leaving them where they are: a drag with Alt. */
  readonly onDuplicateMove?: (keys: readonly string[], view: string | null, offset: readonly [number, number]) => void;
  /** Whether the tool in use stays after it is used, as Excalidraw's lock keeps it. */
  readonly locked?: boolean;
  /** Turn the lock on or off, by Q. */
  readonly onLock?: () => void;
  /** Add a text to the view on screen: its middle at `center`, where the tool Text or a double click on the empty canvas was, or at a free place for Enter. */
  readonly onAddText?: (view: string | null, center?: readonly [number, number] | null, size?: readonly [number, number] | null) => void;
  /** The tool in use; Selection when absent. */
  readonly tool?: Tool;
  /** Asked to change the tool, by its keys, by Escape, or once a tool is used. */
  readonly onTool?: (tool: Tool) => void;
  /** The text being edited in place: the box, its words, the name of the field and what an edit changes. */
  readonly textEdit?: { readonly key: string; readonly value: string; readonly label: string; readonly hint: string } | null;
  /** Asked to edit the words of a box in place, by Enter with one box selected or a double click. */
  readonly onTextStart?: (key: string, view: string | null) => void;
  /** The end of an edit of text: the words typed, or null when Escape left them as they were. */
  readonly onTextEnd?: (value: string | null) => void;
  /** Asked to group what is selected, by Ctrl or Cmd with G, or to ungroup it, with Shift too. */
  readonly onGroup?: (ungroup: boolean, keys: readonly string[], view: string | null) => void;
  /**
   * Asked to change the layers of what is selected, as Excalidraw's keys do: Ctrl or Cmd with
   * `]` brings it forward and with `[` sends it backward; with Shift too, to the front or the back.
   */
  readonly onLayer?: (how: Layering) => void;
  /**
   * Asked to add a copy of the box `from` on `side` of it, connected from it: by a click on a
   * port, as the arrows of draw.io, by **Add a connected box** of the pad and of the menu, by
   * Ctrl or Cmd with an arrow, as Excalidraw's flowchart, or by a connector dragged from the
   * box and dropped on no box, which gives `at`, the corner of the copy.
   */
  readonly onAddConnected?: (from: string, side: Port, view: string | null, at?: readonly [number, number]) => void;
  /** Asked to give the box `key` the shape `shape`, from the pad's **Change the shape**. */
  readonly onShape?: (key: string, shape: string, view: string | null) => void;
  /** How the canvas looks at the scene when it opens: the whole scene by default. */
  readonly initialView?: View;
  /** Says what a key of the view did, in the status line: "Zoom 200%." */
  readonly onSay?: (text: string) => void;
  /** Asked to align the boxes selected, by Alt with A, H, D, W, V or S, or to space them evenly, by Alt Shift with H or V; with their boxes on screen. */
  readonly onArrange?: (how: Arrangement, boxes: readonly Placed[], view: string | null) => void;
  /** Asked to copy, cut, paste or duplicate, by Ctrl or Cmd with C, X, V or D while the canvas has the focus. */
  readonly onClipboard?: (verb: ClipboardVerb, keys: readonly string[], view: string | null) => void;
  /** Asked to resize the box `key` from `handle`; null when it cannot be resized, which the studio says. */
  readonly onResizeStart?: (key: string, handle: Handle, view: string | null) => ResizeSession | null;
  /**
   * Asked to change the route of the connector `key` by a drag of `grip`, its start and end as
   * drawn being `ends`; null when its route cannot change, which the studio says.
   */
  readonly onRouteStart?: (key: string, grip: Grip, view: string | null, ends: readonly [readonly [number, number], readonly [number, number]]) => RouteSession | null;
  /** Given a double click on the bend `index` of the connector `key`, which removes it. */
  readonly onBendRemove?: (key: string, index: number, view: string | null) => void;
  /** Given an asset dragged from the drawer and let go on the canvas: the text the drag carries and the point, in scene units. */
  readonly onDropAsset?: (text: string, at: readonly [number, number], view: string | null) => void;
  /** Given an entry of the library dragged from the drawer and let go on the canvas: its identifier and the point, in scene units (design 12). */
  readonly onDropEntry?: (id: string, at: readonly [number, number], view: string | null) => void;
  /** Keep the boxes `keys` in the author's library: Add to library of the menu (design 12, decision 2). */
  readonly onKeep?: (keys: readonly string[], view: string | null) => void;
  /** Open the drawer to replace the drawing of the box `key`: Replace with an asset… of the pad and the menu (design 12, decision 5). */
  readonly onReplaceStart?: (key: string, view: string | null) => void;
  /** Undo and redo, as the buttons at the lower left offer them; absent, the buttons are not shown. */
  readonly history?: HistoryControls | undefined;
  /** Filled with what the canvas does for the command palette: the zoom, find and select all. */
  readonly control?: MutableRefObject<CanvasControl | null> | undefined;
  /** Asked to show the keys, by `?` while the canvas has the focus. */
  readonly onKeys?: (() => void) | undefined;
  /** The modes of the studio (design 13): while only viewing, the right button offers the view and the way out, and selects nothing. */
  readonly modes?: Modes | undefined;
  /** Asked for Export image… of the things `keys`, or to change a mode, from the menu of the right button (design 13). */
  readonly onOutward?: ((outward: Outward, keys: readonly string[]) => void) | undefined;
}

/** What the canvas does when the command palette asks, as its keys and buttons do. */
export interface CanvasControl {
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  /** The whole scene, as Shift 1. */
  readonly whole: () => void;
  /** What is selected, whole, as Shift 2. */
  readonly toSelection: () => void;
  /** Open Find on the canvas, as Ctrl F. */
  readonly find: () => void;
  readonly selectAll: () => void;
  /** Whether the view can zoom in or out further, and whether it shows the whole scene. */
  readonly zoom: () => { readonly canIn: boolean; readonly canOut: boolean; readonly whole: boolean };
  /** The frame the canvas draws, every node of the moment, for Export image (design 13); null before the first. */
  readonly frame: () => Frame | null;
}

interface Press {
  readonly pointer: number;
  /**
   * The handle pressed, for a resize, a turn or a connection; `create` for the tools of boxes
   * and Text; `line`, `draw` and `erase` for the tools Line, Draw and Eraser; null for a press on
   * a node or the empty canvas.
   */
  readonly handle: Handle | "rotate" | "port" | "create" | "line" | "draw" | "erase" | "route" | "space" | null;
  /** For a drag of a handle of a route: the session, and what it holds. */
  readonly routing?: { readonly session: RouteSession; readonly grip: Grip };
  /** For Draw: the points of the stroke so far, in scene units. */
  trail?: [number, number][];
  /** For the Eraser: the keys it passed over. */
  erased?: Set<string>;
  /** For a move: whether Alt makes it a copy, leaving what is selected where it is. */
  copying?: boolean;
  /** For a connection: the port pressed, and the box under the pointer that it would join. */
  readonly port?: Port | null;
  target?: string | null;
  /** For a connection: the side of the target the end is fixed to, and the copy a drop on no box adds. */
  side?: RuntimeSide | null;
  ghost?: Box | null;
  resizing: ResizeSession | null;
  rotating: RotateSession | null;
  /** For a turn: the center of the box, in scene units, and the angle of the press around it. */
  readonly center: readonly [number, number] | null;
  readonly key: string | null;
  readonly shift: boolean;
  readonly x: number;
  readonly y: number;
  /** Scene units for one pixel on screen. */
  readonly scale: number;
  readonly keys: readonly string[];
  moving: MoveSession | null;
  /** For a move: the box around what moves and the other boxes it snaps to, in scene units. */
  snapping: { readonly moving: Box; readonly others: readonly Box[] } | null;
  dragged: boolean;
}

/**
 * What a handle of the route of a connector holds, read from the marks the renderer gives it:
 * an end, a bend, or the handle that adds a bend; null for any other element.
 */
function gripOf(element: Element): Grip | null {
  const marked = element.closest?.("[data-end], [data-bend], [data-insert]");
  if (!marked) return null;
  const end = marked.getAttribute("data-end");
  if (end === "from" || end === "to") return { kind: "end", end };
  const bend = marked.getAttribute("data-bend");
  if (bend !== null) return { kind: "bend", index: Number(bend) };
  const insert = marked.getAttribute("data-insert");
  return insert !== null ? { kind: "insert", index: Number(insert) } : null;
}

/**
 * The frame of a scene as the canvas draws it: at the moment `timeMs`, or at the end of the
 * scene, a later scene drawn after the scenes a viewer passes through to reach it.
 */
function framing(plan: Plan, story: string, scene: string, timeMs: number | null) {
  const index = new PlanIndex(plan);
  const shownStory = plan.stories.find((each) => each.id === story);
  const durationMs = shownStory?.scenes.find((each) => each.id === scene)?.durationMs ?? 0;
  const position = { story, path: (shownStory ? pathTo(shownStory, scene) : undefined) ?? [scene], timeMs: Math.min(timeMs ?? durationMs, durationMs) };
  return { frame: frameAt(index, position, EDITING), index, position };
}

/** The share of what is in sight that an arrow moves the view by, while only viewing. */
const VIEW_STEP = 0.1;

/** The scene, drawn at the end of its steps, filling its region. */
export function Canvas({ plan, story, scene, timeMs = null, tokens, label, selected = NONE, onPick, onPickMany, onMoveStart, handles = null, handleKinds = BOTH, onResizeStart, onRotateStart, onDelete, onClipboard, onGroup, connectables = NO_KEYS, onConnect, connectList = null, onConnectList, textEdit = null, onTextStart, onTextEnd, onArrange, initialView = FIT, onSay, onDropAsset, onAddBox, onAddText, tool = "select", onTool, onLayer, onAddConnected, onShape, onAddLine, onAddSketch, onDuplicateMove, locked = false, onLock, onRouteStart, onBendRemove, history, control, onKeys, onAddFrame, onSpace, onLockKeys, onAddLane, hidden = NO_KEYS, onDropEntry, onKeep, onReplaceStart, modes = EDITING_MODES, onOutward }: CanvasProps) {
  const stage = useRef<HTMLDivElement>(null);
  const drawing = useRef<{ renderer: Renderer; svg: SVGSVGElement } | null>(null);
  const shown = useRef<{ frame: Frame; index: PlanIndex; position: { story: string; path: string[]; timeMs: number } } | null>(null);
  // The latest props, for the listeners that live as long as the element.
  const latest = useRef({ selected, onPick, onPickMany, onMoveStart, plan, handles, handleKinds, onResizeStart, onRotateStart, onDelete, onClipboard, onGroup, connectables, onConnect, connectList, onConnectList, onTextStart, onArrange, onSay, onDropAsset, onAddBox, onAddText, tool, onTool, onLayer, onAddConnected, onShape, onAddLine, onAddSketch, onDuplicateMove, locked, onLock, onRouteStart, onBendRemove, onKeys, onAddFrame, onSpace, onLockKeys, onAddLane, hidden, onDropEntry, onKeep, onReplaceStart, modes });
  latest.current = { selected, onPick, onPickMany, onMoveStart, plan, handles, handleKinds, onResizeStart, onRotateStart, onDelete, onClipboard, onGroup, connectables, onConnect, connectList, onConnectList, onTextStart, onArrange, onSay, onDropAsset, onAddBox, onAddText, tool, onTool, onLayer, onAddConnected, onShape, onAddLine, onAddSketch, onDuplicateMove, locked, onLock, onRouteStart, onBendRemove, onKeys, onAddFrame, onSpace, onLockKeys, onAddLane, hidden, onDropEntry, onKeep, onReplaceStart, modes };
  // How the canvas looks at the scene: kept in a ref for the listeners, and in state for the
  // corner and the minimap. Space held turns a drag into a pan.
  const viewing = useRef<View>(initialView);
  const [viewShown, setViewShown] = useState<View>(initialView);
  const spacing = useRef(false);
  const cameraNow = () => (shown.current ? viewedCamera(shown.current.frame.camera, viewing.current) : null);
  // The box under the pointer that shows its ports, and what the renderer draws of a connection.
  const hovered = useRef<string | null>(null);
  // True while a drag moves, resizes or turns boxes or draws a selection by area: the ports of
  // the box selected give way to it.
  const dragging = useRef(false);
  // The same, for what is drawn over the canvas: the pad gives way to a drag too.
  const [busy, setBusy] = useState(false);
  // The menu of the right button: where it opens, on screen, and the node it was opened on.
  const [menuAt, setMenuAt] = useState<{ readonly at: readonly [number, number]; readonly key: string | null; readonly point: readonly [number, number] } | null>(null);
  const connecting = (state: Connecting | null) => {
    const from = latest.current.connectList?.from ?? null;
    // The ports of the box under the pointer, or else of the one box selected, which keeps them
    // in view as draw.io keeps the arrows of a shape selected.
    const [only] = latest.current.selected;
    const chosen = !dragging.current && latest.current.selected.length === 1 && only !== undefined && latest.current.connectables.has(only) ? only : null;
    const owner = from ?? hovered.current ?? chosen;
    drawing.current?.renderer.setConnecting(state ?? (owner ? { from: owner } : null));
  };

  const size = () => {
    const host = stage.current;
    return { width: host?.clientWidth || 960, height: host?.clientHeight || 540 };
  };
  // The boxes a move snaps to: what the move shifts, found by a probe of one unit, and the
  // other boxes of the frame on screen, apart from connectors.
  const snapBoxes = (moving: MoveSession): Press["snapping"] => {
    const now = shown.current;
    if (!now) return null;
    const probe = frameAt(new PlanIndex(moving.preview(1, 1)), now.position, EDITING);
    const shifted = new Set(probe.nodes.filter((node) => node.points.length === 0 && now.frame.nodes.some((before) => before.key === node.key && before.x !== node.x)).map((node) => node.key));
    const boxes = now.frame.nodes.filter((node) => node.points.length === 0 && node.width > 0 && node.height > 0);
    const bounds = boundsOf(boxes.filter((node) => shifted.has(node.key)));
    if (!bounds) return null;
    return { moving: bounds, others: boxes.filter((node) => !shifted.has(node.key)) };
  };
  const snapped = (done: Press, dx: number, dy: number, free: boolean): Snapped =>
    done.snapping ? snapMove(done.snapping.moving, done.snapping.others, dx, dy, SNAP_PIXELS * done.scale, free) : { dx, dy, guides: [], grid: false };
  const guiding = (state: Snapped | null, free = false) => {
    drawing.current?.renderer.setGuides(state && !free ? { grid: GRID, lines: state.guides } : null);
  };
  const paint = (frame: Frame) => {
    if (!drawing.current) return;
    const { width, height } = size();
    drawing.current.renderer.setViewport(width, height);
    // What the panel of the layers hides is left out while the author works (design 11, decision 5).
    const away = latest.current.hidden;
    const nodes = away.size > 0 ? frame.nodes.filter((node) => !away.has(node.key)) : frame.nodes;
    drawing.current.renderer.render({ ...frame, nodes, camera: viewedCamera(frame.camera, viewing.current) });
  };
  // The keys of the view on screen a click, a drag over an area, Tab and the Eraser pass by:
  // what is locked (design 11, decision 3) and what the panel of the layers hides.
  const untouchable = (): Set<string> => {
    const away = new Set(lockedKeys(latest.current.plan, shown.current?.frame.view ?? null));
    for (const key of latest.current.hidden) away.add(key);
    return away;
  };
  const look = (next: View) => {
    viewing.current = next;
    setViewShown(next);
    if (shown.current) paint(shown.current.frame);
  };

  // The size of the canvas on screen, which a panel or a mode changes: what stands over a box,
  // its pad and its field of text, is placed again.
  const [stageSize, setStageSize] = useState("");

  // What the panel of the layers hides or shows again is drawn at once.
  useEffect(() => {
    if (shown.current) paint(shown.current.frame);
  }, [hidden]);

  // The renderer, kept while the plan changes, so an edit redraws without a new element.
  useEffect(() => {
    const host = stage.current;
    if (!host) return undefined;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("role", "img");
    host.replaceChildren(svg);
    drawing.current = { renderer: createRenderer(svg, themeFromTokens(tokens)), svg };
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
            if (!shown.current) return;
            paint(shown.current.frame);
            const { width, height } = size();
            setStageSize(`${width} ${height}`);
          });
    resized?.observe(host);
    return () => {
      resized?.disconnect();
      drawing.current = null;
      host.replaceChildren();
    };
  }, [tokens]);

  useEffect(() => {
    drawing.current?.svg.setAttribute("aria-label", label);
  }, [label, tokens]);

  useEffect(() => {
    if (!drawing.current) return;
    const { frame, index, position } = framing(plan, story, scene, timeMs);
    // Another view of the document opens at its whole scene.
    if (shown.current && shown.current.frame.view !== frame.view) {
      viewing.current = FIT;
      setViewShown(FIT);
    }
    shown.current = { frame, index, position };
    setFramed(frame);
    drawing.current.renderer.setSelection(latest.current.selected);
    drawing.current.renderer.setHandles(latest.current.handles, latest.current.handleKinds);
    if (hovered.current && !latest.current.connectables.has(hovered.current)) hovered.current = null;
    connecting(null);
    paint(frame);
  }, [plan, story, scene, timeMs, tokens]);

  useEffect(() => {
    if (!drawing.current || !shown.current) return;
    drawing.current.renderer.setSelection(selected);
    drawing.current.renderer.setHandles(handles, handleKinds);
    // Only viewing offers no edit, so the box under the pointer gives up its ports.
    if (modes.viewing) hovered.current = null;
    connecting(null);
    paint(shown.current.frame);
  }, [selected, handles, handleKinds, connectList, modes.viewing]);

  // Ctrl A and Select all of the menu: every object of the scene on screen.
  const selectAll = () => {
    if (!shown.current) return;
    const away = untouchable();
    const everything = keysInside(shown.current.frame.nodes, { x: -1e9, y: -1e9, width: 2e9, height: 2e9 }).filter((key) => !away.has(key));
    latest.current.onPickMany?.(everything, shown.current.frame.view, false);
  };
  // Shift 1 and Show the whole scene of the menu.
  const showWhole = () => {
    look(FIT);
    latest.current.onSay?.("The whole scene.");
  };
  // Plus and minus, the buttons of the lower left and the palette: a step of the zoom on the
  // middle of what the canvas shows.
  const zoomBy = (factor: number) => {
    const now = shown.current;
    if (!now) return;
    const middle = cameraNow() ?? now.frame.camera;
    const next = zoomAt(viewing.current, now.frame.camera, factor, [middle.x + middle.width / 2, middle.y + middle.height / 2]);
    look(next);
    latest.current.onSay?.(`Zoom ${zoomLabel(next)}.`);
  };
  // Shift 2 and the palette: what is selected, whole.
  const toSelection = () => {
    const now = shown.current;
    if (!now) return;
    const box = boundsOf(now.frame.nodes.filter((node) => latest.current.selected.includes(node.key) && node.points.length === 0));
    if (!box) {
      latest.current.onSay?.("Select a box to zoom to it.");
      return;
    }
    const next = zoomTo(now.frame.camera, box);
    look(next);
    latest.current.onSay?.(`Zoom ${zoomLabel(next)}, on what is selected.`);
  };

  // Find on the canvas (the brief of 2026-12-13, wave 5): the frame on screen, kept in state so
  // that the minimap and the things found follow an edit, the words typed, and the place of
  // the thing gone to.
  // The first is computed on the first render, so that a page rendered ahead, as the
  // showroom's, shows the controls that follow the frame.
  const [framed, setFramed] = useState<Frame | null>(() => framing(plan, story, scene, timeMs).frame);
  const [finding, setFinding] = useState<{ readonly query: string; readonly at: number } | null>(null);
  const found = useMemo(() => (finding && framed ? findThings(framed.nodes, finding.query) : []), [finding?.query, framed]);
  const openFind = () => setFinding((now) => now ?? { query: "", at: -1 });
  const closeFind = () => {
    setFinding(null);
    stage.current?.closest<HTMLElement>(".studio-canvas")?.focus();
  };
  const goToFound = (at: number) => {
    const thing = found[at];
    const now = shown.current;
    if (!thing || !now || !finding) return;
    setFinding({ query: finding.query, at });
    const node = now.frame.nodes.find((each) => each.key === thing.key);
    const box = node ? (node.points.length > 0 ? boundsOf(node.points.map(([x, y]) => ({ x, y, width: 0, height: 0 }))) : { x: node.x, y: node.y, width: node.width, height: node.height }) : null;
    if (box) look(inSight(now.frame.camera, viewing.current, box));
    latest.current.onPick?.(thing.key, now.frame.view, false);
    latest.current.onSay?.(`${foundWords(found.length, at)}: ${thing.text}.`);
  };
  if (control) {
    control.current = {
      zoomIn: () => zoomBy(ZOOM_STEP),
      zoomOut: () => zoomBy(1 / ZOOM_STEP),
      whole: () => {
        look(FIT);
        latest.current.onSay?.("Zoom 100%, the whole scene.");
      },
      toSelection,
      find: openFind,
      selectAll,
      zoom: () => ({ canIn: viewing.current.zoom < ZOOM_MAX, canOut: viewing.current.zoom > ZOOM_MIN, whole: viewing.current === FIT }),
      frame: () => shown.current?.frame ?? null,
    };
  }

  // The pad of the one box selected (the brief of 2026-12-13, wave 2): beside its right side,
  // past its ports, at the height of its top, as the context pad of the BPMN modelers. It gives
  // way to a drag, to the field of text, to the list of A, to the menu of the right button and
  // to a tool other than Selection.
  // An effect after the one that draws the plan, so it reads the frame of the plan given.
  const [padBox, setPadBox] = useState<{ readonly key: string; readonly left: number; readonly top: number; readonly shape: string; readonly title: string } | null>(null);
  useEffect(() => {
    const host = stage.current;
    const [only] = selected;
    const node = selected.length === 1 ? shown.current?.frame.nodes.find((each) => each.key === only) : undefined;
    const container = node ? containerKeys(plan, shown.current?.frame.view ?? null).has(node.key) : false;
    if (!host || !node || !shown.current || node.points.length > 0 || (node.shape === "frame" && !container) || busy || textEdit || connectList || menuAt || tool !== "select") {
      setPadBox(null);
      return;
    }
    const camera = cameraNow() ?? shown.current.frame.camera;
    const { width, height } = size();
    const scale = Math.max(camera.width / width, camera.height / height);
    const offsetX = (width - camera.width / scale) / 2 + host.offsetLeft;
    const offsetY = (height - camera.height / scale) / 2 + host.offsetTop;
    setPadBox({
      key: node.key,
      left: Math.round((node.x + node.width - camera.x) / scale + offsetX + PAD_REACH_PIXELS),
      top: Math.round((node.y - camera.y) / scale + offsetY),
      shape: node.shape,
      title: node.labels[0]?.text ?? node.key,
    });
  }, [selected, plan, story, scene, timeMs, viewShown, busy, textEdit, connectList, menuAt, tool, stageSize]);

  // The field of text stands over the box on screen, at the size its label is drawn: the scene
  // fits its element as `xMidYMid meet` draws it, so a point of the scene has one place.
  const [fieldBox, setFieldBox] = useState<FieldBox | null>(null);
  useLayoutEffect(() => {
    const host = stage.current;
    const node = textEdit ? shown.current?.frame.nodes.find((each) => each.key === textEdit.key) : undefined;
    if (!host || !node || !shown.current) {
      setFieldBox(null);
      return;
    }
    const camera = cameraNow() ?? shown.current.frame.camera;
    const { width, height } = size();
    const scale = Math.max(camera.width / width, camera.height / height);
    const offsetX = (width - camera.width / scale) / 2 + host.offsetLeft;
    const offsetY = (height - camera.height / scale) / 2 + host.offsetTop;
    const fontSize = labelSize(node) / scale;
    if (node.points.length > 0) {
      // A connector's label stands at the middle of its line.
      const [first, last] = [node.points[0] ?? [0, 0], node.points.at(-1) ?? [0, 0]];
      const [mx, my] = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
      const fieldWidth = Math.max(160, fontSize * 12);
      setFieldBox({ left: (mx - camera.x) / scale + offsetX - fieldWidth / 2, top: (my - camera.y) / scale + offsetY - fontSize, width: fieldWidth, height: fontSize * 2, fontSize, rotate: 0, ...(node.font ? { font: node.font } : {}) });
      return;
    }
    // The field stands where the words stand: across the box, on their line when they are at
    // its top or its bottom, and aligned as they are.
    const words = wordsAt(node, labelSize(node));
    const onLine = node.verticalAlign === "top" || node.verticalAlign === "bottom" || node.shape === "asset";
    const top = onLine ? (node.y + words.y - camera.y) / scale + offsetY - fontSize : (node.y - camera.y) / scale + offsetY;
    setFieldBox({
      left: (node.x - camera.x) / scale + offsetX,
      top,
      width: node.width / scale,
      height: onLine ? fontSize * 2 : node.height / scale,
      fontSize,
      rotate: node.rotate ?? 0,
      align: words.anchor === "start" ? "left" : words.anchor === "end" ? "right" : "center",
      grows: node.shape === "text",
      ...(node.font ? { font: node.font } : {}),
    });
  }, [textEdit, viewShown, stageSize]);

  // A tool other than Selection shows a crosshair, where it puts or starts what it makes.
  useEffect(() => {
    if (stage.current && !spacing.current) stage.current.style.cursor = restingCursor(tool);
  }, [tool]);

  // When the list of A closes, the focus goes back to the canvas, so its keys go on answering.
  const listed = useRef(false);
  useEffect(() => {
    if (listed.current && !connectList) stage.current?.closest<HTMLElement>("main, [data-canvas-region]")?.focus();
    listed.current = connectList !== null;
  }, [connectList]);
  const editing = useRef(false);
  useEffect(() => {
    if (editing.current && !textEdit) stage.current?.closest<HTMLElement>("main, [data-canvas-region]")?.focus();
    editing.current = textEdit !== null;
    // Only the field shows the words while they are typed, as in Excalidraw.
    drawing.current?.renderer.setHiddenWords(textEdit?.key ?? null);
    if (shown.current) paint(shown.current.frame);
  }, [textEdit]);

  // The pointer: a press on a node selects it, a drag moves what is selected.
  useEffect(() => {
    const host = stage.current;
    if (!host) return undefined;
    let press: Press | null = null;
    let frameRequest = 0;
    const view = () => shown.current?.frame.view ?? null;
    const scaleOf = () => {
      const camera = cameraNow();
      const { width, height } = size();
      if (!camera) return 1;
      // The scene fits its element and keeps its proportions, as `xMidYMid meet` draws it.
      return Math.max(camera.width / width, camera.height / height);
    };
    // A point on screen in scene units, as `xMidYMid meet` places the scene in its element.
    const toScene = (clientX: number, clientY: number): [number, number] => {
      const camera = cameraNow() ?? { x: 0, y: 0, width: 0, height: 0 };
      const box = host.getBoundingClientRect();
      const { width, height } = size();
      const scale = scaleOf();
      const offsetX = (width - camera.width / scale) / 2;
      const offsetY = (height - camera.height / scale) / 2;
      return [camera.x + (clientX - box.left - offsetX) * scale, camera.y + (clientY - box.top - offsetY) * scale];
    };
    const angleOf = (center: readonly [number, number], clientX: number, clientY: number) => {
      const [x, y] = toScene(clientX, clientY);
      return (Math.atan2(y - center[1], x - center[0]) * 180) / Math.PI;
    };
    const deltaOf = (done: Press, clientX: number, clientY: number) => {
      if (!done.center) return 0;
      return angleOf(done.center, clientX, clientY) - angleOf(done.center, done.x, done.y);
    };
    // The topmost box that can be connected under a point of the scene.
    const boxAt = (point: readonly [number, number]): string | null => {
      const nodes = shown.current?.frame.nodes ?? [];
      const away = untouchable();
      for (let at = nodes.length - 1; at >= 0; at -= 1) {
        const node = nodes[at];
        if (!node || node.points.length > 0 || !latest.current.connectables.has(node.key) || away.has(node.key)) continue;
        if (point[0] >= node.x && point[0] <= node.x + node.width && point[1] >= node.y && point[1] <= node.y + node.height) return node.key;
      }
      return null;
    };
    // The boxes a connection from `except` can join, bottom first, where they stand.
    const joinables = (except: string | null): Joinable[] => {
      const away = untouchable();
      return (shown.current?.frame.nodes ?? []).flatMap((node) =>
        node.key === except || node.points.length > 0 || !latest.current.connectables.has(node.key) || away.has(node.key) ? [] : [{ key: node.key, box: { x: node.x, y: node.y, width: node.width, height: node.height } }],
      );
    };
    const boxOfKey = (key: string | null): Box | null => {
      const node = key ? shown.current?.frame.nodes.find((each) => each.key === key) : undefined;
      return node ? { x: node.x, y: node.y, width: node.width, height: node.height } : null;
    };
    // The box an end of a connector dragged to a point would join, pulled as a new connection is.
    const targetAt = (point: readonly [number, number]): RouteTarget | null => pulling(joinables(null), point, MAGNET_PIXELS * scaleOf());
    // Under the pointer, a box that can be connected shows its ports, and keeps them while the
    // pointer goes out to one of them.
    const hover = (event: PointerEvent) => {
      if (!shown.current || latest.current.connectList || press?.dragged) return;
      // On a port, the ports stay, even where the port stands over another box.
      if ((event.target as Element).closest?.("[data-port]")) return;
      const point = toScene(event.clientX, event.clientY);
      const reach = (SELECTION_GAP_PIXELS + (hovered.current === latest.current.handles ? PORT_OFFSET_HANDLED_PIXELS : PORT_OFFSET_PIXELS) + PORT_TARGET_PIXELS / 2) * scaleOf();
      const current = shown.current.frame.nodes.find((node) => node.key === hovered.current);
      const near =
        current !== undefined &&
        point[0] >= current.x - reach &&
        point[0] <= current.x + current.width + reach &&
        point[1] >= current.y - reach &&
        point[1] <= current.y + current.height + reach;
      const next = boxAt(point) ?? (near ? (hovered.current ?? null) : null);
      if (next === hovered.current) return;
      hovered.current = next;
      connecting(null);
      paint(shown.current.frame);
    };
    // A drag of the view, with Space held or the middle button: nothing is selected or moved.
    let panning: { pointer: number; x: number; y: number; start: View; scale: number } | null = null;
    // A tool used gives the canvas back to Selection, unless the lock keeps it, as in Excalidraw.
    const used = () => {
      if (!latest.current.locked) latest.current.onTool?.("select");
    };
    // The key of the node under a point of the screen, for the Eraser.
    // A locked thing is passed by: the key is the first under the point that is not locked.
    const keyAt = (event: PointerEvent): string | null => {
      const away = untouchable();
      const stack = typeof document.elementsFromPoint === "function" ? document.elementsFromPoint(event.clientX, event.clientY) : [];
      for (const element of stack.length > 0 ? stack : [event.target as Element]) {
        const key = element.closest?.("[data-key]")?.getAttribute("data-key") ?? null;
        if (key && !away.has(key)) return key;
      }
      return null;
    };
    // The Eraser draws what it will delete faint, as Excalidraw does, until the release.
    const paintErased = (erased: ReadonlySet<string>) => {
      if (!shown.current) return;
      const frame = shown.current.frame;
      paint({ ...frame, nodes: frame.nodes.map((node) => (erased.has(node.key) ? { ...node, opacity: node.opacity * ERASED_OPACITY } : node)) });
    };
    // The line a tool is drawing, over the scene, before the release writes it.
    const paintDrawn = (points: readonly (readonly [number, number])[]) => {
      if (!shown.current) return;
      const frame = shown.current.frame;
      paint({ ...frame, nodes: [...frame.nodes, drawnNode(points)] });
    };
    const down = (event: PointerEvent) => {
      if ((event.button === 0 && (spacing.current || latest.current.tool === "hand")) || event.button === 1) {
        event.preventDefault();
        panning = { pointer: event.pointerId, x: event.clientX, y: event.clientY, start: viewing.current, scale: scaleOf() };
        host.setPointerCapture?.(event.pointerId);
        host.style.cursor = "grabbing";
        return;
      }
      if (event.button !== 0) return;
      // Box and Text put what they make with its middle at the press, then give the canvas back
      // to Selection; Arrow starts a connection on the box pressed, from anywhere inside it.
      const tool = latest.current.tool;
      if (tool === "line" || tool === "draw" || tool === "eraser") {
        // Line and Draw draw from the press; the Eraser deletes what it passes over.
        event.preventDefault();
        const start = toScene(event.clientX, event.clientY);
        const handle = tool === "eraser" ? "erase" : tool;
        const pressedKey = tool === "eraser" ? keyAt(event) : null;
        press = { pointer: event.pointerId, handle, trail: [start], erased: new Set(pressedKey ? [pressedKey] : []), resizing: null, rotating: null, center: null, key: null, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [], moving: null, snapping: null, dragged: false };
        if (pressedKey) paintErased(press.erased ?? new Set());
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      if (tool === "space") {
        // Space draws the band of room it makes from the press; the release makes it.
        event.preventDefault();
        press = { pointer: event.pointerId, handle: "space", resizing: null, rotating: null, center: null, key: null, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [], moving: null, snapping: null, dragged: false };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      if (tool === "box" || tool === "diamond" || tool === "ellipse" || tool === "text" || tool === "frame") {
        // The release makes it: a click its usual size there, a drag the rectangle drawn.
        event.preventDefault();
        press = { pointer: event.pointerId, handle: "create", resizing: null, rotating: null, center: null, key: null, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [], moving: null, snapping: null, dragged: false };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      if (tool === "arrow") {
        event.preventDefault();
        const from = boxAt(toScene(event.clientX, event.clientY));
        if (!from) {
          latest.current.onSay?.("Drag from a box to another box to connect them. A box of a drawing made from a source does not connect.");
          return;
        }
        press = { pointer: event.pointerId, handle: "port", port: null, target: null, resizing: null, rotating: null, center: null, key: from, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [from], moving: null, snapping: null, dragged: false };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      // A handle of the route of the connector selected: an end, a bend, or the handle that adds one.
      const grip = gripOf(event.target as Element);
      const routed = latest.current.handles;
      if (grip && routed) {
        const node = shown.current?.frame.nodes.find((each) => each.key === routed);
        const ends = node && node.points.length >= 2 ? ([node.points[0], node.points.at(-1)] as [readonly [number, number], readonly [number, number]]) : null;
        const session = ends ? (latest.current.onRouteStart?.(routed, grip, view(), ends) ?? null) : null;
        if (!session) return;
        event.preventDefault();
        press = { pointer: event.pointerId, handle: "route", routing: { session, grip }, resizing: null, rotating: null, center: null, key: routed, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [routed], moving: null, snapping: null, dragged: false };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      const port = (event.target as Element).closest("[data-port]")?.getAttribute("data-port");
      const [only] = latest.current.selected;
      const from = latest.current.connectList?.from ?? hovered.current ?? (latest.current.selected.length === 1 && only !== undefined && latest.current.connectables.has(only) ? only : null);
      const side = PORTS.find((each) => each === port) ?? null;
      if (side && from) {
        press = { pointer: event.pointerId, handle: "port", port: side, target: null, resizing: null, rotating: null, center: null, key: from, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys: [from], moving: null, snapping: null, dragged: false };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      const pressed = (event.target as Element).closest("[data-handle]")?.getAttribute("data-handle");
      const handle = pressed === "rotate" ? "rotate" : (HANDLES.find((each) => each === pressed) ?? null);
      if (handle && latest.current.handles) {
        const key = latest.current.handles;
        const node = shown.current?.frame.nodes.find((each) => each.key === key);
        const center = node ? ([node.x + node.width / 2, node.y + node.height / 2] as const) : null;
        press = {
          pointer: event.pointerId,
          handle,
          resizing: null,
          rotating: null,
          center,
          key,
          shift: event.shiftKey,
          x: event.clientX,
          y: event.clientY,
          scale: scaleOf(),
          keys: [key],
          moving: null,
          snapping: null,
          dragged: false,
        };
        host.setPointerCapture?.(event.pointerId);
        return;
      }
      const key = keyAt(event);
      const { selected: now, onPick: pick } = latest.current;
      let keys = now;
      if (key !== null && !now.includes(key)) {
        pick?.(key, view(), event.shiftKey);
        keys = event.shiftKey ? [...now, key] : [key];
      }
      press = { pointer: event.pointerId, handle: null, resizing: null, rotating: null, center: null, key, shift: event.shiftKey, x: event.clientX, y: event.clientY, scale: scaleOf(), keys, moving: null, snapping: null, dragged: false };
      host.setPointerCapture?.(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (panning && event.pointerId === panning.pointer) {
        const { start, x, y, scale } = panning;
        look(panBy(start, -(event.clientX - x) * scale, -(event.clientY - y) * scale));
        return;
      }
      if (!press) {
        hover(event);
        return;
      }
      if (event.pointerId !== press.pointer) return;
      const pixels = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (press.handle === "erase") {
        // The Eraser takes every node the pointer passes over.
        const key = keyAt(event);
        if (!key || press.erased?.has(key)) return;
        press.erased?.add(key);
        press.dragged = true;
        const erased = press.erased ?? new Set<string>();
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => paintErased(erased));
        return;
      }
      if (press.handle === "line" || press.handle === "draw") {
        if (!press.dragged && pixels < DRAG_THRESHOLD_PIXELS) return;
        press.dragged = true;
        dragging.current = true;
        setBusy(true);
        const trail = press.trail ?? [];
        const at = toScene(event.clientX, event.clientY);
        if (press.handle === "line") {
          // A line is its press and the pointer; Shift keeps its angle to steps of 15 degrees.
          const start = trail[0] ?? at;
          trail.splice(1, trail.length, event.shiftKey ? snapAngle(start, at) : at);
        } else {
          // A stroke keeps a point each time the pointer has gone a pixel or more.
          const last = trail.at(-1);
          if (last && Math.hypot(at[0] - last[0], at[1] - last[1]) < press.scale) return;
          trail.push(at);
        }
        const points = [...trail];
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => paintDrawn(points));
        return;
      }
      if (press.handle === "space") {
        if (!press.dragged && pixels < DRAG_THRESHOLD_PIXELS) return;
        press.dragged = true;
        dragging.current = true;
        setBusy(true);
        const band = spaceBand(toScene(press.x, press.y), toScene(event.clientX, event.clientY));
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => {
          drawing.current?.renderer.setMarquee(band.area);
          if (shown.current) paint(shown.current.frame);
        });
        return;
      }
      if (press.handle === "create") {
        // A drag of a tool of boxes or Text draws the rectangle of what it makes, as in
        // Excalidraw; Shift keeps its sides equal.
        if (!press.dragged && pixels < DRAG_THRESHOLD_PIXELS) return;
        press.dragged = true;
        dragging.current = true;
        setBusy(true);
        const area = areaBetween(toScene(press.x, press.y), toScene(event.clientX, event.clientY), event.shiftKey);
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => {
          drawing.current?.renderer.setMarquee(area);
          if (shown.current) paint(shown.current.frame);
        });
        return;
      }
      if (press.key === null) {
        // A drag over the empty canvas draws the rectangle of a selection by area.
        if (press.handle !== null || !latest.current.onPickMany || (!press.dragged && pixels < DRAG_THRESHOLD_PIXELS)) return;
        press.dragged = true;
        dragging.current = true;
        setBusy(true);
        hovered.current = null;
        connecting(null);
        const area = areaBetween(toScene(press.x, press.y), toScene(event.clientX, event.clientY));
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => {
          drawing.current?.renderer.setMarquee(area);
          if (shown.current) paint(shown.current.frame);
        });
        return;
      }
      if (press.handle === "route") {
        // The route follows the pointer; an end over a box joins it, showing the points of its
        // sides where the end can be fixed, as draw.io shows the fixed points of a shape.
        if (!press.routing || (!press.dragged && pixels < DRAG_THRESHOLD_PIXELS)) return;
        press.dragged = true;
        dragging.current = true;
        setBusy(true);
        const at = toScene(event.clientX, event.clientY);
        const { session, grip } = press.routing;
        const over = grip.kind === "end" ? targetAt(at) : null;
        const key = press.key;
        const scale = press.scale;
        const position = shown.current?.position;
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => {
          if (!position) return;
          const previewed = frameAt(new PlanIndex(session.preview(at, over, scale)), position, EDITING);
          connecting(over ? { from: over.key, target: over.key, side: sideNear(over.box, at, SIDE_SNAP_PIXELS * scale) } : null);
          // An end over no box is drawn at the pointer, as a rubber band.
          const loose = grip.kind === "end" && !over;
          paint(loose ? { ...previewed, nodes: previewed.nodes.map((node) => (node.key === key && node.points.length >= 2 ? { ...node, points: grip.end === "to" ? [...node.points.slice(0, -1), at] : [at, ...node.points.slice(1)] } : node)) } : previewed);
        });
        return;
      }
      if (press.handle === "port") {
        // A drag from a port draws its line to the pointer and outlines the box it would join.
        if (!press.dragged && pixels < DRAG_THRESHOLD_PIXELS) return;
        press.dragged = true;
        const to = toScene(event.clientX, event.clientY);
        // The box near the end pulls it, and the middle of a side fixes it there; over no box,
        // and out of the box it comes from, the end shows the copy a drop adds. The line is the
        // connector as it will be drawn.
        const unit = scaleOf();
        const pull = pullAt(joinables(press.key), to, MAGNET_PIXELS * unit, SIDE_SNAP_PIXELS * unit);
        const fromBox = boxOfKey(press.key);
        const ghost = !pull && fromBox && latest.current.onAddConnected && !pullAt([{ key: press.key ?? "", box: fromBox }], to, MAGNET_PIXELS * unit, 0) ? copyAt(fromBox, to, COPY_LEVEL_PIXELS * unit) : null;
        press.target = pull?.key ?? null;
        press.side = pull?.side ?? null;
        press.ghost = ghost;
        const end = pull?.box ?? ghost;
        const around = end ? joinables(press.key).flatMap((each) => (each.key === pull?.key ? [] : [each.box])) : [];
        const route = fromBox && end ? previewRoute(fromBox, end, pull?.side ?? null, around) : null;
        const state = { from: press.key, port: press.port ?? null, to, target: press.target, route, side: press.side, ghost };
        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => {
          connecting(state);
          if (shown.current) paint(shown.current.frame);
        });
        return;
      }
      if (!press.dragged) {
        if (pixels < DRAG_THRESHOLD_PIXELS) return;
        press.dragged = true;
        dragging.current = true;
        setBusy(true);
        connecting(null);
        if (press.handle === "rotate") press.rotating = latest.current.onRotateStart?.(press.key, view()) ?? null;
        else if (press.handle) press.resizing = latest.current.onResizeStart?.(press.key, press.handle, view()) ?? null;
        else {
          press.moving = latest.current.onMoveStart?.(press.keys, view()) ?? null;
          // Alt makes the drag a copy, as in Excalidraw and draw.io: what is selected stays.
          press.copying = event.altKey && Boolean(latest.current.onDuplicateMove);
          press.snapping = press.moving ? snapBoxes(press.moving) : null;
          // The ports of the box under the pointer give way to the move.
          hovered.current = null;
          connecting(null);
        }
      }
      const { moving, resizing, rotating } = press;
      if ((!moving && !resizing && !rotating) || !shown.current) return;
      const delta = deltaOf(press, event.clientX, event.clientY);
      // Shift keeps a move on one axis, the one the pointer went further along.
      const [dx, dy] = moving && event.shiftKey ? alongOneAxis((event.clientX - press.x) * press.scale, (event.clientY - press.y) * press.scale) : [(event.clientX - press.x) * press.scale, (event.clientY - press.y) * press.scale];
      const keep = event.shiftKey;
      const free = event.ctrlKey || event.metaKey;
      const position = shown.current.position;
      const done = press;
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(() => {
        let next: Plan | undefined;
        if (rotating) next = rotating.preview(delta, keep);
        else if (resizing) next = resizing.preview(dx, dy, keep);
        else if (moving) {
          const place = snapped(done, dx, dy, free);
          guiding(place, free);
          next = moving.preview(place.dx, place.dy);
        }
        if (!next) return;
        const previewed = frameAt(new PlanIndex(next), position, EDITING);
        // A copy leaves the originals in place: they are drawn where they are, under the copies.
        const originals = done.copying && shown.current ? shown.current.frame.nodes.filter((node) => done.keys.includes(node.key)).map((node) => ({ ...node, key: `${node.key}${COPY_SUFFIX}` })) : [];
        paint(originals.length > 0 ? { ...previewed, nodes: [...originals, ...previewed.nodes] } : previewed);
      });
    };
    const up = (event: PointerEvent) => {
      if (panning && event.pointerId === panning.pointer) {
        panning = null;
        host.style.cursor = spacing.current ? "grab" : restingCursor(latest.current.tool);
        return;
      }
      if (!press || event.pointerId !== press.pointer) return;
      const done = press;
      press = null;
      dragging.current = false;
      setBusy(false);
      cancelAnimationFrame(frameRequest);
      if (done.handle === "route") {
        connecting(null);
        // The route drawn stays until the edit lands, as a resize stays; nothing asked, it goes back.
        const at = toScene(event.clientX, event.clientY);
        const asked = done.dragged && done.routing ? done.routing.session.commit(at, done.routing.grip.kind === "end" ? targetAt(at) : null, done.scale) : false;
        if (!asked && shown.current) paint(shown.current.frame);
        return;
      }
      if (done.handle === "erase") {
        // The Eraser stays the tool, as in Excalidraw: Escape or another tool ends it.
        const erased = [...(done.erased ?? [])];
        if (erased.length > 0) latest.current.onDelete?.(erased, view());
        else if (shown.current) paint(shown.current.frame);
        return;
      }
      if (done.handle === "line" || done.handle === "draw") {
        const trail = done.trail ?? [];
        if (shown.current) paint(shown.current.frame);
        if (!done.dragged) {
          latest.current.onSay?.(done.handle === "line" ? "Drag from where the line starts to where it ends." : "Drag to draw a line by hand.");
          return;
        }
        const [start] = trail;
        const end = trail.at(-1);
        if (done.handle === "line" && start && end) latest.current.onAddLine?.(view(), start, end);
        // A stroke keeps its turns, within half a pixel of the screen.
        if (done.handle === "draw") latest.current.onAddSketch?.(view(), simplified(trail, done.scale / 2));
        used();
        return;
      }
      if (done.handle === "space") {
        drawing.current?.renderer.setMarquee(null);
        if (shown.current) paint(shown.current.frame);
        if (!done.dragged) {
          latest.current.onSay?.("Space: drag across or down from where room is needed; a drag back takes room away.");
          return;
        }
        const band = spaceBand(toScene(done.x, done.y), toScene(event.clientX, event.clientY));
        if (Math.round(band.delta) !== 0) latest.current.onSpace?.(view(), band.axis, Math.round(band.line), Math.round(band.delta));
        used();
        return;
      }
      if (done.handle === "create" && latest.current.tool === "frame") {
        drawing.current?.renderer.setMarquee(null);
        if (shown.current) paint(shown.current.frame);
        if (!done.dragged) {
          latest.current.onSay?.("Frame: drag around the boxes it holds.");
          return;
        }
        const area = areaBetween(toScene(done.x, done.y), toScene(event.clientX, event.clientY), event.shiftKey);
        latest.current.onAddFrame?.(view(), { x: Math.round(area.x), y: Math.round(area.y), width: Math.max(SMALLEST_MADE, Math.round(area.width)), height: Math.max(SMALLEST_MADE, Math.round(area.height)) });
        used();
        return;
      }
      if (done.handle === "create") {
        const tool = latest.current.tool;
        const shape = shapeOfTool(tool);
        const add = shape ? (center: readonly [number, number], size: readonly [number, number] | null) => latest.current.onAddBox?.(view(), center, size, shape) : tool === "text" ? (center: readonly [number, number], size: readonly [number, number] | null) => latest.current.onAddText?.(view(), center, size) : undefined;
        const end = toScene(event.clientX, event.clientY);
        if (done.dragged) {
          drawing.current?.renderer.setMarquee(null);
          if (shown.current) paint(shown.current.frame);
          const area = areaBetween(toScene(done.x, done.y), end, event.shiftKey);
          const size = [Math.max(SMALLEST_MADE, Math.round(area.width)), Math.max(SMALLEST_MADE, Math.round(area.height))] as const;
          add?.([Math.round(area.x + area.width / 2), Math.round(area.y + area.height / 2)], size);
        } else add?.([Math.round(end[0]), Math.round(end[1])], null);
        used();
        return;
      }
      if (done.handle === "port") {
        connecting(null);
        if (shown.current) paint(shown.current.frame);
        if (done.dragged && done.target && done.key) latest.current.onConnect?.(done.key, done.target, view(), done.side ?? null);
        // Dropped on no box, the connector brings a copy of its box there, connected, as draw.io
        // clones a shape where its arrow is dropped.
        const fromBox = boxOfKey(done.key);
        if (done.dragged && !done.target && done.ghost && done.key && fromBox) latest.current.onAddConnected?.(done.key, portToward(fromBox, done.ghost), view(), [done.ghost.x, done.ghost.y]);
        // A click on a port, with no drag, adds a connected copy on its side, as draw.io's arrows do.
        if (!done.dragged && done.port && done.key && latest.current.tool !== "arrow") latest.current.onAddConnected?.(done.key, done.port, view());
        // The tool Arrow is used once a drag ends, joined or not, as in Excalidraw.
        if (done.dragged && latest.current.tool === "arrow") used();
        return;
      }
      if (done.dragged && done.key === null) {
        drawing.current?.renderer.setMarquee(null);
        const area = areaBetween(toScene(done.x, done.y), toScene(event.clientX, event.clientY));
        const away = untouchable();
        const inside = shown.current ? keysInside(shown.current.frame.nodes, area).filter((key) => !away.has(key)) : [];
        latest.current.onPickMany?.(inside, view(), done.shift);
        if (shown.current) paint(shown.current.frame);
        return;
      }
      if (done.dragged) {
        // The ports of the box selected come back with the end of the drag.
        connecting(null);
        const [dx, dy] = done.moving && event.shiftKey ? alongOneAxis((event.clientX - done.x) * done.scale, (event.clientY - done.y) * done.scale) : [(event.clientX - done.x) * done.scale, (event.clientY - done.y) * done.scale];
        if (done.moving && done.copying) {
          // A copy: the originals stay, and the copies go where the drag let go.
          guiding(null);
          const place = snapped(done, dx, dy, event.ctrlKey || event.metaKey);
          if (shown.current) paint(shown.current.frame);
          if (Math.round(place.dx) !== 0 || Math.round(place.dy) !== 0) latest.current.onDuplicateMove?.(done.keys, view(), [Math.round(place.dx), Math.round(place.dy)]);
          return;
        }
        if (done.rotating) done.rotating.commit(deltaOf(done, event.clientX, event.clientY), event.shiftKey);
        else if (done.resizing) done.resizing.commit(dx, dy, event.shiftKey);
        else if (done.moving) {
          guiding(null);
          const place = snapped(done, dx, dy, event.ctrlKey || event.metaKey);
          done.moving.commit(place.dx, place.dy);
          // A move that changes nothing redraws without its guides.
          if (shown.current) paint(shown.current.frame);
        } else if (shown.current) paint(shown.current.frame);
        return;
      }
      // A click on a handle changes nothing.
      if (done.handle) return;
      const { selected: now, onPick: pick } = latest.current;
      // A click without a drag: the empty canvas lets go; a node already selected is taken out
      // with Shift, or becomes the only one without it.
      if (done.key === null) {
        if (!done.shift) pick?.(null, view(), false);
      } else if (done.keys === now && now.includes(done.key)) {
        pick?.(done.key, view(), done.shift);
      }
    };
    const cancel = () => {
      press = null;
      dragging.current = false;
      setBusy(false);
      drawing.current?.renderer.setMarquee(null);
      cancelAnimationFrame(frameRequest);
      connecting(null);
      guiding(null);
      if (shown.current) paint(shown.current.frame);
    };
    const leave = () => {
      if (press || !hovered.current) return;
      hovered.current = null;
      connecting(null);
      if (shown.current) paint(shown.current.frame);
    };
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", cancel);
    host.addEventListener("pointerleave", leave);
    // The wheel pans; with Ctrl, which a pinch of a trackpad sends too, it zooms under the pointer.
    const wheel = (event: WheelEvent) => {
      if (!shown.current) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size().height : 1;
      if (event.ctrlKey || event.metaKey) {
        look(zoomAt(viewing.current, shown.current.frame.camera, Math.exp(-event.deltaY * unit * 0.01), toScene(event.clientX, event.clientY)));
        return;
      }
      const scale = scaleOf();
      const [dx, dy] = event.shiftKey && event.deltaX === 0 ? [event.deltaY, 0] : [event.deltaX, event.deltaY];
      look(panBy(viewing.current, dx * unit * scale, dy * unit * scale));
    };
    host.addEventListener("wheel", wheel, { passive: false });
    // A double click on a box edits its words in place; on a bend of a connector, removes it.
    const twice = (event: MouseEvent) => {
      const below = typeof document.elementFromPoint === "function" ? document.elementFromPoint(event.clientX, event.clientY) : null;
      const grip = gripOf(event.target as Element) ?? (below ? gripOf(below) : null);
      if (grip?.kind === "bend" && latest.current.handles) {
        latest.current.onBendRemove?.(latest.current.handles, grip.index, view());
        return;
      }
      // The press captured the pointer, so the browser may aim the double click at the stage:
      // the box is the one under the point.
      const under = typeof document.elementFromPoint === "function" ? document.elementFromPoint(event.clientX, event.clientY) : null;
      const key = ((event.target as Element).closest("[data-key]") ?? under?.closest("[data-key]"))?.getAttribute("data-key");
      if (key) {
        latest.current.onTextStart?.(key, view());
        return;
      }
      // On the empty canvas, a double click puts a text there, as in Excalidraw.
      if (!latest.current.onAddText || latest.current.tool !== "select") return;
      const at = toScene(event.clientX, event.clientY);
      latest.current.onAddText(view(), [Math.round(at[0]), Math.round(at[1])]);
    };
    host.addEventListener("dblclick", twice);
    // The right button opens the menu of what is under the pointer, selecting it first when it
    // is not selected, as draw.io and the BPMN modelers do; on the empty canvas, the menu of
    // the canvas.
    const contextMenu = (event: MouseEvent) => {
      if (!shown.current || latest.current.connectList) return;
      event.preventDefault();
      const under = typeof document.elementFromPoint === "function" ? document.elementFromPoint(event.clientX, event.clientY) : null;
      // While only viewing, the menu is the canvas's wherever it opens, and selects nothing.
      const key = latest.current.modes.viewing ? null : (((event.target as Element).closest("[data-key]") ?? under?.closest("[data-key]"))?.getAttribute("data-key") ?? null);
      // A locked thing is not selected: its menu offers only Unlock.
      const isLocked = key !== null && lockedKeys(latest.current.plan, view()).has(key);
      if (key && !isLocked && !latest.current.selected.includes(key)) latest.current.onPick?.(key, view(), false);
      const origin = (host.offsetParent ?? host).getBoundingClientRect();
      setMenuAt({ at: [event.clientX - origin.left, event.clientY - origin.top], key, point: toScene(event.clientX, event.clientY) });
    };
    host.addEventListener("contextmenu", contextMenu);
    // An asset or an entry of the library dragged from the drawer: the canvas takes only the
    // drawer's own drags, as a copy.
    const carriesEntry = (event: DragEvent) => Boolean(latest.current.onDropEntry && event.dataTransfer?.types.includes(LIBRARY_DRAG_TYPE));
    const carriesAsset = (event: DragEvent) => carriesEntry(event) || Boolean(latest.current.onDropAsset && event.dataTransfer?.types.includes(ASSET_DRAG_TYPE));
    const over = (event: DragEvent) => {
      if (!carriesAsset(event) || !event.dataTransfer) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    };
    const dropped = (event: DragEvent) => {
      if (!carriesAsset(event) || !event.dataTransfer) return;
      event.preventDefault();
      if (carriesEntry(event)) latest.current.onDropEntry?.(event.dataTransfer.getData(LIBRARY_DRAG_TYPE), toScene(event.clientX, event.clientY), view());
      else latest.current.onDropAsset?.(event.dataTransfer.getData(ASSET_DRAG_TYPE), toScene(event.clientX, event.clientY), view());
    };
    host.addEventListener("dragover", over);
    host.addEventListener("drop", dropped);
    return () => {
      host.removeEventListener("wheel", wheel);
      host.removeEventListener("dblclick", twice);
      host.removeEventListener("contextmenu", contextMenu);
      host.removeEventListener("dragover", over);
      host.removeEventListener("drop", dropped);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", cancel);
    };
  }, []);

  // The keys of the canvas region: Tab from object to object, the arrows to nudge, Escape to let
  // go, and a second Escape to let Tab leave the canvas (design 10, decision 12).
  useEffect(() => {
    const region = stage.current?.closest<HTMLElement>("main, [data-canvas-region]");
    if (!region) return undefined;
    let leaving = false;
    const view = () => shown.current?.frame.view ?? null;
    const keydown = (event: KeyboardEvent) => {
      const own = event.target === region || stage.current?.contains(event.target as Node);
      // Space held turns a drag into a pan; it does not scroll the page.
      if (event.code === "Space" && own && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        if (!spacing.current) {
          spacing.current = true;
          if (stage.current) stage.current.style.cursor = "grab";
        }
        return;
      }
      // Plus and minus zoom on the middle of the canvas; Shift 1 shows the whole scene, Shift 2 what is selected.
      if (own && !event.ctrlKey && !event.metaKey && !event.altKey && shown.current && !event.defaultPrevented) {
        const camera = shown.current.frame.camera;
        const middle = cameraNow() ?? camera;
        const center: [number, number] = [middle.x + middle.width / 2, middle.y + middle.height / 2];
        let next: View | null = null;
        let said = "";
        if (event.key === "+" || event.key === "=") {
          next = zoomAt(viewing.current, camera, ZOOM_STEP, center);
          said = `Zoom ${zoomLabel(next)}.`;
        } else if (event.key === "-" || event.key === "_") {
          next = zoomAt(viewing.current, camera, 1 / ZOOM_STEP, center);
          said = `Zoom ${zoomLabel(next)}.`;
        } else if (event.shiftKey && event.code === "Digit1") {
          next = FIT;
          said = "Zoom 100%, the whole scene.";
        } else if (event.shiftKey && event.code === "Digit2" && !latest.current.modes.viewing) {
          const now = latest.current.selected;
          const box = boundsOf(shown.current.frame.nodes.filter((node) => now.includes(node.key) && node.points.length === 0));
          if (!box) {
            event.preventDefault();
            latest.current.onSay?.("Select a box to zoom to it.");
            return;
          }
          next = zoomTo(camera, box);
          said = `Zoom ${zoomLabel(next)}, on what is selected.`;
        }
        if (next) {
          event.preventDefault();
          look(next);
          latest.current.onSay?.(said);
          return;
        }
      }
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "g" && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        const now = latest.current.selected;
        if (now.length === 0) return;
        event.preventDefault();
        latest.current.onGroup?.(event.shiftKey, now, view());
        return;
      }
      // Ctrl Shift L locks what is selected, as in Excalidraw, and lets go of it (design 11, decision 3).
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.shiftKey && event.key.toLowerCase() === "l" && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        const now = latest.current.selected;
        if (now.length === 0) return;
        event.preventDefault();
        const locked = lockedKeys(latest.current.plan, view());
        latest.current.onLockKeys?.(now, view(), !now.every((key) => locked.has(key)));
        return;
      }
      // Ctrl A selects every object of the scene on screen.
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "a" && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        event.preventDefault();
        selectAll();
        return;
      }
      // The brackets change the layers, read from the physical key, which Shift does not change.
      if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.code === "BracketLeft" || event.code === "BracketRight") && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        if (latest.current.selected.length === 0 || !latest.current.onLayer) return;
        event.preventDefault();
        const up = event.code === "BracketRight";
        latest.current.onLayer(up ? (event.shiftKey ? "front" : "forward") : event.shiftKey ? "back" : "backward");
        return;
      }
      // Alt with a letter aligns, and with Shift too distributes; read from the physical key,
      // since Option on a Mac changes the character.
      const how = event.altKey && !event.ctrlKey && !event.metaKey ? (event.shiftKey ? DISTRIBUTE_KEYS : ARRANGE_KEYS)[event.code] : undefined;
      if (how && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        const now = latest.current.selected;
        if (now.length === 0) return;
        event.preventDefault();
        const boxes = shown.current.frame.nodes
          .filter((node) => now.includes(node.key) && node.points.length === 0)
          .map((node) => ({ key: node.key, x: node.x, y: node.y, width: node.width, height: node.height }));
        latest.current.onArrange?.(how, boxes, view());
        return;
      }
      const verb = CLIPBOARD_KEYS[event.key.toLowerCase()];
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && verb && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        const now = latest.current.selected;
        if (verb !== "paste" && now.length === 0) return;
        event.preventDefault();
        latest.current.onClipboard?.(verb, now, view());
        return;
      }
      // Ctrl or Cmd with an arrow adds the next box that way, connected from the one box
      // selected, and selects it, so the next press goes on from it, as Excalidraw's flowchart.
      const flow = { ArrowUp: "n", ArrowRight: "e", ArrowDown: "s", ArrowLeft: "w" } as const;
      const toward = flow[event.key as keyof typeof flow];
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && toward && !event.defaultPrevented && shown.current) {
        if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
        const [one, ...more] = latest.current.selected;
        if (one === undefined || more.length > 0 || !latest.current.connectables.has(one) || !latest.current.onAddConnected) return;
        event.preventDefault();
        latest.current.onAddConnected(one, toward, view());
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || !shown.current) return;
      // Only the canvas itself: a button of a banner in the region keeps its own keys.
      if (event.target !== region && !stage.current?.contains(event.target as Node)) return;
      const { selected: now, onPick: pick, onMoveStart: start, onDelete: remove } = latest.current;
      const [only] = now;
      // ? shows every key, as in Excalidraw.
      if (event.key === "?" && latest.current.onKeys) {
        event.preventDefault();
        latest.current.onKeys();
        return;
      }
      // While only viewing, the arrows move the view, as a drag does, and every other key is the
      // page's: Tab leaves the canvas, since there is nothing to select (design 13, decision 3).
      if (latest.current.modes.viewing) {
        const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        const camera = cameraNow();
        if (!way || !camera) return;
        event.preventDefault();
        look(panBy(viewing.current, (way[0] ?? 0) * camera.width * VIEW_STEP, (way[1] ?? 0) * camera.height * VIEW_STEP));
        return;
      }
      // Enter, with Box or Text chosen, puts what the tool makes at the free place nearest the
      // middle: the tools without a pointer.
      const tool = latest.current.tool;
      const shape = shapeOfTool(tool);
      if (event.key === "Enter" && !event.shiftKey && (shape || tool === "text")) {
        event.preventDefault();
        if (shape) latest.current.onAddBox?.(view(), null, null, shape);
        else latest.current.onAddText?.(view(), null);
        if (!latest.current.locked) latest.current.onTool?.("select");
        return;
      }
      // Escape, with a tool chosen, gives the canvas back to Selection and keeps what is selected.
      if (event.key === "Escape" && tool !== "select" && latest.current.onTool) {
        event.preventDefault();
        latest.current.onTool("select");
        return;
      }
      // Enter, with one thing selected, edits its words in place.
      if (event.key === "Enter" && !event.shiftKey && now.length === 1 && only !== undefined) {
        event.preventDefault();
        latest.current.onTextStart?.(only, view());
        return;
      }
      // A, with one box selected that can be connected, opens the list "Connect ... to".
      if (event.key.toLowerCase() === "a" && !event.shiftKey && now.length === 1 && only !== undefined && latest.current.connectables.has(only)) {
        event.preventDefault();
        latest.current.onConnectList?.(only, view());
        return;
      }
      // Q turns the lock on or off, as in Excalidraw.
      if (event.key.toUpperCase() === LOCK_KEY && !event.shiftKey && latest.current.onLock) {
        event.preventDefault();
        latest.current.onLock();
        return;
      }
      // The letters and numbers of the toolbar choose a tool, as in Excalidraw; A with one box
      // selected has opened its list above. Without tools, R adds a box at once.
      const chosen = event.shiftKey ? null : toolOfKey(event.key);
      if (chosen && latest.current.onTool) {
        event.preventDefault();
        latest.current.onTool(chosen);
        return;
      }
      if (chosen === "box" && latest.current.onAddBox) {
        event.preventDefault();
        latest.current.onAddBox(view(), null);
        return;
      }
      if ((event.key === "Delete" || event.key === "Backspace") && now.length > 0) {
        event.preventDefault();
        remove?.(now, view());
        return;
      }
      if (event.key === "Tab") {
        if (leaving) return;
        const away = untouchable();
        const objects = objectsAt(shown.current.index, shown.current.position).map((object) => object.key).filter((key) => !away.has(key));
        if (objects.length === 0) return;
        const last = now.at(-1);
        const at = last === undefined ? -1 : objects.indexOf(last);
        const next = at < 0 ? (event.shiftKey ? objects.length - 1 : 0) : (at + (event.shiftKey ? objects.length - 1 : 1)) % objects.length;
        event.preventDefault();
        pick?.(objects[next] ?? null, view(), false);
        return;
      }
      if (event.key === "Escape") {
        if (now.length > 0) {
          event.preventDefault();
          pick?.(null, view(), false);
        } else leaving = true;
        return;
      }
      const step = event.shiftKey ? NUDGE_FAR : NUDGE;
      const nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
      if (nudge && now.length > 0) {
        event.preventDefault();
        start?.(now, view())?.commit(nudge[0] ?? 0, nudge[1] ?? 0);
      }
    };
    const focusin = () => {
      leaving = false;
    };
    const keyup = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !spacing.current) return;
      spacing.current = false;
      if (stage.current) stage.current.style.cursor = restingCursor(latest.current.tool);
    };
    // Leaving the canvas lets go of Space, whose key up may land elsewhere.
    const blur = () => keyup(new KeyboardEvent("keyup", { code: "Space" }));
    region.addEventListener("keyup", keyup);
    region.addEventListener("focusout", blur);
    region.addEventListener("keydown", keydown);
    region.addEventListener("focusin", focusin);
    return () => {
      region.removeEventListener("keydown", keydown);
      region.removeEventListener("keyup", keyup);
      region.removeEventListener("focusout", blur);
      region.removeEventListener("focusin", focusin);
    };
  }, []);

  // Ctrl F or Cmd F opens Find on the canvas from anywhere but the code, whose text is its own
  // to search; pressed again, it gives the field the focus.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "f" || event.defaultPrevented || !shown.current) return;
      if ((event.target as Element | null)?.closest?.(".studio-code")) return;
      event.preventDefault();
      setFinding((now) => now ?? { query: "", at: -1 });
      stage.current?.parentElement?.querySelector<HTMLInputElement>(".studio-find input")?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // What the minimap draws: the boxes and lines of the frame on screen, apart from a part of a
  // Mermaid view's backdrop and what is not shown.
  const miniThings = useMemo<MiniThing[]>(
    () => (framed ? framed.nodes.filter((node) => !node.backdrop && node.opacity > 0 && (node.points.length > 1 || (node.width > 0 && node.height > 0))).map((node) => ({ key: node.key, x: node.x, y: node.y, width: node.width, height: node.height, points: node.points })) : []),
    [framed],
  );

  // The commands of the menu of the right button, for the node it was opened on or the canvas.
  const viewNow = () => shown.current?.frame.view ?? null;
  const menuNode = menuAt?.key ? shown.current?.frame.nodes.find((each) => each.key === menuAt.key) : undefined;
  const menuKeys = menuAt?.key ? (selected.includes(menuAt.key) ? selected : [menuAt.key]) : [];
  const oneBox = menuKeys.length === 1 && menuNode !== undefined && menuNode.points.length === 0 && connectables.has(menuNode.key);
  const lockedNow = menuAt ? lockedKeys(plan, viewNow()) : NO_KEYS;
  const containersNow = menuAt?.key ? containerKeys(plan, viewNow()) : NO_KEYS;
  const menuItems = modes.viewing
    ? viewingMenu(modes)
    : menuAt?.key && lockedNow.has(menuAt.key)
      ? LOCKED_MENU
      : menuAt?.key
        ? nodeMenu({ count: menuKeys.length, connector: menuNode?.points.length !== 0, connectable: oneBox, group: menuNode?.shape === "frame", container: menuKeys.length === 1 && containersNow.has(menuAt.key), replaceable: menuKeys.length === 1 && canReplace(plan, viewNow(), menuAt.key), exportable: Boolean(onOutward) })
        : canvasMenu(lockedNow.size > 0, onOutward ? modes : null);
  const runMenu = (id: string) => {
    const point = menuAt?.point ?? null;
    const at: readonly [number, number] | null = point ? [Math.round(point[0]), Math.round(point[1])] : null;
    const [first] = menuKeys;
    switch (id) {
      case "cut":
      case "copy":
      case "duplicate":
      case "paste":
        onClipboard?.(id, menuKeys, viewNow());
        return;
      case "delete":
        onDelete?.(menuKeys, viewNow());
        return;
      case "edit":
        if (first) onTextStart?.(first, viewNow());
        return;
      case "connect":
        if (first) onConnectList?.(first, viewNow());
        return;
      case "add-connected":
        if (first) onAddConnected?.(first, "e", viewNow());
        return;
      case "front":
      case "back":
        onLayer?.(id);
        return;
      case "group":
      case "ungroup":
        onGroup?.(id === "ungroup", menuKeys, viewNow());
        return;
      case "select-all":
        selectAll();
        return;
      case "add-box":
        onAddBox?.(viewNow(), at, null);
        return;
      case "add-text":
        onAddText?.(viewNow(), at, null);
        return;
      case "fit":
        showWhole();
        return;
      case "add-lane":
        if (first) onAddLane?.(first, viewNow());
        return;
      case "lock":
        onLockKeys?.(menuKeys, viewNow(), true);
        return;
      case "unlock":
        if (menuAt?.key) onLockKeys?.([menuAt.key], viewNow(), false);
        return;
      case "unlock-all":
        onLockKeys?.([...lockedNow], viewNow(), false);
        return;
      case "keep":
        onKeep?.(menuKeys, viewNow());
        return;
      case "replace":
        if (first) onReplaceStart?.(first, viewNow());
        return;
      case "export":
        onOutward?.("export", menuKeys);
        return;
      case "zen":
      case "view":
        onOutward?.(id, []);
        return;
    }
  };

  return (
    <>
      <div ref={stage} className="studio-stage" />
      {padBox ? (
        <ContextPad
          title={padBox.title}
          canConnect={connectables.has(padBox.key)}
          shape={padShape(padBox.shape)}
          place={{ left: padBox.left, top: padBox.top }}
          onAddConnected={() => onAddConnected?.(padBox.key, "e", viewNow())}
          onConnect={() => onConnectList?.(padBox.key, viewNow())}
          onShape={(shape) => onShape?.(padBox.key, shape, viewNow())}
          onDelete={() => onDelete?.([padBox.key], viewNow())}
          onAddLane={padBox.shape === "frame" ? () => onAddLane?.(padBox.key, viewNow()) : undefined}
          onReplace={onReplaceStart && canReplace(plan, viewNow(), padBox.key) ? () => onReplaceStart(padBox.key, viewNow()) : undefined}
        />
      ) : null}
      {menuAt ? <ContextMenu label={menuAt.key ? `Menu of ${menuNode?.labels[0]?.text ?? menuAt.key}` : "Menu of the canvas"} at={menuAt.at} items={menuItems} onAction={runMenu} onClose={() => setMenuAt(null)} /> : null}
      {framed ? (
        <Corner
          zoom={zoomLabel(viewShown)}
          canZoomIn={viewShown.zoom < ZOOM_MAX}
          canZoomOut={viewShown.zoom > ZOOM_MIN}
          onZoomIn={() => zoomBy(ZOOM_STEP)}
          onZoomOut={() => zoomBy(1 / ZOOM_STEP)}
          onWhole={showWhole}
          history={history}
        />
      ) : null}
      {framed && viewShown !== FIT ? <Minimap camera={framed.camera} shown={viewedCamera(framed.camera, viewShown)} things={miniThings} onCenter={(at) => look(centeredOn(framed.camera, viewing.current, at))} /> : null}
      {finding ? (
        <FindPanel
          query={finding.query}
          onQueryChange={(query) => setFinding({ query, at: -1 })}
          found={found}
          current={finding.at}
          onNext={(back) => goToFound(nextFound(found.length, finding.at, back))}
          onGo={goToFound}
          onClose={closeFind}
        />
      ) : null}
      {connectList ? (
        // The list of A (design 10, decision 17): the boxes to connect to, Enter connects, Escape closes.
        <section
          className="studio-connect"
          aria-label={`Connect ${connectList.title} to`}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            onConnectList?.(null, null);
          }}
        >
          <p className="studio-connect-title">Connect {connectList.title} to</p>
          {connectList.targets.length === 0 ? (
            <p className="studio-connect-empty">No other box of this view shows a thing of the model.</p>
          ) : (
            <MenuList
              label={`Connect ${connectList.title} to`}
              autoFocus
              items={connectList.targets.map((target) => ({ id: target.key, label: target.title }))}
              onAction={(to) => onConnect?.(connectList.from, to, shown.current?.frame.view ?? null)}
            />
          )}
        </section>
      ) : null}
      {textEdit && fieldBox ? <TextField edit={textEdit} box={fieldBox} onEnd={(value) => onTextEnd?.(value)} /> : null}
    </>
  );
}

/** The cursor over the canvas when nothing is pressed: a crosshair while a tool other than Selection is chosen. */
function restingCursor(tool: Tool): string {
  return tool === "select" ? "" : tool === "hand" ? "grab" : tool === "eraser" ? "cell" : "crosshair";
}

/** How faint the Eraser draws what it will delete, as a part of the opacity it had. */
const ERASED_OPACITY = 0.3;

/** The end of the key of an original drawn under its copy while a drag with Alt goes on. */
const COPY_SUFFIX = "\u0000original";

/**
 * A move kept on one axis: the one the pointer went further along, as Shift keeps a move in
 * Excalidraw and draw.io.
 *
 * @example
 * alongOneAxis(40, 6); // [40, 0]
 */
export function alongOneAxis(dx: number, dy: number): [number, number] {
  return Math.abs(dx) >= Math.abs(dy) ? [dx, 0] : [0, dy];
}

/** The line a tool is drawing, as a node of the frame, drawn before the release writes it. */
function drawnNode(points: readonly (readonly [number, number])[]): NodeFrame {
  const xs = points.map((each) => each[0]);
  const ys = points.map((each) => each[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return {
    key: "\u0000drawing",
    shape: "line",
    x,
    y,
    width: Math.max(...xs) - x,
    height: Math.max(...ys) - y,
    points: points.map((each) => [each[0], each[1]] as [number, number]),
    rotate: 0,
    labels: [],
    opacity: 1,
    dimmed: 0,
    focus: false,
    fill: null,
    stroke: null,
    strokeWidth: null,
  };
}

const NONE: readonly string[] = [];
const NO_KEYS: ReadonlySet<string> = new Set();

/**
 * The band of room a drag of the tool Space makes, from the press `start` to `end`, in scene
 * units (design 11, decision 6): the axis the drag goes most along, the line where it starts on
 * that axis, how far it goes, and the band between the two lines, as long as the scene, for the
 * canvas to draw.
 *
 * @example
 * spaceBand([900, 300], [1020, 320]); // { axis: "x", line: 900, delta: 120, area: { x: 900, y: -100000, width: 120, height: 200000 } }
 */
export function spaceBand(start: readonly [number, number], end: readonly [number, number]): { readonly axis: Axis; readonly line: number; readonly delta: number; readonly area: Area } {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const axis: Axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
  const line = axis === "x" ? start[0] : start[1];
  const delta = axis === "x" ? dx : dy;
  const from = Math.min(line, line + delta);
  const area = axis === "x" ? { x: from, y: -SPACE_REACH, width: Math.abs(delta), height: 2 * SPACE_REACH } : { x: -SPACE_REACH, y: from, width: 2 * SPACE_REACH, height: Math.abs(delta) };
  return { axis, line, delta, area };
}

/** How far the band of the tool Space reaches each way across the scene, in its units. */
const SPACE_REACH = 100_000;
const BOTH: HandleKinds = { resize: true, rotate: true };

/**
 * The field of text over a box (design 10, decision 18): an HTML input, so input methods and
 * screen readers work as in any page. Enter ends the edit, unless an input method is composing,
 * when Enter takes its candidate; leaving the field ends it too; Escape leaves the words as
 * they were. Its keys stay its own: Ctrl Z undoes typing in the field, not the document.
 */
/**
 * The width of the field of text in pixels: the box's, or for a text that grows, what its words
 * take at the field's size, measured as `textWidth` of the renderer measures them.
 */
function fieldWidth(box: FieldBox, words: string): number {
  if (!box.grows) return box.width;
  return Math.max(box.width, Math.ceil((words.length * letterWidth(box.font) * box.fontSize) / 0.9) + box.fontSize);
}

/** Where the field of text stands on screen, in pixels, and how its words align. */
interface FieldBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
  readonly rotate: number;
  /** The family of the words, so typing looks as drawn; absent for the theme's text. */
  readonly font?: "hand" | "code";
  readonly align?: "left" | "center" | "right";
  /** True for a box of shape `text`, whose field widens with the words typed, as the text does when they are kept. */
  readonly grows?: boolean;
}

function TextField({
  edit,
  box,
  onEnd,
}: {
  readonly edit: NonNullable<CanvasProps["textEdit"]>;
  readonly box: FieldBox;
  readonly onEnd: (value: string | null) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const ended = useRef(false);
  // A text widens with its words while they are typed, keeping its side or its middle.
  const [width, setWidth] = useState(() => fieldWidth(box, edit.value));
  const shift = box.align === "left" ? 0 : box.align === "right" ? width - box.width : (width - box.width) / 2;
  const end = (value: string | null) => {
    if (ended.current) return;
    ended.current = true;
    onEnd(value);
  };
  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);
  const hint = `studio-text-hint-${edit.key.replace(/[^\w-]/g, "-")}`;
  return (
    <>
      <input
        ref={field}
        className="studio-text-field"
        defaultValue={edit.value}
        aria-label={edit.label}
        aria-describedby={hint}
        spellCheck
        style={{
          left: `${box.left - shift}px`,
          top: `${box.top}px`,
          width: `${width}px`,
          height: `${box.height}px`,
          fontSize: `${box.fontSize}px`,
          ...(box.font ? { fontFamily: `var(--lc-font-family-${box.font === "hand" ? "hand" : "mono"})` } : {}),
          ...(box.align && box.align !== "center" ? { textAlign: box.align } : {}),
          ...(box.rotate ? { transform: `rotate(${box.rotate}deg)` } : {}),
        }}
        onInput={(event) => setWidth(fieldWidth(box, event.currentTarget.value))}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Enter") {
            event.preventDefault();
            end(event.currentTarget.value);
          } else if (event.key === "Escape") {
            event.preventDefault();
            end(null);
          }
        }}
        onBlur={(event) => end(event.currentTarget.value)}
      />
      <span id={hint} className="studio-visually-hidden">
        {edit.hint}
      </span>
    </>
  );
}
