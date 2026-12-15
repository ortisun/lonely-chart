// The panel of Find on the canvas (the brief of 2026-12-13, wave 5): Ctrl F or Cmd F opens it
// at the upper right of the canvas, as Excalidraw opens its find. The field keeps the focus;
// Enter goes to the next thing found and Shift Enter to the one before, each selected and
// brought into view; Escape closes the panel and gives the focus back to the canvas.
import { Field, IconButton } from "@lonely-chart/design-system";
import { ChevronDown, ChevronUp, X } from "lucide-react";

import { type FoundThing, foundWords } from "./find.ts";

/** How many things found the panel lists; the others are reached with Enter. */
export const FIND_LISTED = 8;

/** What the panel takes. */
export interface FindPanelProps {
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly found: readonly FoundThing[];
  /** The place of the thing gone to among those found; -1 before the first. */
  readonly current: number;
  /** Go to the next thing found, or the one before with `back`. */
  readonly onNext: (back: boolean) => void;
  /** Go to the thing found at this place. */
  readonly onGo: (at: number) => void;
  readonly onClose: () => void;
}

/**
 * The panel of Find on the canvas.
 *
 * @example
 * <FindPanel query="trans" onQueryChange={setQuery} found={found} current={0} onNext={next} onGo={go} onClose={close} />
 */
export function FindPanel({ query, onQueryChange, found, current, onNext, onGo, onClose }: FindPanelProps) {
  const words = query.trim() ? foundWords(found.length, current) : "Type the words of a box or a connector.";
  return (
    <section
      className="studio-find"
      aria-label="Find on the canvas"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        } else if (event.key === "Enter" && found.length > 0) {
          event.preventDefault();
          onNext(event.shiftKey);
        }
      }}
    >
      <div className="studio-find-row">
        <Field label="Find on the canvas" value={query} onChange={onQueryChange} autoFocus aria-describedby="studio-find-count" />
        <IconButton label="Previous" icon={ChevronUp} keys={["Shift", "Enter"]} isDisabled={found.length === 0} onPress={() => onNext(true)} />
        <IconButton label="Next" icon={ChevronDown} keys={["Enter"]} isDisabled={found.length === 0} onPress={() => onNext(false)} />
        <IconButton label="Close" icon={X} keys={["Escape"]} onPress={onClose} />
      </div>
      <p id="studio-find-count" className="studio-find-count" aria-live="polite">
        {words}
      </p>
      {found.length > 0 ? (
        <ol className="studio-find-list">
          {found.slice(0, FIND_LISTED).map((thing, at) => (
            <li key={thing.key}>
              <button type="button" className="studio-find-item" aria-current={at === current ? "true" : undefined} onClick={() => onGo(at)}>
                {thing.text.slice(0, thing.at)}
                <mark>{thing.text.slice(thing.at, thing.at + query.trim().length)}</mark>
                {thing.text.slice(thing.at + query.trim().length)}
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
