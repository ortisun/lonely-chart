// The controls in the lower corners of the canvas (the brief of 2026-12-13, wave 5), as
// Excalidraw keeps them at the lower left and draw.io keeps its outline in a corner: the zoom,
// with the share of the scene it shows, and undo and redo, at the lower left; the minimap at
// the lower right while the view is zoomed or moved. Each control does what a key already
// does, so a person who does not know the keys finds them, and its tooltip teaches the key.
import { Button, IconButton, Tip, ToolGroup } from "@lonely-chart/design-system";
import { Minus, Plus, Redo2, Undo2 } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useRef } from "react";

import type { Rect } from "./viewport.ts";

/** Undo and redo, and whether each can apply now. */
export interface HistoryControls {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

/** What the controls of the lower left take. */
export interface CornerProps {
  /** The zoom in words, such as "200%". */
  readonly zoom: string;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onWhole: () => void;
  /** Undo and redo; absent where the canvas has no history, as in the showroom's still states. */
  readonly history?: HistoryControls | undefined;
}

/**
 * The zoom and the history, at the lower left of the canvas.
 *
 * @example
 * <Corner zoom="200%" canZoomIn canZoomOut onZoomIn={zoomIn} onZoomOut={zoomOut} onWhole={whole} history={history} />
 */
export function Corner({ zoom, canZoomIn, canZoomOut, onZoomIn, onZoomOut, onWhole, history }: CornerProps) {
  return (
    <div className="studio-corner">
      <ToolGroup label="Zoom" className="studio-corner-group">
        <IconButton label="Zoom out" icon={Minus} keys={["-"]} isDisabled={!canZoomOut} onPress={onZoomOut} />
        <Tip label="Zoom to the whole scene" keys={["Shift", "1"]}>
          <Button variant="quiet" aria-label={`Zoom ${zoom}. Zoom to the whole scene`} onPress={onWhole}>
            <span className="studio-corner-zoom">{zoom}</span>
          </Button>
        </Tip>
        <IconButton label="Zoom in" icon={Plus} keys={["+"]} isDisabled={!canZoomIn} onPress={onZoomIn} />
      </ToolGroup>
      {history ? (
        <ToolGroup label="History" className="studio-corner-group">
          <IconButton label="Undo" icon={Undo2} keys={["Mod", "Z"]} isDisabled={!history.canUndo} onPress={history.onUndo} />
          <IconButton label="Redo" icon={Redo2} keys={["Mod", "Shift", "Z"]} isDisabled={!history.canRedo} onPress={history.onRedo} />
        </ToolGroup>
      ) : null}
    </div>
  );
}

/** A thing the minimap draws: a box, or the points of a line or a connector. */
export interface MiniThing {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly points: readonly (readonly [number, number])[];
}

/** The width of the minimap, in pixels; its height follows the scene's proportions. */
export const MINIMAP_PIXELS = 200;

/** What the minimap takes. */
export interface MinimapProps {
  /** The camera of the scene, the whole of it. */
  readonly camera: Rect;
  /** The part of the scene the canvas shows. */
  readonly shown: Rect;
  readonly things: readonly MiniThing[];
  /** Move the view so that its middle is at this point of the scene. */
  readonly onCenter: (at: readonly [number, number]) => void;
}

/**
 * The whole scene in small, with a rectangle around the part the canvas shows; a press or a
 * drag on it moves the view there. It shows while the view is zoomed or moved, as the outline
 * of draw.io does.
 *
 * @example
 * <Minimap camera={camera} shown={viewedCamera(camera, view)} things={things} onCenter={centerOn} />
 */
export function Minimap({ camera, shown, things, onCenter }: MinimapProps) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  // The box drawn is the scene, and the part shown when the view went past its edge.
  const x = Math.min(camera.x, shown.x);
  const y = Math.min(camera.y, shown.y);
  const width = Math.max(camera.x + camera.width, shown.x + shown.width) - x;
  const height = Math.max(camera.y + camera.height, shown.y + shown.height) - y;
  const height_pixels = Math.round((MINIMAP_PIXELS * height) / Math.max(width, 1));
  const toScene = (event: ReactPointerEvent<SVGSVGElement>): [number, number] | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!svg.current || !matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return [point.x, point.y];
  };
  const center = (event: ReactPointerEvent<SVGSVGElement>) => {
    const at = toScene(event);
    if (at) onCenter(at);
  };
  return (
    <svg
      ref={svg}
      className="studio-minimap"
      width={MINIMAP_PIXELS}
      height={height_pixels}
      viewBox={`${x} ${y} ${width} ${height}`}
      aria-hidden="true"
      data-minimap=""
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        center(event);
      }}
      onPointerMove={(event) => {
        if (dragging.current) center(event);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
    >
      <rect className="studio-minimap-scene" x={camera.x} y={camera.y} width={camera.width} height={camera.height} />
      {things.map((thing) =>
        thing.points.length > 1 ? (
          <polyline key={thing.key} className="studio-minimap-line" points={thing.points.map((point) => point.join(",")).join(" ")} />
        ) : (
          <rect key={thing.key} className="studio-minimap-box" x={thing.x} y={thing.y} width={thing.width} height={thing.height} />
        ),
      )}
      <rect className="studio-minimap-view" x={shown.x} y={shown.y} width={shown.width} height={shown.height} data-minimap-view="" />
    </svg>
  );
}
