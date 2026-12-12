// A picture placed in the scene, as Manim's ImageMobject. The runtime decodes no picture: an
// image is an address, a size and the words that say what it shows, and the renderer draws
// it. Like a text, an image keeps the four corners of its box as points, so it is moved,
// scaled and turned like any object, and its mark carries the matrix that places it. The
// address comes from outside, so it is held to the rule of the renderer (the architecture,
// rule 5): a picture carried in a `data:image` address, or one of the page itself, never an
// address that fetches from another place or runs code.
import type { ImageMark, Mark, Projection } from "../marks.ts";
import type { Vec3 } from "../math/vec.ts";
import { Mobject } from "./mobject.ts";

/** The longest address an image may have: 8 MiB, for a picture carried in its address. */
export const MAX_IMAGE_ADDRESS = 8 * 1024 * 1024;

/** The units of the mark for one scene unit, so that the matrix of the mark carries the scale. */
const MARK_UNITS = 100;

/** The kinds of picture a `data:` address may carry, the ones the renderer draws. */
const DATA_IMAGE = /^data:image\/(png|jpeg|gif|webp|avif|svg\+xml)[;,]/i;

/**
 * Check the address of an image: a `data:image` address of a PNG, JPEG, GIF, WebP, AVIF or
 * SVG picture, or a relative address with no scheme, which the page resolves on its own
 * origin. It gives the address back.
 *
 * @example
 * imageAddress("figures/orbit.png"); // "figures/orbit.png"
 * imageAddress("https://example.com/a.png"); // throws: another place
 *
 * @throws Error when the address is empty or too long, has a scheme other than such a
 * `data:image`, starts with `//` (another host), or holds a backslash, a control character
 * or space at either end, which a browser could read as another address.
 */
export function imageAddress(href: string): string {
  if (href === "") throw new Error("An image needs an address: give a data:image address or a relative one.");
  if (href.length > MAX_IMAGE_ADDRESS) throw new Error(`The address of the image is more than ${MAX_IMAGE_ADDRESS} characters: give a smaller picture, or a relative address.`);
  // A browser drops control characters and the space at the ends of an address, and reads a
  // backslash as a slash, so any of them could turn a relative address into another one.
  if (/[\u0000-\u001f\u007f\\]/.test(href) || href.trim() !== href) {
    throw new Error("The address of the image holds a backslash, a control character or space at an end, which a browser could read as another address.");
  }
  if (DATA_IMAGE.test(href)) return href;
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(href)?.[1];
  if (scheme !== undefined) {
    throw new Error(
      `The address of the image has the scheme "${scheme}:", and an image is drawn only from a data:image address of a PNG, JPEG, GIF, WebP, AVIF or SVG picture, or from a relative address: nothing is fetched from another place.`,
    );
  }
  if (href.startsWith("//")) throw new Error("The address of the image starts with //, which names another host: give a relative address, or a data:image address.");
  return href;
}

/** How an image is made. */
export interface ImageOptions {
  /** The words that say what the picture shows, read by a screen reader. Required. */
  readonly alt: string;
  /** The width of the picture, in scene units. */
  readonly width: number;
  /** The height of the picture, in scene units. */
  readonly height: number;
  /** From 0 to 1: 1 by default. */
  readonly opacity?: number;
}

/**
 * A picture, given by its address and its size, with the words that say what it shows.
 *
 * @example
 * const photo = new ImageMobject("figures/orbit.png", { alt: "The orbit of the Moon", width: 4, height: 3 });
 * photo.toEdge(LEFT);
 * stage.play(fadeIn(photo));
 *
 * @throws Error when the address is refused by {@link imageAddress}, when `alt` is not a
 * string, or when the width or the height is not a number over 0.
 */
export class ImageMobject extends Mobject {
  /**
   * The address that {@link imageAddress} accepted. It is kept apart from `href` so that a
   * copy, a frozen state and `become` carry it, and it is read through `href`.
   */
  checkedHref = "";
  /** The words that say what the picture shows. */
  alt: string;
  /** The opacity of the picture, from 0 to 1. */
  opacity: number;
  /** The width of the picture in the units of its mark, as it was made. */
  markWidth: number;
  /** The height of the picture in the units of its mark, as it was made. */
  markHeight: number;

  /** The address of the picture. */
  get href(): string {
    return this.checkedHref;
  }

  /**
   * Give the picture another address, checked by {@link imageAddress} as the first one was.
   *
   * @throws Error when the address is refused.
   */
  set href(address: string) {
    this.checkedHref = imageAddress(address);
  }

  constructor(href: string, options: ImageOptions) {
    super();
    this.href = href;
    if (typeof options.alt !== "string") {
      throw new Error('An image needs alt: the words that say what it shows, or "" for a picture that only decorates.');
    }
    for (const [name, value] of [
      ["width", options.width],
      ["height", options.height],
    ] as const) {
      if (!(Number.isFinite(value) && value > 0)) throw new Error(`The ${name} of an image is a number of scene units over 0, and it is ${value}.`);
    }
    this.alt = options.alt;
    this.opacity = Math.max(0, Math.min(1, options.opacity ?? 1));
    this.markWidth = options.width * MARK_UNITS;
    this.markHeight = options.height * MARK_UNITS;
    const w = options.width / 2;
    const h = options.height / 2;
    // The corners in the order of a text: bottom left, bottom right, top right, top left.
    this.points = [
      [-w, -h, 0],
      [w, -h, 0],
      [w, h, 0],
      [-w, h, 0],
    ];
  }

  protected override applyOpacity(opacity: number): void {
    this.opacity = opacity;
  }

  protected override applyFade(darkness: number): void {
    this.opacity *= 1 - darkness;
  }

  protected override interpolateLook(from: Mobject, to: Mobject, alpha: number): void {
    if (!(from instanceof ImageMobject) || !(to instanceof ImageMobject)) return;
    if (from.href === to.href) {
      this.opacity = from.opacity + (to.opacity - from.opacity) * alpha;
      return;
    }
    // Two pictures are not seen on top of each other: the old one leaves over the first half
    // and the new one comes over the second, as two texts do.
    const shown = alpha < 0.5 ? from : to;
    this.checkedHref = shown.checkedHref;
    this.alt = shown.alt;
    this.markWidth = shown.markWidth;
    this.markHeight = shown.markHeight;
    this.opacity = alpha < 0.5 ? from.opacity * (1 - 2 * alpha) : to.opacity * (2 * alpha - 1);
  }

  override toMark(projection: Projection, key: string): Mark | null {
    if (this.opacity <= 0 || this.points.length < 4) return null;
    const [bottomLeft, bottomRight, , topLeft] = this.points.map((point) => projection.project(point)) as [Vec3, Vec3, Vec3, Vec3];
    const round = (value: number): number => Math.round(value * 1e5) / 1e5;
    // The corner of the picture is its top left; its own x runs to the top right and its own
    // y, which goes down, to the bottom left.
    const mark: ImageMark = {
      kind: "image",
      key,
      href: this.href,
      matrix: [
        round((bottomRight[0] - bottomLeft[0]) / this.markWidth),
        round((bottomRight[1] - bottomLeft[1]) / this.markWidth),
        round((bottomLeft[0] - topLeft[0]) / this.markHeight),
        round((bottomLeft[1] - topLeft[1]) / this.markHeight),
        round(topLeft[0]),
        round(topLeft[1]),
      ],
      width: round(this.markWidth),
      height: round(this.markHeight),
      opacity: Math.round(Math.max(0, Math.min(1, this.opacity)) * 1000) / 1000,
      alt: this.alt,
    };
    return mark;
  }
}
