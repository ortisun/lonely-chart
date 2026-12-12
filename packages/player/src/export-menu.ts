// The menu "Export frame" of the player: a menu button of the WAI-ARIA Authoring Practices,
// with one item for each format, and a status line that says what was made (design 22). It
// keeps its keys: while the menu is open, the arrows, Home, End, Escape, Enter and Space move
// in it and never reach the keys of the player.

/** A format the frame on screen exports to. */
export type ExportFormat = "svg" | "png" | "pdf";

/** The items of the menu, in their order, with the words that say what each one makes. */
export const EXPORT_ITEMS: ReadonlyArray<{ readonly format: ExportFormat; readonly label: string }> = [
  { format: "svg", label: "SVG, vector" },
  { format: "png", label: "PNG, image" },
  { format: "pdf", label: "PDF, light, for printing" },
];

/** The parts of the menu that the player places and reads. */
export interface ExportMenu {
  /** The button, the menu and the status line, together. */
  readonly root: HTMLElement;
  readonly button: HTMLButtonElement;
  readonly menu: HTMLElement;
  /** A line of `role="status"`, which a screen reader reads when its words change. */
  readonly status: HTMLElement;
  /** Remove the listeners the menu added to the page. */
  dispose(): void;
}

/**
 * Make the menu. `open` runs as the menu opens, before the first item has the focus; `choose`
 * runs with the format of the item chosen, after the menu closed and the focus came back to
 * the button.
 *
 * @example
 * const menu = exportMenu(document, { open: () => player.pause(), choose: (format) => save(format) });
 * header.append(menu.root);
 */
export function exportMenu(document: Document, actions: { open(): void; choose(format: ExportFormat): void }): ExportMenu {
  const root = document.createElement("div");
  root.className = "lc-export";
  const button = document.createElement("button");
  button.type = "button";
  button.id = "lc-export-button";
  button.textContent = "Export frame";
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "lc-export-menu");
  const menu = document.createElement("ul");
  menu.id = "lc-export-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-labelledby", "lc-export-button");
  menu.hidden = true;
  const items = EXPORT_ITEMS.map(({ format, label }) => {
    const item = document.createElement("li");
    item.setAttribute("role", "menuitem");
    item.tabIndex = -1;
    item.dataset["format"] = format;
    item.textContent = label;
    menu.append(item);
    return item;
  });
  const status = document.createElement("p");
  status.className = "lc-export-status";
  status.setAttribute("role", "status");
  root.append(button, menu, status);

  const isOpen = (): boolean => !menu.hidden;
  const focusItem = (at: number): void => {
    const count = items.length;
    (items[((at % count) + count) % count] as HTMLElement).focus();
  };
  const open = (at: number): void => {
    if (!isOpen()) {
      actions.open();
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
    }
    focusItem(at);
  };
  const close = (returnFocus: boolean): void => {
    if (!isOpen()) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus();
  };
  const choose = (item: Element | null): void => {
    const format = (item as HTMLElement | null)?.dataset["format"] as ExportFormat | undefined;
    if (!format) return;
    close(true);
    actions.choose(format);
  };

  const removers: Array<() => void> = [];
  const on = <K extends keyof HTMLElementEventMap>(target: HTMLElement | Document, type: K, handler: (event: HTMLElementEventMap[K]) => void): void => {
    target.addEventListener(type, handler as EventListener);
    removers.push(() => target.removeEventListener(type, handler as EventListener));
  };
  on(button, "click", () => (isOpen() ? close(true) : open(0)));
  on(button, "keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      open(event.key === "ArrowDown" ? 0 : items.length - 1);
    }
  });
  on(menu, "keydown", (event) => {
    const at = items.indexOf(document.activeElement as HTMLLIElement);
    const moves: Record<string, () => void> = {
      ArrowDown: () => focusItem(at + 1),
      ArrowUp: () => focusItem(at - 1),
      Home: () => focusItem(0),
      End: () => focusItem(items.length - 1),
      Escape: () => close(true),
      Enter: () => choose(document.activeElement),
      " ": () => choose(document.activeElement),
      // Tab leaves the menu and goes on from the button, as the pattern asks.
      Tab: () => close(false),
    };
    // No key pressed in the menu reaches the player, even one the menu does not use.
    event.stopPropagation();
    const move = moves[event.key];
    if (!move) return;
    if (event.key !== "Tab") event.preventDefault();
    move();
  });
  on(menu, "click", (event) => choose((event.target as Element).closest("[role=menuitem]")));
  // A click anywhere else closes the menu and leaves the focus where the click put it.
  on(document, "pointerdown", (event) => {
    if (isOpen() && !root.contains(event.target as Node)) close(false);
  });

  return {
    root,
    button,
    menu,
    status,
    dispose(): void {
      for (const remove of removers) remove();
    },
  };
}

/**
 * The name of the file of an exported frame: the document's title in lowercase words joined
 * by hyphens, the scene, and what makes this frame differ from the scene's end.
 *
 * @example
 * exportName({ title: "OSI Model", scene: "transport", atEnd: true, exploring: null, dark: false, format: "png" });
 * // "osi-model-transport.png"
 */
export function exportName(parts: {
  readonly title: string;
  readonly scene: string;
  readonly atEnd: boolean;
  readonly timeMs?: number;
  readonly exploring: string | null;
  readonly dark: boolean;
  readonly format: ExportFormat;
}): string {
  const words = [slug(parts.title) || "story", slug(parts.scene)];
  if (!parts.atEnd) words.push(`at-${((parts.timeMs ?? 0) / 1000).toFixed(1).replace(".", "-")}s`);
  if (parts.exploring !== null) words.push("exploring", slug(parts.exploring));
  if (parts.dark && parts.format !== "pdf") words.push("dark");
  return `${words.filter((word) => word !== "").join("-")}.${parts.format}`;
}

/** The most characters of a slug: a long title is cut after its last whole word that fits. */
const SLUG_LENGTH = 60;

/** Lowercase ASCII letters and digits, with a hyphen between words. */
function slug(text: string): string {
  const words = text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (words.length <= SLUG_LENGTH) return words;
  const cut = words.slice(0, SLUG_LENGTH + 1);
  const end = cut.lastIndexOf("-");
  return end > 0 ? cut.slice(0, end) : words.slice(0, SLUG_LENGTH);
}

/**
 * Hand a file to the browser to save, by a link with `download` that is clicked and removed.
 * The page cannot know whether or where the browser saves it.
 */
export function saveFile(document: Document, blob: Blob, name: string): void {
  const address = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // The browser has read the address when the click returns; it is freed a moment later so a
  // slow browser still finds it.
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
}
