// A button of one icon that opens a panel floating beside it, such as the main menu of the
// studio: a dialog that holds controls, not a list of commands, which is a menu's
// (design 10, decision 12). Escape and a press outside close it, and the focus returns to the
// button.
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Dialog, DialogTrigger, Popover } from "react-aria-components";

import { IconButton } from "./icon-button.tsx";

/** What a popover button takes: its label, its icon, and what its panel holds. */
export interface PopoverButtonProps {
  /** The name of the button and of its panel. */
  readonly label: string;
  readonly icon: LucideIcon;
  readonly keys?: readonly string[];
  /** Where the panel opens beside the button. */
  readonly placement?: "bottom start" | "right top";
  /** The class of the panel, for its width and its rows. */
  readonly panelClassName?: string;
  /** What the panel holds; a function receives what closes it, for a choice that ends there. */
  readonly children: ReactNode | ((close: () => void) => ReactNode);
}

/**
 * A button that opens a panel of controls beside it.
 *
 * @example
 * <PopoverButton label="Main menu" icon={Menu}>{(close) => <a href="/" onClick={close}>Home</a>}</PopoverButton>
 */
export function PopoverButton({ label, icon, keys, placement = "bottom start", panelClassName, children }: PopoverButtonProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <IconButton label={label} icon={icon} {...(keys ? { keys } : {})} />
      <Popover className="ds-popover" placement={placement} offset={8}>
        <Dialog aria-label={label} className={panelClassName ? `ds-popover-panel ${panelClassName}` : "ds-popover-panel"}>
          {typeof children === "function" ? children(close) : children}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
