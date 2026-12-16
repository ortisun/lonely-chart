// The tile of the showroom that shows the player inside another page (`?embed`): a common
// column of text and a phone, waiting, playing, exploring and with the outline open, each in
// the light and the dark theme. Each frame is the player itself over a golden presentation,
// at the size a page gives it, so the tile shows what a reader of that page sees.
import type { Player } from "../player.ts";
import { type ThemeName, pageStyle } from "../theme.ts";

/** A state of the embedded player that the tile shows. */
export interface ShownEmbeddedState {
  /** The name of its row. */
  readonly name: string;
  /** The size of the frame the page gives, in pixels. */
  readonly width: number;
  readonly height: number;
  /** Brings a player that waits to the state. */
  readonly reach: (player: Player) => void;
}

/**
 * The states the tile shows, in their order.
 *
 * @example
 * EMBEDDED_STATES.map((shown) => shown.name)[0]; // "Waiting, in a column of 720 pixels"
 */
export const EMBEDDED_STATES: readonly ShownEmbeddedState[] = [
  { name: "Waiting, in a column of 720 pixels", width: 720, height: 460, reach: () => undefined },
  {
    name: "Exploring, the panel beside the stage",
    width: 720,
    height: 460,
    reach: (player) => void player.explore("transport"),
  },
  { name: "Waiting, on a phone of 390 pixels", width: 390, height: 290, reach: () => undefined },
  { name: "The outline over the stage, on a phone", width: 390, height: 290, reach: (player) => player.openOutline() },
];

/**
 * The tile of the embedded player: a row for each state, in both themes. `mount` builds a
 * player in a host of the size of the state, once the host is in the page.
 *
 * @example
 * embeddedTile((host, theme) => new Player(host, plan, rendererTheme(theme), { reducedMotion: true, embedded: true }))
 *   .querySelectorAll(":scope > table > tbody > tr").length; // 4
 */
export function embeddedTile(mount: (host: HTMLElement, theme: ThemeName) => Player): HTMLElement {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: Array<Node | string>): HTMLElementTagNameMap[K] => {
    const made = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
    made.append(...children);
    return made;
  };
  const rows = EMBEDDED_STATES.map(({ name, width, height, reach }) => {
    const shown = (theme: ThemeName) => {
      const host = make("div", { class: "sr-embedded-frame", inert: "" });
      for (const [variable, value] of Object.entries(pageStyle(theme))) host.style.setProperty(variable, value);
      host.style.width = `${width}px`;
      host.style.height = `${height}px`;
      reach(mount(host, theme));
      return make("td", { class: `sr-control sr-shell lc-${theme}` }, host);
    };
    return make("tr", {}, make("th", { scope: "row" }, name), shown("light"), shown("dark"));
  });
  return make(
    "article",
    { class: "sr-tile sr-controls sr-controls-wide", id: "story-embedded" },
    make("h3", {}, "A story inside another page"),
    make(
      "p",
      { class: "sr-muted" },
      "With ?embed in its address, the page of a story goes in a frame of a page of text: the stage over one line of controls, with no header. It waits with its first scene drawn, and Play starts that scene from its beginning. What a viewer explores opens beside the stage, and over it in a frame narrower than 640 pixels. Built by ",
      make("code", {}, "packages/player/src/player.ts"),
      ".",
    ),
    make("table", { class: "sr-shell-table" }, make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "State"), make("th", { scope: "col" }, "Light"), make("th", { scope: "col" }, "Dark"))), make("tbody", {}, ...rows)),
  );
}
