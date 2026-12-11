// TeX: a square of a sum is expanded, and the terms that persist move to their places while
// the others fade, matched by what they are, not by where they were.
import { ACCENT, BLUE, BraceLabel, DOWN, MathTex, ORANGE, UP, VGroup, fadeIn, fadeOut, transformMatchingTex, write } from "@lonely-chart/visual-runtime";

import type { GalleryEntry } from "./entry.ts";

export const formula: GalleryEntry = {
  id: "formula",
  title: "A square of a sum, expanded",
  description:
    "The formula (a + b)² is written, then expanded into a² + 2ab + b²: the a and the b of the first formula move to the terms of the second, and a brace names the middle term, the one people forget.",
  tex: true,
  construct(stage) {
    const colors = { a: BLUE, b: ORANGE };
    const square = new MathTex("(", "a", "+", "b", ")^2", { fontSize: 96, texToColorMap: colors });
    square.name = "square";
    const expanded = new MathTex("a^2", "+", "2", "a", "b", "+", "b^2", { fontSize: 96, texToColorMap: colors });
    expanded.name = "expanded";
    const identity = new MathTex("(", "a", "+", "b", ")^2", "=", "a^2", "+", "2", "a", "b", "+", "b^2", { fontSize: 72, texToColorMap: colors }).shift(UP);
    identity.name = "identity";

    stage.nextSection("The square");
    stage.play(write(square), { runTime: 1.5, caption: "The square of a sum: a plus b, squared." });
    stage.wait(0.5);

    stage.nextSection("Expand");
    stage.play(transformMatchingTex(square, expanded), {
      runTime: 2,
      caption: "Expanded: a squared, plus 2 a b, plus b squared. The a and the b move to the terms they become; the brackets and the exponent fade.",
    });
    stage.wait(0.5);

    stage.nextSection("The middle term");
    const middle = new VGroup(...expanded.getParts().slice(2, 5));
    const note = new BraceLabel(middle, "\\text{twice } ab", { direction: DOWN, color: ACCENT });
    note.name = "note";
    stage.play(fadeIn(note, { shift: UP }), { caption: "The middle term is twice a times b: what the square of a sum adds to the two squares." });
    stage.wait(1);

    stage.nextSection("The identity");
    stage.play(transformMatchingTex(expanded, identity), fadeOut(note), { runTime: 2, caption: "Both sides together: the identity (a + b)² = a² + 2ab + b²." });
    stage.wait(1);
  },
};
