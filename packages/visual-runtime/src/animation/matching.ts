// Transformations that match the pieces of two objects: a piece of the one moves to the same
// piece of the other, and what has no match fades out or in. It is how an equation is
// rearranged on screen: the `x` that crosses the `=` stays the same `x`.
//
// The pieces that move are copies, made when the animation is set up, put on the stage for
// its time and taken off at its end, when the target takes the place of the source. The source
// and the target are never changed, so either can be shown, transformed or matched again.
import { Group, type Mobject } from "../mobject/mobject.ts";
import { Text } from "../mobject/text.ts";
import { MathTex, SingleStringMathTex, TexGlyph, TexPart } from "../mobject/tex.ts";
import { VGroup } from "../mobject/vmobject.ts";
import { Animation, type StageLike } from "./animation.ts";
import { fadeIn, fadeOut } from "./fading.ts";
import { FadeTransform, Transform, type TransformOptions } from "./transform.ts";

/** What a matching transformation accepts. */
export interface TransformMatchingOptions extends TransformOptions {
  /** Turn the pieces that have no match into one another instead of fading them: false by default. */
  readonly transformMismatches?: boolean;
  /** Fade the pieces that have no match into one another, in place and size: false by default. */
  readonly fadeTransformMismatches?: boolean;
}

/** What {@link transformMatchingTex} accepts. */
export interface TransformMatchingTexOptions extends TransformMatchingOptions {
  /** Parts to match although their TeX differs, from the TeX of the source to the TeX of the target. */
  readonly keyMap?: Readonly<Record<string, string>>;
}

/** The pieces of two objects, matched. */
export interface Pairing {
  /** Groups of pieces of the source, each with the pieces of the target it turns into. */
  readonly matched: ReadonlyArray<readonly [readonly Mobject[], readonly Mobject[]]>;
  /** The pieces of the source with no match. */
  readonly sourceRest: readonly Mobject[];
  /** The pieces of the target with no match. */
  readonly targetRest: readonly Mobject[];
}

/** Pieces grouped by a key, in the order the keys first appear. */
function groupBy(pieces: readonly Mobject[], keyOf: (piece: Mobject) => string): Map<string, Mobject[]> {
  const groups = new Map<string, Mobject[]>();
  for (const piece of pieces) {
    const key = keyOf(piece);
    groups.set(key, [...(groups.get(key) ?? []), piece]);
  }
  return groups;
}

/** Pair the pieces of two objects that have the same key. */
function pairByKey(source: readonly Mobject[], target: readonly Mobject[], keyOf: (piece: Mobject) => string, keyMap: Readonly<Record<string, string>> = {}): Pairing {
  const from = groupBy(source, keyOf);
  const to = groupBy(target, keyOf);
  const matched: Array<readonly [Mobject[], Mobject[]]> = [];
  const used = new Set<string>();
  for (const [key, pieces] of from) {
    const wanted = keyMap[key] ?? key;
    const counterpart = to.get(wanted);
    if (counterpart && !used.has(wanted)) {
      matched.push([pieces, counterpart]);
      used.add(wanted);
    }
  }
  const matchedSource = new Set(matched.flatMap(([pieces]) => pieces));
  return {
    matched,
    sourceRest: source.filter((piece) => !matchedSource.has(piece)),
    targetRest: [...to].filter(([key]) => !used.has(key)).flatMap(([, pieces]) => pieces),
  };
}

/**
 * The key of a shape for {@link transformMatchingShapes}: the identity of a glyph of TeX, the
 * characters of a text, or else the points of the shape with its center at the origin and its
 * height 1, rounded, so that the same shape matches at any place and size.
 */
export function shapeKey(piece: Mobject): string {
  if (piece instanceof TexGlyph) return `glyph:${piece.texId}`;
  if (piece instanceof Text) return `text:${piece.text}`;
  const { min, max } = piece.getBoundingBox();
  const size = Math.max(max[1] - min[1], max[0] - min[0], 1e-9);
  const cx = (min[0] + max[0]) / 2;
  const cy = (min[1] + max[1]) / 2;
  return `shape:${piece.points.map((point) => `${Math.round(((point[0] - cx) / size) * 100)},${Math.round(((point[1] - cy) / size) * 100)}`).join(" ")}`;
}

/**
 * The animation behind the matching transformations: it pairs the pieces of the source and of
 * the target when it is set up, and plays a transformation or a fade for each. A new way of
 * matching gives it a function that pairs the pieces.
 *
 * @example
 * const byName = (a: Mobject, b: Mobject): Pairing => ({ matched: [[[a], [b]]], sourceRest: [], targetRest: [] });
 * stage.play(new TransformMatching(square, circle, byName));
 */
export class TransformMatching extends Animation {
  /** The object the animation ends with on the stage. */
  readonly target: Mobject;
  private readonly pair: (source: Mobject, target: Mobject) => Pairing;
  private readonly options: TransformMatchingOptions;
  private children: Animation[] = [];
  private added: Mobject[] = [];

  constructor(source: Mobject, target: Mobject, pair: (source: Mobject, target: Mobject) => Pairing, options: TransformMatchingOptions = {}) {
    super(source, options);
    if (source === target) throw new Error("A matching transformation needs two objects: the target is the source itself.");
    this.target = target;
    this.pair = pair;
    this.options = options;
  }

  override setup(stage: StageLike): void {
    const { matched, sourceRest, targetRest } = this.pair(this.mobject, this.target);
    // Every animation of the group has the time and the rate of the group, as play set them.
    const child: TransformOptions = { ...this.options, runTime: this.runTime, rateFunc: this.rateFunc, lagRatio: 0 };
    const copies = (pieces: readonly Mobject[]): Mobject => {
      const made = pieces.map((piece) => piece.copy().clearUpdaters());
      return made.length === 1 ? (made[0] as Mobject) : new VGroup(...made);
    };
    const model = (pieces: readonly Mobject[]): Mobject => (pieces.length === 1 ? (pieces[0] as Mobject) : new Group(...pieces));
    const children: Animation[] = [];
    const added: Mobject[] = [];
    for (const [from, to] of matched) {
      const piece = copies(from);
      added.push(piece);
      children.push(new Transform(piece, model(to), child));
    }
    if (sourceRest.length > 0 && targetRest.length > 0 && this.options.transformMismatches) {
      const piece = copies(sourceRest);
      added.push(piece);
      children.push(new Transform(piece, model(targetRest), child));
    } else if (sourceRest.length > 0 && targetRest.length > 0 && this.options.fadeTransformMismatches) {
      const from = copies(sourceRest);
      const to = copies(targetRest);
      added.push(from, to);
      children.push(new FadeTransform(from, to, child));
    } else {
      if (sourceRest.length > 0) {
        const piece = copies(sourceRest);
        added.push(piece);
        children.push(fadeOut(piece, { ...child, ...(targetRest.length > 0 ? { targetPosition: model(targetRest).getCenter() } : {}) }));
      }
      if (targetRest.length > 0) {
        const piece = copies(targetRest);
        added.push(piece);
        children.push(fadeIn(piece, child));
      }
    }
    this.children = children;
    this.added = added;
    stage.remove(this.mobject);
    for (const animation of children) animation.setup(stage);
  }

  override begin(): void {
    for (const animation of this.children) animation.begin();
  }

  override interpolate(alpha: number): void {
    for (const animation of this.children) animation.interpolate(alpha);
  }

  override finish(): void {
    for (const animation of this.children) animation.finish();
  }

  override cleanUp(stage: StageLike): void {
    for (const animation of this.children) animation.cleanUp(stage);
    stage.remove(...this.added);
    stage.add(this.target);
  }
}

/**
 * Turn one object into another by its shapes: each shape of the source moves to the same shape
 * of the target, at any place and size, and the shapes with no match fade. For formulas, a glyph
 * matches the same glyph.
 *
 * @example
 * stage.play(transformMatchingShapes(new MathTex("a+b"), new MathTex("b+a")));
 */
export function transformMatchingShapes(source: Mobject, target: Mobject, options: TransformMatchingOptions = {}): Animation {
  return new TransformMatching(source, target, (from, to) => pairByKey(from.familyWithPoints(), to.familyWithPoints(), shapeKey), options);
}

/** The parts of a formula, each with its TeX as its key. */
function texParts(mobject: Mobject): Array<readonly [Mobject, string]> {
  if (mobject instanceof MathTex) {
    // What is not a part, such as the line under a title, is matched by its shape.
    return mobject.submobjects.map((member) => [member, member instanceof TexPart ? member.texString.trim() : shapeKey(member)] as const);
  }
  if (mobject instanceof SingleStringMathTex) return [[mobject, mobject.texString.trim()]];
  throw new Error("transformMatchingTex matches the parts of MathTex and Tex: use transformMatchingShapes for other objects.");
}

/**
 * Turn one formula into another by its parts: a part moves to the part of the target with the
 * same TeX, and the parts with no match fade. Give the formulas as several strings, or isolate
 * substrings, so that what moves is a part of its own.
 *
 * @example
 * const before = new MathTex("x", "+", "2", "=", "5");
 * const after = new MathTex("x", "=", "5", "-", "2");
 * stage.add(before);
 * stage.play(transformMatchingTex(before, after));
 *
 * @throws Error when an object is not a formula of TeX.
 */
export function transformMatchingTex(source: Mobject, target: Mobject, options: TransformMatchingTexOptions = {}): Animation {
  texParts(source);
  texParts(target);
  return new TransformMatching(
    source,
    target,
    (from, to) => {
      const sourceParts = texParts(from);
      const targetParts = texParts(to);
      const keys = new Map<Mobject, string>([...sourceParts, ...targetParts]);
      return pairByKey(
        sourceParts.map(([part]) => part),
        targetParts.map(([part]) => part),
        (part) => keys.get(part) ?? "",
        options.keyMap,
      );
    },
    options,
  );
}

/**
 * The glyphs of two formulas paired by the longest common run of their identities, in reading
 * order: the matches of a diff.
 */
function pairByOrder(source: readonly TexGlyph[], target: readonly TexGlyph[]): Pairing {
  const n = source.length;
  const m = target.length;
  // lengths[i][j]: the longest common subsequence of source[i..] and target[j..].
  const lengths: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      const row = lengths[i] as number[];
      const below = lengths[i + 1] as number[];
      const same = (source[i] as TexGlyph).texId === (target[j] as TexGlyph).texId;
      row[j] = same ? (below[j + 1] as number) + 1 : Math.max(below[j] as number, row[j + 1] as number);
    }
  }
  const matched: Array<readonly [Mobject[], Mobject[]]> = [];
  const usedSource = new Set<Mobject>();
  const usedTarget = new Set<Mobject>();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const a = source[i] as TexGlyph;
    const b = target[j] as TexGlyph;
    if (a.texId === b.texId) {
      matched.push([[a], [b]]);
      usedSource.add(a);
      usedTarget.add(b);
      i += 1;
      j += 1;
    } else if (((lengths[i + 1] as number[])[j] as number) >= ((lengths[i] as number[])[j + 1] as number)) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return { matched, sourceRest: source.filter((glyph) => !usedSource.has(glyph)), targetRest: target.filter((glyph) => !usedTarget.has(glyph)) };
}

/** The most glyphs {@link transformMatchingStrings} compares, since its work grows as their product. */
const MAX_MATCHED_GLYPHS = 2000;

/**
 * Turn one formula into another glyph by glyph, after 3Blue1Brown's TransformMatchingStrings:
 * the glyphs are paired in reading order as a diff pairs characters, so the formulas need not
 * be split into parts. A glyph with no counterpart fades.
 *
 * @example
 * stage.play(transformMatchingStrings(new MathTex("e^{i\\pi}+1=0"), new MathTex("e^{i\\pi}=-1")));
 *
 * @throws Error when a formula has more than 2000 glyphs.
 */
export function transformMatchingStrings(source: Mobject, target: Mobject, options: TransformMatchingOptions = {}): Animation {
  const glyphs = (mobject: Mobject): TexGlyph[] => mobject.getFamily().filter((member): member is TexGlyph => member instanceof TexGlyph);
  return new TransformMatching(
    source,
    target,
    (from, to) => {
      const a = glyphs(from);
      const b = glyphs(to);
      if (a.length > MAX_MATCHED_GLYPHS || b.length > MAX_MATCHED_GLYPHS) {
        throw new Error(`transformMatchingStrings compares at most ${MAX_MATCHED_GLYPHS} glyphs a formula: use transformMatchingTex with parts.`);
      }
      const pairing = pairByOrder(a, b);
      // What is not a glyph of TeX (a shape added to a formula) is matched by its shape.
      const restA = from.familyWithPoints().filter((member) => !(member instanceof TexGlyph));
      const restB = to.familyWithPoints().filter((member) => !(member instanceof TexGlyph));
      if (restA.length === 0 && restB.length === 0) return pairing;
      const shapes = pairByKey(restA, restB, shapeKey);
      return {
        matched: [...pairing.matched, ...shapes.matched],
        sourceRest: [...pairing.sourceRest, ...shapes.sourceRest],
        targetRest: [...pairing.targetRest, ...shapes.targetRest],
      };
    },
    options,
  );
}
