// The asset drawer (design 10, build step 10): a panel over the left of the canvas with a
// search, the author's library (design 12) and the drawings of the official asset sets, each
// set under its name. A press on a drawing or an entry places it in the middle of the view on
// screen; a drag places it where it is let go on the canvas. Opened to replace a box, a press
// on a drawing draws the box with it instead, and the library is not offered. Escape closes the
// drawer and gives the focus back to the button Assets.
import type { OfferedAsset, OfferedDrawing, OfferedSet } from "@lonely-chart/contracts";
import { Field, IconButton } from "@lonely-chart/design-system";
import { themeFromTokens } from "@lonely-chart/renderer-svg";
import { MARK_MARGIN, badgeEdge, badgeInk, keptColors, keptPlate, markPlate } from "@lonely-chart/visual-runtime";
import { X } from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

import { ASSET_DRAG_TYPE, searchAssets, shownAssets } from "./drawer.ts";
import { LIBRARY_DRAG_TYPE, type LibraryEntry, type SketchBox, searchLibrary, sketchBounds } from "./library.ts";

/** What the drawer shows and what it does. */
export interface AssetDrawerProps {
  /** The sets, or null while the compiler has not answered. */
  readonly sets: readonly OfferedSet[] | null;
  /** Place an asset in the middle of the view on screen. */
  readonly onPlace: (set: OfferedSet, asset: OfferedAsset) => void;
  readonly onClose: () => void;
  /**
   * The tokens of the theme on screen, so that the mark of a product stands on a plate where
   * the canvas would hide it, as on the canvas; null draws every mark without a plate.
   */
  readonly tokens?: unknown;
  /** The words in the search field when the drawer opens; none when absent. */
  readonly initialQuery?: string;
  /**
   * The drawings given so far, by {@link drawingKey}, when `sets` is a catalog whose drawings
   * have no paths; a tile without its drawing yet shows its frame empty. Absent, each tile
   * draws the drawing its set carries.
   */
  readonly drawings?: ReadonlyMap<string, OfferedDrawing>;
  /** Ask for the drawings of tiles on screen that `drawings` lacks, by set. */
  readonly onWant?: (set: string, ids: readonly string[]) => void;
  /** The author's library, newest first; the drawer shows no library when absent. */
  readonly library?: readonly LibraryEntry[] | undefined;
  /** Place an entry of the library in the middle of the view on screen. */
  readonly onPlaceEntry?: ((entry: LibraryEntry) => void) | undefined;
  /** Remove an entry from the library. */
  readonly onRemoveEntry?: ((entry: LibraryEntry) => void) | undefined;
  /**
   * The words of the box a press on a drawing replaces (design 12, decision 5), or null when a
   * press places the drawing as a new box.
   */
  readonly replacing?: string | null;
}

/**
 * The key of a drawing in {@link AssetDrawerProps.drawings}: the name of its set and its identifier.
 *
 * @example
 * drawingKey("lonely-chart/shapes", "cylinder"); // "lonely-chart/shapes cylinder"
 */
export function drawingKey(set: string, id: string): string {
  return `${set} ${id}`;
}

/** The license of the logos, which are their owners' trademarks outside the project's licenses (decision record 44). */
const TRADEMARK_LICENSE = "LicenseRef-Trademark";

/**
 * What a tile says of its drawing when pointed at: its name in a document, its license, and
 * whose mark it is. A logo outside the project's licenses says so instead of its license.
 *
 * @example
 * tileTitle("logos", { id: "postgresql", license: "LicenseRef-Trademark", mark: { color: "#4169E1" } });
 * // "logos.postgresql, a trademark of its owner"
 */
export function tileTitle(alias: string, asset: Pick<OfferedAsset, "id" | "license" | "mark" | "badge">): string {
  const name = `${alias}.${asset.id}`;
  if (asset.mark && asset.license === TRADEMARK_LICENSE) return `${name}, a trademark of ${asset.mark.owner ?? "its owner"}`;
  if (asset.mark) return `${name}, ${asset.license}, a mark of ${asset.mark.owner ?? "its owner"}`;
  return `${name}, ${asset.license}${asset.badge ? ", a badge" : ""}`;
}

/** The side, in units of the sketch's own frame, of the square a tile of the library draws its boxes in. */
const SKETCH_SIDE = 24;

/**
 * The boxes of an entry, drawn in a square at their places, scaled together, each as the shape
 * it has: what the entry places, seen before it is placed.
 */
function Sketch({ boxes }: { readonly boxes: readonly SketchBox[] }) {
  const bounds = sketchBounds(boxes);
  if (!bounds) return <svg className="studio-drawer-preview" viewBox={`0 0 ${SKETCH_SIDE} ${SKETCH_SIDE}`} aria-hidden="true" />;
  const scale = (SKETCH_SIDE - 2) / Math.max(bounds.width, bounds.height, 1);
  const left = (SKETCH_SIDE - bounds.width * scale) / 2;
  const top = (SKETCH_SIDE - bounds.height * scale) / 2;
  return (
    <svg className="studio-drawer-preview studio-drawer-sketch" viewBox={`0 0 ${SKETCH_SIDE} ${SKETCH_SIDE}`} aria-hidden="true">
      {boxes.map((box, index) => {
        const x = left + (box.x - bounds.x) * scale;
        const y = top + (box.y - bounds.y) * scale;
        const width = Math.max(box.width * scale, 1);
        const height = Math.max(box.height * scale, 1);
        if (box.shape === "ellipse") return <ellipse key={index} cx={x + width / 2} cy={y + height / 2} rx={width / 2} ry={height / 2} />;
        if (box.shape === "diamond") return <polygon key={index} points={`${x + width / 2},${y} ${x + width},${y + height / 2} ${x + width / 2},${y + height} ${x},${y + height / 2}`} />;
        return <rect key={index} x={x} y={y} width={width} height={height} rx={box.shape === "asset" ? width / 4 : 0.5} strokeDasharray={box.shape === "text" ? "1 1" : undefined} />;
      })}
    </svg>
  );
}

/** What a mark is measured against in a tile, and the plates it may stand on. */
interface PlateColors {
  /** The surface of the drawer and the tile under the pointer. */
  readonly behind: readonly string[];
  /** The theme's text and canvas colors. */
  readonly plates: readonly string[];
}

/** The colors a tile measures a mark against, or null when the tokens are not given. */
function plateColors(tokens: unknown): PlateColors | null {
  if (tokens === null || tokens === undefined) return null;
  const theme = themeFromTokens(tokens as Parameters<typeof themeFromTokens>[0]);
  const color = (tokens as { color?: Record<string, { $value?: unknown }> }).color ?? {};
  const surface = (name: string): string[] => (typeof color[name]?.$value === "string" ? [color[name].$value as string] : []);
  return { behind: [...surface("floating"), ...surface("hover"), theme.canvas], plates: [theme.text, theme.canvas] };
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

/**
 * A badge in a tile, as the canvas draws it: the product's name on its color in black or white,
 * outlined where the drawer's surface would hide it, or a badge of the text color when the
 * product has no color (decision record 41). The name is written at the size of the drawer's
 * text, so a long one stays as readable as a short one.
 */
function Pill({ name, color, colors }: { readonly name: string; readonly color: string | undefined; readonly colors: PlateColors | null }) {
  const edged = color === undefined || (colors !== null && badgeEdge(color, colors.behind));
  const style = color === undefined ? undefined : { backgroundColor: color, color: badgeInk(color) };
  return (
    <span className={`studio-drawer-pill${edged ? " studio-drawer-pill-edged" : ""}`} style={style}>
      {name}
    </span>
  );
}

/**
 * A drawing of an asset in a tile, in its own frame: its paths in the text color, or, for the
 * mark of a product, in its owner's color, on a plate of the text color where the canvas would
 * hide it (decision record 38).
 */
function Preview({ asset, drawing, colors }: { readonly asset: OfferedAsset; readonly drawing: OfferedDrawing; readonly colors: PlateColors | null }) {
  const [x, y, width, height] = drawing.view_box;
  const color = asset.mark ? asset.mark.color : "currentColor";
  const kept = keptColors(drawing.paths);
  const plate = !asset.mark || !colors ? null : kept.length > 0 ? keptPlate(kept, asset.mark.color, colors.behind, colors.plates) : markPlate(asset.mark.color, colors.behind, colors.plates);
  // A mark keeps its clear space, plate or not, as the canvas draws it.
  const margin = asset.mark ? MARK_MARGIN * Math.max(width, height) : 0;
  return (
    <svg
      className="studio-drawer-preview"
      viewBox={`${x - margin} ${y - margin} ${width + 2 * margin} ${height + 2 * margin}`}
      aria-hidden="true"
      focusable="false"
    >
      {plate ? <rect x={x - margin} y={y - margin} width={width + 2 * margin} height={height + 2 * margin} rx={margin / 2} fill={plate} /> : null}
      {drawing.paths.map((path, at) => (
        <path
          key={at}
          d={path.d}
          fill={path.filled ? (path.fill ?? color) : "none"}
          stroke={path.stroked ? (path.stroke ?? color) : "none"}
          strokeWidth={path.stroke_width ?? drawing.stroke_width}
          fillOpacity={path.filled && path.fill_opacity != null ? path.fill_opacity : undefined}
          strokeOpacity={path.stroked && path.stroke_opacity != null ? path.stroke_opacity : undefined}
          fillRule={path.even_odd ? "evenodd" : undefined}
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
export function AssetDrawer({ sets, onPlace, onClose, tokens = null, initialQuery = "", drawings, onWant, library, onPlaceEntry, onRemoveEntry, replacing = null }: AssetDrawerProps) {
  const colors = useMemo(() => plateColors(tokens), [tokens]);
  const [query, setQuery] = useState(initialQuery);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.querySelector("input")?.focus();
  }, []);
  const found = useMemo(() => (sets ? searchAssets(sets, query) : []), [sets, query]);
  // A set whose bundle did not reach the compiler (decision record 42) holds no asset to show.
  const absent = useMemo(() => (sets ?? []).filter((set) => !set.loaded), [sets]);
  const count = found.reduce((sum, each) => sum + each.assets.length, 0);
  const shownSets = useMemo(() => found.map((each) => ({ each, ...shownAssets(each, query) })), [found, query]);
  const offered = replacing === null ? library : undefined;
  const entries = useMemo(() => (offered ? searchLibrary(offered, query) : []), [offered, query]);
  // The drawings of the tiles on screen that have not come yet, asked for by set.
  useEffect(() => {
    if (!drawings || !onWant) return;
    for (const { each, shown } of shownSets) {
      const lacking = shown.filter((asset) => !asset.badge && asset.drawing.paths.length === 0 && !drawings.has(drawingKey(each.set.name, asset.id)));
      if (lacking.length > 0) onWant(each.set.name, lacking.map((asset) => asset.id));
    }
  }, [shownSets, drawings, onWant]);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    onClose();
  };
  return (
    <aside ref={panel} id="studio-drawer" className="studio-drawer" aria-label="Assets" onKeyDown={onKeyDown}>
      <div className="studio-drawer-head">
        <h2 className="studio-drawer-title">{replacing === null ? "Assets" : `Replace ${replacing}`}</h2>
        <IconButton label="Close the assets" icon={X} onPress={onClose} />
      </div>
      <Field label="Search" description="A name or a word, such as server, arrow or note." value={query} onChange={setQuery} />
      <p id="studio-drawer-hint" className="studio-drawer-hint">
        {replacing === null
          ? "Press a drawing to place it in the middle of the view, or drag it onto the canvas."
          : `Press a drawing to draw ${replacing} with it. Its name, its words and its connections stay.`}
      </p>
      {offered ? (
        <section className="studio-drawer-set studio-drawer-library" aria-label="Your library">
          <h3 className="studio-drawer-set-name">Your library</h3>
          {offered.length === 0 ? (
            <p className="studio-drawer-empty">Select boxes, then choose Add to library in the menu of the right button, to keep them here for any document.</p>
          ) : entries.length === 0 ? (
            <p className="studio-drawer-empty">No entry of your library matches.</p>
          ) : (
            <ul className="studio-drawer-grid">
              {entries.map((entry) => (
                <li key={entry.id} className="studio-drawer-entry">
                  <button
                    type="button"
                    className="studio-drawer-tile"
                    draggable
                    aria-describedby="studio-drawer-hint"
                    title={`${entry.title}, ${entry.clip.items.length === 1 ? "one box" : `${entry.clip.items.length} boxes`}`}
                    onClick={() => onPlaceEntry?.(entry)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(LIBRARY_DRAG_TYPE, entry.id);
                      event.dataTransfer.effectAllowed = "copy";
                    }}
                  >
                    <Sketch boxes={entry.sketch} />
                    <span className="studio-drawer-tile-title">{entry.title}</span>
                  </button>
                  {onRemoveEntry ? (
                    <span className="studio-drawer-entry-remove">
                      <IconButton label={`Remove ${entry.title} from your library`} icon={X} onPress={() => onRemoveEntry(entry)} />
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
      {absent.length > 0 ? (
        <p className="studio-drawer-absent" role="status">
          {absent.length === 1 ? `The set ${absent[0]?.name} did not arrive` : `The sets ${absent.map((set) => set.name).join(", ")} did not arrive`}. Reload the page,
          and if this stays, start lonely-chart serve again.
        </p>
      ) : null}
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
          {shownSets.map(({ each, shown, more }) => {
            const { set } = each;
            return (
              <section key={set.name} className="studio-drawer-set" aria-label={set.name}>
                <h3 className="studio-drawer-set-name">
                  {set.name} <span className="studio-muted">{set.version}</span>
                </h3>
                <ul className={shown.every((asset) => asset.badge) ? "studio-drawer-pills" : "studio-drawer-grid"}>
                  {shown.map((asset) => (
                    <li key={asset.id}>
                      <button
                        type="button"
                        className="studio-drawer-tile"
                        draggable={replacing === null}
                        aria-describedby="studio-drawer-hint"
                        title={tileTitle(set.alias, asset)}
                        onClick={() => onPlace(set, asset)}
                        onDragStart={(event) => {
                          event.dataTransfer.setData(ASSET_DRAG_TYPE, dragText(set, asset));
                          event.dataTransfer.effectAllowed = "copy";
                        }}
                      >
                        {asset.badge ? (
                          <Pill name={asset.badge.name} color={asset.badge.color ?? undefined} colors={colors} />
                        ) : (
                          <>
                            <Preview asset={asset} drawing={drawings?.get(drawingKey(set.name, asset.id)) ?? asset.drawing} colors={colors} />
                            <span className="studio-drawer-tile-title">{asset.title}</span>
                          </>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                {more > 0 ? (
                  <p className="studio-drawer-more studio-muted">
                    And {more.toLocaleString("en")} more. Type a name to find one.
                  </p>
                ) : null}
              </section>
            );
          })}
        </>
      )}
    </aside>
  );
}
