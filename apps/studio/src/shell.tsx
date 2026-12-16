// The shell of the studio (design 10, decision 11; design 2, contracts 3 and 4): the top bar,
// the code, the canvas, the inspector and the storyboard, the regions that are built, each
// behind a window splitter. Each surface has its empty state, which names the next action, its loading
// state after 300 milliseconds, and its error state, which says what failed and what to do.
// The other regions arrive with their build steps, so no control here does nothing.
import type { Plan, Reported } from "@lonely-chart/contracts";
import { Banner, Button, CommandPalette, Keys, ModalDialog, ProblemCount, SaveState, type SaveStatus, Splitter, Tip, ToolButton, ToolDivider, ToolGroup } from "@lonely-chart/design-system";
import { Circle, Code, Diamond, Search, Eraser, Frame, GalleryHorizontal, Hand, Layers, Lock, LockOpen, Minus, MousePointer2, MoveHorizontal, MoveUpRight, Pencil, Shapes, SlidersHorizontal, Square, Type } from "lucide-react";
import type { Handle, HandleKinds } from "@lonely-chart/renderer-svg";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Canvas, type CanvasProps, type ClipboardVerb, type MoveSession, type ResizeSession, type RotateSession } from "./canvas.tsx";
import { type Command, findCommands, remembered } from "./commands.ts";
import { useRegionKeys } from "./regions.ts";
import { ShortcutsDialog } from "./shortcuts-dialog.tsx";
import { type Modes, OUTWARD_KEYS, type Outward } from "./modes.ts";
import { LOCK_KEY, type Tool, TOOLS } from "./tools.ts";

/** What the canvas region shows. */
export type Surface =
  | { readonly kind: "waiting" }
  | { readonly kind: "loading"; readonly path: string }
  | { readonly kind: "no-document" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "document"; readonly plan: Plan | null; readonly parses: boolean };

/** The code region: whether it shows, its width, and the code editor mounted in it. */
export interface CodeRegion {
  readonly open: boolean;
  /** Its width in pixels, between {@link CODE_MIN} and {@link CODE_MAX}. */
  readonly width: number;
  readonly onOpenChange: (open: boolean) => void;
  readonly onWidthChange: (width: number) => void;
  /** The code editor, or what stands in its place in the showroom. */
  readonly panel: ReactNode;
}

/** The inspector's region: whether it shows, its width, and the panel in it. */
export interface InspectorRegion {
  readonly open: boolean;
  /** Its width in pixels, between {@link INSPECTOR_MIN} and {@link INSPECTOR_MAX}. */
  readonly width: number;
  readonly onOpenChange: (open: boolean) => void;
  readonly onWidthChange: (width: number) => void;
  readonly panel: ReactNode;
}

/** The storyboard's region: whether it shows, its height, and the panel in it. */
export interface StoryboardRegion {
  readonly open: boolean;
  /** Its height in pixels, between {@link STORYBOARD_MIN} and {@link STORYBOARD_MAX}. */
  readonly height: number;
  readonly onOpenChange: (open: boolean) => void;
  readonly onHeightChange: (height: number) => void;
  readonly panel: ReactNode;
}

/** The asset drawer: whether it shows over the left of the canvas, and the panel in it. */
export interface DrawerRegion {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly panel: ReactNode;
  /** Start reading the sets before the drawer opens: called when the pointer or the focus reaches its button. */
  readonly onWarm?: () => void;
}

/** The lowest, the first and the highest height of the storyboard, in pixels (design 10, decision 11). */
export const STORYBOARD_MIN = 112;
export const STORYBOARD_HEIGHT = 136;
export const STORYBOARD_MAX = 320;

/** The narrowest, the first and the widest width of the inspector, in pixels (design 10, decision 11). */
export const INSPECTOR_MIN = 240;
export const INSPECTOR_WIDTH = 288;
export const INSPECTOR_MAX = 400;

/** Where the saving stands, and what its controls do. */
export interface SaveRegion {
  readonly status: SaveStatus;
  /** Why the last write failed, said in a banner; Retry is then offered beside the save state. */
  readonly failure?: string | undefined;
  readonly onRetry: () => void;
  /** The file changed on disk while the studio had unsaved text. */
  readonly conflict?:
    | {
        readonly message: string;
        readonly onKeep: () => void;
        /** Absent until a read gives the file's text. */
        readonly onTake?: (() => void) | undefined;
      }
    | undefined;
}

/** The narrowest and widest the code region may be, in pixels. */
export const CODE_MIN = 280;
export const CODE_MAX = 960;

/** Everything the shell shows. */
export interface ShellProps {
  readonly path: string | null;
  readonly diagnostics: readonly Reported[];
  readonly surface: Surface;
  readonly tokens: unknown;
  readonly listHref: string;
  readonly playHref: string | null;
  /** The code region, once a document is open. */
  readonly code?: CodeRegion | undefined;
  readonly save?: SaveRegion | undefined;
  /** Show a problem where it is written, from the dialog Problems. */
  readonly onShowProblem?: ((diagnostic: Reported) => void) | undefined;
  /** What is selected, outlined on the canvas, and what a click on the canvas selects. */
  readonly selection?: SelectionRegion | undefined;
  /** The inspector, once a document is open. */
  readonly inspector?: InspectorRegion | undefined;
  /** The storyboard, once a document is open. */
  readonly storyboard?: StoryboardRegion | undefined;
  /** The asset drawer, once a document is open. */
  readonly drawer?: DrawerRegion | undefined;
  /** The proposals of an agent for the document, a banner under the top bar while there are some. */
  readonly proposals?: ReactNode | undefined;
  /**
   * Drawn over the canvas as the canvas draws them while the pointer and the keys use it: in
   * the showroom, the pad of the box selected and the menu of the right button, placed at a
   * point of the scene.
   */
  readonly overlay?: ReactNode | undefined;
  /** The first steps of a blank canvas, shown over the canvas while the document has no error. */
  readonly firstSteps?: ReactNode | undefined;
  /** The style panel of what is selected, over the left of the canvas while the asset drawer is closed. */
  readonly stylePanel?: ReactNode | undefined;
  /** The main menu, at the top left of the canvas while a document is open. */
  readonly menu?: ReactNode | undefined;
  /** The panel of the layers (design 11, decision 5): whether it is open, and the panel. */
  readonly layers?: LayersRegion | undefined;
  /** The tools of the canvas, in the toolbar over it, once a document is open. */
  readonly tools?: ToolsRegion | undefined;
  /** The scene the canvas shows, chosen in the storyboard; the first scene of the first story by default. */
  readonly scene?: ScenePlace | null | undefined;
  /** The moment of the scene the canvas shows, chosen in the inspector; the end of the scene when absent. */
  readonly moment?: ShownMoment | null | undefined;
  /** The command palette and the dialog of the keys, once a document is open. */
  readonly commands?: CommandsRegion | undefined;
  /** The modes of design 13 and what asks for Export image or changes a mode; absent, the studio only edits. */
  readonly modes?: ModesRegion | undefined;
}

/** The modes of the studio (design 13), and what Export image… and the two modes ask. */
export interface ModesRegion {
  readonly value: Modes;
  /** Asked for Export image… of the things `keys`, or to turn a mode on or off. */
  readonly onOutward: (outward: Outward, keys: readonly string[]) => void;
}

/** A moment of a scene: the time after an action, and the action in words. */
export interface ShownMoment {
  readonly timeMs: number;
  readonly label: string;
}

/** A scene of a story. */
export interface ScenePlace {
  readonly story: string;
  readonly scene: string;
}

/** The selection as the canvas shows it (design 10, decision 10). */
export interface SelectionRegion {
  /** The keys of the nodes to outline. */
  readonly keys: readonly string[];
  /** What a screen reader hears after a selection made on the canvas, or "" for nothing. */
  readonly spoken: string;
  /**
   * Select the node with this key, or nothing with null; `view` is the view on screen, and
   * `additive` adds the node to the selection or takes it out.
   */
  readonly onPick: (key: string | null, view: string | null, additive: boolean) => void;
  /** Select the nodes inside the rectangle of a drag over the empty canvas. */
  readonly onPickMany?: ((keys: readonly string[], view: string | null, additive: boolean) => void) | undefined;
  /** Start moving these nodes, or say why they cannot move and give null. */
  readonly onMoveStart?: ((keys: readonly string[], view: string | null) => MoveSession | null) | undefined;
  /** The key of the box whose handles are drawn, or null for none. */
  readonly handles?: string | null | undefined;
  /** Start resizing a box from a handle, or say why it cannot be resized and give null. */
  readonly onResizeStart?: ((key: string, handle: Handle, view: string | null) => ResizeSession | null) | undefined;
  /** Which handles of that box are drawn. */
  readonly handleKinds?: HandleKinds | undefined;
  /** Start changing the route of a connector from one of its handles, or say why it cannot change and give null. */
  readonly onRouteStart?: CanvasProps["onRouteStart"] | undefined;
  /** Remove a bend of a connector, given a double click on it. */
  readonly onBendRemove?: CanvasProps["onBendRemove"] | undefined;
  /** Start turning a box from its round handle, or say why it cannot be turned and give null. */
  readonly onRotateStart?: ((key: string, view: string | null) => RotateSession | null) | undefined;
  /** Delete these nodes, or say why they cannot be deleted. */
  readonly onDelete?: ((keys: readonly string[], view: string | null) => void) | undefined;
  /** The boxes that can be connected, the list of A, and what connects. */
  readonly connectables?: ReadonlySet<string> | undefined;
  readonly connectList?: CanvasProps["connectList"] | undefined;
  readonly onConnect?: ((from: string, to: string, view: string | null) => void) | undefined;
  readonly onConnectList?: ((from: string | null, view: string | null) => void) | undefined;
  /** The text edited in place, and what starts and ends the edit. */
  readonly textEdit?: CanvasProps["textEdit"] | undefined;
  readonly onTextStart?: ((key: string, view: string | null) => void) | undefined;
  readonly onTextEnd?: ((value: string | null) => void) | undefined;
  /** How the canvas looks at the scene when it opens, and where a key of the view says what it did. */
  readonly initialView?: CanvasProps["initialView"] | undefined;
  readonly onSay?: CanvasProps["onSay"] | undefined;
  /** Align or distribute the boxes selected, or say why not. */
  readonly onArrange?: CanvasProps["onArrange"] | undefined;
  readonly onLayer?: CanvasProps["onLayer"] | undefined;
  readonly onAddConnected?: CanvasProps["onAddConnected"] | undefined;
  readonly onShape?: CanvasProps["onShape"] | undefined;
  /** Group or ungroup, or say why not. */
  readonly onGroup?: ((ungroup: boolean, keys: readonly string[], view: string | null) => void) | undefined;
  /** Copy, cut, paste or duplicate, or say why not. */
  readonly onClipboard?: ((verb: ClipboardVerb, keys: readonly string[], view: string | null) => void) | undefined;
  /** Place an asset dragged from the drawer at a point of the scene. */
  readonly onDropAsset?: CanvasProps["onDropAsset"] | undefined;
  /** Add a box to the view on screen, from the tools Rectangle, Diamond and Ellipse. */
  readonly onAddBox?: CanvasProps["onAddBox"] | undefined;
  /** Add a straight line, from the tool Line. */
  readonly onAddLine?: CanvasProps["onAddLine"] | undefined;
  /** Add a line drawn by hand, from the tool Draw. */
  readonly onAddSketch?: CanvasProps["onAddSketch"] | undefined;
  /** Copy what is selected to where a drag with Alt lets go. */
  readonly onDuplicateMove?: CanvasProps["onDuplicateMove"] | undefined;
  /** Add a text to the view on screen, from the tool Text or a double click on the empty canvas. */
  readonly onAddText?: CanvasProps["onAddText"] | undefined;
  /** Undo and redo, the buttons at the lower left of the canvas. */
  readonly history?: CanvasProps["history"] | undefined;
  /** Filled with what the canvas does for the command palette. */
  readonly control?: CanvasProps["control"] | undefined;
  /** Show the keys, asked by `?` on the canvas. */
  readonly onKeys?: CanvasProps["onKeys"] | undefined;
  /** Draw a container, from the tool Frame. */
  readonly onAddFrame?: CanvasProps["onAddFrame"] | undefined;
  /** Add a lane under a container, from its pad and its menu. */
  readonly onAddLane?: CanvasProps["onAddLane"] | undefined;
  /** Make room, from the tool Space. */
  readonly onSpace?: CanvasProps["onSpace"] | undefined;
  /** Lock or unlock, by Ctrl Shift L and the menus. */
  readonly onLockKeys?: CanvasProps["onLockKeys"] | undefined;
  /** What the panel of the layers hides on the canvas. */
  readonly hidden?: CanvasProps["hidden"] | undefined;
  /** Place an entry of the library dragged from the drawer at a point of the scene. */
  readonly onDropEntry?: CanvasProps["onDropEntry"] | undefined;
  /** Keep boxes in the library, from the menu. */
  readonly onKeep?: CanvasProps["onKeep"] | undefined;
  /** Open the drawer to replace the drawing of a box, from its pad and its menu. */
  readonly onReplaceStart?: CanvasProps["onReplaceStart"] | undefined;
}

/** The panel of the layers: whether it is open, how to open or close it, and the panel itself. */
export interface LayersRegion {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly panel: ReactNode;
}

/** The command palette and the dialog of the keys: the commands, and whether each is open. */
export interface CommandsRegion {
  /** Every command, each with why it cannot apply now when it cannot. */
  readonly list: readonly Command[];
  readonly paletteOpen: boolean;
  readonly onPaletteOpenChange: (open: boolean) => void;
  readonly keysOpen: boolean;
  readonly onKeysOpenChange: (open: boolean) => void;
}

/** The tools of the canvas: the one in use, and how to choose another. */
export interface ToolsRegion {
  readonly tool: Tool;
  readonly onTool: (tool: Tool) => void;
  /** Whether the tool in use stays after it is used, as Excalidraw's lock keeps it. */
  readonly locked?: boolean;
  /** Turn the lock on or off. */
  readonly onLock?: (() => void) | undefined;
}

const TOOL_ICONS: Readonly<Record<Tool, typeof Square>> = {
  hand: Hand,
  select: MousePointer2,
  box: Square,
  diamond: Diamond,
  ellipse: Circle,
  arrow: MoveUpRight,
  line: Minus,
  draw: Pencil,
  text: Type,
  frame: Frame,
  eraser: Eraser,
  space: MoveHorizontal,
};

/** The first error of a list of diagnostics, as "line 12: …", ending with the message's period. */
function firstError(diagnostics: readonly Reported[]): string | null {
  const error = diagnostics.find((diagnostic) => diagnostic.severity === "error");
  return error ? `line ${error.start.line}: ${error.message}` : null;
}

/**
 * The place the canvas shows: the scene chosen, while the plan still has it, otherwise the
 * first scene of the first story; named by the story's title and the scene's, or by the
 * scene's alone when the story has none.
 *
 * @example
 * placeOf(plan, { story: "main", scene: "two-hosts" }); // { story: "main", scene: "two-hosts", label: "Two hosts" }
 */
export function placeOf(plan: Plan, chosen: ScenePlace | null = null): { story: string; scene: string; label: string } | null {
  const wanted = chosen ? plan.stories.find((each) => each.id === chosen.story) : undefined;
  const story = wanted?.scenes.some((each) => each.id === chosen?.scene) ? wanted : plan.stories[0];
  const scene = story?.scenes.find((each) => each.id === chosen?.scene) ?? story?.scenes[0];
  if (!story || !scene) return null;
  const sceneTitle = scene.title ?? scene.id;
  return { story: story.id, scene: scene.id, label: story.title ? `${story.title}, ${sceneTitle}` : sceneTitle };
}

/** A message in the middle of the canvas, with what to do. */
function Message({ role, title, children }: { readonly role: "status" | "alert"; readonly title: string; readonly children?: ReactNode }) {
  return (
    <div className="studio-message" role={role}>
      <p className="studio-message-title">{title}</p>
      {children}
    </div>
  );
}

/** The canvas region in each of its states. */
function CanvasSurface({
  surface,
  diagnostics,
  tokens,
  listHref,
  hasCode,
  selection,
  scene,
  moment,
  tools,
  modes,
}: Pick<ShellProps, "surface" | "diagnostics" | "tokens" | "listHref" | "selection" | "scene" | "moment" | "tools" | "modes"> & { readonly hasCode: boolean }) {
  const where = hasCode ? "in the code" : "in your editor";
  const back = (
    <a className="studio-link" href={listHref}>
      Choose a document
    </a>
  );
  switch (surface.kind) {
    case "waiting":
      return null;
    case "loading":
      return <Message role="status" title={`Opening ${surface.path}…`} />;
    case "no-document":
      return (
        <Message role="status" title="No document is open.">
          <p>Choose one on the home page, or start a story there.</p>
          {back}
        </Message>
      );
    case "failed":
      return (
        <Message role="alert" title="The document could not be opened.">
          <p>{surface.message}</p>
          {back}
        </Message>
      );
    case "document": {
      if (!surface.plan) {
        return (
          <Message role="alert" title="The document does not compile yet.">
            <p>
              {firstError(diagnostics) ?? "It has an error."} Correct it {where}; the studio {hasCode ? "saves it" : "follows the file"}.
            </p>
          </Message>
        );
      }
      const place = placeOf(surface.plan, scene ?? null);
      if (!place) {
        return (
          <Message role="status" title="This document has no scene to show yet.">
            <p>
              Add a story with a scene {where}; the studio {hasCode ? "saves it" : "follows the file"}.
            </p>
          </Message>
        );
      }
      return (
        <Canvas
          plan={surface.plan}
          story={place.story}
          scene={place.scene}
          timeMs={moment?.timeMs ?? null}
          tokens={tokens}
          label={`The canvas: ${place.label}, ${moment ? `after ${moment.label}` : "at the end of the scene"}`}
          {...(selection ? { selected: selection.keys, onPick: selection.onPick } : {})}
          {...(selection?.onPickMany ? { onPickMany: selection.onPickMany } : {})}
          {...(selection?.onMoveStart ? { onMoveStart: selection.onMoveStart } : {})}
          {...(selection?.handles ? { handles: selection.handles } : {})}
          {...(selection?.onResizeStart ? { onResizeStart: selection.onResizeStart } : {})}
          {...(selection?.onRouteStart ? { onRouteStart: selection.onRouteStart } : {})}
          {...(selection?.onBendRemove ? { onBendRemove: selection.onBendRemove } : {})}
          {...(selection?.handleKinds ? { handleKinds: selection.handleKinds } : {})}
          {...(selection?.onRotateStart ? { onRotateStart: selection.onRotateStart } : {})}
          {...(selection?.onDelete ? { onDelete: selection.onDelete } : {})}
          {...(selection?.onClipboard ? { onClipboard: selection.onClipboard } : {})}
          {...(selection?.onGroup ? { onGroup: selection.onGroup } : {})}
          {...(selection?.onArrange ? { onArrange: selection.onArrange } : {})}
          {...(selection?.onLayer ? { onLayer: selection.onLayer } : {})}
          {...(selection?.onAddConnected ? { onAddConnected: selection.onAddConnected } : {})}
          {...(selection?.onShape ? { onShape: selection.onShape } : {})}
          {...(selection?.initialView ? { initialView: selection.initialView } : {})}
          {...(selection?.onSay ? { onSay: selection.onSay } : {})}
          {...(selection?.connectables ? { connectables: selection.connectables } : {})}
          {...(selection?.connectList !== undefined ? { connectList: selection.connectList } : {})}
          {...(selection?.onConnect ? { onConnect: selection.onConnect } : {})}
          {...(selection?.onConnectList ? { onConnectList: selection.onConnectList } : {})}
          {...(selection?.textEdit !== undefined ? { textEdit: selection.textEdit } : {})}
          {...(selection?.onTextStart ? { onTextStart: selection.onTextStart } : {})}
          {...(selection?.onTextEnd ? { onTextEnd: selection.onTextEnd } : {})}
          {...(selection?.onDropAsset ? { onDropAsset: selection.onDropAsset } : {})}
          {...(selection?.history ? { history: selection.history } : {})}
          {...(selection?.control ? { control: selection.control } : {})}
          {...(selection?.onKeys ? { onKeys: selection.onKeys } : {})}
          {...(selection?.onAddBox ? { onAddBox: selection.onAddBox } : {})}
          {...(selection?.onAddText ? { onAddText: selection.onAddText } : {})}
          {...(tools ? { tool: tools.tool, onTool: tools.onTool, locked: tools.locked ?? false } : {})}
          {...(tools?.onLock ? { onLock: tools.onLock } : {})}
          {...(selection?.onAddLine ? { onAddLine: selection.onAddLine } : {})}
          {...(selection?.onAddSketch ? { onAddSketch: selection.onAddSketch } : {})}
          {...(selection?.onDuplicateMove ? { onDuplicateMove: selection.onDuplicateMove } : {})}
          {...(selection?.onAddFrame ? { onAddFrame: selection.onAddFrame } : {})}
          {...(selection?.onAddLane ? { onAddLane: selection.onAddLane } : {})}
          {...(selection?.onSpace ? { onSpace: selection.onSpace } : {})}
          {...(selection?.onLockKeys ? { onLockKeys: selection.onLockKeys } : {})}
          {...(selection?.hidden ? { hidden: selection.hidden } : {})}
          {...(selection?.onDropEntry ? { onDropEntry: selection.onDropEntry } : {})}
          {...(selection?.onKeep ? { onKeep: selection.onKeep } : {})}
          {...(selection?.onReplaceStart ? { onReplaceStart: selection.onReplaceStart } : {})}
          {...(modes ? { modes: modes.value, onOutward: modes.onOutward } : {})}
        />
      );
    }
  }
}

/**
 * The shell: the top bar with the place, the save state, the problems, Code and Play, then the
 * code and the canvas. F6 and Shift F6 move between them.
 */
export function Shell({ path, diagnostics, surface, tokens, listHref, playHref, code, save, onShowProblem, selection, inspector, storyboard, drawer, firstSteps, stylePanel, menu, layers, proposals, tools, scene, moment, overlay, commands, modes }: ShellProps) {
  const top = useRef<HTMLElement>(null);
  const codeRegion = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLElement>(null);
  const inspectorRegion = useRef<HTMLElement>(null);
  const storyboardRegion = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const [regions] = useState(() => [top, codeRegion, canvas, inspectorRegion, storyboardRegion]);
  useRegionKeys(regions);
  // The width goes through a variable set from script, as the page's policy allows no inline
  // style in its markup.
  useLayoutEffect(() => {
    body.current?.style.setProperty("--studio-code-width", `${code?.width ?? CODE_MIN}px`);
    body.current?.style.setProperty("--studio-inspector-width", `${inspector?.width ?? INSPECTOR_WIDTH}px`);
    shell.current?.style.setProperty("--studio-storyboard-height", `${storyboard?.height ?? STORYBOARD_HEIGHT}px`);
  }, [code?.width, inspector?.width, storyboard?.height]);
  // When the drawer closes with the focus inside it, the focus goes back to its button.
  const drawerWasOpen = useRef(false);
  useEffect(() => {
    const was = drawerWasOpen.current;
    drawerWasOpen.current = Boolean(drawer?.open);
    if (!was || drawer?.open) return;
    const focused = document.activeElement;
    if (focused === null || focused === document.body || !focused.isConnected) canvas.current?.querySelector<HTMLElement>("[data-drawer-toggle] button, button[data-drawer-toggle]")?.focus();
  }, [drawer?.open]);
  const [problemsOpen, setProblemsOpen] = useState(false);
  // The words of the palette and the commands run last, kept while the page is open.
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<readonly string[]>([]);
  const found = commands ? findCommands(commands.list, query, recent) : [];
  const openPalette = commands?.onPaletteOpenChange;
  // Ctrl K or Cmd K opens the palette from anywhere, the code included (design 10, decision 12).
  useEffect(() => {
    if (!openPalette) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "k" || event.defaultPrevented) return;
      event.preventDefault();
      setQuery("");
      openPalette(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openPalette]);
  const plan = surface.kind === "document" ? surface.plan : null;
  const place = plan ? placeOf(plan, scene ?? null) : null;
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error").length;
  const warnings = diagnostics.filter((diagnostic) => diagnostic.severity === "warning").length;
  const showsDocument = surface.kind === "document";
  // Design 13: without panels, the top bar and every panel step aside and the tools stay; only
  // viewing, the panels and the tools step aside, and the canvas gets only what moves the view.
  const zen = modes?.value.zen ?? false;
  const viewing = modes?.value.viewing ?? false;
  const bare = zen || viewing;
  // A change of mode hides what had the focus, a tool, a field of a panel or the button that
  // left the mode: the canvas takes it, so the next key still has somewhere to go.
  const bareBefore = useRef({ zen, viewing });
  useEffect(() => {
    const before = bareBefore.current;
    if (before.zen === zen && before.viewing === viewing) return;
    bareBefore.current = { zen, viewing };
    const focused = document.activeElement;
    if (focused === null || focused === document.body || !focused.isConnected || focused.closest("[hidden]")) canvas.current?.focus();
  }, [zen, viewing]);
  const shownSelection: SelectionRegion | undefined =
    viewing && selection
      ? {
          keys: [],
          spoken: selection.spoken,
          onPick: () => {},
          ...(selection.initialView ? { initialView: selection.initialView } : {}),
          ...(selection.onSay ? { onSay: selection.onSay } : {}),
          ...(selection.control ? { control: selection.control } : {}),
          ...(selection.onKeys ? { onKeys: selection.onKeys } : {}),
          ...(selection.hidden ? { hidden: selection.hidden } : {}),
        }
      : selection;
  const shownTools: ToolsRegion | undefined = viewing && tools ? { tool: "hand", onTool: () => {} } : tools;
  return (
    <div ref={shell} className="studio-shell">
      <header ref={top} className="studio-top" tabIndex={-1} aria-label="Top bar" hidden={zen}>
        <nav className="studio-place" aria-label="Where you are">
          <a className="studio-link" href={listHref}>
            All documents
          </a>
          {path ? <span className="studio-crumb">{plan?.document.title ?? path}</span> : null}
          {place ? <span className="studio-crumb studio-muted">{place.label}</span> : null}
        </nav>
        {/* Retry is offered only after a failed write: in a conflict it would write nothing. */}
        {showsDocument && save ? <SaveState status={save.status} {...(save.failure ? { onRetry: save.onRetry } : {})} /> : null}
        {showsDocument ? <ProblemCount errors={errors} warnings={warnings} onPress={() => setProblemsOpen(true)} /> : null}
        {showsDocument && commands ? (
          <Tip label="Search or run a command" keys={["Mod", "K"]}>
            <Button
              variant="secondary"
              aria-label="Search or run a command"
              onPress={() => {
                setQuery("");
                commands.onPaletteOpenChange(true);
              }}
            >
              <Search aria-hidden="true" className="ds-icon" />
              Search
              <Keys keys={["Mod", "K"]} />
            </Button>
          </Tip>
        ) : null}
        {showsDocument && code && !viewing ? <ToolButton label="Code" icon={Code} isSelected={code.open} onChange={code.onOpenChange} /> : null}
        {showsDocument && inspector && !viewing ? <ToolButton label="Inspector" icon={SlidersHorizontal} isSelected={inspector.open} onChange={inspector.onOpenChange} /> : null}
        {showsDocument && storyboard && !viewing ? <ToolButton label="Storyboard" icon={GalleryHorizontal} isSelected={storyboard.open} onChange={storyboard.onOpenChange} /> : null}
        {showsDocument && layers && !viewing ? <ToolButton label="Layers" icon={Layers} isSelected={layers.open} onChange={layers.onOpenChange} /> : null}
        {/* Play opens the file as serve compiles it, so it is offered only when that compiles. */}
        {showsDocument && playHref && plan && errors === 0 ? (
          <Button variant="primary" onPress={() => window.location.assign(playHref)}>
            Play
          </Button>
        ) : null}
      </header>
      {save?.conflict ? (
        <Banner tone="warning">
          {save.conflict.message} Nothing is written until you choose.{" "}
          <Button variant="secondary" onPress={save.conflict.onKeep}>
            Keep my version
          </Button>{" "}
          {save.conflict.onTake ? (
            <Button variant="secondary" onPress={save.conflict.onTake}>
              Take the file's version
            </Button>
          ) : null}
        </Banner>
      ) : save?.failure ? (
        <Banner tone="danger">Not saved: {save.failure} Press Retry in the top bar, or go on editing: the next edit tries again.</Banner>
      ) : null}
      {surface.kind === "document" && !surface.parses && surface.plan ? (
        <Banner tone="warning">The text does not parse at {firstError(diagnostics) ?? "a line."} The canvas shows the last plan that compiled.</Banner>
      ) : null}
      {showsDocument && !viewing ? proposals : null}
      <div ref={body} className="studio-body">
        {showsDocument && code ? (
          <>
            <section ref={codeRegion} id="studio-code" className="studio-code" tabIndex={-1} aria-label="Code" hidden={!code.open || bare}>
              {code.panel}
            </section>
            {bare ? null : (
            <Splitter
              label="Resize the code"
              orientation="vertical"
              pane="start"
              value={code.width}
              min={CODE_MIN}
              max={CODE_MAX}
              folded={!code.open}
              controls="studio-code"
              onChange={code.onWidthChange}
              onFoldChange={(folded) => code.onOpenChange(!folded)}
            />
            )}
          </>
        ) : null}
        <main ref={canvas} className="studio-canvas" tabIndex={-1} aria-label="Canvas">
          <CanvasSurface surface={surface} diagnostics={diagnostics} tokens={tokens} listHref={listHref} hasCode={Boolean(code)} selection={shownSelection} scene={scene} moment={moment} tools={shownTools} modes={modes} />
          {overlay}
          {/* The tools float over the top of the canvas, as in Excalidraw, once a scene is on
              screen: a tool needs a canvas to work on. Choosing one gives the canvas the focus,
              so its keys, Enter and Escape, answer at once. */}
          {showsDocument && place && !viewing && (tools || drawer) ? (
            <ToolGroup className="studio-tools" label="Tools">
              {tools?.onLock ? (
                <>
                  <ToolButton
                    label="Keep the tool in use"
                    keys={[LOCK_KEY]}
                    icon={tools.locked ? Lock : LockOpen}
                    isSelected={tools.locked ?? false}
                    onChange={() => {
                      tools.onLock?.();
                      canvas.current?.focus();
                    }}
                  />
                  <ToolDivider />
                </>
              ) : null}
              {tools
                ? TOOLS.map((offer) => (
                    <ToolButton
                      key={offer.tool}
                      label={offer.label}
                      keys={offer.keys.slice(0, 1)}
                      icon={TOOL_ICONS[offer.tool]}
                      isSelected={tools.tool === offer.tool}
                      onChange={() => {
                        tools.onTool(offer.tool);
                        canvas.current?.focus();
                      }}
                    />
                  ))
                : null}
              {tools && drawer ? <ToolDivider /> : null}
              {drawer ? (
                <span data-drawer-toggle="" onPointerEnter={drawer.onWarm} onFocus={drawer.onWarm}>
                  <ToolButton label="Assets" icon={Shapes} isSelected={drawer.open} onChange={drawer.onOpenChange} aria-controls="studio-drawer" />
                </span>
              ) : null}
            </ToolGroup>
          ) : null}
          {showsDocument && !viewing && drawer?.open ? drawer.panel : null}
          {showsDocument && menu ? <div className="studio-menu-place">{menu}</div> : null}
          {showsDocument && !bare && !drawer?.open ? stylePanel : null}
          {showsDocument && !bare && layers?.open ? layers.panel : null}
          {/* The steps say what to do next, which an error must be corrected before. */}
          {showsDocument && !bare && place && errors === 0 ? firstSteps : null}
          {/* The way back, at the foot of the canvas, as Excalidraw's way out of its modes. */}
          {showsDocument && modes && bare ? (
            <div className="studio-mode-exit">
              {viewing ? (
                <Button variant="secondary" onPress={() => modes.onOutward("view", [])}>
                  Edit again
                  <Keys keys={OUTWARD_KEYS.view} />
                </Button>
              ) : null}
              {zen ? (
                <Button variant="secondary" onPress={() => modes.onOutward("zen", [])}>
                  Show the panels
                  <Keys keys={OUTWARD_KEYS.zen} />
                </Button>
              ) : null}
            </div>
          ) : null}
          {selection ? (
            <p className="studio-announce" aria-live="polite">
              {selection.spoken}
            </p>
          ) : null}
        </main>
        {showsDocument && inspector ? (
          <>
            {bare ? null : (
            <Splitter
              label="Resize the inspector"
              orientation="vertical"
              pane="end"
              value={inspector.width}
              min={INSPECTOR_MIN}
              max={INSPECTOR_MAX}
              folded={!inspector.open}
              controls="studio-inspector"
              onChange={inspector.onWidthChange}
              onFoldChange={(folded) => inspector.onOpenChange(!folded)}
            />
            )}
            <aside ref={inspectorRegion} id="studio-inspector" className="studio-inspector" tabIndex={-1} aria-label="Inspector" hidden={!inspector.open || bare}>
              {inspector.panel}
            </aside>
          </>
        ) : null}
      </div>
      {showsDocument && storyboard ? (
        <>
          {bare ? null : (
          <Splitter
            label="Resize the storyboard"
            orientation="horizontal"
            pane="end"
            value={storyboard.height}
            min={STORYBOARD_MIN}
            max={STORYBOARD_MAX}
            folded={!storyboard.open}
            controls="studio-storyboard"
            onChange={storyboard.onHeightChange}
            onFoldChange={(folded) => storyboard.onOpenChange(!folded)}
          />
          )}
          <section ref={storyboardRegion} id="studio-storyboard" className="studio-storyboard" tabIndex={-1} aria-label="Storyboard" hidden={!storyboard.open || bare}>
            {storyboard.panel}
          </section>
        </>
      ) : null}
      {commands ? (
        <>
          <CommandPalette
            isOpen={commands.paletteOpen}
            onOpenChange={commands.onPaletteOpenChange}
            query={query}
            onQueryChange={setQuery}
            items={found.map(({ command, reason }) => ({ id: command.id, label: command.label, group: command.group, keys: command.keys, reason }))}
            onRun={(id) => {
              const command = commands.list.find((each) => each.id === id);
              if (!command || command.unavailable) return;
              setRecent((now) => remembered(now, id));
              // After the palette has closed and given the focus back, so that a command that
              // moves the focus, as Find does, keeps it.
              window.setTimeout(command.run, 0);
            }}
          />
          <ShortcutsDialog isOpen={commands.keysOpen} onOpenChange={commands.onKeysOpenChange} />
        </>
      ) : null}
      <ModalDialog
        isOpen={problemsOpen}
        onOpenChange={setProblemsOpen}
        title="Problems"
        actions={
          <Button variant="secondary" onPress={() => setProblemsOpen(false)}>
            Close
          </Button>
        }
      >
        {diagnostics.length === 0 ? (
          <p>No problems: the document compiles without a warning.</p>
        ) : (
          <ul className="studio-problems">
            {diagnostics.map((diagnostic, at) => (
              <li key={`${diagnostic.code}-${at}`}>
                <span className="studio-muted">
                  {diagnostic.severity} {diagnostic.code}, line {diagnostic.start.line}, column {diagnostic.start.column}
                </span>
                <span>{diagnostic.message}</span>
                {onShowProblem && !viewing ? (
                  <Button
                    variant="quiet"
                    onPress={() => {
                      setProblemsOpen(false);
                      onShowProblem(diagnostic);
                    }}
                  >
                    Show in the code
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </ModalDialog>
    </div>
  );
}
