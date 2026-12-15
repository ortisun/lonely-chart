// The ways the studio steps out of editing (design 13): Export image, a mode without panels,
// and a mode to only view, each with the key Excalidraw gives it. A pure reading of a key, so
// the shell, the canvas and the keys dialog agree.

/** What a key of design 13 asks: the dialog Export image, the panels hidden or shown, or the mode to only view. */
export type Outward = "export" | "zen" | "view";

/** The keys of each, in the names of `keyLabel`. */
export const OUTWARD_KEYS: Readonly<Record<Outward, readonly string[]>> = {
  export: ["Mod", "Shift", "E"],
  zen: ["Alt", "Z"],
  view: ["Alt", "R"],
};

/** The modes of the studio: the panels hidden, and only viewing. Both may hold at once. */
export interface Modes {
  /** The panels hidden: the top bar, the code, the inspector, the storyboard, the layers and the style panel. */
  readonly zen: boolean;
  /** Only viewing: the canvas moves and zooms, and nothing edits. */
  readonly viewing: boolean;
}

/** Editing, with every panel. */
export const EDITING_MODES: Modes = { zen: false, viewing: false };

/**
 * What a key asks of design 13, read by its physical key, since Alt with a letter types
 * another character on a Mac; null for any other key, and for a key typed into a field, whose
 * text it is.
 *
 * @example
 * outwardOfKey({ code: "KeyR", altKey: true, ctrlKey: false, metaKey: false, shiftKey: false }); // "view"
 */
export function outwardOfKey(event: Pick<KeyboardEvent, "code" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"> & { readonly target?: EventTarget | null }): Outward | null {
  const target = event.target as Element | null | undefined;
  if (target && typeof target.closest === "function" && target.closest("input, textarea, select, [contenteditable='true'], .cm-editor")) return null;
  const mod = event.ctrlKey || event.metaKey;
  if (mod && event.shiftKey && !event.altKey && event.code === "KeyE") return "export";
  if (event.altKey && !mod && !event.shiftKey && event.code === "KeyZ") return "zen";
  if (event.altKey && !mod && !event.shiftKey && event.code === "KeyR") return "view";
  return null;
}

/**
 * The modes after `outward` is asked: Alt Z and Alt R each turn their mode on or off; Export
 * image changes neither.
 *
 * @example
 * toggled({ zen: false, viewing: false }, "view"); // { zen: false, viewing: true }
 */
export function toggled(modes: Modes, outward: Outward): Modes {
  if (outward === "zen") return { ...modes, zen: !modes.zen };
  if (outward === "view") return { ...modes, viewing: !modes.viewing };
  return modes;
}

/**
 * What the status line says after a mode changes, with the way back.
 *
 * @example
 * modeWords({ zen: false, viewing: true }, "view"); // "View only: the canvas moves and zooms, and nothing edits. Alt R edits again."
 */
export function modeWords(modes: Modes, changed: "zen" | "view"): string {
  if (changed === "view") return modes.viewing ? "View only: the canvas moves and zooms, and nothing edits. Alt R edits again." : "Editing again.";
  return modes.zen ? "The panels are hidden. Alt Z shows them." : "The panels are shown.";
}
