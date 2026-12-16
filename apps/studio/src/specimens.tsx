// The shell of the studio in each state of design 2, contract 4, as the showroom shows it in
// both themes (the owner's rule: the showroom follows every change). It is rendered to static
// markup in Node when the showroom is built, so the showroom page carries no React; the
// showroom draws the scene of the document states into the empty canvas with the same
// renderer the studio uses.
import type { Connecting, Guides, HandleKinds } from "@lonely-chart/renderer-svg";
import { PlanIndex, frameAt } from "@lonely-chart/visual-runtime";
import type { Described, OfferedSet, Plan, Reported } from "@lonely-chart/contracts";
import { renderToStaticMarkup } from "react-dom/server";

import { type Movable, movable, moveOperations, movedPlan, placedByMove } from "./move.ts";
import { keysOf, spokenSelection } from "./selection.ts";
import { GHOST_OPACITY } from "./canvas.tsx";
import { boundsOf, GRID, snapMove } from "./snap.ts";
import { type Rect, type View, viewedCamera, zoomTo } from "./viewport.ts";
import { CODE_MIN, INSPECTOR_WIDTH, STORYBOARD_HEIGHT, STORYBOARD_MAX, type CodeRegion, type InspectorRegion, type SaveRegion, type ScenePlace, Shell, type StoryboardRegion, type Surface, placeOf } from "./shell.tsx";
import type { Tool } from "./tools.ts";
import { COPY_LEVEL_PIXELS, copyAt, previewRoute } from "./magnet.ts";
import { StoryboardPanel } from "./storyboard-panel.tsx";
import { firstSteps } from "./first-steps.ts";
import { FirstSteps } from "./first-steps-panel.tsx";
import { spokenReorder, storyboardOf } from "./storyboard.ts";
import { type Moment, momentsOf, spokenMoment } from "./moments.ts";
import { inheritedOf, inspectedParts, notDescribable, shortcutsOf } from "./inspector.ts";
import { type InitialParts, Inspector, type SceneAdding } from "./inspector-panel.tsx";
import { insertionAt, offeredFor, sceneActions } from "./scene-actions.ts";
import { MainMenu } from "./main-menu.tsx";
import { StylePanel } from "./style-panel.tsx";
import { styledOf } from "./style.ts";
import { AssetDrawer } from "./asset-drawer.tsx";
import { type LibraryEntry, libraryEntry } from "./library.ts";
import { Button, DialogBody, MenuList, PaletteBody } from "@lonely-chart/design-system";
import { findCommands, studioCommands } from "./commands.ts";
import { FindPanel } from "./find-panel.tsx";
import { findThings } from "./find.ts";
import { ShortcutList } from "./shortcuts-dialog.tsx";
import { LayersPanel } from "./layers-panel.tsx";
import { layersOf } from "./structure.ts";
import { TOOLS } from "./tools.ts";
import { appearanceAt, appearanceSize } from "@lonely-chart/visual-runtime";
import { ContextPad, nodeMenu } from "./context-pad.tsx";
import { ExportShown } from "./export-dialog.tsx";
import { pictureFrame, pictureKeys, pixelsOf } from "./exporting.ts";
import { EDITING_MODES, type Modes } from "./modes.ts";
import { HomePage, type ImportState, ImportReport, type ListState, ReportActions, StartActions, StartForm, type Starting, importTitle } from "./home.tsx";
import { TEMPLATES } from "./templates.ts";
import { PROPOSALS_TITLE, ProposalsBanner, ProposalsBody } from "./proposals-panel.tsx";
import { type ListedProposal, shownProposals } from "./proposals.ts";

/** A state of the shell, rendered: its name and its markup. */
export interface RenderedShellState {
  readonly name: string;
  /**
   * The plan whose scene the showroom draws into its `.studio-stage`: 0 for the document of
   * the states, 1 for the document with a Mermaid view, 2 for the document of the states after
   * the move of `movedDocument`, 3 for it after the drag of `retargetedDocument`, 4 for the
   * document with a choice, 5 for the blank template with one box, 6 for the document of the
   * states with the connector of `styledDocument` styled, 7 for the document of `drawnDocument`,
   * 8 for the document of `routedDocument`, 9 for the containers and lanes of fixture 147,
   * null when the canvas is empty.
   */
  readonly plan: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | null;
  /** The scene of the first story the showroom draws, by its identifier; the first scene when null. */
  readonly scene: string | null;
  /**
   * The text the showroom shows, read only, in the code editor of its `.studio-code-mount`,
   * with its diagnostics; null when the state has no code region.
   */
  readonly code: { readonly text: string; readonly diagnostics: readonly Reported[] } | null;
  /**
   * What is selected: the keys the showroom outlines on its canvas, and the span of the text
   * it selects in its code; null when nothing is.
   */
  readonly selection: ShellSelection | null;
  /** The time of the scene the showroom draws, from its start; the end of the scene when null. */
  readonly timeMs: number | null;
  /** The opacity at which the canvas draws what the moment does not show, as the studio draws it. */
  readonly ghost: number;
  /**
   * What the dialog Export image pictures (design 13): the keys of the things it shows and the
   * region around them, which the showroom draws into its `.studio-export-preview`; null for a
   * state with no dialog.
   */
  readonly picture: { readonly keys: readonly string[]; readonly camera: Rect } | null;
  readonly html: string;
}

/** A selection of a state of the shell: the keys of its nodes, the box with handles, and the span of its text. */
export interface ShellSelection {
  readonly keys: readonly string[];
  /** The key of the box whose handles are drawn, as the studio draws them on one box it can resize; null for none. */
  readonly handles: string | null;
  /** Which of its handles are drawn: those of a route for a connector; those that resize and turn when absent. */
  readonly handleKinds?: HandleKinds | null;
  /** What the canvas draws of a connection under way: the ports of a box, the line of the drag and the box to drop on. */
  readonly connecting?: Connecting | null;
  /** What the canvas draws while a box moves: the grid and the guides of its snap. */
  readonly guides?: Guides | null;
  /** The rectangle of a selection by area under way, in scene units. */
  readonly marquee?: Rect | null;
  /** How the canvas looks at the scene, and the part of it shown, when it is zoomed or moved. */
  readonly view?: View | null;
  readonly camera?: Rect | null;
  readonly from: number;
  readonly to: number;
}

/**
 * How the state "Zoomed in" looks at the scene: Shift 2 with Transport selected, which shows
 * Transport whole with room around it, and the part of the scene that view shows.
 *
 * @example
 * zoomedView(plan); // { view: { zoom: 4, x: 0, y: 0 }, camera: { x: 720, y: 405, width: 480, height: 270 } }
 */
export function zoomedView(plan: Plan): { view: View; camera: Rect } | null {
  const story = plan.stories[0];
  const scene = story?.scenes[0];
  if (!story || !scene) return null;
  const frame = frameAt(new PlanIndex(plan), { story: story.id, path: [scene.id], timeMs: scene.durationMs });
  const box = boundsOf(frame.nodes.filter((node) => node.key === "transport"));
  if (!box) return null;
  const view = zoomTo(frame.camera, box);
  return { view, camera: viewedCamera(frame.camera, view) };
}

/**
 * The picture of the state "Export image": Transport and Session of the first scene at its
 * end, framed by the rules of the dialog; null when the plan has no such scene.
 *
 * @example
 * exportedPicture(plan)?.keys; // ["session", "transport"]
 */
export function exportedPicture(plan: Plan): { readonly keys: readonly string[]; readonly camera: Rect; readonly pixels: { readonly width: number; readonly height: number } } | null {
  const story = plan.stories[0];
  const scene = story?.scenes[0];
  if (!story || !scene) return null;
  const frame = frameAt(new PlanIndex(plan), { story: story.id, path: [scene.id], timeMs: scene.durationMs });
  const picture = pictureFrame(frame, pictureKeys(plan, frame.view, MOVED_KEYS), new Set());
  return picture ? { keys: picture.nodes.map((node) => node.key), camera: picture.camera, pixels: pixelsOf(picture, 2) } : null;
}

/** The drag of the state "Snapping", in scene units: Transport held 7 units right of its column, 6 pixels at half size being 12 units. */
export const SNAPPED_BY = [7, 0] as const;

/**
 * The grid and the guides the canvas draws while Transport is dragged by `SNAPPED_BY` over its
 * column, at half size: it snaps back onto the edges and center of the other layers, and onto
 * the equal gaps above and below it.
 *
 * @example
 * snappingGuides(plan).lines?.length; // 7: three lines of alignment and the gaps either side of it
 */
export function snappingGuides(plan: Plan): Guides {
  const story = plan.stories[0];
  const scene = story?.scenes[0];
  if (!story || !scene) return { grid: GRID, lines: [] };
  const nodes = frameAt(new PlanIndex(plan), { story: story.id, path: [scene.id], timeMs: scene.durationMs }).nodes.filter((node) => node.points.length === 0);
  const moving = nodes.find((node) => node.key === "transport");
  if (!moving) return { grid: GRID, lines: [] };
  const snapped = snapMove(moving, nodes.filter((node) => node !== moving), SNAPPED_BY[0], SNAPPED_BY[1], 12, false);
  return { grid: GRID, lines: snapped.guides };
}

/** Transport, and the layers under it, where the first scene of the OSI model draws them. */
const LAYER = { x: 760, width: 400, height: 100 };
const TRANSPORT_BOX = { ...LAYER, y: 490 };
const UNDER_TRANSPORT = [620, 750, 880].map((y) => ({ ...LAYER, y }));

/**
 * The drag of the state "Connecting": from the right port of Transport to a little outside the
 * right side of Physical, which pulls the end and fixes it to the middle of that side.
 */
export const CONNECTING: Connecting = {
  from: "transport",
  port: "e",
  to: [1172, 926],
  target: "physical",
  side: "right",
  route: previewRoute(TRANSPORT_BOX, { ...LAYER, y: 880 }, "right", UNDER_TRANSPORT.slice(0, 2)),
};

/** The drag of the state "A connector over no box": from the right port of Transport, the copy a drop there adds, level with it. */
const COPY_BOX = copyAt(TRANSPORT_BOX, [1520, 545], COPY_LEVEL_PIXELS);
export const DROPPING: Connecting = { from: "transport", port: "e", to: [1520, 545], target: null, side: null, route: previewRoute(TRANSPORT_BOX, COPY_BOX, null, UNDER_TRANSPORT), ghost: COPY_BOX };

/** The words the state "Finding on the canvas" types. */
export const FIND_QUERY = "trans";

/** The words the state "The command palette" types. */
export const PALETTE_QUERY = "zoom";

/** What a state draws over the canvas: the pad, the menu of the right button, Find, the palette or the keys. */
export type Overlay = "pad" | "menu" | "find" | "palette" | "keys";

/**
 * The commands of the studio as the palette finds them in the showroom, for the words typed:
 * the studio's own list, with Transport selected and nothing to undo.
 */
function paletteItems(query: string) {
  const noop = () => {};
  const canvas = { zoomIn: noop, zoomOut: noop, whole: noop, toSelection: noop, find: noop, selectAll: noop, zoom: () => ({ canIn: true, canOut: true, whole: true }) };
  const commands = studioCommands({
    canUndo: false,
    canRedo: false,
    undo: noop,
    redo: noop,
    save: noop,
    selected: 1,
    groupable: false,
    isGroup: false,
    clipboard: noop,
    remove: noop,
    group: noop,
    layer: noop,
    lock: noop,
    anyLocked: false,
    unlockAll: noop,
    container: false,
    addLane: noop,
    tools: TOOLS,
    chooseTool: noop,
    canvas,
    panels: [],
    togglePanel: noop,
    scenes: [],
    scene: null,
    goToScene: noop,
    showKeys: noop,
    play: noop,
    home: noop,
    theme: null,
  });
  return findCommands(commands, query, []).map(({ command, reason }) => ({ id: command.id, label: command.label, group: command.group, keys: command.keys, reason }));
}

/**
 * What a state draws over the canvas of the OSI Model: the pad of Transport beside its top
 * right, the menu of the right button opened on it, Find on the canvas with its words typed,
 * the command palette, or the dialog of the keys.
 */
function overlayOf(plan: Plan, which: Overlay) {
  const noop = () => {};
  if (which === "find") {
    const story = plan.stories[0];
    const scene = story?.scenes[0];
    const nodes = story && scene ? frameAt(new PlanIndex(plan), { story: story.id, path: [scene.id], timeMs: scene.durationMs }).nodes : [];
    return <FindPanel query={FIND_QUERY} onQueryChange={noop} found={findThings(nodes, FIND_QUERY)} current={0} onNext={noop} onGo={noop} onClose={noop} />;
  }
  if (which === "palette" || which === "keys") {
    return (
      <div className={which === "palette" ? "ds-overlay ds-palette-overlay" : "ds-overlay"}>
        {which === "palette" ? (
          <PaletteBody query={PALETTE_QUERY} onQueryChange={noop} onRun={noop} onClose={noop} items={paletteItems(PALETTE_QUERY)} />
        ) : (
          <div className="ds-modal">
            <DialogBody title="Keys" actions={<Button variant="secondary">Close</Button>}>
              <ShortcutList />
            </DialogBody>
          </div>
        )}
      </div>
    );
  }
  const appearance = plan.views.find((each) => each.id === "stack")?.appearances.find((each) => each.name === "transport");
  const at = appearance ? appearanceAt(appearance) : undefined;
  const size = appearance ? appearanceSize(appearance) : undefined;
  if (!at || !size) return undefined;
  if (which === "pad") {
    return <ContextPad title="Transport" canConnect shape="rectangle" place={{ sceneAt: [at[0] + size[0], at[1]] }} onAddConnected={noop} onConnect={noop} onShape={noop} onDelete={noop} />;
  }
  return (
    <div className="ds-popover studio-menu-shown" data-scene-at={`${at[0] + size[0] * 0.6},${at[1] + size[1] * 0.5}`}>
      <MenuList label="Menu of Transport" items={nodeMenu({ count: 1, connector: false, connectable: true, group: false, replaceable: true, exportable: true })} />
    </div>
  );
}

/**
 * The state "Containers, lanes and layers": fixture 147, a company holding two lanes, with the
 * shop selected and the panel of the layers open, the legend locked in it.
 */
export const STRUCTURED = { file: "a-company/document.lcl.xml", view: "process", key: "process/shop", path: "views/process/appearances/shop" } as const;

/** The panel of the layers of a state: the rows of its view, what is selected, nothing hidden. */
function layersPanelOf(plan: Plan, selected: readonly string[]) {
  const noop = () => {};
  return <LayersPanel rows={layersOf(plan, STRUCTURED.view)} selected={new Set(selected)} hidden={new Set()} onPick={noop} onHide={noop} onLock={noop} onClose={noop} />;
}

/**
 * The library of the state "Your library" (design 12): Transport and Session kept together, and
 * the seven layers, taken from the view of the seven layers of the OSI Model as Add to library
 * keeps them. Only the names, titles and places of the boxes are shown, so their text is left out.
 */
export function libraryShown(plan: Plan): readonly LibraryEntry[] {
  const stack = plan.views.find((view) => view.id === "stack");
  const item = (name: string) => ({ name, title: plan.model.entities.find((entity) => entity.id === name)?.title ?? name, text: "", at: null });
  const layers = (stack?.appearances ?? []).flatMap((each) => (each.entity && each.properties["at"] !== undefined ? [each.entity] : [])).slice(0, 7);
  return [
    libraryEntry(plan, "stack", { items: ["transport", "session"].map(item) }, [], "entry-1", "2026-12-15T10:00:00.000Z"),
    libraryEntry(plan, "stack", { items: layers.map(item) }, [], "entry-2", "2026-12-15T09:00:00.000Z"),
  ];
}

/** The appearance the state "A selection" selects in the OSI Model: Transport, in the view of the seven layers. */
export const SELECTED_PATH = "views/stack/appearances/transport";

/** The appearances the state "Moved" moves together: Transport and Session, of the seven layers. */
export const MOVED_KEYS = ["transport", "session"] as const;
/** How far the state "Moved" moves them, in scene units: a drag of 80 pixels to the right on a canvas at half size. */
export const MOVED_BY = [160, 0] as const;

/**
 * The document after the drag of the state "Moved": its plan, drawn as the canvas draws a move,
 * and its text with the `at` each operation of the move writes. A test of the studio compiles
 * that text and finds the same places.
 *
 * @example
 * movedDocument({ plan, source }).source.includes('<appearance entity="transport" shape="rectangle" at="920, 490"'); // true
 */
export function movedDocument(document: ShellDocument): ShellDocument {
  const story = document.plan.stories[0];
  const scene = story?.scenes[0];
  const nodes = MOVED_KEYS.map((key) => movable(document.plan, scene?.view ?? null, story?.id ?? "", scene?.id ?? "", key)).filter((each): each is Movable => "path" in each);
  let source = document.source;
  for (const [at, node] of nodes.entries()) {
    const operation = moveOperations([node], MOVED_BY[0], MOVED_BY[1])[0];
    const written = operation && "value" in operation && "source" in operation.value ? operation.value.source : "";
    const item = itemOf(source, MOVED_KEYS[at] ?? "");
    source = `${source.slice(0, item.from)}${source.slice(item.from, item.to).replace(`at="${node.at[0]}, ${node.at[1]}"`, `at="${attribute(written)}"`)}${source.slice(item.to)}`;
  }
  return { plan: movedPlan(document.plan, nodes, MOVED_BY[0], MOVED_BY[1]), source };
}

/** The scene, the moment and the box of the state "Moved by its move": the message, after its first move down the sender. */
export const RETARGETED = { scene: "down-the-sender", moment: "stories/main/scenes/down-the-sender/actions/#3", path: "views/hosts/appearances/message", key: "message" } as const;
/** How far the state "Moved by its move" drags the message, in scene units. */
export const RETARGETED_BY = [160, 0] as const;

/**
 * The document after the drag of the state "Moved by its move": at the moment after the first
 * move of the message in Down the sender, a drag of the message changes the `to` of that move,
 * not the `at` of its appearance. Its plan is drawn as the canvas draws the drag, and its text
 * has the `to` the operation writes.
 *
 * @example
 * retargetedDocument({ plan, source }).source.includes('<move target="message" to="720, 270"'); // true
 */
export function retargetedDocument(document: ShellDocument): ShellDocument {
  const story = document.plan.stories[0];
  const scene = story?.scenes.find((each) => each.id === RETARGETED.scene);
  const time = momentsOf(document.plan, { story: story?.id ?? "", scene: RETARGETED.scene }).find((each) => each.source === RETARGETED.moment)?.endMs ?? null;
  const node = movable(document.plan, scene?.view ?? null, story?.id ?? "", RETARGETED.scene, RETARGETED.key, time);
  if (!("mover" in node) || !node.mover) return document;
  const operation = moveOperations([node], RETARGETED_BY[0], RETARGETED_BY[1])[0];
  const written = operation && "value" in operation && "source" in operation.value ? operation.value.source : "";
  const before = `<move target="${RETARGETED.key}" to="${node.at[0]}, ${node.at[1]}"`;
  return { plan: movedPlan(document.plan, [node], RETARGETED_BY[0], RETARGETED_BY[1]), source: document.source.replace(before, `<move target="${RETARGETED.key}" to="${attribute(written)}"`) };
}

/** The boxes the state "A selection by area" takes in its rectangle: Session and Transport, of the seven layers. */
export const AREA_KEYS = ["session", "transport"] as const;
/** The rectangle of the state "A selection by area", in scene units: from above the left of Session to below the right of Transport. */
export const AREA: Rect = { x: 720, y: 330, width: 480, height: 290 };

/** The connector the state "A styled connector" shows, in the scene that draws it, and the style the inspector gave it. */
export const STYLED = { scene: "what-tcp-ip-implements", key: "covers-transport", path: "views/models/appearances/covers-transport", line: "dashed", head: "open", tail: "arrow" } as const;

/** The box whose words the state "Words aligned, Text chosen" stands at its top left, in the scene of {@link STYLED}. */
export const ALIGNED = { key: "tcp-ip-application", path: "views/models/appearances/tcp-ip-application", textAlign: "left", verticalAlign: "top" } as const;

/**
 * The document after the inspector styled the connector of {@link STYLED}: its line dashed, an
 * open arrow at its end and an arrow at its start, and stood the words of the box of
 * {@link ALIGNED} at its top left, in its plan and in its text.
 *
 * @example
 * styledDocument({ plan, source }).source.includes('<appearance relation="covers-transport" connector="straight" line="dashed" head="open" tail="arrow"/>'); // true
 */
export function styledDocument(document: ShellDocument): ShellDocument {
  const written = `<appearance relation="${STYLED.key}" connector="straight"`;
  const box = `<appearance entity="${ALIGNED.key}" shape="rectangle" at="1200, 100" size="460, 360" text="Application: HTTP, DNS, TLS"`;
  const source = document.source
    .replace(`${written}/>`, `${written} line="${STYLED.line}" head="${STYLED.head}" tail="${STYLED.tail}"/>`)
    .replace(`${box}/>`, `${box} text-align="${ALIGNED.textAlign}" vertical-align="${ALIGNED.verticalAlign}"/>`);
  const plan: Plan = {
    ...document.plan,
    views: document.plan.views.map((view) => ({
      ...view,
      appearances: view.appearances.map((each) =>
        each.relation === STYLED.key
          ? { ...each, properties: { ...each.properties, line: STYLED.line, head: STYLED.head, tail: STYLED.tail } }
          : view.id === "models" && each.entity === ALIGNED.key
            ? { ...each, properties: { ...each.properties, "text-align": ALIGNED.textAlign, "vertical-align": ALIGNED.verticalAlign } }
            : each,
      ),
    })),
  };
  return { plan, source };
}

/** What the state "Drawing with the tools" drew in the scene Two hosts: a diamond, and a line drawn by hand around it. */
export const DRAWN = {
  scene: "two-hosts",
  diamond: '<appearance id="same-layer" shape="diamond" at="760, 400" size="400, 240" text="Same layer?" font-family="hand-drawn" fill="soft-yellow" fill-style="hachure" sloppiness="artist"/>',
  sketch:
    '<appearance id="sketch" shape="line" at="711, 347" points="163,18 261,0 354,26 426,68 491,117 509,183 466,243 409,293 333,336 232,341 143,314 61,280 0,227 1,160 37,102 84,45 170,9 270,13" stroke="vermilion" stroke-width="4"/>',
} as const;

/** The diamond of {@link DRAWN}, which the state "The style of a diamond" selects: drawn by hand, its fill hatched and its words handwritten, with the rows Fill, Sloppiness, Edges, Font family and Opacity in the style panel. */
export const DRAWN_PATH = "views/hosts/appearances/same-layer";

/**
 * The document of the states with what the tools of the toolbar draw, in the view of the two
 * hosts: a diamond, from the tool Diamond, and a line drawn by hand around it, from the tool
 * Draw, both revealed with the cable, at the end of the scene Two hosts.
 *
 * @example
 * drawnDocument(source).includes('shape="diamond"'); // true
 */
export function drawnDocument(source: string): string {
  const hosts = source.indexOf('<canvas id="hosts"');
  const end = source.indexOf("      </appearances>", hosts);
  return `${source.slice(0, end)}        ${DRAWN.diamond}\n        ${DRAWN.sketch}\n${source.slice(end)}`.replace('<reveal target="cable"/>', '<reveal target="cable same-layer sketch"/>');
}

/**
 * What the state "Changing the route of a connector" adds to the scene Two hosts: a relation from
 * Transport to the cable, and its connector, an elbow, which goes around the layers under
 * Transport rather than through them, and is selected with the handles of its route.
 */
export const ROUTED = {
  scene: "two-hosts",
  key: "carried-by",
  relation: '<relation id="carried-by" from="transport" to="cable" label="carried by"/>',
  connector: '<appearance relation="carried-by" connector="elbow"/>',
} as const;

/**
 * The document of the state "Changing the route of a connector": the document of the states,
 * with the relation of {@link ROUTED} in its model and its connector in the view of the two
 * hosts, revealed with the cable.
 *
 * @example
 * routedDocument(source).includes('<appearance relation="carried-by" connector="elbow"/>'); // true
 */
export function routedDocument(source: string): string {
  const relations = source.indexOf("    </relations>");
  const withRelation = `${source.slice(0, relations)}      ${ROUTED.relation}\n${source.slice(relations)}`;
  const hosts = withRelation.indexOf('<canvas id="hosts"');
  const end = withRelation.indexOf("      </appearances>", hosts);
  return `${withRelation.slice(0, end)}        ${ROUTED.connector}\n${withRelation.slice(end)}`.replace('<reveal target="cable"/>', `<reveal target="cable ${ROUTED.key}"/>`);
}

/** The span of the text of the connector of {@link STYLED}, or of the box of {@link ALIGNED}. */
function styledItem(source: string, written = `<appearance relation="${STYLED.key}"`): { from: number; to: number } {
  const from = source.indexOf(written);
  return { from, to: source.indexOf("/>", from) + 2 };
}

/** A point as an operation writes it, `[920, 490]`, as an attribute of XML holds it: `920, 490`. */
function attribute(written: string): string {
  return written.replace(/^\[|\]$/g, "");
}

/** The span of the text of the move of the message that the state "Moved by its move" changed. */
function retargetedItem(source: string): { from: number; to: number } {
  const from = source.indexOf(`<move target="${RETARGETED.key}" to="${560 + RETARGETED_BY[0]}`);
  return { from, to: source.indexOf("/>", from) + 2 };
}

/** The span of the text of the first element `<appearance entity="<id>" …/>`. */
function itemOf(source: string, entity: string): { from: number; to: number } {
  const from = source.indexOf(`<appearance entity="${entity}"`);
  return { from, to: source.indexOf("/>", from) + 2 };
}

/** A document the showroom shows the shell around: its plan and its text. */
export interface ShellDocument {
  readonly plan: Plan;
  readonly source: string;
}

/** Where the document with a choice is shown to be, in the state "Lanes of a choice". */
export const CHOICES_PATH = "kubernetes-internals/document.lcl.xml";

/** The path the state "First steps" names for the blank story it shows. */
export const BLANK_PATH = "how-tea-is-made.lcl.xml";

/**
 * The blank template started as How tea is made, with the one box the tool **Box** puts in it,
 * written as the home page and that command write them, for the state "First steps": one
 * step of three done.
 *
 * @example
 * boxedBlank(blank).includes('<reveal target="box"/>'); // true
 */
export function boxedBlank(blank: string): string {
  return blank
    .replace('<document id="blank" title="Blank"', '<document id="how-tea-is-made" title="How tea is made"')
    .replace('<story id="main" title="Blank">', '<story id="main" title="How tea is made">')
    .replace("    <entities/>", '    <entities>\n      <entity id="box" title="Box"/>\n    </entities>')
    .replace("      <appearances/>", '      <appearances>\n        <appearance entity="box" shape="rectangle" at="800, 440" size="320, 200"/>\n      </appearances>')
    .replace("          <actions/>", '          <actions>\n            <reveal target="box"/>\n          </actions>');
}
/** The scene the state "Lanes of a choice" shows: the one that offers the choice. */
export const CHOICES_SCENE = "into-a-pod";

/** Where the document with a Mermaid view is shown to be, in the state that draws it. */
export const MERMAID_PATH = "an-order/document.lcl";

/**
 * The diagnostic of the OSI Model with a `<` typed at the start of its title, which a value
 * of XML cannot hold, as the compiler gives it; a test of the studio compiles that text and
 * compares.
 */
export const BROKEN_TITLE: Reported = {
  code: "LCL-P018",
  severity: "error",
  message: "A value cannot hold `<`. Write `&lt;`.",
  start: { line: 6, column: 35, index: 0, offset: 0 },
  end: { line: 6, column: 36, index: 0, offset: 0 },
  path: null,
  fix: null,
  related: [],
};

const ROOT = "/0123456789abcdef0123456789abcdef/";

/** The OSI Model with a `<` typed at the start of its title, as `BROKEN_TITLE` reports it. */
export function broken(source: string): string {
  return source.replace('title="The OSI model', 'title="<The OSI model');
}

/** A diagnostic placed in `text` by its line and column, as the compiler places it. */
function placed(diagnostic: Reported, text: string): Reported {
  const lines = text.split("\n");
  const index = (line: number, column: number) => lines.slice(0, line - 1).reduce((sum, each) => sum + each.length + 1, 0) + column - 1;
  return {
    ...diagnostic,
    start: { ...diagnostic.start, index: index(diagnostic.start.line, diagnostic.start.column) },
    end: { ...diagnostic.end, index: index(diagnostic.end.line, diagnostic.end.column) },
  };
}

/** What the compiler says the part at `path` of the document `source` may hold. */
export type DescribeIn = (source: string, path: string) => Described;

/**
 * The inspector of a specimen, as the studio shows it for this surface and selection, with the
 * answers of the compiler, each value in the document's spelling; "Advanced" open when asked,
 * and the fields of the action `moment` when nothing is selected.
 */
/** The buttons Delete, Group and Ungroup of the inspector, offered as the studio offers them for this selection. */
function selectionButtons(plan: Plan | null, selection: readonly string[]): { onDelete?: () => void; onGroup?: () => void; onUngroup?: () => void } {
  const appearances = selection.length > 0 && selection.every((each) => /^views\/[^/]+\/appearances\/[^/]+$/.test(each));
  if (!plan || !appearances) return {};
  const [only] = selection;
  const parts = only?.split("/") ?? [];
  const group = selection.length === 1 && plan.views.find((view) => view.id === parts[1])?.appearances.find((each) => each.name === parts[3])?.members !== undefined;
  return { onDelete: () => {}, ...(selection.length >= 2 ? { onGroup: () => {} } : {}), ...(group ? { onUngroup: () => {} } : {}) };
}

function inspectorRegion(
  surface: Surface,
  source: string,
  selection: readonly string[],
  describe: DescribeIn,
  advancedOpen = false,
  moment: string | null = null,
  scene: string | null = null,
  parts: OpenParts | null = null,
): InspectorRegion {
  const plan = surface.kind === "document" ? surface.plan : null;
  const place = plan ? placeOf(plan, sceneOf(plan, scene)) : null;
  const chosen = plan && place && moment ? (momentsOf(plan, place).find((each) => each.source === moment) ?? null) : null;
  // With nothing selected, the action chosen in "In this scene" shows its fields, as in the studio.
  const inspected = notDescribable(surface) ?? (plan ? inspectedParts(plan, selection, place, selection.length === 0 ? chosen : null) : null);
  const timeMs = chosen?.endMs ?? null;
  const sections =
    plan && inspected && !("message" in inspected)
      ? inspected.parts.map((part) => ({
          part,
          described: describe(source, part.path),
          inherited: inheritedOf(plan, part.path),
          shortcuts: [
            ...[place ? placedByMove(plan, place.story, place.scene, part.path, timeMs) : null].flatMap((placed) => (placed ? [{ label: "Show the move", note: placed.note, run: () => {} }] : [])),
            ...shortcutsOf(plan, part.path).map((shortcut) => ({ label: shortcut.label, note: shortcut.note, run: () => {} })),
          ],
        }))
      : [];
  return {
    open: true,
    width: INSPECTOR_WIDTH,
    onOpenChange: () => {},
    onWidthChange: () => {},
    panel: (
      <Inspector
        inspected={inspected}
        sections={sections}
        onCommit={async () => null}
        advancedOpen={advancedOpen}
        labels={new Map(plan ? momentsOf(plan, place).map((each) => [each.source, each.label]) : [])}
        initial={parts ? initialParts(source, describe, parts) : undefined}
        moments={plan && selection.length === 0 ? { moments: momentsOf(plan, place), current: moment, onChoose: () => {} } : null}
        {...selectionButtons(plan, selection)}
        adding={plan && place ? addingOf(plan, place, selection, moment) : null}
      />
    ),
  };
}

/** A list of parts a state shows open: its part and key, the item opened, or the list as text. */
interface OpenParts {
  readonly part: string;
  readonly key: string;
  readonly item?: number;
  readonly asText?: boolean;
}

/** The list of a state as the inspector stands at first, with the description of the item opened, which the studio would ask for. */
function initialParts(source: string, describe: DescribeIn, parts: OpenParts): InitialParts {
  const items = describe(source, parts.part).description?.keys.find((each) => each.name === parts.key)?.items ?? [];
  const opened = parts.item === undefined ? undefined : items[parts.item];
  return {
    field: `${parts.part}/${parts.key}`,
    ...(parts.item === undefined ? {} : { item: parts.item }),
    ...(parts.asText ? { asText: true } : {}),
    ...(opened ? { described: describe(source, opened.fields) } : {}),
  };
}

/** The scene whose actions the state "A list of parts" opens, and the `together` it opens, the fifth action. */
const PARTS_SCENE = "down-the-sender";
export const OPENED_PARTS: OpenParts = { part: `stories/main/scenes/${PARTS_SCENE}`, key: "actions", item: 4 };
/** The view whose appearances the state "A list of parts as text" shows as XML. */
export const PARTS_AS_TEXT: OpenParts = { part: "views/stack", key: "appearances", asText: true };

/** What "In this scene" offers to add in a state: for the one box selected, or for the scene. */
function addingOf(plan: Plan, place: ScenePlace, selection: readonly string[], moment: string | null): SceneAdding | null {
  const shown = momentsOf(plan, place).find((each) => each.source === moment) ?? null;
  const [only] = selection;
  const offered = selection.length === 0 ? sceneActions() : selection.length === 1 && only ? offeredFor(plan, place, only, shown?.endMs ?? null) : null;
  const labels = [...(offered ?? []).map((each) => each.label), ...(selection.length === 0 ? ["Add a choice"] : [])];
  return offered ? { where: insertionAt(place, shown?.source ?? null, shown?.label ?? null).where, offered: labels.map((label) => ({ label, run: () => {} })) } : null;
}

/** The action of the state "A moment of the scene": the reveal of Transport, the fifth of the first scene. */
const MOMENT = "stories/main/scenes/seven-layers/actions/#5";

/** The scene `scene` of the first story of the plan, as the shell takes a chosen scene; null for the first scene. */
function sceneOf(plan: Plan, scene: string | null): ScenePlace | null {
  const story = plan.stories[0];
  return scene && story ? { story: story.id, scene } : null;
}

/** The moment after the action `source` of the scene `scene`, or null when the plan has no such action. */
function momentOf(plan: Plan, source: string = MOMENT, scene: string | null = null): Moment | null {
  return momentsOf(plan, placeOf(plan, sceneOf(plan, scene))).find((each) => each.source === source) ?? null;
}

/** The moment a state's canvas shows, as the shell takes it. */
function momentShown(plan: Plan, source: string, scene: string | null): { timeMs: number; label: string } | null {
  const moment = momentOf(plan, source, scene);
  return moment ? { timeMs: moment.endMs, label: moment.label } : null;
}

/** The card the state "Moving a scene" holds: the last scene, carried two places to the left. */
const PICKED = { scene: "what-tcp-ip-implements", at: 3 };

/** What the studio says when the card of {@link PICKED} is picked up. */
function pickedSpoken(plan: Plan): string {
  const board = storyboardOf(plan, null, []);
  const card = board?.cards.find((each) => each.id === PICKED.scene);
  return card && board ? spokenReorder.picked(card, board.cards.length) : "";
}

/** The storyboard of a specimen: the cards of the first story, the first scene shown, and a card held when asked. */
function storyboardRegion(surface: Surface, diagnostics: readonly Reported[], picked: { scene: string; at: number } | null, scene: string | null = null, height: number = STORYBOARD_HEIGHT): StoryboardRegion {
  const plan = surface.kind === "document" ? surface.plan : null;
  const board = plan ? storyboardOf(plan, null, diagnostics) : null;
  return {
    open: true,
    height,
    onOpenChange: () => {},
    onHeightChange: () => {},
    panel: <StoryboardPanel board={board} current={plan ? (placeOf(plan, sceneOf(plan, scene))?.scene ?? null) : null} onChoose={() => {}} onReorder={() => {}} onChooseStory={() => {}} onSay={() => {}} onAddScene={() => {}} initialPicked={picked} />,
  };
}

/** The code region of a specimen: open at its narrowest, with a mount the showroom fills. */
const CODE_REGION: CodeRegion = { open: true, width: CODE_MIN, onOpenChange: () => {}, onWidthChange: () => {}, panel: <div className="studio-code-mount" /> };

/**
 * The proposals of an agent the showroom shows for the OSI story: one ready, written by
 * `lonely-chart mcp` over a copy of the golden presentation on 2026-12-14, and one whose
 * document changed since, with the sentence `serve` gives.
 */
export const PROPOSED: readonly ListedProposal[] = [
  {
    name: "document-7bfd0b32d06d.json",
    summary: "Say that the transport layer carries data from one end to the other.",
    operations: 1,
    state: "ready",
    diff: "--- a/document.lcl.xml\n+++ b/document.lcl.xml\n@@ -22,7 +22,7 @@\n       <entity id=\"session\" title=\"Session\">\n         <description>The dialogue between two programs</description>\n       </entity>\n-      <entity id=\"transport\" title=\"Transport\">\n+      <entity id=\"transport\" title=\"Transport, end to end\">\n         <description>Delivery from one program to another</description>\n       </entity>\n       <entity id=\"network\" title=\"Network\">\n",
    message: null,
  },
  {
    name: "document-2f61c0de9a47.json",
    summary: "Name the layers of TCP/IP after the RFC that defines them.",
    operations: 4,
    state: "changed",
    diff: null,
    message: "`osi-model/document.lcl.xml` changed since the proposal was written, so its operations may no longer mean what they meant. Nothing was written. Ask the agent for a new proposal over the document as it is now.",
  },
];

/**
 * The proposals of a state: the banner, and with `reviewed` the dialog drawn open over the
 * shell, as Review opens it.
 */
function proposalsShown(proposals: readonly ListedProposal[], reviewed: boolean) {
  const shown = shownProposals(proposals);
  return (
    <>
      <ProposalsBanner shown={shown} onReview={() => {}} />
      {reviewed ? (
        <div className="ds-overlay">
          <div className="ds-modal">
            <DialogBody title={PROPOSALS_TITLE} actions={<Button variant="secondary">Close</Button>}>
              <ProposalsBody shown={shown} canAccept said={null} accepting={null} onAccept={() => {}} />
            </DialogBody>
          </div>
        </div>
      ) : null}
    </>
  );
}

/**
 * Every state of the shell around `document`, the document the showroom draws: no document,
 * the opening after 300 milliseconds, a document that could not be opened, one that does not
 * compile, one on the canvas beside its code, one with a selection, two boxes just moved
 * together, one whose text stopped parsing, a write that
 * failed, and a file that changed on disk while text was unsaved. With `mermaid`, a document
 * whose view is drawn from a Mermaid file, a last state shows it on the canvas, as the studio
 * draws it from the text `serve` reads.
 *
 * @example
 * renderShellStates({ document: { plan, source } }).map((state) => state.name)[0]; // "No document"
 */
export function renderShellStates(options: {
  readonly document: ShellDocument;
  readonly path?: string;
  readonly mermaid?: ShellDocument;
  /** A document whose story offers a choice, for a last state that shows the lanes of the storyboard. */
  readonly choices?: ShellDocument;
  /** The compiler's `describe`, for the inspector of each state with a document; without it the states have no inspector. */
  readonly describe?: DescribeIn;
  /** The compiler's asset sets, for the button Assets of each state with a document and a state with the drawer open. */
  readonly assetSets?: readonly OfferedSet[];
  /** The document of the states with what the tools drew, {@link drawnDocument}, compiled. */
  readonly drawn?: ShellDocument;
  /** The document of the state with a connector's route changing, {@link routedDocument}, compiled. */
  readonly routed?: ShellDocument;
  /** The containers, lanes and lock of fixture 147, compiled, for the state that shows them with the panel of the layers. */
  readonly structured?: ShellDocument;
  /** The blank template with one box added, {@link boxedBlank}, for a state that shows the first steps under way. */
  readonly blank?: ShellDocument;
}): RenderedShellState[] {
  const { plan, source } = options.document;
  const moved = movedDocument(options.document);
  const movedPaths = MOVED_KEYS.map((key) => `views/stack/appearances/${key}`);
  const retargeted = retargetedDocument(options.document);
  const styled = styledDocument(options.document);
  const areaPaths = AREA_KEYS.map((key) => `views/stack/appearances/${key}`);
  const path = options.path ?? "osi-model/document.lcl.xml";
  const brokenText = broken(source);
  const error = placed(BROKEN_TITLE, brokenText);
  const saved: SaveRegion = { status: "saved", onRetry: () => {} };
  const states: Array<{
    name: string;
    path: string | null;
    surface: Surface;
    diagnostics?: readonly Reported[];
    plan?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    /** Whether the lock of the toolbar keeps the tool in use. */
    locked?: boolean;
    /** The paths the inspector describes; the selection's when absent. */
    inspected?: readonly string[];
    spoken?: string;
    code?: { text: string; diagnostics: readonly Reported[] };
    save?: SaveRegion;
    selection?: ShellSelection;
    /** Whether the inspector shows "Advanced" open. */
    advanced?: boolean;
    /** The card the storyboard holds, picked up by the keyboard. */
    picked?: { scene: string; at: number };
    /** The action after which the canvas stands, chosen in "In this scene". */
    moment?: string;
    /** The scene chosen in the storyboard; the first scene when absent. */
    scene?: string;
    /** How tall the storyboard stands, in pixels; its default when absent. */
    storyboardHeight?: number;
    /** Whether the asset drawer is open over the canvas. */
    drawer?: boolean;
    /** The tool chosen in the toolbar over the canvas; Selection when absent. */
    tool?: Tool;
    /** The words in the drawer's search field. */
    drawerQuery?: string;
    /** The sets whose bundles did not reach the compiler, shown not loaded in the drawer. */
    drawerAbsent?: readonly string[];
    /** Whether the first steps show over the canvas. */
    steps?: boolean;
    /** The list of parts the inspector shows open. */
    parts?: OpenParts;
    /** The proposals of an agent, and whether their dialog is open. */
    proposals?: { readonly listed: readonly ListedProposal[]; readonly reviewed: boolean };
    /** What stands over the canvas: the pad of the box selected, or the menu of the right button. */
    overlay?: Overlay;
    /** Whether the panel of the layers is open over the canvas. */
    layers?: boolean;
    /** Whether the drawer shows the author's library (design 12). */
    library?: boolean;
    /** The words of the box the drawer is opened to replace (design 12, decision 5). */
    replacing?: string;
    /** Whether the dialog Export image is open over the studio (design 13, decision 1). */
    exporting?: boolean;
    /** The modes of the studio; editing with every panel when absent (design 13). */
    modes?: Modes;
  }> = [
    { name: "No document", path: null, surface: { kind: "no-document" } },
    { name: "Opening, after 300 ms", path, surface: { kind: "loading", path } },
    {
      name: "Could not be opened",
      path: "drafts/payment.lcl",
      surface: { kind: "failed", message: "There is no document drafts/payment.lcl in the folder that lonely-chart serve serves." },
    },
    { name: "Does not compile", path, surface: { kind: "document", plan: null, parses: false }, diagnostics: [error], code: { text: brokenText, diagnostics: [error] }, save: { status: "saving", onRetry: () => {} } },
    { name: "On the canvas", path, surface: { kind: "document", plan, parses: true }, code: { text: source, diagnostics: [] }, save: saved },
    {
      name: "A selection",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...itemOf(source, "transport") },
    },
    {
      name: "Moved",
      path,
      surface: { kind: "document", plan: moved.plan, parses: true },
      plan: 2,
      code: { text: moved.source, diagnostics: [] },
      save: { status: "saving", onRetry: () => {} },
      selection: { keys: movedPaths.flatMap((each) => keysOf(plan, each)), handles: null, ...itemOf(moved.source, "transport") },
      spoken: "Moved Transport to 920, 490; Session to 920, 360.",
    },
    {
      name: "A selection by area",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: areaPaths.flatMap((each) => keysOf(plan, each)), handles: null, marquee: AREA, ...itemOf(source, "session") },
      inspected: areaPaths,
      spoken: "Session and Transport are selected.",
    },
    {
      name: "A styled connector",
      path,
      surface: { kind: "document", plan: styled.plan, parses: true },
      plan: 6,
      scene: STYLED.scene,
      code: { text: styled.source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(styled.plan, STYLED.path), handles: null, ...styledItem(styled.source) },
      inspected: [STYLED.path],
      spoken: `Changed start of ${STYLED.key} to ${STYLED.tail}.`,
    },
    {
      name: "Words aligned, Text chosen",
      path,
      surface: { kind: "document", plan: styled.plan, parses: true },
      plan: 6,
      scene: STYLED.scene,
      tool: "text",
      code: { text: styled.source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(styled.plan, ALIGNED.path), handles: null, ...styledItem(styled.source, `<appearance entity="${ALIGNED.key}"`) },
      inspected: [ALIGNED.path],
      spoken: "Text: click where the words go, or press Enter to put them in the middle.",
    },
    {
      name: "Inspector, advanced",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...itemOf(source, "transport") },
      advanced: true,
    },
    {
      name: "Moving a scene",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      picked: PICKED,
      spoken: pickedSpoken(plan),
    },
    {
      name: "A moment of the scene",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      moment: MOMENT,
      spoken: spokenMoment(momentOf(plan)),
    },
    {
      name: "Moved by its move",
      path,
      surface: { kind: "document", plan: retargeted.plan, parses: true },
      plan: 3,
      code: { text: retargeted.source, diagnostics: [] },
      save: { status: "saving", onRetry: () => {} },
      scene: RETARGETED.scene,
      moment: RETARGETED.moment,
      selection: { keys: keysOf(plan, RETARGETED.path), handles: null, ...retargetedItem(retargeted.source) },
      spoken: `Moved The message to ${560 + RETARGETED_BY[0]}, ${270 + RETARGETED_BY[1]}, the end of its move.`,
    },
    {
      name: "Connecting",
      path,
      surface: { kind: "document", plan, parses: true },
      save: saved,
      // From a box under the pointer, with nothing selected and the code folded.
      inspected: [],
      selection: { keys: [], handles: null, connecting: CONNECTING, from: 0, to: 0 },
    },
    {
      name: "Making from a box",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      spoken: "Added transport-2 below Transport, connected.",
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", connecting: { from: "transport" }, ...itemOf(source, "transport") },
      overlay: "pad",
    },
    {
      name: "The menu of the right button",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...itemOf(source, "transport") },
      overlay: "menu",
    },
    {
      name: "Finding on the canvas",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      spoken: "1 of 1: 4 Transport.",
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...itemOf(source, "transport") },
      overlay: "find",
    },
    {
      name: "The command palette",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...itemOf(source, "transport") },
      overlay: "palette",
    },
    {
      name: "The keys",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      overlay: "keys",
    },
    {
      name: "Snapping",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: null, guides: snappingGuides(plan), ...itemOf(source, "transport") },
    },
    {
      name: "Zoomed in",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...(zoomedView(plan) ?? {}), ...itemOf(source, "transport") },
      spoken: "Zoom 400%, on what is selected.",
    },
    { name: "Last plan kept", path, surface: { kind: "document", plan, parses: false }, diagnostics: [error], code: { text: brokenText, diagnostics: [error] }, save: saved },
    {
      name: "Not saved",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: { status: "not-saved", failure: "The studio cannot reach lonely-chart serve. Start it again; the studio saves when it answers.", onRetry: () => {} },
    },
    {
      name: "Changed on disk",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: { status: "not-saved", onRetry: () => {}, conflict: { message: "The file changed on disk since the studio read it.", onKeep: () => {}, onTake: () => {} } },
    },
    ...(options.describe
      ? [
          {
            name: "A list of parts",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            scene: PARTS_SCENE,
            advanced: true,
            parts: OPENED_PARTS,
          },
          {
            name: "A list of parts as text",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            advanced: true,
            parts: PARTS_AS_TEXT,
          },
        ]
      : []),
    ...(options.mermaid
      ? [
          {
            name: "A Mermaid view",
            path: MERMAID_PATH,
            surface: { kind: "document", plan: options.mermaid.plan, parses: true } as const,
            plan: 1 as const,
            code: { text: options.mermaid.source, diagnostics: [] },
            save: saved,
          },
        ]
      : []),
    ...(options.choices
      ? [
          {
            name: "Lanes of a choice",
            path: CHOICES_PATH,
            surface: { kind: "document", plan: options.choices.plan, parses: true } as const,
            plan: 4 as const,
            code: { text: options.choices.source, diagnostics: [] },
            save: saved,
            scene: CHOICES_SCENE,
            storyboardHeight: STORYBOARD_MAX,
          },
        ]
      : []),
    ...(options.assetSets
      ? [
          {
            name: "Asset drawer",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            drawer: true,
            spoken: "Placed Cylinder as cylinder at 900, 492, and imported lonely-chart/shapes.",
          },
          {
            name: "Asset drawer, searched",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            drawer: true,
            drawerQuery: "database",
          },
          {
            name: "Asset drawer, a set that did not arrive",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            drawer: true,
            drawerAbsent: ["lonely-chart/icons"],
          },
        ]
      : []),
    ...(options.blank
      ? [
          {
            name: "First steps",
            path: BLANK_PATH,
            surface: { kind: "document", plan: options.blank.plan, parses: true } as const,
            plan: 5 as const,
            code: { text: options.blank.source, diagnostics: [] },
            save: saved,
            steps: true,
            spoken: "Added Box at 800, 440. Press Enter to write its words, or A to connect it.",
          },
        ]
      : []),
    { name: "First steps, all done", path, surface: { kind: "document", plan, parses: true }, code: { text: source, diagnostics: [] }, save: saved, steps: true },
    ...(options.drawn
      ? [
          {
            name: "Drawing with the tools",
            path,
            surface: { kind: "document", plan: options.drawn.plan, parses: true } as const,
            plan: 7 as const,
            scene: DRAWN.scene,
            tool: "draw" as const,
            locked: true,
            code: { text: options.drawn.source, diagnostics: [] },
            save: saved,
            spoken: "Added a line drawn by hand, of 18 points.",
          },
          {
            name: "The style of a diamond",
            path,
            surface: { kind: "document", plan: options.drawn.plan, parses: true } as const,
            plan: 7 as const,
            scene: DRAWN.scene,
            code: { text: options.drawn.source, diagnostics: [] },
            save: saved,
            selection: { keys: keysOf(options.drawn.plan, DRAWN_PATH), handles: "hosts/same-layer", ...styledItem(options.drawn.source, '<appearance id="same-layer"') },
            inspected: [DRAWN_PATH],
            spoken: "Sloppiness: Artist.",
          },
        ]
      : []),
    ...(options.routed
      ? [
          {
            name: "Changing the route of a connector",
            path,
            surface: { kind: "document", plan: options.routed.plan, parses: true } as const,
            plan: 8 as const,
            scene: ROUTED.scene,
            inspected: [`views/hosts/appearances/${ROUTED.key}`],
            code: { text: options.routed.source, diagnostics: [] },
            save: saved,
            selection: { keys: [ROUTED.key], handles: ROUTED.key, handleKinds: { route: true }, ...styledItem(options.routed.source, ROUTED.connector) },
            spoken: "Connected the end of carried by to The cable between the two hosts.",
          },
        ]
      : []),
    ...(options.structured
      ? [
          {
            name: "Containers, lanes and layers",
            path: STRUCTURED.file,
            surface: { kind: "document", plan: options.structured.plan, parses: true } as const,
            plan: 9 as const,
            inspected: [STRUCTURED.path],
            code: { text: options.structured.source, diagnostics: [] },
            save: saved,
            selection: { keys: [STRUCTURED.key], handles: STRUCTURED.key, ...styledItem(options.structured.source, '<appearance id="shop"') },
            spoken: "Moved Pay into The shop.",
            layers: true,
          },
        ]
      : []),
    ...(options.assetSets
      ? [
          {
            name: "Your library",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            drawer: true,
            library: true,
            spoken: "Kept Transport and Session in your library. Open Assets to place it in any document.",
          },
          {
            name: "Replace with an asset",
            path,
            surface: { kind: "document", plan, parses: true } as const,
            code: { text: source, diagnostics: [] },
            save: saved,
            selection: { keys: keysOf(plan, SELECTED_PATH), handles: "transport", ...itemOf(source, "transport") },
            drawer: true,
            drawerQuery: "cylinder",
            replacing: "Transport",
            spoken: "Choose a drawing for Transport in the drawer. Escape keeps it as it is.",
          },
        ]
      : []),
    {
      name: "A connector over no box",
      path,
      surface: { kind: "document", plan, parses: true },
      save: saved,
      // From a box under the pointer, with nothing selected and the code folded.
      inspected: [],
      selection: { keys: [], handles: null, connecting: DROPPING, from: 0, to: 0 },
    },
    {
      name: "Export image",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      inspected: movedPaths,
      selection: { keys: [...MOVED_KEYS], handles: null, ...itemOf(source, "transport") },
      exporting: true,
    },
    {
      name: "Only viewing",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      modes: { zen: false, viewing: true },
      spoken: "View only: the canvas moves and zooms, and nothing edits. Alt R edits again.",
    },
    {
      name: "Without panels",
      path,
      surface: { kind: "document", plan, parses: true },
      code: { text: source, diagnostics: [] },
      save: saved,
      modes: { zen: true, viewing: false },
      spoken: "The panels are hidden. Alt Z shows them.",
    },
    { name: "Proposals of an agent", path, surface: { kind: "document", plan, parses: true }, code: { text: source, diagnostics: [] }, save: saved, proposals: { listed: PROPOSED, reviewed: false } },
    { name: "Proposals, reviewed", path, surface: { kind: "document", plan, parses: true }, code: { text: source, diagnostics: [] }, save: saved, proposals: { listed: PROPOSED, reviewed: true } },
  ];
  const pictured = exportedPicture(plan);
  return states.map((state) => {
    const selectedPaths = state.inspected ?? (state.name === "Moved" ? movedPaths : state.name === "Moved by its move" ? [RETARGETED.path] : state.selection ? [SELECTED_PATH] : []);
    const shownPlan = state.surface.kind === "document" ? state.surface.plan : null;
    const styled = state.selection && shownPlan ? styledOf(shownPlan, selectedPaths) : [];
    return {
    name: state.name,
    plan: state.surface.kind === "document" && state.surface.plan !== null ? (state.plan ?? 0) : null,
    code: state.code ?? null,
    selection: state.selection ?? null,
    scene: state.scene ?? null,
    timeMs: state.moment ? (momentOf(plan, state.moment, state.scene ?? null)?.endMs ?? null) : null,
    ghost: GHOST_OPACITY,
    picture: state.exporting && pictured ? { keys: pictured.keys, camera: pictured.camera } : null,
    html: renderToStaticMarkup(
      <Shell
        path={state.path}
        diagnostics={state.diagnostics ?? []}
        surface={state.surface}
        tokens={null}
        listHref={ROOT}
        playHref={state.path ? `${ROOT}play/${state.path}` : null}
        code={state.code ? CODE_REGION : undefined}
        save={state.save}
        onShowProblem={state.code ? () => {} : undefined}
        inspector={
          state.code && options.describe
            ? inspectorRegion(
                state.surface,
                state.code.text,
                selectedPaths,
                options.describe,
                state.advanced ?? false,
                state.moment ?? null,
                state.scene ?? null,
                state.parts ?? null,
              )
            : undefined
        }
        scene={state.scene ? sceneOf(plan, state.scene) : null}
        moment={state.moment ? momentShown(plan, state.moment, state.scene ?? null) : null}
        tools={state.code ? { tool: state.tool ?? "select", onTool: () => {}, locked: state.locked ?? false, onLock: () => {} } : undefined}
        menu={state.code ? <MainMenu listHref={ROOT} playHref={state.path ? `${ROOT}play/${state.path}` : null} theme={{ value: "system", onChange: () => {} }} onShowKeys={() => {}} /> : undefined}
        commands={state.code ? { list: [], paletteOpen: false, onPaletteOpenChange: () => {}, keysOpen: false, onKeysOpenChange: () => {} } : undefined}
        stylePanel={
          styled.length > 0 && styled.length === selectedPaths.length ? (
            <StylePanel targets={styled} onStyle={() => {}} onLayer={() => {}} onArrange={styled.length > 1 ? () => {} : undefined} onDuplicate={() => {}} onDelete={() => {}} onGroup={styled.length > 1 ? () => {} : undefined} />
          ) : undefined
        }
        proposals={state.proposals ? proposalsShown(state.proposals.listed, state.proposals.reviewed) : undefined}
        overlay={state.overlay ? overlayOf(plan, state.overlay) : state.exporting ? <ExportShown pixels={pictured?.pixels ?? null} /> : undefined}
        modes={state.code ? { value: state.modes ?? EDITING_MODES, onOutward: () => {} } : undefined}
        layers={state.code ? { open: state.layers ?? false, onOpenChange: () => {}, panel: state.layers && shownPlan ? layersPanelOf(shownPlan, state.selection?.keys ?? []) : null } : undefined}
        firstSteps={state.steps && state.surface.kind === "document" && state.surface.plan ? <FirstSteps steps={firstSteps(state.surface.plan)} folded={false} onFold={() => {}} onOpen={() => {}} onClose={() => {}} /> : undefined}
        drawer={state.code && options.assetSets ? { open: state.drawer ?? false, onOpenChange: () => {}, panel: <AssetDrawer sets={absentSets(options.assetSets, state.drawerAbsent)} onPlace={() => {}} onClose={() => {}} initialQuery={state.drawerQuery ?? ""} library={state.library ? libraryShown(plan) : undefined} onPlaceEntry={() => {}} onRemoveEntry={() => {}} replacing={state.replacing ?? null} /> } : undefined}
        storyboard={state.code ? storyboardRegion(state.surface, state.diagnostics ?? [], state.picked ?? null, state.scene ?? null, state.storyboardHeight) : undefined}
        selection={
          state.code
            ? {
                keys: state.selection?.keys ?? [],
                spoken: state.spoken ?? (state.selection ? spokenSelection(plan, [SELECTED_PATH]) : ""),
                onPick: () => {},
                ...(state.selection?.view ? { initialView: state.selection.view } : {}),
              }
            : undefined
        }
      />,
    ),
    };
  });
}

/** A state of the home page, rendered: its name and its markup, whose pictures the showroom draws. */
export interface RenderedHomeState {
  readonly name: string;
  readonly html: string;
}

/** The time the showroom's home page says its times from. */
const HOME_NOW = Date.UTC(2026, 11, 12, 12, 0, 0);

/**
 * Every state of the home page (design 10, build step 11): the templates with the documents
 * of a folder, a folder with no document, the list read slowly and failing, one file served,
 * and the dialog that starts a story from a template, drawn open over the page.
 *
 * @example
 * renderHomeStates().map((state) => state.name)[0]; // "Templates and documents"
 */
export function renderHomeStates(): RenderedHomeState[] {
  const minutes = (count: number) => HOME_NOW - count * 60_000;
  const listed: ListState = {
    kind: "list",
    folder: "stories",
    creates: true,
    total: 2,
    documents: [
      { path: "osi-model/document.lcl.xml", title: "The OSI model, and what TCP/IP implements", errors: 0, readable: true, modified: minutes(5) },
      { path: "drafts/payments.lcl", title: null, errors: 2, readable: true, modified: minutes(60 * 26) },
    ],
  };
  const empty: ListState = { kind: "list", folder: "stories", creates: true, total: 0, documents: [] };
  const template = TEMPLATES[1] ?? TEMPLATES[0];
  if (!template) return [];
  const starting: Starting = { template, title: "How a café takes an order", touched: true, busy: false, failure: null };
  const page = (list: ListState, importing: ImportState | null = null) => (
    <HomePage list={list} plans={{}} tokens={null} root={ROOT} now={HOME_NOW} starting={null} onStart={() => {}} onTitle={() => {}} onCancel={() => {}} onCreate={() => {}} onRetry={() => {}} importing={importing} onImport={() => {}} />
  );
  const imported: ImportState = {
    kind: "imported",
    file: "Payment lifecycle.lcpkg",
    folder: "payment-lifecycle",
    path: "payment-lifecycle/document.lcl",
    files: ["diagrams/capture.mmd", "document.lcl", "libraries/acme/billing/library.lcl"],
    title: "The life of a payment",
    errors: 0,
    warnings: [{ code: "LCL-R031", severity: "warning", entry: "manifest.yaml", message: "The bundle was written with the library `lonely-chart/networking` 0.0.9, and this compiler holds 0.1.0. Check that the story still shows what its author meant." }],
    writtenBy: "lonely-chart 0.1.0",
  };
  const refused: ImportState = {
    kind: "refused",
    file: "payments.lcpkg",
    refusals: [{ code: "LCL-R024", severity: "error", entry: "document.lcl", message: "Its SHA-256 is not the one the manifest gives, so the file changed after it was packed." }],
  };
  const states: Array<{ name: string; list: ListState; dialog?: Starting; importing?: ImportState }> = [
    { name: "Templates and documents", list: listed },
    { name: "No document yet", list: empty },
    { name: "Reading the list, after 300 ms", list: { kind: "loading" } },
    { name: "The list failed", list: { kind: "failed", message: "The studio cannot reach lonely-chart serve. Start it again, then reload this page." } },
    { name: "One file served", list: { ...listed, creates: false, total: 1, documents: listed.documents.slice(0, 1) } },
    { name: "Start from a template", list: listed, dialog: starting },
    { name: "Opening a bundle", list: listed, importing: { kind: "busy", file: "Payment lifecycle.lcpkg" } },
    { name: "A bundle came in", list: listed, importing: imported },
    { name: "A bundle refused", list: listed, importing: refused },
  ];
  return states.map((state) => ({
    name: state.name,
    html: renderToStaticMarkup(
      <>
        {page(state.list, state.importing?.kind === "busy" ? state.importing : null)}
        {state.dialog ? (
          <div className="ds-overlay">
            <div className="ds-modal">
              <DialogBody title={`Start from ${state.dialog.template.title}`} actions={<StartActions starting={state.dialog} onCancel={() => {}} />}>
                <StartForm starting={state.dialog} folder="stories" taken={listed.kind === "list" ? listed.documents.map((each) => each.path) : []} onTitle={() => {}} onCreate={() => {}} />
              </DialogBody>
            </div>
          </div>
        ) : null}
        {state.importing && state.importing.kind !== "busy" ? (
          <div className="ds-overlay">
            <div className="ds-modal">
              <DialogBody title={importTitle(state.importing)} actions={<ReportActions importing={state.importing} onClose={() => {}} onOpen={() => {}} />}>
                <ImportReport importing={state.importing} />
              </DialogBody>
            </div>
          </div>
        ) : null}
      </>,
    ),
  }));
}

/** The sets with those named shown as a drawer shows a set whose bundle did not arrive. */
function absentSets(sets: readonly OfferedSet[], absent: readonly string[] = []): readonly OfferedSet[] {
  return sets.map((set) => (absent.includes(set.name) ? { ...set, loaded: false, assets: [] } : set));
}
