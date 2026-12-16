// The studio's state: the document read through `serve`, opened in the editor's core over the
// compiler's worker, edited in the code editor, written back 1 second after the last edit, and
// followed on disk every 1.5 seconds (design 10, decisions 4, 5 and 7). A change on disk is
// taken in while nothing is unsaved; when both changed, the person chooses whose text to keep.
// What is selected is kept by the editor's core as paths: the cursor of the code selects the
// thing it is in, a click on the canvas selects a node and shows its text in the code, and the
// canvas outlines whatever is selected (design 2, decision 6).
import type { AssetImports, Described, OfferedAsset, OfferedDrawing, OfferedSet, Operation, Plan, Reported } from "@lonely-chart/contracts";
import { Banner, type SaveStatus } from "@lonely-chart/design-system";
import { type CompilerSession, type Editor, createEditor } from "@lonely-chart/editor";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type StudioAddress, listAddress, playAddress } from "./address.ts";
import type { CodeController } from "./code.ts";
import { CodePanel } from "./code-panel.tsx";
import { POLL_MS, readDocument, saveDocument } from "./disk.ts";
import { Proposals, useProposals } from "./proposals-panel.tsx";
import { type Handle, type HandleKinds, themeFromTokens } from "@lonely-chart/renderer-svg";

import type { CanvasControl, ClipboardVerb, MoveSession, ResizeSession, RotateSession, RouteSession } from "./canvas.tsx";
import { studioCommands } from "./commands.ts";
import { movables, moveOperations, movedPlan, placedByMove } from "./move.ts";
import { LayersPanel } from "./layers-panel.tsx";
import { type Area, type Axis, containerKeys, droppedIn, layersOf, lockedKeys, frameAddition, laneAddition, lockOperations, spaceOperations, spaceWords, type Structured } from "./structure.ts";
import { appearanceAt, appearanceSize, keyOf, type Side as RuntimeSide, sceneTitle } from "@lonely-chart/visual-runtime";
import { type Clip, PASTE_OFFSET, copyables, itemText, pasteOperations, spokenClip } from "./clipboard.ts";
import { usedColors } from "./colors.ts";
import { connectedCopy, type Side, spokenCopy } from "./pad.ts";
import { type Arrangement, arrange, type Placed, spokenArrangement } from "./align.ts";
import { connectable, connection, spokenConnection, targetsOf } from "./connect.ts";
import { type EditableText, editableText, grownText, spokenText, textOperations } from "./text.ts";
import { deletion, spokenDeletion } from "./delete.ts";
import { grouping, mentionsOf, spellingOf, ungroupOperations, ungroupable } from "./group.ts";
import { resizable, resizeOperations, resized, resizedPlan, writesAt } from "./resize.ts";
import { rotatable, rotateOperations, rotatedPlan, turned } from "./rotate.ts";
import { type Grip, routable, routeChange, routedPlan, routeOperations, spokenRoute, withoutBend } from "./route.ts";
import { type Saver, type SaveState, createSaver } from "./save.ts";
import { keysOf, pathOfKey, selectable, spokenSelection, titleOf } from "./selection.ts";
import { CODE_MAX, CODE_MIN, INSPECTOR_MAX, INSPECTOR_MIN, INSPECTOR_WIDTH, STORYBOARD_HEIGHT, STORYBOARD_MAX, STORYBOARD_MIN, type ScenePlace, Shell, type Surface, placeOf } from "./shell.tsx";
import { StoryboardPanel } from "./storyboard-panel.tsx";
import { momentsOf, spokenMoment } from "./moments.ts";
import { reorderOperations, spokenReorder, storyboardOf } from "./storyboard.ts";
import { type FieldInput, type InspectedPart, type InspectorField, type ItemAction, fieldOperations, followedPlace, followedSelection, inheritedOf, inspectedParts, itemOperations, notDescribable, shortcutsOf } from "./inspector.ts";
import { Inspector, type InspectorSection, type SceneAdding } from "./inspector-panel.tsx";
import { GENERATED, addOperation, choiceOperations, generated, insertionAt, offeredFor, sceneActions } from "./scene-actions.ts";
import { MainMenu, type MainMenuProps } from "./main-menu.tsx";
import { StylePanel } from "./style-panel.tsx";
import { type Layering, layerOperations, spokenLayering, spokenStyle, type StyleKey, styleOperations, styledOf } from "./style.ts";
import { AssetDrawer, draggedAsset, drawingKey } from "./asset-drawer.tsx";
import { placement, viewOfScene } from "./drawer.ts";
import { LIBRARY_LIMIT, type LibraryEntry, keepable, libraryEntry, libraryPlacement, readLibrary, writeLibrary } from "./library.ts";
import { canReplace, replacement, shapeChange } from "./replace.ts";
import { type Addition, boxAddition, sceneAddition, textAddition } from "./adding.ts";
import { type LineTarget, lineAddition, sketchAddition } from "./drawn.ts";
import { type Tool, TOOLS, toolHint } from "./tools.ts";
import { type FirstStepsState, firstSteps, isBlank, keepFirstSteps, keptFirstSteps } from "./first-steps.ts";
import { FirstSteps } from "./first-steps-panel.tsx";
import { ExportDialog, saveFile } from "./export-dialog.tsx";
import { pictureKeys } from "./exporting.ts";
import { EDITING_MODES, type Modes, type Outward, modeWords, outwardOfKey, toggled } from "./modes.ts";

/** How long the studio waits before it says that it is opening a document. */
export const LOADING_DELAY_MS = 300;

/** Where the studio keeps the code region's place between visits, in the browser's storage. */
export const CODE_PREFERENCE = "lonely-chart:studio:code";

/**
 * The code region's place when nothing is kept: closed, 480 pixels wide. The code is a hidden
 * region that a person opens on purpose, by the button Code or by a problem they choose to see,
 * so the studio always opens on the canvas, whatever was kept; only its width is kept.
 */
const CODE_DEFAULT = { open: false, width: 480 };

/** Where the studio keeps the inspector's place between visits. */
export const INSPECTOR_PREFERENCE = "lonely-chart:studio:inspector";

/** The inspector's place when nothing is kept: open, 288 pixels wide. */
const INSPECTOR_DEFAULT = { open: false, width: INSPECTOR_WIDTH };

/** Where the studio keeps the storyboard's place between visits; its `width` is the storyboard's height. */
export const STORYBOARD_PREFERENCE = "lonely-chart:studio:storyboard";

/** The storyboard's place when nothing is kept: open, 136 pixels high. */
const STORYBOARD_DEFAULT = { open: true, width: STORYBOARD_HEIGHT };

/** What the studio needs from outside: the address, the network and the compiler. */
export interface StudioProps {
  readonly address: StudioAddress;
  readonly fetcher: typeof fetch;
  readonly session: () => CompilerSession;
  readonly tokens: unknown;
  /** The theme of the studio and what chooses another, offered in the main menu. */
  readonly theme?: MainMenuProps["theme"];
  /** Where the code region's place is kept; the browser's local storage by default. */
  readonly storage?: Pick<Storage, "getItem" | "setItem"> | null;
}

/** A region's place, as kept under `name`, or the default when nothing valid is kept. */
function keptRegion(storage: StudioProps["storage"], name: string, fallback: { open: boolean; width: number }, min: number, max: number): { open: boolean; width: number } {
  try {
    const kept = JSON.parse(storage?.getItem(name) ?? "null") as { open?: unknown; width?: unknown } | null;
    if (kept && typeof kept.open === "boolean" && typeof kept.width === "number") {
      return { open: kept.open, width: Math.min(max, Math.max(min, kept.width)) };
    }
  } catch {
    // A value written by hand or by another version: the default.
  }
  return fallback;
}

/** The status of the top bar for a state of the saving. */
function statusOf(state: SaveState): SaveStatus {
  if (state.kind === "saved") return "saved";
  if (state.kind === "pending" || state.kind === "saving") return "saving";
  return "not-saved";
}

/** The studio: the shell over a document, edited in code and followed on disk. */
export function Studio({ address, fetcher, session, tokens, theme, storage = globalThis.localStorage ?? null }: StudioProps) {
  // The latest fetcher, so that a new one, which the page gives when the system changes theme,
  // never reads the document again: that would drop its history and what is not saved yet.
  const fetching = useRef(fetcher);
  fetching.current = fetcher;
  const { root, path } = address;
  const [surface, setSurface] = useState<Surface>(path ? { kind: "waiting" } : { kind: "no-document" });
  const [diagnostics, setDiagnostics] = useState<readonly Reported[]>([]);
  const [lost, setLost] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [saver, setSaver] = useState<Saver | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "saved" });
  const [code, setCode] = useState(() => ({ ...keptRegion(storage, CODE_PREFERENCE, CODE_DEFAULT, CODE_MIN, CODE_MAX), open: false }));
  const [inspecting, setInspecting] = useState(() => keptRegion(storage, INSPECTOR_PREFERENCE, INSPECTOR_DEFAULT, INSPECTOR_MIN, INSPECTOR_MAX));
  const [storyboarding, setStoryboarding] = useState(() => keptRegion(storage, STORYBOARD_PREFERENCE, STORYBOARD_DEFAULT, STORYBOARD_MIN, STORYBOARD_MAX));
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [spoken, setSpoken] = useState("");
  // Undo and redo as the editor's core allows them, for the buttons at the lower left and the palette.
  const [undoable, setUndoable] = useState({ canUndo: false, canRedo: false });
  // The command palette and the dialog of the keys (the brief of 2026-12-13, wave 5), and what
  // the canvas does when the palette asks.
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  // The panel of the layers, and what its eyes hide on the canvas, which nothing writes.
  const [layersOpen, setLayersOpen] = useState(false);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const canvasControl = useRef<CanvasControl | null>(null);
  // The modes of design 13, and the things Export image… pictures while its dialog is open.
  const [modes, setModes] = useState<Modes>(EDITING_MODES);
  const modesNow = useRef(modes);
  modesNow.current = modes;
  const [exporting, setExporting] = useState<{ readonly keys: readonly string[] } | null>(null);
  // The scene the canvas shows, chosen in the storyboard; kept in a ref too for the callbacks
  // of the canvas, which read it when a drag starts.
  const [scene, setScene] = useState<ScenePlace | null>(null);
  const chosen = useRef<ScenePlace | null>(null);
  chosen.current = scene;
  // The action after which the canvas stands, chosen in the inspector's "In this scene"; the
  // end of the scene when null.
  const [momentSource, setMomentSource] = useState<string | null>(null);
  // The time of that moment, for the callbacks of the canvas, which read it when a drag starts.
  const momentTime = useRef<number | null>(null);
  const controller = useRef<CodeController | null>(null);

  useEffect(() => {
    try {
      storage?.setItem(CODE_PREFERENCE, JSON.stringify(code));
    } catch {
      // A browser that keeps nothing: the place lasts for this visit.
    }
  }, [code, storage]);

  useEffect(() => {
    try {
      storage?.setItem(INSPECTOR_PREFERENCE, JSON.stringify(inspecting));
    } catch {
      // A browser that keeps nothing: the place lasts for this visit.
    }
  }, [inspecting, storage]);

  useEffect(() => {
    try {
      storage?.setItem(STORYBOARD_PREFERENCE, JSON.stringify(storyboarding));
    } catch {
      // A browser that keeps nothing: the place lasts for this visit.
    }
  }, [storyboarding, storage]);

  useEffect(() => {
    if (!path) return undefined;
    let stopped = false;
    let version: string | undefined;
    let texts = "{}";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let autosave: Saver | null = null;
    const editor = createEditor(session());
    const show = () => {
      if (stopped) return;
      const state = editor.getState();
      setSurface({ kind: "document", plan: state.plan, parses: state.parses });
      setDiagnostics(state.diagnostics);
      setSelected(state.selection);
      setUndoable((now) => (now.canUndo === state.canUndo && now.canRedo === state.canRedo ? now : { canUndo: state.canUndo, canRedo: state.canRedo }));
      autosave?.edited(state.source);
    };
    const fail = (message: string) => {
      if (!stopped) setSurface({ kind: "failed", message });
    };
    const slow = setTimeout(() => setSurface((now) => (now.kind === "waiting" ? { kind: "loading", path } : now)), LOADING_DELAY_MS);
    const unsubscribe = editor.subscribe(show);
    const take = (text: string) => (controller.current ? controller.current.run(() => editor.takeFromDisk(text)) : editor.takeFromDisk(text));
    const poll = () => {
      timer = setTimeout(async () => {
        const read = await readDocument(fetching.current, root, path, version);
        if (stopped) return;
        setLost(read.kind === "unreachable");
        if (read.kind === "document" && autosave) {
          const now = JSON.stringify(read.texts);
          const answer = autosave.disk({ text: read.text, digest: read.digest });
          // A read during a write is read again after it; the others are done with.
          if (answer !== "later") version = read.version;
          if (answer === "take" || (answer === "same" && now !== texts && autosave.clean())) {
            // A file the document reads changed, such as the Mermaid file of a view: the
            // compiler takes texts only when it opens, so the document is opened again with them.
            if (now === texts) await take(read.text);
            else await editor.open(read.text, read.files, read.texts);
            texts = now;
          }
        }
        poll();
      }, POLL_MS);
    };
    void (async () => {
      const read = await readDocument(fetching.current, root, path);
      clearTimeout(slow);
      if (stopped) return;
      if (read.kind !== "document") {
        fail(read.kind === "unchanged" ? "lonely-chart serve gave no text." : read.message);
        return;
      }
      version = read.version;
      texts = JSON.stringify(read.texts);
      await editor.open(read.text, read.files, read.texts);
      autosave = createSaver({ save: (text, digest) => saveDocument(fetching.current, root, path, text, digest), text: read.text, digest: read.digest });
      autosave.subscribe(() => {
        if (!stopped && autosave) setSaveState(autosave.getState());
      });
      setSaver(autosave);
      setEditor(editor);
      show();
      poll();
    })().catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
    return () => {
      stopped = true;
      clearTimeout(slow);
      clearTimeout(timer);
      unsubscribe();
      setEditor(null);
      setSaver(null);
    };
  }, [root, path, session]);

  /** Run a command of the editor's core through the code editor, which holds its keys meanwhile. */
  const run = useCallback(<T,>(command: () => Promise<T>) => (controller.current ? controller.current.run(command) : command()), []);
  const keys = useMemo(
    () => ({
      undo: () => {
        if (editor) void run(() => editor.undo());
      },
      redo: () => {
        if (editor) void run(() => editor.redo());
      },
      save: () => {
        void saver?.saveNow();
      },
    }),
    [editor, saver, run],
  );

  // Undo, redo and save answer everywhere (design 10, decision 12); inside the code, the code
  // editor answers them first.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const command = key === "z" ? (event.shiftKey ? keys.redo : keys.undo) : key === "y" ? keys.redo : key === "s" ? keys.save : null;
      if (!command) return;
      event.preventDefault();
      // While only viewing, nothing edits, so undo and redo wait (design 13, decision 3).
      if (modesNow.current.viewing && command !== keys.save) return;
      command();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [keys]);

  // Leaving with text not yet on disk asks the browser to confirm.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saver && !saver.clean()) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saver]);

  const onMount = useCallback((mounted: CodeController | null) => {
    controller.current = mounted;
  }, []);

  const showProblem = useCallback((diagnostic: Reported) => {
    setCode((now) => ({ ...now, open: true }));
    // The region shows on the next render; the code takes the selection after it.
    setTimeout(() => controller.current?.reveal(diagnostic.start.index, diagnostic.end.index), 0);
  }, []);

  // The cursor of the code selects the appearance, entity or relation it is in.
  const onCursor = useCallback(
    (index: number) => {
      if (!editor) return;
      editor
        .pathAt(index)
        .then(({ path: inner }) => {
          const path = selectable(inner);
          const now = editor.getState().selection;
          if ((path === null && now.length === 0) || (now.length === 1 && now[0] === path)) return;
          editor.select(path ? [path] : []);
          setSpoken("");
        })
        .catch(() => undefined);
    },
    [editor],
  );

  // A click on the canvas selects the node's appearance, and the code shows its text; with
  // Shift it is added to the selection, or taken out of it.
  const onPick = useCallback(
    (key: string | null, view: string | null, additive: boolean) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const path = key === null ? null : pathOfKey(plan, view, key);
      const now = editor.getState().selection;
      const paths = !path ? (additive ? now : []) : !additive ? [path] : now.includes(path) ? now.filter((each) => each !== path) : [...now, path];
      editor.select(paths);
      setSpoken(spokenSelection(plan, paths));
      if (!path || !paths.includes(path)) return;
      editor
        .locate(path)
        .then(({ start, end }) => {
          if (start && end) controller.current?.show(start.index, end.index);
        })
        .catch(() => undefined);
    },
    [editor],
  );

  // A drag over the empty canvas selects what stands inside its rectangle; with Shift, besides
  // what was selected.
  const onPickMany = useCallback(
    (keys: readonly string[], view: string | null, additive: boolean) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const found = keys.flatMap((key) => {
        const path = pathOfKey(plan, view, key);
        return path ? [path] : [];
      });
      const now = editor.getState().selection;
      const paths = additive ? [...now, ...found.filter((path) => !now.includes(path))] : found;
      editor.select(paths);
      setSpoken(spokenSelection(plan, paths));
    },
    [editor],
  );

  // The code shows the text of what a canvas edit made, as a click shows what it selects.
  const showPath = useCallback(
    async (path: string | undefined) => {
      if (!editor || !path) return;
      const { start, end } = await editor.locate(path);
      if (start && end) controller.current?.show(start.index, end.index);
    },
    [editor],
  );

  // A drag or an arrow moves what is selected: the at of each appearance, or the to of the
  // move that places it at the moment shown, as one edit.
  const onMoveStart = useCallback(
    (keys: readonly string[], view: string | null): MoveSession | null => {
      const plan = editor?.getState().plan;
      const place = plan ? placeOf(plan, chosen.current) : null;
      if (!editor || !plan || !place) return null;
      const nodes = movables(plan, view, place.story, place.scene, keys, momentTime.current);
      if ("refused" in nodes) {
        setSpoken(nodes.refused);
        return null;
      }
      return {
        preview: (dx, dy) => movedPlan(plan, nodes, dx, dy),
        commit: (dx, dy) => {
          const targets = nodes.map((node) => [Math.round(node.at[0] + dx), Math.round(node.at[1] + dy)] as const);
          // A press that came back to where it started changes nothing, and adds no step of undo.
          if (nodes.every((node, at) => targets[at]?.[0] === node.at[0] && targets[at]?.[1] === node.at[1])) return;
          // A box dropped into a container joins it, and one dragged out leaves it, in the same
          // step of undo (design 11, decision 2).
          const dropped = droppedIn(plan, nodes, targets);
          void run(() => editor.edit([...moveOperations(nodes, dx, dy), ...dropped.operations], { origin: "canvas" })).then((outcome) => {
            setSpoken(
              outcome.applied
                ? `Moved ${nodes.map((node, at) => `${titleOf(plan, node.path)} to ${targets[at]?.join(", ")}${node.mover ? ", the end of its move" : ""}`).join("; ")}.${dropped.said ? ` ${dropped.said}` : ""}`
                : `Not moved: ${outcome.message}`,
            );
            // A box a move places shows the move just changed, not its appearance.
            const mover = nodes.find((node) => node.mover)?.mover;
            if (outcome.applied && mover) void showPath(mover.to.replace(/\/move\/to$/, ""));
          });
        },
      };
    },
    [editor, run, showPath],
  );

  // A handle resizes the one box selected: its size, and its place when the left or the top side moves.
  const onResizeStart = useCallback(
    (key: string, handle: Handle, view: string | null): ResizeSession | null => {
      const plan = editor?.getState().plan;
      const place = plan ? placeOf(plan, chosen.current) : null;
      if (!editor || !plan || !place) return null;
      const node = resizable(plan, view, place.story, place.scene, key, momentTime.current);
      if ("refused" in node) {
        setSpoken(node.refused);
        return null;
      }
      const wrote = writesAt(plan, node.path);
      return {
        preview: (dx, dy, keep) => resizedPlan(plan, node, resized(node, handle, dx, dy, keep)),
        commit: (dx, dy, keep) => {
          const box = resized(node, handle, dx, dy, keep);
          if (box.size[0] === node.size[0] && box.size[1] === node.size[1] && box.at[0] === node.at[0] && box.at[1] === node.at[1]) return;
          void run(() => editor.edit(resizeOperations(node, box, wrote), { origin: "canvas" })).then((outcome) => {
            setSpoken(outcome.applied ? `Resized ${titleOf(plan, node.path)} to ${box.size[0]} by ${box.size[1]}.` : `Not resized: ${outcome.message}`);
          });
        },
      };
    },
    [editor, run],
  );

  // The handles of a connector selected change its route: an end dropped on another box joins
  // it, near the middle of a side fixes it there; a bend moves, and the handle between two
  // points adds one.
  const onRouteStart = useCallback(
    (key: string, grip: Grip, view: string | null, ends: readonly [readonly [number, number], readonly [number, number]]): RouteSession | null => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return null;
      const node = routable(plan, view, key);
      if ("refused" in node) {
        setSpoken(node.refused);
        return null;
      }
      return {
        preview: (at, over, scale) => {
          const change = routeChange(node, grip, at, over, ends, scale);
          return change ? routedPlan(plan, node, change) : plan;
        },
        commit: (at, over, scale) => {
          const change = routeChange(node, grip, at, over, ends, scale);
          if (!change) {
            setSpoken(over ? "A connector does not join a box to itself. Drop the end on another box." : "An end of a connector stays on a box. Drop it on a box to connect it there.");
            return false;
          }
          const operations = routeOperations(plan, view, node, change);
          if ("refused" in operations) {
            setSpoken(operations.refused);
            return false;
          }
          if (operations.length === 0) return false;
          void run(() => editor.edit(operations, { origin: "canvas" })).then((outcome) => {
            setSpoken(outcome.applied ? spokenRoute(plan, view, node, grip, change) : `Not changed: ${outcome.message}`);
          });
          return true;
        },
      };
    },
    [editor, run],
  );
  const onBendRemove = useCallback(
    (key: string, index: number, view: string | null) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const node = routable(plan, view, key);
      if ("refused" in node) return;
      const change = { via: withoutBend(node.via, index) };
      const operations = routeOperations(plan, view, node, change);
      if ("refused" in operations || operations.length === 0) return;
      void run(() => editor.edit(operations, { origin: "canvas" })).then((outcome) => {
        setSpoken(outcome.applied ? spokenRoute(plan, view, node, { kind: "remove", index }, change) : `Not changed: ${outcome.message}`);
      });
    },
    [editor, run],
  );

  // The round handle turns the one box selected: its rotate, around its center.
  const onRotateStart = useCallback(
    (key: string, view: string | null): RotateSession | null => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return null;
      const node = rotatable(plan, view, key);
      if ("refused" in node) {
        setSpoken(node.refused);
        return null;
      }
      return {
        preview: (delta, snap) => rotatedPlan(plan, node, turned(node, delta, snap)),
        commit: (delta, snap) => {
          const angle = turned(node, delta, snap);
          const operations = rotateOperations(node, angle);
          if (operations.length === 0) return;
          void run(() => editor.edit(operations, { origin: "canvas" })).then((outcome) => {
            setSpoken(outcome.applied ? `Turned ${titleOf(plan, node.path)} to ${angle} degrees.` : `Not turned: ${outcome.message}`);
          });
        },
      };
    },
    [editor, run],
  );

  // Delete removes what is selected, with the connectors that join a box, unless the document
  // would break: the compiler's error then says why, and nothing changes.
  const onDelete = useCallback(
    (keys: readonly string[], view: string | null, verb = "Deleted") => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const done = deletion(plan, view, keys);
      if ("refused" in done) {
        setSpoken(done.refused);
        return;
      }
      void run(() => editor.edit(done.operations, { origin: "canvas", keepValid: true, selectionAfter: [] })).then((outcome) => {
        setSpoken(outcome.applied ? spokenDeletion(done, verb) : `Not ${verb.toLowerCase()}: ${outcome.message}`);
      });
    },
    [editor, run],
  );

  // What a copy holds of the boxes `keys`: the text of each appearance and of its entity. In a
  // document of XML, the compiler gives it on one line of YAML, the language of a transaction's
  // value. Null, said on the status line, when it cannot be read.
  const clipOf = useCallback(
    async (keys: readonly string[], view: string | null): Promise<Clip | null> => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return null;
      const found = copyables(plan, view, keys);
      if ("refused" in found) {
        setSpoken(found.refused);
        return null;
      }
      const textOf = async (path: string) => {
        const place = await editor.locate(path);
        return place.text ?? editor.getState().source.slice(place.start?.index ?? 0, place.end?.index ?? 0);
      };
      const items = await Promise.all(
        found.map(async (each) => ({
          name: each.name,
          title: each.title,
          at: each.at,
          text: await textOf(each.path),
          ...(each.entity ? { entity: { id: each.entity.id, text: await textOf(each.entity.path) } } : {}),
        })),
      );
      if (items.some((item) => item.text === "")) {
        setSpoken("The text of this box could not be found. Correct the code first.");
        return null;
      }
      return { items };
    },
    [editor],
  );

  // A click on a port, or Add a connected box: a copy of the box on that side, connected from
  // it, in one edit, and selected, so a second click goes on from it.
  const onAddConnected = useCallback(
    (from: string, side: Side, view: string | null, at?: readonly [number, number]) => {
      if (!editor) return;
      void clipOf([from], view).then((clip) => {
        const plan = editor.getState().plan;
        if (!clip || !plan) return;
        const place = placeOf(plan, chosen.current);
        const made = connectedCopy(plan, view, from, side, clip, place ?? undefined, at);
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] })).then(async (outcome) => {
          setSpoken(outcome.applied ? spokenCopy(made, side) : `Not added: ${outcome.message}`);
          if (outcome.applied) await showPath(made.path);
        });
      });
    },
    [editor, run, showPath, clipOf],
  );

  // The pad's Change the shape: one key of the appearance, written as the style panel writes,
  // and, for a drawing of an asset, the asset removed (design 12, decision 5).
  const onShape = useCallback(
    (key: string, shape: string, view: string | null) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const made = shapeChange(plan, view, key, shape);
      if ("refused" in made) {
        setSpoken(made.refused);
        return;
      }
      void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true })).then((outcome) => {
        setSpoken(outcome.applied ? made.done : `Not changed: ${outcome.message}`);
      });
    },
    [editor, run],
  );

  // The copy of the canvas, and how many times it was pasted, so each paste stands apart.
  const clipboard = useRef<{ clip: Clip; pastes: number } | null>(null);
  const onClipboard = useCallback(
    (verb: ClipboardVerb, keys: readonly string[], view: string | null) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const paste = (clip: Clip, offset: number, done: string) => {
        if (view === null) return;
        const place = placeOf(plan, chosen.current);
        const made = pasteOperations(plan, view, clip, offset, { newEntities: done === "Duplicated", ...(place ? { scene: place } : {}) });
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        const titles = clip.items.map((item) => item.title);
        void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: made.paths })).then(async (outcome) => {
          setSpoken(outcome.applied ? spokenClip(done, titles, made.names) : `Not ${done.toLowerCase()}: ${outcome.message}`);
          if (outcome.applied) await showPath(made.paths[0]);
        });
      };
      if (verb === "paste") {
        const held = clipboard.current;
        if (!held) {
          setSpoken("Nothing is copied yet. Select boxes on the canvas and press Ctrl C.");
          return;
        }
        held.pastes += 1;
        paste(held.clip, PASTE_OFFSET * held.pastes, "Pasted");
        return;
      }
      void clipOf(keys, view).then((clip) => {
        if (!clip) return;
        if (verb === "duplicate") {
          paste(clip, PASTE_OFFSET, "Duplicated");
          return;
        }
        clipboard.current = { clip, pastes: 0 };
        // The text goes to the system's clipboard too, for the code or another program.
        void navigator.clipboard?.writeText(clip.items.map((item) => itemText(item.text)).join("\n")).catch(() => undefined);
        if (verb === "cut") onDelete(keys, view, "Cut");
        else setSpoken(spokenClip("Copied", clip.items.map((item) => item.title)));
      });
    },
    [editor, run, onDelete, showPath, clipOf],
  );

  // Ctrl G groups what is selected; Ctrl Shift G takes the group selected apart, its members
  // named wherever the document named it.
  // Alt with a letter aligns the boxes selected, Alt Shift spaces them evenly: one move of the
  // boxes it shifts, each writing its `at` as a drag does.
  const onArrange = useCallback(
    (how: Arrangement, boxes: readonly Placed[], view: string | null) => {
      const plan = editor?.getState().plan;
      const place = plan ? placeOf(plan, chosen.current) : null;
      if (!editor || !plan || !place) return;
      const shifts = arrange(boxes, how);
      if ("refused" in shifts) {
        setSpoken(shifts.refused);
        return;
      }
      const titles = boxes.map((box) => titleOf(plan, pathOfKey(plan, view, box.key) ?? box.key));
      if (shifts.length === 0) {
        setSpoken(`${spokenArrangement(how, titles).replace(/\.$/, "")}: they already are.`);
        return;
      }
      const operations: Operation[] = [];
      const written = new Set<string>();
      for (const shift of shifts) {
        const nodes = movables(plan, view, place.story, place.scene, [shift.key], momentTime.current);
        if ("refused" in nodes) {
          setSpoken(nodes.refused);
          return;
        }
        // A member selected with its group moves once.
        const fresh = nodes.filter((node) => !written.has(node.path));
        for (const node of fresh) written.add(node.path);
        operations.push(...moveOperations(fresh, shift.dx, shift.dy));
      }
      void run(() => editor.edit(operations, { origin: "canvas" })).then((outcome) => {
        setSpoken(outcome.applied ? spokenArrangement(how, titles) : `Not arranged: ${outcome.message}`);
      });
    },
    [editor, run],
  );

  const onGroup = useCallback(
    (ungroup: boolean, keys: readonly string[], view: string | null) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      const list = (items: readonly string[]) => (items.length === 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
      if (!ungroup) {
        const place = placeOf(plan, chosen.current);
        const made = grouping(plan, view, keys, place ?? undefined);
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] })).then(async (outcome) => {
          setSpoken(outcome.applied ? `Grouped ${list(made.titles)} as ${made.name}.` : `Not grouped: ${outcome.message}`);
          if (outcome.applied) await showPath(made.path);
        });
        return;
      }
      const [key] = keys;
      const group = keys.length === 1 && key !== undefined ? ungroupable(plan, view, key) : { refused: "Select one group to ungroup it." };
      if ("refused" in group) {
        setSpoken(group.refused);
        return;
      }
      const source = editor.getState().source;
      void Promise.all(mentionsOf(source, group.name).map(async (each) => ({ ...each, path: (await editor.pathAt(each.start)).path ?? null }))).then((mentions) => {
        if (editor.getState().source !== source) return;
        const operations = ungroupOperations(group, mentions, spellingOf(source));
        if ("refused" in operations) {
          setSpoken(operations.refused);
          return;
        }
        const selectionAfter = group.members.map((member) => `views/${group.view}/appearances/${member}`);
        void run(() => editor.edit(operations, { origin: "canvas", keepValid: true, selectionAfter })).then(async (outcome) => {
          setSpoken(outcome.applied ? `Ungrouped ${group.name}: ${list(group.titles)}.` : `Not ungrouped: ${outcome.message}`);
          if (outcome.applied) await showPath(selectionAfter[0]);
        });
      });
    },
    [editor, run, showPath],
  );

  // A drag from a port, or the list of A, connects two boxes: a relation and its connector.
  const [connectList, setConnectList] = useState<{ from: string; title: string; targets: { key: string; title: string }[] } | null>(null);
  const onConnect = useCallback(
    (from: string, to: string, view: string | null, toSide: RuntimeSide | null = null) => {
      const plan = editor?.getState().plan;
      setConnectList(null);
      if (!editor || !plan) return;
      const place = placeOf(plan, chosen.current);
      const made = connection(plan, view, from, to, place ?? undefined, toSide);
      if ("refused" in made) {
        setSpoken(made.refused);
        return;
      }
      void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] })).then(async (outcome) => {
        setSpoken(outcome.applied ? spokenConnection(made) : `Not connected: ${outcome.message}`);
        if (outcome.applied) await showPath(made.path);
      });
    },
    [editor, run, showPath],
  );

  // Enter or a double click edits the words of a box in place; the end of the edit is one
  // transaction, never one while an input method composes.
  const [textEdit, setTextEdit] = useState<EditableText | null>(null);
  const onTextStart = useCallback(
    (key: string, view: string | null) => {
      const plan = editor?.getState().plan;
      if (!plan) return;
      const text = editableText(plan, view, key);
      if ("refused" in text) {
        setSpoken(text.refused);
        return;
      }
      setTextEdit(text);
    },
    [editor],
  );
  const onTextEnd = useCallback(
    (value: string | null) => {
      const text = textEdit;
      setTextEdit(null);
      if (!editor || !text || value === null) return;
      const operations = textOperations(text, value);
      if ("refused" in operations) {
        setSpoken(operations.refused);
        return;
      }
      if (operations.length === 0) return;
      // A text grows to hold its words, in the same step of undo.
      const plan = editor.getState().plan;
      if (plan) operations.push(...grownText(plan, text, value));
      void run(() => editor.edit(operations, { origin: "canvas", keepValid: true })).then((outcome) => {
        setSpoken(outcome.applied ? spokenText(text, value) : `Not changed: ${outcome.message}`);
      });
    },
    [editor, run, textEdit],
  );
  const textField = useMemo(() => {
    if (!textEdit) return null;
    const hint =
      textEdit.scope === "everywhere"
        ? "Changes the title of this thing in every view that shows it by its name."
        : textEdit.scope === "relation"
          ? "Changes the label of the relation this connector draws."
          : "Changes the text this view writes for the box.";
    return { key: textEdit.key, value: textEdit.value, label: `Text of ${textEdit.title}`, hint: `${hint} Enter keeps it, Escape leaves it as it was.` };
  }, [textEdit]);

  const plan: Plan | null = surface.kind === "document" ? surface.plan : null;
  const outlined = useMemo(() => (plan ? selected.flatMap((path) => keysOf(plan, path)) : []), [plan, selected]);
  // The handles show on one box selected, each kind only when it can act: a control that
  // would refuse is not drawn.
  // The boxes of the view on screen that show a thing of the model, which a connection joins.
  const connectables = useMemo((): ReadonlySet<string> => {
    const place = plan ? placeOf(plan, chosen.current) : null;
    if (!plan || !place) return new Set();
    const view = plan.stories.find((story) => story.id === place.story)?.scenes.find((scene) => scene.id === place.scene)?.view ?? null;
    const shown = plan.views.find((each) => each.id === view);
    return new Set((shown?.appearances ?? []).map((appearance) => keyOf(shown?.id ?? "", appearance)).filter((key) => !("refused" in connectable(plan, view, key))));
  }, [plan]);
  const onConnectList = useCallback(
    (from: string | null, view: string | null) => {
      const now = editor?.getState().plan;
      if (from === null || !now) {
        setConnectList(null);
        return;
      }
      const one = connectable(now, view, from);
      if ("refused" in one) {
        setSpoken(one.refused);
        return;
      }
      setConnectList({ from, title: one.title, targets: targetsOf(now, view, from, [...connectables]).map((each) => ({ key: each.key, title: each.title })) });
    },
    [editor, connectables],
  );

  const { handles, handleKinds } = useMemo((): { handles: string | null; handleKinds: HandleKinds } => {
    const none = { handles: null, handleKinds: { resize: false, rotate: false } };
    const place = plan ? placeOf(plan, chosen.current) : null;
    const [key] = outlined;
    if (!plan || !place || outlined.length !== 1 || key === undefined) return none;
    const view = plan.stories.find((story) => story.id === place.story)?.scenes.find((scene) => scene.id === place.scene)?.view ?? null;
    // The moment shown decides whether a move places the box, and so whether it can be resized.
    const timeMs = momentSource === null ? null : momentsOf(plan, place).find((each) => each.source === momentSource)?.endMs ?? null;
    // A connector shows the handles of its route.
    if (!("refused" in routable(plan, view, key))) return { handles: key, handleKinds: { resize: false, rotate: false, route: true } };
    const kinds = { resize: !("refused" in resizable(plan, view, place.story, place.scene, key, timeMs)), rotate: !("refused" in rotatable(plan, view, key)) };
    return kinds.resize || kinds.rotate ? { handles: key, handleKinds: kinds } : none;
  }, [plan, outlined, momentSource]);

  // The inspector describes the parts of what is selected, or the scene, after every change of
  // the document or of the selection; a later answer replaces an earlier one only if it is the
  // latest asked.
  const inspected = useMemo(() => {
    if (!editor) return null;
    if (!plan) return notDescribable(surface);
    // With nothing selected, the action chosen in "In this scene" shows its fields too.
    const shown = placeOf(plan, chosen.current);
    const chosenMoment = momentSource === null ? null : (momentsOf(plan, shown).find((each) => each.source === momentSource) ?? null);
    return notDescribable(surface) ?? inspectedParts(plan, selected, shown, chosenMoment);
  }, [plan, selected, editor, surface, scene, momentSource]);
  const [described, setDescribed] = useState<ReadonlyMap<string, Described>>(new Map());
  const asked = useRef(0);
  useEffect(() => {
    if (!editor || !inspected || "message" in inspected) return;
    asked.current += 1;
    const ask = asked.current;
    void Promise.all(inspected.parts.map(async (part) => [part.path, await editor.describe(part.path)] as const))
      .then((answers) => {
        if (ask === asked.current) setDescribed(new Map(answers));
      })
      .catch(() => undefined);
  }, [editor, inspected, surface]);

  const onInspectorCommit = useCallback(
    async (part: InspectedPart, field: InspectorField, input: FieldInput): Promise<string | null> => {
      const now = editor?.getState().plan;
      if (!editor || !now) return null;
      const operations = fieldOperations(part.path, field, input);
      if ("refused" in operations) return operations.refused;
      if (operations.length === 0) return null;
      const selectionAfter = followedSelection(editor.getState().selection, part.path, field, operations);
      const outcome = await run(() => editor.edit(operations, { origin: "inspector", keepValid: true, ...(selectionAfter ? { selectionAfter } : {}) }));
      // A field of an action, or of an item opened in a list, is said with its name, the
      // heading of its part.
      const title = part.scope === "action" || part.scope === "item" ? part.heading : inspected && !("message" in inspected) ? inspected.title : field.label;
      const value = typeof input === "string" ? input.trim() : `${input[0].trim()}, ${input[1].trim()}`;
      if (!outcome.applied) {
        setSpoken(`Not changed: ${outcome.message}`);
        return outcome.message;
      }
      // A rename of the scene on screen, or of its story, keeps the canvas on it.
      const place = followedPlace(chosen.current, operations);
      if (place !== chosen.current) setScene(place);
      // A value of several lines is not read out; the change is.
      const said = field.multiline ? "" : ` to ${value}`;
      setSpoken(value === "" ? `Removed ${field.label.toLowerCase()} of ${title}.` : `Changed ${field.label.toLowerCase()} of ${title}${said}.`);
      return null;
    },
    [editor, run, inspected],
  );

  // A row of a list of parts moves its item, copies it or removes it, as one step of undo.
  const onInspectorItem = useCallback(
    async (_part: InspectedPart, field: InspectorField, index: number, action: ItemAction, label: string): Promise<string | null> => {
      if (!editor || !field.items?.[index]) return null;
      const operations = itemOperations(field, index, action);
      if (operations.length === 0) return null;
      const outcome = await run(() => editor.edit(operations, { origin: "inspector", keepValid: true }));
      if (!outcome.applied) {
        setSpoken(`Not changed: ${outcome.message}`);
        return outcome.message;
      }
      const where = field.label.toLowerCase();
      setSpoken(
        action === "up" ? `Moved ${label} up in ${where}.` : action === "down" ? `Moved ${label} down in ${where}.` : action === "copy" ? `Copied ${label} after itself in ${where}.` : `Removed ${label} from ${where}.`,
      );
      return null;
    },
    [editor, run],
  );
  const describeItem = useCallback((path: string) => (editor ? editor.describe(path) : Promise.reject(new Error("no editor"))), [editor]);

  const inspectorSections = useMemo((): InspectorSection[] => {
    if (!plan || !editor || !inspected || "message" in inspected) return [];
    // A box a move places at the moment shown says so, with the move to show in the code.
    const shown = placeOf(plan, chosen.current);
    const timeMs = shown && momentSource !== null ? (momentsOf(plan, shown).find((each) => each.source === momentSource)?.endMs ?? null) : null;
    return inspected.parts.map((part) => ({
      part,
      described: described.get(part.path) ?? null,
      inherited: inheritedOf(plan, part.path),
      shortcuts: [
        ...[shown ? placedByMove(plan, shown.story, shown.scene, part.path, timeMs) : null].flatMap((placed) =>
          placed ? [{ label: "Show the move", note: placed.note, run: () => showPath(placed.source) }] : [],
        ),
        ...shortcutsOf(plan, part.path).map((shortcut) => ({
        label: shortcut.label,
        note: shortcut.note,
        run: () => {
          void run(() => editor.edit(shortcut.operations, { origin: "inspector", keepValid: true })).then((outcome) => {
            setSpoken(outcome.applied ? shortcut.done : `Not changed: ${outcome.message}`);
          });
        },
      })),
      ],
    }));
  }, [plan, editor, inspected, described, run, momentSource, showPath, scene]);

  // The asset drawer. The catalog of the sets, their names and tags without the paths of their
  // drawings, is read once for the session, when the pointer or the focus reaches the button
  // Assets or the drawer opens; what the document imports is read again after each change while
  // the drawer is open, a few hundred bytes; the drawings come for the tiles on screen. A press
  // places an asset in the middle of the view on screen; a drop, where it is let go.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [catalog, setCatalog] = useState<readonly OfferedSet[] | null>(null);
  const [imports, setImports] = useState<AssetImports | null>(null);
  const [drawings, setDrawings] = useState<ReadonlyMap<string, OfferedDrawing>>(() => new Map());
  const catalogAsked = useRef(false);
  const drawingsAsked = useRef(new Set<string>());
  const warmDrawer = useCallback(() => {
    if (!editor || catalogAsked.current) return;
    catalogAsked.current = true;
    void editor.assetCatalog().then(
      (answer) => setCatalog(answer.sets),
      () => {
        catalogAsked.current = false;
      },
    );
  }, [editor]);
  useEffect(() => {
    if (!editor || !drawerOpen) return undefined;
    warmDrawer();
    let current = true;
    void editor.assetImports().then((answer) => {
      if (current) setImports(answer);
    });
    return () => {
      current = false;
    };
  }, [editor, drawerOpen, plan, warmDrawer]);
  const assetSets = useMemo(() => {
    if (!catalog) return null;
    const now = new Map((imports?.sets ?? []).map((set) => [set.name, set]));
    return catalog.map((set) => {
      const known = now.get(set.name);
      return known ? { ...set, alias: known.alias, imported: known.imported } : set;
    });
  }, [catalog, imports]);
  const wantDrawings = useCallback(
    (set: string, ids: readonly string[]) => {
      const fresh = ids.filter((id) => !drawingsAsked.current.has(drawingKey(set, id)));
      if (!editor || fresh.length === 0) return;
      for (const id of fresh) drawingsAsked.current.add(drawingKey(set, id));
      void editor.assetDrawings(set, fresh).then((answer) => {
        setDrawings((before) => {
          const after = new Map(before);
          for (const [id, drawing] of Object.entries(answer.drawings)) after.set(drawingKey(set, id), drawing);
          return after;
        });
      });
    },
    [editor],
  );
  const placeAsset = useCallback(
    (set: OfferedSet, asset: OfferedAsset, center: readonly [number, number] | null, viewGiven: string | null) => {
      const now = editor?.getState().plan;
      if (!editor || !now) return;
      const shown = placeOf(now, chosen.current);
      const view = viewGiven ?? (shown ? viewOfScene(now, shown.story, shown.scene) : null);
      if (!view) {
        setSpoken("There is no view on screen to place the asset in. Add a scene that shows a canvas view first.");
        return;
      }
      void run(async () => {
        const importsWritten = (await editor.locate("imports")).start !== null;
        const made = placement(now, set, asset, center, { view, scene: shown ? { story: shown.story, scene: shown.scene } : null, importsWritten });
        if ("refused" in made) return { made, outcome: null };
        return { made, outcome: await editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] }) };
      }).then(async ({ made, outcome }) => {
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        if (!outcome?.applied) {
          setSpoken(`Not placed: ${outcome?.message ?? ""}`);
          return;
        }
        setSpoken(made.done);
        // The box is revealed at the end of the scene, which the canvas then shows.
        setMomentSource(null);
        await showPath(made.path);
      });
    },
    [editor, run, showPath],
  );
  const onDropAsset = useCallback(
    (text: string, at: readonly [number, number], view: string | null) => {
      const dragged = assetSets ? draggedAsset(assetSets, text) : null;
      if (dragged) placeAsset(dragged.set, dragged.asset, at, view);
    },
    [assetSets, placeAsset],
  );

  // The author's library (design 12): kept in the browser, the same for every document, newest
  // first. Add to library keeps the boxes selected as a copy keeps them; a press on an entry in
  // the drawer places it in the free middle of the view, a drag where it is let go.
  const [library, setLibrary] = useState<readonly LibraryEntry[]>(() => readLibrary(storage));
  const keepLibrary = useCallback(
    (next: readonly LibraryEntry[]): boolean => {
      setLibrary(next);
      return writeLibrary(storage, next);
    },
    [storage],
  );
  const onKeep = useCallback(
    (keys: readonly string[], view: string | null) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan || view === null) return;
      const kept = keepable(plan, view, keys);
      if (kept.keys.length === 0) {
        setSpoken("Only boxes are kept in the library: a connector follows its boxes, and a group stands around its members. Select a box.");
        return;
      }
      void Promise.all([clipOf(kept.keys, view), editor.assetImports()]).then(([clip, imported]) => {
        if (!clip) return;
        const entry = libraryEntry(plan, view, clip, imported.sets, `entry-${Date.now().toString(36)}-${library.length}`, new Date().toISOString());
        const written = keepLibrary([entry, ...library].slice(0, LIBRARY_LIMIT));
        const without = kept.left > 0 ? ", without the connectors and groups selected" : "";
        setSpoken(written ? `Kept ${entry.title} in your library${without}. Open Assets to place it in any document.` : `Kept ${entry.title} for this visit only: the browser did not keep the library. Remove entries you no longer use.`);
      });
    },
    [editor, clipOf, library, keepLibrary],
  );
  const removeEntry = useCallback(
    (entry: LibraryEntry) => {
      keepLibrary(library.filter((each) => each.id !== entry.id));
      setSpoken(`Removed ${entry.title} from your library.`);
    },
    [library, keepLibrary],
  );
  const placeEntry = useCallback(
    (entry: LibraryEntry, center: readonly [number, number] | null, viewGiven: string | null) => {
      const now = editor?.getState().plan;
      if (!editor || !now) return;
      const shown = placeOf(now, chosen.current);
      const view = viewGiven ?? (shown ? viewOfScene(now, shown.story, shown.scene) : null);
      if (!view) {
        setSpoken("There is no view on screen to place the entry in. Add a scene that shows a canvas view first.");
        return;
      }
      if (entry.sets.length > 0 && !assetSets) {
        warmDrawer();
        setSpoken(`${entry.title} draws assets, and their sets are still being read. Try again in a moment.`);
        return;
      }
      void run(async () => {
        const importsWritten = (await editor.locate("imports")).start !== null;
        const entitiesWritten = (await editor.locate("model/entities")).start !== null;
        const made = libraryPlacement(now, entry, assetSets ?? [], center, { view, scene: shown ? { story: shown.story, scene: shown.scene } : null, importsWritten, entitiesWritten });
        if ("refused" in made) return { made, outcome: null };
        return { made, outcome: await editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: made.paths }) };
      }).then(async ({ made, outcome }) => {
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        if (!outcome?.applied) {
          setSpoken(`Not placed: ${outcome?.message ?? ""}`);
          return;
        }
        setSpoken(made.done);
        setMomentSource(null);
        await showPath(made.paths[0]);
      });
    },
    [editor, run, showPath, assetSets, warmDrawer],
  );
  const onDropEntry = useCallback(
    (id: string, at: readonly [number, number], view: string | null) => {
      const entry = library.find((each) => each.id === id);
      if (entry) placeEntry(entry, at, view);
    },
    [library, placeEntry],
  );

  // Replace with an asset… (design 12, decision 5): the drawer opens to replace the box, and a
  // press on a drawing draws the box with it, its name, words and connections kept.
  const [replacing, setReplacing] = useState<{ readonly key: string; readonly view: string | null; readonly title: string } | null>(null);
  useEffect(() => {
    if (!drawerOpen) setReplacing(null);
  }, [drawerOpen]);
  const onReplaceStart = useCallback(
    (key: string, view: string | null) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan) return;
      if (!canReplace(plan, view, key)) {
        setSpoken("Only a box can take a drawing. Select one box.");
        return;
      }
      const path = pathOfKey(plan, view, key);
      const title = path ? titleOf(plan, path) : key;
      setReplacing({ key, view, title });
      setDrawerOpen(true);
      setSpoken(`Choose a drawing for ${title} in the drawer. Escape keeps it as it is.`);
    },
    [editor],
  );
  const replaceWith = useCallback(
    (set: OfferedSet, asset: OfferedAsset) => {
      const now = editor?.getState().plan;
      const target = replacing;
      if (!editor || !now || !target) return;
      void run(async () => {
        const importsWritten = (await editor.locate("imports")).start !== null;
        const made = replacement(now, target.view, target.key, set, asset, { importsWritten });
        if ("refused" in made) return { made, outcome: null };
        return { made, outcome: await editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] }) };
      }).then(({ made, outcome }) => {
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        setSpoken(outcome?.applied ? made.done : `Not replaced: ${outcome?.message ?? ""}`);
        if (outcome?.applied) setDrawerOpen(false);
      });
    },
    [editor, run, replacing],
  );

  // Add a box: an entity and its rectangle at the free place nearest the middle of the view on
  // screen, revealed at the end of the scene and selected, as one step of undo.
  const addBox = useCallback(
    (viewGiven: string | null, center: readonly [number, number] | null = null, size: readonly [number, number] | null = null, shape: "rectangle" | "diamond" | "ellipse" = "rectangle") => {
      const now = editor?.getState().plan;
      if (!editor || !now) return;
      const shown = placeOf(now, chosen.current);
      const view = viewGiven ?? (shown ? viewOfScene(now, shown.story, shown.scene) : null);
      if (!view) {
        setSpoken("There is no view on screen to add a box to. Add a scene that shows a canvas view first.");
        return;
      }
      void run(async () => {
        const entitiesWritten = (await editor.locate("model/entities")).start !== null;
        const made = boxAddition(now, { view, scene: shown ? { story: shown.story, scene: shown.scene } : null, entitiesWritten, center, size, shape });
        if ("refused" in made) return { made, outcome: null };
        return { made, outcome: await editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] }) };
      }).then(async ({ made, outcome }) => {
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        if (!outcome?.applied) {
          setSpoken(`Not added: ${outcome?.message ?? ""}`);
          return;
        }
        setSpoken(made.done);
        setMomentSource(null);
        await showPath(made.path);
      });
    },
    [editor, run, showPath],
  );

  // Add a text where the tool Text or a double click was, selected, with its field of text open
  // over it so that typing replaces its words at once, as in Excalidraw.
  const addText = useCallback(
    (viewGiven: string | null, center: readonly [number, number] | null = null, size: readonly [number, number] | null = null) => {
      const now = editor?.getState().plan;
      if (!editor || !now) return;
      const shown = placeOf(now, chosen.current);
      const view = viewGiven ?? (shown ? viewOfScene(now, shown.story, shown.scene) : null);
      if (!view) {
        setSpoken("There is no view on screen to add a text to. Add a scene that shows a canvas view first.");
        return;
      }
      const made = textAddition(now, { view, scene: shown ? { story: shown.story, scene: shown.scene } : null, entitiesWritten: true, center, size });
      if ("refused" in made) {
        setSpoken(made.refused);
        return;
      }
      void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] })).then(async (outcome) => {
        if (!outcome.applied) {
          setSpoken(`Not added: ${outcome.message}`);
          return;
        }
        setSpoken(made.done);
        setMomentSource(null);
        await showPath(made.path);
        const after = editor.getState().plan;
        const key = after ? keysOf(after, made.path)[0] : undefined;
        const text = after && key ? editableText(after, view, key) : null;
        if (text && !("refused" in text)) setTextEdit(text);
      });
    },
    [editor, run, showPath],
  );
  // A line from the tool Line, or drawn by hand with Draw, in the view on screen.
  const addDrawn = useCallback(
    (viewGiven: string | null, make: (plan: Plan, target: LineTarget) => Addition | { readonly refused: string }) => {
      const now = editor?.getState().plan;
      if (!editor || !now) return;
      const shown = placeOf(now, chosen.current);
      const view = viewGiven ?? (shown ? viewOfScene(now, shown.story, shown.scene) : null);
      if (!view) {
        setSpoken("There is no view on screen to draw on. Add a scene that shows a canvas view first.");
        return;
      }
      const made = make(now, { view, scene: shown ? { story: shown.story, scene: shown.scene } : null });
      if ("refused" in made) {
        setSpoken(made.refused);
        return;
      }
      void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: [made.path] })).then(async (outcome) => {
        if (!outcome.applied) {
          setSpoken(`Not added: ${outcome.message}`);
          return;
        }
        setSpoken(made.done);
        setMomentSource(null);
        await showPath(made.path);
      });
    },
    [editor, run, showPath],
  );
  const addLine = useCallback((view: string | null, from: readonly [number, number], to: readonly [number, number]) => addDrawn(view, (plan, target) => lineAddition(plan, target, from, to)), [addDrawn]);
  const addSketch = useCallback((view: string | null, points: readonly (readonly [number, number])[]) => addDrawn(view, (plan, target) => sketchAddition(plan, target, points)), [addDrawn]);

  // A drag with Alt copies what is selected to where it lets go; the originals stay.
  const onDuplicateMove = useCallback(
    (keys: readonly string[], view: string | null, offset: readonly [number, number]) => {
      const plan = editor?.getState().plan;
      if (!editor || !plan || view === null) return;
      void clipOf(keys, view).then((clip) => {
        if (!clip) return;
        const place = placeOf(plan, chosen.current);
        const made = pasteOperations(plan, view, clip, offset, { newEntities: true, ...(place ? { scene: place } : {}) });
        if ("refused" in made) {
          setSpoken(made.refused);
          return;
        }
        const titles = clip.items.map((item) => item.title);
        void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, selectionAfter: made.paths })).then((outcome) => {
          setSpoken(outcome.applied ? spokenClip("Duplicated", titles, made.names) : `Not duplicated: ${outcome.message}`);
        });
      });
    },
    [editor, run, clipOf],
  );

  // A change of structure (design 11): written as one step of undo, then said, and what it made
  // selected and shown in the code.
  const structure = useCallback(
    (made: Structured | { readonly refused: string }, not: string) => {
      if (!editor) return;
      if ("refused" in made) {
        setSpoken(made.refused);
        return;
      }
      void run(() => editor.edit(made.operations, { origin: "canvas", keepValid: true, ...(made.path ? { selectionAfter: [made.path] } : {}) })).then(async (outcome) => {
        if (!outcome.applied) {
          setSpoken(`${not}: ${outcome.message}`);
          return;
        }
        setSpoken(made.done);
        if (made.path) {
          setMomentSource(null);
          await showPath(made.path);
        }
      });
    },
    [editor, run, showPath],
  );
  // The tool Frame draws a container around what it covers.
  const onAddFrame = useCallback(
    (view: string | null, area: Area) => {
      const now = editor?.getState().plan;
      if (!now || view === null) return;
      const shown = placeOf(now, chosen.current);
      structure(frameAddition(now, { view, scene: shown ? { story: shown.story, scene: shown.scene } : null, area }), "Not added");
    },
    [editor, structure],
  );
  // Add a lane under a container, in the pad and the menu.
  const onAddLane = useCallback(
    (key: string, view: string | null) => {
      const now = editor?.getState().plan;
      const path = now ? pathOfKey(now, view, key) : null;
      const name = path?.split("/")[3];
      if (!now || view === null || !name) return;
      const shown = placeOf(now, chosen.current);
      structure(laneAddition(now, view, shown ? { story: shown.story, scene: shown.scene } : null, name), "Not added");
    },
    [editor, structure],
  );
  // The tool Space makes room beyond a line, or takes it away.
  const onSpace = useCallback(
    (view: string | null, axis: Axis, line: number, delta: number) => {
      const now = editor?.getState().plan;
      if (!now || view === null) return;
      const room = spaceOperations(now, view, axis, line, delta);
      const done = spaceWords(axis, delta, room.moved, room.grown, room.view);
      if (room.operations.length === 0) {
        setSpoken(done);
        return;
      }
      structure({ operations: room.operations, path: null, done }, "Not changed");
    },
    [editor, structure],
  );
  // Ctrl Shift L, Lock, Unlock and Unlock all: the lock written or removed; what is locked is let go.
  const onLockKeys = useCallback(
    (keys: readonly string[], view: string | null, lock: boolean) => {
      const now = editor?.getState().plan;
      if (!editor || !now || view === null) return;
      const names = keys.flatMap((key) => pathOfKey(now, view, key)?.split("/")[3] ?? []);
      const operations = lockOperations(now, view, names, lock);
      const count = names.length;
      const what = count === 1 ? titleOf(now, `views/${view}/appearances/${names[0]}`) : `${count} things`;
      if (operations.length === 0) {
        setSpoken(lock ? `${what} ${count === 1 ? "is" : "are"} locked already.` : `${what} ${count === 1 ? "is" : "are"} not locked.`);
        return;
      }
      void run(() => editor.edit(operations, { origin: "canvas", keepValid: true })).then((outcome) => {
        if (!outcome.applied) {
          setSpoken(`Not ${lock ? "locked" : "unlocked"}: ${outcome.message}`);
          return;
        }
        if (lock) {
          editor.select([]);
          setSelected([]);
        }
        setSpoken(lock ? `Locked ${what}: a click passes it by. The right button on it unlocks it.` : `Unlocked ${what}.`);
      });
    },
    [editor, run],
  );

  const [tool, setTool] = useState<Tool>("select");
  const [locked, setLocked] = useState(false);
  const onLock = useCallback(() => {
    setLocked((was) => {
      setSpoken(was ? "The tool goes back to Selection once used." : "The tool in use stays after it is used. Press Q again to let it go back to Selection.");
      return !was;
    });
  }, []);
  const onTool = useCallback((next: Tool) => {
    setTool(next);
    // A tool says how it is used; Selection, which every tool gives the canvas back to, says nothing.
    if (next !== "select") setSpoken(toolHint(next));
  }, []);

  // Add a scene right after the scene on screen, which the canvas and the storyboard then show.
  const addScene = useCallback(() => {
    const now = editor?.getState().plan;
    if (!editor || !now) return;
    const shown = placeOf(now, chosen.current);
    if (!shown) {
      setSpoken("There is no scene on screen to add a scene after.");
      return;
    }
    void run(async () => {
      const { start, end } = await editor.locate(`stories/${shown.story}/scenes/${shown.scene}/next`);
      const written = start && end ? editor.getState().source.slice(start.index, end.index).replace(/^next\s*:\s*/, "").trim() : null;
      const made = sceneAddition(now, shown.story, shown.scene, written || null);
      if ("refused" in made) return { made, outcome: null };
      return { made, outcome: await editor.edit(made.operations, { origin: "storyboard", keepValid: true }) };
    }).then(async ({ made, outcome }) => {
      if ("refused" in made) {
        setSpoken(made.refused);
        return;
      }
      if (!outcome?.applied) {
        setSpoken(`Not added: ${outcome?.message ?? ""}`);
        return;
      }
      setScene({ story: shown.story, scene: made.name });
      setMomentSource(null);
      setSpoken(made.done);
      await showPath(made.path);
    });
  }, [editor, run, showPath]);

  // The first steps: offered to a document blank when it is first opened, then kept by its
  // path, open, folded or closed, and ticked from the plan.
  const [stepsState, setStepsState] = useState<FirstStepsState | null>(() => (path ? keptFirstSteps(storage, path) : null));
  const stepsOffered = useRef(false);
  useEffect(() => {
    if (!plan || !path || stepsOffered.current) return;
    stepsOffered.current = true;
    if (stepsState === null && isBlank(plan)) {
      setStepsState("open");
      keepFirstSteps(storage, path, "open");
    }
  }, [plan, path, stepsState, storage]);
  const changeSteps = useCallback(
    (state: FirstStepsState) => {
      setStepsState(state);
      if (path) keepFirstSteps(storage, path, state);
    },
    [path, storage],
  );
  const steps = useMemo(() => (plan ? firstSteps(plan) : []), [plan]);
  const stepsPanel =
    stepsState === "open" || stepsState === "folded" ? (
      <FirstSteps steps={steps} folded={stepsState === "folded"} onFold={() => changeSteps("folded")} onOpen={() => changeSteps("open")} onClose={() => changeSteps("closed")} />
    ) : null;

  // The storyboard: the cards of the story on screen; a card chosen shows its scene, and a
  // card moved by the keyboard is one move of the scene, as one step of undo.
  const place = plan ? placeOf(plan, scene) : null;
  // The view of the scene on screen, and whether what is selected is drawn in it, so the
  // inspector offers Delete as the key does.
  const viewShown = plan && place ? (plan.stories.find((story) => story.id === place.story)?.scenes.find((each) => each.id === place.scene)?.view ?? null) : null;
  const deletable = outlined.length > 0 && selected.every((path) => path.startsWith(`views/${viewShown}/appearances/`));
  const groupable = deletable && outlined.length >= 2;
  const lockedShown = useMemo(() => (plan ? lockedKeys(plan, viewShown) : new Set<string>()), [plan, viewShown]);
  const oneContainer = plan && outlined.length === 1 && outlined[0] !== undefined && containerKeys(plan, viewShown).has(outlined[0]) ? outlined[0] : null;
  const layerRows = useMemo(() => (plan && layersOpen ? layersOf(plan, viewShown) : []), [plan, layersOpen, viewShown]);
  const layersPanel = layersOpen ? (
    <LayersPanel
      rows={layerRows}
      selected={new Set(outlined)}
      hidden={hidden}
      onPick={(key, additive) => {
        const row = layerRows.find((each) => each.key === key);
        if (row?.locked) {
          setSpoken(`${row.title} is locked. Unlock it to select it.`);
          return;
        }
        onPick(key, viewShown, additive);
      }}
      onHide={(key, hide) => {
        setHidden((now) => {
          const next = new Set(now);
          if (hide) next.add(key);
          else next.delete(key);
          return next;
        });
        const row = layerRows.find((each) => each.key === key);
        setSpoken(hide ? `${row?.title ?? key} is hidden on the canvas while you work. The story still shows it.` : `${row?.title ?? key} is shown again.`);
      }}
      onLock={(key, lock) => onLockKeys([key], viewShown, lock)}
      onClose={() => {
        setLayersOpen(false);
        document.querySelector<HTMLElement>(".studio-canvas")?.focus();
      }}
    />
  ) : null;
  // The style panel: the appearances selected on the canvas, the boxes among them that can be
  // aligned from where they are written, and each choice as one edit of the document.
  const styled = useMemo(() => (plan ? styledOf(plan, selected) : []), [plan, selected]);
  const arrangeable = useMemo((): Placed[] | null => {
    if (!plan || styled.length < 2 || styled.some((each) => each.view !== viewShown)) return null;
    const view = plan.views.find((each) => each.id === viewShown);
    const boxes: Placed[] = [];
    for (const target of styled) {
      const appearance = view?.appearances.find((each) => each.name === target.name);
      const at = appearance ? appearanceAt(appearance) : null;
      const size = appearance ? appearanceSize(appearance) : null;
      const [key] = keysOf(plan, target.path);
      if (!at || !size || key === undefined) return null;
      boxes.push({ key, x: at[0], y: at[1], width: size[0], height: size[1] });
    }
    return boxes;
  }, [plan, styled, viewShown]);
  // The colors of its own the document writes, offered first in the picker, as Excalidraw offers the colors of its canvas.
  const used = useMemo(() => ({ stroke: usedColors(plan, "stroke"), fill: usedColors(plan, "fill") }), [plan]);
  const onStyle = useCallback(
    (key: StyleKey, word: string, said: string) => {
      const now = editor?.getState();
      if (!editor || !now?.plan) return;
      const targets = styledOf(now.plan, now.selection);
      const operations = styleOperations(targets, key, word, spellingOf(now.source));
      if (operations.length === 0) {
        setSpoken(`${said}, as it already was.`);
        return;
      }
      void run(() => editor.edit(operations, { origin: "canvas", keepValid: true })).then((outcome) => {
        setSpoken(outcome.applied ? spokenStyle(said.split(": ")[0] ?? said, said.split(": ").slice(1).join(": "), targets.length) : `Not changed: ${outcome.message}`);
      });
    },
    [editor, run],
  );
  const onBackground = useCallback(
    (word: string) => {
      const now = editor?.getState();
      if (!editor || !now?.plan || !viewShown) return;
      const view = now.plan.views.find((each) => each.id === viewShown);
      const path = `views/${viewShown}/background`;
      const written = view?.properties["background"] !== undefined && view?.properties["background"] !== null;
      const operations: Operation[] = word === "default" ? (written ? [{ op: "remove", path }] : []) : [{ op: "set", path, value: { written: word.startsWith("#") && spellingOf(now.source) === "yaml" ? `"${word}"` : word } }];
      if (operations.length === 0) return;
      void run(() => editor.edit(operations, { origin: "canvas", keepValid: true })).then((outcome) => {
        setSpoken(outcome.applied ? `Canvas background: ${word === "default" ? "the theme's" : word}.` : `Not changed: ${outcome.message}`);
      });
    },
    [editor, run, viewShown],
  );
  const onLayer = useCallback(
    (how: Layering) => {
      const now = editor?.getState();
      if (!editor || !now?.plan) return;
      const operations = layerOperations(now.plan, now.selection, how);
      const count = styledOf(now.plan, now.selection).length;
      if (operations.length === 0) {
        setSpoken(`${spokenLayering(how, count).replace(/\.$/, "")}: nothing to move past.`);
        return;
      }
      void run(() => editor.edit(operations, { origin: "canvas", keepValid: true })).then((outcome) => {
        setSpoken(outcome.applied ? spokenLayering(how, count) : `Not moved: ${outcome.message}`);
      });
    },
    [editor, run],
  );
  const isGroup = deletable && outlined.length === 1 && Boolean(plan?.views.find((each) => each.id === viewShown)?.appearances.find((each) => `views/${viewShown}/appearances/${each.name}` === selected[0])?.members);
  const board = useMemo(() => (plan ? storyboardOf(plan, place?.story ?? null, diagnostics) : null), [plan, place?.story, diagnostics]);
  const onChooseScene = useCallback(
    (id: string) => {
      if (!place || id === place.scene) return;
      setScene({ story: place.story, scene: id });
      setMomentSource(null);
      setSelected([]);
      editor?.select([]);
    },
    [place, editor],
  );
  const onChooseStory = useCallback(
    (story: string) => {
      const first = plan?.stories.find((each) => each.id === story)?.scenes[0];
      if (!first) return;
      setScene({ story, scene: first.id });
      setMomentSource(null);
      setSelected([]);
      editor?.select([]);
    },
    [plan, editor],
  );
  const onReorder = useCallback(
    (id: string, to: number) => {
      if (!editor || !board) return;
      const card = board.cards.find((each) => each.id === id);
      const operations = reorderOperations(board.story, board.cards.map((each) => each.id), id, to);
      if (!card || operations.length === 0) return;
      void run(() => editor.edit(operations, { origin: "storyboard", keepValid: true })).then((outcome) => {
        setSpoken(outcome.applied ? spokenReorder.dropped(card, to, board.cards.length) : `Not moved: ${outcome.message}`);
      });
    },
    [editor, board, run],
  );

  // The moments of the scene on screen, and the one shown while its action still exists.
  const moments = useMemo(() => (plan ? momentsOf(plan, place) : []), [plan, place?.story, place?.scene]);
  // A row of a list of actions says what the action does, as "In this scene" says it.
  const itemLabels = useMemo((): ReadonlyMap<string, string> => new Map(moments.map((each) => [each.source, each.label])), [moments]);
  const moment = moments.find((each) => each.source === momentSource) ?? null;
  momentTime.current = moment?.endMs ?? null;
  const onChooseMoment = useCallback(
    (source: string | null) => {
      setMomentSource(source);
      setSpoken(spokenMoment(moments.find((each) => each.source === source) ?? null));
      if (source) void showPath(source);
    },
    [moments, showPath],
  );

  // "In this scene" adds an action after the moment shown: for the one box selected, or for
  // the scene with nothing selected. The canvas then shows the moment after it.
  const adding = useMemo((): SceneAdding | null => {
    if (!plan || !place || !editor) return null;
    const shownScene = plan.stories.find((each) => each.id === place.story)?.scenes.find((each) => each.id === place.scene);
    // A scene of a generated layer has no actions in this file to add to.
    if (shownScene && generated(shownScene)) return { where: GENERATED, offered: [] };
    const insertion = insertionAt(place, moment?.source ?? null, moment?.label ?? null);
    const [only] = selected;
    const offered = selected.length === 0 ? sceneActions() : selected.length === 1 && only ? offeredFor(plan, place, only, moment?.endMs ?? null) : null;
    if (!offered) return null;
    return {
      where: insertion.where,
      offered: [
        ...offered.map((each) => ({
        label: each.label,
        run: () => {
          void run(() => editor.edit([addOperation(insertion, each)], { origin: "inspector", keepValid: true })).then((outcome) => {
            if (!outcome.applied) {
              setSpoken(`Not added: ${outcome.message}`);
              return;
            }
            setSpoken(each.done);
            // A wait is time, with no moment of its own; any other action becomes the moment shown.
            if (each.source.startsWith("wait:")) return;
            const now = editor.getState().plan;
            const added = insertion.position === null ? (now ? momentsOf(now, place).at(-1)?.source : undefined) : `${insertion.list}/#${insertion.position}`;
            if (!added) return;
            setMomentSource(added);
            void showPath(added);
          });
        },
      })),
      // With nothing selected, a choice: a new scene in a lane under this one.
      ...(selected.length === 0
        ? [
            {
              label: "Add a choice",
              run: () => {
                const path = `stories/${place.story}/scenes/${place.scene}`;
                void run(async () => {
                  const written = (await editor.locate(`${path}/next`)).start !== null;
                  const made = choiceOperations(plan, place, written);
                  if ("refused" in made) return { made, outcome: null };
                  return { made, outcome: await editor.edit(made.operations, { origin: "inspector", keepValid: true }) };
                }).then(({ made, outcome }) => {
                  if ("refused" in made) {
                    setSpoken(made.refused);
                    return;
                  }
                  if (!outcome?.applied) {
                    setSpoken(`Not added: ${outcome?.message ?? ""}`);
                    return;
                  }
                  setSpoken(made.done);
                  // The canvas and the storyboard go to the new scene, whose text the code shows.
                  setScene({ story: place.story, scene: made.scene });
                  setMomentSource(null);
                  void showPath(`stories/${place.story}/scenes/${made.scene}`);
                });
              },
            },
          ]
        : []),
      ],
    };
  }, [plan, place?.story, place?.scene, editor, moment, selected, run, showPath]);

  const { proposals, accept: acceptProposal } = useProposals(fetching, root, path, Boolean(editor));

  const conflict =
    saveState.kind === "conflict" && saver && editor
      ? {
          message: saveState.message,
          onKeep: () => void saver.keepMine(),
          onTake: saveState.disk
            ? () => {
                const text = saver.takeFile();
                if (text !== null) void run(() => editor.takeFromDisk(text));
              }
            : undefined,
        }
      : undefined;

  // Export image… and the two modes (design 13): from their keys, the menus and the palette.
  const outlinedNow = useRef(outlined);
  outlinedNow.current = outlined;
  const onOutward = useCallback((outward: Outward, keysAsked: readonly string[]) => {
    if (outward === "export") {
      setExporting({ keys: keysAsked });
      return;
    }
    const next = toggled(modesNow.current, outward);
    setModes(next);
    // Only viewing selects nothing and closes what edits, so nothing on screen offers an edit.
    if (outward === "view" && next.viewing) {
      setSelected([]);
      setConnectList(null);
      setDrawerOpen(false);
    }
    setSpoken(modeWords(next, outward));
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !editor) return;
      const outward = outwardOfKey(event);
      if (!outward) return;
      event.preventDefault();
      onOutward(outward, outward === "export" ? outlinedNow.current : []);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [editor, onOutward]);
  const exportShown = exporting !== null && plan !== null && place !== null;

  // The commands of the palette, read only while it is open, so each says whether it applies now.
  const shownStory = plan && place ? plan.stories.find((story) => story.id === place.story) : undefined;
  const playable = path && editor && !diagnostics.some((each) => each.severity === "error") ? playAddress(root, path) : null;
  const commandList =
    editor && paletteOpen
      ? studioCommands({
          canUndo: undoable.canUndo,
          canRedo: undoable.canRedo,
          undo: keys.undo,
          redo: keys.redo,
          save: keys.save,
          selected: outlined.length,
          groupable,
          isGroup,
          clipboard: (verb) => onClipboard(verb, outlined, viewShown),
          remove: () => onDelete(outlined, viewShown),
          group: (ungroup) => onGroup(ungroup, outlined, viewShown),
          layer: onLayer,
          lock: () => onLockKeys(outlined, viewShown, true),
          anyLocked: lockedShown.size > 0,
          unlockAll: () => onLockKeys([...lockedShown], viewShown, false),
          container: oneContainer !== null,
          addLane: () => {
            if (oneContainer) onAddLane(oneContainer, viewShown);
          },
          keep: () => onKeep(outlined, viewShown),
          replaceable: plan !== null && outlined.length === 1 && canReplace(plan, viewShown, outlined[0] ?? ""),
          replace: () => {
            if (outlined[0]) onReplaceStart(outlined[0], viewShown);
          },
          tools: TOOLS,
          chooseTool: (next) => onTool(next as Tool),
          canvas: place ? canvasControl.current : null,
          panels: [
            { name: "code", open: code.open },
            { name: "inspector", open: inspecting.open },
            { name: "storyboard", open: storyboarding.open },
            { name: "layers", open: layersOpen },
          ],
          togglePanel: (name) => {
            if (name === "code") setCode((now) => ({ ...now, open: !now.open }));
            else if (name === "inspector") setInspecting((now) => ({ ...now, open: !now.open }));
            else if (name === "layers") setLayersOpen((now) => !now);
            else setStoryboarding((now) => ({ ...now, open: !now.open }));
          },
          scenes: shownStory ? shownStory.scenes.map((each) => ({ id: each.id, title: sceneTitle(each) })) : [],
          scene: place?.scene ?? null,
          goToScene: onChooseScene,
          showKeys: () => setKeysOpen(true),
          play: playable ? () => window.location.assign(playable) : null,
          home: () => window.location.assign(listAddress(root)),
          theme: theme ? theme.onChange : null,
          outward: { modes, run: (outward) => onOutward(outward, outward === "export" ? outlined : []) },
        })
      : [];

  return (
    <>
      {lost ? <Banner tone="danger">lonely-chart serve does not answer. Start it again; the studio reads the file as soon as it answers.</Banner> : null}
      <Shell
        path={path}
        diagnostics={diagnostics}
        surface={surface}
        tokens={tokens}
        listHref={listAddress(root)}
        playHref={path ? playAddress(root, path) : null}
        code={
          editor
            ? {
                open: code.open,
                width: code.width,
                onOpenChange: (open) => setCode((now) => ({ ...now, open })),
                onWidthChange: (width) => setCode((now) => ({ ...now, width })),
                panel: <CodePanel editor={editor} keys={keys} onMount={onMount} onCursor={onCursor} />,
              }
            : undefined
        }
        save={
          saver
            ? {
                status: statusOf(saveState),
                failure: saveState.kind === "failed" ? saveState.message : undefined,
                onRetry: keys.save,
                conflict,
              }
            : undefined
        }
        onShowProblem={editor ? showProblem : undefined}
        inspector={
          editor
            ? {
                open: inspecting.open,
                width: inspecting.width,
                onOpenChange: (open) => setInspecting((now) => ({ ...now, open })),
                onWidthChange: (width) => setInspecting((now) => ({ ...now, width })),
                panel: (
                  <Inspector
                    inspected={inspected}
                    sections={inspectorSections}
                    onCommit={onInspectorCommit}
                    onShowInCode={(path) => void showPath(path)}
                    onDescribe={describeItem}
                    onItem={onInspectorItem}
                    labels={itemLabels}
                    moments={selected.length === 0 && place ? { moments, current: moment?.source ?? null, onChoose: onChooseMoment } : null}
                    adding={adding}
                    onDelete={deletable ? () => onDelete(outlined, viewShown) : undefined}
                    onGroup={groupable ? () => onGroup(false, outlined, viewShown) : undefined}
                    onUngroup={isGroup ? () => onGroup(true, outlined, viewShown) : undefined}
                  />
                ),
              }
            : undefined
        }
        storyboard={
          editor
            ? {
                open: storyboarding.open,
                height: storyboarding.width,
                onOpenChange: (open) => setStoryboarding((now) => ({ ...now, open })),
                onHeightChange: (width) => setStoryboarding((now) => ({ ...now, width })),
                panel: <StoryboardPanel board={board} current={place?.scene ?? null} onChoose={onChooseScene} onReorder={onReorder} onChooseStory={onChooseStory} onSay={setSpoken} onAddScene={addScene} />,
              }
            : undefined
        }
        drawer={
          editor
            ? {
                open: drawerOpen,
                onOpenChange: setDrawerOpen,
                onWarm: warmDrawer,
                panel: (
                  <AssetDrawer
                    sets={assetSets}
                    drawings={drawings}
                    onWant={wantDrawings}
                    tokens={tokens}
                    onPlace={(set, asset) => (replacing ? replaceWith(set, asset) : placeAsset(set, asset, null, null))}
                    onClose={() => setDrawerOpen(false)}
                    library={library}
                    onPlaceEntry={(entry) => placeEntry(entry, null, null)}
                    onRemoveEntry={removeEntry}
                    replacing={replacing?.title ?? null}
                  />
                ),
              }
            : undefined
        }
        tools={editor ? { tool, onTool, locked, onLock } : undefined}
        firstSteps={stepsPanel}
        proposals={editor ? <Proposals proposals={proposals} canAccept={saveState.kind === "saved"} onAccept={acceptProposal} /> : undefined}
        scene={scene}
        moment={moment ? { timeMs: moment.endMs, label: moment.label } : null}
        layers={editor ? { open: layersOpen, onOpenChange: setLayersOpen, panel: layersPanel } : undefined}
        menu={
          editor ? (
            <MainMenu
              listHref={listAddress(root)}
              playHref={path && !diagnostics.some((each) => each.severity === "error") ? playAddress(root, path) : null}
              theme={theme}
              onShowKeys={() => setKeysOpen(true)}
              outward={{ modes, onOutward: (outward) => onOutward(outward, outward === "export" ? outlined : []) }}
              background={!modes.viewing && viewShown && plan?.views.find((each) => each.id === viewShown)?.kind === "canvas" ? { value: String(plan.views.find((each) => each.id === viewShown)?.properties["background"] ?? "default"), onChange: onBackground } : undefined}
            />
          ) : undefined
        }
        stylePanel={
          editor && styled.length > 0 && styled.length === selected.length ? (
            <StylePanel
              targets={styled}
              used={used}
              onStyle={onStyle}
              onLayer={onLayer}
              onArrange={arrangeable ? (how) => onArrange(how, arrangeable, viewShown) : undefined}
              onDuplicate={() => onClipboard("duplicate", outlined, viewShown)}
              onDelete={() => onDelete(outlined, viewShown)}
              onGroup={groupable || isGroup ? (ungroup) => onGroup(ungroup, outlined, viewShown) : undefined}
              isGroup={isGroup}
            />
          ) : undefined
        }
        selection={editor ? { keys: outlined, spoken, onPick, onPickMany, onMoveStart, handles, onResizeStart, handleKinds, onRouteStart, onBendRemove, onRotateStart, onDelete, onClipboard, onGroup, onArrange, onLayer, onAddConnected, onShape, onSay: setSpoken, connectables, connectList, onConnect, onConnectList, textEdit: textField, onTextStart, onTextEnd, onDropAsset, onAddBox: addBox, onAddText: addText, onAddLine: addLine, onAddSketch: addSketch, onDuplicateMove, onAddFrame, onAddLane, onSpace, onLockKeys, hidden, onDropEntry, onKeep, onReplaceStart, history: { ...undoable, onUndo: keys.undo, onRedo: keys.redo }, control: canvasControl, onKeys: () => setKeysOpen(true) } : undefined}
        commands={editor ? { list: commandList, paletteOpen, onPaletteOpenChange: setPaletteOpen, keysOpen, onKeysOpenChange: setKeysOpen } : undefined}
        modes={editor ? { value: modes, onOutward } : undefined}
      />
      {editor ? (
        <ExportDialog
          isOpen={exportShown}
          onOpenChange={(open) => {
            if (!open) setExporting(null);
          }}
          frame={exportShown ? (canvasControl.current?.frame() ?? null) : null}
          keys={exportShown && exporting.keys.length > 0 ? pictureKeys(plan, viewShown, exporting.keys) : null}
          hidden={hidden}
          theme={exportShown ? themeFromTokens(tokens) : null}
          title={plan?.document.title ?? "Story"}
          scene={((shown) => (shown ? sceneTitle(shown) : ""))(shownStory?.scenes.find((each) => each.id === place?.scene))}
          canCopy={typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function"}
          onSave={(file, name) => saveFile(document, file, name)}
          onCopy={(png) => navigator.clipboard.write([new ClipboardItem({ "image/png": png })])}
        />
      ) : null}
    </>
  );
}
