// The editor of a presentation (design 28): a panel beside the stage with the text of the
// document. Each change compiles in the page 500 ms after the typing stops; when it compiles,
// the story shows it at once, at the same scene and moment, and when it does not, the errors
// are underlined and the story keeps the last version that compiled. Save writes the text,
// errors and all: into the folder of `serve`, by itself 1 second after the last change as the
// studio does, or as a new copy of the offline file when the person asks. The panel is a
// region, not a dialog: it traps no focus, E opens it, and Close or Escape gives the focus back
// to Edit.
import { type Compiler, type CompilerOptions, waitsForSets } from "@lonely-chart/compiler";
import type { Plan, Reported } from "@lonely-chart/contracts";

import { type CodeView, mountCode } from "./code.ts";
import type { Opened, Saved, Storage } from "./storage.ts";

/** How long after the last keystroke the text compiles, in milliseconds (design 10, decision 19). */
export const COMPILE_DELAY_MS = 500;

/** How long after the last change the page of `serve` saves, in milliseconds, as the studio does. */
export const SAVE_DELAY_MS = 1000;

/** The narrowest and the widest the panel may be, in pixels, and the step of an arrow key. */
const WIDTH = { min: 320, start: 480, step: 16 } as const;

/** What the panel needs of the page around it. */
export interface EditHost {
  readonly storage: Storage;
  /** Instantiate the compiler from its module, taking the asset sets from `options.sets`. */
  readonly createCompiler: (module: BufferSource, options?: CompilerOptions) => Promise<Compiler>;
  /** Play `plan` in place of the story on screen, at the same scene and moment. */
  readonly apply: (plan: Plan) => void;
  /** Play the scene on screen from its start. */
  readonly playScene: () => void;
  /** Pause the story, as opening the editor does. */
  readonly pause: () => void;
  /** The story and the scene on screen, or null when no story plays. */
  readonly position: () => { readonly story: string; readonly scene: string } | null;
}

/** Where the saving stands, in the words the panel shows. */
type SaveState =
  | { readonly kind: "saved"; readonly message: string }
  | { readonly kind: "unsaved" }
  | { readonly kind: "saving" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "conflict"; readonly message: string };

/** The editor's panel and the splitter beside it, mounted around the page's `#app`. */
export class EditPanel {
  readonly root: HTMLElement;
  private readonly host: EditHost;
  private readonly splitter: HTMLElement;
  private readonly layout: HTMLElement;
  private readonly code: HTMLElement;
  private readonly fileName: HTMLElement;
  private readonly stateLine: HTMLElement;
  private readonly retry: HTMLButtonElement;
  private readonly saveButton: HTMLButtonElement;
  private readonly problems: HTMLElement;
  private readonly conflict: HTMLElement;
  private readonly live: HTMLElement;
  private editButton: HTMLButtonElement | null = null;
  private view: CodeView | null = null;
  private compiler: Compiler | null = null;
  /** The bundles of the asset sets the storage gave, by name. */
  private readonly bundles = new Map<string, string>();
  /** The sets asked of the storage, each asked once. */
  private readonly asked = new Set<string>();
  private opened: Opened | null = null;
  private loading: Promise<void> | null = null;
  private compileTimer: ReturnType<typeof setTimeout> | undefined;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  /** The JSON of the last plan that compiled, which a copy of the file plays. */
  private lastPlan: string;
  private errors: readonly Reported[] = [];
  private save: SaveState = { kind: "saved", message: "" };
  private width: number = WIDTH.start;
  /** The text last saved, or read when nothing was saved yet. */
  private savedText = "";

  constructor(document: Document, app: HTMLElement, host: EditHost, plan: Plan | null) {
    this.host = host;
    this.lastPlan = plan ? JSON.stringify(plan) : "";
    const element = <K extends keyof HTMLElementTagNameMap>(name: K, properties: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
      const made = document.createElement(name);
      for (const [key, value] of Object.entries(properties)) made.setAttribute(key, value);
      if (text !== undefined) made.textContent = text;
      return made;
    };
    this.root = element("aside", { id: "lc-edit", class: "lc-edit", "aria-labelledby": "lc-edit-title" });
    this.root.hidden = true;
    const bar = element("div", { class: "lc-edit-bar" });
    const title = element("h2", { id: "lc-edit-title" }, "Source of the story");
    this.fileName = element("span", { class: "lc-muted" });
    this.stateLine = element("p", { class: "lc-edit-state", role: "status" });
    this.retry = element("button", { type: "button" }, "Retry");
    this.retry.hidden = true;
    this.saveButton = element("button", { type: "button", class: "lc-primary", "aria-keyshortcuts": "Control+S Meta+S" }, host.storage.saveLabel());
    const close = element("button", { type: "button", "aria-keyshortcuts": "Escape", title: "Close the source (Escape)" }, "Close");
    this.fileName.classList.add("lc-edit-file");
    bar.append(title, this.fileName, this.saveButton, close);
    const status = element("div", { class: "lc-edit-status" });
    status.append(this.stateLine, this.retry);
    this.problems = element("div", { class: "lc-edit-problems" });
    this.problems.hidden = true;
    this.conflict = element("div", { class: "lc-edit-conflict", role: "alert" });
    this.conflict.hidden = true;
    this.code = element("div", { class: "lc-edit-code" });
    this.live = element("p", { class: "lc-visually-hidden", "aria-live": "polite" });
    const help = element("p", { class: "lc-edit-help lc-muted" });
    help.textContent =
      host.storage.kind === "file"
        ? "This file carries the text of its story, comments included: anyone who has the file can read them. Ctrl or Cmd S saves a copy; Ctrl or Cmd Enter plays the scene from its start."
        : "Each change that compiles shows in the story at once, and is saved a second later. Ctrl or Cmd S saves now; Ctrl or Cmd Enter plays the scene from its start.";
    this.root.append(bar, status, this.conflict, this.problems, this.code, help, this.live);

    this.splitter = element("div", {
      class: "lc-edit-splitter",
      role: "separator",
      tabindex: "0",
      "aria-orientation": "vertical",
      "aria-controls": "lc-edit",
      "aria-label": "Width of the source",
      "aria-valuemin": String(WIDTH.min),
    });
    this.splitter.hidden = true;
    this.layout = element("div", { class: "lc-edit-layout" });
    app.replaceWith(this.layout);
    this.layout.append(this.root, this.splitter, app);
    this.setWidth(WIDTH.start);

    this.saveButton.addEventListener("click", () => void this.saveNow());
    this.retry.addEventListener("click", () => void this.saveNow());
    close.addEventListener("click", () => this.close());
    this.root.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        this.close();
      }
    });
    this.wireSplitter();
    // Leaving with text not saved asks first: an offline file cannot save by itself.
    document.defaultView?.addEventListener("beforeunload", (event) => {
      if (this.dirty()) event.preventDefault();
    });
  }

  /** Whether the panel is open. */
  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Put the button Edit into the header of the player, which each new player builds again. */
  attach(header: HTMLElement): void {
    const document = header.ownerDocument;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lc-edit-toggle";
    button.textContent = "Edit";
    button.title = "Edit the source of the story (E)";
    button.setAttribute("aria-keyshortcuts", "E");
    button.setAttribute("aria-controls", "lc-edit");
    button.setAttribute("aria-expanded", String(this.isOpen));
    button.addEventListener("click", () => (this.isOpen ? this.close() : void this.open()));
    // Before the menu of export, which ends the header.
    const exportMenu = header.querySelector(".lc-export");
    if (exportMenu) exportMenu.before(button);
    else header.append(button);
    this.editButton = button;
  }

  /** Open the panel: pause the story, load the text and the compiler the first time, and put the cursor at the scene on screen. */
  async open(): Promise<void> {
    this.host.pause();
    this.root.hidden = false;
    this.splitter.hidden = false;
    this.editButton?.setAttribute("aria-expanded", "true");
    if (!this.view) {
      this.stateLine.textContent = "Opening…";
      this.loading ??= this.load();
      try {
        await this.loading;
      } catch (error) {
        this.loading = null;
        this.stateLine.textContent = "";
        this.showFailure(`The source cannot be opened. ${error instanceof Error ? error.message : String(error)}`);
        return;
      }
    }
    this.placeAtScene();
    this.view?.focus();
  }

  /** Close the panel and give the focus back to Edit; the story stays paused. */
  close(): void {
    this.root.hidden = true;
    this.splitter.hidden = true;
    this.editButton?.setAttribute("aria-expanded", "false");
    this.editButton?.focus();
  }

  private async load(): Promise<void> {
    const [module, opened] = await Promise.all([this.host.storage.compiler(), this.host.storage.open()]);
    this.compiler = await this.host.createCompiler(module, { sets: (name) => this.bundles.get(name) });
    await this.fetchSets(opened.text);
    this.opened = opened;
    this.savedText = opened.text;
    this.fileName.textContent = opened.path;
    this.fileName.title = opened.path;
    this.view = mountCode(this.code, {
      text: opened.text,
      label: `The source of the story, ${opened.path}`,
      onChange: () => this.changed(),
      save: () => void this.saveNow(),
      playScene: () => {
        this.flushCompile();
        this.host.playScene();
      },
    });
    this.compile({ announce: false });
    this.showSave({ kind: "saved", message: "" });
  }

  /** Put the cursor at the definition of the scene on screen, when the text names it. */
  private placeAtScene(): void {
    const at = this.host.position();
    if (!at || !this.compiler || !this.view) return;
    const place = this.compiler.locate(`stories/${at.story}/scenes/${at.scene}`).start;
    if (place) this.view.placeCursor(place.index);
  }

  private changed(): void {
    clearTimeout(this.compileTimer);
    this.compileTimer = setTimeout(() => this.compile({ announce: true }), COMPILE_DELAY_MS);
    if (this.save.kind !== "conflict") this.showSave({ kind: "unsaved" });
    if (this.host.storage.kind === "served" && this.save.kind !== "conflict") {
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => void this.saveNow(), SAVE_DELAY_MS);
    }
  }

  private flushCompile(): void {
    if (this.compileTimer === undefined) return;
    clearTimeout(this.compileTimer);
    this.compileTimer = undefined;
    this.compile({ announce: true });
  }

  /**
   * Fetch the bundles of the asset sets `text` imports that the compiler lacks and that were
   * not asked for yet, so a set is asked for once. Gives true when one arrived.
   */
  private async fetchSets(text: string): Promise<boolean> {
    const names = (this.compiler?.missingSets(text) ?? []).filter((name) => !this.asked.has(name));
    if (names.length === 0) return false;
    for (const name of names) this.asked.add(name);
    const given = await this.host.storage.sets(names);
    for (const [name, bundle] of Object.entries(given)) this.bundles.set(name, bundle);
    return Object.keys(given).length > 0;
  }

  /** Compile the text, underline its diagnostics, and show the plan when there is one. */
  private compile(options: { announce: boolean }): void {
    this.compileTimer = undefined;
    if (!this.compiler || !this.view || !this.opened) return;
    const { diagnostics, plan } = this.compiler.open(this.view.text(), this.opened.files, this.opened.texts);
    // An import of a set typed in the editor: fetch it, then compile again.
    if (waitsForSets(diagnostics)) {
      void this.fetchSets(this.view.text()).then((arrived) => {
        if (arrived) this.compile(options);
      });
    }
    this.errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error");
    this.view.setDiagnostics(diagnostics);
    this.showProblems();
    if (plan) {
      this.lastPlan = JSON.stringify(plan);
      try {
        this.host.apply(plan);
      } catch (error) {
        this.showFailure(error instanceof Error ? error.message : String(error));
        return;
      }
      if (options.announce) this.say("No problems. The story shows your change.");
    } else if (options.announce) {
      const first = this.errors[0];
      this.say(`${this.errors.length === 1 ? "1 error" : `${this.errors.length} errors`}${first ? `, line ${first.start.line}` : ""}. The story shows the last version that worked.`);
    }
  }

  private showProblems(): void {
    const errors = this.errors;
    this.problems.hidden = errors.length === 0;
    if (errors.length === 0) {
      this.problems.replaceChildren();
      return;
    }
    const document = this.problems.ownerDocument;
    const heading = document.createElement("p");
    heading.className = "lc-edit-problems-title";
    heading.textContent = this.lastPlan
      ? `${errors.length === 1 ? "1 error" : `${errors.length} errors`}: the story shows the last version that worked.`
      : `${errors.length === 1 ? "1 error" : `${errors.length} errors`}: the story plays once the text compiles.`;
    const list = document.createElement("ul");
    for (const error of errors.slice(0, 5)) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `Line ${error.start.line}: ${error.message}`;
      button.addEventListener("click", () => {
        this.view?.placeCursor(error.start.index);
        this.view?.focus();
      });
      item.append(button);
      list.append(item);
    }
    this.problems.replaceChildren(heading, list);
  }

  /** Save now, as the button Save, Retry and Ctrl or Cmd S do. */
  async saveNow(): Promise<void> {
    clearTimeout(this.saveTimer);
    if (!this.view || this.save.kind === "saving" || this.save.kind === "conflict") return;
    this.flushCompile();
    if (this.host.storage.kind === "file" && !this.lastPlan) {
      this.showSave({ kind: "failed", message: "Not saved: a copy needs a version of the story that compiles. Correct the errors first." });
      return;
    }
    const text = this.view.text();
    this.showSave({ kind: "saving" });
    this.settle(await this.host.storage.save(text, this.lastPlan), text);
  }

  private settle(saved: Saved, text: string): void {
    switch (saved.kind) {
      case "saved":
        this.savedText = text;
        this.saveButton.textContent = this.host.storage.saveLabel();
        this.showSave(this.view?.text() === text ? { kind: "saved", message: saved.message } : { kind: "unsaved" });
        this.say(saved.message);
        break;
      case "cancelled":
        this.showSave({ kind: "unsaved" });
        break;
      case "failed":
        this.showSave({ kind: "failed", message: saved.message });
        this.say(saved.message);
        break;
      case "conflict":
        this.showSave({ kind: "conflict", message: saved.message });
        this.showConflict(saved.message);
        break;
    }
  }

  private showConflict(message: string): void {
    const document = this.conflict.ownerDocument;
    const text = document.createElement("p");
    text.textContent = message;
    const keep = document.createElement("button");
    keep.type = "button";
    keep.className = "lc-primary";
    keep.textContent = "Keep my version";
    const take = document.createElement("button");
    take.type = "button";
    take.textContent = "Take the file's version";
    keep.addEventListener("click", async () => {
      if (!this.view || !this.host.storage.overwrite) return;
      const mine = this.view.text();
      this.conflict.hidden = true;
      this.showSave({ kind: "saving" });
      this.settle(await this.host.storage.overwrite(mine), mine);
    });
    take.addEventListener("click", async () => {
      try {
        const opened = await this.host.storage.open();
        this.opened = opened;
        this.conflict.hidden = true;
        this.showSave({ kind: "saved", message: "" });
        this.savedText = opened.text;
        this.view?.setText(opened.text);
        clearTimeout(this.saveTimer);
        this.showSave({ kind: "saved", message: `Took the version of ${opened.path} on disk.` });
        this.flushCompile();
      } catch (error) {
        this.showFailure(error instanceof Error ? error.message : String(error));
      }
    });
    this.conflict.replaceChildren(text, keep, take);
    this.conflict.hidden = false;
  }

  private showFailure(message: string): void {
    this.showSave({ kind: "failed", message });
  }

  private showSave(state: SaveState): void {
    this.save = state;
    const notSaved = (message: string) => (message.startsWith("Not saved") ? message : `Not saved. ${message}`);
    const words: Record<SaveState["kind"], () => string> = {
      // Saved with no message is the text as it was read: nothing to say until a change.
      saved: () => (state.kind === "saved" && state.message ? state.message : ""),
      unsaved: () => "Not saved",
      saving: () => "Saving…",
      failed: () => (state.kind === "failed" ? notSaved(state.message) : ""),
      // The banner below says why and offers the two ways out.
      conflict: () => "Not saved",
    };
    this.stateLine.textContent = words[state.kind]();
    this.stateLine.dataset["state"] = state.kind;
    this.retry.hidden = state.kind !== "failed" || !this.view;
  }

  private dirty(): boolean {
    return this.view !== null && this.view.text() !== this.savedText;
  }

  private say(text: string): void {
    // A new text node each time, so the same words are said again.
    this.live.textContent = "";
    this.live.textContent = text;
  }

  private setWidth(width: number): void {
    const view = this.layout.ownerDocument.defaultView;
    const max = Math.max(WIDTH.min, Math.round((view?.innerWidth ?? 1280) * 0.6));
    this.width = Math.round(Math.min(Math.max(width, WIDTH.min), max));
    this.layout.style.setProperty("--lc-edit-width", `${this.width}px`);
    this.splitter.setAttribute("aria-valuemax", String(max));
    this.splitter.setAttribute("aria-valuenow", String(this.width));
  }

  /** The splitter of the WAI pattern: the arrows resize, Home and End go to the bounds, and a pointer drags. */
  private wireSplitter(): void {
    this.splitter.addEventListener("keydown", (event) => {
      const steps: Record<string, number> = { ArrowLeft: -WIDTH.step, ArrowRight: WIDTH.step };
      if (event.key in steps) this.setWidth(this.width + (steps[event.key] as number));
      else if (event.key === "Home") this.setWidth(WIDTH.min);
      else if (event.key === "End") this.setWidth(Number.POSITIVE_INFINITY);
      else return;
      event.preventDefault();
    });
    this.splitter.addEventListener("pointerdown", (event) => {
      this.splitter.setPointerCapture(event.pointerId);
      const left = this.layout.getBoundingClientRect().left;
      const move = (moved: PointerEvent) => this.setWidth(moved.clientX - left);
      const up = () => {
        this.splitter.removeEventListener("pointermove", move);
        this.splitter.removeEventListener("pointerup", up);
      };
      this.splitter.addEventListener("pointermove", move);
      this.splitter.addEventListener("pointerup", up);
    });
  }
}
