// The commands of the palette (design 10, decisions 12 and 13): every verb of the studio with
// its keys, found by the words typed, the recent ones first. A command that cannot apply now
// is hidden, and when its name is typed whole it shows with the reason, so the palette never
// offers what does nothing and never leaves a person wondering where a command went.
import { type Modes, OUTWARD_KEYS, type Outward } from "./modes.ts";

/** The groups of the palette, in the order they are listed. */
export const COMMAND_GROUPS = ["Edit", "Arrange", "Tools", "View", "Go to", "Help"] as const;

/** A group of the palette. */
export type CommandGroup = (typeof COMMAND_GROUPS)[number];

/** A command of the palette. */
export interface Command {
  /** Its name for the code, stable, used to remember the recent ones. */
  readonly id: string;
  /** What the palette shows and finds: a verb and its object, "Zoom in", "Go to the scene Two hosts". */
  readonly label: string;
  readonly group: CommandGroup;
  /** Its keys, in the names of {@link keyLabel}; absent when it has none. */
  readonly keys?: readonly string[];
  /** Other words that find it, such as "magnify" for Zoom in. */
  readonly words?: readonly string[];
  /** Why it cannot apply now, such as "Select a box first."; absent when it can. */
  readonly unavailable?: string;
  readonly run: () => void;
}

/** A command found, with why it cannot apply when it cannot. */
export interface Found {
  readonly command: Command;
  /** The reason it cannot run, shown in place of running it; null when it can. */
  readonly reason: string | null;
}

/** How many recent commands the palette remembers. */
export const RECENT_COUNT = 5;

/** The words of a text, in lower case and without accents. */
function wordsOf(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * How well the words typed name a command: 3 when its label starts with them, 2 when every
 * word typed starts a word of its label, 1 when every word starts a word of its label, its
 * other words or its group, 0 when one does not.
 */
function score(command: Command, typed: readonly string[]): number {
  const label = wordsOf(command.label);
  if (typed.length === 0) return 1;
  const joined = typed.join(" ");
  if (label.join(" ").startsWith(joined)) return 3;
  if (typed.every((word) => label.some((each) => each.startsWith(word)))) return 2;
  const all = [...label, ...(command.words ?? []).flatMap(wordsOf), ...wordsOf(command.group)];
  return typed.every((word) => all.some((each) => each.startsWith(word))) ? 1 : 0;
}

/**
 * The commands the words `query` find, best first: those whose label starts with the words,
 * then those with every word at the start of a word of their label, then those found by their
 * other words or group; within each, the recent ones first, then the order given. With no
 * words, every command that can apply, the recent ones first. A command that cannot apply is
 * left out, unless the words are its whole label, when it is found with its reason.
 *
 * @example
 * findCommands(commands, "zoom", []); // Zoom in, Zoom out, Zoom to the whole scene, ...
 * findCommands(commands, "group", []); // [{ command: Group, reason: "Select two boxes or more to group them." }]
 */
export function findCommands(commands: readonly Command[], query: string, recent: readonly string[]): Found[] {
  const typed = wordsOf(query);
  const whole = typed.join(" ");
  const rank = (command: Command) => {
    const at = recent.indexOf(command.id);
    return at < 0 ? recent.length : at;
  };
  return commands
    .map((command, order) => ({ command, order, score: score(command, typed), exact: whole.length > 0 && wordsOf(command.label).join(" ") === whole }))
    .filter((each) => each.score > 0 && (each.command.unavailable === undefined || each.exact))
    .sort((a, b) => b.score - a.score || rank(a.command) - rank(b.command) || a.order - b.order)
    .map((each) => ({ command: each.command, reason: each.command.unavailable ?? null }));
}

/**
 * The recent commands after `id` ran: it first, the others after it, at most {@link RECENT_COUNT}.
 *
 * @example
 * remembered(["zoom-in", "undo"], "undo"); // ["undo", "zoom-in"]
 */
export function remembered(recent: readonly string[], id: string): string[] {
  return [id, ...recent.filter((each) => each !== id)].slice(0, RECENT_COUNT);
}

/** What the studio can do now, and the actions of its commands: what {@link studioCommands} reads. */
export interface CommandContext {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly save: () => void;
  /** How many things are selected on the canvas. */
  readonly selected: number;
  /** Whether what is selected can be grouped, and whether it is one group. */
  readonly groupable: boolean;
  readonly isGroup: boolean;
  readonly clipboard: (verb: "copy" | "cut" | "paste" | "duplicate") => void;
  readonly remove: () => void;
  readonly group: (ungroup: boolean) => void;
  readonly layer: (how: "front" | "back" | "forward" | "backward") => void;
  /** Lock what is selected (design 11, decision 3). */
  readonly lock: () => void;
  /** Whether anything of the view on screen is locked, and what unlocks all of it. */
  readonly anyLocked: boolean;
  readonly unlockAll: () => void;
  /** Whether one container is selected, and what adds a lane under it (design 11, decision 4). */
  readonly container: boolean;
  readonly addLane: () => void;
  /** Keep what is selected in the author's library (design 12, decision 2). */
  readonly keep?: (() => void) | undefined;
  /** Whether one box is selected whose drawing can be replaced, and what opens the drawer to replace it (design 12, decision 5). */
  readonly replaceable?: boolean;
  readonly replace?: (() => void) | undefined;
  /** The tools of the toolbar, and what chooses one. */
  readonly tools: readonly { readonly tool: string; readonly label: string; readonly keys: readonly string[] }[];
  readonly chooseTool: (tool: string) => void;
  /** What the canvas does: zoom, find and select all; null while no scene is on screen. */
  readonly canvas: {
    readonly zoomIn: () => void;
    readonly zoomOut: () => void;
    readonly whole: () => void;
    readonly toSelection: () => void;
    readonly find: () => void;
    readonly selectAll: () => void;
    readonly zoom: () => { readonly canIn: boolean; readonly canOut: boolean; readonly whole: boolean };
  } | null;
  /** The panels around the canvas, whether each shows, and what shows or hides one. */
  readonly panels: readonly { readonly name: string; readonly open: boolean }[];
  readonly togglePanel: (name: string) => void;
  /** The scenes of the story on screen, in order, and the one the canvas shows. */
  readonly scenes: readonly { readonly id: string; readonly title: string }[];
  readonly scene: string | null;
  readonly goToScene: (id: string) => void;
  readonly showKeys: () => void;
  /** Play the document; null while it does not compile. */
  readonly play: (() => void) | null;
  readonly home: () => void;
  /** Choose the theme of the studio; null where the page cannot change it. */
  readonly theme: ((theme: "system" | "light" | "dark") => void) | null;
  /**
   * The modes of design 13, and what asks for Export image or changes a mode. Only viewing
   * leaves out every command that edits; either mode leaves out the panels, which it hides.
   */
  readonly outward?: { readonly modes: Modes; readonly run: (outward: Outward) => void } | undefined;
}

/** The groups of the palette whose commands edit, left out while only viewing. */
const EDITING_GROUPS: ReadonlySet<CommandGroup> = new Set(["Edit", "Arrange", "Tools"]);

const SELECT_FIRST = "Select something on the canvas first.";

/**
 * Every command of the studio, for the palette: each verb with its keys, and why it cannot
 * apply now when it cannot (design 10, decision 13).
 *
 * @example
 * studioCommands(context).find((command) => command.id === "group")?.unavailable; // "Select two things or more to group them."
 */
export function studioCommands(context: CommandContext): Command[] {
  const commands: Command[] = [];
  const add = (command: Omit<Command, "unavailable"> & { readonly unavailable?: string | null | undefined }) => {
    const { unavailable, ...rest } = command;
    commands.push(unavailable ? { ...rest, unavailable } : rest);
  };
  const none = context.selected === 0 ? SELECT_FIRST : null;
  add({ id: "undo", label: "Undo", group: "Edit", keys: ["Mod", "Z"], unavailable: context.canUndo ? null : "Nothing to undo yet.", run: context.undo });
  add({ id: "redo", label: "Redo", group: "Edit", keys: ["Mod", "Shift", "Z"], unavailable: context.canRedo ? null : "Nothing to redo: redo follows an undo.", run: context.redo });
  add({ id: "save", label: "Save now", group: "Edit", keys: ["Mod", "S"], run: context.save });
  add({ id: "copy", label: "Copy", group: "Edit", keys: ["Mod", "C"], unavailable: none, run: () => context.clipboard("copy") });
  add({ id: "cut", label: "Cut", group: "Edit", keys: ["Mod", "X"], unavailable: none, run: () => context.clipboard("cut") });
  add({ id: "paste", label: "Paste", group: "Edit", keys: ["Mod", "V"], run: () => context.clipboard("paste") });
  add({ id: "duplicate", label: "Duplicate", group: "Edit", keys: ["Mod", "D"], unavailable: none, run: () => context.clipboard("duplicate") });
  add({ id: "delete", label: "Delete", group: "Edit", keys: ["Delete"], words: ["remove", "erase"], unavailable: none, run: context.remove });
  if (context.canvas) add({ id: "select-all", label: "Select all", group: "Edit", keys: ["Mod", "A"], run: context.canvas.selectAll });
  add({ id: "group", label: "Group", group: "Arrange", keys: ["Mod", "G"], unavailable: context.groupable ? null : "Select two things or more to group them.", run: () => context.group(false) });
  add({ id: "ungroup", label: "Ungroup", group: "Arrange", keys: ["Mod", "Shift", "G"], unavailable: context.isGroup ? null : "Select a group to ungroup it.", run: () => context.group(true) });
  add({ id: "front", label: "Bring to front", group: "Arrange", keys: ["Mod", "Shift", "]"], words: ["layer"], unavailable: none, run: () => context.layer("front") });
  add({ id: "forward", label: "Bring forward", group: "Arrange", keys: ["Mod", "]"], words: ["layer"], unavailable: none, run: () => context.layer("forward") });
  add({ id: "backward", label: "Send backward", group: "Arrange", keys: ["Mod", "["], words: ["layer"], unavailable: none, run: () => context.layer("backward") });
  add({ id: "back", label: "Send to back", group: "Arrange", keys: ["Mod", "Shift", "["], words: ["layer"], unavailable: none, run: () => context.layer("back") });
  add({ id: "lock", label: "Lock", group: "Arrange", keys: ["Mod", "Shift", "L"], words: ["pin", "freeze"], unavailable: none, run: context.lock });
  add({ id: "unlock-all", label: "Unlock all", group: "Arrange", words: ["unpin"], unavailable: context.anyLocked ? null : "Nothing of this view is locked.", run: context.unlockAll });
  add({ id: "add-lane", label: "Add a lane", group: "Arrange", words: ["swimlane", "pool", "container"], unavailable: context.container ? null : "Select a container first: draw one with the tool Frame.", run: context.addLane });
  if (context.keep) add({ id: "keep", label: "Add to library", group: "Edit", words: ["save", "reuse", "keep"], unavailable: none, run: context.keep });
  if (context.replace) add({ id: "replace", label: "Replace with an asset…", group: "Edit", words: ["change", "swap", "drawing", "icon"], unavailable: context.replaceable ? null : "Select one box to replace its drawing.", run: context.replace });
  for (const offer of context.tools) add({ id: `tool:${offer.tool}`, label: `Use the tool ${offer.label}`, group: "Tools", keys: offer.keys.slice(0, 1), run: () => context.chooseTool(offer.tool) });
  const canvas = context.canvas;
  if (canvas) {
    const zoom = canvas.zoom();
    add({ id: "zoom-in", label: "Zoom in", group: "View", keys: ["+"], words: ["magnify", "bigger", "closer"], unavailable: zoom.canIn ? null : "The zoom is at its largest, 1600%.", run: canvas.zoomIn });
    add({ id: "zoom-out", label: "Zoom out", group: "View", keys: ["-"], words: ["smaller", "farther"], unavailable: zoom.canOut ? null : "The zoom is at its smallest, 25%.", run: canvas.zoomOut });
    add({ id: "whole", label: "Zoom to the whole scene", group: "View", keys: ["Shift", "1"], words: ["fit", "reset"], run: canvas.whole });
    if (!context.outward?.modes.viewing) add({ id: "to-selection", label: "Zoom to what is selected", group: "View", keys: ["Shift", "2"], words: ["fit"], unavailable: none, run: canvas.toSelection });
    add({ id: "find", label: "Find on the canvas", group: "View", keys: ["Mod", "F"], words: ["search", "look"], run: canvas.find });
  }
  const outward = context.outward;
  if (outward) {
    add({ id: "export", label: "Export image…", group: "View", keys: OUTWARD_KEYS.export, words: ["png", "svg", "picture", "save", "download", "copy"], run: () => outward.run("export") });
    add({ id: "zen", label: outward.modes.zen ? "Show the panels" : "Hide the panels", group: "View", keys: OUTWARD_KEYS.zen, words: ["zen", "focus", "full", "screen"], run: () => outward.run("zen") });
    add({ id: "view", label: outward.modes.viewing ? "Edit again" : "View only", group: "View", keys: OUTWARD_KEYS.view, words: ["read", "present", "lock", "mode"], run: () => outward.run("view") });
  }
  const bare = Boolean(outward && (outward.modes.zen || outward.modes.viewing));
  if (!bare) for (const panel of context.panels) add({ id: `panel:${panel.name}`, label: `${panel.open ? "Hide" : "Show"} the ${panel.name}`, group: "View", words: ["panel", "toggle"], run: () => context.togglePanel(panel.name) });
  if (context.theme) {
    const choose = context.theme;
    add({ id: "theme:light", label: "Use the light theme", group: "View", words: ["appearance", "color"], run: () => choose("light") });
    add({ id: "theme:dark", label: "Use the dark theme", group: "View", words: ["appearance", "color", "night"], run: () => choose("dark") });
    add({ id: "theme:system", label: "Use the theme of the system", group: "View", words: ["appearance", "color"], run: () => choose("system") });
  }
  for (const scene of context.scenes) add({ id: `scene:${scene.id}`, label: `Go to the scene ${scene.title}`, group: "Go to", unavailable: scene.id === context.scene ? "The canvas shows this scene already." : null, run: () => context.goToScene(scene.id) });
  add({ id: "play", label: "Play the story", group: "Go to", words: ["present", "run"], unavailable: context.play ? null : "Correct the errors first: the story plays once it compiles.", run: () => context.play?.() });
  add({ id: "home", label: "Go to all documents", group: "Go to", words: ["home", "open", "list"], run: context.home });
  add({ id: "keys", label: "Show the keys", group: "Help", keys: ["?"], words: ["shortcuts", "keyboard", "help"], run: context.showKeys });
  return outward?.modes.viewing ? commands.filter((command) => !EDITING_GROUPS.has(command.group)) : commands;
}
