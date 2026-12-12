// A button of the studio. The main action of a region is `primary`, in the one accent; the
// others are `secondary`, with a border, or `quiet`, with none until the pointer is over them
// (design 10, decision 9). Its states come from React Aria Components as data attributes.
import type { ReactNode } from "react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";

/** How much a button stands out. */
export type ButtonVariant = "primary" | "secondary" | "quiet";

/** What a button takes: the props of React Aria's button, apart from its look. */
export interface ButtonProps extends Omit<AriaButtonProps, "className" | "style" | "children"> {
  readonly variant?: ButtonVariant;
  readonly children: ReactNode;
}

/**
 * A button with a word on it: the main actions of the studio are words, such as "Play" or
 * "Add scene".
 *
 * @example
 * <Button variant="primary" onPress={play}>Play</Button>
 */
export function Button({ variant = "secondary", children, ...props }: ButtonProps) {
  return (
    <AriaButton {...props} className="ds-button" data-variant={variant}>
      {children}
    </AriaButton>
  );
}
