// The rows of a style panel, as the panel of Excalidraw beside a selection shows them: a label
// above a row of pressed or unpressed buttons, one chosen at a time, each a picture, a short
// word or a swatch of color with its name in a tooltip and for a screen reader (WAI-ARIA, a
// group of toggle buttons: one stop of Tab, the arrows between its buttons). A value that the
// things selected do not share leaves every button unpressed, as Excalidraw does.
import { Paintbrush } from "lucide-react";
import { type ComponentType, type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { Button as AriaButton, Dialog, DialogTrigger, type Key, Popover, ToggleButton, ToggleButtonGroup } from "react-aria-components";

import { Field } from "./field.tsx";
import { Tip } from "./tooltip.tsx";

/** One option of a {@link ChoiceGroup}: its value, its name, and what its button shows. */
export interface ChoiceOption<Value extends string = string> {
  readonly value: Value;
  /** Its name, in the tooltip and for a screen reader. */
  readonly label: string;
  /** A picture of 20 pixels, such as an icon of Lucide. */
  readonly icon?: ComponentType<{ readonly className?: string; readonly "aria-hidden"?: "true" }>;
  /** A short word shown in place of a picture, such as S, M, L or XL. */
  readonly text?: string;
  /** A color shown as a swatch, any color of CSS; `none` shows a swatch crossed out, for no color. */
  readonly swatch?: string;
}

/** What a group of choices takes. */
export interface ChoiceGroupProps<Value extends string = string> {
  readonly label: string;
  readonly options: readonly ChoiceOption<Value>[];
  /** The value chosen; null when nothing is, or when the things selected differ. */
  readonly value: Value | null;
  readonly onChange: (value: Value) => void;
  /** Hide the label, for a group whose place already says what it is, such as the colors of a popover. */
  readonly hideLabel?: boolean;
}

/** The face of an option: its picture, its word or its swatch. */
function Face({ option }: { readonly option: ChoiceOption }) {
  if (option.swatch !== undefined) {
    return option.swatch === "none" ? <span className="ds-swatch ds-swatch-none" aria-hidden="true" /> : <span className="ds-swatch" style={{ background: option.swatch }} aria-hidden="true" />;
  }
  if (option.icon) {
    const Icon = option.icon;
    return <Icon aria-hidden="true" className="ds-icon" />;
  }
  return <span aria-hidden="true">{option.text}</span>;
}

/**
 * A labeled row of options, one chosen at a time.
 *
 * @example
 * <ChoiceGroup label="Stroke style" value="dashed" onChange={setLine} options={[
 *   { value: "solid", label: "Solid", icon: Minus },
 *   { value: "dashed", label: "Dashed", icon: Ellipsis },
 * ]} />
 */
export function ChoiceGroup<Value extends string>({ label, options, value, onChange, hideLabel = false }: ChoiceGroupProps<Value>) {
  const id = useId();
  return (
    <div className="ds-choices" data-choice={label}>
      <span id={id} className={hideLabel ? "ds-visually-hidden" : "ds-choices-label"}>
        {label}
      </span>
      <ToggleButtonGroup
        aria-labelledby={id}
        className="ds-option-row"
        selectionMode="single"
        selectedKeys={value === null ? [] : [value]}
        onSelectionChange={(keys: Set<Key>) => {
          const [first] = [...keys];
          if (first !== undefined) onChange(String(first) as Value);
        }}
      >
        {options.map((option) => (
          <Tip key={option.value} label={option.label}>
            <ToggleButton id={option.value} aria-label={option.label} className={option.swatch !== undefined ? "ds-option ds-option-swatch" : "ds-option"}>
              <Face option={option} />
            </ToggleButton>
          </Tip>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

/** What a choice with more options takes: the quick options in the row, and every option in a popover. */
export interface QuickChoiceProps<Value extends string = string> extends ChoiceGroupProps<Value> {
  /** Every option, offered in the popover of the button More; the quick ones first. */
  readonly more: readonly ChoiceOption<Value>[];
  /** The name of the button that opens the popover, such as "More arrowheads for the end". */
  readonly moreLabel: string;
  /** What the button More shows: the option chosen when it is not a quick one, otherwise this. */
  readonly moreIcon: ComponentType<{ readonly className?: string; readonly "aria-hidden"?: "true" }>;
  /** What the popover holds under the options, such as the field of a color of its own. */
  readonly extra?: (close: () => void) => ReactNode;
}

/**
 * A row of quick options and a button that opens every option, as Excalidraw offers its
 * arrowheads and its colors: the button shows the option chosen when the row does not.
 *
 * @example
 * <QuickChoice label="End" value="bar" options={quick} more={every} moreLabel="More arrowheads for the end" moreIcon={Ellipsis} onChange={setHead} />
 */
export function QuickChoice<Value extends string>({ label, options, more, value, onChange, moreLabel, moreIcon: MoreIcon, extra }: QuickChoiceProps<Value>) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const quick = options.some((option) => option.value === value);
  const chosen = quick ? undefined : more.find((option) => option.value === value);
  return (
    <div className="ds-quick-choice">
      <ChoiceGroup label={label} options={options} value={quick ? value : null} onChange={onChange} />
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <Tip label={chosen ? `${moreLabel}: ${chosen.label}` : moreLabel}>
          <AriaButton aria-label={chosen ? `${moreLabel}: ${chosen.label}` : moreLabel} className="ds-option ds-option-more" data-chosen={chosen ? "" : undefined}>
            {chosen ? <Face option={chosen} /> : <MoreIcon aria-hidden="true" className="ds-icon" />}
          </AriaButton>
        </Tip>
        <Popover className="ds-popover ds-more-popover" placement="right top" offset={8}>
          <Dialog aria-label={moreLabel} className="ds-more-dialog">
            <ChoiceGroup
              label={moreLabel}
              hideLabel
              options={more}
              value={more.some((option) => option.value === value) ? value : null}
              onChange={(next) => {
                onChange(next);
                close();
              }}
            />
            {extra?.(close)}
          </Dialog>
        </Popover>
      </DialogTrigger>
    </div>
  );
}

/** A color of the grid of a {@link ColorChoice}, with the five shades of its hue when it has them. */
export interface ColorFamily<Value extends string = string> {
  /** The swatch the grid shows: the shade a stroke or a background takes first. */
  readonly option: ChoiceOption<Value>;
  /** Its shades, lightest first, as the row Shades shows them with the keys 1 to 5. */
  readonly shades?: readonly ChoiceOption<Value>[];
}

/** What a choice of color takes: the quick swatches, the grid of every color, and a hexadecimal field. */
export interface ColorChoiceProps<Value extends string = string> extends Omit<ChoiceGroupProps<Value>, "onChange" | "hideLabel"> {
  /** Every color, in the order of the grid; at most fifteen take a key, q to t, a to g and z to b. */
  readonly more: readonly (ChoiceOption<Value> | ColorFamily<Value>)[];
  /** Take a color: a value of the options, or a hexadecimal color typed, such as `#1f6feb`. */
  readonly onChange: (value: string) => void;
  /** The hexadecimal color written, shown in the field and on the button, when the value is one. */
  readonly custom?: string | null;
  /** The hexadecimal colors the document already uses, offered first, as Excalidraw offers the colors of the canvas. */
  readonly used?: readonly string[];
}

/** The keys of the grid, row by row, as Excalidraw gives them. */
export const COLOR_KEYS = ["q", "w", "e", "r", "t", "a", "s", "d", "f", "g", "z", "x", "c", "v", "b"] as const;

/** True for `#` and three or six hexadecimal digits. */
export function isHexColor(text: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text.trim());
}

/** A family of the grid, from an option alone or a family. */
function familyOf<Value extends string>(entry: ChoiceOption<Value> | ColorFamily<Value>): ColorFamily<Value> {
  return "option" in entry ? entry : { option: entry };
}

/**
 * The family of the grid that holds `value`, as its swatch or as one of its shades; undefined
 * when none does, such as for a hexadecimal color.
 *
 * @example
 * familyHolding([{ option: blue, shades: [faintBlue, paleBlue, softBlue, blue, deepBlue] }], "pale-blue"); // the family of blue
 */
export function familyHolding<Value extends string>(families: readonly ColorFamily<Value>[], value: string | null): ColorFamily<Value> | undefined {
  if (value === null) return undefined;
  return families.find((family) => family.option.value === value || family.shades?.some((shade) => shade.value === value));
}

/**
 * The field of a hex code in the popover of a {@link ColorChoice}: six digits, with or without
 * the `#` before them, taken with Enter.
 */
function HexField({ initial, onTake }: { readonly initial: string; readonly onTake: (hex: string) => void }) {
  const [typed, setTyped] = useState(initial);
  const hex = `#${typed.trim().replace(/^#/, "")}`;
  return (
    <div
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Enter" && isHexColor(hex)) onTake(hex.toLowerCase());
      }}
    >
      <Field
        label="Hex code"
        description="Such as #1f6feb, then Enter. A color of the theme keeps its contrast in both themes; this one does not change with them."
        value={typed}
        onChange={setTyped}
        isInvalid={typed.trim() !== "" && !isHexColor(hex)}
        errorMessage="A color is six digits from 0 to 9 and a to f, such as #1f6feb."
      />
    </div>
  );
}

/** One swatch of the popover: a toggle of a group, its key in its corner. */
function Swatch({ option, hint }: { readonly option: ChoiceOption; readonly hint?: string | undefined }) {
  return (
    <Tip label={hint ? `${option.label}, ${hint.toUpperCase()}` : option.label}>
      <ToggleButton id={option.value} aria-label={option.label} aria-keyshortcuts={hint} className="ds-option ds-option-swatch ds-color-swatch">
        <Face option={option} />
      </ToggleButton>
    </Tip>
  );
}

/** A titled group of swatches in the popover, one chosen at a time. */
function SwatchGroup({ title, options, value, keys, onChange, className }: { readonly title: string; readonly options: readonly ChoiceOption[]; readonly value: string | null; readonly keys?: readonly string[]; readonly onChange: (value: string) => void; readonly className: string }) {
  const id = useId();
  return (
    <div className="ds-choices">
      <span id={id} className="ds-choices-label">
        {title}
      </span>
      <ToggleButtonGroup
        aria-labelledby={id}
        className={className}
        selectionMode="single"
        selectedKeys={value !== null && options.some((option) => option.value === value) ? [value] : []}
        onSelectionChange={(chosen: Set<Key>) => {
          const [first] = [...chosen];
          if (first !== undefined) onChange(String(first));
        }}
      >
        {options.map((option, at) => (
          <Swatch key={option.value} option={option} hint={keys?.[at]} />
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

/**
 * The color picker of Excalidraw: a row of quick swatches, then the color chosen, which opens
 * the colors the document uses, the grid of every color with a key each, the five shades of
 * the hue chosen with the keys 1 to 5, and a field for a hex code. The popover stays open while
 * colors are tried, and Escape closes it.
 *
 * @example
 * <ColorChoice label="Stroke" value="blue" options={quick} more={[{ option: blue, shades }, gray]} onChange={setStroke} />
 */
export function ColorChoice<Value extends string>({ label, options, more, value, onChange, custom = null, used = [] }: ColorChoiceProps<Value>) {
  const [open, setOpen] = useState(false);
  const keysId = useId();
  const families = more.map(familyOf);
  const grid = families.map((family) => family.option);
  const family = familyHolding(families, value);
  const shown: ChoiceOption | undefined = family?.shades?.find((shade) => shade.value === value) ?? family?.option ?? (custom ? { value: custom, label: `Its own color, ${custom}`, swatch: custom } : undefined);
  const quick = options.some((option) => option.value === value);
  const name = `${label} color${shown ? `: ${shown.label}` : ""}`;
  const usedOptions: ChoiceOption[] = used.slice(0, 5).map((hex) => ({ value: hex, label: `Used in the document, ${hex}`, swatch: hex }));
  const shades = family?.shades;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const at = (COLOR_KEYS as readonly string[]).indexOf(key);
    const entry = at >= 0 ? grid[at] : undefined;
    const shade = /^[1-5]$/.test(key) ? shades?.[Number(key) - 1] : undefined;
    const taken = entry ?? shade;
    if (taken) {
      event.preventDefault();
      onChange(taken.value);
    }
  };
  return (
    <div className="ds-quick-choice ds-color-choice" data-choice-color={label}>
      <ChoiceGroup label={label} options={options} value={quick ? value : null} onChange={onChange} />
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <Tip label={name}>
          <AriaButton aria-label={name} className="ds-option ds-option-more ds-option-swatch" data-chosen={shown && !quick ? "" : undefined}>
            {shown ? <Face option={shown} /> : <Paintbrush aria-hidden="true" className="ds-icon" />}
          </AriaButton>
        </Tip>
        <Popover className="ds-popover ds-more-popover" placement="right top" offset={8}>
          {/* The keys of the grid and of the shades, caught as they bubble up from the dialog or a swatch, as Excalidraw's are. */}
          <div className="ds-color-keys" onKeyDown={onKeyDown}>
          <Dialog aria-label={`${label} color`} aria-describedby={`${keysId}`} className="ds-more-dialog ds-color-dialog">
            {usedOptions.length > 0 ? <SwatchGroup title="Used in this document" options={usedOptions} value={value} onChange={onChange} className="ds-option-row" /> : null}
            <SwatchGroup title="Colors" options={grid} value={family?.option.value ?? null} keys={COLOR_KEYS} onChange={onChange} className="ds-color-grid" />
            {shades ? (
              <SwatchGroup title="Shades" options={shades} value={value} keys={["1", "2", "3", "4", "5"]} onChange={onChange} className="ds-option-row" />
            ) : (
              <div className="ds-choices">
                <span className="ds-choices-label">Shades</span>
                <span className="ds-shades-none">This color has no shades.</span>
              </div>
            )}
            <HexField key={custom ?? ""} initial={custom ?? ""} onTake={onChange} />
            <p id={keysId} className="ds-color-keys-help">
              {shades ? "A letter takes a color of the grid, 1 to 5 a shade." : "A letter takes a color of the grid."}
            </p>
          </Dialog>
          </div>
        </Popover>
      </DialogTrigger>
    </div>
  );
}
