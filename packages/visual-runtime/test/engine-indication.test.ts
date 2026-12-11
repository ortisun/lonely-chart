import { describe, expect, test } from "vitest";

import {
  ACCENT,
  type Animation,
  Circle,
  Dot,
  FOREGROUND,
  LEFT,
  Line,
  type Mark,
  type Mobject,
  ORIGIN,
  type PathMark,
  RIGHT,
  Square,
  Text,
  type Timeline,
  UP,
  VGroup,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  rate,
  record,
} from "../src/index.ts";
import { cyclicReplace, fadeTransformPieces, spiralIn, swap } from "../src/animation/extras.ts";
import {
  MAX_FLASHES_PER_SECOND,
  applyWave,
  blink,
  broadcast,
  circumscribe,
  flash,
  flashAround,
  flashUnder,
  focusOn,
  indicate,
  showPassingFlash,
  showPassingFlashWithThinningStrokeWidth,
  wiggle,
} from "../src/animation/indication.ts";

const UNIT = VIEW_HEIGHT / 8;

const marksAt = (timeline: Timeline, time: number): readonly Mark[] => timeline.frameAt(time).marks;

const pathOf = (timeline: Timeline, time: number, key: string): PathMark | undefined => {
  const found = marksAt(timeline, time).find((mark) => mark.key === key);
  return found?.kind === "path" ? found : undefined;
};

/** The numbers of a path's data, as points of the frame. */
const pointsOf = (d: string): Array<[number, number]> => {
  const values = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const pairs: Array<[number, number]> = [];
  for (let at = 0; at + 1 < values.length; at += 2) pairs.push([values[at] as number, values[at + 1] as number]);
  return pairs;
};

/** The center of the box of a path's data, in scene units. */
const centerOf = (d: string): [number, number] => {
  const points = pointsOf(d);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [((Math.min(...xs) + Math.max(...xs)) / 2 - VIEW_WIDTH / 2) / UNIT, (VIEW_HEIGHT / 2 - (Math.min(...ys) + Math.max(...ys)) / 2) / UNIT];
};

const widthOf = (d: string): number => {
  const xs = pointsOf(d).map(([x]) => x);
  return (Math.max(...xs) - Math.min(...xs)) / UNIT;
};

/** The frames at times across a timeline are the same when asked again in another order. */
function expectSameAfterSeeking(timeline: Timeline): void {
  const d = timeline.durationMs;
  const times = [0, d * 0.13, d * 0.25, d * 0.5, d * 0.61, d * 0.75, d * 0.99, d];
  const first = times.map((time) => JSON.stringify(timeline.frameAt(time)));
  for (const at of [7, 2, 5, 0, 6, 3, 1, 4]) {
    expect(JSON.stringify(timeline.frameAt(times[at] as number)), `at ${times[at]} ms`).toBe(first[at]);
  }
}

/** A recording of one animation on one named object on the stage, with what is on the stage after. */
function playOn<T extends Mobject>(make: () => T, animate: (mobject: T) => Animation, options: { add?: boolean } = {}) {
  let after: readonly Mobject[] = [];
  let made!: T;
  const timeline = record((stage) => {
    made = make();
    made.name = "it";
    if (options.add ?? true) stage.add(made);
    stage.play(animate(made));
    after = [...stage.mobjects];
  });
  return { timeline, after, made };
}

describe("indicate", () => {
  test("grows the object and tints it with the accent, then leaves it as it began", () => {
    const { timeline, after, made } = playOn(
      () => new Square({ sideLength: 2 }),
      (square) => indicate(square),
    );
    const start = pathOf(timeline, 0, "it") as PathMark;
    const middle = pathOf(timeline, 500, "it") as PathMark;
    expect(start.stroke).toBe(FOREGROUND);
    expect(middle.stroke).toBe(ACCENT);
    expect(widthOf(middle.d)).toBeCloseTo(2.4, 2);
    expect(widthOf(pathOf(timeline, 250, "it")?.d ?? "")).toBeGreaterThan(2);
    expect(JSON.stringify(marksAt(timeline, 1000))).toBe(JSON.stringify(marksAt(timeline, 0)));
    expect(after).toEqual([made]);
    expectSameAfterSeeking(timeline);
  });

  test("tints a text too, with a paint and a factor of one's own", () => {
    const { timeline } = playOn(
      () => new Text("term"),
      (text) => indicate(text, { scaleFactor: 1.5, color: "#ff0000" }),
    );
    const middle = marksAt(timeline, 500).find((mark) => mark.key === "it");
    expect(middle).toMatchObject({ kind: "text", fill: "#ff0000" });
    expectSameAfterSeeking(timeline);
  });
});

describe("flash", () => {
  test("lines burst from the point and are gone, with nothing of theirs left on the stage", () => {
    const { timeline, after, made } = playOn(
      () => new Dot({ point: [1, 1, 0] }),
      (dot) => flash(dot, { rateFunc: rate.linear }),
    );
    expect(marksAt(timeline, 0).map((mark) => mark.key)).toEqual(["it"]);
    const middle = marksAt(timeline, 500).filter((mark) => mark.key !== "it") as PathMark[];
    expect(middle).toHaveLength(12);
    for (const line of middle) {
      expect(line.stroke).toBe(ACCENT);
      // Each line starts at the flash radius from the point and reaches at most its length beyond.
      for (const [x, y] of pointsOf(line.d)) {
        const reach = Math.hypot((x - VIEW_WIDTH / 2) / UNIT - 1, (VIEW_HEIGHT / 2 - y) / UNIT - 1);
        expect(reach).toBeGreaterThan(0.1 - 1e-2);
        expect(reach).toBeLessThan(0.3 + 1e-2);
      }
    }
    expect(marksAt(timeline, 1000).map((mark) => mark.key)).toEqual(["it"]);
    expect(after).toEqual([made]);
    expectSameAfterSeeking(timeline);
  });

  test("refuses a number of lines that is not a whole number of 1 or more", () => {
    expect(() => flash(ORIGIN, { numLines: 0 })).toThrow("numLines is 0");
    expect(() => flash(ORIGIN, { numLines: 2.5 })).toThrow("numLines is 2.5");
  });
});

describe("focusOn", () => {
  test("a disc closes on the point as it darkens, then is gone", () => {
    const { timeline, after, made } = playOn(
      () => new Dot({ point: [2, 0, 0] }),
      (dot) => focusOn(dot),
    );
    expect(timeline.durationMs).toBe(2000);
    expect(marksAt(timeline, 0).map((mark) => mark.key)).toEqual(["it"]);
    const disc = marksAt(timeline, 1000).find((mark) => mark.key !== "it") as PathMark;
    expect(disc.fill).toBe(ACCENT);
    expect(disc.fillOpacity).toBeCloseTo(0.1, 3);
    // Halfway, the disc is half its size, halfway from the center of the frame to the point.
    expect(centerOf(disc.d)[0]).toBeCloseTo(1, 1);
    expect(marksAt(timeline, 2000).map((mark) => mark.key)).toEqual(["it"]);
    expect(after).toEqual([made]);
    expectSameAfterSeeking(timeline);
  });
});

describe("circumscribe and the flashes around an object", () => {
  test("a window of a rectangle travels around the object and the rectangle leaves", () => {
    const { timeline, after, made } = playOn(
      () => new Square({ sideLength: 2 }),
      (square) => circumscribe(square, { rateFunc: rate.linear }),
    );
    const frame = (time: number) => marksAt(timeline, time).find((mark) => mark.key !== "it") as PathMark | undefined;
    expect(frame(0)).toBeUndefined();
    const middle = frame(500) as PathMark;
    expect(middle.stroke).toBe(ACCENT);
    for (const [x, y] of pointsOf(middle.d)) {
      // On the rectangle 0.1 outside the square of side 2.
      const sx = Math.abs((x - VIEW_WIDTH / 2) / UNIT);
      const sy = Math.abs((VIEW_HEIGHT / 2 - y) / UNIT);
      expect(Math.max(sx, sy)).toBeCloseTo(1.1, 2);
    }
    expect(frame(1000)).toBeUndefined();
    expect(after).toEqual([made]);
    expectSameAfterSeeking(timeline);
  });

  test("a circle goes around the object, and fades in and out on the two halves", () => {
    const { timeline } = playOn(
      () => new Square({ sideLength: 2 }),
      (square) => circumscribe(square, { shape: "circle", fadeIn: true, fadeOut: true, rateFunc: rate.linear }),
    );
    const ring = (time: number) => marksAt(timeline, time).find((mark) => mark.key !== "it") as PathMark | undefined;
    const quarter = ring(250) as PathMark;
    expect(quarter.strokeOpacity).toBeCloseTo(0.5, 3);
    for (const [x, y] of pointsOf(quarter.d).filter((_, at) => at % 3 === 0)) {
      expect(Math.hypot((x - VIEW_WIDTH / 2) / UNIT, (VIEW_HEIGHT / 2 - y) / UNIT)).toBeCloseTo(Math.SQRT2 + 0.1, 2);
    }
    expect(ring(500)?.strokeOpacity).toBeCloseTo(1, 3);
    expect(ring(750)?.strokeOpacity).toBeCloseTo(0.5, 3);
    expect(ring(1000)).toBeUndefined();
    expectSameAfterSeeking(timeline);
  });

  test("a frame drawn and then faded, or faded in and then undone", () => {
    const drawn = playOn(
      () => new Square(),
      (square) => circumscribe(square, { fadeOut: true, rateFunc: rate.linear }),
    ).timeline;
    const other = (timeline: Timeline, time: number) => marksAt(timeline, time).find((mark) => mark.key !== "it") as PathMark | undefined;
    expect(other(drawn, 250)?.strokeOpacity).toBe(1);
    expect(other(drawn, 750)?.strokeOpacity).toBeCloseTo(0.5, 3);
    const undone = playOn(
      () => new Square(),
      (square) => circumscribe(square, { fadeIn: true, rateFunc: rate.linear }),
    ).timeline;
    expect(other(undone, 250)?.strokeOpacity).toBeCloseTo(0.5, 3);
    expect(other(undone, 750)?.strokeOpacity).toBe(1);
    expect((other(undone, 750) as PathMark).d.length).toBeLessThan((other(undone, 500) as PathMark).d.length + 1);
    expectSameAfterSeeking(undone);
  });

  test("refuses a shape it does not draw", () => {
    expect(() => circumscribe(new Square(), { shape: "star" as "circle" })).toThrow('shape is "star"');
  });

  test("flashAround goes around once and flashUnder runs under the object, then both leave", () => {
    for (const make of [flashAround, flashUnder]) {
      const { timeline } = playOn(
        () => new Square({ sideLength: 2 }),
        (square) => make(square),
      );
      const flashMark = (time: number) => marksAt(timeline, time).find((mark) => mark.key !== "it") as PathMark | undefined;
      expect(flashMark(0)).toBeUndefined();
      expect(flashMark(500)?.stroke).toBe(ACCENT);
      expect(flashMark(1000)).toBeUndefined();
      expectSameAfterSeeking(timeline);
    }
    const under = playOn(
      () => new Square({ sideLength: 2 }),
      (square) => flashUnder(square),
    ).timeline;
    const ys = pointsOf((marksAt(under, 500).find((mark) => mark.key !== "it") as PathMark).d).map(([, y]) => (VIEW_HEIGHT / 2 - y) / UNIT);
    for (const y of ys) expect(y).toBeCloseTo(-1.1, 2);
  });
});

describe("passing flashes", () => {
  test("a window travels along the path, and the object leaves whole", () => {
    let line!: Line;
    const timeline = record((stage) => {
      line = new Line(LEFT, RIGHT, { color: ACCENT });
      line.name = "it";
      stage.play(showPassingFlash(line, { timeWidth: 0.5, rateFunc: rate.linear }));
      expect(stage.mobjects).toEqual([]);
    });
    expect(pathOf(timeline, 0, "it")).toBeUndefined();
    const middle = pathOf(timeline, 500, "it") as PathMark;
    // At the middle the window is from 0.25 to 0.75 of the line from -1 to 1.
    const xs = pointsOf(middle.d).map(([x]) => (x - VIEW_WIDTH / 2) / UNIT);
    expect(Math.min(...xs)).toBeCloseTo(-0.5, 2);
    expect(Math.max(...xs)).toBeCloseTo(0.5, 2);
    expect(marksAt(timeline, 1000)).toEqual([]);
    timeline.seek(1000);
    expect(line.getStart()[0]).toBeCloseTo(-1, 9);
    expect(line.getEnd()[0]).toBeCloseTo(1, 9);
    expectSameAfterSeeking(timeline);
  });

  test("a flash that thins is copies of the path from thin to thick, all gone at the end", () => {
    const timeline = record((stage) => {
      const curve = new Circle({ strokeWidth: 8 });
      stage.play(showPassingFlashWithThinningStrokeWidth(curve, { timeWidth: 0.4, nSegments: 5, rateFunc: rate.linear }));
      expect(stage.mobjects).toEqual([]);
    });
    const middle = marksAt(timeline, 500) as PathMark[];
    expect(middle.length).toBeGreaterThanOrEqual(3);
    expect(middle.length).toBeLessThanOrEqual(5);
    const widths = middle.map((mark) => mark.strokeWidth);
    expect(Math.max(...widths)).toBeGreaterThan(Math.min(...widths));
    expect(marksAt(timeline, 1000)).toEqual([]);
    expectSameAfterSeeking(timeline);
  });

  test("refuses an object with no path, and a thinning flash of fewer than two copies", () => {
    expect(() => showPassingFlash(new Text("no path"))).toThrow("has no path");
    expect(() => showPassingFlashWithThinningStrokeWidth(new Circle(), { nSegments: 1 })).toThrow("nSegments is 1");
  });
});

describe("wiggle and applyWave", () => {
  test("wiggle swings the object and leaves it as it began", () => {
    const { timeline } = playOn(
      () => new Square({ sideLength: 2 }),
      (square) => wiggle(square),
    );
    expect(timeline.durationMs).toBe(2000);
    expect(pathOf(timeline, 300, "it")?.d).not.toBe(pathOf(timeline, 0, "it")?.d);
    expect(widthOf(pathOf(timeline, 1000, "it")?.d ?? "")).toBeGreaterThan(2);
    expect(pathOf(timeline, 2000, "it")?.d).toBe(pathOf(timeline, 0, "it")?.d);
    expectSameAfterSeeking(timeline);
  });

  test("a wave pushes the points up as it passes from left to right, and the object comes back", () => {
    const { timeline } = playOn(
      () => new Line([-2, 0, 0], [2, 0, 0]),
      (line) => applyWave(line, { amplitude: 0.5, rateFunc: rate.linear }),
    );
    const highest = (time: number) => Math.max(...pointsOf(pathOf(timeline, time, "it")?.d ?? "").map(([, y]) => (VIEW_HEIGHT / 2 - y) / UNIT));
    expect(highest(0)).toBeCloseTo(0, 6);
    expect(highest(1000)).toBeGreaterThan(0.2);
    expect(highest(2000)).toBeCloseTo(0, 6);
    expectSameAfterSeeking(timeline);
  });

  test("a wave refuses a length of 0 and a number of ripples that is not whole", () => {
    expect(() => applyWave(new Square(), { timeWidth: 0 })).toThrow("timeWidth");
    expect(() => applyWave(new Square(), { ripples: 1.5 })).toThrow("ripples is 1.5");
  });
});

describe("blink", () => {
  test("hides and shows the object by its times, and ends seen", () => {
    const { timeline, after, made } = playOn(
      () => new Dot(),
      (dot) => blink(dot, { blinks: 2 }),
    );
    expect(timeline.durationMs).toBe(2500);
    const seen = (time: number) => pathOf(timeline, time, "it") !== undefined;
    expect([250, 750, 1250, 1750, 2250, 2500].map(seen)).toEqual([true, false, true, false, true, true]);
    expect(after).toEqual([made]);
    expectSameAfterSeeking(timeline);
  });

  test("with hideAtEnd it ends hidden, off the stage, and whole again", () => {
    const { timeline, after, made } = playOn(
      () => new Dot(),
      (dot) => blink(dot, { hideAtEnd: true }),
    );
    expect(timeline.durationMs).toBe(1000);
    expect(marksAt(timeline, 1000)).toEqual([]);
    expect(after).toEqual([]);
    timeline.seek(1000);
    expect(made.fillOpacity).toBe(1);
  });

  test(`refuses to flash more than ${MAX_FLASHES_PER_SECOND} times a second, however it is played`, () => {
    expect(() => blink(new Dot(), { timeOn: 0.1, timeOff: 0.1 })).toThrow("WCAG 2.3.1");
    expect(() => record((stage) => stage.play(blink(new Dot(), { blinks: 3 }), { runTime: 1 }))).toThrow("flash 3.5 times a second");
    expect(() => blink(new Dot(), { timeOn: 1 / 6, timeOff: 1 / 6 })).not.toThrow();
    expect(() => blink(new Dot(), { timeOn: -1 })).toThrow("0 or more seconds");
    expect(() => blink(new Dot(), { blinks: 0 })).toThrow("blinks is 0");
  });
});

describe("broadcast", () => {
  test("copies grow from the point one after the other and fade, then all leave", () => {
    let circle!: Circle;
    const timeline = record((stage) => {
      circle = new Circle({ radius: 2, color: ACCENT });
      stage.play(broadcast(circle, { nMobs: 3, focalPoint: [1, 0, 0] }));
      expect(stage.mobjects).toEqual([]);
    });
    expect(timeline.durationMs).toBe(3000);
    expect(marksAt(timeline, 0)).toEqual([]);
    const early = marksAt(timeline, 300) as PathMark[];
    expect(early.length).toBeGreaterThanOrEqual(1);
    const middle = marksAt(timeline, 1500) as PathMark[];
    expect(middle.length).toBe(3);
    // The first copy is ahead: larger and fainter than the last.
    expect(widthOf((middle[0] as PathMark).d)).toBeGreaterThan(widthOf((middle[2] as PathMark).d));
    expect((middle[0] as PathMark).strokeOpacity).toBeLessThan((middle[2] as PathMark).strokeOpacity);
    expect(centerOf((middle[0] as PathMark).d)[0]).toBeCloseTo(1, 2);
    expect(marksAt(timeline, 3000)).toEqual([]);
    expectSameAfterSeeking(timeline);
  });

  test("refuses a number of copies that is not a whole number of 1 or more", () => {
    expect(() => broadcast(new Circle(), { nMobs: 0 })).toThrow("nMobs is 0");
  });
});

describe("objects that take each other's places", () => {
  const three = () => {
    const shapes = [-2, 0, 2].map((x, at) => {
      const dot = new Dot({ point: [x, 0, 0] });
      dot.name = `d${at}`;
      return dot;
    });
    return shapes;
  };

  test("cyclicReplace moves each to the place of the next along arcs, and they stay themselves", () => {
    let dots: Dot[] = [];
    const timeline = record((stage) => {
      dots = three();
      stage.add(...dots);
      stage.play(cyclicReplace(...dots, { rateFunc: rate.linear }));
      expect(stage.mobjects).toEqual(dots);
    });
    const center = (time: number, key: string) => centerOf(pathOf(timeline, time, key)?.d ?? "");
    expect(center(0, "d0")[0]).toBeCloseTo(-2, 2);
    expect(center(1000, "d0")[0]).toBeCloseTo(0, 2);
    expect(center(1000, "d1")[0]).toBeCloseTo(2, 2);
    expect(center(1000, "d2")[0]).toBeCloseTo(-2, 2);
    // Along an arc, not straight.
    expect(Math.abs(center(500, "d0")[1])).toBeGreaterThan(0.1);
    expectSameAfterSeeking(timeline);
  });

  test("swap exchanges two places, and fewer than two objects is an error", () => {
    const timeline = record((stage) => {
      const [a, , c] = three() as [Dot, Dot, Dot];
      stage.add(a, c);
      stage.play(swap(a, c));
    });
    expect(centerOf(pathOf(timeline, 1000, "d0")?.d ?? "")[0]).toBeCloseTo(2, 2);
    expect(centerOf(pathOf(timeline, 1000, "d2")?.d ?? "")[0]).toBeCloseTo(-2, 2);
    expect(() => cyclicReplace(new Dot())).toThrow("given 1");
  });

  test("fadeTransformPieces fades each piece into a piece of the other, which stays alone", () => {
    let target!: VGroup;
    const timeline = record((stage) => {
      const from = new VGroup(new Square({ sideLength: 1 }).shift(LEFT), new Square({ sideLength: 1 }).shift(RIGHT));
      target = new VGroup(new Circle({ radius: 0.3 }).shift([-2, 1, 0]), new Circle({ radius: 0.3 }).shift(UP), new Circle({ radius: 0.3 }).shift([2, 1, 0]));
      from.name = "from";
      target.name = "to";
      stage.add(from);
      stage.play(fadeTransformPieces(from, target, { rateFunc: rate.linear }));
      expect(stage.mobjects).toEqual([target]);
    });
    const keys = (time: number) =>
      marksAt(timeline, time)
        .map((mark) => mark.key.split("/")[0])
        .filter((key, at, all) => all.indexOf(key) === at);
    expect(keys(0)).toEqual(["from"]);
    expect(keys(500).sort()).toEqual(["from", "to"]);
    expect(keys(1000)).toEqual(["to"]);
    const middle = marksAt(timeline, 500).find((mark) => mark.key === "to/0") as PathMark;
    expect(middle.strokeOpacity).toBeCloseTo(0.5, 3);
    expectSameAfterSeeking(timeline);
  });

  test("spiralIn brings each piece from far out along a turn, to its place", () => {
    const timeline = record((stage) => {
      const group = new VGroup(new Dot({ point: LEFT }), new Dot({ point: RIGHT }));
      group.name = "group";
      stage.play(spiralIn(group, { rateFunc: rate.linear }));
    });
    expect(marksAt(timeline, 0)).toEqual([]);
    const at = (time: number) => centerOf(pathOf(timeline, time, "group/0")?.d ?? "");
    expect(Math.hypot(...at(500))).toBeGreaterThan(2);
    expect(at(1000)[0]).toBeCloseTo(-1, 2);
    expect(at(1000)[1]).toBeCloseTo(0, 2);
    expect(pathOf(timeline, 1000, "group/0")?.fillOpacity).toBe(1);
    expectSameAfterSeeking(timeline);
    expect(() => spiralIn(new Dot(), { fadeInFraction: 2 })).toThrow("fadeInFraction");
    expect(() => spiralIn(new Dot(), { scaleFactor: -1 })).toThrow("scaleFactor");
  });
});
