// One timeline of the gallery: a small program that records a timeline with the animation
// engine, with the words a page needs to list it and to describe it.
import type { Stage } from "@lonely-chart/visual-runtime";

/** A timeline the gallery can play. */
export interface GalleryEntry {
  /** The name in the address of the page: `timelines.html?timeline=<id>`. */
  readonly id: string;
  readonly title: string;
  /** What the timeline shows, for the list and for a person who does not see the canvas. */
  readonly description: string;
  /** Whether it typesets TeX, so the page loads the TeX renderer before recording it. */
  readonly tex?: boolean;
  /** The program: it puts objects on the stage and plays animations. */
  readonly construct: (stage: Stage) => void;
}
