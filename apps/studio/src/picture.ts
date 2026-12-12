// The region a picture of a scene shows, for the cards of the templates on the home page and
// for the showroom, which draws the same pictures without React.
import type { Frame } from "@lonely-chart/visual-runtime";

/** The share of the drawing's longer side left around it in a picture. */
const PICTURE_MARGIN = 0.1;

/**
 * The region a picture shows: what the frame draws, with a margin, widened or heightened to
 * the 16 by 9 of a picture, so a small drawing in a large view fills its card. The camera of
 * the frame when it draws nothing.
 *
 * @example
 * pictured(frame).width / pictured(frame).height; // 1.777…
 */
export function pictured(frame: Frame): Frame["camera"] {
  const drawn = frame.nodes.filter((node) => node.opacity > 0);
  if (drawn.length === 0) return frame.camera;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const node of drawn) {
    if (node.points.length > 0) {
      for (const point of node.points) {
        xs.push(point[0]);
        ys.push(point[1]);
      }
    } else {
      xs.push(node.x, node.x + node.width);
      ys.push(node.y, node.y + node.height);
    }
  }
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const margin = Math.max(Math.max(...xs) - left, Math.max(...ys) - top) * PICTURE_MARGIN;
  let width = Math.max(...xs) - left + 2 * margin;
  let height = Math.max(...ys) - top + 2 * margin;
  if (width / height > 16 / 9) height = (width * 9) / 16;
  else width = (height * 16) / 9;
  const middle = { x: (left + Math.max(...xs)) / 2, y: (top + Math.max(...ys)) / 2 };
  return { x: middle.x - width / 2, y: middle.y - height / 2, width, height };
}
