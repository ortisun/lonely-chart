// The panel of the layers (design 11, decision 5): every part of the view on screen, the one
// drawn on top first, each container followed by what it holds, one step in, as the layers of
// draw.io and Figma list a drawing. A row selects its part; its eye hides the part on the canvas
// while the author works, which nothing writes; its lock writes `locked`. It floats over the
// right of the canvas, under the top bar, and Escape or Close gives the focus back to the canvas.
import { IconButton, ToolButton } from "@lonely-chart/design-system";
import { Eye, EyeOff, Frame, Group, Lock, LockOpen, Minus, Spline, Square, Type, X } from "lucide-react";

import type { LayerRow } from "./structure.ts";

/** The icon of each kind of row. */
const KIND_ICONS = { container: Frame, group: Group, connector: Spline, text: Type, line: Minus, box: Square } as const;

/** What the panel of the layers takes. */
export interface LayersPanelProps {
  /** The rows of the view on screen, from {@link layersOf}. */
  readonly rows: readonly LayerRow[];
  /** The keys selected on the canvas. */
  readonly selected: ReadonlySet<string>;
  /** The keys the eye hides on the canvas. */
  readonly hidden: ReadonlySet<string>;
  /** Select the part of a row; with `additive`, besides what is selected. */
  readonly onPick: (key: string, additive: boolean) => void;
  /** Hide a part on the canvas, or show it again. */
  readonly onHide: (key: string, hide: boolean) => void;
  /** Lock a part, or unlock it. */
  readonly onLock: (key: string, lock: boolean) => void;
  readonly onClose: () => void;
}

/**
 * The panel of the layers.
 *
 * @example
 * <LayersPanel rows={layersOf(plan, "process")} selected={new Set()} hidden={new Set()} onPick={pick} onHide={hide} onLock={lock} onClose={close} />
 */
export function LayersPanel({ rows, selected, hidden, onPick, onHide, onLock, onClose }: LayersPanelProps) {
  return (
    <section
      className="studio-layers"
      aria-label="Layers"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
    >
      <header className="studio-layers-head">
        <h2 className="studio-layers-title">Layers</h2>
        <IconButton label="Close the layers" icon={X} onPress={onClose} />
      </header>
      {rows.length === 0 ? (
        <p className="studio-layers-empty">This view has nothing drawn yet.</p>
      ) : (
        <ul className="studio-layers-list">
          {rows.map((row) => {
            const Kind = KIND_ICONS[row.kind];
            const isHidden = hidden.has(row.key);
            return (
              <li key={row.key} className="studio-layers-row" data-depth={Math.min(row.depth, 4)} data-hidden={isHidden ? "" : undefined}>
                <button
                  type="button"
                  className="studio-layers-name"
                  aria-current={selected.has(row.key) ? "true" : undefined}
                  onClick={(event) => onPick(row.key, event.shiftKey)}
                >
                  <Kind aria-hidden="true" className="ds-icon" />
                  <span>{row.title}</span>
                </button>
                <ToolButton label={`Hide ${row.title}`} icon={isHidden ? EyeOff : Eye} isSelected={isHidden} onChange={(hide) => onHide(row.key, hide)} />
                <ToolButton label={`Lock ${row.title}`} icon={row.locked ? Lock : LockOpen} isSelected={row.locked} onChange={(lock) => onLock(row.key, lock)} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
