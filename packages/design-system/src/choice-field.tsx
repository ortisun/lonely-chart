// A choice of one word from a short list, with its label above it and its help under it: a
// button that shows the word chosen and opens the list, as WAI-ARIA's select-only combobox
// (React Aria `Select`). Arrows, Home, End and typing a letter move through the words.
import { ChevronDown } from "lucide-react";
import { Button, type Key, Label, ListBox, ListBoxItem, Popover, Select, SelectValue, Text } from "react-aria-components";

/** A word of the list. */
export interface ChoiceItem {
  readonly id: string;
  readonly label: string;
}

/** What a choice takes: its label, its words, the one chosen, and what a choice does. */
export interface ChoiceFieldProps {
  readonly label: string;
  readonly items: readonly ChoiceItem[];
  /** The id of the word chosen, or null for none. */
  readonly value: string | null;
  readonly onChange: (id: string) => void;
  readonly description?: string;
  /** What the button says when no word is chosen. */
  readonly placeholder?: string;
  readonly isDisabled?: boolean;
}

/**
 * A choice of one word.
 *
 * @example
 * <ChoiceField label="Shape" items={[{ id: "rectangle", label: "rectangle" }, { id: "ellipse", label: "ellipse" }]} value="rectangle" onChange={setShape} />
 */
export function ChoiceField({ label, items, value, onChange, description, placeholder = "Not set", isDisabled = false }: ChoiceFieldProps) {
  return (
    <Select
      className="ds-field"
      selectedKey={value}
      onSelectionChange={(key: Key | null) => {
        if (key !== null) onChange(String(key));
      }}
      placeholder={placeholder}
      isDisabled={isDisabled}
    >
      <Label className="ds-label">{label}</Label>
      <Button className="ds-input ds-choice">
        <SelectValue className="ds-choice-value" />
        <ChevronDown aria-hidden="true" className="ds-icon" />
      </Button>
      {description ? (
        <Text slot="description" className="ds-help">
          {description}
        </Text>
      ) : null}
      <Popover className="ds-popover" placement="bottom start" offset={4}>
        <ListBox className="ds-menu" items={items}>
          {(item) => (
            <ListBoxItem id={item.id} textValue={item.label} className="ds-menu-item">
              {item.label}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  );
}
