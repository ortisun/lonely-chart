// The page of timelines: it lists the timelines of the gallery, records the one named in the
// address `?timeline=<id>` and plays it. It reads the same themes as the player of a story
// and follows the system between light and dark. A timeline that typesets TeX waits for
// MathJax, which is loaded only then, as a part of the page of its own.
import type { Theme } from "@lonely-chart/renderer-svg";
import { type TexRenderer, type TextMeasure, estimateText, record } from "@lonely-chart/visual-runtime";

import { GALLERY, type GalleryEntry } from "./gallery/index.ts";
import { DARK_QUERY, type ThemeName, pageStyle, preferredTheme, rendererTheme, themeOfAddress } from "./theme.ts";
import { TimelinePlayer } from "./timeline-player.ts";
import "./styles.css";
import "./timelines.css";

const root = document.getElementById("app") as HTMLElement;
// A theme named in the address wins over the one the system asks for.
const named = themeOfAddress(location.search);
let themeName: ThemeName = named ?? preferredTheme(matchMedia);
let player: TimelinePlayer | null = null;

applyTheme();
matchMedia(DARK_QUERY).addEventListener("change", () => {
  if (named) return;
  themeName = preferredTheme(matchMedia);
  applyTheme();
  player?.setTheme(rendererTheme(themeName));
});

const wanted = new URLSearchParams(location.search).get("timeline");
const entry = GALLERY.find((candidate) => candidate.id === wanted) ?? (wanted === null ? GALLERY[0] : undefined);
if (entry) void start(entry);
else unknown(wanted ?? "");

/** Set the tokens of the theme as CSS variables, so the page reads only tokens. */
function applyTheme(): void {
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(pageStyle(themeName))) style.setProperty(name, value);
}

/**
 * The width of a text as this browser draws it in the fonts of the theme, so that what is
 * placed beside a text is placed beside what is drawn.
 */
function canvasMeasure(theme: Theme): TextMeasure {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return estimateText;
  return (text, font) => {
    const family = font.family === "mono" ? theme.monoFamily : theme.fontFamily;
    context.font = `${font.italic ? "italic " : ""}${font.weight === "bold" ? "bold " : ""}100px ${family}`;
    return context.measureText(text).width / 100;
  };
}

async function start(chosen: GalleryEntry): Promise<void> {
  try {
    let tex: TexRenderer | undefined;
    if (chosen.tex) {
      root.setAttribute("aria-busy", "true");
      const { createMathJaxRenderer } = await import("@lonely-chart/visual-runtime/mathjax");
      tex = await createMathJaxRenderer();
      root.removeAttribute("aria-busy");
    }
    const measureText = canvasMeasure(rendererTheme(themeName));
    const timeline = record(chosen.construct, tex ? { measureText, tex } : { measureText });
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    player = new TimelinePlayer(root, timeline, rendererTheme(themeName), { title: chosen.title, description: chosen.description, reducedMotion });
    player.side.append(list(chosen));
    document.title = `${chosen.title} · lonely-chart`;
    // Exposed for the tests in a browser and for the console; not an interface.
    (window as unknown as { lonelyChart: TimelinePlayer }).lonelyChart = player;
  } catch (error) {
    message("This timeline could not be recorded", error instanceof Error ? error.message : String(error));
  }
}

/** The list of the timelines, as links: each one is an address a viewer can keep. */
function list(current: GalleryEntry | null): HTMLElement {
  const nav = document.createElement("nav");
  nav.className = "lc-chapters lc-gallery";
  nav.setAttribute("aria-label", "Timelines");
  const heading = document.createElement("h2");
  heading.textContent = "Timelines";
  const items = document.createElement("ul");
  for (const candidate of GALLERY) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `?timeline=${encodeURIComponent(candidate.id)}${named ? `&theme=${named}` : ""}`;
    link.textContent = candidate.title;
    if (candidate === current) link.setAttribute("aria-current", "page");
    item.append(link);
    items.append(item);
  }
  nav.append(heading, items);
  return nav;
}

function unknown(id: string): void {
  message("No timeline has this name", `The address asks for the timeline "${id}", which the gallery does not have. Choose one of the list.`);
}

function message(title: string, text: string): void {
  const box = document.createElement("main");
  box.className = "lc-message";
  const heading = document.createElement("h1");
  heading.textContent = title;
  const body = document.createElement("p");
  body.textContent = text;
  box.append(heading, body, list(null));
  root.replaceChildren(box);
  document.title = `${title} · lonely-chart`;
}
