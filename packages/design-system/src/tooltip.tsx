// The tooltip of a control: its label and its key, shown after a pause under the pointer or
// at once when the control takes the focus from the keyboard (design 10, decision 9).
import type { ReactElement } from "react";
import { Tooltip as AriaTooltip, TooltipTrigger } from "react-aria-components";

import { Keys } from "./keys.tsx";

/** What a tooltip says: a label, and the keys of the shortcut when there is one. */
export interface TipText {
  readonly label: string;
  readonly keys?: readonly string[] | undefined;
}

/** The words of a tooltip, apart from the box that floats them. */
export function TooltipBody({ label, keys }: TipText) {
  return (
    <>
      <span>{label}</span>
      {keys ? <Keys keys={keys} /> : null}
    </>
  );
}

/**
 * A tooltip on a focusable control of React Aria, its only child.
 *
 * @example
 * <Tip label="Undo" keys={["Mod", "Z"]}><AriaButton aria-label="Undo">…</AriaButton></Tip>
 */
export function Tip({ label, keys, children }: TipText & { readonly children: ReactElement }) {
  return (
    <TooltipTrigger delay={600} closeDelay={0}>
      {children}
      <AriaTooltip className="ds-tooltip" offset={6}>
        <TooltipBody label={label} keys={keys} />
      </AriaTooltip>
    </TooltipTrigger>
  );
}
