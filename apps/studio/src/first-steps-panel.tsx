// The checklist of the first steps over the top right of the canvas (design 10, decision 22):
// open, it lists the three steps with a mark for each one done and, under the next one, how to
// do it; folded, it is one button that says how many are done. Once every step is done it says
// so, and Close puts it away for good. Its count is said politely when it changes.
import { Button } from "@lonely-chart/design-system";
import { Check, Circle } from "lucide-react";

import type { FirstStep } from "./first-steps.ts";

/** What the checklist shows and what its buttons do. */
export interface FirstStepsProps {
  readonly steps: readonly FirstStep[];
  readonly folded: boolean;
  readonly onFold: () => void;
  readonly onOpen: () => void;
  /** Put the checklist away for good, once every step is done. */
  readonly onClose: () => void;
}

/** "1 of 3 done": the count the checklist says and its folded button shows. */
export function stepsCount(steps: readonly FirstStep[]): string {
  return `${steps.filter((step) => step.done).length} of ${steps.length} done`;
}

/**
 * The checklist, open or folded.
 *
 * @example
 * <FirstSteps steps={firstSteps(plan)} folded={false} onFold={fold} onOpen={open} onClose={close} />
 */
export function FirstSteps({ steps, folded, onFold, onOpen, onClose }: FirstStepsProps) {
  const count = stepsCount(steps);
  if (folded) {
    return (
      <div className="studio-steps studio-steps-folded">
        <Button variant="secondary" onPress={onOpen}>
          {`First steps, ${count}`}
        </Button>
      </div>
    );
  }
  const next = steps.find((step) => !step.done);
  return (
    <aside className="studio-steps" aria-labelledby="studio-steps-title">
      <header className="studio-steps-head">
        <h2 id="studio-steps-title">First steps</h2>
        <p className="studio-muted" aria-live="polite">
          {count}
        </p>
      </header>
      <ol className="studio-steps-list">
        {steps.map((step) => (
          <li key={step.id} className="studio-step" data-done={step.done || undefined}>
            {step.done ? <Check aria-hidden="true" className="studio-step-mark" /> : <Circle aria-hidden="true" className="studio-step-mark" />}
            <span>
              <span className="studio-visually-hidden">{step.done ? "Done: " : "To do: "}</span>
              {step.label}
              {step === next ? <span className="studio-step-how">{step.how}</span> : null}
            </span>
          </li>
        ))}
      </ol>
      {next ? (
        <Button variant="secondary" onPress={onFold}>
          Fold
        </Button>
      ) : (
        <>
          <p className="studio-steps-done">Your story has a thing, a connection and a scene of its own. Press Play to watch it.</p>
          <Button variant="secondary" onPress={onClose}>
            Close
          </Button>
        </>
      )}
    </aside>
  );
}
