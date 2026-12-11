// The specimens of indication: animations that point at a part. A catalog of four ways to point
// at an object, frames drawn around a part or under it, flashes that pass along a path, and
// signals that ripple, blink and broadcast.
import {
  ACCENT,
  BLUE,
  Circle,
  DOWN,
  Dot,
  FunctionGraph,
  GRAY,
  Group,
  ORANGE,
  RIGHT,
  Square,
  Star,
  TEAL,
  Text,
  UP,
  applyWave,
  blink,
  broadcast,
  circumscribe,
  create,
  fadeIn,
  flash,
  flashAround,
  flashUnder,
  focusOn,
  indicate,
  showPassingFlash,
  showPassingFlashWithThinningStrokeWidth,
  transform,
  wiggle,
  write,
} from "@lonely-chart/visual-runtime";

import type { Specimen } from "../entry.ts";

/** A name of the engine in the monospaced face, under the object it points at. */
const nameUnder = (words: string, x: number): Text => new Text(words, { fontSize: 36, family: "mono" }).moveTo([x, -1.6, 0]);

const pointing: Specimen = {
  id: "indication-pointing",
  area: "indication",
  title: "Four ways to point at an object",
  description:
    "Four objects stand in a row, each with the name of an animation under it. A dot sends out a flash of short lines, a word grows and takes the accent color with indicate, a square wiggles, and a disc of light closes in on a star with focusOn.",
  shows: ["flash", "indicate", "wiggle", "focusOn"],
  construct(stage) {
    const xs = [-4.8, -1.6, 1.6, 4.8];
    const dot = new Dot({ point: [xs[0] as number, 0.4, 0], radius: 0.16, color: BLUE });
    const word = new Text("word", { fontSize: 72 }).moveTo([xs[1] as number, 0.4, 0]);
    const square = new Square({ sideLength: 1.6, color: ORANGE, fillOpacity: 0.4 }).moveTo([xs[2] as number, 0.4, 0]);
    const star = new Star(5, { outerRadius: 0.9, color: TEAL, fillOpacity: 0.4 }).moveTo([xs[3] as number, 0.4, 0]);
    const names = ["flash", "indicate", "wiggle", "focusOn"].map((words, at) => nameUnder(words, xs[at] as number));

    stage.nextSection("Four objects");
    stage.play(fadeIn(dot), fadeIn(word), fadeIn(square), fadeIn(star), ...names.map((name) => write(name)), { caption: "Four objects, each with the animation that will point at it." });

    stage.nextSection("Pointing");
    stage.play(flash(dot, { flashRadius: 0.3, lineLength: 0.4 }), { caption: "Short lines burst out of the dot and are gone." });
    stage.play(indicate(word), { caption: "The word grows a little and takes the accent color, then comes back." });
    stage.play(wiggle(square), { caption: "The square wiggles in place." });
    stage.play(focusOn(star), { caption: "A disc of light closes in on the star." });
    stage.wait(0.6);
  },
};

const frames: Specimen = {
  id: "indication-frames",
  area: "indication",
  title: "Frames around a part, and a line under it",
  description:
    "The sentence One model, many views. circumscribe draws a rectangle around one model and then a circle around many views; flashAround sends a flash once around the whole sentence, and flashUnder runs a flash under it.",
  shows: ["circumscribe", "flashAround", "flashUnder"],
  construct(stage) {
    const first = new Text("One model,", { fontSize: 72 });
    const second = new Text("many views", { fontSize: 72 });
    const sentence = new Group(first, second).arrange(RIGHT, { buff: 0.35 }).moveTo([0, 0.3, 0]);
    const label = (words: string): Text => new Text(words, { fontSize: 36, family: "mono", color: ACCENT }).moveTo([0, -2, 0]);
    const name = label('circumscribe(…)');

    stage.nextSection("The sentence");
    stage.play(write(sentence), { caption: "A sentence of two parts." });

    stage.nextSection("Around a part");
    stage.play(circumscribe(first), write(name), { runTime: 1.5, caption: "A rectangle is drawn around the first part, and is gone." });
    stage.play(circumscribe(second, { shape: "circle" }), transform(name, label('circumscribe(…, { shape: "circle" })')), {
      runTime: 1.5,
      caption: "A circle is drawn around the second part.",
    });

    stage.nextSection("Around and under");
    stage.play(flashAround(sentence), transform(name, label("flashAround(…)")), { runTime: 1.5, caption: "A flash travels once around the whole sentence." });
    stage.play(flashUnder(sentence), transform(name, label("flashUnder(…)")), { runTime: 1.5, caption: "A flash runs under the sentence from left to right." });
    stage.wait(0.6);
  },
};

const passing: Specimen = {
  id: "indication-passing-flash",
  area: "indication",
  title: "Flashes that pass along a path",
  description:
    "A gray wave crosses the frame. With showPassingFlash a short bright piece of it runs from left to right and is gone; with showPassingFlashWithThinningStrokeWidth the bright piece is thick at its head and thins along its tail.",
  shows: ["showPassingFlash", "showPassingFlashWithThinningStrokeWidth"],
  construct(stage) {
    const wave = new FunctionGraph((x) => 1.2 * Math.sin(1.1 * x), { xRange: [-5.6, 5.6], color: GRAY, strokeWidth: 4 });
    const bright = (): FunctionGraph => wave.copy().setStroke(ACCENT, { width: 12 }) as FunctionGraph;
    const label = (words: string): Text => new Text(words, { fontSize: 36, family: "mono" }).toEdge(UP, 0.6);
    const name = label("showPassingFlash");

    stage.nextSection("The path");
    stage.play(create(wave), { caption: "A wave, drawn in gray." });

    stage.nextSection("Passing flashes");
    stage.play(showPassingFlash(bright(), { timeWidth: 0.25 }), write(name), { runTime: 1.5, caption: "A bright piece of the wave runs along it and is gone." });
    stage.wait(0.3);
    stage.play(showPassingFlashWithThinningStrokeWidth(bright(), { timeWidth: 0.35 }), transform(name, label("showPassingFlashWithThinningStrokeWidth")), {
      runTime: 1.8,
      caption: "This flash is thick at its head and thins along its tail, like a comet.",
    });
    stage.wait(0.6);
  },
};

const signals: Specimen = {
  id: "indication-signals",
  area: "indication",
  title: "A wave, a blink and a broadcast",
  description:
    "The letters of a word rise in turn as a wave passes through them with applyWave, a dot hides and shows twice with blink, once a second, and rings grow out of a circle and fade with broadcast.",
  shows: ["applyWave", "blink", "broadcast"],
  construct(stage) {
    const xs = [-4.4, 0, 4.4];
    // A word of one Text per letter: the wave lifts each letter as it passes, where a single
    // Text, drawn by the browser from the corners of its box, would only lean.
    const word = new Group(...[..."ripple"].map((letter) => new Text(letter, { fontSize: 80 }))).arrange(RIGHT, { buff: 0.04 }).moveTo([xs[0] as number, 0.4, 0]);
    const light = new Dot({ point: [xs[1] as number, 0.4, 0], radius: 0.35, color: ORANGE });
    const source = new Circle({ radius: 1.3, color: TEAL }).moveTo([xs[2] as number, 0.4, 0]);
    const names = ["applyWave", "blink", "broadcast"].map((words, at) => nameUnder(words, xs[at] as number).shift(DOWN));

    stage.nextSection("Three objects");
    stage.play(fadeIn(word), fadeIn(light), create(source), ...names.map((name) => write(name)), { caption: "A word, a dot and a circle." });

    stage.nextSection("Signals");
    stage.play(applyWave(word, { amplitude: 0.35 }), { caption: "A wave passes through the word from left to right, lifting each letter in turn." });
    stage.play(blink(light, { blinks: 2 }), { caption: "The dot hides and shows again, twice, once a second." });
    stage.play(broadcast(source), { caption: "Rings grow out of the circle and fade, one after the other, like a signal." });
    stage.wait(0.6);
  },
};

/** The specimens of the area "indication". */
export const indication: readonly Specimen[] = [pointing, frames, passing, signals];
