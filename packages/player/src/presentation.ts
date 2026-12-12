// The slide show of the player, after PowerPoint's: the story fills the screen, scene by
// scene, and the keys of a presentation drive it. The player owns the clock and the scenes;
// this module owns what the mode adds on top: the key map, full screen and its fallback to the
// whole window, the black and white screens, the end of the show, the number typed before
// Enter, the pointer that hides when idle, the small toolbar at the bottom left, and the
// overlay of the shortcuts.

/** What a key does during a slide show. */
export type SlideShowCommand =
  | "next"
  | "previous"
  | "first"
  | "last"
  | "black"
  | "white"
  | "toggle-pointer"
  | "hide-pointer"
  | "show-pointer"
  | "help"
  | "end"
  | "digit"
  | "ignore";

/** One row of the shortcuts of a slide show: the keys, in words, and what they do. */
export interface SlideShowShortcut {
  readonly keys: readonly string[];
  readonly action: string;
}

/**
 * The shortcuts of a slide show, in the order the overlay of the shortcuts and the guide list
 * them. They follow PowerPoint's Slide Show, mapped to the scenes of a story; the keys a pager
 * sends (Page Down, Page Up, B, F5 and Escape) are among them.
 *
 * @example
 * SLIDE_SHOW_SHORTCUTS[0].action; // "Next: play the scene, complete it while it plays, or go on to the next scene"
 */
export const SLIDE_SHOW_SHORTCUTS: readonly SlideShowShortcut[] = [
  { keys: ["Right", "Down", "Page Down", "Space", "Enter", "N", "a click"], action: "Next: play the scene, complete it while it plays, or go on to the next scene" },
  { keys: ["Left", "Up", "Page Up", "Backspace", "P"], action: "Previous: the scene before, as it ends" },
  { keys: ["Home"], action: "The first scene" },
  { keys: ["End"], action: "The last scene" },
  { keys: ["A number, then Enter"], action: "The scene of that number" },
  { keys: ["B", "."], action: "Black screen, or back from it" },
  { keys: ["W", ","], action: "White screen, or back from it" },
  { keys: ["A"], action: "Keep the pointer shown, or let it hide when idle" },
  { keys: ["Ctrl+H"], action: "Hide the pointer" },
  { keys: ["Ctrl+A"], action: "Show the pointer" },
  { keys: ["F1", "?"], action: "Show or hide these shortcuts" },
  { keys: ["Escape"], action: "End the show" },
];

/** How long the pointer and the toolbar stay after the pointer last moved, in milliseconds. */
export const IDLE_MS = 3000;

/** The keys of an event that the map reads. */
export type KeyLike = Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">;

/**
 * The command of a key during a slide show, or null for a key the show leaves alone. F5
 * answers "ignore": the show takes it so that a pager's second press, or a habit, never reloads
 * the page in the middle of a talk.
 *
 * @example
 * slideShowCommand({ key: "PageDown", shiftKey: false, ctrlKey: false, metaKey: false, altKey: false }); // "next"
 * slideShowCommand({ key: "h", shiftKey: false, ctrlKey: true, metaKey: false, altKey: false }); // "hide-pointer"
 */
export function slideShowCommand(event: KeyLike): SlideShowCommand | null {
  const { key } = event;
  if (event.ctrlKey && !event.metaKey && !event.altKey) {
    if (key === "h" || key === "H") return "hide-pointer";
    if (key === "a" || key === "A") return "show-pointer";
    return null;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
    case "PageDown":
    case " ":
    case "Enter":
    case "n":
    case "N":
      return "next";
    case "ArrowLeft":
    case "ArrowUp":
    case "PageUp":
    case "Backspace":
    case "p":
    case "P":
      return "previous";
    case "Home":
      return "first";
    case "End":
      return "last";
    case "b":
    case "B":
    case ".":
      return "black";
    case "w":
    case "W":
    case ",":
      return "white";
    case "a":
    case "A":
      return "toggle-pointer";
    case "F1":
    case "?":
      return "help";
    case "Escape":
      return "end";
    case "F5":
      return "ignore";
    default:
      return /^[0-9]$/.test(key) ? "digit" : null;
  }
}

/** What covers the stage: a black or a white screen, the end of the show, or nothing. */
export type Curtain = "black" | "white" | "end" | null;

/** How the pointer shows: hidden when idle (the default), always hidden, or always shown. */
export type PointerMode = "auto" | "hidden" | "shown";

/** Everything a slide show shows apart from the canvas, at one moment. */
export interface SlideShowState {
  readonly curtain: Curtain;
  readonly help: boolean;
  /** Whether the pointer moved in the last {@link IDLE_MS}, which shows the toolbar. */
  readonly awake: boolean;
  readonly pointer: PointerMode;
  /** The digits typed before Enter, or "". */
  readonly typed: string;
  /** "Scene 2 of 6". */
  readonly counter: string;
}

/** The parts of a slide show, built once and shown by {@link paintSlideShow}. */
export interface SlideShowView {
  /** The layer over the stage that holds every other part, focused while the show runs. */
  readonly layer: HTMLElement;
  readonly curtain: HTMLElement;
  readonly curtainText: HTMLElement;
  readonly typed: HTMLElement;
  readonly bar: HTMLElement;
  readonly previous: HTMLButtonElement;
  readonly next: HTMLButtonElement;
  readonly counter: HTMLElement;
  readonly black: HTMLButtonElement;
  readonly helpButton: HTMLButtonElement;
  readonly end: HTMLButtonElement;
  readonly help: HTMLElement;
  readonly helpClose: HTMLButtonElement;
}

/**
 * Build the parts of a slide show, hidden. The words are set as text, and no part has an id,
 * so the showroom can show several of them on one page.
 *
 * @example
 * const view = slideShowView(document);
 * view.bar.querySelectorAll("button").length; // 5
 */
export function slideShowView(document: Document): SlideShowView {
  const make = <K extends keyof HTMLElementTagNameMap>(name: K, attributes: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
    const made = document.createElement(name);
    for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, value);
    if (text !== undefined) made.textContent = text;
    return made;
  };
  const button = (label: string, shortcut: string, words: string) =>
    make("button", { type: "button", "aria-keyshortcuts": shortcut, title: `${label} (${words})` }, label);

  const layer = make("section", { class: "lc-show", "aria-label": "Slide show", tabindex: "-1" });
  layer.hidden = true;
  const curtain = make("div", { class: "lc-show-curtain" });
  curtain.hidden = true;
  const curtainText = make("p");
  curtain.append(curtainText);
  const typed = make("p", { class: "lc-show-typed" });
  typed.hidden = true;
  const previous = button("Previous", "ArrowLeft PageUp", "Left or Page Up");
  const next = button("Next", "ArrowRight PageDown", "Right or Page Down");
  const counter = make("span", { class: "lc-show-counter" });
  const black = button("Black screen", "B", "B");
  black.setAttribute("aria-pressed", "false");
  const helpButton = button("Shortcuts", "F1", "F1 or ?");
  helpButton.setAttribute("aria-haspopup", "dialog");
  helpButton.setAttribute("aria-expanded", "false");
  const end = button("End show", "Escape", "Escape");
  const bar = make("div", { class: "lc-show-bar", role: "group", "aria-label": "Slide show controls" });
  bar.append(previous, next, counter, black, helpButton, end);

  const help = make("div", { class: "lc-show-help", role: "dialog", "aria-modal": "true", "aria-label": "Slide show shortcuts" });
  help.hidden = true;
  const table = make("table");
  const head = make("thead");
  const headRow = make("tr");
  headRow.append(make("th", { scope: "col" }, "Keys"), make("th", { scope: "col" }, "What they do"));
  head.append(headRow);
  const body = make("tbody");
  for (const shortcut of SLIDE_SHOW_SHORTCUTS) {
    const row = make("tr");
    const keys = make("td");
    shortcut.keys.forEach((key, at) => {
      if (at > 0) keys.append(", ");
      keys.append(key.includes(" ") && key !== "Page Down" && key !== "Page Up" ? key : make("kbd", {}, key));
    });
    row.append(keys, make("td", {}, shortcut.action));
    body.append(row);
  }
  table.append(head, body);
  const helpClose = make("button", { type: "button", class: "lc-primary", "aria-keyshortcuts": "F1" }, "Close");
  help.append(make("h2", {}, "Slide show shortcuts"), table, helpClose);

  layer.append(curtain, typed, bar, help);
  return { layer, curtain, curtainText, typed, bar, previous, next, counter, black, helpButton, end, help, helpClose };
}

/** The words of each curtain; a black or white screen has none, as in PowerPoint. */
const CURTAIN_WORDS: Record<Exclude<Curtain, null>, string> = {
  black: "",
  white: "",
  end: "End of the show. Press Next or click to leave, Previous to go back, or Escape.",
};

/**
 * Show a state of a slide show on its parts: the curtain and its words, the number typed, the
 * toolbar awake or asleep, the counter, the overlay of the shortcuts, and the pointer, as
 * classes of `host`, the element the show fills. The player and the showroom both call it.
 *
 * @example
 * paintSlideShow(view, root, { curtain: "black", help: false, awake: false, pointer: "auto", typed: "", counter: "Scene 1 of 6" });
 */
export function paintSlideShow(view: SlideShowView, host: HTMLElement, state: SlideShowState): void {
  view.curtain.hidden = state.curtain === null;
  if (state.curtain === null) delete view.curtain.dataset["curtain"];
  else view.curtain.dataset["curtain"] = state.curtain;
  view.curtainText.textContent = state.curtain === null ? "" : CURTAIN_WORDS[state.curtain];
  view.typed.hidden = state.typed === "";
  view.typed.textContent = state.typed === "" ? "" : `Go to scene ${state.typed}: press Enter`;
  view.counter.textContent = state.counter;
  view.black.setAttribute("aria-pressed", String(state.curtain === "black"));
  view.help.hidden = !state.help;
  view.helpButton.setAttribute("aria-expanded", String(state.help));
  const pointerShown = state.pointer === "shown" || (state.pointer === "auto" && state.awake);
  host.classList.toggle("lc-show-awake", state.awake && state.pointer !== "hidden");
  host.classList.toggle("lc-show-no-pointer", !pointerShown);
}

/** What the player does for a slide show: its scenes, its clock and its words. */
export interface SlideShowHost {
  /** The element the show fills: the root of the player. */
  readonly root: HTMLElement;
  /**
   * Take the next step: complete a scene that plays, play a scene that waits, or go on to the
   * next scene and play it. Says what it did, or why it did nothing.
   */
  advance(): "completed" | "played" | "moved" | "choice" | "end";
  /** Go to the scene before, as it ends; at the first scene, to its start. */
  retreat(): void;
  /** Go to the scene of that place in the story, from 0, and play it. False when there is none or it cannot be reached. */
  goToScene(index: number): boolean;
  /** Where the story is: the place of its scene, from 0, how many scenes it has, the scene's title, and a key that changes with the scene. */
  where(): { index: number; count: number; title: string; key: string };
  readonly playing: boolean;
  play(): void;
  pause(): void;
  /** Say a sentence in the player's live region. */
  announce(text: string): void;
  /** The first choice offered, when the scene ends in one. */
  firstChoice(): HTMLButtonElement | null;
  /** End the show: the player puts its page back. */
  end(): void;
}

/** How the show fills the screen: the browser's full screen, or the whole window when that was refused. */
export type ShowScreen = "fullscreen" | "window";

/**
 * A slide show over a player. The player creates it once and calls {@link SlideShow.enter},
 * {@link SlideShow.key}, {@link SlideShow.click}, {@link SlideShow.update} and
 * {@link SlideShow.leave}; the show calls the player back through {@link SlideShowHost}.
 */
export class SlideShow {
  readonly view: SlideShowView;
  private on = false;
  private screenMode: ShowScreen = "window";
  private curtain: Curtain = null;
  private help = false;
  private awake = false;
  private pointer: PointerMode = "auto";
  private typed = "";
  private sceneKey = "";
  private idle: ReturnType<typeof setTimeout> | null = null;
  private overBar = false;
  /** Whether the story played when a black or white screen came down, so it plays on after. */
  private playedBeforeCurtain = false;
  /** The element that had the focus before the show, which gets it back after. */
  private focusBefore: Element | null = null;
  private helpFocusBefore: Element | null = null;
  private readonly removers: Array<() => void> = [];

  constructor(private readonly host: SlideShowHost) {
    this.view = slideShowView(host.root.ownerDocument);
    host.root.append(this.view.layer);
    const listen = <K extends keyof HTMLElementEventMap>(target: EventTarget, type: K, handler: (event: HTMLElementEventMap[K]) => void) => {
      target.addEventListener(type, handler as EventListener);
      this.removers.push(() => target.removeEventListener(type, handler as EventListener));
    };
    const { previous, next, black, helpButton, end, helpClose, curtain, bar } = this.view;
    listen(previous, "click", () => this.command("previous"));
    listen(next, "click", () => this.command("next"));
    listen(black, "click", () => this.command("black"));
    listen(helpButton, "click", () => this.toggleHelp());
    listen(helpClose, "click", () => this.toggleHelp());
    listen(end, "click", () => this.host.end());
    listen(curtain, "click", () => this.click());
    listen(bar, "pointerenter", () => {
      this.overBar = true;
    });
    listen(bar, "pointerleave", () => {
      this.overBar = false;
      this.wake();
    });
    listen(host.root, "pointermove", () => this.wake());
    listen(host.root.ownerDocument, "fullscreenchange", () => this.fullscreenChanged());
  }

  /** Whether the show runs. */
  get active(): boolean {
    return this.on;
  }

  /** How the show fills the screen while it runs. */
  get screen(): ShowScreen {
    return this.screenMode;
  }

  /** What the show shows apart from the canvas. */
  get state(): SlideShowState {
    const { index, count } = this.host.where();
    return { curtain: this.curtain, help: this.help, awake: this.awake, pointer: this.pointer, typed: this.typed, counter: `Scene ${index + 1} of ${count}` };
  }

  /**
   * Start the show: hide the page around the stage, ask the browser for full screen, take the
   * focus and say where the story is. When full screen is refused or missing, as in a frame
   * without `allowfullscreen` or on an iPhone, the show fills the window instead. Call it
   * from the handler of a key or a click, since a browser grants full screen only then.
   */
  enter(title: string): void {
    if (this.on) return;
    const root = this.host.root;
    const document = root.ownerDocument;
    this.on = true;
    this.curtain = null;
    this.help = false;
    this.typed = "";
    this.pointer = "auto";
    this.focusBefore = document.activeElement;
    this.screenMode = "window";
    root.classList.add("lc-presenting");
    this.view.layer.hidden = false;
    this.sceneKey = this.host.where().key;
    const say = (how: string) => this.host.announce(`Presenting ${title} ${how}. ${this.sceneWords()} Press F1 for the shortcuts, Escape to end the show.`);
    const request = typeof root.requestFullscreen === "function" && document.fullscreenEnabled !== false ? root.requestFullscreen() : null;
    if (request) {
      say("in full screen");
      request.then(
        () => {
          if (this.on && document.fullscreenElement === root) this.screenMode = "fullscreen";
        },
        () => {
          if (this.on) say("in the whole window, since the browser did not allow full screen");
        },
      );
    } else {
      say("in the whole window, since this browser has no full screen here");
    }
    this.view.layer.focus({ preventScroll: true });
    this.wake();
  }

  /** End the show: leave full screen, put the page back and give the focus back. The player calls it. */
  leave(): void {
    if (!this.on) return;
    const root = this.host.root;
    const document = root.ownerDocument;
    this.on = false;
    if (this.idle !== null) clearTimeout(this.idle);
    this.idle = null;
    this.curtain = null;
    this.help = false;
    this.typed = "";
    this.awake = false;
    if (document.fullscreenElement === root && typeof document.exitFullscreen === "function") {
      document.exitFullscreen().catch(() => undefined);
    }
    this.screenMode = "window";
    root.classList.remove("lc-presenting", "lc-show-awake", "lc-show-no-pointer");
    this.paint();
    this.view.layer.hidden = true;
    const back = this.focusBefore;
    this.focusBefore = null;
    if (back instanceof HTMLElement && back.isConnected && back !== document.body) back.focus({ preventScroll: true });
  }

  /** Remove the listeners and leave full screen. */
  dispose(): void {
    if (this.on) this.leave();
    for (const remove of this.removers) remove();
    this.view.layer.remove();
  }

  /** Give the focus to the show, so its keys keep working after a button that went away. */
  focus(): void {
    if (this.on) this.view.layer.focus({ preventScroll: true });
  }

  /**
   * Answer a key while the show runs. Returns whether the show took it; the player then does
   * nothing more with it. A key typed in a field belongs to the field, and Space or Enter on a
   * focused button presses the button.
   */
  key(event: KeyboardEvent): boolean {
    if (!this.on) return false;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("input, select, textarea")) return false;
    if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key)) return false;
    const command = slideShowCommand(event);
    if (this.help) {
      if (event.key === "Tab") {
        // The overlay is modal: the focus stays on its one control.
        event.preventDefault();
        this.view.helpClose.focus();
        return true;
      }
      if (command === "help" || command === "end") {
        event.preventDefault();
        this.toggleHelp();
        return true;
      }
      return false;
    }
    // A black or white screen goes away with any key, which does nothing else, as in PowerPoint.
    if (this.curtain === "black" || this.curtain === "white") {
      event.preventDefault();
      if (command === "end") this.host.end();
      else this.lift();
      return true;
    }
    if (command === null) return false;
    if ((event.key === " " || event.key === "Enter") && target?.closest("button") && this.typed === "") return false;
    event.preventDefault();
    if (command === "digit") {
      this.typed = `${this.typed}${event.key}`.slice(-4);
      this.wake();
      this.paint();
      return true;
    }
    if (command === "next" && event.key === "Enter" && this.typed !== "") {
      const wanted = Number(this.typed);
      this.typed = "";
      const { count } = this.host.where();
      if (!this.host.goToScene(wanted - 1)) {
        this.host.announce(wanted >= 1 && wanted <= count ? `Scene ${wanted} cannot be reached from the start of the story.` : `There is no scene ${wanted}: this story has ${count} scenes.`);
      }
      this.paint();
      return true;
    }
    this.typed = "";
    this.command(command);
    return true;
  }

  /** A click on the stage: the next step, or back from a black or white screen. */
  click(): void {
    if (!this.on || this.help) return;
    if (this.curtain === "black" || this.curtain === "white") {
      this.lift();
      return;
    }
    this.command("next");
  }

  /** Keep the toolbar and the words in step with the story; the player calls it after each change. */
  update(): void {
    if (!this.on) return;
    const { key } = this.host.where();
    if (key !== this.sceneKey) {
      this.sceneKey = key;
      if (this.curtain === "end") this.curtain = null;
      this.host.announce(this.sceneWords());
    }
    this.paint();
  }

  /** Run a command of the show, as its key or its button does. */
  command(command: SlideShowCommand): void {
    if (!this.on) return;
    switch (command) {
      case "next":
        this.next();
        break;
      case "previous":
        if (this.curtain === "end") {
          this.curtain = null;
          this.host.announce(`Back at the last scene. ${this.sceneWords()}`);
        } else {
          this.host.retreat();
        }
        break;
      case "first":
        this.host.goToScene(0);
        break;
      case "last":
        this.host.goToScene(this.host.where().count - 1);
        break;
      case "black":
      case "white":
        this.lower(command);
        break;
      case "toggle-pointer":
        this.setPointer(this.pointer === "shown" ? "auto" : "shown");
        break;
      case "hide-pointer":
        this.setPointer("hidden");
        break;
      case "show-pointer":
        this.setPointer("shown");
        break;
      case "help":
        this.toggleHelp();
        break;
      case "end":
        this.host.end();
        return;
      default:
        break;
    }
    this.paint();
  }

  private next(): void {
    if (this.curtain === "end") {
      this.host.end();
      return;
    }
    const did = this.host.advance();
    if (did === "choice") {
      const choice = this.host.firstChoice();
      const offered = [...(choice?.parentElement?.querySelectorAll("button") ?? [])].map((button) => button.textContent).join(", or ");
      choice?.focus();
      this.host.announce(`Choose what comes next: ${offered}.`);
    } else if (did === "end") {
      this.curtain = "end";
      this.host.announce(CURTAIN_WORDS.end);
    }
  }

  private lower(color: "black" | "white"): void {
    if (this.curtain === color) {
      this.lift();
      return;
    }
    this.playedBeforeCurtain = this.host.playing;
    this.host.pause();
    this.curtain = color;
    this.host.announce(`${color === "black" ? "Black" : "White"} screen. Press any key to return.`);
  }

  private lift(): void {
    this.curtain = null;
    if (this.playedBeforeCurtain) this.host.play();
    this.playedBeforeCurtain = false;
    this.host.announce(`Back to the story. ${this.sceneWords()}`);
    this.paint();
  }

  private toggleHelp(): void {
    if (!this.on) return;
    const document = this.host.root.ownerDocument;
    this.help = !this.help;
    this.paint();
    if (this.help) {
      this.helpFocusBefore = document.activeElement;
      this.view.helpClose.focus();
    } else {
      const back = this.helpFocusBefore;
      this.helpFocusBefore = null;
      if (back instanceof HTMLElement && back.isConnected && back !== document.body) back.focus();
      else this.focus();
    }
  }

  private setPointer(mode: PointerMode): void {
    this.pointer = mode;
    this.host.announce(mode === "hidden" ? "The pointer is hidden. Press Ctrl+A or A to show it." : mode === "shown" ? "The pointer stays shown." : "The pointer hides when it stops moving.");
  }

  /** The pointer moved: show it and the toolbar, and hide them after {@link IDLE_MS} without a move. */
  private wake(): void {
    if (!this.on) return;
    this.awake = true;
    if (this.idle !== null) clearTimeout(this.idle);
    this.idle = setTimeout(() => {
      this.idle = null;
      if (this.overBar) return;
      this.awake = false;
      this.paint();
    }, IDLE_MS);
    this.paint();
  }

  private fullscreenChanged(): void {
    const root = this.host.root;
    const inside = root.ownerDocument.fullscreenElement === root;
    if (!this.on) return;
    if (inside) {
      this.screenMode = "fullscreen";
    } else if (this.screenMode === "fullscreen") {
      // The browser left full screen, by Escape, F11 or a gesture of the system: the show ends.
      this.host.end();
    }
  }

  private sceneWords(): string {
    const { index, count, title } = this.host.where();
    return `Scene ${index + 1} of ${count}: ${title}.`;
  }

  private paint(): void {
    paintSlideShow(this.view, this.host.root, this.state);
  }
}
