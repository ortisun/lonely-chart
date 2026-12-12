// The TeX adapter: MathJax 4 typesets a formula as SVG, and this module reads that SVG back
// into glyph outlines of cubic curves, which the engine draws, colors and morphs like any
// shape. It is the only module that imports MathJax, and it is a subpath of its own
// (`@lonely-chart/visual-runtime/mathjax`), so a page that draws no formula loads none of it.
//
// MathJax is loaded once, asynchronously, with the font files a formula commonly needs; from
// then on `render` is synchronous, so `record` stays synchronous. It uses MathJax's lite
// adaptor, a document model in plain JavaScript, so it runs the same in Node and in a browser,
// with no DOM. What MathJax draws that has no outline (a character its font lacks, a stroked
// ellipse) is refused with an error that names it, never dropped.
import type { Affine } from "../marks.ts";
import { type Points, parseSvgPath } from "../math/bezier.ts";
import type { Vec3 } from "../math/vec.ts";
import type { TexGlyphOutline, TexRenderer, TypesetTex } from "../environment.ts";

/** The most characters a TeX string may have: a formula longer than this is refused. */
export const MAX_TEX_LENGTH = 10_000;

/** How many typeset formulas a renderer keeps, so that copies and transforms do not typeset again. */
const CACHE_SIZE = 512;

/** The units of the font of MathJax in one em. */
const UNITS_PER_EM = 1000;

/** The width MathJax gives the lines of a table and of a frame when it names none, in units of the font. */
const TABLE_LINE = 70;

/**
 * The files of glyphs of the MathJax New Computer Modern font that are not in its base, which
 * MathJax loads when a formula needs one. The base holds Latin and Greek letters, digits and the
 * common operators in every variant TeX uses.
 */
const FONT_FILES = {
  latin: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/latin.js"),
  "latin-b": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/latin-b.js"),
  "latin-i": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/latin-i.js"),
  "latin-bi": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/latin-bi.js"),
  "double-struck": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/double-struck.js"),
  fraktur: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/fraktur.js"),
  script: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/script.js"),
  "sans-serif": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/sans-serif.js"),
  "sans-serif-r": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/sans-serif-r.js"),
  "sans-serif-b": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/sans-serif-b.js"),
  "sans-serif-i": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/sans-serif-i.js"),
  "sans-serif-bi": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/sans-serif-bi.js"),
  "sans-serif-ex": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/sans-serif-ex.js"),
  monospace: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/monospace.js"),
  "monospace-l": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/monospace-l.js"),
  "monospace-ex": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/monospace-ex.js"),
  calligraphic: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/calligraphic.js"),
  math: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/math.js"),
  symbols: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/symbols.js"),
  "symbols-b-i": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/symbols-b-i.js"),
  greek: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/greek.js"),
  "greek-ss": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/greek-ss.js"),
  cyrillic: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/cyrillic.js"),
  "cyrillic-ss": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/cyrillic-ss.js"),
  phonetics: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/phonetics.js"),
  "phonetics-ss": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/phonetics-ss.js"),
  hebrew: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/hebrew.js"),
  devanagari: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/devanagari.js"),
  cherokee: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/cherokee.js"),
  arabic: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/arabic.js"),
  "braille-d": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/braille-d.js"),
  braille: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/braille.js"),
  arrows: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/arrows.js"),
  marrows: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/marrows.js"),
  accents: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/accents.js"),
  "accents-b-i": () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/accents-b-i.js"),
  shapes: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/shapes.js"),
  mshapes: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/mshapes.js"),
  variants: () => import("@mathjax/mathjax-newcm-font/js/svg/dynamic/variants.js"),
} as const;

/** The name of a file of glyphs of the font that MathJax loads when a formula needs it. */
export type MathJaxFontFile = keyof typeof FONT_FILES;

/**
 * The files of glyphs loaded when none are named: the letters of `\mathbb`, `\mathcal`,
 * `\mathfrak` and `\mathscr`, and the arrows, operators, shapes and accents of mathematics.
 */
export const DEFAULT_FONT_FILES: readonly MathJaxFontFile[] = [
  "calligraphic",
  "double-struck",
  "fraktur",
  "script",
  "math",
  "symbols",
  "arrows",
  "marrows",
  "accents",
  "shapes",
  "mshapes",
  "variants",
];

/** How a MathJax renderer is made. */
export interface MathJaxRendererOptions {
  /**
   * The files of glyphs to load before the first formula, or `"all"` for every one (about 12
   * megabytes): {@link DEFAULT_FONT_FILES} by default. A formula that needs a file not loaded is
   * an error that names the file.
   */
  readonly fontFiles?: readonly MathJaxFontFile[] | "all";
  /**
   * Macros every formula can use, as TeX's `\newcommand` would define them: `{ RR: "\\mathbb{R}" }`,
   * or `{ norm: ["\\left\\lVert #1 \\right\\rVert", 1] }` for a macro with one argument.
   * `\newcommand` itself is not offered, because a macro defined by one formula would change
   * the formulas typeset after it, and the same formula must give the same glyphs every time.
   */
  readonly macros?: Readonly<Record<string, string | readonly [string, number]>>;
}

/** The parts of MathJax the renderer uses, loaded once for every renderer. */
interface Engine {
  readonly convert: (tex: string, display: boolean) => unknown;
  readonly adaptor: LiteAdaptorLike;
  readonly loadFontFile: (name: MathJaxFontFile) => Promise<void>;
  readonly markFontFiles: () => void;
  readonly pendingFontFiles: () => string[];
}

/** What the renderer asks of MathJax's lite adaptor. */
interface LiteAdaptorLike {
  kind(node: unknown): string;
  childNodes(node: unknown): unknown[];
  getAttribute(node: unknown, name: string): string | undefined | null;
  textContent(node: unknown): string;
}

const engines = new Map<string, Promise<Engine>>();

/** True once MathJax has its handler of documents, which is registered once for all of them. */
let registered = false;

/**
 * Load MathJax for one set of macros. MathJax's modules and its font are loaded once; each set
 * of macros has a document of its own, since macros are options of the TeX input.
 */
async function loadEngine(macros: MathJaxRendererOptions["macros"]): Promise<Engine> {
  const [{ mathjax }, { TeX }, { SVG }, { liteAdaptor }, { RegisterHTMLHandler }] = await Promise.all([
    import("@mathjax/src/js/mathjax.js"),
    import("@mathjax/src/js/input/tex.js"),
    import("@mathjax/src/js/output/svg.js"),
    import("@mathjax/src/js/adaptors/liteAdaptor.js"),
    import("@mathjax/src/js/handlers/html.js"),
  ]);
  await Promise.all([
    import("@mathjax/src/js/input/tex/base/BaseConfiguration.js"),
    import("@mathjax/src/js/input/tex/ams/AmsConfiguration.js"),
    import("@mathjax/src/js/input/tex/html/HtmlConfiguration.js"),
    import("@mathjax/src/js/input/tex/boldsymbol/BoldsymbolConfiguration.js"),
    import("@mathjax/src/js/input/tex/textmacros/TextMacrosConfiguration.js"),
    import("@mathjax/src/js/input/tex/cancel/CancelConfiguration.js"),
    import("@mathjax/src/js/input/tex/configmacros/ConfigMacrosConfiguration.js"),
  ]);
  // MathJax asks for a file of glyphs by a path under the font's package; the table of
  // imports above turns the path into a module a bundler can see.
  mathjax.asyncLoad = (path: string): Promise<unknown> => {
    const name = path.replace(/^.*\//, "").replace(/\.js$/, "");
    const load = (FONT_FILES as Record<string, () => Promise<unknown>>)[name];
    return load ? load() : Promise.reject(new Error(`MathJax asked for "${path}", which is not a file of glyphs of its font.`));
  };
  const adaptor = liteAdaptor();
  if (!registered) {
    RegisterHTMLHandler(adaptor);
    registered = true;
  }
  const tex = new TeX({
    packages: ["base", "ams", "html", "boldsymbol", "textmacros", "cancel", "configmacros"],
    macros: { ...(macros ?? {}) },
    // A formula that cannot be read is an error, never a red message drawn in its place.
    formatError: (_jax: unknown, error: Error): never => {
      throw error;
    },
  });
  const svg = new SVG({ fontCache: "none", linebreaks: { inline: false } });
  const document = mathjax.document("", { InputJax: tex, OutputJax: svg });
  const font = svg.font as unknown as {
    loadDynamicFile(file: unknown): Promise<void>;
    CLASS: { dynamicFiles: Record<string, { promise?: unknown }> };
  };
  const loaded = new Set<string>();
  // The files MathJax had begun to load when last asked: a formula that needs a file starts
  // loading it, and the files that began since are the ones it needed.
  let begun = new Set<string>();
  const begunNow = (): Set<string> => new Set(Object.keys(font.CLASS.dynamicFiles).filter((name) => font.CLASS.dynamicFiles[name]?.promise != null));
  return {
    convert: (source, display) => document.convert(source, { display }),
    adaptor: adaptor as unknown as LiteAdaptorLike,
    loadFontFile: async (name) => {
      const file = font.CLASS.dynamicFiles[name];
      if (!file) throw new Error(`The font of MathJax has no file of glyphs "${name}".`);
      await font.loadDynamicFile(file);
      loaded.add(name);
    },
    markFontFiles: () => {
      begun = begunNow();
    },
    pendingFontFiles: () => {
      const now = begunNow();
      const fresh = [...now].filter((name) => !begun.has(name) && !loaded.has(name));
      begun = now;
      return fresh;
    },
  };
}

/**
 * Make a TeX renderer with MathJax 4, for `record(construct, { tex })`. The work that is slow,
 * loading MathJax and the files of its font, is done here, once; `render` is then synchronous.
 * It runs in Node and in a browser alike, with no DOM.
 *
 * @example
 * const tex = await createMathJaxRenderer();
 * const timeline = record((stage) => {
 *   stage.play(write(new MathTex("e^{i\\pi} + 1 = 0")));
 * }, { tex });
 *
 * @throws Error, from the promise, when a file of glyphs named in the options does not exist.
 */
export async function createMathJaxRenderer(options: MathJaxRendererOptions = {}): Promise<TexRenderer> {
  const key = JSON.stringify(options.macros ?? {});
  let pending = engines.get(key);
  if (!pending) {
    pending = loadEngine(options.macros);
    engines.set(key, pending);
  }
  const engine = await pending;
  const files = options.fontFiles === "all" ? (Object.keys(FONT_FILES) as MathJaxFontFile[]) : (options.fontFiles ?? DEFAULT_FONT_FILES);
  for (const name of files) {
    if (!(name in FONT_FILES)) throw new Error(`"${name}" is not a file of glyphs of the MathJax font: name one of ${Object.keys(FONT_FILES).join(", ")}.`);
  }
  await Promise.all(files.map((name) => engine.loadFontFile(name)));
  engine.markFontFiles();
  return new MathJaxRenderer(engine);
}

/**
 * The commands of MathJax's `html` package that a formula may not use: a link, a style and an
 * id would reach the drawing as attributes. The package stays loaded for `\class`, with which
 * the engine marks the parts of a formula.
 */
const HTML_COMMAND = /\\(?:href|style|cssId)(?![A-Za-z])/;

/** The TeX renderer that reads the SVG of MathJax back into outlines. */
class MathJaxRenderer implements TexRenderer {
  private readonly cache = new Map<string, TypesetTex>();

  constructor(private readonly engine: Engine) {}

  render(tex: string, display: boolean): TypesetTex {
    if (tex.length > MAX_TEX_LENGTH) {
      throw new Error(`The TeX has ${tex.length} characters, more than the ${MAX_TEX_LENGTH} a formula may have: split it into several formulas.`);
    }
    const command = HTML_COMMAND.exec(tex)?.[0];
    if (command !== undefined) {
      throw new Error(
        `The TeX ${quote(tex)} uses ${command}, which puts a link, a style or an id in the drawing: a formula is drawn as outlines only, so leave it out.`,
      );
    }
    const key = `${display ? "D" : "I"}${tex}`;
    const known = this.cache.get(key);
    if (known) return known;
    let container: unknown;
    try {
      container = this.engine.convert(tex, display);
    } catch (error) {
      throw this.explain(error, tex);
    }
    const result = readSvg(this.engine.adaptor, container, tex);
    if (this.cache.size >= CACHE_SIZE) this.cache.delete(this.cache.keys().next().value as string);
    this.cache.set(key, result);
    return result;
  }

  private explain(error: unknown, tex: string): Error {
    const shown = quote(tex);
    if (error !== null && typeof error === "object" && "retry" in error) {
      const files = this.engine.pendingFontFiles();
      const named = files.map((file) => `"${file}"`).join(", ");
      return new Error(
        `The TeX ${shown} needs the glyphs of ${named || "a file of glyphs"}, which were not loaded: ` +
          `give createMathJaxRenderer({ fontFiles: [...DEFAULT_FONT_FILES, ${named}] }).`,
      );
    }
    // A TeX error of MathJax is not an Error, but it has a message.
    const message = messageOf(error);
    return new Error(`MathJax cannot read the TeX ${shown}: ${message}. Correct the TeX.`);
  }
}

/** The message of an error, which for MathJax's TeX errors is not an Error but has a message. */
function messageOf(error: unknown): string {
  if (error !== null && typeof error === "object" && typeof (error as { message?: unknown }).message === "string") return (error as { message: string }).message;
  return String(error);
}

/** A TeX string as an error message shows it: quoted, and cut when it is long. */
function quote(tex: string): string {
  return `"${tex.length > 200 ? `${tex.slice(0, 200)}...` : tex}"`;
}

// ----- Reading the SVG of MathJax -----

/** A matrix of SVG, [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f. */
type Matrix = Affine;

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** The matrix that applies `inner` first, then `outer`. */
function multiply(outer: Matrix, inner: Matrix): Matrix {
  const [a, b, c, d, e, f] = outer;
  const [g, h, i, j, k, l] = inner;
  return [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
}

function applyMatrix(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/**
 * The matrix of a `transform` attribute.
 *
 * @throws Error when the attribute has a function SVG does not define.
 */
function parseTransform(text: string | null | undefined, tex: string): Matrix {
  if (!text) return IDENTITY;
  let result = IDENTITY;
  const pattern = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const name = match[1] as string;
    const args = (match[2] as string)
      .split(/[\s,]+/)
      .filter((item) => item !== "")
      .map(Number);
    const [p = 0, q, r = 0, s = 0, t = 0, u = 0] = args;
    let m: Matrix;
    switch (name) {
      case "translate":
        m = [1, 0, 0, 1, p, q ?? 0];
        break;
      case "scale":
        m = [p, 0, 0, q ?? p, 0, 0];
        break;
      case "matrix":
        m = [p, q ?? 0, r, s, t, u];
        break;
      case "rotate": {
        const angle = (p * Math.PI) / 180;
        const turn: Matrix = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0];
        const cx = q ?? 0;
        m = multiply(multiply([1, 0, 0, 1, cx, r], turn), [1, 0, 0, 1, -cx, -r]);
        break;
      }
      case "skewX":
        m = [1, 0, Math.tan((p * Math.PI) / 180), 1, 0, 0];
        break;
      case "skewY":
        m = [1, Math.tan((p * Math.PI) / 180), 0, 1, 0, 0];
        break;
      default:
        throw new Error(`MathJax drew the TeX ${quote(tex)} with the transform "${name}", which SVG does not define.`);
    }
    result = multiply(result, m);
  }
  return result;
}

/** A box that clips what is inside a nested `svg`, in the coordinates of the whole formula. */
interface Clip {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

interface Walk {
  readonly matrix: Matrix;
  readonly clip: Clip | null;
  readonly classes: readonly string[];
}

/**
 * The glyphs and the size of the SVG that MathJax made for a formula.
 *
 * @throws Error when the SVG has something that is not an outline.
 */
function readSvg(adaptor: LiteAdaptorLike, container: unknown, tex: string): TypesetTex {
  const svg = adaptor.childNodes(container).find((node) => adaptor.kind(node) === "svg");
  if (!svg) throw new Error(`MathJax gave no SVG for the TeX ${quote(tex)}.`);
  const box = (adaptor.getAttribute(svg, "viewBox") ?? "0 0 0 0").split(/[\s,]+/).map(Number);
  const [minX = 0, minY = 0, width = 0, height = 0] = box;
  // From the coordinates of the SVG (y down, thousandths of an em) to ems with y up, the left
  // side of the formula at 0 and its baseline at 0.
  const toEms: Matrix = [1 / UNITS_PER_EM, 0, 0, -1 / UNITS_PER_EM, -minX / UNITS_PER_EM, 0];
  const glyphs: TexGlyphOutline[] = [];
  /** A rule or a frame, which has no character, from its path data. */
  const shape = (identity: string, d: string, matrix: Matrix, walk: Walk): TexGlyphOutline => ({
    identity,
    character: null,
    points: place(parseSvgPath(d), matrix, toEms, walk.clip),
    path: d,
    transform: multiply(toEms, matrix),
    classes: walk.classes,
  });
  const visit = (node: unknown, walk: Walk): void => {
    const kind = adaptor.kind(node);
    if (kind === "#text" || kind === "#comment") return;
    const own = parseTransform(adaptor.getAttribute(node, "transform"), tex);
    const matrix = multiply(walk.matrix, own);
    const className = adaptor.getAttribute(node, "class");
    const classes = className ? [...walk.classes, ...className.split(/\s+/).filter((name) => name !== "")] : walk.classes;
    switch (kind) {
      case "g":
        for (const child of adaptor.childNodes(node)) visit(child, { matrix, clip: walk.clip, classes });
        return;
      case "svg": {
        // A nested svg places its content in a box of its own, and clips it to that box.
        const x = numberOf(adaptor, node, "x");
        const y = numberOf(adaptor, node, "y");
        const w = numberOf(adaptor, node, "width");
        const h = numberOf(adaptor, node, "height");
        const view = adaptor.getAttribute(node, "viewBox");
        let inner: Matrix = multiply(matrix, [1, 0, 0, 1, x, y]);
        if (view) {
          const [vx = 0, vy = 0, vw = w, vh = h] = view.split(/[\s,]+/).map(Number);
          inner = multiply(inner, [vw === 0 ? 1 : w / vw, 0, 0, vh === 0 ? 1 : h / vh, 0, 0]);
          inner = multiply(inner, [1, 0, 0, 1, -vx, -vy]);
        }
        const [ax, ay] = applyMatrix(matrix, x, y);
        const [bx, by] = applyMatrix(matrix, x + w, y + h);
        const box: Clip = { minX: Math.min(ax, bx), minY: Math.min(ay, by), maxX: Math.max(ax, bx), maxY: Math.max(ay, by) };
        const outer = walk.clip;
        const clip = outer
          ? {
              minX: Math.max(box.minX, outer.minX),
              minY: Math.max(box.minY, outer.minY),
              maxX: Math.min(box.maxX, outer.maxX),
              maxY: Math.min(box.maxY, outer.maxY),
            }
          : box;
        for (const child of adaptor.childNodes(node)) visit(child, { matrix: inner, clip, classes });
        return;
      }
      case "path": {
        const d = adaptor.getAttribute(node, "d") ?? "";
        if (d.trim() === "") return;
        if (adaptor.getAttribute(node, "fill") === "none") {
          throw new Error(
            `MathJax drew the TeX ${quote(tex)} with a stroked curve, which has no outline to fill here: leave out the \\enclose or the notation that draws it.`,
          );
        }
        const code = adaptor.getAttribute(node, "data-c");
        const character = code ? String.fromCodePoint(Number.parseInt(code, 16)) : null;
        const points = place(parseSvgPath(d), matrix, toEms, walk.clip);
        glyphs.push({ identity: character ?? "shape", character, points, path: d, transform: multiply(toEms, matrix), classes });
        return;
      }
      case "rect": {
        const x = numberOf(adaptor, node, "x");
        const y = numberOf(adaptor, node, "y");
        const w = numberOf(adaptor, node, "width");
        const h = numberOf(adaptor, node, "height");
        // The lite adaptor gives undefined for an attribute that is not there.
        const stroked = adaptor.getAttribute(node, "fill") === "none" || adaptor.getAttribute(node, "data-frame") != null;
        if (!stroked) {
          const d = `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
          glyphs.push(shape("rule", d, matrix, { ...walk, classes }));
          return;
        }
        const thickness = strokeWidth(adaptor, node);
        const dash = dashOf(adaptor, node, className, thickness);
        const corners: Array<[number, number]> = [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ];
        let d = "";
        for (let side = 0; side < 4; side += 1) {
          const [x1, y1] = corners[side] as [number, number];
          const [x2, y2] = corners[(side + 1) % 4] as [number, number];
          // Each side runs past the corner by half the width, so that the corners are filled.
          const ux = Math.sign(x2 - x1) * (thickness / 2);
          const uy = Math.sign(y2 - y1) * (thickness / 2);
          d += strokePath(x1 - ux, y1 - uy, x2 + ux, y2 + uy, thickness, dash);
        }
        if (d !== "") glyphs.push(shape("frame", d, matrix, { ...walk, classes }));
        return;
      }
      case "line": {
        const thickness = strokeWidth(adaptor, node);
        const dash = dashOf(adaptor, node, className, thickness);
        const d = strokePath(numberOf(adaptor, node, "x1"), numberOf(adaptor, node, "y1"), numberOf(adaptor, node, "x2"), numberOf(adaptor, node, "y2"), thickness, dash);
        if (d !== "") glyphs.push(shape("rule", d, matrix, { ...walk, classes }));
        return;
      }
      case "text": {
        const text = adaptor.textContent(node);
        throw new Error(
          `The TeX ${quote(tex)} has the character "${text}", which the font of MathJax has no outline for: use characters of the font, or a Text beside the formula.`,
        );
      }
      case "title":
      case "desc":
        return;
      default:
        throw new Error(`MathJax drew the TeX ${quote(tex)} with a "${kind}" element, which the engine cannot outline: leave out the notation that draws it.`);
    }
  };
  for (const child of adaptor.childNodes(svg)) visit(child, { matrix: IDENTITY, clip: null, classes: [] });
  return { glyphs, width: width / UNITS_PER_EM, height: -minY / UNITS_PER_EM, depth: (height + minY) / UNITS_PER_EM };
}

function numberOf(adaptor: LiteAdaptorLike, node: unknown, name: string): number {
  const value = Number.parseFloat(adaptor.getAttribute(node, name) ?? "0");
  return Number.isFinite(value) ? value : 0;
}

/** The width of a stroked line or frame, in the units of the font. */
function strokeWidth(adaptor: LiteAdaptorLike, node: unknown): number {
  // MathJax writes both attributes in the units of the font.
  const given = adaptor.getAttribute(node, "stroke-width") ?? adaptor.getAttribute(node, "stroke-thickness");
  if (given) return Number.parseFloat(given);
  const style = adaptor.getAttribute(node, "style") ?? "";
  const fromStyle = /stroke-width:\s*([\d.]+)/.exec(style);
  return fromStyle ? Number.parseFloat(fromStyle[1] as string) : TABLE_LINE;
}

/** The dash of a line of a table, as [dash, gap] in the units of the font, or null for a solid line. */
function dashOf(adaptor: LiteAdaptorLike, node: unknown, className: string | null | undefined, thickness: number): readonly [number, number] | null {
  const given = adaptor.getAttribute(node, "stroke-dasharray");
  if (className?.includes("mjx-dotted") || given?.startsWith("0")) return [thickness, thickness];
  if (className?.includes("mjx-dashed") || given) return [2 * thickness, 2 * thickness];
  return null;
}

/** The outline of a straight stroke as rectangles, one for each dash, all turning the same way. */
function strokePath(x1: number, y1: number, x2: number, y2: number, thickness: number, dash: readonly [number, number] | null): string {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1e-9 || thickness <= 0) return "";
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const nx = (-uy * thickness) / 2;
  const ny = (ux * thickness) / 2;
  const pieces: Array<[number, number]> = [];
  if (dash) {
    for (let start = 0; start < length; start += dash[0] + dash[1]) pieces.push([start, Math.min(length, start + dash[0])]);
  } else {
    pieces.push([0, length]);
  }
  let d = "";
  for (const [from, to] of pieces) {
    const ax = x1 + ux * from;
    const ay = y1 + uy * from;
    const bx = x1 + ux * to;
    const by = y1 + uy * to;
    // The corners go around one way in every rectangle, so that touching ones fill as one.
    const corners: Array<[number, number]> = [
      [ax + nx, ay + ny],
      [bx + nx, by + ny],
      [bx - nx, by - ny],
      [ax - nx, ay - ny],
    ];
    let area = 0;
    for (let at = 0; at < 4; at += 1) {
      const [px, py] = corners[at] as [number, number];
      const [qx, qy] = corners[(at + 1) % 4] as [number, number];
      area += px * qy - qx * py;
    }
    if (area < 0) corners.reverse();
    d += `M${corners.map(([px, py]) => `${px} ${py}`).join("L")}Z`;
  }
  return d;
}

/** The points of a path in the coordinates of the font, placed, clipped, and in ems. */
function place(points: Points, matrix: Matrix, toEms: Matrix, clip: Clip | null): Points {
  return points.map((point): Vec3 => {
    let [x, y] = applyMatrix(matrix, point[0], point[1]);
    if (clip) {
      x = Math.min(clip.maxX, Math.max(clip.minX, x));
      y = Math.min(clip.maxY, Math.max(clip.minY, y));
    }
    const [ex, ey] = applyMatrix(toEms, x, y);
    return [ex, ey, 0];
  });
}
