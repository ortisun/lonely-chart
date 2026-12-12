// The regions of the studio and the keys that move between them (design 10, decision 12): F6
// goes to the next region and Shift F6 to the one before, in the order of the page, as the
// regions of a browser's window do, skipping a folded one. A region takes the focus itself, so a screen reader names
// it, and Tab goes on inside it.
import { type RefObject, useEffect } from "react";

/**
 * The region the keys move to: the next after `current`, or the one before it, wrapping;
 * from outside every region, the first or the last.
 *
 * @example
 * nextRegion(2, 0, false); // 1
 * nextRegion(2, 0, true); // 1
 * nextRegion(2, -1, false); // 0
 */
export function nextRegion(count: number, current: number, backwards: boolean): number {
  if (count === 0) return -1;
  if (current < 0) return backwards ? count - 1 : 0;
  return (current + (backwards ? count - 1 : 1)) % count;
}

/** Move the focus between the regions with F6 and Shift F6. */
export function useRegionKeys(regions: ReadonlyArray<RefObject<HTMLElement | null>>): void {
  useEffect(() => {
    const target = document;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "F6" || event.ctrlKey || event.metaKey || event.altKey) return;
      // A folded region, such as the code, is in the page but hidden: it cannot take the focus.
      const present = regions
        .map((region) => region.current)
        .filter((region): region is HTMLElement => region !== null && region.closest("[hidden]") === null);
      const active = target.activeElement;
      const current = present.findIndex((region) => active !== null && region.contains(active));
      const next = present[nextRegion(present.length, current, event.shiftKey)];
      if (!next) return;
      event.preventDefault();
      next.focus();
    };
    target.addEventListener("keydown", onKeyDown);
    return () => target.removeEventListener("keydown", onKeyDown);
  }, [regions]);
}
