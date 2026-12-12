// The keys of a shortcut, as a person reads them on their system: "Ctrl+K" elsewhere, "⌘K" on
// a Mac. A control shows its key in its tooltip and a command shows it in a menu and in the
// palette (design 10, decisions 9 and 12).
import { createContext, useContext } from "react";

/** The system whose names of keys a person reads. */
export type Platform = "mac" | "other";

/** The system the studio runs on; the shell provides it, and it is "other" by default. */
export const PlatformContext = createContext<Platform>("other");

const MAC: Readonly<Record<string, string>> = { Mod: "⌘", Shift: "⇧", Alt: "⌥", Enter: "↩", Backspace: "⌫" };
const OTHER: Readonly<Record<string, string>> = { Mod: "Ctrl" };

/**
 * The keys of a shortcut as one label. `Mod` is the key of commands, Cmd on a Mac and Ctrl
 * elsewhere.
 *
 * @example
 * keyLabel(["Mod", "K"], "other"); // "Ctrl+K"
 * keyLabel(["Mod", "Shift", "Z"], "mac"); // "⌘⇧Z"
 */
export function keyLabel(keys: readonly string[], platform: Platform): string {
  const names = platform === "mac" ? MAC : OTHER;
  return keys.map((key) => names[key] ?? key).join(platform === "mac" ? "" : "+");
}

/** The keys of a shortcut, in the names of the person's system. */
export function Keys({ keys }: { readonly keys: readonly string[] }) {
  const platform = useContext(PlatformContext);
  return <kbd className="ds-keys">{keyLabel(keys, platform)}</kbd>;
}
