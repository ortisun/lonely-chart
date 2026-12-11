import type { Plan, Scene, Story } from "@lonely-chart/contracts";
import { type Renderer, type Theme, createRenderer } from "@lonely-chart/renderer-svg";
import {
  type Outline,
  PlanIndex,
  type Position,
  frameAt,
  onlyNext,
  outlineAt,
  pathTo,
  sceneTitle,
} from "@lonely-chart/visual-runtime";

/** What the player shows at one moment, apart from the canvas. */
export interface PlayerState {
  readonly story: string;
  readonly path: readonly string[];
  readonly timeMs: number;
  readonly playing: boolean;
  readonly reducedMotion: boolean;
  /** How many milliseconds of the story pass in one millisecond of the viewer's: one of {@link SPEEDS}. */
  readonly speed: number;
  /** Whether the clock runs backward: playing then goes back through the scenes of the path. */
  readonly reverse: boolean;
}

/** Below this time into a scene, "previous" goes to the scene before instead of its start. */
const RESTART_WINDOW_MS = 600;

/**
 * The speeds the player offers, slowest first. They change only how fast the clock runs,
 * never what a frame shows at a time, so a story at 2× passes through the same frames.
 *
 * @example
 * player.setSpeed(SPEEDS[3]); // 2×
 */
export const SPEEDS = [0.5, 1, 1.5, 2] as const;

/**
 * The player of one plan: it owns the one clock of the story, asks the runtime for the frame
 * at the current time, and draws it. Its controls follow design 2, contract 2: a viewer
 * follows the story, pauses, goes back and forth by scene, and takes a choice.
 */
export class Player {
  readonly index: PlanIndex;
  private state: PlayerState;
  private readonly renderer: Renderer;
  private readonly elements: Elements;
  private frameRequest = 0;
  private lastTick: number | null = null;
  private outlineKey = "";
  private readonly listeners: Array<() => void> = [];

  constructor(root: HTMLElement, plan: Plan, theme: Theme, options: { reducedMotion: boolean }) {
    this.index = new PlanIndex(plan);
    const story = plan.stories[0];
    if (!story || story.scenes.length === 0) {
      throw new Error("This plan has no story to play. Add a story with a scene to the document.");
    }
    this.state = {
      story: story.id,
      path: [(story.scenes[0] as Scene).id],
      timeMs: 0,
      playing: false,
      reducedMotion: options.reducedMotion,
      speed: 1,
      reverse: false,
    };
    this.elements = build(root, plan, story);
    this.renderer = createRenderer(this.elements.canvas, theme);
    this.wire();
    this.resize();
    this.draw();
  }

  get position(): Position {
    return { story: this.state.story, path: this.state.path, timeMs: this.state.timeMs };
  }

  get current(): PlayerState {
    return this.state;
  }

  private get story(): Story {
    return this.index.story(this.state.story);
  }

  private get scene(): Scene {
    return this.index.scene(this.story, this.state.path.at(-1) as string);
  }

  /**
   * Start the clock in the current direction. Forward, it does not start at the end of the
   * story or at a choice; backward, it does not start at the start of the story.
   */
  play(): void {
    if (this.state.playing) return;
    if (this.state.reverse ? this.atStart() : this.atEnd() && !onlyNext(this.scene)) return;
    this.set({ playing: true });
    this.lastTick = null;
    this.frameRequest = requestAnimationFrame(this.tick);
  }

  pause(): void {
    this.set({ playing: false });
    cancelAnimationFrame(this.frameRequest);
  }

  toggle(): void {
    if (this.state.playing) this.pause();
    else this.play();
  }

  /** Go to the start of the next scene, or to the end of this one when it ends in a choice. */
  next(): void {
    const next = onlyNext(this.scene);
    if (next) {
      this.set({ path: [...this.state.path, next], timeMs: 0 });
    } else {
      this.set({ timeMs: this.scene.durationMs, playing: false });
    }
  }

  /** Go to the start of this scene, or to the scene before it when already at its start. */
  previous(): void {
    if (this.state.timeMs > RESTART_WINDOW_MS || this.state.path.length === 1) {
      this.set({ timeMs: 0 });
    } else {
      this.set({ path: this.state.path.slice(0, -1), timeMs: 0 });
    }
  }

  restart(): void {
    this.set({ path: [(this.story.scenes[0] as Scene).id], timeMs: 0 });
  }

  /** Take a choice offered at the end of the current scene. */
  choose(scene: string): void {
    this.set({ path: [...this.state.path, scene], timeMs: 0 });
  }

  /** Jump to a scene by the shortest path from the start of the story. */
  jump(scene: string): void {
    const path = pathTo(this.story, scene);
    if (path) this.set({ path, timeMs: 0 });
  }

  seek(timeMs: number): void {
    this.set({ timeMs: Math.max(0, Math.min(timeMs, this.scene.durationMs)) });
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.set({ reducedMotion });
  }

  /**
   * Set the speed of the clock to one of {@link SPEEDS}; playing goes on at the new speed.
   *
   * @throws RangeError when the speed is not one of them.
   */
  setSpeed(speed: number): void {
    if (!(SPEEDS as readonly number[]).includes(speed)) {
      throw new RangeError(`The speed ${speed} is not offered: choose 0.5, 1, 1.5 or 2.`);
    }
    this.set({ speed });
  }

  /** Go to the next speed of {@link SPEEDS}, or stay at the fastest. */
  faster(): void {
    this.stepSpeed(1);
  }

  /** Go to the speed before in {@link SPEEDS}, or stay at the slowest. */
  slower(): void {
    this.stepSpeed(-1);
  }

  private stepSpeed(step: 1 | -1): void {
    const at = (SPEEDS as readonly number[]).indexOf(this.state.speed);
    this.setSpeed(SPEEDS[Math.max(0, Math.min(at + step, SPEEDS.length - 1))] as number);
  }

  /** Run the clock backward or forward. Playing goes on in the new direction. */
  setReverse(reverse: boolean): void {
    this.set({ reverse });
  }

  /**
   * Draw with another theme, keeping the position, the speed and whether the story plays.
   * The page calls it when the system switches between a light and a dark appearance.
   */
  setTheme(theme: Theme): void {
    this.renderer.setTheme(theme);
    this.draw();
  }

  dispose(): void {
    cancelAnimationFrame(this.frameRequest);
    for (const remove of this.listeners) remove();
    this.renderer.dispose();
  }

  /**
   * The one clock: each animation frame moves the time of the story by what elapsed, times
   * the speed, forward or backward.
   */
  private readonly tick = (now: number): void => {
    if (!this.state.playing) return;
    const elapsed = (this.lastTick === null ? 0 : now - this.lastTick) * this.state.speed;
    this.lastTick = now;
    if (this.state.reverse) {
      this.tickBackward(elapsed);
      return;
    }
    const duration = this.scene.durationMs;
    const time = this.state.timeMs + elapsed;
    if (time < duration) {
      this.set({ timeMs: time });
    } else {
      const next = onlyNext(this.scene);
      if (next) {
        this.set({ path: [...this.state.path, next], timeMs: 0 });
      } else {
        // The end of the story, or a choice: the viewer decides what comes next.
        this.set({ timeMs: duration, playing: false });
        return;
      }
    }
    this.frameRequest = requestAnimationFrame(this.tick);
  };

  /** Backward, past the start of a scene the clock goes on from the end of the scene before. */
  private tickBackward(elapsed: number): void {
    const time = this.state.timeMs - elapsed;
    if (time > 0) {
      this.set({ timeMs: time });
    } else if (this.state.path.length > 1) {
      const path = this.state.path.slice(0, -1);
      const before = this.index.scene(this.story, path.at(-1) as string);
      this.set({ path, timeMs: before.durationMs });
    } else {
      // The start of the story: nothing is behind it.
      this.set({ timeMs: 0, playing: false });
      return;
    }
    this.frameRequest = requestAnimationFrame(this.tick);
  }

  private atStart(): boolean {
    return this.state.path.length === 1 && this.state.timeMs <= 0;
  }

  private atEnd(): boolean {
    return this.state.timeMs >= this.scene.durationMs;
  }

  private set(change: Partial<PlayerState>): void {
    this.state = { ...this.state, ...change };
    this.draw();
  }

  private draw(): void {
    const options = { reducedMotion: this.state.reducedMotion };
    this.renderer.render(frameAt(this.index, this.position, options));
    this.controls();
    const started = this.scene.steps.filter((step) => step.startMs <= this.state.timeMs).length;
    const key = `${this.state.path.join(">")}|${started}|${this.atEnd()}|${this.state.playing}`;
    if (key !== this.outlineKey) {
      this.outlineKey = key;
      this.outline(outlineAt(this.index, this.position, options));
      this.choices();
    }
  }

  private controls(): void {
    const { play, reverse, speed, time, clock, counter, chapters, reduce } = this.elements;
    const scene = this.scene;
    const scenes = this.story.scenes;
    play.textContent = this.state.playing ? "Pause" : "Play";
    play.setAttribute("aria-pressed", String(this.state.playing));
    reverse.setAttribute("aria-pressed", String(this.state.reverse));
    speed.value = String(this.state.speed);
    time.max = String(scene.durationMs);
    time.value = String(Math.round(this.state.timeMs));
    const seconds = (ms: number) => (ms / 1000).toFixed(1);
    time.setAttribute("aria-valuetext", `${seconds(this.state.timeMs)} of ${seconds(scene.durationMs)} seconds`);
    clock.textContent = `${seconds(this.state.timeMs)} / ${seconds(scene.durationMs)} s`;
    counter.textContent = `Scene ${scenes.indexOf(scene) + 1} of ${scenes.length}`;
    for (const item of chapters.querySelectorAll<HTMLButtonElement>("button[data-scene]")) {
      if (item.dataset["scene"] === scene.id) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    reduce.checked = this.state.reducedMotion;
  }

  private outline(outline: Outline): void {
    const { outlineScene, outlineShown, outlineChanges } = this.elements;
    outlineScene.textContent = outline.scene;
    outlineShown.textContent = outline.shown.length > 0 ? outline.shown.join(", ") : "Nothing yet.";
    outlineChanges.replaceChildren(
      ...outline.changes.map((change) => {
        const item = document.createElement("li");
        item.textContent = change;
        return item;
      }),
    );
  }

  private choices(): void {
    const { choices } = this.elements;
    const scene = this.scene;
    // A choice is offered where playing stopped, not while the story passes through it backward.
    const offered = this.atEnd() && !this.state.playing ? scene.choices : [];
    choices.hidden = offered.length === 0;
    choices.replaceChildren(
      ...offered.map((choice) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = choice.label;
        button.addEventListener("click", () => {
          this.choose(choice.scene);
          // The button is gone with the choices: keep the keyboard where the viewer goes on.
          this.elements.play.focus();
        });
        return button;
      }),
    );
  }

  private resize(): void {
    const box = this.elements.stage.getBoundingClientRect();
    this.renderer.setViewport(Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height)));
  }

  private wire(): void {
    const { play, previous, next, restart, reverse, speed, time, chapters, reduce, stage } = this.elements;
    const on = <K extends keyof HTMLElementEventMap>(
      target: HTMLElement | Window,
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
    ) => {
      target.addEventListener(type, handler as EventListener);
      this.listeners.push(() => target.removeEventListener(type, handler as EventListener));
    };
    on(play, "click", () => this.toggle());
    on(previous, "click", () => this.previous());
    on(next, "click", () => this.next());
    on(restart, "click", () => this.restart());
    on(reverse, "click", () => this.setReverse(!this.state.reverse));
    on(speed, "change", () => this.setSpeed(Number(speed.value)));
    on(time, "input", () => {
      this.pause();
      this.seek(Number(time.value));
    });
    on(reduce, "change", () => this.setReducedMotion(reduce.checked));
    on(chapters, "click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-scene]");
      if (button?.dataset["scene"]) this.jump(button.dataset["scene"]);
    });
    on(window, "keydown", (event) => {
      // A key typed in a field belongs to the field.
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, select, textarea") || event.altKey || event.ctrlKey || event.metaKey) return;
      const actions: Record<string, () => void> = {
        " ": () => this.toggle(),
        k: () => this.toggle(),
        ArrowRight: () => this.next(),
        l: () => this.next(),
        ArrowLeft: () => this.previous(),
        j: () => this.previous(),
        Home: () => this.restart(),
        r: () => this.setReverse(!this.state.reverse),
        "<": () => this.slower(),
        ">": () => this.faster(),
      };
      const action = actions[event.key];
      // Space on a focused button presses that button, as a browser does.
      if (action && !(event.key === " " && target?.closest("button"))) {
        event.preventDefault();
        action();
      }
    });
    const observer = new ResizeObserver(() => {
      this.resize();
      this.draw();
    });
    observer.observe(stage);
    this.listeners.push(() => observer.disconnect());
  }
}

interface Elements {
  stage: HTMLElement;
  canvas: SVGSVGElement;
  play: HTMLButtonElement;
  previous: HTMLButtonElement;
  next: HTMLButtonElement;
  restart: HTMLButtonElement;
  reverse: HTMLButtonElement;
  speed: HTMLSelectElement;
  time: HTMLInputElement;
  clock: HTMLElement;
  counter: HTMLElement;
  reduce: HTMLInputElement;
  chapters: HTMLElement;
  choices: HTMLElement;
  outlineScene: HTMLElement;
  outlineShown: HTMLElement;
  outlineChanges: HTMLElement;
}

/** The structure of the player, built with the DOM: every text is set as text. */
function build(root: HTMLElement, plan: Plan, story: Story): Elements {
  const element = <K extends keyof HTMLElementTagNameMap>(
    name: K,
    properties: Partial<Record<string, string>> = {},
    text?: string,
  ): HTMLElementTagNameMap[K] => {
    const made = document.createElement(name);
    for (const [key, value] of Object.entries(properties)) {
      if (value !== undefined) made.setAttribute(key, value);
    }
    if (text !== undefined) made.textContent = text;
    return made;
  };
  const button = (label: string, shortcut: string) =>
    element("button", { type: "button", "aria-keyshortcuts": shortcut, title: `${label} (${shortcut})` }, label);

  const header = element("header", { class: "lc-header" });
  header.append(element("h1", {}, plan.document.title), element("p", { class: "lc-muted" }, story.title ?? ""));

  const stage = element("div", { class: "lc-stage" });
  const canvas = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  canvas.setAttribute("aria-label", `The canvas of ${plan.document.title}. The outline describes it.`);
  stage.append(canvas);

  const choices = element("div", { class: "lc-choices", role: "group", "aria-label": "Choices" });
  choices.hidden = true;

  const restart = button("Restart", "Home");
  const previous = button("Previous", "ArrowLeft");
  const play = button("Play", "Space");
  play.classList.add("lc-primary");
  const next = button("Next", "ArrowRight");
  const reverse = button("Reverse", "R");
  reverse.setAttribute("aria-pressed", "false");
  const speed = element("select", {
    class: "lc-speed",
    "aria-label": "Speed",
    "aria-keyshortcuts": "< >",
    title: "Speed (< slower, > faster)",
  });
  for (const value of SPEEDS) speed.append(element("option", { value: String(value) }, `${value}×`));
  const time = element("input", { type: "range", min: "0", step: "10", "aria-label": "Time in the scene" });
  const clock = element("span", { class: "lc-clock" });
  const counter = element("span", { class: "lc-muted" });
  const reduce = element("input", { type: "checkbox", id: "lc-reduce" });
  const reduceLabel = element("label", { for: "lc-reduce" }, "Reduce motion");
  const controls = element("div", { class: "lc-controls", role: "toolbar", "aria-label": "Playback" });
  const toggles = element("span", { class: "lc-toggle" });
  toggles.append(reduce, reduceLabel);
  controls.append(restart, previous, play, next, reverse, time, clock, counter, speed, toggles);

  const chapters = element("nav", { class: "lc-chapters", "aria-label": "Scenes" });
  const list = element("ol");
  for (const scene of story.scenes) {
    const item = element("li");
    item.append(element("button", { type: "button", "data-scene": scene.id }, sceneTitle(scene)));
    list.append(item);
  }
  chapters.append(element("h2", {}, "Scenes"), list);

  const outline = element("section", { class: "lc-outline", "aria-label": "Outline" });
  const outlineScene = element("h2", { "aria-live": "polite" });
  const outlineShown = element("p");
  const outlineChanges = element("ol");
  outline.append(
    outlineScene,
    element("h3", {}, "Shown"),
    outlineShown,
    element("h3", {}, "In this scene"),
    outlineChanges,
  );

  const main = element("main", { class: "lc-main" });
  const viewer = element("div", { class: "lc-viewer" });
  viewer.append(stage, choices, controls);
  const side = element("aside", { class: "lc-side" });
  side.append(outline, chapters);
  main.append(viewer, side);
  root.replaceChildren(header, main);
  return {
    stage,
    canvas,
    play,
    previous,
    next,
    restart,
    reverse,
    speed,
    time,
    clock,
    counter,
    reduce,
    chapters,
    choices,
    outlineScene,
    outlineShown,
    outlineChanges,
  };
}
