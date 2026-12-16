// The section of the showroom that shows the controls of the studio: each control of the
// design system in each of its states, side by side in the light and the dark theme, so a
// reader compares a state across the themes at a glance.
import type { Connecting, Guides, HandleKinds } from "@lonely-chart/renderer-svg";
import type { Reported } from "@lonely-chart/contracts";
import type { RenderedSpecimen } from "@lonely-chart/design-system/specimens";

/** The controls wider than half the section, whose tiles take the whole row. */
const WIDE = new Set(["ModalDialog", "Banner"]);

/** An element with its attributes and children, as the rest of the showroom builds them. */
function make(tag: string, attributes: Record<string, string>, ...children: Array<Node | string>): HTMLElement {
  const created = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) created.setAttribute(name, value);
  created.append(...children);
  return created;
}

/**
 * The tiles of the controls of the studio: for each control its title, what it is for, and
 * one row a state, with the control in the light theme and in the dark one. The markup was
 * rendered from the design system when the page was built.
 *
 * @example
 * studioTiles(CONTROLS)[0].querySelector("h3")?.textContent; // "Main button"
 */
export function studioTiles(controls: readonly RenderedSpecimen[]): HTMLElement[] {
  return controls.map((control) => {
    const rows = control.states.map((state) => {
      const shown = (theme: "light" | "dark") => {
        const cell = make("td", { class: `sr-control lc-${theme}` });
        // Markup rendered from the design system's own source when the page was built.
        cell.innerHTML = state.html;
        return cell;
      };
      return make("tr", {}, make("th", { scope: "row" }, state.name), shown("light"), shown("dark"));
    });
    return make(
      "article",
      { class: WIDE.has(control.component) ? "sr-tile sr-controls sr-controls-wide" : "sr-tile sr-controls", id: `control-${control.title.toLowerCase().replaceAll(" ", "-")}` },
      make("h3", {}, control.title),
      make("p", { class: "sr-muted" }, control.description, " ", make("code", {}, control.component)),
      make("table", {}, make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "State"), make("th", { scope: "col" }, "Light"), make("th", { scope: "col" }, "Dark"))), make("tbody", {}, ...rows)),
    );
  });
}

/** A state of the home page of the studio, as the showroom receives it. */
export interface HomeState {
  readonly name: string;
  readonly html: string;
}

/**
 * The tile of the home page of the studio: one row a state, in the light theme and in the
 * dark one. `picture` draws the picture of each template into its empty frame, by the place
 * of its card, in the theme of the frame.
 *
 * @example
 * homeTile(HOME.states, drawPicture).querySelectorAll("tbody tr").length; // 9
 */
export function homeTile(states: readonly HomeState[], picture: (frame: HTMLElement, theme: "light" | "dark", which: number) => void): HTMLElement {
  const rows = states.map((state) => {
    const shown = (theme: "light" | "dark") => {
      const frame = make("div", { class: "sr-shell-frame sr-home-frame" });
      // Markup rendered from the studio's own source when the page was built.
      frame.innerHTML = state.html;
      frame.querySelectorAll<HTMLElement>(".studio-home-picture").forEach((each, which) => picture(each, theme, which));
      return make("td", { class: `sr-control sr-shell lc-${theme}` }, frame);
    };
    return make("tr", {}, make("th", { scope: "row" }, state.name), shown("light"), shown("dark"));
  });
  return make(
    "article",
    { class: "sr-tile sr-controls sr-controls-wide", id: "studio-home" },
    make("h3", {}, "The home page"),
    make(
      "p",
      { class: "sr-muted" },
      "The studio without a document: it starts a story from a template, the blank one first, each card with the end of one of its scenes drawn by the studio's renderer, its pattern and its number of scenes, and lists the documents of the folder, the most recently changed first, with when each changed, its errors and Play. The list says it is being read only after 300 milliseconds, says what failed and offers Try again, names the next action in a folder with no document, and offers no template when serve serves one file. Pressing a card opens a dialog with the title and the file it names. Open a bundle imports a .lcpkg into a new folder, says so while it works, and reports what came in and what did not, or why the bundle was refused with nothing written. ",
      make("code", {}, "apps/studio/src/home.tsx"),
    ),
    make("table", { class: "sr-shell-table" }, make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "State"), make("th", { scope: "col" }, "Light"), make("th", { scope: "col" }, "Dark"))), make("tbody", {}, ...rows)),
  );
}

/** A state of the shell of the studio, as the showroom receives it. */
export interface ShellState {
  readonly name: string;
  /** The plan drawn into its canvas, by its place among the shell's plans, or null. */
  readonly plan: number | null;
  /** The text shown read only in its code region, or null. */
  readonly code: { readonly text: string; readonly diagnostics: readonly Reported[] } | null;
  /**
   * What is selected: the keys outlined on the canvas, the key of the box that shows its
   * handles or null, and the span selected in the code.
   */
  readonly selection: { readonly keys: readonly string[]; readonly handles: string | null; readonly handleKinds?: HandleKinds | null; readonly connecting?: Connecting | null; readonly guides?: Guides | null; readonly camera?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null; readonly marquee?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null; readonly from: number; readonly to: number } | null;
  /** The time of the scene drawn, from its start; the end of the scene when null or absent. */
  readonly timeMs?: number | null;
  /** The scene of the first story drawn, by its identifier; the first scene when null. */
  readonly scene?: string | null;
  /** The opacity at which the canvas draws what the moment does not show, as the studio draws it; nothing when absent. */
  readonly ghost?: number;
  /** What the dialog Export image pictures: the keys it shows and the region around them, or null. */
  readonly picture?: { readonly keys: readonly string[]; readonly camera: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } } | null;
  readonly html: string;
}

/** What draws the parts of a state the markup leaves empty: the scene of a plan, and the code. */
export interface ShellDrawing {
  readonly scene: (stage: HTMLElement, theme: "light" | "dark", plan: number, selected: readonly string[], handles: string | null, handleKinds: HandleKinds | null, connecting: Connecting | null, guides: Guides | null, camera?: NonNullable<ShellState["selection"]>["camera"], timeMs?: number | null, scene?: string | null, ghost?: number, marquee?: NonNullable<ShellState["selection"]>["marquee"]) => void;
  readonly code: (mount: HTMLElement, code: NonNullable<ShellState["code"]>, selection: ShellState["selection"]) => void;
  /** Draw the picture of the dialog Export image into its preview, by the renderer's export. */
  readonly picture: (preview: HTMLElement, theme: "light" | "dark", plan: number, picture: NonNullable<ShellState["picture"]>) => void;
}

/**
 * The tile of the shell of the studio: one row a state of design 2, contract 4, with the shell
 * in the light theme and in the dark one. `draw.scene` puts the scene of the state's plan into
 * the empty canvas of each state that has one, with the theme of its frame, as the studio draws
 * it, `draw.code` its text into its code region, and `draw.picture` the picture of the dialog
 * Export image into its preview.
 *
 * @example
 * shellTile(SHELL.states, { scene: drawScene, code: drawText, picture: drawPicture }).querySelectorAll("tbody tr").length; // 45
 */
export function shellTile(states: readonly ShellState[], draw: ShellDrawing): HTMLElement {
  const rows = states.map((state) => {
    const shown = (theme: "light" | "dark") => {
      const frame = make("div", { class: "sr-shell-frame" });
      // Markup rendered from the studio's own source when the page was built.
      frame.innerHTML = state.html;
      const stage = frame.querySelector<HTMLElement>(".studio-stage");
      if (state.plan !== null && stage) draw.scene(stage, theme, state.plan, state.selection?.keys ?? [], state.selection?.handles ?? null, state.selection?.handleKinds ?? null, state.selection?.connecting ?? null, state.selection?.guides ?? null, state.selection?.camera ?? null, state.timeMs ?? null, state.scene ?? null, state.ghost, state.selection?.marquee ?? null);
      const preview = frame.querySelector<HTMLElement>(".studio-export-preview");
      if (state.picture && state.plan !== null && preview) draw.picture(preview, theme, state.plan, state.picture);
      const mount = frame.querySelector<HTMLElement>(".studio-code-mount");
      if (state.code && mount) draw.code(mount, state.code, state.selection);
      // The storyboard scrolls to the scene chosen, as the studio's focus would, once laid out.
      requestAnimationFrame(() => {
        const strip = frame.querySelector<HTMLElement>(".studio-filmstrip");
        const chosen = strip?.querySelector<HTMLElement>(".studio-card[aria-selected='true']");
        if (strip && chosen) strip.scrollLeft = Math.max(0, chosen.offsetLeft - strip.offsetLeft - chosen.offsetWidth);
      });
      return make("td", { class: `sr-control sr-shell lc-${theme}` }, frame);
    };
    return make("tr", {}, make("th", { scope: "row" }, state.name), shown("light"), shown("dark"));
  });
  return make(
    "article",
    { class: "sr-tile sr-controls sr-controls-wide", id: "studio-shell" },
    make("h3", {}, "The shell"),
    make(
      "p",
      { class: "sr-muted" },
      "The studio's top bar and canvas in each state: the empty state names the next action, the loading state appears only after 300 milliseconds, the error state says what failed and what to do, the canvas keeps the last plan that compiled while the text does not parse, a selection is outlined thinly on the canvas, with eight square handles and a round one on one box, and selected in the code, while the style panel over the left of the canvas, as in Excalidraw, offers the rows the things selected take, stroke and background swatches with the color chosen, which opens the colors the document uses, a grid of every color of the theme with a key each, q to b, the five shades of the hue chosen with the keys 1 to 5, each shade too light for a line or too dark for words saying so, and a field for a hex code, as the color picker of Excalidraw, the fill once there is a background, hachure, cross-hatch or solid, stroke width, stroke style, the sloppiness of the line, architect, artist or cartoonist, the edges of a rectangle or a diamond, sharp or round, as the state The style of a diamond shows for a round diamond, hatched and drawn by the hand of an artist with its words in handwriting, which the state Drawing with the tools shows in full, the arrow type straight, curved or elbow, the arrowheads of the start and the end, font family, hand-drawn, normal or code, font size, text align and text position, the opacity, a slider from 0 to 100 by tens whose release is one change, the four buttons of the layers, the alignment of two things or more, and Duplicate, Delete and Group, and the main menu at the top left of the canvas goes to all documents and to Play, chooses the theme of the studio and writes the background of the canvas, two boxes dragged together write their new places into the code, as the frame of a group moves its members, Delete removes what is selected with the connectors that join it, Ctrl D duplicates it as a new entity revealed at the end of the scene, Ctrl G groups it in a frame and Ctrl Shift G takes the group apart, a drag from one of the four ports of a box draws the connector as it will be, pulled by the box it comes near, which is outlined with the middles of its sides, the one the end is fixed to filled, as Excalidraw binds an arrow and draw.io fixes it to a point, while over no box it shows the copy of the box that a drop there adds, connected, as the state A connector over no box shows, Ctrl or Cmd with an arrow adds the next box that way, connected, as Excalidraw's flowchart, each port shows an arrow pointing away from its box, and a click on it, with no drag, adds a copy of the box that way, a new thing like it, connected from it, as the arrows of draw.io do, the box selected has a pad beside its top right, as in the BPMN modelers, with Add a connected box, Connect to…, Change the shape and Delete, and the right button opens the menu of what is under the pointer, Cut, Copy, Duplicate and Delete, Edit the words, Connect to… and Add a connected box, the layers and the groups, each group after a line, or on the empty canvas Paste, Select all, Add a box here, Add a text here and Show the whole scene, Enter puts the words of a box in a field over it, only the words and the caret where the canvas draws them, Alt with a letter aligns the boxes selected and Alt Shift spaces them evenly, a drag over the empty canvas draws a dashed rectangle and selects the boxes wholly inside it, offering Group and Delete in the inspector, a connector selected shows its route, its line, its end and its start first in the inspector, drawn dashed with an open arrow at its end and an arrow at its start, the words of a box stand at its top left by its text align and text position, with Text in use in the tools over the canvas, what the moment does not show yet is drawn faint so it can still be selected, Shift 2 zooms to what is selected, the corner at the lower left of the canvas holds Zoom out, the zoom, which a click turns back to the whole scene, Zoom in, Undo and Redo, each greyed when it cannot apply, and while the view is zoomed or moved a minimap at the lower right shows the whole scene with the part in sight framed, where a press or a drag moves the view, Ctrl F opens Find on the canvas over its top right, which finds the boxes and connectors of the scene by their words, says which of how many is shown, marks the words in each thing found and goes to it with Enter, as the state Finding on the canvas shows, Ctrl K or Search in the top bar opens the command palette, where words find the commands of the studio with their group and their keys and a command that cannot apply now says why, as the state The command palette shows, and ? or Keys in the main menu shows every key of the studio in four groups, as the state The keys shows, the inspector beside the canvas shows the properties of the selection or of the scene, each value as the document writes it, a place as 760, 490 in XML and [760, 490] in YAML, the basic keys first and the others under Advanced, and keeps showing them when an identifier is renamed, with Use the name everywhere above the fields of a box whose view says it differently, the storyboard under the canvas shows the scenes of the story as cards, each with its view, steps, length and problems, and Space picks a card up to move it with the arrows, the scenes a choice leads to stand in lanes under the scene that offers it, each saying the scene it returns to, with nothing selected the inspector's In this scene lists the actions of the scene and the canvas shows the moment after the one chosen, whose own fields stand under the list, a key that holds parts, such as the actions of a scene or the appearances of a view, is a list whose rows open on Move up, Move down, Copy and Remove and the item's own fields, a together showing its own actions, or the whole key edited as text, its element of XML, and it offers the actions to add after that moment, for the scene, with Add a choice, or for the box selected, a failed write and a change on disk say what to do, a Mermaid view is drawn from the file serve reads, Assets, at the end of the tools over the canvas, opens the asset drawer over the left of the canvas, where a word finds a drawing of the asset sets, with the author's library first, boxes kept by Add to library for any document, each with a sketch of its boxes, and the drawer opened by Replace with an asset… to draw a box with a drawing while its name, words and connections stay, those it names before those only tagged with it, and a press or a drag places it, and once a scene is on screen the tools float over the top of the canvas in Excalidraw's order, after the lock that keeps the tool in use, Q: Hand, Selection, Rectangle, Diamond, Ellipse, Arrow, Line, Draw, Text, Frame, Eraser and Space, each with its letter, and the first ten with their number, Rectangle, Diamond, Ellipse and Text putting what they make where the canvas is clicked, at the size of the dashed rectangle a drag over the canvas draws, square with Shift, or at the free place nearest the middle with Enter, Line drawing a straight line kept to steps of 15 degrees with Shift, Draw a line by hand that the document writes as points from its place, as the state Drawing with the tools shows around a diamond, the Eraser deleting what a drag passes over, the Hand only moving the view, a drag with Alt copying what it moves and a drag with Shift keeping to one axis, a text then typed in a field with no border or background over the canvas, which leaves out the words being typed, and Arrow joining the box a drag starts on to the box it ends on, Frame drawing a container around the boxes a drag covers, which holds them and carries them when it moves, a box dropped in a container joining it and one dragged out leaving it, Space moving what stands beyond the line a drag starts from and widening or heightening the containers it crosses, Add a lane in the pad and the menu of a container putting a lane of the same size under it, Ctrl Shift L locking what is selected so that a click passes it by and the right button on it offers only Unlock, and Layers in the top bar listing the parts of the view front first, each container's parts one step in, with an eye that hides a part on the canvas only and a lock, as the state Containers, lanes and layers shows, a connector selected showing the handles of its route, as the state Changing the route of a connector shows: its two ends, which a drag drops on another box to join it there or near the middle of a side to fix the end to that side, its bends, which a drag moves and a double click removes, and a fainter handle halfway between each two, which a drag turns into a bend, while an elbow goes around the other boxes of its view rather than through them, while Add a scene in the storyboard puts a scene after the one on screen, and a canvas that was blank lists its first steps over its top right, ticked from the document, with how to do the next one, and says when all three are done. When an agent proposed changes through lonely-chart mcp, a banner under the top bar counts those that apply and those that no longer do, and Review opens a dialog with the summary of each, its difference with every line said as removed or added, and Accept, or why it no longer applies. Export image, from the main menu, the menu of the right button or Ctrl Shift E, opens a dialog that shows the picture it makes, of what is selected with the arrows inside it or of the whole scene, with the background of the canvas or none, and saves it as PNG at one, two or three pixels a unit or as SVG, or copies the PNG; Alt R only views, as the state Only viewing shows, the tools and the panels gone and the canvas moving and zooming while nothing edits; Alt Z hides the top bar and the panels and keeps the tools, as the state Without panels shows; and each mode keeps the button that leaves it at the foot of the canvas. The code region shows the document's text, read only here, highlighted in its spelling: XML for the golden presentations, the primary spelling of LCL, and YAML for the Mermaid view. ",
      make("code", {}, "apps/studio"),
    ),
    make("table", { class: "sr-shell-table" }, make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "State"), make("th", { scope: "col" }, "Light"), make("th", { scope: "col" }, "Dark"))), make("tbody", {}, ...rows)),
  );
}
