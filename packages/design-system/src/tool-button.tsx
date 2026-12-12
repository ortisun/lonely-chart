// A tool of the rail: a toggle that is on while its tool is the current one, shown by the
// background of the current item and the accent of its icon, not by color alone (design 10,
// decisions 9 and 11).
import type { LucideIcon } from "lucide-react";
import { ToggleButton, type ToggleButtonProps } from "react-aria-components";

import { Tip } from "./tooltip.tsx";

/** What a tool takes: a label, the icon, the keys that choose it, and React Aria's props. */
export interface ToolButtonProps extends Omit<ToggleButtonProps, "className" | "style" | "children" | "aria-label"> {
  readonly label: string;
  readonly icon: LucideIcon;
  readonly keys?: readonly string[];
}

/**
 * A tool of the rail, 40 pixels square with an icon of 20.
 *
 * @example
 * <ToolButton label="Select" icon={MousePointer2} keys={["V"]} isSelected onChange={choose} />
 */
export function ToolButton({ label, icon: Icon, keys, ...props }: ToolButtonProps) {
  return (
    <Tip label={label} keys={keys}>
      <ToggleButton {...props} aria-label={label} className="ds-tool">
        <Icon aria-hidden="true" className="ds-icon ds-icon-rail" />
      </ToggleButton>
    </Tip>
  );
}
