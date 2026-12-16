// The showroom: one page with every golden presentation, every timeline of the gallery, a
// specimen of every capability of the animation engine, every asset and the colors of both
// themes. Each timeline shows a still and plays in place; "Open" plays it, or a story, in a
// dialog with the full player and its controls. A timeline is recorded only when its tile
// comes near the screen, one tile per task, and MathJax is loaded only when a tile that
// typesets TeX does. The
// dialog of a timeline uses the styles of the page of timelines.
import type { Plan, Scene } from "@lonely-chart/contracts";
import { type Connecting, type Guides, type HandleKinds, type Renderer, type Theme, createRenderer, exportSvg } from "@lonely-chart/renderer-svg";
import {
  PlanIndex,
  type TexRenderer,
  type TextMeasure,
  type Timeline,
  badgeEdge,
  badgeInk,
  estimateText,
  exploreFrame,
  frameAt,
  keptPlate,
  markPlate,
  pathTo,
  record,
} from "@lonely-chart/visual-runtime";
import { BOUND, DIAGRAMS, HOOKED, LAYOUTS, PLACED, REPOSITORIES, STORIES } from "virtual:golden-stories";
import { drawCode } from "@lonely-chart/studio/code";
import { CONTROLS, HOME, PRESENTATION_EDIT, SHELL } from "virtual:studio-controls";
import { pictured } from "@lonely-chart/studio/picture";

import { mountCode } from "./edit/code.ts";
import { GALLERY, type GalleryEntry } from "./gallery/index.ts";
import { imageAddressOf } from "./images.ts";
import { Player } from "./player.ts";
import { AREAS, ASSETS, BADGES, SPECIMENS, type Specimen } from "./showroom/index.ts";
import { type ShownComponent, shownComponents } from "./showroom/components.ts";
import { oneAtATime } from "./showroom/queue.ts";
import { type ShownDrag, dragOfFirstBox } from "./showroom/edits.ts";
import { handTour, hasDive } from "./showroom/hooks.ts";
import { embeddedTile } from "./showroom/embedded.ts";
import { EDITED_SCENE, type EditorState } from "./showroom/presentation-edit.ts";
import { slideShowTile } from "./showroom/presentation.ts";
import { DIAGRAM_GALLERY, REPOSITORY_DOCUMENTS, didacticLines, storyFeatures } from "./showroom/stories.ts";
import { type ShellState, homeTile, shellTile, studioTiles } from "./showroom/studio.ts";
import { dimmedLabel, swatches } from "./showroom/swatches.ts";
import { DARK_QUERY, type ThemeName, pageStyle, preferredTheme, rendererTheme, themeOfAddress } from "./theme.ts";
import { TimelinePlayer } from "./timeline-player.ts";
import "./styles.css";
import "./timelines.css";
import "@lonely-chart/design-system/styles.css";
import "@lonely-chart/studio/shell.css";
import "@lonely-chart/studio/code.css";
import "@lonely-chart/studio/home.css";
import "./showroom.css";

const COMPONENTS = shownComponents(STORIES);
const DRAGS = STORIES.flatMap((story) => {
  const drag = dragOfFirstBox(story.plan as Plan);
  return drag ? [{ title: story.title, drag }] : [];
});

const root = document.getElementById("app") as HTMLElement;
const named = themeOfAddress(location.search);
let themeName: ThemeName = named ?? preferredTheme(matchMedia);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A still of a timeline or a story that the page redraws when the theme changes. */
interface Still {
  readonly renderer: Renderer;
  redraw(): void;
}
const stills: Still[] = [];
let playing: Preview | null = null;
let openPlayer: { dispose(): void } | null = null;
let tex: Promise<TexRenderer> | null = null;

// The player of a story was the page at `/` before the showroom took its place: an address
// that names a plan, such as `/?plan=...`, goes on to the player at `play.html`.
if (new URLSearchParams(location.search).has("plan")) {
  location.replace(`play.html${location.search}${location.hash}`);
} else {
  applyTheme();
  matchMedia(DARK_QUERY).addEventListener("change", () => {
    if (named) return;
    themeName = preferredTheme(matchMedia);
    applyTheme();
    for (const still of stills) {
      still.renderer.setTheme(rendererTheme(themeName));
      still.redraw();
    }
  });
  build();
  platesOfMarks(pageStyle(themeName));
}

/** Set the tokens of the theme as CSS variables, so the page reads only tokens. */
function applyTheme(): void {
  const style = document.documentElement.style;
  const page = pageStyle(themeName);
  for (const [name, value] of Object.entries(page)) style.setProperty(name, value);
  platesOfMarks(page);
}

/**
 * The drawing of an asset in its tile. A concept is a mask the theme's text color shows
 * through, so it follows the theme; a mark is the owner's drawing in the owner's color, which
 * `platesOfMarks` sets on a plate where the canvas would hide it (decision record 38).
 */
function drawingOf(asset: (typeof ASSETS)[number]): HTMLElement {
  if (asset.mark) return element("img", { class: "sr-mark", src: asset.url, alt: "", width: "96", height: "96", loading: "lazy", decoding: "async", "data-mark": asset.mark.color, ...(asset.colors ? { "data-colors": asset.colors.join(" ") } : {}) });
  return element("span", { class: "sr-concept", style: `mask-image: url("${asset.url}")` });
}

/**
 * Give each mark of the section Assets a plate when its color has less than 3:1 on the canvas,
 * a drawing that keeps its colors one only when none of them has 1.5:1 (decision record 46),
 * and each badge an outline then, as the canvas of the player draws them.
 */
function platesOfMarks(page: Record<string, string>): void {
  const canvas = page["--lc-canvas"] as string;
  const text = page["--lc-text"] as string;
  for (const mark of document.querySelectorAll<HTMLElement>("img.sr-mark")) {
    const main = mark.dataset.mark ?? "";
    const colors = mark.dataset.colors?.split(" ");
    mark.style.background = (colors ? keptPlate(colors, main, [canvas], [text, canvas]) : markPlate(main, [canvas], [text, canvas])) ?? "";
  }
  for (const badge of document.querySelectorAll<HTMLElement>(".sr-badge[data-color]")) {
    badge.classList.toggle("sr-badge-edged", badgeEdge(badge.dataset.color ?? "", [canvas]));
  }
}

/**
 * Every badge of `lonely-chart/badges` (decision record 41): the product's name on its color,
 * in black or white, whichever reads on it, or in the theme's colors for a product without a
 * color; each says the name a document writes for it.
 */
function badgeList(): HTMLElement {
  return element(
    "section",
    { class: "sr-area", "aria-labelledby": "assets-badges" },
    element("h3", { id: "assets-badges" }, "badges"),
    element("p", {}, `${BADGES.length.toLocaleString("en")} badges, each a product's name on its brand color; the ${BADGES.filter((badge) => !badge.color).length} without a color are drawn in the theme's colors.`),
    element(
      "ul",
      { class: "sr-badges" },
      ...BADGES.map((badge) =>
        element(
          "li",
          {},
          element(
            "span",
            badge.color
              ? { class: "sr-badge", title: `badges.${badge.id}`, "data-color": badge.color, style: `background: ${badge.color}; color: ${badgeInk(badge.color)}` }
              : { class: "sr-badge sr-badge-plain", title: `badges.${badge.id}` },
            badge.name,
          ),
        ),
      ),
    ),
  );
}

/** The width of a text as this browser draws it in the fonts of the theme. */
function canvasMeasure(theme: Theme): TextMeasure {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return estimateText;
  return (text, font) => {
    const family = font.family === "mono" ? theme.monoFamily : theme.fontFamily;
    context.font = `${font.italic ? "italic " : ""}${font.weight === "bold" ? "bold " : ""}100px ${family}`;
    return context.measureText(text).width / 100;
  };
}

/** Record a timeline, loading MathJax first when it typesets TeX. */
async function recordEntry(entry: GalleryEntry): Promise<Timeline> {
  const measureText = canvasMeasure(rendererTheme(themeName));
  if (!entry.tex) return record(entry.construct, { measureText });
  tex ??= import("@lonely-chart/visual-runtime/mathjax").then(({ createMathJaxRenderer }) => createMathJaxRenderer());
  return record(entry.construct, { measureText, tex: await tex });
}

/** An element with attributes and children. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: Array<Node | string>): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
  made.append(...children);
  return made;
}

function canvas(label: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  return svg;
}

function build(): void {
  const specimensByArea = AREAS.map((area) => ({ area, specimens: SPECIMENS.filter((specimen) => specimen.area === area.id) }));
  const header = element(
    "header",
    { class: "sr-header" },
    element("h1", {}, "Showroom"),
    element(
      "p",
      { class: "sr-lead" },
      `Everything lonely-chart can show today: ${count(STORIES.length, "golden presentation")}, ${count(LAYOUTS.length, "view")} the compiler lays out, ${count(DIAGRAMS.length, "reference")} of the diagram gallery, ${count(REPOSITORIES.length, "story")} whose claims cite their evidence, ${count(BOUND.length, "view")} bound to signals, ${count(HOOKED.length, "drawing")} whose hooks open views, ${count(GALLERY.length, "timeline")} of the gallery, ${count(SPECIMENS.length, "specimen")} of the animation engine in ${AREAS.length} areas, ${count(COMPONENTS.length, "component")} with their states, the studio's shell in ${count(SHELL.states.length, "state")}, its home page in ${count(HOME.states.length, "state")} and ${count(new Set(CONTROLS.map((control) => control.component)).size, "control")} of the studio in both themes, ${count(ASSETS.length, "asset")} and the colors of both themes. Each timeline plays in place; Open plays it with the full player.`,
    ),
    element(
      "nav",
      { class: "sr-contents", "aria-label": "Sections of the showroom" },
      element(
        "ul",
        {},
        ...[
          ["stories", "Stories"],
          ["layout", "Automatic layout"],
          ["diagrams", "Diagram gallery"],
          ["repositories", "Repositories"],
          ["edits", "Edits"],
          ["timelines", "Timelines"],
          ["capabilities", "Capabilities"],
          ["components", "Components"],
          ["studio", "Studio controls"],
          ["assets", "Assets"],
          ["themes", "Themes"],
        ].map(([id, title]) => element("li", {}, element("a", { href: `#${id}` }, title as string))),
      ),
    ),
  );

  const stories = section(
    "stories",
    "Stories",
    "The golden presentations, compiled from examples/golden/ when this page was built, and played by the player of a story. Its Export frame saves the frame on screen as SVG, PNG or PDF, and its Present plays the story as a slide show, in full screen, shown in its states after the stories, with the player inside another page.",
    grid(STORIES.map((story) => storyTile(story))),
    element("div", { class: "sr-controls-grid" }, slideShowTile(drawShowStill), embeddedTile(mountEmbedded)),
  );
  const layout = section(
    "layout",
    "Automatic layout",
    "Views whose boxes write no position: the compiler places the boxes in layers along their relations and routes each connector around the boxes between, turning only in the gaps. A Mermaid view is laid out the same way from its file: a flowchart with its diamonds, pills, circles and dashed or thick edges, and a sequence diagram with its lifelines, replies, notes and tips. Compiled from fixtures of the language when this page was built.",
    grid(LAYOUTS.map((story) => storyTile(story, "layout", "tests/fixtures/valid"))),
  );
  const diagrams = section(
    "diagrams",
    "Diagram gallery",
    "One small, correct reference for each notation the compiler reads, from libraries/diagrams/: a document, its Mermaid, Draw.io, Excalidraw or BPMN file when it has one, and the fidelity report a test compares. An author copies a folder to start a story in that notation. Compiled when this page was built.",
    grid(DIAGRAMS.map((story) => storyTile(story, "diagram", DIAGRAM_GALLERY))),
  );
  const repositories = section(
    "repositories",
    "Repositories",
    "Stories whose every entity and relation cites what it rests on in a repository: the fixture of the language with each kind of record, and the story lonely-chart discover wrote from the sample payment platform. Open one and select an entity: the panel lists its evidence, the class of each claim in words, the place, and a link to the line on GitHub. A record is shown as text, and a link is made only for a host the player knows.",
    grid(REPOSITORIES.map((story, at) => storyTile(story, "repository", (REPOSITORY_DOCUMENTS[at] ?? "").split("/").slice(0, -2).join("/")))),
  );
  const bindings = section(
    "bindings",
    "Signals and bindings",
    "A canvas whose places are expressions of signals: the end of the secant line of x² at x = 1 is bound to two derived signals of h, and a set animates h from 1 to 0.05, so the line turns toward the tangent while the scene plays. The tile shows the moment the set starts. The player works out every binding at the time of each frame, from the tree the compiler wrote into the plan. Compiled from a fixture of the language when this page was built.",
    // The moment the first set starts: at the end of the scene the secant has shrunk to a point.
    grid(BOUND.map((story) => storyTile(story, "binding", "tests/fixtures/valid", (scene) => scene.steps.find((step) => step.action === "set")?.startMs ?? scene.durationMs))),
  );
  const hooks = section(
    "hooks",
    "Hooks",
    "A drawing whose tags pull in other views as the story moves over it. The tag #check of an Excalidraw sketch opens a canvas of the refund policy in a callout beside it, with the region outlined and a leader line; the tag #refund dives into a BPMN process, which grows out of its region while the camera zooms in, and close rises back. The tile shows the moment the first hook is open; Open plays the dive and the rise, and once the story is paused, the marks of its hooks show at the top-right corner of each region: a click, or the arrow keys and Enter, opens one, Escape closes the innermost thing, and the breadcrumb at the top-left rises back. The last tile shows a viewer two dives down by hand, with the breadcrumb and the marks of the first view; on a stage narrower than 600 pixels a callout is a sheet over its lower half. A second sketch opens a picture at each of its tags, a PNG of a form, a JPEG of a receipt and a WebP of a ledger, each with the metadata of its file removed and its caption under it. A third story is a BPMN process that writes no hook: its collapsed subprocess has a diagram of its own in the file, so it dives into it by itself, and that diagram's own collapsed subprocess dives one level deeper. Compiled from fixtures of the language when this page was built.",
    grid([
      ...HOOKED.map((story) => storyTile(story, "hook", "tests/fixtures/valid", undefined, firstHook(story.plan as Plan))),
      ...HOOKED.flatMap((story) => {
        const tile = byHandTile(story);
        return tile ? [tile] : [];
      }),
    ]),
  );
  const edits = section(
    "edits",
    "Edits",
    "What an edit changes. First the editor every presentation carries: Edit, or the key E, opens the source of the story beside the stage, in the page lonely-chart serve sends and in the offline file, and an edit shows in the story where it was. Then what an edit in the studio changes on the canvas: a golden presentation at the end of its first scene, before and after the patch of a drag. The patch replaces the one appearance the drag moved, and every other part of the plan stays as it was.",
    grid([presentationEditTile(), ...DRAGS.map(({ title, drag }) => dragTile(title, drag))]),
  );
  const timelines = section("timelines", "Timelines", "The longer timelines of the gallery, each one a short explanation made with the animation engine.", grid(GALLERY.map((entry) => timelineTile(entry, []))));
  const capabilities = section(
    "capabilities",
    "Capabilities",
    "A specimen for every object, animation and camera move of the animation engine, area by area, with the names each one shows.",
    element("nav", { class: "sr-areas", "aria-label": "Areas of the engine" }, element("ul", {}, ...specimensByArea.map(({ area }) => element("li", {}, element("a", { href: `#area-${area.id}` }, area.title))))),
    ...specimensByArea.map(({ area, specimens }) =>
      element(
        "section",
        { class: "sr-area", id: `area-${area.id}`, "aria-labelledby": `area-${area.id}-title` },
        element("h3", { id: `area-${area.id}-title` }, area.title),
        element("p", { class: "sr-muted" }, area.description),
        grid(specimens.map((specimen) => timelineTile(specimen, specimen.shows))),
      ),
    ),
  );
  const components = section(
    "components",
    "Components",
    "Every component the golden presentations use, from a library or from the document, with its states. A thing whose appearance writes a text shows it before its state.",
    ...COMPONENTS.map(componentTable),
  );
  const studio = section(
    "studio",
    "Studio controls",
    "The shell of the studio and its home page in each of their states, and every control of its design system in each of its states, in both themes, rendered from apps/studio and packages/design-system when this page was built. A state a pointer or the keyboard brings, such as hovered or focused, is shown as React Aria would mark it.",
    element("div", { class: "sr-controls-grid" }, shellTile(SHELL.states, { scene: drawShellScene, code: drawShellCode, picture: drawShellPicture }), homeTile(HOME.states, drawHomePicture), ...studioTiles(CONTROLS)),
  );
  const assets = section(
    "assets",
    "Assets",
    "Every SVG file of the asset sets in libraries/assets/, by set, each under the name a document writes for it after importing its set, then every badge of lonely-chart/badges, and first the canvases whose boxes those drawings and badges draw, compiled from fixtures of the language when this page was built.",
    grid(PLACED.map((story) => storyTile(story, "asset", "tests/fixtures/valid"))),
    ...assetSets(),
    badgeList(),
  );
  const themes = section("themes", "Themes", "Every color token of the light and dark themes, with the word a document writes for it and its contrast against the canvas. A line or a shape needs 3:1, and text 4.5:1.", element("div", { class: "sr-themes" }, themeTable("light"), themeTable("dark")));

  const main = element("main", { class: "sr-main" }, stories, layout, diagrams, repositories, bindings, hooks, edits, timelines, capabilities, components, studio, assets, themes);
  root.replaceChildren(header, main, dialog());
}

/**
 * Draw the picture of a template into its frame on the home page, as the studio draws it: the
 * end of the scene its manifest names, framed on what it draws.
 */
function drawHomePicture(frame: HTMLElement, theme: ThemeName, which: number): void {
  const template = HOME.templates[which];
  const story = template?.plan.stories.find((each) => each.scenes.some((scene) => scene.id === template.picture));
  const scene = story?.scenes.find((each) => each.id === template?.picture);
  if (!template || !story || !scene) return;
  const svg = canvas(`${template.plan.document.title}: the end of one of its scenes`);
  frame.append(svg);
  const renderer = createRenderer(svg, rendererTheme(theme));
  const drawn = frameAt(new PlanIndex(template.plan), { story: story.id, path: pathTo(story, scene.id) ?? [scene.id], timeMs: scene.durationMs });
  requestAnimationFrame(() => {
    renderer.setViewport(frame.clientWidth || 240, frame.clientHeight || 135);
    renderer.render({ ...drawn, camera: pictured(drawn) });
  });
}

/**
 * Draw the scene the studio shows into the canvas of a state of its shell: the end of the
 * first scene of the plan, in the theme of the frame, as the studio's canvas draws it.
 */
function drawShellScene(stage: HTMLElement, theme: ThemeName, which: number, selected: readonly string[], handles: string | null, handleKinds: HandleKinds | null, connecting: Connecting | null, guides: Guides | null, camera?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null, timeMs?: number | null, chosen?: string | null, ghost?: number, marquee?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null): void {
  const plan = SHELL.plans[which];
  if (!plan) return;
  const story = plan.stories[0];
  // A state with a scene chosen in the storyboard draws that scene, the others the first.
  const scene = story?.scenes.find((each) => each.id === chosen) ?? story?.scenes[0];
  if (!story || !scene) return;
  const svg = canvas(`The canvas of the studio: ${scene.title ?? scene.id}, ${timeMs == null ? "at the end of the scene" : `at ${timeMs} milliseconds`}`);
  stage.append(svg);
  const renderer = createRenderer(svg, rendererTheme(theme));
  renderer.setSelection(selected);
  renderer.setHandles(handles, handleKinds ?? undefined);
  renderer.setConnecting(connecting);
  renderer.setGuides(guides);
  renderer.setMarquee(marquee ?? null);
  const index = new PlanIndex(plan);
  requestAnimationFrame(() => {
    renderer.setViewport(stage.clientWidth || 480, stage.clientHeight || 200);
    // A state at a moment of the scene draws that time; the others its end.
    // What the moment does not show yet is drawn faint, as the studio's canvas draws it.
    const frame = frameAt(index, { story: story.id, path: pathTo(story, scene.id) ?? [scene.id], timeMs: timeMs ?? scene.durationMs }, ghost === undefined ? {} : { ghost });
    // A state zoomed in shows the part of the scene its view shows.
    const shown = camera ?? frame.camera;
    renderer.render({ ...frame, camera: shown });
    placeOverScene(stage, shown);
  });
}

/** Draw the picture of the dialog Export image into its preview, with the export the studio saves. */
function drawShellPicture(preview: HTMLElement, theme: ThemeName, which: number, picture: { readonly keys: readonly string[]; readonly camera: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } }): void {
  const plan = SHELL.plans[which];
  const story = plan?.stories[0];
  const scene = story?.scenes[0];
  if (!plan || !story || !scene) return;
  const frame = frameAt(new PlanIndex(plan), { story: story.id, path: [scene.id], timeMs: scene.durationMs });
  preview.append(exportSvg({ ...frame, nodes: frame.nodes.filter((node) => picture.keys.includes(node.key)), camera: picture.camera }, rendererTheme(theme), { title: `${plan.document.title}: ${scene.title ?? scene.id}`, description: "" }));
}

/**
 * Place what a state draws over its canvas, such as the pad of the box selected, at its point
 * of the scene, as the studio's canvas places it: the scene fits the stage as `xMidYMid meet`
 * draws it, and `data-pixels-right` moves it further right on screen.
 */
function placeOverScene(stage: HTMLElement, camera: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }): void {
  const width = stage.clientWidth || 480;
  const height = stage.clientHeight || 200;
  const scale = Math.max(camera.width / width, camera.height / height);
  const offsetX = (width - camera.width / scale) / 2 + stage.offsetLeft;
  const offsetY = (height - camera.height / scale) / 2 + stage.offsetTop;
  for (const element of stage.parentElement?.querySelectorAll<HTMLElement>("[data-scene-at]") ?? []) {
    const [x = 0, y = 0] = (element.dataset["sceneAt"] ?? "").split(",").map(Number);
    const right = Number(element.dataset["pixelsRight"] ?? 0);
    element.style.left = `${Math.round((x - camera.x) / scale + offsetX + right)}px`;
    element.style.top = `${Math.round((y - camera.y) / scale + offsetY)}px`;
  }
}

/**
 * Draw a still of a golden presentation into the stage of a frame of the slide show, as the
 * player draws it during a show: the end of its third scene, letterboxed on black.
 */
function drawShowStill(stage: HTMLElement, theme: ThemeName): void {
  const story = STORIES.find((each) => each.id === "osi-model") ?? STORIES[0];
  const plan = story?.plan as Plan | undefined;
  const first = plan?.stories[0];
  const scene = first?.scenes[2] ?? first?.scenes[0];
  if (!plan || !first || !scene) return;
  const svg = canvas(`${story?.title ?? ""}, presented: the end of ${scene.title ?? scene.id}`);
  stage.append(svg);
  const renderer = createRenderer(svg, rendererTheme(theme));
  const frame = frameAt(new PlanIndex(plan), { story: first.id, path: pathTo(first, scene.id) ?? [scene.id], timeMs: scene.durationMs });
  requestAnimationFrame(() => {
    // The frame is a screen of 1280 by 720, shown smaller by the page.
    const width = 1280;
    const height = 720;
    const scale = Math.min(width / frame.camera.width, height / frame.camera.height);
    const fitted = [Math.max(1, Math.floor(frame.camera.width * scale)), Math.max(1, Math.floor(frame.camera.height * scale))] as const;
    svg.style.width = `${fitted[0]}px`;
    svg.style.height = `${fitted[1]}px`;
    renderer.setViewport(fitted[0], fitted[1]);
    renderer.render(frame);
  });
}

/** Build the player of a golden presentation, as another page embeds it, in a frame of the tile. */
function mountEmbedded(host: HTMLElement, theme: ThemeName): Player {
  const story = STORIES.find((each) => each.id === "osi-model") ?? STORIES[0];
  return new Player(host, story?.plan as Plan, rendererTheme(theme), { reducedMotion, embedded: true });
}

/** Draw the text of a state of the shell into its code region, read only, with its selection. */
function drawShellCode(mount: HTMLElement, code: NonNullable<ShellState["code"]>, selection: ShellState["selection"]): void {
  const view = drawCode(mount, code.text, code.diagnostics);
  if (selection) view.dispatch({ selection: { anchor: selection.from, head: selection.to }, scrollIntoView: true });
}

function count(value: number, word: string): string {
  return `${value} ${word}${value === 1 ? "" : "s"}`;
}

function section(id: string, title: string, description: string, ...content: HTMLElement[]): HTMLElement {
  return element("section", { class: "sr-section", id, "aria-labelledby": `${id}-title` }, element("h2", { id: `${id}-title` }, title), element("p", { class: "sr-muted" }, description), ...content);
}

function grid(tiles: HTMLElement[]): HTMLElement {
  return element("ul", { class: "sr-grid" }, ...tiles.map((tile) => element("li", {}, tile)));
}

/**
 * A tile of a story: its first scene at the time `still` gives, its end by default, and Open.
 * A golden presentation by default.
 */
function storyTile(
  story: (typeof STORIES)[number],
  kind = "story",
  folder = "examples/golden",
  still: (scene: Scene) => number = (scene) => scene.durationMs,
  moment?: { readonly path: readonly string[]; readonly timeMs: number },
): HTMLElement {
  const plan = story.plan as Plan;
  const svg = canvas(
    moment
      ? `${story.title}: the scene ${moment.path.at(-1) ?? ""}, when its first hook is open`
      : `${story.title}: the first scene, at ${kind === "binding" ? "the start of its first set" : "its end"}`,
  );
  const stage = element("div", { class: "sr-canvas" });
  stage.append(svg);
  const renderer = createRenderer(svg, rendererTheme(themeName));
  const images = imagesOf(story.images);
  const index = new PlanIndex(plan, { images });
  const first = plan.stories[0];
  const scene = first?.scenes[0];
  const redraw = (): void => {
    if (!first || !scene) return;
    renderer.setViewport(stage.clientWidth || 480, stage.clientHeight || 270);
    renderer.render(frameAt(index, moment ? { story: first.id, ...moment } : { story: first.id, path: [scene.id], timeMs: still(scene) }));
  };
  stills.push({ renderer, redraw });
  requestAnimationFrame(redraw);
  const open = element("button", { type: "button", class: "lc-primary" }, "Open the story");
  open.addEventListener("click", () => openStory(story.title, plan, story.pictures, images));
  const scenes = plan.stories.reduce((total, each) => total + each.scenes.length, 0);
  return element(
    "article",
    { class: "sr-tile", id: `${kind}-${story.id}` },
    stage,
    element("h3", {}, story.title),
    element("p", { class: "sr-muted" }, `${folder}/${story.id}: ${count(plan.views.length, "view")}, ${count(scenes, "scene")}.`),
    element("p", { class: "sr-muted" }, `Uses ${storyFeatures(plan).join(", ")}.`),
    element("ul", { class: "sr-findings", "aria-label": "What the didactic pass found" }, ...didacticLines(story.findings).map((line) => element("li", {}, line))),
    element("div", { class: "sr-actions" }, open),
  );
}

/**
 * The moment the first hook of a story is open: the scenes from the first to the one whose
 * `open` of a callout, or dive, comes first, in the order written, and the time it ends.
 */
function firstHook(plan: Plan): { path: string[]; timeMs: number } | undefined {
  const scenes = plan.stories[0]?.scenes ?? [];
  for (const [at, scene] of scenes.entries()) {
    const open = scene.steps.find((step) => step.action === "open-hook" || (step.action === "transition" && step.effect === "dive"));
    if (open) return { path: scenes.slice(0, at + 1).map((each) => each.id), timeMs: open.startMs + open.durationMs };
  }
  return undefined;
}

/**
 * A tile of hooks opened by hand (design 30, decision 16), for the first story whose first
 * view has a dive: where {@link handTour} ends, drawn, with the breadcrumb and the words of the
 * marks of the first view.
 */
function byHandTile(story: (typeof HOOKED)[number]): HTMLElement | undefined {
  if (story !== HOOKED.find((each) => hasDive(each.plan as Plan))) return undefined;
  const index = new PlanIndex(story.plan as Plan, { images: imagesOf(story.images) });
  const tour = handTour(index);
  if (!tour) return undefined;
  const svg = canvas(`${story.title}: opened by hand, ${tour.breadcrumb.join(" › ")}`);
  const stage = element("div", { class: "sr-canvas" });
  stage.append(svg);
  const renderer = createRenderer(svg, rendererTheme(themeName));
  const redraw = (): void => {
    renderer.setViewport(stage.clientWidth || 480, stage.clientHeight || 270);
    renderer.render(exploreFrame(index, tour.position, tour.exploration));
  };
  stills.push({ renderer, redraw });
  requestAnimationFrame(redraw);
  return element(
    "article",
    { class: "sr-tile", id: `hook-by-hand-${story.id}` },
    stage,
    element("h3", {}, `${story.title}, by hand`),
    element("p", { class: "sr-muted" }, `The breadcrumb: ${tour.breadcrumb.join(" › ")}.`),
    element("p", { class: "sr-muted" }, `The marks of the first view: ${tour.marks.join("; ")}.`),
    ...(tour.said.length > 0 ? [element("p", { class: "sr-muted" }, `When the story dives, its outline says: ${tour.said.join(" ")}`)] : []),
  );
}

/** A tile of an edit: the same scene before and after the patch of a drag, side by side. */
function dragTile(title: string, drag: ShownDrag): HTMLElement {
  const still = (plan: Plan, label: string): HTMLElement => {
    const svg = canvas(`${title}: ${label}`);
    const stage = element("div", { class: "sr-canvas" });
    stage.append(svg);
    const renderer = createRenderer(svg, rendererTheme(themeName));
    const index = new PlanIndex(plan);
    const scene = plan.stories[0]?.scenes[0];
    const redraw = (): void => {
      renderer.setViewport(stage.clientWidth || 240, stage.clientHeight || 135);
      renderer.render(frameAt(index, { story: drag.story, path: [drag.scene], timeMs: scene?.durationMs ?? 0 }));
    };
    stills.push({ renderer, redraw });
    requestAnimationFrame(redraw);
    return element("figure", { class: "sr-edit-still" }, stage, element("figcaption", { class: "sr-muted" }, label));
  };
  return element(
    "article",
    { class: "sr-tile", id: `edit-${drag.story}` },
    element("div", { class: "sr-edit" }, still(drag.before, "Before"), still(drag.after, "After the patch")),
    element("h3", {}, `A drag in ${title}`),
    element("p", { class: "sr-muted" }, element("code", {}, drag.operation)),
    element("p", { class: "sr-muted" }, `The patch replaces one ${drag.patch.map((change) => change.change).join(", ")}: `, element("code", {}, drag.key), "."),
  );
}

/**
 * The editor of a presentation (design 28) in its two states, each the source around the
 * scene that changed, drawn by the editor's own code view, beside the frame the story shows:
 * an edit that compiles, shown at once at the moment the story was at, and an edit with an
 * error, underlined, while the story keeps the last version that compiled.
 */
function presentationEditTile(): HTMLElement {
  const state = (shown: EditorState, label: string, caption: string): HTMLElement => {
    const code = element("div", { class: "lc-edit-code sr-presentation-code" });
    mountCode(code, { text: shown.code, label: `The source of the OSI model, ${label}`, firstLine: shown.firstLine, readOnly: true, onChange: () => {}, save: () => {}, playScene: () => {} }).setDiagnostics(shown.diagnostics);
    const svg = canvas(`The OSI model, ${label}`);
    const stage = element("div", { class: "sr-canvas" });
    stage.append(svg);
    const renderer = createRenderer(svg, rendererTheme(themeName));
    const index = new PlanIndex(shown.plan);
    const story = shown.plan.stories.find((each) => each.id === EDITED_SCENE.story);
    const path = story ? pathTo(story, EDITED_SCENE.scene) : undefined;
    const redraw = (): void => {
      renderer.setViewport(stage.clientWidth || 240, stage.clientHeight || 135);
      if (path) renderer.render(frameAt(index, { story: EDITED_SCENE.story, path, timeMs: EDITED_SCENE.timeMs }));
    };
    stills.push({ renderer, redraw });
    requestAnimationFrame(redraw);
    const scene = story?.scenes.find((each) => each.id === EDITED_SCENE.scene);
    return element(
      "figure",
      { class: "sr-presentation-state" },
      element("div", { class: "sr-presentation-pair" }, code, stage),
      element("figcaption", {}, element("strong", {}, label), ` ${caption} The scene list reads “${scene?.title ?? EDITED_SCENE.scene}”.`),
    );
  };
  const errors = PRESENTATION_EDIT.failing.diagnostics.length;
  return element(
    "article",
    { class: "sr-tile sr-presentation-edit", id: "edit-presentation" },
    element("h3", {}, "The editor of a presentation"),
    element(
      "p",
      { class: "sr-muted" },
      "Each change compiles in the page 500 ms after the typing stops, by the same compiler as the command line. Save writes the text into the folder of serve, by itself a second later, or saves a copy of the offline file. Both states were compiled when this page was built, at scene 3 of the OSI model, 1.5 s in.",
    ),
    element(
      "div",
      { class: "sr-presentation-states" },
      state(PRESENTATION_EDIT.compiling, "An edit that compiles:", "the story shows it at once, at the same scene and moment."),
      state(PRESENTATION_EDIT.failing, `An edit with ${errors === 1 ? "an error" : `${errors} errors`}:`, "underlined where it is, while the story shows the last version that worked."),
    ),
  );
}

/** The inline preview of a timeline: a still until Play, then the timeline on its own clock. */
class Preview {
  private frame = 0;
  private started: number | null = null;
  private timeMs = 0;

  constructor(
    readonly renderer: Renderer,
    private readonly timeline: Timeline,
    private readonly stage: HTMLElement,
    private readonly button: HTMLButtonElement,
    private readonly caption: HTMLElement,
    private readonly posterMs: number,
  ) {
    this.timeMs = posterMs;
  }

  redraw = (): void => {
    this.renderer.setViewport(this.stage.clientWidth || 480, this.stage.clientHeight || 270);
    this.renderer.render(this.timeline.frameAt(this.timeMs, { reducedMotion }));
    this.caption.textContent = this.playingNow ? (this.timeline.captionAt(this.timeMs) ?? "") : "";
  };

  get playingNow(): boolean {
    return this.started !== null;
  }

  toggle(): void {
    if (this.playingNow) this.stop(true);
    else this.play();
  }

  private play(): void {
    if (playing && playing !== this) playing.stop(false);
    playing = this;
    this.timeMs = 0;
    this.started = null;
    this.button.textContent = "Pause";
    this.button.setAttribute("aria-pressed", "true");
    const tick = (now: number): void => {
      this.started ??= now;
      this.timeMs = Math.min(this.timeline.durationMs, now - this.started);
      this.redraw();
      if (this.timeMs >= this.timeline.durationMs) this.stop(false);
      else this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** Stop playing, keeping the frame shown when paused by the viewer, or the still otherwise. */
  stop(keep: boolean): void {
    cancelAnimationFrame(this.frame);
    this.started = null;
    if (!keep) this.timeMs = this.posterMs;
    if (playing === this) playing = null;
    this.button.textContent = "Play";
    this.button.setAttribute("aria-pressed", "false");
    this.redraw();
  }
}

/** The time a still of a timeline shows: the latest end of a step that shows nearly the most. */
function posterTime(timeline: Timeline): number {
  const ends = [...timeline.steps.map((step) => step.startMs + step.durationMs), timeline.durationMs];
  const counts = ends.map((time) => timeline.frameAt(time).marks.length);
  const most = Math.max(...counts);
  for (let index = ends.length - 1; index >= 0; index -= 1) {
    if ((counts[index] ?? 0) >= most * 0.8) return ends[index] ?? timeline.durationMs;
  }
  return timeline.durationMs;
}

/** A tile of a timeline of the gallery or of a specimen. */
function timelineTile(entry: GalleryEntry | Specimen, shows: readonly string[]): HTMLElement {
  const svg = canvas(`${entry.title}. ${entry.description}`);
  const stage = element("div", { class: "sr-canvas", "aria-busy": "true" });
  stage.append(svg);
  const caption = element("p", { class: "sr-caption", "aria-live": "off" });
  const play = element("button", { type: "button", "aria-pressed": "false", disabled: "" }, "Play");
  const open = element("button", { type: "button", disabled: "" }, "Open");
  const tile = element(
    "article",
    { class: "sr-tile", id: `timeline-${entry.id}` },
    stage,
    caption,
    element("h3", {}, entry.title),
    element("p", { class: "sr-muted" }, entry.description),
  );
  if (shows.length > 0) tile.append(element("p", { class: "sr-shows" }, ...shows.flatMap((name, at) => [...(at > 0 ? [" "] : []), element("code", {}, name)])));
  tile.append(element("div", { class: "sr-actions" }, play, open));

  whenNear(tile, async () => {
    try {
      const timeline = await recordEntry(entry);
      const renderer = createRenderer(svg, rendererTheme(themeName));
      const preview = new Preview(renderer, timeline, stage, play, caption, posterTime(timeline));
      stills.push({ renderer, redraw: preview.redraw });
      preview.redraw();
      stage.removeAttribute("aria-busy");
      play.removeAttribute("disabled");
      open.removeAttribute("disabled");
      play.addEventListener("click", () => preview.toggle());
      open.addEventListener("click", () => {
        preview.stop(false);
        openTimeline(entry, timeline);
      });
    } catch (error) {
      stage.removeAttribute("aria-busy");
      caption.textContent = `This timeline could not be recorded: ${error instanceof Error ? error.message : String(error)}`;
    }
  });
  return tile;
}

/** The tiles that came near the screen, recorded one per task so that a scroll never freezes the page long. */
const recordInTurn = oneAtATime();

/** Run once, in its turn, when an element comes within a screen of the viewport. */
function whenNear(target: HTMLElement, run: () => unknown): void {
  if (typeof IntersectionObserver === "undefined") {
    recordInTurn(run);
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      recordInTurn(run);
    },
    { rootMargin: "100% 0px" },
  );
  observer.observe(target);
}

function assetSets(): HTMLElement[] {
  const sets = [...new Set(ASSETS.map((asset) => asset.set))];
  return sets.map((set) =>
    element(
      "section",
      { class: "sr-area", "aria-labelledby": `assets-${set}` },
      element("h3", { id: `assets-${set}` }, set),
      element(
        "ul",
        { class: "sr-assets" },
        ...ASSETS.filter((asset) => asset.set === set).map((asset) =>
          element("li", {}, element("figure", {}, drawingOf(asset), element("figcaption", {}, element("code", {}, `${set}.${asset.id}`), ...(asset.mark ? [element("span", { class: "sr-mark-owner" }, asset.mark.owner ? `A mark of ${asset.mark.owner}` : "A trademark of its owner")] : [])))),
        ),
      ),
    ),
  );
}

/** The states of one component, with the label its example thing shows in each. */
function componentTable(component: ShownComponent): HTMLElement {
  const thing = component.example === null ? "A thing of it, which writes no text," : `The thing ${component.example}`;
  return element(
    "section",
    { class: "sr-area", id: `component-${component.id}`, "aria-labelledby": `component-${component.id}-title` },
    element("h3", { id: `component-${component.id}-title` }, element("code", {}, component.id), ` ${component.title}`),
    element(
      "table",
      { class: "sr-table" },
      element("caption", {}, `Used by examples/golden/${component.story}. ${thing} reads, in each state:`),
      element("thead", {}, element("tr", {}, element("th", { scope: "col" }, "State"), element("th", { scope: "col" }, "Text"), element("th", { scope: "col" }, "Drawn as"))),
      element(
        "tbody",
        {},
        ...component.states.map((state) => element("tr", {}, element("td", {}, element("code", {}, state.name)), element("td", {}, state.text), element("td", {}, element("span", { class: "sr-state" }, state.label)))),
      ),
    ),
  );
}

function themeTable(name: ThemeName): HTMLElement {
  const rows = swatches(name).map((swatch) =>
    element(
      "tr",
      {},
      element("td", {}, element("span", { class: "sr-swatch", style: `background:${swatch.value}`, "aria-hidden": "true" }), element("code", {}, swatch.token)),
      element("td", {}, swatch.word === null ? "" : element("code", {}, swatch.word)),
      element("td", {}, element("code", {}, swatch.value)),
      element("td", { class: "sr-number" }, `${swatch.contrast.toFixed(1)}:1`),
    ),
  );
  return element(
    "table",
    { class: "sr-table" },
    element("caption", {}, `The ${name} theme. A label behind a spotlight turns to color.text.muted at full opacity: ${dimmedLabel(name).toFixed(1)}:1 on a dimmed node.`),
    element("thead", {}, element("tr", {}, element("th", { scope: "col" }, "Token"), element("th", { scope: "col" }, "In a document"), element("th", { scope: "col" }, "Value"), element("th", { scope: "col", class: "sr-number" }, "On the canvas"))),
    element("tbody", {}, ...rows),
  );
}

/** The dialog that holds a full player. Closing it stops and removes the player. */
function dialog(): HTMLDialogElement {
  const box = element("dialog", { class: "sr-dialog", "aria-label": "Player" });
  const close = element("button", { type: "button", class: "sr-close" }, "Close");
  close.addEventListener("click", () => box.close());
  box.append(close, element("div", { class: "sr-player" }));
  box.addEventListener("close", () => {
    openPlayer?.dispose();
    openPlayer = null;
    box.querySelector(".sr-player")?.replaceChildren();
  });
  return box;
}

function openDialog(label: string): { box: HTMLDialogElement; host: HTMLElement } {
  const box = root.querySelector("dialog") as HTMLDialogElement;
  const host = box.querySelector(".sr-player") as HTMLElement;
  box.setAttribute("aria-label", label);
  host.replaceChildren();
  box.showModal();
  return { box, host };
}

function openTimeline(entry: GalleryEntry, timeline: Timeline): void {
  const { host } = openDialog(entry.title);
  openPlayer = new TimelinePlayer(host, timeline, rendererTheme(themeName), { title: entry.title, description: entry.description, reducedMotion });
}

function openStory(title: string, plan: Plan, pictures: Readonly<Record<string, string>> = {}, images: ReadonlyMap<string, string> = new Map()): void {
  const { host } = openDialog(title);
  openPlayer = new Player(host, plan, rendererTheme(themeName), { reducedMotion, pictures, images });
}

/** The pictures of a compiled story, each checked as a page checks the images it carries. */
function imagesOf(images: Readonly<Record<string, string>>): Map<string, string> {
  const checked = new Map<string, string>();
  for (const [path, address] of Object.entries(images)) {
    const image = imageAddressOf(address);
    if (image !== undefined) checked.set(path, image);
  }
  return checked;
}
