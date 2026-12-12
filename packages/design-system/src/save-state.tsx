// The save state of the top bar: "Saved", "Saving" or "Not saved" with Retry, each with its
// icon, so it never rests on color alone (design 10, decisions 7 and 11). A change of state is
// announced politely; a failure offers its one action.
import { Check, CircleAlert, LoaderCircle } from "lucide-react";

import { Button } from "./button.tsx";

/** Where the document stands against the file on disk. */
export type SaveStatus = "saved" | "saving" | "not-saved";

const WORDS: Readonly<Record<SaveStatus, string>> = { saved: "Saved", saving: "Saving", "not-saved": "Not saved" };
const ICONS = { saved: Check, saving: LoaderCircle, "not-saved": CircleAlert } as const;

/** What the save state takes: the status, and what Retry runs when a save failed. */
export interface SaveStateProps {
  readonly status: SaveStatus;
  readonly onRetry?: () => void;
}

/**
 * The words of a status, as the top bar shows them.
 *
 * @example
 * saveWords("not-saved"); // "Not saved"
 */
export function saveWords(status: SaveStatus): string {
  return WORDS[status];
}

/**
 * The save state, with Retry when a save failed.
 *
 * @example
 * <SaveState status="not-saved" onRetry={save} />
 */
export function SaveState({ status, onRetry }: SaveStateProps) {
  const Icon = ICONS[status];
  return (
    <div className="ds-save" data-status={status}>
      <span role="status" className="ds-save-word">
        <Icon aria-hidden="true" className="ds-icon" />
        {WORDS[status]}
      </span>
      {status === "not-saved" && onRetry ? (
        <Button variant="quiet" onPress={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
