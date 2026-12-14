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

/** What a choice of color takes: the quick swatches, every swatch, and the field of a color of its own. */
export interface ColorChoiceProps<Value extends string = string> extends Omit<ChoiceGroupProps<Value>, "onChange" | "hideLabel"> {
  /** Every color offered in the popover of More colors; the quick ones first. */
  readonly more: readonly ChoiceOption<Value>[];
  /** Take a color: a value of the options, or a hexadecimal color typed, such as `#1f6feb`. */
  readonly onChange: (value: string) => void;
  /** The hexadecimal color written, shown in the field and on the button, when the value is one. */
  readonly custom?: string | null;
}

/** True for `#` and three or six hexadecimal digits. */
export function isHexColor(text: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text.trim());
}

/** The field of a hexadecimal color in the popover of a {@link ColorChoice}. */
function HexField({ initial, onTake }: { readonly initial: string; readonly onTake: (hex: string) => void }) {
  const [typed, setTyped] = useState(initial);
  return (
    <div
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Enter" && isHexColor(typed)) onTake(typed.trim().toLowerCase());
      }}
    >
      <Field
        label="Hexadecimal color"
        description="Such as #1f6feb, then Enter. A color of the theme keeps its contrast in both themes; this one does not change with them."
        value={typed}
        onChange={setTyped}
        isInvalid={typed.trim() !== "" && !isHexColor(typed)}
        errorMessage="A color is # and six digits from 0 to 9 and a to f, such as #1f6feb."
      />
    </div>
  );
}

/**
 * A row of quick swatches and More colors, which opens every color and a field for a
 * hexadecimal color, as the color picker of Excalidraw.
 *
 * @example
 * <ColorChoice label="Stroke" value="blue" options={quick} more={all} onChange={setStroke} />
 */
export function ColorChoice<Value extends string>({ label, options, more, value, onChange, custom = null }: ColorChoiceProps<Value>) {
  const shownMore: readonly ChoiceOption<string>[] = custom ? [...more, { value: custom, label: `Its own color, ${custom}`, swatch: custom }] : more;
  return (
    <QuickChoice<string>
      label={label}
      options={options}
      more={shownMore}
      value={value}
      onChange={onChange}
      moreLabel={`More colors for ${label.toLowerCase()}`}
      moreIcon={Paintbrush}
      extra={(close) => (
        <HexField
          initial={custom ?? ""}
          onTake={(hex) => {
            onChange(hex);
            close();
          }}
        />
      )}
    />
  );
}
