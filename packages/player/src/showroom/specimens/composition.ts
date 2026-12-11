// The specimens of composition: the same five squares played together, each a little after
// the one before, and one after the other, then a group of compositions made of compositions.
import {
  ACCENT,
  AnimationGroup,
  BLUE,
  DOWN,
  FOREGROUND,
  Line,
  MUTED,
  ORANGE,
  Rectangle,
  Square,
  Succession,
  TEAL,
  Text,
  UP,
  VGroup,
  animationGroup,
  fadeIn,
  growFromCenter,
  growFromEdge,
  laggedStart,
  laggedStartMap,
  succession,
  transform,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** A label in the monospaced face that names a call of the engine. */
const api = (words: string, color = MUTED) => new Text(words, { fontSize: 32, family: "mono", color });

const together: Specimen = {
  id: "composition-together",
  area: "composition",
  title: "Together, a little after, one after the other",
  description: "Three rows of five squares grow in the same three seconds: all together, each a little after the one before, and one after the other.",
  shows: ["animationGroup", "laggedStart", "succession"],
  construct(stage) {
    const rows = [BLUE, ORANGE, TEAL].map((color, row) =>
      new VGroup(...Array.from({ length: 5 }, (_, at) => new Square({ sideLength: 0.9, color, fillOpacity: 0.45 }).moveTo([-1.6 + at * 1.6, 1.7 - row * 1.7, 0]))),
    );
    const names = ["animationGroup", "laggedStart", "succession"].map((name, row) => api(name, FOREGROUND).moveTo([-4.6, 1.7 - row * 1.7, 0]));
    const [first, second, third] = rows as [VGroup, VGroup, VGroup];
    const grow = (row: VGroup) => row.submobjects.map((square) => growFromCenter(square));

    stage.nextSection("Three ways");
    stage.play(...names.map((name) => fadeIn(name)), { runTime: 0.6 });
    stage.play(animationGroup(grow(first), { runTime: 3 }), laggedStart(grow(second), { lagRatio: 0.3, runTime: 3 }), succession(grow(third), { runTime: 3 }), {
      caption: "In the same three seconds, the first row grows together, the second each a little after the one before, the third one after the other.",
    });
    stage.wait(1);
  },
};

const nested: Specimen = {
  id: "composition-nested",
  area: "composition",
  title: "One animation for each part, and compositions of compositions",
  description: "Six bars grow from the baseline one a little after the other, then the left half and the right half change color in turn, a Succession of two AnimationGroups.",
  shows: ["laggedStartMap", "AnimationGroup", "Succession"],
  construct(stage) {
    const heights = [1.2, 2.4, 1.8, 3, 2.2, 1.5];
    const base = -2.4;
    const bars = new VGroup(
      ...heights.map((height, at) => new Rectangle({ width: 0.8, height, color: BLUE, fillOpacity: 0.6 }).moveTo([-3.25 + at * 1.3, base + height / 2, 0])),
    );
    const baseline = new Line([-4.4, base, 0], [4.4, base, 0], { color: MUTED, strokeWidth: 2 });
    const mapLabel = api("laggedStartMap((bar) => growFromEdge(bar, DOWN), bars)", FOREGROUND).toEdge(UP);
    const turnLabel = api("Succession([AnimationGroup(left), AnimationGroup(right)])", FOREGROUND).toEdge(UP);
    const left = bars.submobjects.slice(0, 3);
    const right = bars.submobjects.slice(3);

    stage.nextSection("laggedStartMap");
    stage.play(fadeIn(baseline), write(mapLabel), { runTime: 0.8 });
    stage.play(laggedStartMap((bar) => growFromEdge(bar, DOWN), bars, { lagRatio: 0.25 }), {
      runTime: 2,
      caption: "One animation is made for each bar, and each starts a little after the one before.",
    });

    stage.nextSection("Succession");
    stage.play(transform(mapLabel, turnLabel), { runTime: 0.8 });
    stage.play(
      new Succession([
        new AnimationGroup(left.map((bar) => bar.animate.setColor(ORANGE))),
        new AnimationGroup(right.map((bar) => bar.animate.setColor(TEAL))),
      ]),
      { runTime: 2.4, caption: "The three bars on the left change color together, then the three on the right." },
    );
    stage.play(laggedStartMap((bar) => bar.animate.setColor(ACCENT), bars, { lagRatio: 0.2 }), {
      runTime: 1.6,
      caption: "A last wave of color runs from left to right.",
    });
    stage.wait(0.6);
  },
};

/** The specimens of the area "composition". */
export const composition: readonly Specimen[] = [together, nested];
