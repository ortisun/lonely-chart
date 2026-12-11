// One specimen of the showroom: a short timeline that shows one capability of the animation
// engine, with the names of the engine it shows, so a person finds the example of a name and
// the test of the showroom finds a name that no example shows.
import type { GalleryEntry } from "../gallery/entry.ts";

/** The areas of the engine, in the order the showroom shows them. */
export type AreaId =
  | "geometry"
  | "text"
  | "creation"
  | "transform"
  | "motion"
  | "composition"
  | "numbers"
  | "plots"
  | "fields"
  | "tex"
  | "layout"
  | "solids"
  | "camera"
  | "graphs"
  | "indication"
  | "files";

/** A specimen: a timeline the showroom and the page of timelines can play. */
export interface Specimen extends GalleryEntry {
  readonly area: AreaId;
  /**
   * The names of `@lonely-chart/visual-runtime` the specimen shows, as its program uses them.
   * The test of the showroom checks that each one appears in the file of the specimen.
   */
  readonly shows: readonly string[];
}
