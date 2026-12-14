// The export of a frame: a standalone SVG drawn again by the renderer into an element of its
// own, a PNG drawn from that SVG, and the PDF of `pdf.ts` read from it (design 22). The live
// element of the player is never serialized: its attributes keep the order of the frames
// played before, and it holds the ring of the keyboard cursor and labels hidden for their size
// on screen. A fresh render of one frame gives the same bytes every time.
import type { Frame } from "@lonely-chart/visual-runtime";

import { type Theme, createRenderer } from "./index.ts";

const SVG = "http://www.w3.org/2000/svg";

/** The words an exported picture carries for a person who cannot see it. */
export interface ExportText {
  /** The title of the picture, such as `OSI Model: Transport`. */
  readonly title: string;
  /** What the picture shows, in sentences, or `""` for none. */
  readonly description: string;
  /** The language of the words, `en` when not given. */
  readonly language?: string;
}

/**
 * The largest PNG, in pixels, that the export makes: the area of the largest canvas every
 * common browser draws, 4,096 by 4,096 pixels.
 */
export const MAX_PNG_PIXELS = 16_777_216;

/** How many pixels of a PNG stand for one unit of the scene, unless another scale is given. */
export const PNG_SCALE = 2;

/**
 * A detached `<svg>` of one frame, drawn by the renderer with every label, without the ring of
 * the keyboard cursor, with a background the size of the camera and a title and description.
 *
 * @example
 * const svg = exportSvg(frame, theme, { title: "OSI Model: Transport", description: "Seven layers." });
 * svg.getAttribute("viewBox"); // the camera of the frame
 */
export function exportSvg(frame: Frame, theme: Theme, text: ExportText, document: Document = globalThis.document): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  // No viewport: the size of a label on screen does not decide whether it is drawn, because a
  // vector picture is read at any size.
  const renderer = createRenderer(svg, theme);
  renderer.render(frame);
  const camera = frame.camera;
  // No `xmlns` attribute: the serializer writes the namespace of the element, and a second
  // one would repeat the attribute, which XML forbids.
  svg.setAttribute("width", String(camera.width));
  svg.setAttribute("height", String(camera.height));
  svg.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:lang", text.language ?? "en");
  for (const ring of svg.querySelectorAll("[data-cursor]")) ring.remove();
  // What only takes the pointer on screen draws nothing in a picture.
  for (const target of svg.querySelectorAll("[data-hit]")) target.remove();
  // The background reaches far past the camera on screen, so a pan never shows its edge; in a
  // picture it is the size of the picture.
  const background = svg.querySelector(":scope > rect");
  if (background) {
    background.setAttribute("x", String(camera.x));
    background.setAttribute("y", String(camera.y));
    background.setAttribute("width", String(camera.width));
    background.setAttribute("height", String(camera.height));
  }
  for (const element of [svg, ...svg.querySelectorAll("*")]) {
    for (const name of element.getAttributeNames()) {
      if (name.startsWith("data-")) element.removeAttribute(name);
    }
    // Some drawing programs read no `dominant-baseline`: the same place, written as a shift.
    if (element.getAttribute("dominant-baseline") === "central") {
      element.removeAttribute("dominant-baseline");
      element.setAttribute("dy", "0.35em");
    }
  }
  const title = document.createElementNS(SVG, "title");
  title.id = "lc-title";
  title.textContent = text.title;
  const parts: Element[] = [title];
  svg.setAttribute("aria-labelledby", "lc-title");
  if (text.description !== "") {
    const description = document.createElementNS(SVG, "desc");
    description.id = "lc-desc";
    description.textContent = text.description;
    parts.push(description);
    svg.setAttribute("aria-describedby", "lc-desc");
  }
  svg.prepend(...parts);
  return svg;
}

/**
 * The text of an exported SVG as a file: the XML declaration, then the element.
 *
 * @example
 * const file = new Blob([svgFile(svg)], { type: "image/svg+xml" });
 */
export function svgFile(svg: SVGSVGElement): string {
  const serializer = new (svg.ownerDocument.defaultView?.XMLSerializer ?? XMLSerializer)();
  return `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(svg)}\n`;
}

/**
 * A PNG of an exported SVG, {@link PNG_SCALE} pixels a unit unless another scale is given.
 * The browser draws the SVG as an image, so the page must allow images from `blob:`.
 *
 * @throws When the picture would pass {@link MAX_PNG_PIXELS}, or the browser cannot draw it.
 *
 * @example
 * const png = await pngOf(exportSvg(frame, theme, words)); // a Blob of type image/png
 */
export async function pngOf(svg: SVGSVGElement, scale = PNG_SCALE): Promise<Blob> {
  const width = Math.round(Number(svg.getAttribute("width")) * scale);
  const height = Math.round(Number(svg.getAttribute("height")) * scale);
  if (!(width > 0 && height > 0)) throw new Error("The picture has no size.");
  if (width * height > MAX_PNG_PIXELS) {
    throw new Error(
      `The PNG would be ${width} by ${height} pixels, more than a browser draws on one canvas. Export it as SVG, or at a smaller scale.`,
    );
  }
  const document = svg.ownerDocument;
  const address = URL.createObjectURL(new Blob([svgFile(svg)], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = address;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser gave no canvas to draw the PNG on.");
    context.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The browser could not encode the PNG."))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(address);
  }
}
