// What a timeline needs from outside while it is recorded: a way to measure text, and the
// list of the objects made, so that the state of each can be kept at every step. It is set
// for the time of one recording and read by the objects as they are made.
import type { Mobject } from "./mobject/mobject.ts";

/** A font as the engine names it: a family of the theme, a weight and a slant. */
export interface FontSpec {
  readonly family: "sans" | "mono";
  readonly weight: "normal" | "bold";
  readonly italic: boolean;
}

/** The width of a line of text, in ems of its font. */
export type TextMeasure = (text: string, font: FontSpec) => number;

const NARROW = new Set("iljtfIr.,:;'`|![](){} ".split(""));
const WIDE = new Set("mwMW@%".split(""));

/**
 * The width of a line of text estimated from its characters, with no browser: enough to
 * place a label, and the same on every machine. A page gives a measure of its own, made
 * with a canvas, when it records a timeline.
 *
 * @example
 * estimateText("lonely", { family: "sans", weight: "normal", italic: false }); // about 2.7
 */
export const estimateText: TextMeasure = (text, font) => {
  if (font.family === "mono") return [...text].length * 0.6;
  let width = 0;
  for (const character of text) {
    if (NARROW.has(character)) width += 0.28;
    else if (WIDE.has(character)) width += 0.85;
    else if (character >= "A" && character <= "Z") width += 0.66;
    else if (character >= "0" && character <= "9") width += 0.556;
    else if (character.codePointAt(0)! > 0x2e7f) width += 1;
    else width += 0.53;
  }
  return font.weight === "bold" ? width * 1.06 : width;
};

/** The state of one recording. */
export interface Recording {
  /** Every object made since the recording started, in the order they were made. */
  readonly universe: Mobject[];
  readonly measureText: TextMeasure;
  /** The time of the recording, in seconds, moved by `play` and `wait`. */
  time: number;
}

let recording: Recording | null = null;

/** The recording under way, or null outside one. */
export function currentRecording(): Recording | null {
  return recording;
}

/** The measure of text of the recording under way, or the estimate outside one. */
export function measureText(text: string, font: FontSpec): number {
  return (recording?.measureText ?? estimateText)(text, font);
}

/** Tell the recording under way about a new object. Outside a recording it does nothing. */
export function register(mobject: Mobject): void {
  recording?.universe.push(mobject);
}

/**
 * Run a function as one recording. A recording does not nest: a timeline is recorded from
 * start to end before the next one starts.
 *
 * @throws Error when a recording is already under way.
 */
export function withRecording<T>(state: Recording, run: () => T): T {
  if (recording) throw new Error("A timeline is already being recorded: record one at a time.");
  recording = state;
  try {
    return run();
  } finally {
    recording = null;
  }
}
