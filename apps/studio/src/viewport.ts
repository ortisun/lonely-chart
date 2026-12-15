// Pan and zoom on the canvas (design 2, decision 3; design 10, step 7). How the studio looks
// at the scene is its own and never the document's: a zoom relative to the camera of the scene,
// 100% showing the whole of it as the player does, and a pan of the center in scene units.
// Nothing here is written to the document or to the history.

/** A rectangle of the scene, in scene units: the camera of a frame. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** How the canvas looks at the scene: `zoom` times the camera, its center moved by `x`, `y` scene units. */
export interface View {
  readonly zoom: number;
  readonly x: number;
  readonly y: number;
}

/** The whole camera of the scene, as the player shows it. */
export const FIT: View = { zoom: 1, x: 0, y: 0 };

/** The smallest and the largest zoom, as parts of the camera: a quarter, and sixteen times. */
export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 16;

/** How far plus and minus zoom, as a factor. */
export const ZOOM_STEP = 2;

/** The room left around what Shift 2 zooms to, as a part of its size on each side. */
export const ZOOM_MARGIN = 0.1;

const clamp = (zoom: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));

/**
 * The part of the scene the canvas shows: the camera of the frame, zoomed and moved.
 *
 * @example
 * viewedCamera({ x: 0, y: 0, width: 1920, height: 1080 }, { zoom: 2, x: 100, y: 0 }); // { x: 580, y: 270, width: 960, height: 540 }
 */
export function viewedCamera(camera: Rect, view: View): Rect {
  const width = camera.width / view.zoom;
  const height = camera.height / view.zoom;
  const cx = camera.x + camera.width / 2 + view.x;
  const cy = camera.y + camera.height / 2 + view.y;
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/**
 * The view zoomed by `factor`, keeping the point of the scene `at` where it is on screen, as a
 * wheel zooms under the pointer; the zoom stays between `ZOOM_MIN` and `ZOOM_MAX`.
 *
 * @example
 * zoomAt(FIT, { x: 0, y: 0, width: 1920, height: 1080 }, 2, [960, 540]); // { zoom: 2, x: 0, y: 0 }
 */
export function zoomAt(view: View, camera: Rect, factor: number, at: readonly [number, number]): View {
  const zoom = clamp(view.zoom * factor);
  const kept = view.zoom / zoom;
  const cx = camera.x + camera.width / 2;
  const cy = camera.y + camera.height / 2;
  const centerX = at[0] - (at[0] - (cx + view.x)) * kept;
  const centerY = at[1] - (at[1] - (cy + view.y)) * kept;
  return { zoom, x: centerX - cx, y: centerY - cy };
}

/**
 * The view moved by `dx`, `dy` scene units.
 *
 * @example
 * panBy({ zoom: 2, x: 0, y: 0 }, 40, -20); // { zoom: 2, x: 40, y: -20 }
 */
export function panBy(view: View, dx: number, dy: number): View {
  return { zoom: view.zoom, x: view.x + dx, y: view.y + dy };
}

/**
 * The view that shows `box` whole, centered, with `ZOOM_MARGIN` of room around it.
 *
 * @example
 * zoomTo({ x: 0, y: 0, width: 1920, height: 1080 }, { x: 760, y: 490, width: 400, height: 100 }); // { zoom: 4, x: 0, y: 0 }
 */
export function zoomTo(camera: Rect, box: Rect): View {
  const width = Math.max(1, box.width * (1 + 2 * ZOOM_MARGIN));
  const height = Math.max(1, box.height * (1 + 2 * ZOOM_MARGIN));
  const zoom = clamp(Math.min(camera.width / width, camera.height / height));
  return { zoom, x: box.x + box.width / 2 - (camera.x + camera.width / 2), y: box.y + box.height / 2 - (camera.y + camera.height / 2) };
}

/**
 * The zoom as people read it, 100% being the whole scene.
 *
 * @example
 * zoomLabel({ zoom: 2, x: 0, y: 0 }); // "200%"
 */
export function zoomLabel(view: View): string {
  return `${Math.round(view.zoom * 100)}%`;
}

/**
 * The view moved so that its middle is at `at`, a point of the scene, at the same zoom: a press
 * on the minimap.
 *
 * @example
 * centeredOn({ x: 0, y: 0, width: 1920, height: 1080 }, { zoom: 2, x: 0, y: 0 }, [1460, 540]); // { zoom: 2, x: 500, y: 0 }
 */
export function centeredOn(camera: Rect, view: View, at: readonly [number, number]): View {
  return { zoom: view.zoom, x: at[0] - (camera.x + camera.width / 2), y: at[1] - (camera.y + camera.height / 2) };
}

/**
 * The view that brings `box` into sight: the same view when the part shown holds it whole,
 * otherwise the same zoom centered on it, or the zoom that shows it whole when it is larger
 * than the part shown. Find on the canvas goes to a thing with it, without a jump of the zoom.
 *
 * @example
 * inSight({ x: 0, y: 0, width: 1920, height: 1080 }, { zoom: 4, x: 0, y: 0 }, { x: 100, y: 100, width: 200, height: 100 }); // { zoom: 4, x: -760, y: -390 }
 */
export function inSight(camera: Rect, view: View, box: Rect): View {
  const shown = viewedCamera(camera, view);
  if (box.x >= shown.x && box.y >= shown.y && box.x + box.width <= shown.x + shown.width && box.y + box.height <= shown.y + shown.height) return view;
  if (box.width > shown.width || box.height > shown.height) return zoomTo(camera, box);
  return centeredOn(camera, view, [box.x + box.width / 2, box.y + box.height / 2]);
}
