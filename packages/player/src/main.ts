// The page of the player: it plays the plan embedded in the page, as in the offline file that
// `lonely-chart build --html` writes; otherwise it loads one from the address `?plan=<url>` or
// from a file the viewer opens. Without a plan it says how to make one.
import type { Plan } from "@lonely-chart/contracts";
import { themeFromTokens } from "@lonely-chart/renderer-svg";

import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { EMBEDDED_PLAN } from "./offline.ts";
import { Player } from "./player.ts";
import "./styles.css";

const root = document.getElementById("app") as HTMLElement;
const theme = themeFromTokens(tokens);
let player: Player | null = null;

applyTokens();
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
function applyTokens(): void {
  const style = document.documentElement.style;
  const set = (name: string, path: string) => {
    let value: unknown = tokens;
    for (const part of path.split(".")) value = (value as Record<string, unknown>)[part];
    style.setProperty(name, String((value as { $value: unknown }).$value));
  };
  set("--lc-canvas", "color.canvas");
  set("--lc-panel", "color.panel");
  set("--lc-border", "color.border");
  set("--lc-text", "color.text.default");
  set("--lc-muted", "color.text.muted");
  set("--lc-on-accent", "color.text.on-accent");
  set("--lc-accent", "color.accent");
  set("--lc-focus", "color.focus");
  style.setProperty("--lc-font", theme.fontFamily);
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
  player = new Player(root, plan, theme, { reducedMotion });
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
