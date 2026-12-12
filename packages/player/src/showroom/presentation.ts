// The tile of the showroom that shows the slide show of the player, after PowerPoint's: its
// toolbar, the number typed before Enter, the overlay of the shortcuts, the black and white
// screens and the end of the show, each in the light and the dark theme. Each frame is built
// by the player's own code, `slideShowView` and `paintSlideShow`, over a still of a golden
// presentation, so the tile shows what a presenter sees.
import { type SlideShowState, paintSlideShow, slideShowView } from "../presentation.ts";
import { type ThemeName, pageStyle } from "../theme.ts";

/** A state of the slide show that the tile shows, with the name of its row. */
export interface ShownSlideShowState {
  readonly name: string;
  readonly state: SlideShowState;
}

const AT: Omit<SlideShowState, "counter"> = { curtain: null, help: false, awake: false, pointer: "auto", typed: "" };

/**
 * The states the tile shows, in their order: the show with its toolbar, a number typed, the
 * shortcuts, the black screen, the white screen and the end of the show.
 *
 * @example
 * SLIDE_SHOW_STATES.map((shown) => shown.name)[0]; // "Presenting, the toolbar shown"
 */
export const SLIDE_SHOW_STATES: readonly ShownSlideShowState[] = [
  { name: "Presenting, the toolbar shown", state: { ...AT, awake: true, counter: "Scene 3 of 6" } },
  { name: "5 typed, before Enter", state: { ...AT, awake: true, typed: "5", counter: "Scene 3 of 6" } },
  { name: "The shortcuts (F1)", state: { ...AT, help: true, counter: "Scene 3 of 6" } },
  { name: "Black screen (B)", state: { ...AT, curtain: "black", counter: "Scene 3 of 6" } },
  { name: "White screen (W)", state: { ...AT, curtain: "white", counter: "Scene 3 of 6" } },
  { name: "The end of the show", state: { ...AT, curtain: "end", counter: "Scene 6 of 6" } },
];

/**
 * The tile of the slide show: one row a state, in a light frame and a dark one. `draw` puts
 * the still of a scene into the stage of each frame, in the theme of the frame, as the player
 * draws it during a show: letterboxed on black. The frames are inert, since they show a state
 * and run nothing.
 *
 * @example
 * slideShowTile(drawStill).querySelectorAll("tbody tr").length; // 6
 */
export function slideShowTile(draw: (stage: HTMLElement, theme: ThemeName) => void): HTMLElement {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: Array<Node | string>): HTMLElementTagNameMap[K] => {
    const made = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
    made.append(...children);
    return made;
  };
  const rows = SLIDE_SHOW_STATES.map(({ name, state }) => {
    const shown = (theme: ThemeName) => {
      const frame = make("div", { class: "lc-presenting sr-show-frame", inert: "" });
      for (const [variable, value] of Object.entries(pageStyle(theme))) frame.style.setProperty(variable, value);
      const stage = make("div", { class: "lc-stage" });
      const view = slideShowView(document);
      view.layer.hidden = false;
      frame.append(stage, view.layer);
      paintSlideShow(view, frame, state);
      draw(stage, theme);
      return make("td", { class: `sr-control sr-shell lc-${theme}` }, frame);
    };
    return make("tr", {}, make("th", { scope: "row" }, name), shown("light"), shown("dark"));
  });
  return make(
    "article",
    { class: "sr-tile sr-controls sr-controls-wide", id: "story-slide-show" },
    make("h3", {}, "The slide show"),
    make(
      "p",
      { class: "sr-muted" },
      "Present, or F5, plays a story as PowerPoint's Slide Show does: in full screen, or in the whole window when the browser refuses it, the canvas letterboxed on black, one scene a press of Next. The toolbar comes at the bottom left when the pointer moves and goes after 3 seconds; a number then Enter goes to that scene; B and W give a black or a white screen until any key; F1 lists the shortcuts; after the last scene the show says it ended. Built by ",
      make("code", {}, "packages/player/src/presentation.ts"),
      ".",
    ),
    make("table", { class: "sr-shell-table" }, make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "State"), make("th", { scope: "col" }, "Light"), make("th", { scope: "col" }, "Dark"))), make("tbody", {}, ...rows)),
  );
}
