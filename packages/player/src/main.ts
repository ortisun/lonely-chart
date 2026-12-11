// The page of the player: it plays the plan embedded in the page, as in the offline file that
// `lonely-chart build --html` writes; otherwise it loads one from the address `?plan=<url>` or
// from a file the viewer opens or drops on the page. Without a plan it says how to make one. It draws with the
// light theme, or the dark one when the system asks for it, and follows a change at once,
// unless the address names a theme with `?theme=`.
import type { Plan } from "@lonely-chart/contracts";

import { acceptDrops, choosePlan } from "./drop.ts";
import { EMBEDDED_PLAN } from "./offline.ts";
import { Player } from "./player.ts";
import { DARK_QUERY, type ThemeName, pageStyle, preferredTheme, rendererTheme, themeOfAddress } from "./theme.ts";
import "./styles.css";

const root = document.getElementById("app") as HTMLElement;
// A theme named in the address, `?theme=light` or `?theme=dark`, wins over the system's.
const named = themeOfAddress(location.search);
let themeName: ThemeName = named ?? preferredTheme(matchMedia);
let player: Player | null = null;
// Each request for a plan takes the next number; a slower one that finds a later number gives
// way, so a plan dropped while the address loads is not replaced when the load ends.
let request = 0;

applyTheme();
matchMedia(DARK_QUERY).addEventListener("change", () => {
  if (named) return;
  themeName = preferredTheme(matchMedia);
  applyTheme();
  player?.setTheme(rendererTheme(themeName));
});
const embedded = document.getElementById(EMBEDDED_PLAN);
const address = new URLSearchParams(location.search).get("plan");
if (embedded) {
  try {
    start(JSON.parse(embedded.textContent ?? "") as Plan);
  } catch (error) {
    failed(error);
  }
} else {
  // The offline file holds its plan; any other page takes a plan dropped on it.
  acceptDrops(document, { over: invite, drop: dropped });
  if (address) void load(address);
  else empty();
}

/** Set the tokens of the theme as CSS variables, so the page reads only tokens. */
function applyTheme(): void {
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(pageStyle(themeName))) style.setProperty(name, value);
}

async function load(url: string): Promise<void> {
  // A loading state appears only when loading takes longer than 300 ms (design 2, contract 4).
  const mine = ++request;
  const slow = setTimeout(() => {
    if (mine === request) message("Loading the plan…", "");
  }, 300);
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The plan at ${url} could not be loaded: the server answered ${response.status}.`);
    }
    const text = await response.text();
    if (mine === request) start(JSON.parse(text) as Plan);
  } catch (error) {
    if (mine === request) failed(error);
  } finally {
    clearTimeout(slow);
  }
}

function start(plan: Plan): void {
  player?.dispose();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  player = new Player(root, plan, rendererTheme(themeName), { reducedMotion });
  document.title = `${plan.document.title} · lonely-chart`;
  // Exposed for the tests in a browser and for the console; not an interface.
  (window as unknown as { lonelyChart: Player }).lonelyChart = player;
}

/** The invitation shown while a file is dragged over the page. */
function invite(active: boolean): void {
  let overlay = document.querySelector<HTMLElement>(".lc-drop");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "lc-drop";
    // Dragging is done with a pointer; the keyboard has Open a plan.
    overlay.setAttribute("aria-hidden", "true");
    const text = document.createElement("p");
    text.textContent = "Drop the plan to play it";
    overlay.append(text);
    document.body.append(overlay);
  }
  overlay.hidden = !active;
}

async function dropped(files: readonly File[]): Promise<void> {
  const mine = ++request;
  const chosen = choosePlan(files);
  if ("problem" in chosen) {
    failed(new Error(chosen.problem));
    return;
  }
  try {
    const text = await chosen.file.text();
    if (mine === request) start(JSON.parse(text) as Plan);
  } catch (error) {
    if (mine === request) failed(error);
  }
}

/** **Open a plan**: a hidden file input and the label that shows it as a button. */
function openControls(): HTMLElement[] {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.id = "lc-file";
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      start(JSON.parse(await file.text()) as Plan);
    } catch (error) {
      failed(error);
    }
  });
  const label = document.createElement("label");
  label.htmlFor = "lc-file";
  label.className = "lc-primary lc-file";
  label.textContent = "Open a plan";
  return [input, label];
}

function empty(): void {
  const code = (text: string) => {
    const element = document.createElement("code");
    element.textContent = text;
    return element;
  };
  const how = document.createElement("p");
  how.append("A plan is the file that ", code("lonely-chart build <document>"), " writes beside a document, named ", code("<name>.plan.json"), ".");
  const drop = document.createElement("p");
  drop.textContent = "Open one, or drop it anywhere on this page.";
  message("Open a plan to play it", "", [how, drop, ...openControls()]);
}

function failed(error: unknown): void {
  const text = error instanceof Error ? error.message : String(error);
  // The message takes the place of a story that was playing: stop its clock and its keys.
  player?.dispose();
  player = null;
  // The offline file can play only its own plan, so it offers no other.
  if (embedded) {
    message("This plan cannot be played", text);
    return;
  }
  const again = document.createElement("p");
  again.textContent = "Open another plan, or drop one on this page.";
  message("This plan cannot be played", text, [again, ...openControls()]);
}

function message(title: string, body: string, extra: HTMLElement[] = []): void {
  const box = document.createElement("section");
  box.className = "lc-message";
  const heading = document.createElement("h1");
  heading.textContent = title;
  box.append(heading);
  if (body !== "") {
    const paragraph = document.createElement("p");
    paragraph.textContent = body;
    box.append(paragraph);
  }
  box.append(...extra);
  root.replaceChildren(box);
}
