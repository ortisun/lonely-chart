// The PDF of a scene: a page drawn from the SVG the renderer exports, so the colors, the
// sizes of labels and the dimming of a spotlight come from the one renderer. It reads the
// closed set of elements and attributes the renderer writes and refuses anything else by name
// rather than guess. Text is drawn in Helvetica and Courier, two of the 14 fonts every PDF
// reader holds, in WinAnsiEncoding; no font is embedded (design 22).
import { HELVETICA, HELVETICA_BOLD } from "./core-fonts.ts";

/** What a PDF carries besides its drawing. */
export interface PdfOptions {
  /** The title a reader shows in its window, such as `OSI Model: Transport`. */
  readonly title: string;
  /** The program that made it, such as `lonely-chart 0.0.0`. */
  readonly producer: string;
  /** The language of its text, `en` when not given. */
  readonly language?: string;
}

/**
 * A scene a PDF cannot draw: a character outside WinAnsiEncoding, an image, or something the
 * renderer does not write. Its message says what and what to do.
 */
export class PdfRefusal extends Error {
  override readonly name = "PdfRefusal";
}

/** Points for one unit of the scene: 96 units are 72 points, as CSS pixels are. */
export const POINTS_PER_UNIT = 0.75;

/** The control points of a quarter of a circle by cubic curves. */
const KAPPA = 0.5522847498;

type Matrix = readonly [number, number, number, number, number, number];

interface Font {
  readonly name: string;
  readonly widths: readonly number[] | null;
}

const FONTS: Record<string, Font> = {
  sans: { name: "Helvetica", widths: HELVETICA },
  "sans-bold": { name: "Helvetica-Bold", widths: HELVETICA_BOLD },
  "sans-italic": { name: "Helvetica-Oblique", widths: HELVETICA },
  "sans-bold-italic": { name: "Helvetica-BoldOblique", widths: HELVETICA_BOLD },
  mono: { name: "Courier", widths: null },
  "mono-bold": { name: "Courier-Bold", widths: null },
  "mono-italic": { name: "Courier-Oblique", widths: null },
  "mono-bold-italic": { name: "Courier-BoldOblique", widths: null },
};

/**
 * The bytes 128 to 159 of Windows-1252, by the code point of the character each one holds,
 * such as U+20AC, the euro sign, at 0x80. Written as numbers, so the built player stays ASCII.
 */
const WINANSI_HIGH: ReadonlyMap<number, number> = new Map([
  [0x20ac, 0x80],
  [0x201a, 0x82],
  [0x0192, 0x83],
  [0x201e, 0x84],
  [0x2026, 0x85],
  [0x2020, 0x86],
  [0x2021, 0x87],
  [0x02c6, 0x88],
  [0x2030, 0x89],
  [0x0160, 0x8a],
  [0x2039, 0x8b],
  [0x0152, 0x8c],
  [0x017d, 0x8e],
  [0x2018, 0x91],
  [0x2019, 0x92],
  [0x201c, 0x93],
  [0x201d, 0x94],
  [0x2022, 0x95],
  [0x2013, 0x96],
  [0x2014, 0x97],
  [0x02dc, 0x98],
  [0x2122, 0x99],
  [0x0161, 0x9a],
  [0x203a, 0x9b],
  [0x0153, 0x9c],
  [0x017e, 0x9e],
  [0x0178, 0x9f],
]);

/**
 * The bytes of a one-page PDF of an SVG the renderer exported: its `viewBox` becomes the page,
 * at {@link POINTS_PER_UNIT} points a unit.
 *
 * @throws {PdfRefusal} When the drawing holds text outside WinAnsiEncoding, an image, or an
 * element or attribute the renderer does not write.
 *
 * @example
 * const svg = exportSvg(frame, lightTheme, { title: "OSI Model", description: "" });
 * const bytes = pdfFromSvg(svg, { title: "OSI Model", producer: "lonely-chart 0.0.0" });
 * // bytes starts with "%PDF-1.7"
 */
export function pdfFromSvg(svg: SVGSVGElement, options: PdfOptions): Uint8Array {
  const box = (svg.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const [vx = 0, vy = 0, vw = 0, vh = 0] = box;
  if (box.length !== 4 || box.some((value) => !Number.isFinite(value)) || vw <= 0 || vh <= 0) {
    throw new PdfRefusal("The drawing has no viewBox of four numbers, so it has no page.");
  }
  const writer = new Writer(svg);
  const width = vw * POINTS_PER_UNIT;
  const height = vh * POINTS_PER_UNIT;
  // From the page, where y goes up in points, to the scene, where y goes down in units.
  const head = `${num(POINTS_PER_UNIT)} 0 0 ${num(-POINTS_PER_UNIT)} 0 ${num(height)} cm 1 0 0 1 ${num(-vx)} ${num(-vy)} cm 4 M\n`;
  const content = head + writer.children(svg);
  return writer.document(content, width, height, options);
}

/** The state of one PDF being written: its resources and its objects. */
class Writer {
  private readonly fonts = new Map<string, string>();
  private readonly states = new Map<string, string>();
  private readonly forms: string[] = [];

  constructor(private readonly svg: SVGSVGElement) {}

  children(parent: Element): string {
    let out = "";
    for (const child of Array.from(parent.children)) out += this.element(child);
    return out;
  }

  private element(element: Element): string {
    const tag = element.localName;
    if (tag === "defs" || tag === "title" || tag === "desc" || tag === "marker") return "";
    if (element.getAttribute("display") === "none") return "";
    const opacity = number(element, "opacity", 1);
    if (opacity <= 0) return "";
    const transform = element.getAttribute("transform");
    const matrix = transform ? `${parseTransform(transform).map(num).join(" ")} cm\n` : "";
    const body = this.draw(element);
    if (body === "") return "";
    if (opacity >= 1) return matrix === "" && tag !== "g" ? body : `q\n${matrix}${body}Q\n`;
    // An element faded as a whole is drawn as a transparency group, so where its label lies
    // over its shape the two do not add up as two faded things would.
    const form = this.form(body);
    return `q\n${matrix}/${this.state(opacity, opacity)} gs\n/${form} Do\nQ\n`;
  }

  private draw(element: Element): string {
    switch (element.localName) {
      case "g":
        return this.children(element);
      case "rect":
        return this.paint(element, rectangle(element));
      case "ellipse":
        return this.paint(element, ellipse(element));
      case "polyline":
        return this.polyline(element);
      case "path":
        return this.paint(element, pathData(element.getAttribute("d") ?? ""));
      case "text":
        return this.text(element);
      case "image":
        throw new PdfRefusal("The scene holds an image, which the PDF export does not draw. Export it as SVG or PNG.");
      default:
        throw new PdfRefusal(`The drawing holds the element \`${element.localName}\`, which the PDF export does not read.`);
    }
  }

  /** Fill and stroke a path as the attributes of its element say. */
  private paint(element: Element, path: string): string {
    if (path === "") return "";
    const fill = color(inherited(element, "fill") ?? "#000000");
    const stroke = color(inherited(element, "stroke") ?? "none");
    const strokeWidth = number(element, "stroke-width", 1, true);
    const stroked = stroke !== null && strokeWidth > 0;
    if (fill === null && !stroked) return "";
    let out = "q\n";
    const fillOpacity = number(element, "fill-opacity", 1, true);
    const strokeOpacity = number(element, "stroke-opacity", 1, true);
    if (fillOpacity < 1 || strokeOpacity < 1) out += `/${this.state(fillOpacity, strokeOpacity)} gs\n`;
    if (fill !== null) out += `${fill} rg\n`;
    if (stroked) {
      out += `${stroke.toUpperCase()} RG\n${num(strokeWidth)} w\n`;
      if (inherited(element, "stroke-linejoin") === "round") out += "1 j\n";
      if (inherited(element, "stroke-linecap") === "round") out += "1 J\n";
      const dash = element.getAttribute("stroke-dasharray");
      if (dash) out += `[${dash.trim().split(/[\s,]+/).map(Number).map(num).join(" ")}] 0 d\n`;
    }
    // A drawing that keeps its colors may fill a path by the rule `evenodd` (decision record 46).
    const evenOdd = inherited(element, "fill-rule") === "evenodd" ? "*" : "";
    const operator = fill !== null && stroked ? `B${evenOdd}` : fill !== null ? `f${evenOdd}` : "S";
    return `${out}${path}${operator}\nQ\n`;
  }

  private polyline(element: Element): string {
    const points = (element.getAttribute("points") ?? "")
      .trim()
      .split(/\s+/)
      .filter((pair) => pair !== "")
      .map((pair) => pair.split(",").map(Number) as [number, number]);
    if (points.length < 2) return "";
    const line = points.map(([x, y], at) => `${num(x)} ${num(y)} ${at === 0 ? "m" : "l"}`).join(" ");
    let out = this.paint(element, `${line}\n`);
    const marker = element.getAttribute("marker-end");
    if (marker) out += this.arrow(element, marker, points);
    // The tip of the start points back along the first segment, as `auto-start-reverse` draws it.
    const start = element.getAttribute("marker-start");
    if (start) out += this.arrow(element, start, [points[1] as [number, number], points[0] as [number, number]]);
    return out;
  }

  /**
   * The tip of a connector, as SVG draws a marker with `orient="auto"` at the last point. A
   * tip with a stroke, a hollow one, is filled and outlined.
   */
  private arrow(element: Element, reference: string, points: readonly [number, number][]): string {
    const id = /^url\(#([\w-]+)\)$/.exec(reference)?.[1];
    const marker = id ? this.svg.querySelector(`marker[id="${id}"]`) : null;
    const tip = marker?.querySelector("path");
    if (!marker || !tip) throw new PdfRefusal(`The connector points at the marker ${reference}, which the drawing does not hold.`);
    const [, , boxWidth = 10] = (marker.getAttribute("viewBox") ?? "0 0 10 10").split(/[\s,]+/).map(Number);
    const size = number(marker, "markerWidth", 3) * number(element, "stroke-width", 1, true);
    const scale = size / boxWidth;
    const [x1, y1] = points[points.length - 2] as [number, number];
    const [x2, y2] = points[points.length - 1] as [number, number];
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const refX = number(marker, "refX", 0);
    const refY = number(marker, "refY", 0);
    const fill = color(tip.getAttribute("fill") ?? "#000000");
    // A tip in outline or in lines is stroked too, in the units of its box.
    const stroke = color(tip.getAttribute("stroke") ?? "none");
    const place = `${num(cos * scale)} ${num(sin * scale)} ${num(-sin * scale)} ${num(cos * scale)} ${num(x2)} ${num(y2)} cm 1 0 0 1 ${num(-refX)} ${num(-refY)} cm`;
    const path = pathData(tip.getAttribute("d") ?? "");
    let out = "";
    if (fill !== null) out += `${fill} rg\n${path}f\n`;
    if (stroke !== null) out += `${stroke.toUpperCase()} RG\n${num(number(tip, "stroke-width", 1))} w\n1 j\n${path}S\n`;
    return out === "" ? "" : `q\n${place}\n${out}Q\n`;
  }

  private text(element: Element): string {
    const size = number(element, "font-size", 16);
    const family = /mono/i.test(inherited(element, "font-family") ?? "") ? "mono" : "sans";
    const bold = (element.getAttribute("font-weight") ?? "") === "bold";
    const italic = (element.getAttribute("font-style") ?? "") === "italic";
    const key = `${family}${bold ? "-bold" : ""}${italic ? "-italic" : ""}`;
    const font = FONTS[key] as Font;
    const fill = color(inherited(element, "fill") ?? "#000000");
    if (fill === null) return "";
    // A text being written is in parts, each with its own opacity, set side by side.
    const parts: Array<{ text: string; opacity: number }> =
      element.children.length === 0
        ? [{ text: element.textContent ?? "", opacity: 1 }]
        : Array.from(element.children).map((span) => {
            if (span.localName !== "tspan") throw new PdfRefusal(`A text holds the element \`${span.localName}\`, which the PDF export does not read.`);
            return { text: span.textContent ?? "", opacity: number(span, "fill-opacity", 1) };
          });
    const encoded = parts.map((part) => ({ ...part, bytes: encode(part.text, font) }));
    const advance = (bytes: readonly number[]): number =>
      bytes.reduce((sum, byte) => sum + (font.widths ? (font.widths[byte - 32] as number) : 600), 0) * (size / 1000);
    const total = encoded.reduce((sum, part) => sum + advance(part.bytes), 0);
    const anchor = element.getAttribute("text-anchor") ?? "start";
    let x = number(element, "x", 0) - (anchor === "middle" ? total / 2 : anchor === "end" ? total : 0);
    const dy = element.getAttribute("dy");
    const y = number(element, "y", 0) + (dy?.endsWith("em") ? Number.parseFloat(dy) * size : dy ? Number(dy) : 0);
    const name = this.font(font.name);
    let out = `q\n${fill} rg\n`;
    for (const part of encoded) {
      if (part.bytes.length > 0 && part.opacity > 0) {
        const state = part.opacity < 1 ? `/${this.state(part.opacity, part.opacity)} gs ` : "";
        out += `${state}BT /${name} ${num(size)} Tf 1 0 0 -1 ${num(x)} ${num(y)} Tm <${hex(part.bytes)}> Tj ET\n`;
      }
      x += advance(part.bytes);
    }
    return `${out}Q\n`;
  }

  private font(name: string): string {
    let key = this.fonts.get(name);
    if (key === undefined) {
      key = `F${this.fonts.size + 1}`;
      this.fonts.set(name, key);
    }
    return key;
  }

  private state(fill: number, stroke: number): string {
    const id = `${num(fill)} ${num(stroke)}`;
    let key = this.states.get(id);
    if (key === undefined) {
      key = `G${this.states.size + 1}`;
      this.states.set(id, key);
    }
    return key;
  }

  private form(body: string): string {
    this.forms.push(body);
    return `X${this.forms.length}`;
  }

  /** The bytes of the whole file. */
  document(content: string, width: number, height: number, options: PdfOptions): Uint8Array {
    const objects: string[] = [];
    const add = (body: string): number => objects.push(body);
    const stream = (dictionary: string, data: string): string => `<< ${dictionary} /Length ${data.length} >>\nstream\n${data}endstream`;
    const catalog = add("");
    const pages = add("");
    const page = add("");
    const resources = add("");
    const contents = add(stream("", content));
    const fonts = [...this.fonts].map(([name, key]) => `/${key} ${add(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`)} 0 R`);
    const states = [...this.states].map(([id, key]) => {
      const [fill, stroke] = id.split(" ");
      return `/${key} ${add(`<< /Type /ExtGState /ca ${fill} /CA ${stroke} >>`)} 0 R`;
    });
    const forms = this.forms.map(
      (body, at) =>
        `/X${at + 1} ${add(stream(`/Type /XObject /Subtype /Form /BBox [-100000 -100000 100000 100000] /Group << /S /Transparency >> /Resources ${resources} 0 R`, body))} 0 R`,
    );
    const info = add(`<< /Title <${utf16(options.title)}> /Producer <${utf16(options.producer)}> >>`);
    objects[catalog - 1] = `<< /Type /Catalog /Pages ${pages} 0 R /Lang ${literal(options.language ?? "en")} /ViewerPreferences << /DisplayDocTitle true >> >>`;
    objects[pages - 1] = `<< /Type /Pages /Kids [${page} 0 R] /Count 1 >>`;
    objects[page - 1] = `<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${num(width)} ${num(height)}] /Resources ${resources} 0 R /Contents ${contents} 0 R >>`;
    objects[resources - 1] = `<< /Font << ${fonts.join(" ")} >> /ExtGState << ${states.join(" ")} >> /XObject << ${forms.join(" ")} >> >>`;

    // Every character of the file is below 256 and is one byte, so offsets count characters.
    let file = `%PDF-1.7\n%${String.fromCharCode(0xe2, 0xe3, 0xcf, 0xd3)}\n`;
    const offsets: number[] = [];
    objects.forEach((body, at) => {
      offsets.push(file.length);
      file += `${at + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = file.length;
    file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) file += `${String(offset).padStart(10, "0")} 00000 n \n`;
    const id = fingerprint(file);
    file += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${xref}\n%%EOF\n`;
    // The comment of the second line holds four bytes over 127, as the PDF format recommends,
    // so that a program that moves the file treats it as binary.
    return Uint8Array.from(file, (character) => character.charCodeAt(0));
  }
}

/** The value of an attribute that an element takes from its parents when it names none. */
function inherited(element: Element, name: string): string | null {
  for (let at: Element | null = element; at !== null && at.localName !== "svg"; at = at.parentElement) {
    const value = at.getAttribute(name);
    if (value !== null && value !== "") return value;
  }
  return null;
}

function number(element: Element, name: string, fallback: number, inherit = false): number {
  const raw = inherit ? inherited(element, name) : element.getAttribute(name);
  if (raw === null || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new PdfRefusal(`The attribute ${name}="${raw}" is not a number the PDF export reads.`);
  return value;
}

/** The operands of `rg` for a color the renderer writes, or null for `none`. */
function color(value: string): string | null {
  if (value === "none") return null;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  const parts = long ? long.slice(1) : short ? short.slice(1).map((part) => part + part) : null;
  if (!parts) throw new PdfRefusal(`The color \`${value}\` is not a hexadecimal color, which the PDF export reads.`);
  return parts.map((part) => num(Number.parseInt(part, 16) / 255)).join(" ");
}

function rectangle(element: Element): string {
  const x = number(element, "x", 0);
  const y = number(element, "y", 0);
  const w = number(element, "width", 0);
  const h = number(element, "height", 0);
  if (w <= 0 || h <= 0) return "";
  const r = Math.min(number(element, "rx", 0), w / 2, h / 2);
  if (r <= 0) return `${num(x)} ${num(y)} ${num(w)} ${num(h)} re\n`;
  const k = r * KAPPA;
  const p = (...values: number[]) => values.map(num).join(" ");
  return [
    `${p(x + r, y)} m`,
    `${p(x + w - r, y)} l`,
    `${p(x + w - r + k, y, x + w, y + r - k, x + w, y + r)} c`,
    `${p(x + w, y + h - r)} l`,
    `${p(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)} c`,
    `${p(x + r, y + h)} l`,
    `${p(x + r - k, y + h, x, y + h - r + k, x, y + h - r)} c`,
    `${p(x, y + r)} l`,
    `${p(x, y + r - k, x + r - k, y, x + r, y)} c`,
    "h\n",
  ].join(" ");
}

function ellipse(element: Element): string {
  const cx = number(element, "cx", 0);
  const cy = number(element, "cy", 0);
  const rx = number(element, "rx", 0);
  const ry = number(element, "ry", 0);
  if (rx <= 0 || ry <= 0) return "";
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  const p = (...values: number[]) => values.map(num).join(" ");
  return [
    `${p(cx + rx, cy)} m`,
    `${p(cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry)} c`,
    `${p(cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy)} c`,
    `${p(cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry)} c`,
    `${p(cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy)} c`,
    "h\n",
  ].join(" ");
}

/** The path operators of SVG path data in the absolute commands M, L, H, V, C and Z. */
export function pathData(d: string): string {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  let out = "";
  let at = 0;
  let command = "";
  let x = 0;
  let y = 0;
  const take = (): number => {
    const token = tokens[at];
    if (token === undefined || /[A-Za-z]/.test(token)) throw new PdfRefusal(`The path data "${d.slice(0, 60)}" ends in the middle of a command.`);
    at += 1;
    return Number(token);
  };
  while (at < tokens.length) {
    const token = tokens[at] as string;
    if (/[A-Za-z]/.test(token)) {
      command = token;
      at += 1;
    }
    switch (command) {
      case "M":
        x = take();
        y = take();
        out += `${num(x)} ${num(y)} m `;
        command = "L";
        break;
      case "L":
        x = take();
        y = take();
        out += `${num(x)} ${num(y)} l `;
        break;
      case "H":
        x = take();
        out += `${num(x)} ${num(y)} l `;
        break;
      case "V":
        y = take();
        out += `${num(x)} ${num(y)} l `;
        break;
      case "C": {
        const values = [take(), take(), take(), take(), take(), take()];
        x = values[4] as number;
        y = values[5] as number;
        out += `${values.map(num).join(" ")} c `;
        break;
      }
      case "Z":
      case "z":
        out += "h ";
        command = "";
        break;
      default:
        throw new PdfRefusal(`The path data holds the command \`${command || tokens[at]}\`, which the PDF export does not read: only M, L, H, V, C and Z.`);
    }
  }
  return out === "" ? "" : `${out.trimEnd()}\n`;
}

/** The matrix of a `transform` attribute in the forms the renderer writes. */
export function parseTransform(value: string): Matrix {
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];
  const pattern = /(\w+)\(([^)]*)\)/g;
  let rest = value.trim();
  for (const match of value.matchAll(pattern)) {
    rest = rest.replace(match[0], "").trim();
    const name = match[1] as string;
    const args = (match[2] as string).trim().split(/[\s,]+/).filter((part) => part !== "").map(Number);
    if (args.some((arg) => !Number.isFinite(arg))) throw new PdfRefusal(`The transform "${value}" holds something that is not a number.`);
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = args;
    let next: Matrix;
    if (name === "matrix" && args.length === 6) next = [a, b, c, d, e, f];
    else if (name === "translate" && (args.length === 1 || args.length === 2)) next = [1, 0, 0, 1, a, b];
    else if (name === "scale" && (args.length === 1 || args.length === 2)) next = [a, 0, 0, args.length === 1 ? a : b, 0, 0];
    else if (name === "rotate" && (args.length === 1 || args.length === 3)) {
      const radians = (a * Math.PI) / 180;
      const cos = Math.cos(radians);
      const sin = Math.sin(radians);
      next = [cos, sin, -sin, cos, b - b * cos + c * sin, c - b * sin - c * cos];
    } else throw new PdfRefusal(`The transform "${value}" holds ${name}, which the PDF export does not read.`);
    matrix = multiply(matrix, next);
  }
  if (rest !== "") throw new PdfRefusal(`The transform "${value}" is not one the PDF export reads.`);
  return matrix;
}

/** The matrix that applies `second` first, then `first`, as SVG composes a list of transforms. */
function multiply(first: Matrix, second: Matrix): Matrix {
  const [a, b, c, d, e, f] = first;
  const [g, h, i, j, k, l] = second;
  return [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
}

/** The bytes of a text in WinAnsiEncoding, refusing a character the core fonts do not hold. */
function encode(text: string, font: Font): number[] {
  const bytes: number[] = [];
  for (const character of text) {
    const code = character.codePointAt(0) as number;
    const byte = code >= 32 && code <= 126 ? code : code >= 160 && code <= 255 ? code : WINANSI_HIGH.get(code);
    const width = byte === undefined ? 0 : font.widths ? (font.widths[byte - 32] ?? 0) : 600;
    if (byte === undefined || width === 0) {
      throw new PdfRefusal(
        `The text "${text}" holds ${JSON.stringify(character)} (U+${code.toString(16).toUpperCase().padStart(4, "0")}), which the fonts of a PDF without embedded fonts do not hold. Export the scene as SVG or PNG.`,
      );
    }
    bytes.push(byte);
  }
  return bytes;
}

function hex(bytes: readonly number[]): string {
  return bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** A text string of PDF in UTF-16BE with its byte order mark, written in hexadecimal. */
function utf16(text: string): string {
  let out = "feff";
  for (let at = 0; at < text.length; at += 1) out += text.charCodeAt(at).toString(16).padStart(4, "0");
  return out;
}

/** A literal string of PDF of letters, digits and hyphens, such as a language tag. */
function literal(text: string): string {
  if (!/^[A-Za-z0-9-]+$/.test(text)) throw new PdfRefusal(`The language "${text}" is not a language tag.`);
  return `(${text})`;
}

/** A number of PDF: at most three decimals, no exponent, no negative zero. */
function num(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/** A fingerprint of the file for its `/ID`: two 64-bit FNV-1a hashes, 32 hexadecimal digits. */
function fingerprint(text: string): string {
  const hash = (seed: bigint): string => {
    let value = seed;
    for (let at = 0; at < text.length; at += 1) {
      value ^= BigInt(text.charCodeAt(at));
      value = (value * 0x100000001b3n) & 0xffffffffffffffffn;
    }
    return value.toString(16).padStart(16, "0");
  };
  return hash(0xcbf29ce484222325n) + hash(0x84222325cbf29ce4n);
}
