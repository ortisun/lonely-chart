// The player of one timeline: the same clock, controls and keys as the player of a story,
// for a recording of the animation engine. It asks the timeline for the frame at the current
// time and draws it, so playing, seeking and going backward all show the same frames.
import { type Renderer, type Theme, createRenderer } from "@lonely-chart/renderer-svg";
import type { Timeline } from "@lonely-chart/visual-runtime";

/** What the player of a timeline shows at a moment. */
export interface TimelineState {
  /** The time shown, in milliseconds from the start. */
  readonly timeMs: number;
  readonly playing: boolean;
  /** Whether the clock runs backward. */
  readonly reverse: boolean;
  /** How fast the clock runs: 1 is the speed the author recorded. */
  readonly speed: number;
  /** Whether each step is shown as it ends, with no motion. */
  readonly reducedMotion: boolean;
}

/** What a page says about the timeline it plays. */
export interface TimelineInfo {
  readonly title: string;
  /** What the timeline shows, for a person who does not see the canvas. */
  readonly description: string;
}

/** The speeds a viewer can choose, the same as for a story. */
export const TIMELINE_SPEEDS = [0.5, 1, 1.5, 2] as const;

/** How far into a step Previous still goes to the step before, in milliseconds. */
const PREVIOUS_GRACE_MS = 250;

/**
 * The player of one timeline. It owns the clock: nothing moves unless this player asks the
 * timeline for a frame.
 *
 * @example
 * const timeline = record((stage) => stage.play(create(new Circle())));
 * const player = new TimelinePlayer(root, timeline, rendererTheme("light"), {
 *   title: "A circle",
 *   description: "A circle is drawn.",
 *   reducedMotion: false,
 * });
 * player.play();
 */
export class TimelinePlayer {
  private state: TimelineState;
  private readonly renderer: Renderer;
  private readonly elements: Elements;
  private frameRequest = 0;
  private lastTick: number | null = null;
  private readonly listeners: Array<() => void> = [];
  private caption: string | null = null;

  constructor(
    root: HTMLElement,
    private readonly timeline: Timeline,
    theme: Theme,
    options: TimelineInfo & { readonly reducedMotion: boolean },
  ) {
    this.state = { timeMs: 0, playing: false, reverse: false, speed: 1, reducedMotion: options.reducedMotion };
    this.elements = build(root, timeline, options);
    this.renderer = createRenderer(this.elements.canvas, theme);
    this.wire();
    this.resize();
    this.draw();
  }

  /** What the player shows now. */
  get current(): TimelineState {
    return this.state;
  }

  /** The panel beside the canvas, where a page adds what it lists, such as other timelines. */
  get side(): HTMLElement {
    return this.elements.side;
  }

  /** Start the clock in the current direction. It does not start where that direction ends. */
  play(): void {
    if (this.state.playing) return;
    if (this.state.reverse ? this.state.timeMs <= 0 : this.state.timeMs >= this.timeline.durationMs) return;
    this.set({ playing: true });
    this.lastTick = null;
    this.frameRequest = requestAnimationFrame(this.tick);
  }

  /** Stop the clock where it is. */
  pause(): void {
    if (!this.state.playing) return;
    cancelAnimationFrame(this.frameRequest);
    this.set({ playing: false });
  }

  /** Play when paused and pause when playing. At the end, play again from the start. */
  toggle(): void {
    if (this.state.playing) {
      this.pause();
      return;
    }
    if (!this.state.reverse && this.state.timeMs >= this.timeline.durationMs) this.set({ timeMs: 0 });
    this.play();
  }

  /** Show a time, in milliseconds, kept inside the timeline. */
  seek(timeMs: number): void {
    this.set({ timeMs: Math.max(0, Math.min(this.timeline.durationMs, timeMs)) });
  }

  /** Go to the start and stop. */
  restart(): void {
    this.pause();
    this.seek(0);
  }

  /** Go to the start of the next step, or to the end after the last one. */
  next(): void {
    this.pause();
    const steps = this.timeline.steps;
    const following = steps[this.timeline.stepAt(this.state.timeMs) + 1];
    this.seek(following ? following.startMs : this.timeline.durationMs);
  }

  /** Go to the start of this step, or of the one before when this one has just started. */
  previous(): void {
    this.pause();
    const steps = this.timeline.steps;
    const at = Math.min(this.timeline.stepAt(this.state.timeMs), steps.length - 1);
    const step = steps[at];
    if (!step) return;
    const before = steps[at - 1];
    this.seek(this.state.timeMs - step.startMs > PREVIOUS_GRACE_MS || !before ? step.startMs : before.startMs);
  }

  /** Run the clock backward or forward. */
  setReverse(reverse: boolean): void {
    this.set({ reverse });
  }

  /**
   * Run the clock at a speed.
   *
   * @throws Error when the speed is not one of {@link TIMELINE_SPEEDS}.
   */
  setSpeed(speed: number): void {
    if (!(TIMELINE_SPEEDS as readonly number[]).includes(speed)) {
      throw new Error(`The speed ${speed} is not offered: choose one of ${TIMELINE_SPEEDS.join(", ")}.`);
    }
    this.set({ speed });
  }

  /** Show each step as it ends, with no motion, or show the motion. */
  setReducedMotion(reducedMotion: boolean): void {
    this.set({ reducedMotion });
  }

  /** Draw with another theme: the same frame, in its colors. */
  setTheme(theme: Theme): void {
    this.renderer.setTheme(theme);
    this.draw();
  }

  /** Stop the clock and remove what the player added to the page. */
  dispose(): void {
    cancelAnimationFrame(this.frameRequest);
    for (const remove of this.listeners) remove();
    this.listeners.length = 0;
    this.renderer.dispose();
    this.elements.root.replaceChildren();
  }

  private readonly tick = (now: number): void => {
    if (!this.state.playing) return;
    const elapsed = this.lastTick === null ? 0 : (now - this.lastTick) * this.state.speed;
    this.lastTick = now;
    const time = this.state.timeMs + (this.state.reverse ? -elapsed : elapsed);
    if (time <= 0 && this.state.reverse) {
      this.set({ timeMs: 0, playing: false });
      return;
    }
    if (time >= this.timeline.durationMs && !this.state.reverse) {
      this.set({ timeMs: this.timeline.durationMs, playing: false });
      return;
    }
    this.set({ timeMs: time });
    this.frameRequest = requestAnimationFrame(this.tick);
  };

  private set(change: Partial<TimelineState>): void {
    this.state = { ...this.state, ...change };
    this.draw();
  }

  private draw(): void {
    const { timeMs, reducedMotion } = this.state;
    this.renderer.render(this.timeline.frameAt(timeMs, { reducedMotion }));
    this.controls();
    // With reduced motion a step is shown as it ends, and the words are still those of the step.
    const caption = this.timeline.captionAt(timeMs);
    if (caption !== this.caption) {
      this.caption = caption;
      this.elements.caption.textContent = caption ?? "";
    }
  }

  private controls(): void {
    const { play, reverse, speed, time, clock, counter, sections, reduce } = this.elements;
    const duration = this.timeline.durationMs;
    play.textContent = this.state.playing ? "Pause" : "Play";
    play.setAttribute("aria-pressed", String(this.state.playing));
    reverse.setAttribute("aria-pressed", String(this.state.reverse));
    speed.value = String(this.state.speed);
    time.value = String(Math.round(this.state.timeMs));
    const seconds = (ms: number) => (ms / 1000).toFixed(1);
    time.setAttribute("aria-valuetext", `${seconds(this.state.timeMs)} of ${seconds(duration)} seconds`);
    clock.textContent = `${seconds(this.state.timeMs)} / ${seconds(duration)} s`;
    const steps = this.timeline.steps.length;
    counter.textContent = steps === 0 ? "" : `Step ${Math.min(this.timeline.stepAt(this.state.timeMs) + 1, steps)} of ${steps}`;
    let current = -1;
    this.timeline.sections.forEach((section, at) => {
      if (section.startMs <= this.state.timeMs) current = at;
    });
    for (const item of sections.querySelectorAll<HTMLButtonElement>("button[data-section]")) {
      if (item.dataset["section"] === String(current)) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    reduce.checked = this.state.reducedMotion;
  }

  private resize(): void {
    const box = this.elements.stage.getBoundingClientRect();
    this.renderer.setViewport(box.width, box.height);
  }

  private wire(): void {
    const { play, previous, next, restart, reverse, speed, time, sections, reduce, stage } = this.elements;
    const on = <K extends keyof HTMLElementEventMap>(target: HTMLElement | Window, type: K, handler: (event: HTMLElementEventMap[K]) => void) => {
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
      // Read before pausing: pausing draws, which sets the slider to the time shown.
      const wanted = Number(time.value);
      this.pause();
      this.seek(wanted);
    });
    on(reduce, "change", () => this.setReducedMotion(reduce.checked));
    on(sections, "click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-section]");
      const section = this.timeline.sections[Number(button?.dataset["section"] ?? -1)];
      if (section) {
        this.pause();
        this.seek(section.startMs);
      }
    });
    on(window, "keydown", (event) => {
      // A key typed in a field belongs to the field.
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, select, textarea") || event.altKey || event.ctrlKey || event.metaKey) return;
      const speeds = TIMELINE_SPEEDS as readonly number[];
      const shift = (by: number) => {
        const wanted = speeds[speeds.indexOf(this.state.speed) + by];
        if (wanted !== undefined) this.setSpeed(wanted);
      };
      const actions: Record<string, () => void> = {
        " ": () => this.toggle(),
        k: () => this.toggle(),
        ArrowRight: () => this.next(),
        l: () => this.next(),
        ArrowLeft: () => this.previous(),
        j: () => this.previous(),
        Home: () => this.restart(),
        End: () => {
          this.pause();
          this.seek(this.timeline.durationMs);
        },
        r: () => this.setReverse(!this.state.reverse),
        "<": () => shift(-1),
        ">": () => shift(1),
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
  root: HTMLElement;
  stage: HTMLElement;
  canvas: SVGSVGElement;
  caption: HTMLElement;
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
  sections: HTMLElement;
  side: HTMLElement;
}

/** The structure of the player, built with the DOM: every text is set as text. */
function build(root: HTMLElement, timeline: Timeline, info: TimelineInfo): Elements {
  const element = <K extends keyof HTMLElementTagNameMap>(name: K, properties: Partial<Record<string, string>> = {}, text?: string): HTMLElementTagNameMap[K] => {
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
  header.append(element("h1", {}, info.title), element("p", { class: "lc-muted" }, info.description));

  const stage = element("div", { class: "lc-stage" });
  const canvas = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  // The canvas is one picture to a screen reader; the words under it say what happens.
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${info.title}. ${info.description}`);
  stage.append(canvas);
  const caption = element("p", { class: "lc-caption", "aria-live": "polite" });

  const restart = button("Restart", "Home");
  const previous = button("Previous", "ArrowLeft");
  const play = button("Play", "Space");
  play.classList.add("lc-primary");
  const next = button("Next", "ArrowRight");
  const reverse = button("Reverse", "R");
  reverse.setAttribute("aria-pressed", "false");
  const speed = element("select", { class: "lc-speed", "aria-label": "Speed", "aria-keyshortcuts": "< >", title: "Speed (< slower, > faster)" });
  for (const value of TIMELINE_SPEEDS) speed.append(element("option", { value: String(value) }, `${value}×`));
  const time = element("input", { type: "range", min: "0", max: String(timeline.durationMs), step: "10", "aria-label": "Time in the timeline" });
  const clock = element("span", { class: "lc-clock" });
  const counter = element("span", { class: "lc-muted" });
  const reduce = element("input", { type: "checkbox", id: "lc-reduce" });
  const reduceLabel = element("label", { for: "lc-reduce" }, "Reduce motion");
  const controls = element("div", { class: "lc-controls", role: "toolbar", "aria-label": "Playback" });
  const toggles = element("span", { class: "lc-toggle" });
  toggles.append(reduce, reduceLabel);
  controls.append(restart, previous, play, next, reverse, time, clock, counter, speed, toggles);

  const sections = element("nav", { class: "lc-chapters lc-sections", "aria-label": "Sections" });
  const list = element("ol");
  timeline.sections.forEach((section, at) => {
    const item = element("li");
    item.append(element("button", { type: "button", "data-section": String(at) }, section.name));
    list.append(item);
  });
  sections.append(element("h2", {}, "Sections"), list);
  // A timeline with no section has no list to show.
  sections.hidden = timeline.sections.length === 0;

  const main = element("main", { class: "lc-main" });
  const viewer = element("div", { class: "lc-viewer" });
  viewer.append(stage, caption, controls);
  const side = element("aside", { class: "lc-side" });
  side.append(sections);
  main.append(viewer, side);
  root.replaceChildren(header, main);
  return { root, stage, canvas, caption, play, previous, next, restart, reverse, speed, time, clock, counter, reduce, sections, side };
}
