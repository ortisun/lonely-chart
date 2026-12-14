// The proposals of an agent for the open document (design 29, Decision 7; decision record
// 49): a banner under the top bar says how many there are, and Review opens a dialog with the
// summary and the difference of each, and Accept. Accept is offered only while the studio has
// nothing unsaved, since a proposal applies to the file on disk; once accepted, the studio
// reads the new text at its next look at the file, as it does for any change on disk.
import { Banner, Button, ModalDialog } from "@lonely-chart/design-system";
import { type RefObject, useCallback, useEffect, useState } from "react";

import { POLL_MS } from "./disk.ts";
import { type Acceptance, type ListedProposal, acceptProposal, diffLines, proposalsWords, readProposals, shownProposals } from "./proposals.ts";

/** The proposals shown and what Accept does. */
export interface ProposalsProps {
  readonly proposals: readonly ListedProposal[];
  /** Whether Accept is offered: the studio has nothing unsaved. */
  readonly canAccept: boolean;
  readonly onAccept: (name: string) => Promise<Acceptance>;
}

const WORDS: Record<"removed" | "added", string> = { removed: "Removed: ", added: "Added: " };

/**
 * A sentence of `serve`, with each name it quotes in backticks shown as code, as the terminal
 * shows them.
 *
 * @example
 * <Said text="Applied the proposal to `tea.lcl`." /> // Applied the proposal to <code>tea.lcl</code>.
 */
export function Said({ text }: { readonly text: string }) {
  return <>{text.split("`").map((part, at) => (at % 2 === 1 ? <code key={at}>{part}</code> : part))}</>;
}

/** The title of the dialog of the proposals. */
export const PROPOSALS_TITLE = "Proposals of an agent";

/**
 * The banner of the proposals shown: how many apply, and Review.
 *
 * @example
 * <ProposalsBanner shown={[ready]} onReview={open} />
 */
export function ProposalsBanner({ shown, onReview }: { readonly shown: readonly ListedProposal[]; readonly onReview: () => void }) {
  return (
    <Banner
      tone="info"
      action={
        <Button variant="secondary" onPress={onReview}>
          Review
        </Button>
      }
    >
      {proposalsWords(shown)}
    </Banner>
  );
}

/** What the dialog of the proposals shows. */
export interface ProposalsBodyProps {
  readonly shown: readonly ListedProposal[];
  readonly canAccept: boolean;
  /** What the last acceptance said, kept until the dialog closes. */
  readonly said: Acceptance | null;
  /** The proposal being accepted, whose button says so while the others wait. */
  readonly accepting: string | null;
  readonly onAccept: (name: string) => void;
}

/**
 * The inside of the dialog: what a proposal is, why Accept waits when it does, what the last
 * acceptance said, and each proposal with its summary, its difference and Accept, or why it no
 * longer applies.
 *
 * @example
 * <DialogBody title={PROPOSALS_TITLE} actions={close}><ProposalsBody shown={[ready]} canAccept said={null} accepting={null} onAccept={accept} /></DialogBody>
 */
export function ProposalsBody({ shown, canAccept, said, accepting, onAccept }: ProposalsBodyProps) {
  return (
    <>
      <p className="studio-muted">An agent wrote these through lonely-chart mcp. Nothing changes in the document until you accept one.</p>
      {canAccept ? null : <p className="studio-proposals-wait">Accept is offered once your edits are saved, since a proposal applies to the file on disk.</p>}
      <p className="studio-proposals-said" data-refused={said?.kind === "refused" || undefined} aria-live="polite">
        {said ? <Said text={said.message} /> : null}
      </p>
      {shown.length === 0 ? <p>No proposal waits for this document.</p> : null}
      <ul className="studio-proposals">
        {shown.map((proposal) => (
          <li key={proposal.name} className="studio-proposal" data-state={proposal.state}>
            <h3>{proposal.summary}</h3>
            <p className="studio-muted">
              {proposal.operations === 1 ? "1 operation" : `${proposal.operations} operations`}, in <code>proposals/{proposal.name}</code>
            </p>
            {proposal.state === "ready" && proposal.diff !== null ? (
              <>
                <pre className="studio-diff" aria-label="The difference it makes to the document">
                  {diffLines(proposal.diff)
                    .filter((line) => line.kind !== "file")
                    .map((line, at) => (
                      <span key={at} className="studio-diff-line" data-kind={line.kind}>
                        {line.kind === "removed" || line.kind === "added" ? <span className="studio-visually-hidden">{WORDS[line.kind]}</span> : null}
                        <span aria-hidden="true">{line.kind === "removed" ? "-" : line.kind === "added" ? "+" : line.kind === "same" ? " " : ""}</span>
                        {line.text}
                        {"\n"}
                      </span>
                    ))}
                </pre>
                {canAccept ? (
                  <Button variant="primary" isDisabled={accepting !== null} onPress={() => onAccept(proposal.name)}>
                    {accepting === proposal.name ? "Accepting…" : "Accept"}
                  </Button>
                ) : null}
              </>
            ) : (
              <p className="studio-proposals-why">
                <Said text={proposal.message ?? ""} />
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * The banner and the dialog of the proposals, or nothing when no proposal is shown.
 *
 * @example
 * <Proposals proposals={listed} canAccept={saved} onAccept={(name) => acceptProposal(fetch, root, path, name)} />
 */
export function Proposals({ proposals, canAccept, onAccept }: ProposalsProps) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<Acceptance | null>(null);
  const [accepting, setAccepting] = useState<string | null>(null);
  const shown = shownProposals(proposals);
  if (shown.length === 0 && !open) return null;
  const accept = (name: string) => {
    setAccepting(name);
    void onAccept(name).then((answer) => {
      setAccepting(null);
      setSaid(answer);
    });
  };
  const close = () => {
    setOpen(false);
    setSaid(null);
  };
  return (
    <>
      {shown.length > 0 ? <ProposalsBanner shown={shown} onReview={() => setOpen(true)} /> : null}
      <ModalDialog
        isOpen={open}
        onOpenChange={(now) => (now ? setOpen(true) : close())}
        title={PROPOSALS_TITLE}
        actions={
          <Button variant="secondary" onPress={close}>
            Close
          </Button>
        }
      >
        <ProposalsBody shown={shown} canAccept={canAccept} said={said} accepting={accepting} onAccept={accept} />
      </ModalDialog>
    </>
  );
}

/**
 * The proposals of the document at `path`, read when the document opens and again every
 * 1.5 seconds while `active`, and Accept, which reads them again at once.
 *
 * @example
 * const { proposals, accept } = useProposals(fetching, root, path, Boolean(editor));
 */
export function useProposals(fetching: RefObject<typeof fetch>, root: string, path: string | null, active: boolean): { proposals: readonly ListedProposal[]; accept: (name: string) => Promise<Acceptance> } {
  const [proposals, setProposals] = useState<readonly ListedProposal[]>([]);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!active || path === null) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = async () => {
      const read = await readProposals(fetching.current, root, path);
      if (stopped) return;
      // A failed read keeps what was listed: the banner of the document says when serve is lost.
      if (read.kind === "listed") setProposals((now) => (JSON.stringify(now) === JSON.stringify(read.proposals) ? now : read.proposals));
      timer = setTimeout(() => void look(), POLL_MS);
    };
    void look();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [fetching, root, path, active, asked]);
  const accept = useCallback(
    async (name: string) => {
      const answer = path === null ? ({ kind: "refused", message: "No document is open." } as const) : await acceptProposal(fetching.current, root, path, name);
      setAsked((now) => now + 1);
      return answer;
    },
    [fetching, root, path],
  );
  return { proposals, accept };
}
