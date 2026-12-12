// The number of problems of the document, in the top bar: the errors and the warnings, each
// by its own icon and its number, named in full for a screen reader. Pressing it opens the
// list of problems (design 10, decision 11).
import { Check, CircleX, TriangleAlert } from "lucide-react";
import { Button as AriaButton } from "react-aria-components";

import { Tip } from "./tooltip.tsx";

/** What the count takes: the numbers, and what pressing it does. */
export interface ProblemCountProps {
  readonly errors: number;
  readonly warnings: number;
  readonly onPress?: () => void;
}

const counted = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * The problems in words.
 *
 * @example
 * problemsLabel(0, 0); // "No problems"
 * problemsLabel(2, 1); // "2 errors, 1 warning"
 */
export function problemsLabel(errors: number, warnings: number): string {
  const parts = [errors > 0 ? counted(errors, "error") : null, warnings > 0 ? counted(warnings, "warning") : null].filter((part) => part !== null);
  return parts.length === 0 ? "No problems" : parts.join(", ");
}

/**
 * The count of problems, as a button.
 *
 * @example
 * <ProblemCount errors={2} warnings={1} onPress={openProblems} />
 */
export function ProblemCount({ errors, warnings, onPress }: ProblemCountProps) {
  const label = problemsLabel(errors, warnings);
  const tone = errors > 0 ? "danger" : warnings > 0 ? "warning" : "none";
  return (
    <Tip label={label}>
      <AriaButton className="ds-problems" data-tone={tone} aria-label={label} {...(onPress ? { onPress } : {})}>
        {errors === 0 && warnings === 0 ? (
          <span className="ds-problem" data-kind="none">
            <Check aria-hidden="true" className="ds-icon" />
            No problems
          </span>
        ) : null}
        {errors > 0 ? (
          <span className="ds-problem" data-kind="error">
            <CircleX aria-hidden="true" className="ds-icon" />
            {errors}
          </span>
        ) : null}
        {warnings > 0 ? (
          <span className="ds-problem" data-kind="warning">
            <TriangleAlert aria-hidden="true" className="ds-icon" />
            {warnings}
          </span>
        ) : null}
      </AriaButton>
    </Tip>
  );
}
