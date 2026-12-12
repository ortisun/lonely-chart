// A menu of commands, each with its key, opened from a button (design 10, decision 12). A
// command that cannot apply is shown disabled in a menu; the palette hides it instead.
import { ChevronDown } from "lucide-react";
import type { Key } from "react-aria-components";
import { Menu, MenuItem, MenuTrigger, Popover } from "react-aria-components";

import { Button, type ButtonVariant } from "./button.tsx";
import { Keys } from "./keys.tsx";

/** A command of a menu. */
export interface MenuEntry {
  readonly id: string;
  readonly label: string;
  readonly keys?: readonly string[];
  readonly isDisabled?: boolean;
}

/** What a list of commands takes: its name, its commands, and what runs one. */
export interface MenuListProps {
  readonly label: string;
  readonly items: readonly MenuEntry[];
  readonly onAction?: (id: string) => void;
  /** Move the focus to the first command when the list appears, for a list opened by a key. */
  readonly autoFocus?: boolean;
}

/** The list of a menu, apart from the button and the box that floats it. */
export function MenuList({ label, items, onAction, autoFocus = false }: MenuListProps) {
  const disabled = items.filter((item) => item.isDisabled).map((item) => item.id);
  return (
    <Menu aria-label={label} className="ds-menu" disabledKeys={disabled} onAction={(key: Key) => onAction?.(String(key))} {...(autoFocus ? { autoFocus: "first" as const } : {})}>
      {items.map((item) => (
        <MenuItem key={item.id} id={item.id} textValue={item.label} className="ds-menu-item">
          <span className="ds-menu-label">{item.label}</span>
          {item.keys ? <Keys keys={item.keys} /> : null}
        </MenuItem>
      ))}
    </Menu>
  );
}

/**
 * A button that opens a menu under it.
 *
 * @example
 * <MenuButton label="Scene" items={[{ id: "add", label: "Add scene", keys: ["Mod", "Enter"] }]} onAction={run} />
 */
export function MenuButton({ variant = "quiet", ...list }: MenuListProps & { readonly variant?: ButtonVariant }) {
  return (
    <MenuTrigger>
      <Button variant={variant}>
        {list.label}
        <ChevronDown aria-hidden="true" className="ds-icon" />
      </Button>
      <Popover className="ds-popover" placement="bottom start" offset={4}>
        <MenuList {...list} />
      </Popover>
    </MenuTrigger>
  );
}
