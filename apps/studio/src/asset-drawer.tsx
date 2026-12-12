// The asset drawer (design 10, build step 10): a panel over the left of the canvas with a
// search and the drawings of the official asset sets, each set under its name. A press on a
// drawing places it in the middle of the view on screen; a drag places it where it is let go
// on the canvas. Escape closes the drawer and gives the focus back to the button Assets.
import type { OfferedAsset, OfferedSet } from "@lonely-chart/contracts";
import { Field, IconButton } from "@lonely-chart/design-system";
import { X } from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

import { ASSET_DRAG_TYPE, searchAssets } from "./drawer.ts";

/** What the drawer shows and what it does. */
export interface AssetDrawerProps {
  /** The sets, or null while the compiler has not answered. */
  readonly sets: readonly OfferedSet[] | null;
  /** Place an asset in the middle of the view on screen. */
  readonly onPlace: (set: OfferedSet, asset: OfferedAsset) => void;
  readonly onClose: () => void;
}

/** The text a drag carries: the set and the asset, which only the canvas of the studio reads. */
export function dragText(set: OfferedSet, asset: OfferedAsset): string {
  return `${set.name}#${asset.id}`;
}

/** The set and the asset a drag carried, or null for any other text. */
export function draggedAsset(sets: readonly OfferedSet[], text: string): { set: OfferedSet; asset: OfferedAsset } | null {
  const [name, id] = text.split("#");
  const set = sets.find((each) => each.name === name);
  const asset = set?.assets.find((each) => each.id === id);
  return set && asset ? { set, asset } : null;
}

/** A drawing of an asset in a tile: its paths in the text color, in its own frame. */
function Preview({ asset }: { readonly asset: OfferedAsset }) {
  const [x, y, width, height] = asset.drawing.view_box;
  return (
    <svg className="studio-drawer-preview" viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true" focusable="false">
      {asset.drawing.paths.map((path, at) => (
        <path
          key={at}
          d={path.d}
          fill={path.filled ? "currentColor" : "none"}
          stroke={path.stroked ? "currentColor" : "none"}
          strokeWidth={asset.drawing.stroke_width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

/**
 * The drawer of assets. The search field takes the focus when it opens.
 *
 * @example
 * <AssetDrawer sets={sets} onPlace={(set, asset) => place(set, asset)} onClose={() => setDrawer(false)} />
 */
export function AssetDrawer({ sets, onPlace, onClose }: AssetDrawerProps) {
  const [query, setQuery] = useState("");
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.querySelector("input")?.focus();
  }, []);
  const found = useMemo(() => (sets ? searchAssets(sets, query) : []), [sets, query]);
  const count = found.reduce((sum, each) => sum + each.assets.length, 0);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    onClose();
  };
  return (
    <aside ref={panel} id="studio-drawer" className="studio-drawer" aria-label="Assets" onKeyDown={onKeyDown}>
      <div className="studio-drawer-head">
        <h2 className="studio-drawer-title">Assets</h2>
        <IconButton label="Close the assets" icon={X} onPress={onClose} />
      </div>
      <Field label="Search" description="A name or a word, such as server, arrow or note." value={query} onChange={setQuery} />
      <p id="studio-drawer-hint" className="studio-drawer-hint">
        Press a drawing to place it in the middle of the view, or drag it onto the canvas.
      </p>
      {sets === null ? (
        <p className="studio-drawer-empty" role="status">
          Reading the asset sets…
        </p>
      ) : count === 0 ? (
        <p className="studio-drawer-empty" role="status">
          No asset matches “{query.trim()}”. Try a shorter word.
        </p>
      ) : (
        <>
          <p className="studio-visually-hidden" role="status">
            {query.trim() ? `${count} ${count === 1 ? "asset matches" : "assets match"}.` : ""}
          </p>
          {found.map(({ set, assets }) => (
            <section key={set.name} className="studio-drawer-set" aria-label={set.name}>
              <h3 className="studio-drawer-set-name">
                {set.name} <span className="studio-muted">{set.version}</span>
              </h3>
              <ul className="studio-drawer-grid">
                {assets.map((asset) => (
                  <li key={asset.id}>
                    <button
                      type="button"
                      className="studio-drawer-tile"
                      draggable
                      aria-describedby="studio-drawer-hint"
                      title={`${set.alias}.${asset.id}, ${asset.license}`}
                      onClick={() => onPlace(set, asset)}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(ASSET_DRAG_TYPE, dragText(set, asset));
                        event.dataTransfer.effectAllowed = "copy";
                      }}
                    >
                      <Preview asset={asset} />
                      <span className="studio-drawer-tile-title">{asset.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </aside>
  );
}
