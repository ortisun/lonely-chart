// Marks: what a timeline asks the renderer to draw. A mark is plain data in the coordinates
// of the frame's camera, where x goes right and y goes down, so a frame can be compared,
// hashed and drawn by any renderer.
import type { Vec3 } from "./math/vec.ts";
import type { Paint } from "./paint.ts";

/** The six numbers of an affine transform of SVG: `matrix(a b c d e f)`. */
export type Affine = readonly [number, number, number, number, number, number];

/** A path of cubic curves, with its fill and its stroke. */
export interface PathMark {
  readonly kind: "path";
  /** Stays the same from frame to frame while the object is on screen. */
  readonly key: string;
  /** The path data of SVG. */
  readonly d: string;
  readonly fill: Paint;
  /** From 0 to 1. A fill at 0 is not drawn. */
  readonly fillOpacity: number;
  readonly stroke: Paint;
  readonly strokeOpacity: number;
  /** In the units of the camera. A stroke of width 0 is not drawn. */
  readonly strokeWidth: number;
  /** The lengths of a dash and of the gap after it, or null for a solid stroke. */
  readonly dash: readonly [number, number] | null;
}

/** A line of text, drawn by the browser with the fonts of the theme. */
export interface TextMark {
  readonly kind: "text";
  readonly key: string;
  readonly text: string;
  /** Places the text: its origin is the left end of its baseline, with y going down. */
  readonly matrix: Affine;
  /** The size of the font before the matrix, in the units of the camera. */
  readonly fontSize: number;
  readonly family: "sans" | "mono";
  readonly weight: "normal" | "bold";
  readonly italic: boolean;
  readonly fill: Paint;
  readonly opacity: number;
  /** The share of the characters shown, from 0 to 1: a text is written letter by letter. */
  readonly drawn: number;
}

/** An image placed by a matrix: its corner at the origin, its size in its own units. */
export interface ImageMark {
  readonly kind: "image";
  readonly key: string;
  /** The address of the image, a `data:` address or one of the same origin. */
  readonly href: string;
  readonly matrix: Affine;
  readonly width: number;
  readonly height: number;
  readonly opacity: number;
  /**
   * The words that say what the image shows, or `""` for one that only decorates. The page of
   * timelines does not read them yet: the canvas is one image, and the words of each step are
   * its captions.
   */
  readonly alt: string;
}

/** One thing a timeline draws. */
export type Mark = PathMark | TextMark | ImageMark;

/** How an object turns its points in the scene into the coordinates of the camera. */
export interface Projection {
  /** The place of a point of the scene in the frame, and its depth toward the viewer. */
  project(point: Vec3): Vec3;
  /** The length of one scene unit in the frame, at the depth of the screen. */
  readonly unit: number;
  /**
   * A paint lit for a face that looks in a direction, of length 1. The light of a solid
   * scene is a point of the scene, so the place of the face says where the light is from
   * it: without a place the face is taken to be at the center of the frame.
   */
  shade(paint: Paint, normal: Vec3, at?: Vec3): Paint;
}
