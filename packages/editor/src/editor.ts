// The core of the studio's editor (design 10, decision 3): the text kept as a mirror of the
// compiler's session, the last plan that compiled kept with its patches, the diagnostics, the
// selection by path, and one history for every edit, whatever made it (contract 2). It knows
// nothing of React, of the canvas or of CodeMirror, so it is tested without a browser.
import type { ApplyAnswer, AssetImports, AssetSets, Described, Located, OfferedDrawing, Operation, PathAt, Plan, Reported, TransactionInput } from "@lonely-chart/contracts";
import { applyPatch } from "@lonely-chart/visual-runtime";

/** What made an edit: a surface of the studio, or a change of the file on disk. */
export type Origin = "canvas" | "code" | "inspector" | "storyboard" | "disk";

/** A replacement of text, in units of UTF-16, as a JavaScript string counts. */
export interface Splice {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** The drawings of some assets of one set, by identifier, as `@lonely-chart/compiler` gives them. */
export interface AssetDrawings {
  readonly drawings: Readonly<Record<string, OfferedDrawing>>;
}

/**
 * The compiler as the editor uses it: a session that keeps one document open
 * (`@lonely-chart/compiler`, or the same calls through a worker). Each call answers later.
 */
export interface CompilerSession {
  open(
    source: string,
    files?: readonly string[],
    texts?: Readonly<Record<string, string>>,
  ): Promise<{ readonly diagnostics: readonly Reported[]; readonly plan: Plan | null }>;
  apply(transaction: TransactionInput): Promise<ApplyAnswer>;
  locate(path: string): Promise<Located>;
  pathAt(index: number): Promise<PathAt>;
  describe(path: string): Promise<Described>;
  /** Every official asset set, and what the open document imports of them. */
  assetSets(): Promise<AssetSets>;
  /** The sets without the paths of their drawings, as `@lonely-chart/compiler` gives them. */
  assetCatalog(): Promise<AssetSets>;
  /** The drawings of some assets of one set, by identifier. */
  assetDrawings(name: string, ids: readonly string[]): Promise<AssetDrawings>;
  /** What the open document imports of each set, without the assets. */
  assetImports(): Promise<AssetImports>;
}

/** One entry of the history (contract 2). Undo applies `inverse`; what it returns is the redo. */
export interface HistoryEntry {
  readonly inverse: readonly Operation[];
  readonly selectionBefore: readonly string[];
  readonly selectionAfter: readonly string[];
  readonly origin: Origin;
}

/** What the editor holds, as one value that changes only when something in it changes. */
export interface EditorState {
  /** The text of the document, equal to the session's. */
  readonly source: string;
  /** The last plan that compiled, kept while the text has an error. */
  readonly plan: Plan | null;
  /** The diagnostics of the text as it is now. */
  readonly diagnostics: readonly Reported[];
  /** False while the text has an error of the parse: the canvas then shows the last plan, read only. */
  readonly parses: boolean;
  /** The paths of what is selected, such as `views/cluster/appearances/web-1`. */
  readonly selection: readonly string[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

/** What became of an edit. */
export type Outcome =
  | { readonly applied: true; readonly splices: readonly Splice[] }
  | { readonly applied: false; readonly message: string };

/** How an edit enters the history. */
export interface EditOptions {
  readonly origin: Origin;
  /**
   * Edits of one gesture share a group and become one entry, such as the transactions of one
   * drag: `drag:<object>:<gesture>`. Typing is grouped by the editor itself.
   */
  readonly group?: string;
  /** The selection after the edit; the selection before it when absent. */
  readonly selectionAfter?: readonly string[];
  /**
   * Refuse the edit when it gives the document an error it did not have, such as a reference
   * to something it removes: the session undoes it at once, nothing is told or kept, and the
   * outcome carries the compiler's message of the first new error. For a surface that must
   * never leave the document broken, such as a delete on the canvas.
   */
  readonly keepValid?: boolean;
}

/** The editor's core. */
export interface Editor {
  /**
   * Open a document, in place of the one before, with an empty history. `files` are the paths
   * of its folder and `texts` the texts of the files it reads, such as the Mermaid file of a
   * view, by path; every later edit compiles with the same files and texts.
   */
  open(source: string, files?: readonly string[], texts?: Readonly<Record<string, string>>): Promise<void>;
  /** Apply operations from the canvas, the inspector or the storyboard. */
  edit(operations: readonly Operation[], options: EditOptions): Promise<Outcome>;
  /**
   * Apply what was typed in the code editor, accepted even when the text no longer parses.
   * Each splice applies to the text the one before it left. Typing with pauses shorter than
   * the typing window is one entry of the history.
   */
  type(splices: readonly Splice[]): Promise<Outcome>;
  /** Take in the text the file has on disk, as one entry of the history. */
  takeFromDisk(text: string): Promise<Outcome>;
  undo(): Promise<Outcome | null>;
  redo(): Promise<Outcome | null>;
  /** Select paths, as a click on the canvas or the cursor in the code does. */
  select(paths: readonly string[]): void;
  /** Where a path is written, as the session answers it. */
  locate(path: string): Promise<Located>;
  /** The path that holds a place of the text, as the session answers it. */
  pathAt(index: number): Promise<PathAt>;
  /** What the part at a path may hold, its keys and their values, as the session answers it. */
  describe(path: string): Promise<Described>;
  /** The asset sets the drawer offers, with what the document imports, as the session answers it. */
  assetSets(): Promise<AssetSets>;
  /** The sets without the paths of their drawings, as the session answers it: what a drawer lists. */
  assetCatalog(): Promise<AssetSets>;
  /** The drawings of the assets `ids` of the set `name`, as the session answers it. */
  assetDrawings(name: string, ids: readonly string[]): Promise<AssetDrawings>;
  /** What the document imports of each set, as the session answers it: a few hundred bytes. */
  assetImports(): Promise<AssetImports>;
  /** The state, the same object until something changes: fit for `useSyncExternalStore`. */
  getState(): EditorState;
  /** Be called after every change of the state. Gives the function that stops it. */
  subscribe(listener: () => void): () => void;
  /**
   * Be given the splices of every change of the text with its origin, so that a code editor
   * replays those it did not make itself. Gives the function that stops it.
   */
  onSplices(listener: (splices: readonly Splice[], origin: Origin) => void): () => void;
}

/** The first error of `after` that `before` does not have, by its code and its message; null when there is none. */
function newError(before: readonly Reported[], after: readonly Reported[]): Reported | null {
  const known = new Map<string, number>();
  for (const each of before) {
    if (each.severity !== "error") continue;
    const name = `${each.code} ${each.message}`;
    known.set(name, (known.get(name) ?? 0) + 1);
  }
  for (const each of after) {
    if (each.severity !== "error") continue;
    const name = `${each.code} ${each.message}`;
    const left = known.get(name) ?? 0;
    if (left === 0) return each;
    known.set(name, left - 1);
  }
  return null;
}

/** The pause, in milliseconds, under which typing joins the entry before it. */
export const TYPING_WINDOW = 500;

const TYPING = "typing";

interface Entry extends HistoryEntry {
  readonly group: string | undefined;
  readonly time: number;
}

/**
 * Create the editor's core over a session of the compiler.
 *
 * @example
 * const editor = createEditor(session);
 * await editor.open(source);
 * await editor.edit([{ op: "set", path: "document/title", value: { text: "Layers" } }], { origin: "inspector" });
 * await editor.undo(); // the text is the source again, byte for byte
 */
export function createEditor(session: CompilerSession, options: { readonly now?: () => number } = {}): Editor {
  const now = options.now ?? (() => performance.now());
  const undoStack: Entry[] = [];
  const redoStack: Entry[] = [];
  const listeners = new Set<() => void>();
  const spliceListeners = new Set<(splices: readonly Splice[], origin: Origin) => void>();
  let state: EditorState = {
    source: "",
    plan: null,
    diagnostics: [],
    parses: true,
    selection: [],
    canUndo: false,
    canRedo: false,
  };
  // The entry that the next edit of the same group may join; none after an undo or a redo.
  let open: Entry | null = null;
  // Every call to the session runs after the one before has answered, in the order made.
  let queue: Promise<unknown> = Promise.resolve();

  function serially<T>(work: () => Promise<T>): Promise<T> {
    const run = queue.then(work);
    queue = run.catch(() => undefined);
    return run;
  }

  function update(change: Partial<EditorState>): void {
    state = { ...state, ...change, canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 };
    for (const listener of listeners) listener();
  }

  /** Take in what an applied transaction did: the text, the plan, the diagnostics. */
  function absorb(applied: NonNullable<ApplyAnswer["applied"]>, origin: Origin): Splice[] {
    let source = state.source;
    const splices: Splice[] = [];
    for (const operation of applied.splices) {
      if (operation.op !== "splice") continue;
      source = source.slice(0, operation.start) + operation.text + source.slice(operation.end);
      splices.push({ start: operation.start, end: operation.end, text: operation.text });
    }
    const patch = applied.patch;
    const plan = patch === null || patch.length === 0 ? state.plan : applyPatch(state.plan, patch);
    if (splices.length > 0) for (const listener of spliceListeners) listener(splices, origin);
    update({ source, plan, diagnostics: applied.diagnostics, parses: parses(applied.diagnostics) });
    return splices;
  }

  async function commit(
    operations: readonly Operation[],
    how: EditOptions & { readonly acceptUnparsed: boolean },
  ): Promise<Outcome> {
    if (operations.length === 0) return { applied: true, splices: [] };
    const answer = await session.apply({ operations: [...operations], acceptUnparsed: how.acceptUnparsed });
    if (!answer.applied) return { applied: false, message: answer.refused?.message ?? "The edit was refused." };
    const inverse = answer.applied.inverse.operations;
    if (how.keepValid) {
      const added = newError(state.diagnostics, answer.applied.diagnostics);
      if (added) {
        await session.apply({ operations: [...inverse], acceptUnparsed: true });
        return { applied: false, message: added.message };
      }
    }
    const selectionBefore = state.selection;
    const selectionAfter = how.selectionAfter ?? selectionBefore;
    const splices = absorb(answer.applied, how.origin);
    if (inverse.length > 0) {
      const time = now();
      const top = undoStack.at(-1);
      const joins =
        open !== null &&
        top === open &&
        how.group !== undefined &&
        open.group === how.group &&
        open.origin === how.origin &&
        (how.group !== TYPING || time - open.time <= TYPING_WINDOW);
      const entry: Entry =
        joins && top
          ? { ...top, inverse: [...inverse, ...top.inverse], selectionAfter, time }
          : { inverse, selectionBefore, selectionAfter, origin: how.origin, group: how.group, time };
      if (joins) undoStack[undoStack.length - 1] = entry;
      else undoStack.push(entry);
      open = entry;
      redoStack.length = 0;
    }
    update({ selection: selectionAfter });
    return { applied: true, splices };
  }

  /** Undo or redo: apply the entry's inverse, and keep what it returns on the other stack. */
  async function travel(from: Entry[], to: Entry[], select: (entry: Entry) => readonly string[]): Promise<Outcome | null> {
    const entry = from.pop();
    if (!entry) return null;
    open = null;
    const answer = await session.apply({ operations: [...entry.inverse], acceptUnparsed: true });
    if (!answer.applied) {
      from.push(entry);
      update({});
      return { applied: false, message: answer.refused?.message ?? "The history could not be applied." };
    }
    to.push({ ...entry, inverse: answer.applied.inverse.operations, group: undefined });
    const splices = absorb(answer.applied, entry.origin);
    update({ selection: select(entry) });
    return { applied: true, splices };
  }

  return {
    open: (source, files, texts) =>
      serially(async () => {
        const opened = await session.open(source, files, texts);
        undoStack.length = 0;
        redoStack.length = 0;
        open = null;
        update({
          source,
          plan: opened.plan,
          diagnostics: opened.diagnostics,
          parses: parses(opened.diagnostics),
          selection: [],
        });
      }),
    edit: (operations, how) => serially(() => commit(operations, { ...how, acceptUnparsed: false })),
    type: (splices) =>
      serially(() =>
        commit(
          splices.map((splice) => ({ op: "splice", start: splice.start, end: splice.end, text: splice.text })),
          { origin: "code", group: TYPING, acceptUnparsed: true },
        ),
      ),
    takeFromDisk: (text) =>
      serially(() => {
        const splice = difference(state.source, text);
        return commit(splice ? [{ op: "splice", ...splice }] : [], { origin: "disk", acceptUnparsed: true });
      }),
    undo: () => serially(() => travel(undoStack, redoStack, (entry) => entry.selectionBefore)),
    redo: () => serially(() => travel(redoStack, undoStack, (entry) => entry.selectionAfter)),
    select: (paths) => update({ selection: [...paths] }),
    locate: (path) => serially(() => session.locate(path)),
    pathAt: (index) => serially(() => session.pathAt(index)),
    describe: (path) => serially(() => session.describe(path)),
    assetSets: () => serially(() => session.assetSets()),
    assetCatalog: () => serially(() => session.assetCatalog()),
    assetDrawings: (name, ids) => serially(() => session.assetDrawings(name, ids)),
    assetImports: () => serially(() => session.assetImports()),
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onSplices: (listener) => {
      spliceListeners.add(listener);
      return () => spliceListeners.delete(listener);
    },
  };
}

/** True when no diagnostic is an error of the parse, whose codes start with `LCL-P`. */
function parses(diagnostics: readonly Reported[]): boolean {
  return !diagnostics.some((diagnostic) => diagnostic.severity === "error" && diagnostic.code.startsWith("LCL-P"));
}

/**
 * The one splice that turns `before` into `after`: what lies between their common start and
 * their common end. Never cuts a pair of surrogates. `null` when they are equal.
 *
 * @example
 * difference("title: Old\n", "title: New\n"); // { start: 7, end: 10, text: "New" }
 */
export function difference(before: string, after: string): Splice | null {
  if (before === after) return null;
  let start = 0;
  const shorter = Math.min(before.length, after.length);
  while (start < shorter && before.charCodeAt(start) === after.charCodeAt(start)) start += 1;
  if (start > 0 && isLowSurrogate(before.charCodeAt(start))) start -= 1;
  let endBefore = before.length;
  let endAfter = after.length;
  while (endBefore > start && endAfter > start && before.charCodeAt(endBefore - 1) === after.charCodeAt(endAfter - 1)) {
    endBefore -= 1;
    endAfter -= 1;
  }
  if (endBefore < before.length && isLowSurrogate(before.charCodeAt(endBefore))) {
    endBefore += 1;
    endAfter += 1;
  }
  return { start, end: endBefore, text: after.slice(start, endAfter) };
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}
