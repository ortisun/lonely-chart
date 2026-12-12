// The divider between two regions of the studio, a window splitter of the WAI-ARIA Authoring
// Practices: the arrows resize the region it controls, Shift with an arrow by four steps,
// Home and End to its smallest and largest size, Enter folds and unfolds it, and a drag of
// the pointer resizes it (design 10, decision 11). React Aria has no splitter, so this one is
// written here.
import { type KeyboardEvent, type PointerEvent, useRef } from "react";

/** Which way the divider runs: a vertical one stands between regions side by side. */
export type SplitterOrientation = "vertical" | "horizontal";

/** What a splitter takes. */
export interface SplitterProps {
  /** What it resizes, as "Resize the inspector". */
  readonly label: string;
  readonly orientation: SplitterOrientation;
  /** Whether the region it resizes comes before it (`start`) or after it (`end`). */
  readonly pane: "start" | "end";
  /** The size of that region, in pixels. */
  readonly value: number;
  readonly min: number;
  readonly max: number;
  /** The pixels of one press of an arrow; 8 by default. */
  readonly step?: number;
  readonly folded?: boolean;
  /** The identifier of the region it resizes. */
  readonly controls?: string;
  readonly onChange: (value: number) => void;
  readonly onFoldChange?: (folded: boolean) => void;
}

/** The size a key gives, or null when the key does nothing to the size. */
export function sizeAfterKey(key: string, shift: boolean, props: Pick<SplitterProps, "orientation" | "pane" | "value" | "min" | "max" | "step">): number | null {
  const step = (props.step ?? 8) * (shift ? 4 : 1);
  const [before, after] = props.orientation === "vertical" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  // Moving the divider toward the end grows the region before it and shrinks the one after.
  const toward = key === after ? 1 : key === before ? -1 : 0;
  const clamp = (size: number) => Math.min(props.max, Math.max(props.min, size));
  if (toward !== 0) return clamp(props.value + toward * step * (props.pane === "start" ? 1 : -1));
  if (key === "Home") return props.min;
  if (key === "End") return props.max;
  return null;
}

/**
 * A splitter.
 *
 * @example
 * <Splitter label="Resize the inspector" orientation="vertical" pane="end" value={288} min={240} max={400} onChange={setWidth} />
 */
export function Splitter(props: SplitterProps) {
  const { label, orientation, value, min, max, folded = false, controls, onChange, onFoldChange } = props;
  const drag = useRef<{ start: number; value: number } | null>(null);
  const along = (event: PointerEvent) => (orientation === "vertical" ? event.clientX : event.clientY);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onFoldChange?.(!folded);
      return;
    }
    const size = sizeAfterKey(event.key, event.shiftKey, props);
    if (size === null) return;
    event.preventDefault();
    if (folded) onFoldChange?.(false);
    onChange(size);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { start: along(event), value };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const moved = (along(event) - drag.current.start) * (props.pane === "start" ? 1 : -1);
    onChange(Math.min(max, Math.max(min, Math.round(drag.current.value + moved))));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      className="ds-splitter"
      aria-label={label}
      aria-orientation={orientation}
      aria-valuenow={folded ? min : value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={folded ? "Folded" : `${value} pixels`}
      {...(controls ? { "aria-controls": controls } : {})}
      data-orientation={orientation}
      data-folded={folded || undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    />
  );
}
