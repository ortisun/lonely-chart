// The style panel: a floating panel over the left of the canvas while something is selected,
// as Excalidraw shows the style of a selection at its left (the brief of 2026-12-13, wave 1).
// Each row is a choice of one key, in the order of Excalidraw: stroke, background, stroke
// width, stroke style, sloppiness, edges, arrow type and arrowheads, font, text align and position; then the
// layers, the alignment of two things or more, and the actions. Every choice is one edit of
// the document, written in `style.ts`; this module only shows and asks.
import { ChoiceGroup, type ChoiceOption, ColorChoice, IconButton, QuickChoice, ValueSlider } from "@lonely-chart/design-system";
import { TIPS } from "@lonely-chart/renderer-svg";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalSpaceAround,
  ArrowDown,
  ArrowUp,
  BringToFront,
  Code,
  Copy,
  Ellipsis,
  Group,
  Pencil,
  SendToBack,
  Trash2,
  Type,
  Ungroup,
} from "lucide-react";

import type { Arrangement } from "./align.ts";
import { FILL_COLORS, QUICK_FILLS, QUICK_STROKES, STROKE_COLORS } from "./colors.ts";
import { type Layering, type StyleKey, type Styled, keysOf, sharedHex, sharedWord } from "./style.ts";

/** A picture of the panel, drawn in the color of the text at the size of an icon. */
type Picture = (props: { readonly className?: string; readonly "aria-hidden"?: "true" }) => React.ReactElement;

/** A picture of a line: its width and its dashes, in a box of 20. */
function linePicture(width: number, dash = ""): Picture {
  return ({ className }) => (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" focusable="false">
      <path d="M 3 10 L 17 10" stroke="currentColor" strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** A picture of a route of an arrow, in a box of 20. */
function routePicture(d: string): Picture {
  return ({ className }) => (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" focusable="false">
      <path d={d} stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/**
 * A picture of an arrowhead: a short line and the tip the canvas draws, from the same path,
 * turned to the left for the start.
 */
function headPicture(head: string, start: boolean): Picture {
  const tip = TIPS.find((each) => each.head === head);
  return ({ className }) => (
    <svg viewBox="0 0 28 20" className={className} aria-hidden="true" focusable="false" style={{ width: "28px" }}>
      <g transform={start ? "translate(28 0) scale(-1 1)" : undefined}>
        <path d={`M 2 10 L ${tip ? 14 + Number(tip.refX) : 24} 10`} stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
        {tip ? (
          <path
            d={tip.d}
            transform="translate(14 5)"
            fill={tip.paint === "ink" ? "currentColor" : tip.paint === "outline" ? "var(--lc-color-floating)" : "none"}
            stroke={tip.paint === "ink" ? "none" : "currentColor"}
            strokeWidth={tip.paint === "ink" ? 0 : 1.2}
            strokeLinejoin="round"
          />
        ) : null}
      </g>
    </svg>
  );
}

/** A picture of a corner: square for sharp edges, rounded for round ones, in a box of 20. */
function cornerPicture(d: string): Picture {
  return ({ className }) => (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" focusable="false">
      <path d={d} stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="0" />
    </svg>
  );
}

/** A picture of a fill: a square with the lines of it, or plain, in a box of 20. */
function fillPicture(lines: string, plain = false): Picture {
  return ({ className }) => (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" focusable="false">
      <rect x={3} y={3} width={14} height={14} rx={2} stroke="currentColor" strokeWidth={1.5} fill={plain ? "currentColor" : "none"} />
      {plain ? null : <path d={lines} stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" fill="none" />}
    </svg>
  );
}

const HACHURE = "M 3.5 9 L 9 3.5 M 3.5 14.5 L 14.5 3.5 M 6 16.5 L 16.5 6 M 11.5 16.5 L 16.5 11.5";
const FILL_STYLES: readonly ChoiceOption[] = [
  { value: "hachure", label: "Hachure", icon: fillPicture(HACHURE) },
  { value: "cross-hatch", label: "Cross-hatch", icon: fillPicture(`${HACHURE} M 11 3.5 L 16.5 9 M 5.5 3.5 L 16.5 14.5 M 3.5 6 L 14 16.5 M 3.5 11.5 L 8.5 16.5`) },
  { value: "solid", label: "Solid", icon: fillPicture("", true) },
];

const SLOPPINESS: readonly ChoiceOption[] = [
  { value: "architect", label: "Architect", icon: routePicture("M 2.5 12 C 6 5 8 5 10 10 C 12 15 14 15 17.5 8") },
  { value: "artist", label: "Artist", icon: routePicture("M 2.5 12 C 6 4 8 5 10 10 C 12 15 14 15 17.5 8 M 3 13 C 6 7 8 6 10 11 C 12 14 14.5 14 17 9.5") },
  { value: "cartoonist", label: "Cartoonist", icon: routePicture("M 2.5 11 C 5 3 8 4 9.5 10 C 11 16 15 16 17.5 6 M 2.5 14 C 7 8 7.5 4 10.5 11 C 13 17 14 12 17 10.5") },
];

const FONTS: readonly ChoiceOption[] = [
  { value: "hand-drawn", label: "Hand-drawn", icon: Pencil },
  { value: "normal", label: "Normal", icon: Type },
  { value: "code", label: "Code", icon: Code },
];

const EDGES: readonly ChoiceOption[] = [
  { value: "sharp", label: "Sharp", icon: cornerPicture("M 4 16 L 4 4 L 16 4") },
  { value: "round", label: "Round", icon: cornerPicture("M 4 16 L 4 10 Q 4 4 10 4 L 16 4") },
];

const WEIGHTS: readonly ChoiceOption[] = [
  { value: "thin", label: "Thin", icon: linePicture(1.5) },
  { value: "bold", label: "Bold", icon: linePicture(3) },
  { value: "extra", label: "Extra bold", icon: linePicture(4.5) },
];

const LINES: readonly ChoiceOption[] = [
  { value: "solid", label: "Solid", icon: linePicture(2) },
  { value: "dashed", label: "Dashed", icon: linePicture(2, "4 3") },
  { value: "dotted", label: "Dotted", icon: linePicture(2, "0 4") },
];

const ROUTES: readonly ChoiceOption[] = [
  { value: "straight", label: "Straight", icon: routePicture("M 3 17 L 17 3") },
  { value: "curved", label: "Curved", icon: routePicture("M 3 17 C 11 17 9 3 17 3") },
  { value: "elbow", label: "Elbow", icon: routePicture("M 3 17 L 10 17 L 10 3 L 17 3") },
];

/** The name of each arrowhead, as the panel says it. */
const HEAD_NAMES: Readonly<Record<string, string>> = {
  none: "None",
  arrow: "Arrow",
  open: "Open arrow",
  triangle: "Triangle",
  "triangle-outline": "Triangle, outline",
  bar: "Bar",
  circle: "Circle",
  "circle-outline": "Circle, outline",
  diamond: "Diamond",
  "diamond-outline": "Diamond, outline",
  "crowfoot-one": "One",
  "crowfoot-many": "Many",
  "crowfoot-one-or-many": "One or many",
  cross: "Cross",
};

/** The arrowheads in the row, and all of them in the popover, in the order of Excalidraw. */
const QUICK_HEADS = ["none", "arrow", "triangle", "circle"];
const EVERY_HEAD = ["none", "arrow", "open", "triangle", "triangle-outline", "bar", "circle", "circle-outline", "diamond", "diamond-outline", "crowfoot-one", "crowfoot-many", "crowfoot-one-or-many", "cross"];
const heads = (names: readonly string[], start: boolean): ChoiceOption[] => names.map((head) => ({ value: head, label: HEAD_NAMES[head] ?? head, icon: headPicture(head, start) }));

const SIZES: readonly ChoiceOption[] = [
  { value: "s", label: "Small, 24", text: "S" },
  { value: "m", label: "Medium, 32", text: "M" },
  { value: "l", label: "Large, 48", text: "L" },
  { value: "xl", label: "Extra large, 64", text: "XL" },
];

const ALIGNS: readonly ChoiceOption[] = [
  { value: "left", label: "Left", icon: AlignLeft },
  { value: "center", label: "Center", icon: AlignCenter },
  { value: "right", label: "Right", icon: AlignRight },
];

const POSITIONS: readonly ChoiceOption[] = [
  { value: "top", label: "Top", icon: AlignVerticalJustifyStart },
  { value: "middle", label: "Middle", icon: AlignVerticalJustifyCenter },
  { value: "bottom", label: "Bottom", icon: AlignVerticalJustifyEnd },
];

/** What the panel shows and what each choice asks. */
export interface StylePanelProps {
  /** The appearances selected on the canvas. */
  readonly targets: readonly Styled[];
  /** The hexadecimal colors the document already uses, for a stroke and for a background, most used first. */
  readonly used?: { readonly stroke: readonly string[]; readonly fill: readonly string[] };
  /** Give every thing selected that takes `key` the word `word`; `said` is what the status line says. */
  readonly onStyle: (key: StyleKey, word: string, said: string) => void;
  readonly onLayer: (how: Layering) => void;
  /** Align or distribute; present only when the things selected are boxes of one view. */
  readonly onArrange?: ((how: Arrangement) => void) | undefined;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  /** Group what is selected, or take the group apart; absent when neither applies. */
  readonly onGroup?: ((ungroup: boolean) => void) | undefined;
  /** True when the one thing selected is a group, which Ungroup takes apart. */
  readonly isGroup?: boolean;
}

/** Every option of the colors of a picker: each swatch of the grid and each shade. */
const every = (families: readonly { readonly option: ChoiceOption; readonly shades?: readonly ChoiceOption[] }[]): ChoiceOption[] => families.flatMap((family) => [family.option, ...(family.shades ?? [])]);

/** The label of the option `value` of `options`, for the status line. */
const said = (options: readonly ChoiceOption[], value: string): string => options.find((option) => option.value === value)?.label ?? value;

/**
 * The style panel of what is selected.
 *
 * @example
 * <StylePanel targets={styledOf(plan, selection)} onStyle={write} onLayer={layer} onDuplicate={duplicate} onDelete={remove} />
 */
export function StylePanel({ targets, used = { stroke: [], fill: [] }, onStyle, onLayer, onArrange, onDuplicate, onDelete, onGroup, isGroup = false }: StylePanelProps) {
  const keys = new Set(keysOf(targets));
  const choose = (key: StyleKey, options: readonly ChoiceOption[], label: string) => (value: string) => onStyle(key, value, `${label}: ${value.startsWith("#") ? value : said(options, value).split(",")[0]}`);
  const opacity = sharedWord(targets, "opacity");
  const strokeHex = sharedHex(targets, "stroke");
  const fillHex = sharedHex(targets, "fill");
  const many = targets.length > 1;
  return (
    <aside className="studio-style" aria-label="Style">
      {keys.has("stroke") ? (
        <ColorChoice label="Stroke" value={sharedWord(targets, "stroke")} options={QUICK_STROKES} more={STROKE_COLORS} custom={strokeHex} used={used.stroke} onChange={choose("stroke", every(STROKE_COLORS), "Stroke")} />
      ) : null}
      {keys.has("fill") ? (
        <ColorChoice label="Background" value={sharedWord(targets, "fill")} options={QUICK_FILLS} more={FILL_COLORS} custom={fillHex} used={used.fill} onChange={choose("fill", every(FILL_COLORS), "Background")} />
      ) : null}
      {keys.has("fill-style") ? <ChoiceGroup label="Fill" value={sharedWord(targets, "fill-style")} options={FILL_STYLES} onChange={choose("fill-style", FILL_STYLES, "Fill")} /> : null}
      {keys.has("stroke-width") ? <ChoiceGroup label="Stroke width" value={sharedWord(targets, "stroke-width")} options={WEIGHTS} onChange={choose("stroke-width", WEIGHTS, "Stroke width")} /> : null}
      {keys.has("line") ? <ChoiceGroup label="Stroke style" value={sharedWord(targets, "line")} options={LINES} onChange={choose("line", LINES, "Stroke style")} /> : null}
      {keys.has("sloppiness") ? <ChoiceGroup label="Sloppiness" value={sharedWord(targets, "sloppiness")} options={SLOPPINESS} onChange={choose("sloppiness", SLOPPINESS, "Sloppiness")} /> : null}
      {keys.has("edges") ? <ChoiceGroup label="Edges" value={sharedWord(targets, "edges")} options={EDGES} onChange={choose("edges", EDGES, "Edges")} /> : null}
      {keys.has("connector") ? <ChoiceGroup label="Arrow type" value={sharedWord(targets, "connector")} options={ROUTES} onChange={choose("connector", ROUTES, "Arrow type")} /> : null}
      {keys.has("tail") ? (
        <QuickChoice label="Start" value={sharedWord(targets, "tail")} options={heads(QUICK_HEADS, true)} more={heads(EVERY_HEAD, true)} moreLabel="More arrowheads for the start" moreIcon={Ellipsis} onChange={choose("tail", heads(EVERY_HEAD, true), "Start")} />
      ) : null}
      {keys.has("head") ? (
        <QuickChoice label="End" value={sharedWord(targets, "head")} options={heads(QUICK_HEADS, false)} more={heads(EVERY_HEAD, false)} moreLabel="More arrowheads for the end" moreIcon={Ellipsis} onChange={choose("head", heads(EVERY_HEAD, false), "End")} />
      ) : null}
      {keys.has("font-family") ? <ChoiceGroup label="Font family" value={sharedWord(targets, "font-family")} options={FONTS} onChange={choose("font-family", FONTS, "Font family")} /> : null}
      {keys.has("font-size") ? <ChoiceGroup label="Font size" value={sharedWord(targets, "font-size")} options={SIZES} onChange={choose("font-size", SIZES, "Font size")} /> : null}
      {keys.has("text-align") ? <ChoiceGroup label="Text align" value={sharedWord(targets, "text-align")} options={ALIGNS} onChange={choose("text-align", ALIGNS, "Text align")} /> : null}
      {keys.has("vertical-align") ? <ChoiceGroup label="Text position" value={sharedWord(targets, "vertical-align")} options={POSITIONS} onChange={choose("vertical-align", POSITIONS, "Text position")} /> : null}
      {keys.has("opacity") ? (
        <ValueSlider label="Opacity" value={opacity === null ? null : Number(opacity)} min={0} max={100} step={10} onChange={(value) => onStyle("opacity", String(value), `Opacity: ${value}`)} />
      ) : null}
      <section className="studio-style-row" aria-label="Layers">
        <span className="studio-style-label">Layers</span>
        <div className="studio-style-buttons">
          <IconButton label="Send to back" icon={SendToBack} keys={["Mod", "Shift", "["]} onPress={() => onLayer("back")} />
          <IconButton label="Send backward" icon={ArrowDown} keys={["Mod", "["]} onPress={() => onLayer("backward")} />
          <IconButton label="Bring forward" icon={ArrowUp} keys={["Mod", "]"]} onPress={() => onLayer("forward")} />
          <IconButton label="Bring to front" icon={BringToFront} keys={["Mod", "Shift", "]"]} onPress={() => onLayer("front")} />
        </div>
      </section>
      {many && onArrange ? (
        <section className="studio-style-row" aria-label="Align">
          <span className="studio-style-label">Align</span>
          <div className="studio-style-buttons">
            <IconButton label="Align left" icon={AlignStartVertical} keys={["Alt", "A"]} onPress={() => onArrange("left")} />
            <IconButton label="Center horizontally" icon={AlignCenterVertical} keys={["Alt", "H"]} onPress={() => onArrange("center")} />
            <IconButton label="Align right" icon={AlignEndVertical} keys={["Alt", "D"]} onPress={() => onArrange("right")} />
            <IconButton label="Align top" icon={AlignStartHorizontal} keys={["Alt", "W"]} onPress={() => onArrange("top")} />
            <IconButton label="Center vertically" icon={AlignCenterHorizontal} keys={["Alt", "V"]} onPress={() => onArrange("middle")} />
            <IconButton label="Align bottom" icon={AlignEndHorizontal} keys={["Alt", "S"]} onPress={() => onArrange("bottom")} />
            {targets.length > 2 ? (
              <>
                <IconButton label="Distribute horizontally" icon={AlignHorizontalSpaceAround} keys={["Alt", "Shift", "H"]} onPress={() => onArrange("across")} />
                <IconButton label="Distribute vertically" icon={AlignVerticalSpaceAround} keys={["Alt", "Shift", "V"]} onPress={() => onArrange("down")} />
              </>
            ) : null}
          </div>
        </section>
      ) : null}
      <section className="studio-style-row" aria-label="Actions">
        <span className="studio-style-label">Actions</span>
        <div className="studio-style-buttons">
          <IconButton label="Duplicate" icon={Copy} keys={["Mod", "D"]} onPress={onDuplicate} />
          <IconButton label="Delete" icon={Trash2} keys={["Delete"]} onPress={onDelete} />
          {onGroup && many ? <IconButton label="Group" icon={Group} keys={["Mod", "G"]} onPress={() => onGroup(false)} /> : null}
          {onGroup && isGroup ? <IconButton label="Ungroup" icon={Ungroup} keys={["Mod", "Shift", "G"]} onPress={() => onGroup(true)} /> : null}
        </div>
      </section>
    </aside>
  );
}
