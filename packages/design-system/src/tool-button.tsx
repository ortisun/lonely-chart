// A tool of the rail: a toggle that is on while its tool is the current one, shown by the
// background of the current item and the accent of its icon, not by color alone (design 10,
// decisions 9 and 11).
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Separator, ToggleButton, type ToggleButtonProps, Toolbar } from "react-aria-components";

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

/** What a group of tools takes: its name, said by a screen reader, and its tools. */
export interface ToolGroupProps {
  readonly label: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/**
 * A row of tools, as the toolbar of a canvas in Excalidraw or draw.io: one stop of Tab, the
 * arrows from tool to tool (WAI-ARIA toolbar pattern). The tool in use is marked by a bar
 * under it, besides its background and its accent.
 *
 * @example
 * <ToolGroup label="Tools">
 *   <ToolButton label="Selection" icon={MousePointer2} keys={["V"]} isSelected onChange={choose} />
 *   <ToolDivider />
 * </ToolGroup>
 */
export function ToolGroup({ label, className, children }: ToolGroupProps) {
  return (
    <Toolbar aria-label={label} className={className ? `ds-tools ${className}` : "ds-tools"}>
      {children}
    </Toolbar>
  );
}

/** A thin line between two sets of tools of a {@link ToolGroup}. */
export function ToolDivider() {
  return <Separator orientation="vertical" className="ds-tools-divider" />;
}
