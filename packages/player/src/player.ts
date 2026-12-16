import type { Plan, Scene, Story } from "@lonely-chart/contracts";
import { PdfRefusal, type Renderer, type Theme, createRenderer, exportSvg, pdfFromSvg, pngOf, svgFile } from "@lonely-chart/renderer-svg";
import {
  type CanvasObject,
  type Direction,
  type EntityDetails,
  type CaptureLine,
  type EvidenceLine,
  type Exploration,
  type Frame,
  type FrameOptions,
  type HandMotion,
  type HookChoice,
  type Outline,
  PlanIndex,
  type Position,
  closeInnermost,
  describeObject,
  detailsOf,
  drillTo,
  ease,
  exploreFrame,
  exploreState,
  explorable,
  frameAt,
  handDuration,
  hooksIn,
  nearest,
  objectsAt,
  objectsIn,
  onlyNext,
  outlineAt,
  openHook,
  pathTo,
  riseTo,
  sceneTitle,
  startExploring,
  storyHooks,
  trail,
  viewTitle,
} from "@lonely-chart/visual-runtime";

import { type ExportFormat, type ExportMenu, exportMenu, exportName, saveFile } from "./export-menu.ts";
import { type ShowScreen, SlideShow, type SlideShowState } from "./presentation.ts";
import { rendererTheme } from "./theme.ts";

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
  /** The entity the viewer explores, or null while they follow the story. */
  readonly exploring: string | null;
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
 * Below this width of stage, in pixels, a callout is a sheet over the lower half of the stage
 * rather than a panel beside its region (design 30, decision 16).
 */
export const SMALL_STAGE = 600;

/** The room kept between the middles of two hook marks, in pixels, so neither covers the other. */
const MARK_GAP = 48;

/** The key of the mark of a hook among the objects of the cursor. */
const markKey = (hook: string) => `hook:${hook}`;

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
  /** The key of the object the keyboard is on, kept while the canvas has the focus and after. */
  private cursorKey: string | null = null;
  private canvasFocused = false;
  private pointerFocus = false;
  /** Whether the keyboard placed the cursor; a pointer selects without showing the ring. */
  private keyboardCursor = false;
  /** Where the viewer explores, or null while they follow the story. */
  private exploration: Exploration | null = null;
  /** The explorations before the current one, the latest last, which Back returns to. */
  private trail: Exploration[] = [];
  private detailsKey = "";
  private theme: Theme;
  private readonly exporter: ExportMenu;
  /** Each export takes the next number; the line of a slower one gives way to a later one. */
  private exportRequest = 0;
  /** The slide show over the page, which runs between {@link Player.present} and {@link Player.endPresentation}. */
  private readonly show: SlideShow;
  /** The direction of the clock before the show, which plays forward, and gets it back after. */
  private reverseBeforeShow = false;
  /** The size of the stage, read when it changes, so that fitting the canvas reads no layout. */
  private stageSize = { width: 0, height: 0 };
  /** The size the canvas was fitted to during a slide show, as "width x height". */
  private fitted = "";
  /** A motion by hand that plays on its own clock: where from, and when it started and is now. */
  private motion: { from: Exploration; duration: number; start: number | null; now: number } | null = null;
  private motionRequest = 0;
  /** The hooks the viewer opened, as `<view>|<hook>`, whose marks show a tick. */
  private readonly opened = new Set<string>();
  /** What the story shows, as a place to explore from, kept while the story stands still. */
  private story_: { key: string; here: Exploration } | null = null;
  private marksKey = "";
  private crumbsKey = "";
  /** True while the player itself moves the focus to the canvas, which keeps its cursor. */
  private focusing = false;
  /** Whether the player is inside another page, with the stage over one line of controls. */
  private readonly embedded: boolean;
  /** The element the player fills. */
  private readonly root: HTMLElement;
  /**
   * Whether an embedded player still waits: it shows its first scene done, since an empty
   * stage in a page of text reads as a picture that failed, and the story is at its start.
   */
  private waiting = false;
  /** Whether the viewer opened the side of an embedded player, which exploring opens by itself. */
  private sideOpen = false;

  /** The pictures of the plan's captures the page carries, by their path from the story's folder. */
  private readonly pictures: Readonly<Record<string, string>>;

  /**
   * @param options.pictures The pictures of the plan's captures, by their path from the story's folder.
   * @param options.images The pictures the page carries for the plan's hooks, by path, each a
   *   `data:` address the page checked ({@link pageImages}); none by default, and a callout
   *   then says its image is not with the plan.
   * @param options.embedded Build the player that goes inside another page: no header, the
   *   controls that follow a story, the outline behind a button, and the first scene drawn
   *   until the story plays. It takes the keys typed in `root` only, and it fills `root`.
   */
  constructor(
    root: HTMLElement,
    plan: Plan,
    theme: Theme,
    options: { reducedMotion: boolean; pictures?: Readonly<Record<string, string>>; images?: ReadonlyMap<string, string>; embedded?: boolean },
  ) {
    const player = this;
    this.root = root;
    this.pictures = options.pictures ?? {};
    this.index = new PlanIndex(plan, options.images ? { images: options.images } : {});
    const story = plan.stories[0];
    if (!story || story.scenes.length === 0) {
      throw new Error("This plan has no story to play. Add a story with a scene to the document.");
    }
    const first = story.scenes[0] as Scene;
    this.embedded = options.embedded ?? false;
    this.waiting = this.embedded;
    this.state = {
      story: story.id,
      path: [first.id],
      timeMs: this.waiting ? first.durationMs : 0,
      playing: false,
      reducedMotion: options.reducedMotion,
      speed: 1,
      reverse: false,
      exploring: null,
    };
    root.classList.toggle("lc-embedded", this.embedded);
    this.elements = build(root, plan, story, this.embedded);
    this.theme = theme;
    this.renderer = createRenderer(this.elements.canvas, theme);
    // Opening the menu pauses the story, so the frame chosen is the frame the viewer sees.
    this.exporter = exportMenu(document, { open: () => this.pause(), choose: (format) => void this.exportFrame(format) });
    this.elements.header.append(this.exporter.root);
    this.show = new SlideShow({
      root,
      advance: () => this.advance(),
      retreat: () => this.retreat(),
      goToScene: (index) => this.goToScene(index),
      where: () => {
        const scenes = this.story.scenes;
        const scene = this.scene;
        return { index: scenes.indexOf(scene), count: scenes.length, title: sceneTitle(scene), key: this.state.path.join(">") };
      },
      get playing() {
        return player.state.playing;
      },
      play: () => this.play(),
      pause: () => this.pause(),
      announce: (text) => this.announce(text),
      firstChoice: () => this.elements.choices.querySelector("button"),
      end: () => this.endPresentation(),
    });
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

  /** The object the keyboard is on, or null before an arrow key reached one. */
  get cursor(): CanvasObject | null {
    return this.objects().find((object) => object.key === this.cursorKey) ?? null;
  }

  /**
   * Move the keyboard cursor to the nearest object in a direction (design 2, contract 5) and
   * say what it is. From no object, or from one that is gone, it goes to the first object in
   * reading order. Past the edge it stays and says so. The story does not move.
   *
   * @example
   * player.moveCursor("down"); // the status reads "Network."
   */
  moveCursor(direction: Direction): CanvasObject | null {
    const objects = this.objects();
    const from = objects.find((object) => object.key === this.cursorKey);
    if (!from) return this.placeCursor(objects[0] ?? null, "Nothing is shown on the canvas yet.");
    const to = nearest(objects, from.key, direction);
    if (!to) {
      this.announce(`Nothing further ${direction === "left" || direction === "right" ? "to the " : ""}${direction}. ${this.say(from)}`);
      return from;
    }
    return this.placeCursor(to, "");
  }

  /** Move the focus to the outline, which describes the whole scene in words. */
  openOutline(): void {
    if (this.embedded) this.showSide(true);
    this.elements.outline.focus();
  }

  /** Open or close the side of an embedded player, where the outline and the scenes are. */
  private showSide(open: boolean): void {
    this.sideOpen = open;
    this.draw();
  }

  /** Close the side of an embedded player: return to the story when it explores, and keep the keyboard. */
  private closeSide(): void {
    const inside = this.elements.side.contains(document.activeElement);
    this.returnToStory();
    this.showSide(false);
    if (inside) this.elements.outlineToggle.focus();
  }

  /** Where the viewer explores, or null while they follow the story. */
  get explored(): Exploration | null {
    return this.exploration;
  }

  /**
   * Leave the story to explore an entity (design 2, contract 2), or, while exploring, select
   * another one. The clock stops and the position stays as it was, so returning to the story
   * shows the frame the viewer left. Returns false for a key that names no entity.
   *
   * @example
   * player.explore("transport"); // the panel tells about Transport; Escape returns
   */
  explore(entity: string): boolean {
    if (!explorable(this.index, entity)) return false;
    const key = entity.replace(/~before$/, "");
    const options = { reducedMotion: this.state.reducedMotion };
    if (this.exploration) {
      if (this.exploration.entity === key) return true;
      this.trail.push(this.exploration);
      this.exploration = drillTo(this.index, this.exploration, key);
    } else {
      this.pause();
      this.exploration = startExploring(this.index, this.position, key, options);
    }
    this.cursorKey = key;
    this.afterExploring();
    return true;
  }

  /** While exploring, look at the selected entity in another view that shows it. */
  showIn(view: string): void {
    if (!this.exploration || this.exploration.view === view) return;
    this.trail.push(this.exploration);
    this.exploration = { ...this.exploration, view };
    this.afterExploring();
  }

  /** While exploring, go back to the entity and view before; at the first one, nothing. */
  back(): void {
    const before = this.trail.pop();
    if (!before) return;
    this.exploration = before;
    this.cursorKey = before.entity;
    this.afterExploring();
  }

  /** The hooks of the view on screen, in reading order, as its marks and the outline offer them. */
  get hooks(): HookChoice[] {
    return hooksIn(this.index, this.here().view);
  }

  /**
   * Open a hook of the view on screen by hand (design 30, decision 16): an image or a view in
   * its callout, which a second press closes, or a dive into its view. It pauses the story and
   * enters exploring, so the story's position does not move. After a dive the keyboard goes on
   * from the canvas, on the first object of the view entered. Returns false when the view has
   * no hook of that name.
   *
   * @example
   * player.openHook("check"); // the status reads "Opened The refund policy."
   */
  openHook(id: string): boolean {
    const from = this.here();
    const hook = hooksIn(this.index, from.view).find((each) => each.id === id);
    if (!hook || !from.view) return false;
    if (this.state.playing) this.pause();
    const to = hook.kind !== "dive" && from.callout === id ? { ...from, callout: null } : openHook(this.index, from, id);
    this.opened.add(`${from.view}|${id}`);
    this.go(from, to);
    if (to.view !== from.view) {
      this.cursorKey = this.objects()[0]?.key ?? null;
      this.focusCanvas();
      this.announce(`Entered ${viewTitle(this.index, to.view ?? "")}, inside ${viewTitle(this.index, from.view)}. Escape returns.`);
    } else {
      // The keyboard stays on the mark.
      this.cursorKey = markKey(id);
      this.announce(to.callout ? `Opened ${hook.title}.` : `Closed ${hook.title}.`);
    }
    this.draw();
    return true;
  }

  /**
   * Close the innermost thing on screen, as Escape does: the callout, then the last dive, which
   * rises to the view it left, then exploring, which returns to the story.
   */
  closeInnermost(): void {
    const from = this.exploration;
    if (!from) return;
    const to = closeInnermost(from);
    if (!to) {
      this.returnToStory();
      return;
    }
    if (to.view !== from.view) {
      this.rise(from, to);
      return;
    }
    const hook = from.callout ? this.hooks.find((each) => each.id === from.callout) : undefined;
    this.go(from, to);
    this.cursorKey = from.callout ? markKey(from.callout) : this.cursorKey;
    this.announce(`Closed ${hook?.title ?? "the callout"}.`);
    this.draw();
  }

  /**
   * Rise to a level of the breadcrumb, 0 being the view the first dive left, as its buttons
   * do. The keyboard returns to the mark the viewer dived through.
   */
  riseTo(level: number): void {
    const from = this.here();
    if (!Number.isInteger(level) || level < 0 || level >= (from.dives?.length ?? 0)) return;
    this.rise(from, riseTo(from, level));
  }

  /** The breadcrumb on screen: each view dived from, then the view on screen. */
  get breadcrumb(): string[] {
    const here = this.here();
    return trail(this.index, here.view, here.dives ?? []).map((crumb) => crumb.title);
  }

  private rise(from: Exploration, to: Exploration): void {
    if (this.state.playing) this.pause();
    const kept = to.dives?.length ?? 0;
    // The view the viewer comes back out of, and the mark of the hook that leads into it.
    const child = from.dives?.[kept + 1]?.view ?? from.view;
    const hook = this.index.view(to.view)?.hooks?.find((each) => each.kind === "dive" && each.target === child);
    this.go(from, to);
    this.cursorKey = hook ? markKey(hook.id) : null;
    this.focusCanvas();
    this.announce(`Back in ${viewTitle(this.index, to.view ?? "")}.`);
    this.draw();
  }

  /** Move to another exploration, with the motion between the two on the player's own clock. */
  private go(from: Exploration, to: Exploration): void {
    const duration = handDuration(from, to, { reducedMotion: this.state.reducedMotion });
    cancelAnimationFrame(this.motionRequest);
    this.exploration = to;
    this.state = { ...this.state, exploring: to.entity };
    this.motion = duration > 0 ? { from, duration, start: null, now: 0 } : null;
    if (this.motion) this.motionRequest = requestAnimationFrame(this.motionTick);
  }

  private readonly motionTick = (now: number): void => {
    const motion = this.motion;
    if (!motion) return;
    if (motion.start === null) motion.start = now;
    motion.now = now;
    if (now - motion.start >= motion.duration) {
      this.motion = null;
      this.draw();
      return;
    }
    this.draw();
    this.motionRequest = requestAnimationFrame(this.motionTick);
  };

  /** The motion by hand at the time of the player's clock, eased, or none. */
  private handMotion(): HandMotion | undefined {
    const motion = this.motion;
    if (!motion) return undefined;
    const elapsed = motion.start === null ? 0 : motion.now - motion.start;
    return { from: motion.from, progress: ease("ease-in-out", elapsed / motion.duration) };
  }

  /** Where the viewer is: the exploration, or what the story shows as a place to explore from. */
  private here(): Exploration {
    if (this.exploration) return this.exploration;
    const started = this.scene.steps.filter((step) => step.startMs <= this.state.timeMs).length;
    const key = `${this.state.path.join(">")}|${started}|${this.state.reducedMotion}`;
    if (this.story_?.key !== key) {
      this.story_ = { key, here: storyHooks(this.index, this.position, { reducedMotion: this.state.reducedMotion }) };
    }
    return this.story_.here;
  }

  private focusCanvas(): void {
    const canvas = this.elements.canvas;
    // The focus moves by the player, not by the viewer's pointer: the ring shows, on the
    // object the player chose.
    this.keyboardCursor = true;
    if (document.activeElement === canvas) return;
    this.focusing = true;
    canvas.focus();
    this.focusing = false;
  }

  /** Return to the story where the viewer left it: the same position, paused. */
  returnToStory(): void {
    if (!this.exploration) return;
    const inPanel = this.elements.explore.contains(document.activeElement);
    cancelAnimationFrame(this.motionRequest);
    this.motion = null;
    this.exploration = null;
    this.trail = [];
    this.set({ exploring: null });
    // The panel hides: the keyboard goes on from the canvas, and what is said is the return.
    if (inPanel) this.elements.canvas.focus();
    this.announce(`Back in the story: ${sceneTitle(this.scene)}, at ${(this.storyMs / 1000).toFixed(1)} seconds.`);
  }

  private afterExploring(): void {
    const exploration = this.exploration as Exploration;
    this.set({ exploring: exploration.entity });
    if (exploration.entity === null) return;
    const details = this.details(exploration.entity);
    const relations = details.relations.length === 1 ? "1 relation" : `${details.relations.length} relations`;
    const records = details.evidence.length === 1 ? " 1 record of evidence." : details.evidence.length > 1 ? ` ${details.evidence.length} records of evidence.` : "";
    this.announce(
      `${details.title}, selected, in the view ${viewTitle(this.index, exploration.view ?? "")}. ${relations}.${records} Escape returns to the story.`,
    );
  }

  private details(entity: string): EntityDetails {
    return detailsOf(this.index, this.position, entity, { reducedMotion: this.state.reducedMotion });
  }

  /** The objects of the cursor: those of the canvas, then the hook marks shown over it. */
  private objects(): CanvasObject[] {
    const options = { reducedMotion: this.state.reducedMotion };
    const drawn = this.exploration
      ? objectsIn(this.index, exploreState(this.index, this.position, this.exploration, options))
      : objectsAt(this.index, this.position, options);
    if (!this.marksShown()) return drawn;
    const here = this.here();
    const size = this.index.size(here.view)[0] * 0.03;
    const panel = calloutPanel(this.frame());
    const marks = hooksIn(this.index, here.view)
      .filter((hook) => !underPanel(hook, panel))
      .map((hook) => ({
      key: markKey(hook.id),
      name: hook.label,
      text: null,
      focus: false,
      x: hook.region.x + hook.region.width - size / 2,
      y: hook.region.y - size / 2,
      width: size,
      height: size,
    }));
    return [...drawn, ...marks];
  }

  /** The marks show while the story is paused, ended, explored or presented, never during a motion by hand. */
  private marksShown(): boolean {
    return (!this.state.playing || this.show.active || this.exploration !== null) && this.motion === null;
  }

  private placeCursor(object: CanvasObject | null, otherwise: string): CanvasObject | null {
    this.cursorKey = object?.key ?? null;
    this.keyboardCursor = true;
    this.announce(object ? this.say(object) : otherwise);
    this.draw();
    return object;
  }

  /** What is said of an object: while exploring, the selection is "selected", not pointed at. */
  private say(object: CanvasObject): string {
    if (!this.exploration || this.exploration.entity === null) return describeObject(object);
    const said = describeObject({ ...object, focus: false });
    return object.key === this.exploration.entity ? `${said.slice(0, -1)}, selected.` : said;
  }

  private announce(text: string): void {
    this.elements.status.textContent = text;
  }

  private get story(): Story {
    return this.index.story(this.state.story);
  }

  /** The time of the story as the viewer is told it: 0 while an embedded player waits. */
  private get storyMs(): number {
    return this.waiting ? 0 : this.state.timeMs;
  }

  private get scene(): Scene {
    return this.index.scene(this.story, this.state.path.at(-1) as string);
  }

  /**
   * Start the clock in the current direction. Forward, it does not start at the end of the
   * story or at a choice; backward, it does not start at the start of the story.
   */
  play(): void {
    this.returnToStory();
    if (this.state.playing) return;
    if (this.waiting) this.set({ timeMs: 0 });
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
    this.returnToStory();
    const next = onlyNext(this.scene);
    if (next) {
      this.set({ path: [...this.state.path, next], timeMs: 0 });
    } else {
      this.set({ timeMs: this.scene.durationMs, playing: false });
    }
  }

  /** Go to the start of this scene, or to the scene before it when already at its start. */
  previous(): void {
    this.returnToStory();
    if (this.state.timeMs > RESTART_WINDOW_MS || this.state.path.length === 1) {
      this.set({ timeMs: 0 });
    } else {
      this.set({ path: this.state.path.slice(0, -1), timeMs: 0 });
    }
  }

  restart(): void {
    this.returnToStory();
    this.set({ path: [(this.story.scenes[0] as Scene).id], timeMs: 0 });
  }

  /**
   * Present the story as a slide show, as PowerPoint's Slide Show does: the stage fills the
   * screen on black, the page around it hides, and the keys of a presentation drive the story
   * scene by scene (`SLIDE_SHOW_SHORTCUTS` of `presentation.ts`). From `"start"` (F5) it plays the first scene;
   * from `"current"` (Shift+F5) it plays the current scene from its start. The browser's full
   * screen is asked for, and the whole window is used when it is refused. Call it from the
   * handler of a key or a click, since a browser grants full screen only then.
   *
   * @example
   * presentButton.addEventListener("click", () => player.present("start"));
   */
  present(from: "start" | "current" = "start"): void {
    if (this.show.active) return;
    this.returnToStory();
    this.pause();
    this.reverseBeforeShow = this.state.reverse;
    this.waiting = false;
    // A show plays forward, and each scene waits at its end for the next press.
    this.state = { ...this.state, reverse: false, path: from === "start" ? [(this.story.scenes[0] as Scene).id] : this.state.path, timeMs: 0 };
    this.elements.canvas.setAttribute("aria-label", `The canvas of ${this.index.plan.document.title}, presented as a slide show.`);
    this.show.enter(this.index.plan.document.title);
    // The page around the stage is hidden now: read the stage's new size before drawing.
    this.resize();
    this.draw();
    this.play();
  }

  /**
   * End the slide show: leave full screen, show the page again where the story is, paused,
   * and give the focus back to where it was. The browser leaving full screen, by Escape, F11
   * or a gesture of the system, ends it too.
   */
  endPresentation(): void {
    if (!this.show.active) return;
    this.pause();
    this.show.leave();
    this.elements.canvas.setAttribute("aria-label", canvasLabel(this.index.plan.document.title));
    this.elements.canvas.style.removeProperty("width");
    this.elements.canvas.style.removeProperty("height");
    this.fitted = "";
    this.set({ reverse: this.reverseBeforeShow });
    this.resize();
    this.draw();
    const scenes = this.story.scenes;
    this.announce(`The show ended at scene ${scenes.indexOf(this.scene) + 1} of ${scenes.length}: ${sceneTitle(this.scene)}.`);
  }

  /** The state of the slide show, or null when none runs: its curtain, its overlay, its pointer and how it fills the screen. */
  get presentation(): (SlideShowState & { readonly screen: ShowScreen }) | null {
    return this.show.active ? { ...this.show.state, screen: this.show.screen } : null;
  }

  /**
   * The next step of a slide show, PowerPoint's Next: a scene that plays is completed at once,
   * a scene that waits plays to its end, and a scene that ended goes on to the next one, which
   * plays. A scene that ends in a choice, or the end of the story, moves nothing, and the
   * answer says which.
   *
   * @example
   * player.advance(); // "played": the first scene plays to its end, and waits
   */
  advance(): "completed" | "played" | "moved" | "choice" | "end" {
    this.returnToStory();
    if (this.state.playing) {
      this.pause();
      this.set({ timeMs: this.scene.durationMs });
      return "completed";
    }
    if (!this.atEnd() || this.waiting) {
      this.play();
      return "played";
    }
    const next = onlyNext(this.scene);
    if (next) {
      this.set({ path: [...this.state.path, next], timeMs: 0 });
      this.play();
      return "moved";
    }
    return this.scene.choices.length > 0 ? "choice" : "end";
  }

  /**
   * The step back of a slide show, PowerPoint's Previous: the scene before, as it ends, paused,
   * the way PowerPoint shows the slide before with all its animations done. At the first
   * scene, its start.
   */
  retreat(): void {
    this.returnToStory();
    this.pause();
    if (this.state.path.length > 1) {
      const path = this.state.path.slice(0, -1);
      this.set({ path, timeMs: this.index.scene(this.story, path.at(-1) as string).durationMs });
    } else {
      this.set({ timeMs: 0 });
    }
  }

  /**
   * Go to the scene at a place of the story, counted from 0 in the order the document writes
   * them, by the shortest path from the start, and play it. Returns false, moving nothing, when
   * there is no scene there or it cannot be reached.
   */
  goToScene(index: number): boolean {
    const scene = this.story.scenes[index];
    const path = scene ? pathTo(this.story, scene.id) : null;
    if (!path) return false;
    this.returnToStory();
    this.pause();
    this.set({ path, timeMs: 0 });
    this.play();
    return true;
  }

  /** Take a choice offered at the end of the current scene. */
  choose(scene: string): void {
    this.returnToStory();
    this.set({ path: [...this.state.path, scene], timeMs: 0 });
  }

  /** Jump to a scene by the shortest path from the start of the story. */
  jump(scene: string): void {
    this.returnToStory();
    const path = pathTo(this.story, scene);
    if (path) this.set({ path, timeMs: 0 });
  }

  seek(timeMs: number): void {
    this.returnToStory();
    this.set({ timeMs: Math.max(0, Math.min(timeMs, this.scene.durationMs)) });
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.set({ reducedMotion });
  }

  /**
   * Take up the story where a player of an earlier plan of the same document left it, as the
   * editor of a presentation does after each change that compiles: the same scenes, the same
   * moment, the same speed, direction and motion, paused unless `play` asks otherwise.
   *
   * A scene is known by its identifier. When the scene left was removed, the story goes to
   * the last scene of the path that remains, by the shortest path from the start, at its
   * start; a moment past the end of a shortened scene becomes its end. Exploring is not
   * taken up: the viewer is back in the story.
   *
   * @example
   * const left = player.current;
   * player.dispose();
   * player = new Player(root, editedPlan, theme, { reducedMotion: false });
   * player.resume(left); // at the same scene and moment, paused
   */
  resume(from: PlayerState, options: { play?: boolean } = {}): void {
    this.returnToStory();
    const story = this.story;
    const known = (id: string) => story.scenes.some((scene) => scene.id === id);
    let path: readonly string[];
    let timeMs = 0;
    if (from.story === story.id && from.path.length > 0 && from.path.every(known)) {
      path = from.path;
      timeMs = from.timeMs;
    } else {
      const remaining = from.story === story.id ? from.path.findLast(known) : undefined;
      path = (remaining && pathTo(story, remaining)) || [(story.scenes[0] as Scene).id];
    }
    const scene = this.index.scene(story, path.at(-1) as string);
    this.pause();
    this.set({
      path,
      timeMs: Math.max(0, Math.min(timeMs, scene.durationMs)),
      speed: (SPEEDS as readonly number[]).includes(from.speed) ? from.speed : 1,
      reverse: from.reverse,
      reducedMotion: from.reducedMotion,
    });
    if (options.play) this.play();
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
    this.theme = theme;
    this.renderer.setTheme(theme);
    this.draw();
  }

  dispose(): void {
    cancelAnimationFrame(this.frameRequest);
    cancelAnimationFrame(this.motionRequest);
    for (const remove of this.listeners) remove();
    this.show.dispose();
    this.exporter.dispose();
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
      if (next && !this.show.active) {
        this.set({ path: [...this.state.path, next], timeMs: 0 });
      } else {
        // The end of the story, a choice, or a scene of a slide show, which waits for Next:
        // the viewer decides what comes next.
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
    // The story moved: what is on screen is where it is.
    if (change.path !== undefined || change.timeMs !== undefined) this.waiting = false;
    this.state = { ...this.state, ...change };
    this.draw();
  }

  /**
   * The frame on screen: the story's at the current time, or the one being explored, with the
   * motion by hand that plays. On a small stage a callout is a sheet over its lower half.
   */
  private frame(): Frame {
    const { width, height } = this.stageSize;
    const small = width > 0 && height > 0 && width < SMALL_STAGE;
    const options: FrameOptions = { reducedMotion: this.state.reducedMotion, ...(small ? { sheet: width / height } : {}) };
    return this.exploration
      ? exploreFrame(this.index, this.position, this.exploration, options, this.handMotion())
      : frameAt(this.index, this.position, options);
  }

  /**
   * Export the frame on screen as a file the browser saves (design 22): an SVG or a PNG in the
   * theme on screen, or a PDF in the light theme, for printing. The status line says what was
   * made, or why nothing was and what to do.
   */
  async exportFrame(format: ExportFormat): Promise<string | null> {
    const mine = ++this.exportRequest;
    const status = this.exporter.status;
    const say = (text: string) => {
      if (mine === this.exportRequest) status.textContent = text;
    };
    const light = rendererTheme("light");
    const dark = this.theme.canvas !== light.canvas;
    const scene = this.scene;
    const name = exportName({
      title: this.index.plan.document.title,
      scene: scene.id,
      atEnd: this.atEnd(),
      timeMs: this.state.timeMs,
      exploring: this.exploration?.entity ?? null,
      dark,
      format,
    });
    const outline = outlineAt(this.index, this.position, { reducedMotion: this.state.reducedMotion });
    const shown = outline.shown.length > 0 ? `Shown: ${outline.shown.join(", ")}.` : "Nothing is shown yet.";
    const words = {
      title: `${this.index.plan.document.title}: ${sceneTitle(scene)}`,
      description: [shown, ...outline.changes].join(" "),
    };
    // Work that takes longer than 300 ms says so (design 2, contract 4).
    const slow = setTimeout(() => say(`Making ${name}…`), 300);
    try {
      const frame = this.frame();
      let file: Blob;
      if (format === "svg") {
        file = new Blob([svgFile(exportSvg(frame, this.theme, words))], { type: "image/svg+xml" });
      } else if (format === "png") {
        file = await pngOf(exportSvg(frame, this.theme, words));
      } else {
        const page = pdfFromSvg(exportSvg(frame, light, words), { title: words.title, producer: "lonely-chart" });
        file = new Blob([page as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
      }
      saveFile(document, file, name);
      say(`Made ${name}. Your browser saves it.`);
      return name;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      say(error instanceof PdfRefusal ? `The PDF was not made. ${reason}` : `${name} was not made. ${reason}`);
      return null;
    } finally {
      clearTimeout(slow);
    }
  }

  private draw(): void {
    const options = { reducedMotion: this.state.reducedMotion };
    // The ring shows only while the keyboard is on the canvas, as a focus outline does.
    this.renderer.setCursor(this.canvasFocused && this.keyboardCursor && !this.show.active ? this.cursorKey : null);
    const frame = this.frame();
    if (this.show.active) this.fit(frame.camera);
    this.renderer.render(frame);
    this.overlay(frame);
    this.controls();
    this.show.update();
    this.panel();
    const started = this.scene.steps.filter((step) => step.startMs <= this.state.timeMs).length;
    const key = `${this.state.path.join(">")}|${started}|${this.atEnd()}|${this.state.playing}|${this.waiting}`;
    if (key !== this.outlineKey) {
      this.outlineKey = key;
      this.outline(outlineAt(this.index, this.position, options));
      this.choices();
    }
  }

  private controls(): void {
    const { play, reverse, speed, time, clock, counter, chapters, reduce, side, outlineToggle } = this.elements;
    const shownMs = this.storyMs;
    const scene = this.scene;
    const scenes = this.story.scenes;
    play.textContent = this.state.playing ? "Pause" : "Play";
    play.setAttribute("aria-pressed", String(this.state.playing));
    reverse.setAttribute("aria-pressed", String(this.state.reverse));
    speed.value = String(this.state.speed);
    time.max = String(scene.durationMs);
    time.value = String(Math.round(shownMs));
    const seconds = (ms: number) => (ms / 1000).toFixed(1);
    time.setAttribute("aria-valuetext", `${seconds(shownMs)} of ${seconds(scene.durationMs)} seconds`);
    clock.textContent = `${seconds(shownMs)} / ${seconds(scene.durationMs)} s`;
    counter.textContent = `Scene ${scenes.indexOf(scene) + 1} of ${scenes.length}`;
    for (const item of chapters.querySelectorAll<HTMLButtonElement>("button[data-scene]")) {
      if (item.dataset["scene"] === scene.id) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    reduce.checked = this.state.reducedMotion;
    if (this.embedded) {
      const open = this.sideOpen || (this.exploration !== null && this.exploration.entity !== null);
      side.hidden = !open;
      outlineToggle.setAttribute("aria-expanded", String(open));
    }
  }

  /** The panel of exploring: what the selected entity is, its relations and its views. */
  private panel(): void {
    const { explore, exploreTitle, exploreWhere, exploreDescription, exploreState: stateLine, exploreRelations, exploreViews, exploreEvidenceTitle, exploreEvidence, exploreBack } =
      this.elements;
    const exploration = this.exploration;
    explore.hidden = exploration === null || exploration.entity === null;
    if (!exploration || exploration.entity === null) {
      this.detailsKey = "";
      return;
    }
    const key = `${exploration.entity}|${exploration.view}|${this.trail.length}|${this.state.reducedMotion}`;
    if (key === this.detailsKey) return;
    this.detailsKey = key;
    const details = this.details(exploration.entity);
    exploreTitle.textContent = details.title;
    const seconds = (this.storyMs / 1000).toFixed(1);
    exploreWhere.textContent = `The story waits at ${sceneTitle(this.scene)}, ${seconds} s.`;
    exploreDescription.textContent = details.description ?? "";
    exploreDescription.hidden = details.description === null;
    stateLine.textContent = details.state === null ? "" : `Now: ${details.state}`;
    stateLine.hidden = details.state === null;
    const button = (label: string, onClick: () => void, current = false) => {
      const made = document.createElement("button");
      made.type = "button";
      made.textContent = label;
      if (current) made.setAttribute("aria-current", "true");
      made.addEventListener("click", () => {
        onClick();
        // The panel is built again and this button with it: the keyboard goes on from the title.
        exploreTitle.focus();
      });
      return made;
    };
    const item = (child: HTMLElement) => {
      const li = document.createElement("li");
      li.append(child);
      return li;
    };
    if (details.relations.length === 0) {
      const none = document.createElement("li");
      none.textContent = "No relations.";
      exploreRelations.replaceChildren(none);
    } else {
      exploreRelations.replaceChildren(
        ...details.relations.map((related) => item(button(related.sentence, () => this.explore(related.entity)))),
      );
    }
    exploreViews.replaceChildren(
      ...details.views.map((view) => item(button(view.title, () => this.showIn(view.id), view.id === exploration.view))),
    );
    // A plan with no evidence has no list of it; in one that has, an entity that cites none says so.
    const cites = this.index.plan.evidence.length > 0;
    exploreEvidenceTitle.hidden = !cites;
    exploreEvidence.hidden = !cites;
    exploreEvidence.replaceChildren(...(cites ? evidenceItems(details.evidence, this.pictures) : []));
    exploreBack.disabled = this.trail.length === 0;
    // The hooks that hang on the selection in this view, each a button that opens it.
    const { exploreHooksTitle, exploreHooks } = this.elements;
    const box = this.objects().find((object) => object.key === exploration.entity);
    const hooks = box ? hooksIn(this.index, exploration.view).filter((hook) => overlaps(hook.region, box)) : [];
    exploreHooksTitle.hidden = hooks.length === 0;
    exploreHooks.hidden = hooks.length === 0;
    exploreHooks.replaceChildren(...hooks.map((hook) => item(button(hook.label, () => this.openHook(hook.id)))));
  }

  /**
   * What is drawn over the canvas: the hook marks, in screen pixels at the top-right corner of
   * each region; the breadcrumb of a view entered by dives; and the outline's list of the
   * hooks of the view on screen. The page's layout is read only while the marks show.
   */
  private overlay(frame: Frame): void {
    const { marks, breadcrumb, outlineHooks, outlineHooksTitle, stage, canvas } = this.elements;
    const here = this.here();
    const crumbs = trail(this.index, here.view, here.dives ?? []);
    const crumbsKey = crumbs.map((crumb) => crumb.view).join(">");
    if (crumbsKey !== this.crumbsKey) {
      this.crumbsKey = crumbsKey;
      breadcrumb.hidden = crumbs.length === 0;
      const list = document.createElement("ol");
      crumbs.forEach((crumb, level) => {
        const item = document.createElement("li");
        if (level === crumbs.length - 1) {
          const current = document.createElement("span");
          current.textContent = crumb.title;
          current.setAttribute("aria-current", "location");
          item.append(current);
        } else {
          const rise = document.createElement("button");
          rise.type = "button";
          rise.dataset["level"] = String(level);
          rise.textContent = crumb.title;
          rise.title = `Rise to ${crumb.title}`;
          item.append(rise);
        }
        list.append(item);
      });
      breadcrumb.replaceChildren(list);
    }
    const hooks = hooksIn(this.index, here.view);
    const marksKey = `${here.view}|${here.callout ?? ""}|${hooks.map((hook) => (this.opened.has(`${here.view}|${hook.id}`) ? "1" : "0")).join("")}`;
    if (marksKey !== this.marksKey) {
      this.marksKey = marksKey;
      marks.replaceChildren(...hooks.map((hook) => markButton(hook, this.opened.has(`${here.view}|${hook.id}`), here.callout === hook.id)));
      outlineHooksTitle.hidden = hooks.length === 0;
      outlineHooks.hidden = hooks.length === 0;
      outlineHooks.replaceChildren(
        ...hooks.map((hook) => {
          const item = document.createElement("li");
          const open = document.createElement("button");
          open.type = "button";
          open.dataset["hook"] = hook.id;
          open.textContent = hook.label;
          item.append(open);
          return item;
        }),
      );
    }
    const shown = this.marksShown() && frame.view === here.view && hooks.length > 0;
    marks.hidden = !shown;
    if (!shown) return;
    const stageBox = stage.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    const camera = frame.camera;
    const scale = Math.min(box.width / camera.width, box.height / camera.height);
    const left = box.left - stageBox.left + (box.width - camera.width * scale) / 2;
    const top = box.top - stageBox.top + (box.height - camera.height * scale) / 2;
    const placed: Array<[number, number]> = [];
    const panel = calloutPanel(frame);
    const cursor = this.canvasFocused && this.keyboardCursor && !this.show.active ? this.cursorKey : null;
    for (const mark of marks.querySelectorAll<HTMLButtonElement>("button[data-hook]")) {
      const hook = hooks.find((each) => each.id === mark.dataset["hook"]);
      if (!hook) continue;
      const x = left + (hook.region.x + hook.region.width - camera.x) * scale;
      let y = top + (hook.region.y - camera.y) * scale;
      // A mark moves down out of the way of a mark already placed.
      while (placed.some(([px, py]) => Math.abs(px - x) < MARK_GAP && Math.abs(py - y) < MARK_GAP)) y += MARK_GAP;
      placed.push([x, y]);
      const outside = stageBox.width > 0 && (x < 0 || y < 0 || x > stageBox.width || y > stageBox.height);
      // A mark whose corner the open callout covers is under it, as its region is.
      mark.hidden = outside || underPanel(hook, panel);
      mark.style.left = `${x}px`;
      mark.style.top = `${y}px`;
      mark.classList.toggle("lc-cursor", cursor === markKey(hook.id));
    }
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
    const offered = this.atEnd() && !this.state.playing && !this.waiting ? scene.choices : [];
    choices.hidden = offered.length === 0;
    choices.replaceChildren(
      ...offered.map((choice) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = choice.label;
        button.addEventListener("click", () => {
          this.choose(choice.scene);
          // The button is gone with the choices: keep the keyboard where the viewer goes on.
          if (this.show.active) {
            this.play();
            this.show.focus();
          } else {
            this.elements.play.focus();
          }
        });
        return button;
      }),
    );
  }

  private resize(): void {
    const box = this.elements.stage.getBoundingClientRect();
    this.stageSize = { width: box.width, height: box.height };
    this.fitted = "";
    // During a slide show the next drawing fits the canvas to the stage.
    if (!this.show.active) this.renderer.setViewport(Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height)));
  }

  /**
   * During a slide show, size the canvas to the camera of the frame, as large as the stage
   * holds, so that the stage's black shows around it: letterboxed, never cropped.
   */
  private fit(camera: { readonly width: number; readonly height: number }): void {
    const { width: stageWidth, height: stageHeight } = this.stageSize;
    if (stageWidth <= 0 || stageHeight <= 0 || camera.width <= 0 || camera.height <= 0) return;
    const scale = Math.min(stageWidth / camera.width, stageHeight / camera.height);
    const width = Math.max(1, Math.floor(camera.width * scale));
    const height = Math.max(1, Math.floor(camera.height * scale));
    const size = `${width}x${height}`;
    if (size === this.fitted) return;
    this.fitted = size;
    this.elements.canvas.style.width = `${width}px`;
    this.elements.canvas.style.height = `${height}px`;
    this.renderer.setViewport(width, height);
  }

  private wire(): void {
    const { play, previous, next, restart, reverse, speed, time, chapters, reduce, stage, canvas, present, presentHere } = this.elements;
    const on = <K extends keyof HTMLElementEventMap>(
      target: HTMLElement | Window,
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
    ) => {
      target.addEventListener(type, handler as EventListener);
      this.listeners.push(() => target.removeEventListener(type, handler as EventListener));
    };
    on(this.elements.outlineToggle, "click", () => {
      if (this.elements.side.hidden) this.openOutline();
      else this.closeSide();
    });
    on(this.elements.sideClose, "click", () => this.closeSide());
    on(present, "click", () => this.present("start"));
    on(presentHere, "click", () => this.present("current"));
    on(play, "click", () => this.toggle());
    on(previous, "click", () => this.previous());
    on(next, "click", () => this.next());
    on(restart, "click", () => this.restart());
    on(reverse, "click", () => this.setReverse(!this.state.reverse));
    on(speed, "change", () => this.setSpeed(Number(speed.value)));
    on(time, "input", () => {
      // Read the slider before pausing: pausing draws the controls, which writes the time of
      // the story back into the slider.
      const timeMs = Number(time.value);
      this.pause();
      this.seek(timeMs);
    });
    on(reduce, "change", () => this.setReducedMotion(reduce.checked));
    on(chapters, "click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-scene]");
      if (button?.dataset["scene"]) this.jump(button.dataset["scene"]);
    });
    // A click focuses the canvas too, but only the keyboard places the cursor.
    on(canvas as unknown as HTMLElement, "pointerdown", () => {
      this.pointerFocus = true;
      this.keyboardCursor = false;
    });
    on(canvas as unknown as HTMLElement, "focus", () => {
      this.canvasFocused = true;
      if (this.focusing) return;
      if (this.pointerFocus) {
        this.pointerFocus = false;
        this.draw();
        return;
      }
      const cursor = this.cursor;
      this.keyboardCursor = true;
      if (cursor) {
        this.announce(this.say(cursor));
        this.draw();
      } else {
        this.placeCursor(this.objects()[0] ?? null, "Nothing is shown on the canvas yet.");
      }
    });
    // A click on an entity explores it; hovering one shows that it can be clicked.
    const keyAt = (event: Event) => (event.target as Element | null)?.closest<SVGElement>("[data-key]")?.dataset["key"];
    // During a slide show a click anywhere on the stage is Next, as in PowerPoint, even on an
    // entity: the presenter's click must never open a panel the show hides.
    on(stage, "click", () => {
      if (this.show.active) this.show.click();
    });
    on(canvas as unknown as HTMLElement, "click", (event) => {
      const key = keyAt(event);
      if (key && !this.show.active) this.explore(key);
    });
    on(canvas as unknown as HTMLElement, "pointermove", (event) => {
      const key = keyAt(event);
      canvas.classList.toggle("lc-pointing", !this.show.active && key !== undefined && explorable(this.index, key));
    });
    on(this.elements.exploreBack, "click", () => this.back());
    // A mark opens its hook, and a button of the breadcrumb rises; during a slide show the
    // click goes no further, so it does not also go to the next slide.
    on(this.elements.marks, "click", (event) => {
      const mark = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-hook]");
      if (!mark?.dataset["hook"]) return;
      event.stopPropagation();
      this.openHook(mark.dataset["hook"]);
    });
    on(this.elements.breadcrumb, "click", (event) => {
      const rise = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-level]");
      event.stopPropagation();
      if (rise?.dataset["level"]) this.riseTo(Number(rise.dataset["level"]));
    });
    on(this.elements.outlineHooks, "click", (event) => {
      const open = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-hook]");
      if (open?.dataset["hook"]) this.openHook(open.dataset["hook"]);
    });
    on(this.elements.exploreReturn, "click", () => this.returnToStory());
    on(canvas as unknown as HTMLElement, "blur", () => {
      this.canvasFocused = false;
      this.pointerFocus = false;
      this.draw();
    });
    // Inside another page the keys of that page are its own: only those typed in the player count.
    on(this.embedded ? this.root : window, "keydown", (event) => {
      // A key typed in a field, in the code of the editor or anywhere in its panel belongs there.
      const target = event.target instanceof Element ? event.target : null;
      // During a slide show its keys win over the player's (PowerPoint's map).
      if (this.show.active) {
        this.show.key(event);
        return;
      }
      if (target?.closest("input, select, textarea, [contenteditable], .lc-edit") || event.altKey || event.ctrlKey || event.metaKey) return;
      // F5 presents from the start and Shift+F5 from the current scene, as in PowerPoint.
      if (event.key === "F5") {
        event.preventDefault();
        this.present(event.shiftKey ? "current" : "start");
        return;
      }
      // On the canvas, the arrow keys move between its objects instead of between scenes.
      const arrows: Record<string, Direction> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
      const direction = arrows[event.key];
      if (direction && target === canvas) {
        event.preventDefault();
        this.moveCursor(direction);
        return;
      }
      if (event.key === "Enter" && target === canvas && this.cursorKey) {
        event.preventDefault();
        if (this.cursorKey.startsWith("hook:")) this.openHook(this.cursorKey.slice("hook:".length));
        else this.explore(this.cursorKey);
        return;
      }
      if (event.key === "Escape" && this.exploration) {
        event.preventDefault();
        this.closeInnermost();
        return;
      }
      if (event.key === "Escape" && this.embedded && this.sideOpen) {
        event.preventDefault();
        this.closeSide();
        return;
      }
      if (event.key === "Backspace" && this.exploration) {
        event.preventDefault();
        this.back();
        return;
      }
      if (event.key === "o" || event.key === "O") {
        event.preventDefault();
        this.openOutline();
        return;
      }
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
  header: HTMLElement;
  side: HTMLElement;
  /** **Outline**, which opens the side of an embedded player; in no other page. */
  outlineToggle: HTMLButtonElement;
  /** **Close**, at the head of the side of an embedded player; in no other page. */
  sideClose: HTMLButtonElement;
  present: HTMLButtonElement;
  presentHere: HTMLButtonElement;
  stage: HTMLElement;
  canvas: SVGSVGElement;
  status: HTMLElement;
  outline: HTMLElement;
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
  explore: HTMLElement;
  exploreTitle: HTMLElement;
  exploreWhere: HTMLElement;
  exploreDescription: HTMLElement;
  exploreState: HTMLElement;
  exploreRelations: HTMLElement;
  exploreViews: HTMLElement;
  exploreEvidenceTitle: HTMLElement;
  exploreEvidence: HTMLElement;
  exploreBack: HTMLButtonElement;
  exploreReturn: HTMLButtonElement;
  exploreHooksTitle: HTMLElement;
  exploreHooks: HTMLElement;
  marks: HTMLElement;
  breadcrumb: HTMLElement;
  outlineHooksTitle: HTMLElement;
  outlineHooks: HTMLElement;
}

/** Whether two boxes share some of their area. */
/** The panel of the callout open in a frame, in units of its view, with the hook it belongs to. */
function calloutPanel(frame: Frame): { hook: string; x: number; y: number; width: number; height: number } | undefined {
  const node = frame.nodes.find((each) => each.key.startsWith("hook/") && each.key.endsWith("/panel"));
  if (!node) return undefined;
  return { hook: node.key.slice("hook/".length, -"/panel".length), x: node.x, y: node.y, width: node.width, height: node.height };
}

/** Whether the corner where a hook's mark stands is under the panel of another hook's callout. */
function underPanel(hook: HookChoice, panel: ReturnType<typeof calloutPanel>): boolean {
  if (!panel || panel.hook === hook.id) return false;
  const x = hook.region.x + hook.region.width;
  const y = hook.region.y;
  return x >= panel.x && x <= panel.x + panel.width && y >= panel.y && y <= panel.y + panel.height;
}

function overlaps(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** The glyph of each kind of hook: a picture, a diagram, a zoom. Drawn on a grid of 24. */
const GLYPHS: Record<HookChoice["kind"], string> = {
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  view: "M3 4h7v6H3zM14 14h7v6h-7zM6.5 10v4h11",
  dive: "M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6",
};

/**
 * The mark of a hook: a round button with the glyph of its kind, and a tick once the viewer
 * opened it, so what was explored shows by shape, not by color alone. It is not a stop of the
 * Tab key: the keyboard reaches it through the canvas's cursor and the outline.
 */
function markButton(hook: HookChoice, opened: boolean, open: boolean): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "lc-mark";
  button.tabIndex = -1;
  button.dataset["hook"] = hook.id;
  button.dataset["kind"] = hook.kind;
  button.setAttribute("aria-label", opened ? `${hook.label}, opened` : hook.label);
  button.title = hook.label;
  if (hook.kind !== "dive") button.setAttribute("aria-expanded", String(open));
  const svg = (d: string, className: string) => {
    const made = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    made.setAttribute("viewBox", "0 0 24 24");
    made.setAttribute("aria-hidden", "true");
    made.setAttribute("class", className);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    made.append(path);
    return made;
  };
  button.append(svg(GLYPHS[hook.kind], "lc-mark-glyph"));
  if (opened) button.append(svg("M5 12.5l4.5 4.5L19 7.5", "lc-mark-tick"));
  return button;
}

/** What the canvas says it is, and the keys it answers outside a slide show. */
function canvasLabel(title: string): string {
  return `The canvas of ${title}. The arrow keys move between its objects and the marks of its hooks, Enter explores the object or opens the hook, Escape closes what is open and then returns to the story, and O opens the outline, which describes it.`;
}

/**
 * The items of the list of evidence: for each record, the class in words, what it points at,
 * its place, and a link only when the runtime made one for a host it knows, with the host
 * shown. Every text of a record goes in as text, never as markup, since a record comes from a
 * repository the author does not control. A capture shows its picture when the page carries
 * it, cropped around the element it outlines (decision record 48).
 */
function evidenceItems(lines: readonly EvidenceLine[], pictures: Readonly<Record<string, string>>): HTMLElement[] {
  if (lines.length === 0) {
    const none = document.createElement("li");
    none.textContent = "Cites no evidence.";
    return [none];
  }
  return lines.map((line) => {
    const item = document.createElement("li");
    const paragraph = (text: string, className?: string) => {
      const made = document.createElement("p");
      made.textContent = text;
      if (className) made.className = className;
      item.append(made);
      return made;
    };
    paragraph(line.cited, "lc-evidence-class");
    paragraph(line.what);
    const place = paragraph("", "lc-muted");
    if (line.link) {
      const link = document.createElement("a");
      link.href = line.link.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.referrerPolicy = "no-referrer";
      link.textContent = line.path;
      place.append(link, ` on ${line.link.host}, at ${line.revision}`);
    } else {
      place.textContent = `${line.path} in ${line.repository}, at ${line.revision}`;
    }
    if (line.capture) {
      const address = pictures[line.capture.image];
      if (address && address.startsWith("data:image/png;base64,")) item.append(captureFigure(line.capture, address));
    }
    if (line.stale) paragraph(line.stale);
    if (line.note) paragraph(line.note);
    return item;
  });
}

/** The margin kept around an outlined element, in the picture's pixels, at least. */
const CAPTURE_MARGIN = 96;

/**
 * The picture of a capture, cropped around the element it outlines, or whole for the page
 * itself. The crop and the outline are placed once the picture's size is known, as shares of
 * it, so the figure scales with the panel.
 */
function captureFigure(capture: CaptureLine, address: string): HTMLElement {
  const figure = document.createElement("figure");
  figure.className = "lc-capture";
  const frame = document.createElement("div");
  frame.className = "lc-capture-frame";
  const image = document.createElement("img");
  image.alt = capture.description;
  image.decoding = "async";
  const outline = document.createElement("div");
  outline.className = "lc-capture-outline";
  outline.hidden = true;
  frame.append(image, outline);
  image.addEventListener("load", () => {
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (width === 0 || height === 0) return;
    let crop: [number, number, number, number] = [0, 0, width, height];
    const region = capture.region;
    if (region) {
      const margin = Math.max(CAPTURE_MARGIN, region[3] * 2);
      const left = Math.max(0, region[0] - margin);
      const top = Math.max(0, region[1] - margin);
      crop = [left, top, Math.min(width, region[0] + region[2] + margin) - left, Math.min(height, region[1] + region[3] + margin) - top];
    }
    const share = (value: number, of: number) => `${(value / of) * 100}%`;
    frame.style.aspectRatio = `${crop[2]} / ${crop[3]}`;
    image.style.width = share(width, crop[2]);
    image.style.left = share(-crop[0], crop[2]);
    image.style.top = share(-crop[1], crop[3]);
    if (region) {
      outline.style.left = share(region[0] - crop[0], crop[2]);
      outline.style.top = share(region[1] - crop[1], crop[3]);
      outline.style.width = share(region[2], crop[2]);
      outline.style.height = share(region[3], crop[3]);
      outline.hidden = false;
    }
  });
  image.src = address;
  const caption = document.createElement("figcaption");
  caption.className = "lc-muted";
  caption.textContent = capture.selector ? `Seen at ${capture.route}, the element outlined.` : `Seen at ${capture.route}.`;
  figure.append(frame, caption);
  return figure;
}

/**
 * The structure of the player, built with the DOM: every text is set as text. An embedded
 * player is the same parts, of which the page gets fewer: the header and the controls that
 * change how the clock runs stay out of it, and the side opens between the stage and the
 * controls.
 */
function build(root: HTMLElement, plan: Plan, story: Story, embedded: boolean): Elements {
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
  // Present, as PowerPoint's Slide Show: from the beginning (F5) or from this scene (Shift+F5).
  const present = element("button", { type: "button", class: "lc-primary", "aria-keyshortcuts": "F5", title: "Present from the first scene, in full screen (F5)" }, "Present");
  const presentHere = element("button", { type: "button", "aria-keyshortcuts": "Shift+F5", title: "Present from this scene, in full screen (Shift+F5)" }, "From this scene");
  const presenting = element("div", { class: "lc-present", role: "group", "aria-label": "Present" });
  presenting.append(present, presentHere);
  header.append(presenting);

  const stage = element("div", { class: "lc-stage" });
  const canvas = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  canvas.setAttribute("aria-label", canvasLabel(plan.document.title));
  canvas.setAttribute("tabindex", "0");
  canvas.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight Enter Escape O");
  const status = element("p", { class: "lc-visually-hidden", "aria-live": "polite" });
  // The hook marks and the breadcrumb, over the canvas in screen pixels.
  const marks = element("div", { class: "lc-marks" });
  marks.hidden = true;
  const breadcrumb = element("nav", { class: "lc-breadcrumb", "aria-label": "Where you are" });
  breadcrumb.hidden = true;
  stage.append(canvas, marks, breadcrumb, status);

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
  const outlineToggle = element("button", { type: "button", "aria-expanded": "false", "aria-keyshortcuts": "O", title: "Outline (O)" }, "Outline");
  if (embedded) controls.append(play, previous, next, time, counter, outlineToggle, present);
  else controls.append(restart, previous, play, next, reverse, time, clock, counter, speed, toggles);

  const chapters = element("nav", { class: "lc-chapters", "aria-label": "Scenes" });
  const list = element("ol");
  for (const scene of story.scenes) {
    const item = element("li");
    item.append(element("button", { type: "button", "data-scene": scene.id }, sceneTitle(scene)));
    list.append(item);
  }
  chapters.append(element("h2", {}, "Scenes"), list);

  const outline = element("section", { class: "lc-outline", "aria-label": "Outline", tabindex: "-1" });
  const outlineScene = element("h2", { "aria-live": "polite" });
  const outlineShown = element("p");
  const outlineChanges = element("ol");
  const outlineHooksTitle = element("h3", {}, "In this view");
  const outlineHooks = element("ul", { class: "lc-explore-list" });
  outlineHooksTitle.hidden = true;
  outlineHooks.hidden = true;
  outline.append(
    outlineScene,
    element("h3", {}, "Shown"),
    outlineShown,
    element("h3", {}, "In this scene"),
    outlineChanges,
    outlineHooksTitle,
    outlineHooks,
  );

  const explore = element("section", { class: "lc-explore", "aria-label": "Exploring" });
  explore.hidden = true;
  const exploreTitle = element("h2", { "aria-live": "polite", tabindex: "-1" });
  const exploreWhere = element("p", { class: "lc-muted" });
  const exploreDescription = element("p");
  const exploreState = element("p");
  const exploreRelations = element("ul", { class: "lc-explore-list" });
  const exploreViews = element("ul", { class: "lc-explore-list" });
  const exploreEvidenceTitle = element("h3", {}, "Evidence");
  const exploreEvidence = element("ul", { class: "lc-evidence" });
  const exploreHooksTitle = element("h3", {}, "Opens");
  const exploreHooks = element("ul", { class: "lc-explore-list" });
  exploreHooksTitle.hidden = true;
  exploreHooks.hidden = true;
  const exploreBack = element("button", { type: "button", "aria-keyshortcuts": "Backspace", title: "Back (Backspace)" }, "Back");
  const exploreReturn = element(
    "button",
    { type: "button", class: "lc-primary", "aria-keyshortcuts": "Escape", title: "Return to the story (Escape)" },
    "Return to the story",
  );
  const exploreActions = element("div", { class: "lc-explore-actions" });
  exploreActions.append(exploreReturn, exploreBack);
  explore.append(
    element("p", { class: "lc-eyebrow" }, "Exploring"),
    exploreTitle,
    exploreWhere,
    exploreDescription,
    exploreState,
    element("h3", {}, "Relations"),
    exploreRelations,
    element("h3", {}, "Seen in"),
    exploreViews,
    exploreHooksTitle,
    exploreHooks,
    exploreEvidenceTitle,
    exploreEvidence,
    exploreActions,
  );

  const main = element("main", { class: "lc-main" });
  const viewer = element("div", { class: "lc-viewer" });
  const side = element("aside", { class: "lc-side" });
  const sideClose = element("button", { type: "button", class: "lc-side-close", "aria-keyshortcuts": "Escape", title: "Close (Escape)" }, "Close");
  if (embedded) {
    side.hidden = true;
    present.classList.remove("lc-primary");
    side.append(sideClose, explore, outline, chapters);
    viewer.append(stage, side, choices, controls);
    main.append(viewer);
    root.replaceChildren(element("h1", { class: "lc-visually-hidden" }, plan.document.title), main);
  } else {
    side.append(explore, outline, chapters);
    viewer.append(stage, choices, controls);
    main.append(viewer, side);
    root.replaceChildren(header, main);
  }
  return {
    header,
    side,
    outlineToggle,
    sideClose,
    present,
    presentHere,
    stage,
    canvas,
    status,
    outline,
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
    explore,
    exploreTitle,
    exploreWhere,
    exploreDescription,
    exploreState,
    exploreRelations,
    exploreViews,
    exploreEvidenceTitle,
    exploreEvidence,
    exploreBack,
    exploreReturn,
    exploreHooksTitle,
    exploreHooks,
    marks,
    breadcrumb,
    outlineHooksTitle,
    outlineHooks,
  };
}
