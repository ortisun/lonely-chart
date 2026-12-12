// A button that shows only an icon: its label is its accessible name and its tooltip, with its
// key (design 10, decision 9). Icons are Lucide, 16 pixels inside a control.
import type { LucideIcon } from "lucide-react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";

import { Tip } from "./tooltip.tsx";

/** What an icon button takes: a label, the icon, the keys of its shortcut, and React Aria's props. */
export interface IconButtonProps extends Omit<AriaButtonProps, "className" | "style" | "children" | "aria-label"> {
  readonly label: string;
  readonly icon: LucideIcon;
  readonly keys?: readonly string[];
}

/**
 * A square button of one icon, 32 pixels, named by its label.
 *
 * @example
 * <IconButton label="Undo" icon={Undo2} keys={["Mod", "Z"]} onPress={undo} />
 */
export function IconButton({ label, icon: Icon, keys, ...props }: IconButtonProps) {
  return (
    <Tip label={label} keys={keys}>
      <AriaButton {...props} aria-label={label} className="ds-icon-button">
        <Icon aria-hidden="true" className="ds-icon" />
      </AriaButton>
    </Tip>
  );
}
