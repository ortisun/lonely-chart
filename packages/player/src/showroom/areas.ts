// The areas of the animation engine, as the showroom groups its specimens. Each area names
// what a person can do with it in a sentence.
import type { AreaId } from "./entry.ts";

/** An area of the engine and the words the showroom gives it. */
export interface Area {
  readonly id: AreaId;
  readonly title: string;
  readonly description: string;
}

/** Every area, in the order of the showroom. */
export const AREAS: readonly Area[] = [
  { id: "geometry", title: "Geometry", description: "Lines, arcs, polygons, arrows and the shapes made of them, each one a path of Bézier curves." },
  { id: "text", title: "Text", description: "Text and paragraphs drawn by the browser in the fonts of the theme, and grouped objects." },
  { id: "creation", title: "Creation", description: "Drawing an object along its outline, writing a text, and showing the parts of a group one by one." },
  { id: "transform", title: "Transformation", description: "One object turning into another, a change of color or size, and functions applied to every point." },
  { id: "motion", title: "Motion and updaters", description: "Fading, growing, rotating, moving along a path, and objects that follow others while the clock runs." },
  { id: "composition", title: "Composition", description: "Animations played together, one after another, or each a little after the one before." },
  { id: "numbers", title: "Numbers", description: "Numbers that count, trackers that move what reads them, and variables with their label." },
  { id: "plots", title: "Axes and plots", description: "Number lines, axes and planes, the graphs of functions, areas, Riemann rectangles and bar charts." },
  { id: "fields", title: "Vector fields", description: "Arrows of a field and stream lines that flow along it." },
  { id: "tex", title: "TeX", description: "Formulas typeset by MathJax, whose parts can be colored, matched and moved one by one." },
  { id: "layout", title: "Braces, matrices and tables", description: "Braces with their labels, matrices of numbers or objects, and tables with lines and headers." },
  { id: "solids", title: "Solids", description: "Spheres, tori, cones, cylinders, prisms, polyhedra and surfaces, shaded by one light." },
  { id: "camera", title: "The camera in space", description: "Moving the camera around a scene in three dimensions, and keeping a title fixed in the frame." },
  { id: "graphs", title: "Graphs", description: "Vertices and edges laid out as a circle, a tree, a grid or by forces, and moved from one layout to another." },
  { id: "indication", title: "Indication", description: "Pointing at a part: a flash, a circle drawn around it, a wiggle, a wave, a focus." },
  { id: "files", title: "Labels, tips and files", description: "Labeled dots and lines, the tips of arrows, outlines of polygons, and SVG and image files." },
];
