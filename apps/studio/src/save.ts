// The autosave of the studio (design 10, decision 7): the text is written through `serve` 1
// second after the last edit, even when it does not parse. A change on disk is taken in only
// while nothing is unsaved; when both the file and the studio changed, nothing is written until
// the person chooses whose text to keep.

/** How long after the last edit the studio writes, in milliseconds. */
export const SAVE_DELAY_MS = 1000;

/** What a write gives, as `saveDocument` answers it. */
export type SaveResult =
  | { readonly kind: "saved"; readonly digest: string }
  | { readonly kind: "conflict"; readonly digest: string; readonly message: string }
  | { readonly kind: "failed"; readonly message: string };

/** The text and digest a read of the file gave. */
export interface DiskText {
  readonly text: string;
  readonly digest: string;
}

/** Where the saving stands, as the top bar says it. */
export type SaveState =
  | { readonly kind: "saved" }
  /** An edit waits for its write, within the second after it. */
  | { readonly kind: "pending" }
  | { readonly kind: "saving" }
  | { readonly kind: "failed"; readonly message: string }
  /**
   * The file changed on disk while the studio had unsaved text. `disk` is the file's text
   * when a read gave it, or null when a refused write found out.
   */
  | { readonly kind: "conflict"; readonly disk: DiskText | null; readonly message: string };

/** What the saver needs: a write, and the text and digest the document was read with. */
export interface SaverOptions {
  readonly save: (text: string, digest: string) => Promise<SaveResult>;
  readonly text: string;
  readonly digest: string;
  readonly delayMs?: number;
}

/** The autosave of one document. */
export interface Saver {
  getState(): SaveState;
  subscribe(listener: () => void): () => void;
  /** The text of the document changed in the studio, from any origin. */
  edited(text: string): void;
  /** Write now, as Ctrl or Cmd S and Retry do. */
  saveNow(): Promise<void>;
  /**
   * A read of the file: "same" when it is what the studio last read or wrote, "take" when the
   * studio has nothing unsaved and should take the file's text in, "keep" when both changed,
   * which is now a conflict, and "later" while a write is on its way, whose answer the read
   * may already show: read again after it.
   */
  disk(read: DiskText): "same" | "take" | "keep" | "later";
  /** Resolve a conflict by writing the studio's text over the file. */
  keepMine(): Promise<void>;
  /** Resolve a conflict by taking the file's text, which it gives; the studio then takes it in. */
  takeFile(): string | null;
  /** True when the text is the one on disk. */
  clean(): boolean;
}

const CONFLICT = "The file changed on disk since the studio read it.";

/**
 * Create the autosave of a document read with `text` and `digest`.
 *
 * @example
 * const saver = createSaver({ save: (text, digest) => saveDocument(fetch, root, path, text, digest), text, digest });
 * editor.subscribe(() => saver.edited(editor.getState().source));
 */
export function createSaver(options: SaverOptions): Saver {
  const delay = options.delayMs ?? SAVE_DELAY_MS;
  let saved = options.text;
  let digest = options.digest;
  let current = options.text;
  let state: SaveState = { kind: "saved" };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const set = (next: SaveState) => {
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    for (const listener of listeners) listener();
  };
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const schedule = () => {
    cancel();
    timer = setTimeout(() => void write(), delay);
  };

  async function write(): Promise<void> {
    cancel();
    if (running) {
      await running;
      if (current !== saved && state.kind !== "conflict") return write();
      return;
    }
    if (current === saved) {
      set({ kind: "saved" });
      return;
    }
    const sent = current;
    set({ kind: "saving" });
    running = (async () => {
      const result = await options.save(sent, digest);
      if (result.kind === "saved") {
        saved = sent;
        digest = result.digest;
        if (current === saved) set({ kind: "saved" });
        else {
          set({ kind: "pending" });
          schedule();
        }
      } else if (result.kind === "conflict") {
        digest = result.digest;
        set({ kind: "conflict", disk: null, message: CONFLICT });
      } else set({ kind: "failed", message: result.message });
    })();
    try {
      await running;
    } finally {
      running = null;
    }
  }

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    edited: (text) => {
      current = text;
      if (state.kind === "conflict" || state.kind === "saving") return;
      if (text === saved) {
        cancel();
        set({ kind: "saved" });
      } else {
        set({ kind: "pending" });
        schedule();
      }
    },
    saveNow: () => (state.kind === "conflict" ? Promise.resolve() : write()),
    disk: (read) => {
      // A refused write learned only the file's digest; the next read gives its text.
      if (state.kind === "conflict" && !state.disk && read.digest === digest) {
        set({ kind: "conflict", disk: read, message: CONFLICT });
        return "keep";
      }
      if (read.digest === digest) return "same";
      if (running) return "later";
      if (current === saved) {
        saved = read.text;
        current = read.text;
        digest = read.digest;
        return "take";
      }
      cancel();
      set({ kind: "conflict", disk: read, message: CONFLICT });
      return "keep";
    },
    keepMine: () => {
      if (state.kind !== "conflict") return Promise.resolve();
      if (state.disk) digest = state.disk.digest;
      set({ kind: "pending" });
      return write();
    },
    takeFile: () => {
      if (state.kind !== "conflict" || !state.disk) return null;
      const { text } = state.disk;
      saved = text;
      digest = state.disk.digest;
      set({ kind: "pending" });
      return text;
    },
    clean: () => current === saved,
  };
}
