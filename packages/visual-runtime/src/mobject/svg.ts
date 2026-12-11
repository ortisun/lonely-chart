// Objects made from SVG, as Manim's SVGMobject: a path from its data, or a whole drawing whose
// shapes become the inner objects of one object, in the order of the file. SVG comes from
// outside, so it is read by a small reader of our own with limits, and what could run code,
// fetch another file or expand without end is refused with an error that names it (the
// threat model, "Imported diagrams"): no script, no foreignObject, no use, no image, no style
// element, no `on` attribute, no reference to another file or element, no entity and no
// doctype. The runtime has no DOM, and a DOMParser would read more than the engine draws.
//
// The y axis of SVG goes down and the one of the scene goes up, so every point is flipped;
// then the drawing is centered and scaled to a height, two scene units by default, as in
// Manim.
import { color as parseColor } from "d3-color";

import { type Points, parseSvgPath } from "../math/bezier.ts";
import type { Vec3 } from "../math/vec.ts";
import { FOREGROUND, type Paint } from "../paint.ts";
import { type StyleOptions, VMobject } from "./vmobject.ts";

/** The most bytes of SVG text the reader takes: 1 MiB. */
export const MAX_SVG_BYTES = 1024 * 1024;

/** The most elements an SVG may hold. */
export const MAX_SVG_ELEMENTS = 10_000;

/** The deepest elements may be nested. */
export const MAX_SVG_DEPTH = 64;

/** How an object made from SVG is placed and looks. A style given here replaces the one of the file. */
export interface SvgOptions extends StyleOptions {
  /** The height of the drawing, in scene units: 2 by default. */
  readonly height?: number;
  /** The width of the drawing, in scene units, in place of the height. */
  readonly width?: number;
  /** Put the center of the drawing at the center of the scene: true by default. */
  readonly center?: boolean;
}

// ----- Reading the text -----

/** An element of the text, with its attributes and what is inside it. */
interface XmlElement {
  readonly name: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly children: XmlElement[];
  text: string;
}

const NAME = /[A-Za-z_][\w.:-]*/y;
const SPACE = /\s*/y;
const EQUALS = /\s*=\s*/y;

/** The text a sticky expression matches at a place, or undefined: no copy of the rest of the text is made. */
function matchAt(pattern: RegExp, text: string, at: number): string | undefined {
  pattern.lastIndex = at;
  return pattern.exec(text)?.[0];
}

/** Elements refused wherever they are, each with what it would do. */
const DANGEROUS: Readonly<Record<string, string>> = {
  script: "it runs code",
  foreignobject: "it carries markup that is not SVG",
  use: "it refers to another element or file",
  image: "it fetches a picture from an address",
  style: "it holds style sheets, which can fetch other files",
  iframe: "it loads another page",
  a: "it is a link",
  feimage: "it fetches a picture from an address",
  set: "it changes attributes as time passes",
  animate: "it changes attributes as time passes",
  animatetransform: "it changes attributes as time passes",
  animatemotion: "it changes attributes as time passes",
};

function localName(name: string): string {
  const at = name.indexOf(":");
  return (at >= 0 ? name.slice(at + 1) : name).toLowerCase();
}

/** Decode the references of a text: the five of XML and the numbered ones. Any other is an entity, refused. */
function decode(text: string): string {
  return text.replace(/&([^;&\s]*);?/g, (whole, body: string) => {
    if (!whole.endsWith(";")) throw new Error("The SVG has a & that starts no reference: write & as &amp;.");
    const named: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
    const known = named[body];
    if (known !== undefined) return known;
    const number = /^#(\d+)$/.exec(body)?.[1] ?? null;
    const hex = /^#x([0-9a-fA-F]+)$/.exec(body)?.[1] ?? null;
    const code = number !== null ? Number.parseInt(number, 10) : hex !== null ? Number.parseInt(hex, 16) : null;
    if (code !== null && code <= 0x10ffff) return String.fromCodePoint(code);
    throw new Error(`The SVG uses the entity &${body};, and entities are not read: an entity can expand without end or name a file.`);
  });
}

function checkAttribute(element: string, name: string, value: string): void {
  const lower = name.toLowerCase();
  if (lower.startsWith("on")) {
    throw new Error(`The SVG gives <${element}> the attribute ${name}, which runs code: an SVG drawn by the engine holds no script.`);
  }
  if (lower === "href" || lower.endsWith(":href") || lower === "src") {
    throw new Error(`The SVG gives <${element}> the attribute ${name}, a reference to another file or element, which the engine does not follow.`);
  }
  if (/url\s*\(/i.test(value)) {
    throw new Error(`The SVG gives <${element}> the attribute ${name} the value "${value}", a reference to another file or element, which the engine does not follow.`);
  }
}

/**
 * Read SVG text into a tree of elements, refusing what could run code, fetch a file or
 * expand without end.
 */
function readXml(text: string): XmlElement {
  if (text.length > MAX_SVG_BYTES || new TextEncoder().encode(text).length > MAX_SVG_BYTES) {
    throw new Error(`The SVG text is more than ${MAX_SVG_BYTES} bytes (1 MiB): give a smaller drawing.`);
  }
  let at = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const stack: XmlElement[] = [];
  let root: XmlElement | null = null;
  let elements = 0;
  const where = (): string => `at character ${at}`;
  while (at < text.length) {
    const open = text.indexOf("<", at);
    const between = text.slice(at, open < 0 ? text.length : open);
    if (between.trim() !== "") {
      const parent = stack.at(-1);
      if (!parent) throw new Error(`The SVG has text outside its <svg> element ${where()}: give the text of one SVG drawing.`);
      parent.text += decode(between);
    }
    if (open < 0) break;
    at = open;
    if (text.startsWith("<!--", at)) {
      const end = text.indexOf("-->", at + 4);
      if (end < 0) throw new Error(`The SVG has a comment that does not end ${where()}.`);
      at = end + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", at)) {
      throw new Error("The SVG holds a CDATA section, which only a style or a script needs, and the engine reads neither.");
    }
    if (text.startsWith("<!", at)) {
      const what = /^<!doctype/i.test(text.slice(at, at + 9)) ? "a doctype" : /^<!entity/i.test(text.slice(at, at + 8)) ? "an entity declaration" : "a declaration";
      throw new Error(`The SVG holds ${what}, which is not read: a doctype can declare entities that expand without end or name a file.`);
    }
    if (text.startsWith("<?", at)) {
      const end = text.indexOf("?>", at + 2);
      if (end < 0) throw new Error(`The SVG has a processing instruction that does not end ${where()}.`);
      const target = matchAt(NAME, text, at + 2) ?? "";
      if (target.toLowerCase() !== "xml" || root !== null || stack.length > 0) {
        throw new Error(`The SVG holds the processing instruction <?${target}?>, which is not read: one such as xml-stylesheet fetches another file.`);
      }
      at = end + 2;
      continue;
    }
    if (text.startsWith("</", at)) {
      const name = matchAt(NAME, text, at + 2);
      const close = text.indexOf(">", at);
      const top = stack.pop();
      if (!name || close < 0 || text.slice(at + 2 + name.length, close).trim() !== "") throw new Error(`The SVG has a closing tag that cannot be read ${where()}.`);
      if (!top || top.name !== name) throw new Error(`The SVG closes <${name}> ${where()}, which is not the element open there${top ? ` (<${top.name}>)` : ""}.`);
      at = close + 1;
      continue;
    }
    // An opening tag.
    const name = matchAt(NAME, text, at + 1);
    if (!name) throw new Error(`The SVG has a < that starts no tag ${where()}: write < as &lt;.`);
    const danger = DANGEROUS[localName(name)];
    if (danger) throw new Error(`The SVG holds a <${name}> element, which is refused because ${danger}.`);
    elements += 1;
    if (elements > MAX_SVG_ELEMENTS) throw new Error(`The SVG holds more than ${MAX_SVG_ELEMENTS} elements: give a simpler drawing.`);
    if (stack.length >= MAX_SVG_DEPTH) throw new Error(`The SVG nests elements more than ${MAX_SVG_DEPTH} deep.`);
    at += 1 + name.length;
    const attributes = new Map<string, string>();
    let selfClosing = false;
    for (;;) {
      const space = matchAt(SPACE, text, at)?.length ?? 0;
      at += space;
      if (text.startsWith("/>", at)) {
        selfClosing = true;
        at += 2;
        break;
      }
      if (text.startsWith(">", at)) {
        at += 1;
        break;
      }
      const attribute = matchAt(NAME, text, at);
      if (!attribute || space === 0) throw new Error(`The SVG has a tag <${name}> that cannot be read ${where()}.`);
      at += attribute.length;
      const equals = matchAt(EQUALS, text, at);
      if (!equals) throw new Error(`The SVG gives <${name}> the attribute ${attribute} with no value ${where()}.`);
      at += equals.length;
      const quote = text[at];
      if (quote !== '"' && quote !== "'") throw new Error(`The SVG gives <${name}> the attribute ${attribute} a value with no quotes ${where()}.`);
      const end = text.indexOf(quote, at + 1);
      if (end < 0) throw new Error(`The SVG gives <${name}> the attribute ${attribute} a value that does not end.`);
      const value = decode(text.slice(at + 1, end));
      if (value.includes("<")) throw new Error(`The SVG gives <${name}> the attribute ${attribute} a value with a <, which XML does not allow.`);
      checkAttribute(name, attribute, value);
      if (attributes.has(attribute)) throw new Error(`The SVG gives <${name}> the attribute ${attribute} twice.`);
      attributes.set(attribute, value);
      at = end + 1;
    }
    const element: XmlElement = { name, attributes, children: [], text: "" };
    const parent = stack.at(-1);
    if (parent) parent.children.push(element);
    else if (root) throw new Error("The SVG has more than one element at its top: give one <svg> element.");
    else root = element;
    if (!selfClosing) stack.push(element);
  }
  if (stack.length > 0) throw new Error(`The SVG does not close <${(stack.at(-1) as XmlElement).name}>: the text ends inside it.`);
  if (!root) throw new Error("The SVG text holds no element: give the text of an <svg> drawing.");
  if (localName(root.name) !== "svg") throw new Error(`The SVG text starts with a <${root.name}> element, and an SVG drawing starts with <svg>.`);
  return root;
}

// ----- Reading numbers, transforms and paints -----

/** An affine transform of the plane, as SVG writes it: `[a, b, c, d, e, f]`. */
type Affine = readonly [number, number, number, number, number, number];

const IDENTITY: Affine = [1, 0, 0, 1, 0, 0];

function compose(m: Affine, n: Affine): Affine {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;

function length(element: string, name: string, value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const trimmed = value.trim();
  const matched = NUMBER.exec(trimmed)?.[0];
  const unit = matched === undefined ? trimmed : trimmed.slice(matched.length);
  if (matched === undefined || (unit !== "" && unit !== "px")) {
    throw new Error(`The SVG gives <${element}> a ${name} of "${value}", which the engine does not read: give a number in the units of the drawing.`);
  }
  const number = Number(matched);
  if (!Number.isFinite(number)) throw new Error(`The SVG gives <${element}> a ${name} of "${value}", which is not a finite number.`);
  return number;
}

function numberList(element: string, name: string, value: string): number[] {
  const parts = value.trim() === "" ? [] : value.trim().split(/[\s,]+/);
  return parts.map((part) => length(element, name, part, 0));
}

function transformOf(element: string, value: string | undefined): Affine {
  if (value === undefined) return IDENTITY;
  let matrix = IDENTITY;
  const pattern = /\s*([A-Za-z]+)\s*\(([^)]*)\)\s*,?/y;
  let at = 0;
  while (at < value.length) {
    if (value.slice(at).trim() === "") break;
    pattern.lastIndex = at;
    const found = pattern.exec(value);
    if (!found) throw new Error(`The SVG gives <${element}> the transform "${value}", which cannot be read.`);
    at = pattern.lastIndex;
    const kind = found[1] as string;
    const args = numberList(element, "transform", found[2] as string);
    const count = (...allowed: number[]): void => {
      if (!allowed.includes(args.length)) throw new Error(`The SVG gives ${kind} in a transform of <${element}> ${args.length} numbers, and it takes ${allowed.join(" or ")}.`);
    };
    const [p = 0, q = 0, r = 0] = args;
    let step: Affine;
    switch (kind) {
      case "matrix":
        count(6);
        step = args as unknown as Affine;
        break;
      case "translate":
        count(1, 2);
        step = [1, 0, 0, 1, p, args.length === 2 ? q : 0];
        break;
      case "scale":
        count(1, 2);
        step = [p, 0, 0, args.length === 2 ? q : p, 0, 0];
        break;
      case "rotate": {
        count(1, 3);
        const angle = (p * Math.PI) / 180;
        const turn: Affine = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0];
        step = args.length === 3 ? compose(compose([1, 0, 0, 1, q, r], turn), [1, 0, 0, 1, -q, -r]) : turn;
        break;
      }
      case "skewX":
        count(1);
        step = [1, 0, Math.tan((p * Math.PI) / 180), 1, 0, 0];
        break;
      case "skewY":
        count(1);
        step = [1, Math.tan((p * Math.PI) / 180), 0, 1, 0, 0];
        break;
      default:
        throw new Error(`The SVG gives <${element}> the transform ${kind}, which is not one of SVG: use matrix, translate, scale, rotate, skewX or skewY.`);
    }
    matrix = compose(matrix, step);
  }
  return matrix;
}

/** The look a shape inherits, as the tree of the file is walked down. */
interface Look {
  readonly fill: Paint | null;
  readonly fillOpacity: number;
  readonly stroke: Paint | null;
  readonly strokeOpacity: number;
  readonly strokeWidth: number;
  /** The product of the opacities of the element and of the groups around it. */
  readonly opacity: number;
  /** What `currentColor` names. */
  readonly color: Paint;
  readonly nonScaling: boolean;
  readonly hidden: boolean;
}

/** The look of SVG before any attribute: a fill of the color of text (black in SVG), and no stroke. */
const INITIAL: Look = { fill: FOREGROUND, fillOpacity: 1, stroke: null, strokeOpacity: 1, strokeWidth: 1, opacity: 1, color: FOREGROUND, nonScaling: false, hidden: false };

/** A paint of SVG, with the opacity it carries: `none` is null, `currentColor` the color of text unless `color` says otherwise. */
function paintOf(element: string, name: string, value: string, look: Look, inherited: Paint | null): [Paint | null, number] {
  const trimmed = value.trim();
  if (trimmed === "none") return [null, 1];
  if (trimmed === "inherit") return [inherited, 1];
  if (trimmed.toLowerCase() === "currentcolor") return [look.color, 1];
  const parsed = parseColor(trimmed);
  if (!parsed) throw new Error(`The SVG gives <${element}> the ${name} "${value}", which is not a color: use a CSS color, none or currentColor.`);
  if (parsed.opacity <= 0) return [null, 1];
  return [parsed.formatHex(), parsed.opacity];
}

function unit(element: string, name: string, value: string): number {
  const number = length(element, name, value, 1);
  return Math.max(0, Math.min(1, number));
}

/** The presentation of an element: its attributes, then its style attribute, which wins. */
function presentation(element: XmlElement): Map<string, string> {
  const result = new Map(element.attributes);
  const style = element.attributes.get("style");
  if (style !== undefined) {
    for (const declaration of style.split(";")) {
      const colon = declaration.indexOf(":");
      if (colon < 0) continue;
      const property = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration
        .slice(colon + 1)
        .replace(/!important/i, "")
        .trim();
      if (property !== "") result.set(property, value);
    }
  }
  return result;
}

function lookOf(element: XmlElement, parent: Look): Look {
  const name = element.name;
  const read = presentation(element);
  let look: Look = parent;
  const color = read.get("color");
  if (color !== undefined) {
    const [paint] = paintOf(name, "color", color, look, parent.color);
    look = { ...look, color: paint ?? parent.color };
  }
  const fill = read.get("fill");
  let fillOpacity = parent.fillOpacity;
  if (fill !== undefined) {
    const [paint, alpha] = paintOf(name, "fill", fill, look, parent.fill);
    look = { ...look, fill: paint };
    fillOpacity = alpha;
  }
  const stroke = read.get("stroke");
  let strokeOpacity = parent.strokeOpacity;
  if (stroke !== undefined) {
    const [paint, alpha] = paintOf(name, "stroke", stroke, look, parent.stroke);
    look = { ...look, stroke: paint };
    strokeOpacity = alpha;
  }
  const fo = read.get("fill-opacity");
  const so = read.get("stroke-opacity");
  const op = read.get("opacity");
  const sw = read.get("stroke-width");
  const effect = read.get("vector-effect");
  const display = read.get("display");
  const visibility = read.get("visibility");
  return {
    ...look,
    fillOpacity: fo === undefined ? fillOpacity : unit(name, "fill-opacity", fo) * (fill === undefined ? 1 : fillOpacity),
    strokeOpacity: so === undefined ? strokeOpacity : unit(name, "stroke-opacity", so) * (stroke === undefined ? 1 : strokeOpacity),
    opacity: parent.opacity * (op === undefined ? 1 : unit(name, "opacity", op)),
    strokeWidth: sw === undefined ? parent.strokeWidth : Math.max(0, length(name, "stroke-width", sw, 1)),
    nonScaling: effect === undefined ? parent.nonScaling : effect.trim() === "non-scaling-stroke",
    hidden: display?.trim() === "none" ? true : visibility === undefined ? parent.hidden : visibility.trim() === "hidden" || visibility.trim() === "collapse",
  };
}

// ----- Turning shapes into paths -----

/** The path data of a basic shape of SVG, so that one reader turns every shape into curves. */
function shapeData(element: XmlElement): string | null {
  const name = localName(element.name);
  const a = element.attributes;
  const n = (attribute: string, fallback = 0): number => length(element.name, attribute, a.get(attribute), fallback);
  const positive = (attribute: string, value: number): number => {
    if (value < 0) throw new Error(`The SVG gives <${element.name}> a ${attribute} under 0, which SVG does not allow.`);
    return value;
  };
  switch (name) {
    case "path":
      return a.get("d") ?? "";
    case "rect": {
      const [x, y] = [n("x"), n("y")];
      const width = positive("width", n("width"));
      const height = positive("height", n("height"));
      if (width === 0 || height === 0) return "";
      const rxGiven = a.has("rx") ? positive("rx", n("rx")) : null;
      const ryGiven = a.has("ry") ? positive("ry", n("ry")) : null;
      const rx = Math.min(rxGiven ?? ryGiven ?? 0, width / 2);
      const ry = Math.min(ryGiven ?? rxGiven ?? 0, height / 2);
      if (rx === 0 || ry === 0) return `M${x} ${y} H${x + width} V${y + height} H${x} Z`;
      const arc = (toX: number, toY: number): string => `A${rx} ${ry} 0 0 1 ${toX} ${toY}`;
      return [
        `M${x + rx} ${y}`,
        `H${x + width - rx}`,
        arc(x + width, y + ry),
        `V${y + height - ry}`,
        arc(x + width - rx, y + height),
        `H${x + rx}`,
        arc(x, y + height - ry),
        `V${y + ry}`,
        arc(x + rx, y),
        "Z",
      ].join(" ");
    }
    case "circle":
    case "ellipse": {
      const [cx, cy] = [n("cx"), n("cy")];
      const rx = positive(name === "circle" ? "r" : "rx", n(name === "circle" ? "r" : "rx"));
      const ry = name === "circle" ? rx : positive("ry", n("ry"));
      if (rx === 0 || ry === 0) return "";
      return `M${cx + rx} ${cy} A${rx} ${ry} 0 0 1 ${cx} ${cy + ry} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy} A${rx} ${ry} 0 0 1 ${cx} ${cy - ry} A${rx} ${ry} 0 0 1 ${cx + rx} ${cy} Z`;
    }
    case "line":
      return `M${n("x1")} ${n("y1")} L${n("x2")} ${n("y2")}`;
    case "polyline":
    case "polygon": {
      const numbers = numberList(element.name, "points", a.get("points") ?? "");
      if (numbers.length % 2 === 1) throw new Error(`The SVG gives <${element.name}> an odd count of numbers as points: each point is two numbers.`);
      if (numbers.length < 4) return "";
      const pairs: string[] = [];
      for (let at = 0; at < numbers.length; at += 2) pairs.push(`${numbers[at]} ${numbers[at + 1]}`);
      return `M${pairs.join(" L")}${name === "polygon" ? " Z" : ""}`;
    }
    default:
      return null;
  }
}

/** A shape read from the file, before the drawing is flipped and scaled. */
interface Shape {
  readonly points: Points;
  readonly look: Look;
  /** How much the transforms of the shape scale a length. */
  readonly stretch: number;
  readonly open: boolean;
}

const SHAPES = new Set(["path", "rect", "circle", "ellipse", "line", "polyline", "polygon"]);
const SKIPPED = new Set(["title", "desc", "metadata"]);

function collect(element: XmlElement, matrix: Affine, parent: Look, shapes: Shape[], isRoot: boolean): void {
  const name = localName(element.name);
  if (SKIPPED.has(name)) return;
  if (name === "defs" && element.children.length === 0) return;
  if (name === "svg" && !isRoot) throw new Error("The SVG holds an <svg> inside another, which the engine does not read: give one drawing.");
  if (name !== "svg" && name !== "g" && !SHAPES.has(name)) {
    throw new Error(`The SVG holds a <${element.name}> element, which the engine does not read: it reads svg, g, path, rect, circle, ellipse, line, polyline and polygon.`);
  }
  const look = lookOf(element, parent);
  if (presentation(element).get("display")?.trim() === "none") return;
  const own = compose(matrix, isRoot ? IDENTITY : transformOf(element.name, element.attributes.get("transform")));
  if (SHAPES.has(name)) {
    const data = shapeData(element) as string;
    let points: Points;
    try {
      points = parseSvgPath(data);
    } catch (error) {
      throw new Error(`The SVG gives a <${element.name}> path data that cannot be read: ${(error as Error).message}`);
    }
    const placed = points.map((p): Vec3 => [own[0] * p[0] + own[2] * p[1] + own[4], own[1] * p[0] + own[3] * p[1] + own[5], 0]);
    shapes.push({ points: placed, look, stretch: Math.sqrt(Math.abs(own[0] * own[3] - own[1] * own[2])), open: name === "line" || name === "polyline" });
    return;
  }
  for (const child of element.children) collect(child, own, look, shapes, false);
}

function applyOverrides(target: VMobject, options: SvgOptions): void {
  if (options.color !== undefined) target.setColor(options.color);
  const style: { -readonly [K in keyof StyleOptions]: StyleOptions[K] } = {};
  if (options.fillColor !== undefined) style.fillColor = options.fillColor;
  if (options.fillOpacity !== undefined) style.fillOpacity = options.fillOpacity;
  if (options.strokeColor !== undefined) style.strokeColor = options.strokeColor;
  if (options.strokeWidth !== undefined) style.strokeWidth = options.strokeWidth;
  if (options.strokeOpacity !== undefined) style.strokeOpacity = options.strokeOpacity;
  target.setStyle(style);
}

function place(target: VMobject, options: SvgOptions): void {
  const size = (value: number | undefined, name: string): number | undefined => {
    if (value !== undefined && !(value > 0 && Number.isFinite(value))) throw new Error(`The ${name} of an object made from SVG is a number of scene units over 0, and it is ${value}.`);
    return value;
  };
  const width = size(options.width, "width");
  const height = size(options.height, "height") ?? 2;
  if (width !== undefined) target.setWidth(width);
  else if (target.getHeight() > 1e-12) target.setHeight(height);
  else target.setWidth(height);
  if (options.center ?? true) target.center();
}

/**
 * A shape from the data of an SVG path, flipped so that y goes up, centered and scaled to a
 * height. It is drawn as a stroke of the color of text unless a style says otherwise.
 *
 * @example
 * const wave = new SvgPath("M0 10 C10 0 20 0 30 10 S50 20 60 10", { height: 1, color: BLUE });
 *
 * @throws Error when the data is more than 1 MiB, has a command that SVG does not have, or
 * has more commands than the reader takes.
 */
export class SvgPath extends VMobject {
  constructor(data: string, options: SvgOptions = {}) {
    super(options);
    if (data.length > MAX_SVG_BYTES) throw new Error(`The path data is more than ${MAX_SVG_BYTES} characters (1 MiB): give a simpler path.`);
    this.points = parseSvgPath(data).map((p): Vec3 => [p[0], -p[1], 0]);
    place(this, options);
  }
}

/**
 * A drawing from the text of an SVG file. Each shape of the file (path, rect, circle,
 * ellipse, line, polyline, polygon) is an inner object, in the order of the file, with the
 * fill, the stroke and the opacities the file gives it and the transforms of the groups
 * around it. `currentColor` is the color of text of the theme, and so is a fill that the file
 * leaves out. A stroke scales with the drawing, as SVG draws it; a stroke with
 * `vector-effect="non-scaling-stroke"` keeps its width, read as a stroke width of the engine,
 * as Manim reads every stroke.
 *
 * @example
 * const check = new SvgMobject(checkSvgText, { height: 1, color: TEAL });
 * stage.play(create(check));
 *
 * @throws Error when the text is more than 1 MiB or holds more than 10000 elements, when it
 * holds a script, a foreignObject, a use, an image, a style element, an `on` attribute, a
 * reference to another file or element, an entity or a doctype, or an element the engine
 * does not read, and when a number, a color or a transform cannot be read.
 */
export class SvgMobject extends VMobject {
  /** The words of the `<title>` of the drawing, which say what it shows, or null. */
  title: string | null;

  constructor(text: string, options: SvgOptions = {}) {
    super();
    const root = readXml(text);
    const shapes: Shape[] = [];
    collect(root, IDENTITY, INITIAL, shapes, true);
    const heading = root.children.find((child) => localName(child.name) === "title");
    this.title = heading ? heading.text.trim().replace(/\s+/g, " ") || null : null;
    const made = shapes.map(({ points, look, open }) => {
      const shape = new VMobject();
      shape.points = points.map((p): Vec3 => [p[0], -p[1], 0]);
      const seen = look.hidden ? 0 : look.opacity;
      shape.fillPaint = look.fill ?? FOREGROUND;
      shape.fillOpacity = look.fill === null || open ? 0 : look.fillOpacity * seen;
      shape.strokePaint = look.stroke ?? FOREGROUND;
      shape.strokeOpacity = look.stroke === null ? 0 : look.strokeOpacity * seen;
      return shape;
    });
    this.add(...made);
    const before = this.getHeight();
    place(this, options);
    // Scene units for one unit of the file, now that the drawing has its size.
    const ratio = before > 1e-12 ? this.getHeight() / before : this.getWidth() / Math.max(1e-12, made.length > 0 ? spanOf(shapes) : 1);
    made.forEach((shape, at) => {
      const { look, stretch } = shapes[at] as Shape;
      shape.strokeWidth = look.stroke === null ? 0 : look.nonScaling ? look.strokeWidth : look.strokeWidth * stretch * ratio * 100;
    });
    applyOverrides(this, options);
  }
}

/** The width of the shapes as the file draws them, for a drawing with no height. */
function spanOf(shapes: readonly Shape[]): number {
  const xs = shapes.flatMap((shape) => shape.points.map((p) => p[0]));
  return xs.length > 0 ? Math.max(...xs) - Math.min(...xs) : 1;
}
