import { beforeAll, describe, expect, test } from "vitest";

import { transformMatchingShapes, transformMatchingStrings, transformMatchingTex } from "../src/animation/matching.ts";
import { type TexRenderer, renderTex } from "../src/environment.ts";
import {
  ACCENT,
  BLUE,
  Circle,
  DOWN,
  FOREGROUND,
  Line,
  type Mark,
  ORANGE,
  type PathMark,
  RIGHT,
  Square,
  Text,
  UP,
  VMobject,
  record,
  transform,
  write,
} from "../src/index.ts";
import { Brace, BraceBetweenPoints, BraceLabel, BraceText, braceOutline } from "../src/mobject/brace.ts";
import { DecimalMatrix, IntegerMatrix, Matrix, MobjectMatrix, bracketOutline } from "../src/mobject/matrix.ts";
import type { Mobject } from "../src/mobject/mobject.ts";
import { DecimalTable, IntegerTable, MathTable, Table } from "../src/mobject/table.ts";
import { BulletedList, MathTex, SingleStringMathTex, Tex, TexPart, Title } from "../src/mobject/tex.ts";
import { MAX_TEX_LENGTH, createMathJaxRenderer } from "../src/tex/mathjax.ts";

let tex: TexRenderer;

beforeAll(async () => {
  tex = await createMathJaxRenderer();
});

/** Run a function inside a recording with the TeX renderer, and give what it returns. */
function within<T>(make: () => T): T {
  let result: T | undefined;
  record(() => {
    result = make();
  }, { tex });
  return result as T;
}

const paths = (marks: readonly Mark[], prefix: string): PathMark[] => marks.filter((mark): mark is PathMark => mark.kind === "path" && mark.key.startsWith(prefix));

describe("the MathJax adapter", () => {
  test("typesets x squared as two glyphs with outlines, placed, and a size in ems", () => {
    const result = tex.render("x^2", true);
    expect(result.glyphs.map((glyph) => glyph.identity)).toEqual(["𝑥", "2"]);
    const [x, two] = result.glyphs;
    expect(x?.points.length).toBeGreaterThan(20);
    expect((x?.points.length ?? 1) % 4).toBe(0);
    // The exponent is smaller, to the right and raised.
    const box = (glyph: typeof x) => {
      const xs = glyph?.points.map((point) => point[0]) ?? [];
      const ys = glyph?.points.map((point) => point[1]) ?? [];
      return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) };
    };
    expect(box(two).left).toBeGreaterThan(box(x).right - 0.01);
    expect(box(two).bottom).toBeGreaterThan(0.2);
    expect(box(two).top - box(two).bottom).toBeLessThan(box(x).top - box(x).bottom + 0.3);
    expect(result.width).toBeCloseTo(1.0086, 3);
    expect(result.height).toBeCloseTo(0.8839, 3);
    expect(result.depth).toBeCloseTo(0.011, 3);
    expect(x?.transform).toEqual([0.001, 0, 0, 0.001, 0, 0]);
  });

  test("draws the bar of a fraction as a rule", () => {
    const result = tex.render("\\frac{a}{b}", true);
    const rules = result.glyphs.filter((glyph) => glyph.identity === "rule");
    expect(rules).toHaveLength(1);
    const ys = rules[0]?.points.map((point) => point[1]) ?? [];
    // The bar sits on the axis of the formula, a quarter of an em above the baseline.
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(0.25, 1);
  });

  test("gives the same letter the same identity in two formulas, and another to another variant", () => {
    const first = tex.render("x + 1", true).glyphs[0];
    const second = tex.render("\\frac{1}{x}", true).glyphs.find((glyph) => glyph.character === first?.character);
    expect(second?.identity).toBe(first?.identity);
    expect(tex.render("\\mathrm{x}", true).glyphs[0]?.identity).toBe("x");
    expect(tex.render("\\mathbb{R}", true).glyphs[0]?.identity).toBe("ℝ");
  });

  test("turns a TeX error into an error that quotes MathJax and the TeX", () => {
    expect(() => tex.render("\\frac{a}{", true)).toThrow('MathJax cannot read the TeX "\\frac{a}{": Missing close brace');
    expect(() => tex.render("\\nosuchmacro", true)).toThrow("Undefined control sequence \\nosuchmacro");
    expect(() => tex.render("x".repeat(MAX_TEX_LENGTH + 1), true)).toThrow("more than the 10000");
    expect(() => tex.render("\\text{中}", true)).toThrow('the character "中"');
  });

  test("refuses the commands of TeX that would put a link or a style in the drawing", () => {
    for (const command of ["\\href{javascript:alert(1)}{x}", "\\style{color:red}{x}", "\\cssId{a}{x}", "a + \\href {https://example.com}{b}"]) {
      expect(() => tex.render(command, true), command).toThrow("a link, a style or an id");
    }
    // \hrefx is another command, and \class marks the parts of a formula.
    expect(() => tex.render("\\hrefx", true)).toThrow("Undefined control sequence");
    expect(tex.render("\\class{part}{x}", true).glyphs.length).toBeGreaterThan(0);
  });

  test("names a file of glyphs that was not loaded", async () => {
    const small = await createMathJaxRenderer({ fontFiles: [] });
    expect(() => small.render("\\text{Ж}", true)).toThrow(/needs the glyphs of "cyrillic", which were not loaded/);
    await expect(createMathJaxRenderer({ fontFiles: ["klingon" as never] })).rejects.toThrow("not a file of glyphs");
  });
});

describe("formulas", () => {
  test("MathTex of three strings has three parts, left to right, a line high at 48", () => {
    const sum = within(() => new MathTex("a", "+", "b"));
    const parts = sum.getParts();
    expect(parts.map((part) => part.texString)).toEqual(["a", "+", "b"]);
    expect(parts.map((part) => part.getGlyphs().length)).toEqual([1, 1, 1]);
    const xs = parts.map((part) => part.getX());
    expect(xs[0]).toBeLessThan(xs[1] as number);
    expect(xs[1]).toBeLessThan(xs[2] as number);
    // One em is 0.48 scene units: the b rises about 0.7 em, the formula is centered.
    expect(sum.getHeight()).toBeGreaterThan(0.25);
    expect(sum.getHeight()).toBeLessThan(0.45);
    expect(Math.abs(sum.getX())).toBeLessThan(1e-9);
    expect(within(() => new MathTex("a", "+", "b", { fontSize: 96 })).getHeight()).toBeCloseTo(sum.getHeight() * 2, 6);
    const glyph = parts[0]?.getGlyphs()[0];
    expect(glyph?.fillOpacity).toBe(1);
    expect(glyph?.strokeWidth).toBe(0);
    expect(glyph?.fillPaint).toBe(FOREGROUND);
  });

  test("colors parts by their TeX, and finds them", () => {
    const formula = within(() => new MathTex("x", "+", "y", "=", "x^2", { texToColorMap: { y: ORANGE } }));
    formula.setColorByTex("x", BLUE);
    expect(formula.getPartsByTex("x").submobjects).toHaveLength(2);
    expect(formula.getPartByTex("x^2", { substring: false })?.getGlyphs()[0]?.fillPaint).toBe(BLUE);
    expect(formula.getPartByTex("y")?.getGlyphs()[0]?.fillPaint).toBe(ORANGE);
    expect(formula.getPartByTex("+")?.getGlyphs()[0]?.fillPaint).toBe(FOREGROUND);
    expect(formula.indexOfPart(formula.getPartByTex("=") as TexPart)).toBe(3);
    expect(formula.indexOfPartByTex("y")).toBe(2);
    expect(formula.getPartByTex("z")).toBeNull();
    expect(() => formula.indexOfPart(new Circle())).toThrow("not a part of this formula");
  });

  test("isolates substrings, even inside a fraction, and splits at double braces", () => {
    const derivative = within(() => new MathTex("\\frac{d}{dx} x^2 = 2x", { substringsToIsolate: ["x"] }));
    const xs = derivative.getPartsByTex("x", { substring: false }).submobjects;
    expect(xs).toHaveLength(3);
    for (const part of xs) expect((part as TexPart).getGlyphs().map((glyph) => glyph.texId)).toEqual(["𝑥"]);
    // Every glyph of the formula is in one part, and the bar of the fraction is in the part that opens it.
    expect(derivative.getGlyphs()).toHaveLength(within(() => new SingleStringMathTex("\\frac{d}{dx} x^2 = 2x")).getGlyphs().length);
    expect(derivative.getParts()[0]?.getGlyphs().some((glyph) => glyph.texId === "rule")).toBe(true);
    const aligned = within(() => new MathTex("\\begin{aligned} a &=", "b \\end{aligned}"));
    expect(aligned.getParts()[1]?.getGlyphs().map((glyph) => glyph.texId)).toEqual(["𝑏"]);
    const braces = within(() => new MathTex("{{ a^2 }} + {{ b^2 }} = {{ c^2 }}"));
    expect(braces.getParts().map((part) => part.texString.trim())).toEqual(["a^2", "+", "b^2", "=", "c^2"]);
  });

  test("keeps the spacing of a part wrapped alone", () => {
    const whole = within(() => new SingleStringMathTex("a + b = \\sum_i c_i"));
    const parted = within(() => new MathTex("a", "+", "b", "=", "\\sum_i", "c_i"));
    expect(parted.getWidth()).toBeCloseTo(whole.getWidth(), 6);
  });

  test("Tex typesets text with math between dollars, and Title and BulletedList are made of it", () => {
    const sentence = within(() => new Tex("The area is ", "$\\pi r^2$"));
    expect(sentence.getParts()[0]?.getGlyphs().map((glyph) => glyph.texId).join("")).toBe("Theareais");
    expect(sentence.getParts()[1]?.getGlyphs().map((glyph) => glyph.texId).join("")).toBe("𝜋𝑟2");
    const title = within(() => new Title("Fourier"));
    expect(title.underline).not.toBeNull();
    expect(title.getTop()[1]).toBeCloseTo(4 - 0.5, 6);
    const list = within(() => new BulletedList("One", "Two", "Three"));
    expect(list.getItems()).toHaveLength(3);
    expect(list.getItems()[0]?.getY()).toBeGreaterThan(list.getItems()[1]?.getY() as number);
    list.fadeAllBut("Two");
    expect(list.getItems()[0]?.getGlyphs()[0]?.fillOpacity).toBe(0.5);
    expect(list.getItems()[1]?.getGlyphs()[0]?.fillOpacity).toBe(1);
  });

  test("a glyph keeps its identity in a copy", () => {
    const formula = within(() => new MathTex("x^2"));
    const copy = formula.copy();
    expect(copy.getGlyphs().map((glyph) => glyph.texId)).toEqual(formula.getGlyphs().map((glyph) => glyph.texId));
    expect(copy.getGlyphs()[0]).not.toBe(formula.getGlyphs()[0]);
  });

  test("refuses a formula without a renderer, and a TeX error, with what to do", () => {
    expect(() => record(() => new MathTex("x"))).toThrow("give record a TeX renderer: `record(construct, { tex: await createMathJaxRenderer() })`");
    expect(() => new MathTex("x")).toThrow("give record a TeX renderer");
    expect(() => renderTex("x", true)).toThrow("none is");
    expect(() => within(() => new MathTex("\\frac{1}{"))).toThrow("Missing close brace");
    // A renderer that reads the TeX but not the classes that mark the parts.
    const plainOnly: TexRenderer = {
      render: (source) => {
        if (source.includes("\\class")) throw new Error("no \\class here");
        return { glyphs: [], width: 0, height: 0, depth: 0 };
      },
    };
    expect(() => record(() => new MathTex("a", "b"), { tex: plainOnly })).toThrow('The parts of the formula "a b" cannot be told apart (no \\class here)');
  });
});

describe("formulas on a timeline", () => {
  test("write draws a formula, and the same time gives the same frame after seeking", () => {
    const timeline = record((stage) => {
      const formula = new MathTex("e^{i\\pi}", "+", "1", "=", "0");
      formula.name = "euler";
      stage.play(write(formula, { runTime: 2 }));
      stage.wait(0.5);
    }, { tex });
    expect(paths(timeline.frameAt(0).marks, "euler")).toHaveLength(0);
    const whole = paths(timeline.frameAt(2500).marks, "euler");
    expect(whole).toHaveLength(7);
    for (const mark of whole) expect(mark.fillOpacity).toBe(1);
    const times = [0, 400, 1000, 1700, 2000, 2400];
    const first = times.map((time) => JSON.stringify(timeline.frameAt(time)));
    for (const time of [...times].reverse()) expect(JSON.stringify(timeline.frameAt(time)), `at ${time} ms`).toBe(first[times.indexOf(time)]);
    // Halfway, some glyphs are outlined and none is filled yet: write outlines, then fills.
    const early = paths(timeline.frameAt(400).marks, "euler");
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.strokeWidth > 0)).toBe(true);
  });

  test("transformMatchingTex moves the parts that match, fades the rest, and leaves the target", () => {
    let before!: MathTex;
    let after!: MathTex;
    const timeline = record((stage) => {
      before = new MathTex("x", "+", "2", "=", "5");
      before.name = "before";
      after = new MathTex("x", "=", "5", "-", "2").shift(DOWN);
      after.name = "after";
      stage.add(before);
      stage.play(transformMatchingTex(before, after));
    }, { tex });
    const partOf = (roots: readonly Mobject[], texString: string): TexPart | undefined =>
      roots.flatMap((root) => root.getFamily()).find((member): member is TexPart => member instanceof TexPart && member.texString === texString);
    const startX = (partOf(timeline.seek(0), "x") as TexPart).getCenter();
    const endX = after.getPartByTex("x")?.getCenter() as readonly number[];
    const middle = timeline.seek(500);
    expect(middle).not.toContain(before);
    expect(middle).not.toContain(after);
    const movingX = (partOf(middle, "x") as TexPart).getCenter();
    expect(movingX[1]).toBeLessThan(startX[1] - 0.1);
    expect(movingX[1]).toBeGreaterThan((endX[1] as number) + 0.1);
    const plus = partOf(middle, "+")?.getGlyphs()[0]?.fillOpacity as number;
    const minus = partOf(middle, "-")?.getGlyphs()[0]?.fillOpacity as number;
    expect(plus).toBeGreaterThan(0);
    expect(plus).toBeLessThan(1);
    expect(minus).toBeGreaterThan(0);
    expect(minus).toBeLessThan(1);
    expect(timeline.seek(1000)).toEqual([after]);
    const keys = timeline.frameAt(1000).marks.map((mark) => mark.key);
    expect(keys.every((key) => key.startsWith("after/"))).toBe(true);
    expect(keys).toHaveLength(5);
    // The source is left as it was, so it can be shown again.
    expect(before.getPartByTex("x")?.getCenter()[1]).toBeCloseTo(startX[1], 9);
    expect(JSON.stringify(timeline.frameAt(500))).toBe(JSON.stringify(timeline.frameAt(500)));
  });

  test("transformMatchingShapes and transformMatchingStrings match glyphs without parts", () => {
    const timeline = record((stage) => {
      const a = new MathTex("a+b");
      const b = new MathTex("b+a").shift(UP);
      stage.add(a);
      stage.play(transformMatchingShapes(a, b));
      const c = new MathTex("e^{i\\pi}+1=0");
      const d = new MathTex("e^{i\\pi}=-1").shift(DOWN);
      stage.add(c);
      stage.play(transformMatchingStrings(c, d));
    }, { tex });
    expect(timeline.durationMs).toBe(2000);
    // Halfway through the shapes, every glyph is moving: none fades, since all three match.
    const glyphs = timeline.seek(500).flatMap((root) => root.familyWithPoints());
    expect(glyphs).toHaveLength(3);
    expect(glyphs.every((glyph) => glyph instanceof VMobject && glyph.fillOpacity === 1)).toBe(true);
  });

  test("transform turns one formula into another through shapes in between", () => {
    let source!: MathTex;
    let target!: MathTex;
    const timeline = record((stage) => {
      source = new MathTex("a+b");
      source.name = "formula";
      target = new MathTex("\\frac{c}{d}").shift([2, 0, 0]);
      stage.add(source);
      stage.play(transform(source, target));
    }, { tex });
    timeline.seek(0);
    const startWidth = source.getWidth();
    timeline.seek(1000);
    expect(source.getWidth()).toBeCloseTo(target.getWidth(), 6);
    expect(source.getHeight()).toBeCloseTo(target.getHeight(), 6);
    const middle = paths(timeline.frameAt(500).marks, "formula");
    const end = paths(timeline.frameAt(1000).marks, "formula");
    expect(middle.map((mark) => mark.d)).not.toEqual(end.map((mark) => mark.d));
    timeline.seek(500);
    const width = source.getWidth();
    expect(width).not.toBeCloseTo(startWidth, 3);
  });
});

describe("braces", () => {
  test("a brace spans the side of an object, below it by its buff, and is as thick when longer", () => {
    const short = new Square({ sideLength: 2 });
    const brace = new Brace(short);
    expect(brace.getLeft()[0]).toBeCloseTo(-1, 1);
    expect(brace.getRight()[0]).toBeCloseTo(1, 1);
    expect(brace.getTop()[1]).toBeCloseTo(-1 - 0.2, 2);
    expect(brace.getDirection()[1]).toBeCloseTo(-1, 1);
    expect(brace.getTip()[0]).toBeCloseTo(0, 9);
    const long = new Brace(new Line([-5, 0, 0], [5, 0, 0]));
    expect(long.getWidth()).toBeCloseTo(10, 1);
    expect(long.getHeight()).toBeCloseTo(brace.getHeight(), 9);
    expect(braceOutline(3).points.length).toBe(braceOutline(30).points.length);
    expect(brace.fillOpacity).toBe(1);
    expect(brace.strokeWidth).toBe(0);
    // The square is not changed by being measured.
    expect(short.getCenter()).toEqual([0, 0, 0]);
  });

  test("a brace on another side points that way, and puts a label at its tip", () => {
    const square = new Square({ sideLength: 2 });
    const right = new Brace(square, { direction: RIGHT });
    expect(right.getLeft()[0]).toBeCloseTo(1.2, 2);
    expect(right.getDirection()[0]).toBeCloseTo(1, 1);
    const label = right.getText("side");
    expect(label).toBeInstanceOf(Text);
    expect(label.getLeft()[0]).toBeGreaterThan(right.getTip()[0]);
    const between = new BraceBetweenPoints([-2, 0, 0], [2, 0, 0]);
    expect(between.getTip()[1]).toBeLessThan(0);
    const text = new BraceText(square, "two units", { direction: UP });
    expect(text.label.getY()).toBeGreaterThan(text.brace.getY());
    const formula = within(() => new BraceLabel(new Square(), "x^2", { direction: DOWN }));
    expect(formula.label).toBeInstanceOf(MathTex);
    expect(formula.label.getY()).toBeLessThan(formula.brace.getY());
    expect(() => new Brace(square, { direction: [0, 0, 0] })).toThrow("not zero");
  });

  test("braces, matrices and tables of native text need no TeX renderer", () => {
    expect(() =>
      record((stage) => {
        const square = new Square();
        stage.add(square, new BraceText(square, "side"), new Matrix([[1, 2]]), new Table([["a"]]));
        stage.play(write(new Brace(square).getText("text")));
      }),
    ).not.toThrow();
  });
});

describe("matrices", () => {
  test("a matrix of native text has its rows, columns, entries and brackets", () => {
    const matrix = new Matrix([
      [1, -2, 3],
      [4, 5, 6],
    ]);
    expect(matrix.getRows()).toHaveLength(2);
    expect(matrix.getColumns()).toHaveLength(3);
    const entries = matrix.getEntries().submobjects as Text[];
    expect(entries.map((entry) => entry.text)).toEqual(["1", "−2", "3", "4", "5", "6"]);
    const [left, right] = matrix.getBrackets().submobjects;
    expect(left?.getRight()[0]).toBeLessThan(matrix.getEntries().getLeft()[0]);
    expect(right?.getLeft()[0]).toBeGreaterThan(matrix.getEntries().getRight()[0]);
    expect(left?.getHeight()).toBeCloseTo(matrix.getEntries().getHeight() + 0.5, 6);
    // Columns line up on the right, rows go down.
    const columns = matrix.getColumns();
    expect(columns[0]?.submobjects[0]?.getRight()[0]).toBeCloseTo(columns[0]?.submobjects[1]?.getRight()[0] as number, 9);
    expect(matrix.getRows()[0]?.getY()).toBeGreaterThan(matrix.getRows()[1]?.getY() as number);
    matrix.setColumnColors(BLUE, ORANGE);
    expect((columns[0]?.submobjects[0] as Text).fillPaint).toBe(BLUE);
    expect((columns[2]?.submobjects[0] as Text).fillPaint).toBe(FOREGROUND);
    matrix.setRowColors(FOREGROUND, ACCENT);
    expect((columns[1]?.submobjects[1] as Text).fillPaint).toBe(ACCENT);
    expect(() => new Matrix([[1, 2], [3]])).toThrow("rows of one length");
    // A copy answers with its own entries and brackets.
    const copy = matrix.copy();
    expect(copy.getBrackets().submobjects[0]).not.toBe(matrix.getBrackets().submobjects[0]);
    expect(copy.getEntries().submobjects[0]).not.toBe(matrix.getEntries().submobjects[0]);
  });

  test("a matrix of TeX, of integers, of decimals and of objects", () => {
    const tex = within(() => new Matrix([["a", "\\frac{1}{2}"], ["c", "d"]], { elementToMobject: "tex", leftBracket: "(", rightBracket: ")" }));
    expect(tex.getEntries().submobjects.every((entry) => entry instanceof MathTex)).toBe(true);
    expect(tex.getColumns()[1]?.submobjects).toHaveLength(2);
    expect((new IntegerMatrix([[1, 20]]).getEntries().submobjects[1] as Text).text).toBe("20");
    expect((new DecimalMatrix([[3.14159]]).getEntries().submobjects[0] as Text).text).toBe("3.1");
    const objects = new MobjectMatrix([[new Circle({ radius: 0.2 })], [new Square({ sideLength: 0.4 })]], { leftBracket: "{", rightBracket: "|" });
    expect(objects.getRows()).toHaveLength(2);
    for (const kind of ["[", "]", "(", ")", "|", "{", "}"] as const) {
      const outline = bracketOutline(kind, 2);
      expect(Math.min(...outline.map((point) => point[0]))).toBeCloseTo(0, 9);
      expect(Math.max(...outline.map((point) => point[1])) - Math.min(...outline.map((point) => point[1]))).toBeCloseTo(2, 1);
    }
  });
});

describe("tables", () => {
  test("a table of native text has its rows, columns, cells, labels and lines", () => {
    const table = new Table(
      [
        ["1", "2"],
        ["3", "4"],
      ],
      { rowLabels: ["a", "b"], colLabels: ["x", "y"] },
    );
    expect(table.getRows()).toHaveLength(3);
    expect(table.getColumns()).toHaveLength(3);
    expect((table.getEntries([2, 2]) as Text).text).toBe("1");
    expect((table.getEntries([3, 3]) as Text).text).toBe("4");
    expect(table.getEntriesWithoutLabels().submobjects.map((entry) => (entry as Text).text)).toEqual(["1", "2", "3", "4"]);
    expect(table.getRowLabels().submobjects.map((entry) => (entry as Text).text)).toEqual(["a", "b"]);
    expect(table.getColLabels().submobjects.map((entry) => (entry as Text).text)).toEqual(["x", "y"]);
    expect(table.getHorizontalLines().submobjects).toHaveLength(2);
    expect(table.getVerticalLines().submobjects).toHaveLength(2);
    const cell = table.getCell([2, 2]);
    const one = table.getEntries([2, 2]);
    expect(cell.getLeft()[0]).toBeLessThan(one.getLeft()[0]);
    expect(cell.getRight()[0]).toBeGreaterThan(one.getRight()[0]);
    expect(cell.getTop()[1]).toBeGreaterThan(one.getTop()[1]);
    expect(cell.getBottom()[1]).toBeLessThan(one.getBottom()[1]);
    table.addHighlightedCell([2, 2]);
    expect((table.submobjects[0] as VMobject).fillPaint).toBe(ACCENT);
    expect(() => table.getCell([4, 1])).toThrow("no cell at [4, 1]");
    const outer = new Table([["1", "2"]], { includeOuterLines: true });
    expect(outer.getHorizontalLines().submobjects).toHaveLength(2);
    expect(outer.getVerticalLines().submobjects).toHaveLength(3);
  });

  test("tables of integers, of decimals and of TeX", () => {
    expect((new IntegerTable([[1, 2]]).getEntries([1, 2]) as Text).text).toBe("2");
    expect((new DecimalTable([[0.25]]).getEntries([1, 1]) as Text).text).toBe("0.3");
    const math = within(() => new MathTable([["x^2", "2x"]], { colLabels: ["f", "f'"] }));
    expect(math.getRows()).toHaveLength(2);
    expect(math.getEntries([2, 1])).toBeInstanceOf(MathTex);
    const timeline = record((stage) => {
      const table = new Table([["a", "b"]], { colLabels: ["x", "y"] });
      stage.play(table.create());
    });
    expect(timeline.durationMs).toBeGreaterThan(0);
  });
});
