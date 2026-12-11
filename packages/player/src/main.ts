// The page of the player: it plays the plan embedded in the page, as in the offline file that
// `lonely-chart build --html` writes; otherwise it loads one from the address `?plan=<url>` or
// from a file the viewer opens. Without a plan it says how to make one. It draws with the
// light theme, or the dark one when the system asks for it, and follows a change at once.
import type { Plan } from "@lonely-chart/contracts";

import { EMBEDDED_PLAN } from "./offline.ts";
import { Player } from "./player.ts";
import { DARK_QUERY, type ThemeName, pageStyle, preferredTheme, rendererTheme } from "./theme.ts";
import "./styles.css";

const root = document.getElementById("app") as HTMLElement;
let themeName: ThemeName = preferredTheme(matchMedia);
let player: Player | null = null;

applyTheme();
matchMedia(DARK_QUERY).addEventListener("change", () => {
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
} else if (address) {
  void load(address);
} else {
  empty();
}

/** Set the tokens of the theme as CSS variables, so the page reads only tokens. */
function applyTheme(): void {
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(pageStyle(themeName))) style.setProperty(name, value);
}

async function load(url: string): Promise<void> {
  // A loading state appears only when loading takes longer than 300 ms (design 2, contract 4).
  const slow = setTimeout(() => message("Loading the plan…", ""), 300);
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The plan at ${url} could not be loaded: the server answered ${response.status}.`);
    }
    start(JSON.parse(await response.text()) as Plan);
  } catch (error) {
    failed(error);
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

function empty(): void {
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
  const code = (text: string) => {
    const element = document.createElement("code");
    element.textContent = text;
    return element;
  };
  const how = document.createElement("p");
  how.append("A plan is the file that ", code("lonely-chart build <document>"), " writes beside a document, named ", code("<name>.plan.json"), ".");
  message("Open a plan to play it", "", [how, input, label]);
}

function failed(error: unknown): void {
  const text = error instanceof Error ? error.message : String(error);
  message("This plan cannot be played", text);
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
