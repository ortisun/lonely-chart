// The page of the player: it plays the plan embedded in the page, as in the offline file that
// `lonely-chart build --html` writes and the page `serve` sends; otherwise it loads one from the
// address `?plan=<url>` or from a file the viewer opens or drops on the page. Without a plan it
// says how to make one. It draws with the light theme, or the dark one when the system asks
// for it, and follows a change at once, unless the address names a theme with `?theme=`. A page
// that says what its editor edits offers Edit, which opens the source of the story beside it
// (design 28). With `?embed` in its address it is the player that goes inside another page: the
// stage over one line of controls, with no header and no editor.
import { createCompiler } from "@lonely-chart/compiler";
import type { Plan } from "@lonely-chart/contracts";

import { acceptDrops, choosePlan } from "./drop.ts";
import { EditPanel } from "./edit/panel.ts";
import { type Storage, fileStorage, servedAddress, servedStorage } from "./edit/storage.ts";
import { saveFile } from "./export-menu.ts";
import { pageImages } from "./images.ts";
import { EMBEDDED_EDIT, EMBEDDED_PICTURES, EMBEDDED_PLAN, type EditSource } from "./offline.ts";
import { Player } from "./player.ts";
import { DARK_QUERY, type ThemeName, embeddedOfAddress, pageStyle, preferredTheme, rendererTheme, themeOfAddress } from "./theme.ts";
import "./styles.css";

const root = document.getElementById("app") as HTMLElement;
// A theme named in the address, `?theme=light` or `?theme=dark`, wins over the system's.
const named = themeOfAddress(location.search);
let themeName: ThemeName = named ?? preferredTheme(matchMedia);
/** Whether the page is a frame of another page, which asks for it with `?embed`. */
const inAnotherPage = embeddedOfAddress(location.search);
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
// The pictures of the hooks that the page carries, checked once (design 30, decision 18).
const images = pageImages(document);
const address = new URLSearchParams(location.search).get("plan");
const storage = inAnotherPage ? null : editStorage();
let editor: EditPanel | null = null;
if (embedded) {
  try {
    const plan = JSON.parse(embedded.textContent ?? "") as Plan | null;
    if (storage) editor = editPanel(storage, plan);
    if (plan) start(plan);
    else cannotPlay();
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
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The new player is made before the old one goes, so a plan it refuses leaves the story on screen.
  const next = new Player(root, plan, rendererTheme(themeName), { reducedMotion, pictures: embeddedPictures(), images, embedded: inAnotherPage });
  player?.dispose();
  player = next;
  document.title = `${plan.document.title} · lonely-chart`;
  const header = root.querySelector<HTMLElement>(".lc-header");
  if (editor && header) editor.attach(header);
  // Exposed for the tests in a browser and for the console; not an interface.
  (window as unknown as { lonelyChart: Player }).lonelyChart = player;
}

/**
 * The pictures of the captures the page carries, by their path from the story's folder: only
 * `data:image/png` addresses are kept, and a page without them has none (decision record 48).
 */
function embeddedPictures(): Record<string, string> {
  const element = document.getElementById(EMBEDDED_PICTURES);
  if (!element) return {};
  try {
    const parsed = JSON.parse(element.textContent ?? "") as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].startsWith("data:image/png;base64,"),
      ),
    );
  } catch {
    return {};
  }
}

/**
 * Where the editor of this page reads and saves its document, from what the page says it
 * edits: the folder of `serve`, at the address the page was opened at, or the offline file
 * itself. Null for a page that edits nothing: a file of `--play-only`, or a plan opened or
 * dropped on the page of the repository.
 */
function editStorage(): Storage | null {
  const element = document.getElementById(EMBEDDED_EDIT);
  if (!element) return null;
  let source: EditSource;
  try {
    source = JSON.parse(element.textContent ?? "") as EditSource;
  } catch {
    return null;
  }
  if (source?.mode === "served") {
    const served = servedAddress(location.pathname);
    return served ? servedStorage(fetch.bind(window), served) : null;
  }
  if (source?.mode === "file") {
    const picker = (window as unknown as { showSaveFilePicker?: Parameters<typeof fileStorage>[1]["pick"] }).showSaveFilePicker;
    const name = decodeURIComponent(location.pathname.split("/").pop() ?? "") || "story.html";
    return fileStorage(source, {
      document,
      fileName: name.endsWith(".html") ? name : `${name}.html`,
      ...(picker ? { pick: picker.bind(window) } : {}),
      download: (blob, file) => saveFile(document, blob, file),
    });
  }
  return null;
}

/** The editor beside the story, with E to open and close it. */
function editPanel(storage: Storage, plan: Plan | null): EditPanel {
  const panel = new EditPanel(document, root, {
    storage,
    createCompiler,
    apply(next) {
      const left = player?.current;
      start(next);
      if (left) player?.resume(left);
    },
    playScene() {
      player?.seek(0);
      player?.play();
    },
    pause: () => player?.pause(),
    position() {
      const current = player?.current;
      const scene = current?.path.at(-1);
      return current && scene ? { story: current.story, scene } : null;
    },
  }, plan);
  window.addEventListener("keydown", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (event.key !== "e" && event.key !== "E") return;
    if (event.altKey || event.ctrlKey || event.metaKey || target?.closest("input, select, textarea, [contenteditable], .lc-edit")) return;
    // A slide show takes every key, and its stage alone is on screen.
    if (player?.presentation) return;
    event.preventDefault();
    if (panel.isOpen) panel.close();
    else void panel.open();
  });
  return panel;
}

/** A page of `serve` whose document has errors: the editor opens beside a message, and the story plays once the text compiles. */
function cannotPlay(): void {
  const how = document.createElement("p");
  how.textContent = editor
    ? "Correct the errors in the source, beside: the story plays as soon as it compiles."
    : "Correct the errors, save the file, then reload this page.";
  const served = servedAddress(location.pathname);
  const back = document.createElement("p");
  if (served) {
    const link = document.createElement("a");
    link.href = served.root;
    link.textContent = "All documents";
    back.append(link);
  }
  message("This document cannot be played", "", [how, back]);
  void editor?.open();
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
