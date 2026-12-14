// The proposals an agent wrote for the open document, read and accepted through
// `lonely-chart serve` (design 29, Decision 7; decision record 49). An agent never changes a
// document: it writes a proposal into `proposals/` of the folder, and the person accepts it
// here or with `lonely-chart apply`, by the same rule: never when the document changed since.
import { encodePath } from "./address.ts";

/** How a proposal stands against the document on disk, as `serve` says. */
export type ProposalState = "ready" | "changed" | "applied" | "refused";

/** A proposal of the open document, as `serve` lists it. */
export interface ListedProposal {
  /** Its file in `proposals/`, which an acceptance names. */
  readonly name: string;
  /** The one sentence the agent wrote of what it does. */
  readonly summary: string;
  readonly operations: number;
  readonly state: ProposalState;
  /** The difference it makes, in the form of `diff -u`, when it is ready. */
  readonly diff: string | null;
  /** Why it is not ready, when it is changed or refused. */
  readonly message: string | null;
}

/** What a read of the proposals gives. */
export type ProposalsRead = { readonly kind: "listed"; readonly proposals: readonly ListedProposal[] } | { readonly kind: "failed"; readonly message: string };

/** What an acceptance gives. */
export type Acceptance = { readonly kind: "accepted"; readonly message: string } | { readonly kind: "refused"; readonly message: string };

/**
 * The address of the proposals of the document at `path`, under the root of `serve`.
 *
 * @example
 * proposalsAddress("/abc/", "stories/tea.lcl"); // "/abc/api/proposals/stories/tea.lcl"
 */
export function proposalsAddress(root: string, path: string): string {
  return `${root}api/proposals/${encodePath(path)}`;
}

/**
 * Read the proposals of the document at `path`.
 *
 * @example
 * await readProposals(fetch, "/abc/", "tea.lcl"); // { kind: "listed", proposals: [{ name: "tea-6c9b98a08948.json", state: "ready", … }] }
 */
export async function readProposals(fetcher: typeof fetch, root: string, path: string): Promise<ProposalsRead> {
  let response: Response;
  try {
    response = await fetcher(proposalsAddress(root, path), { headers: { "X-Lonely-Chart": "1" }, cache: "no-store" });
  } catch {
    return { kind: "failed", message: "The studio cannot reach lonely-chart serve." };
  }
  if (!response.ok) return { kind: "failed", message: (await response.text()).trim() || `lonely-chart serve answered ${response.status}.` };
  const read = (await response.json().catch(() => null)) as { proposals?: unknown } | null;
  // An answer without a list is not from a serve that lists proposals: nothing is shown.
  if (!Array.isArray(read?.proposals)) return { kind: "failed", message: "lonely-chart serve gave no list of proposals." };
  return { kind: "listed", proposals: read.proposals as ListedProposal[] };
}

/**
 * Accept the proposal `name` of the document at `path`: `serve` writes it unless the document
 * changed since, and the studio reads the new text at its next look at the file.
 *
 * @example
 * await acceptProposal(fetch, "/abc/", "tea.lcl", "tea-6c9b98a08948.json"); // { kind: "accepted", message: "Applied the proposal to `tea.lcl`. Checked 1 file: no problems." }
 */
export async function acceptProposal(fetcher: typeof fetch, root: string, path: string, name: string): Promise<Acceptance> {
  let response: Response;
  try {
    response = await fetcher(proposalsAddress(root, path), {
      method: "POST",
      headers: { "X-Lonely-Chart": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
      cache: "no-store",
    });
  } catch {
    return { kind: "refused", message: "The studio cannot reach lonely-chart serve, so nothing was written. Start it again, then accept." };
  }
  if (response.ok) return { kind: "accepted", message: ((await response.json()) as { message: string }).message };
  return { kind: "refused", message: (await response.text()).trim() || `lonely-chart serve answered ${response.status}, and nothing was written.` };
}

/** The proposals the studio shows: every one but those already applied. */
export function shownProposals(proposals: readonly ListedProposal[]): readonly ListedProposal[] {
  return proposals.filter((proposal) => proposal.state !== "applied");
}

/**
 * What the banner says of the proposals shown.
 *
 * @example
 * proposalsWords([ready]); // "An agent proposes a change to this document."
 * proposalsWords([ready, ready, changed]); // "An agent proposes 2 changes to this document, and 1 no longer applies."
 */
export function proposalsWords(proposals: readonly ListedProposal[]): string {
  const ready = proposals.filter((proposal) => proposal.state === "ready").length;
  const other = proposals.length - ready;
  const proposes = ready === 0 ? "" : ready === 1 ? "An agent proposes a change to this document" : `An agent proposes ${ready} changes to this document`;
  const stale = other === 0 ? "" : other === 1 ? "1 no longer applies" : `${other} no longer apply`;
  if (proposes && stale) return `${proposes}, and ${stale}.`;
  if (proposes) return `${proposes}.`;
  return other === 1 ? "A proposal of an agent no longer applies to this document." : `${other} proposals of an agent no longer apply to this document.`;
}

/** A line of a difference, by what it does. */
export interface DiffLine {
  readonly kind: "file" | "hunk" | "removed" | "added" | "same";
  readonly text: string;
}

/**
 * The lines of a difference in the form of `diff -u`, each with what it does, so the studio
 * says it in words beside its color.
 *
 * @example
 * diffLines("@@ -1 +1 @@\n-a\n+b\n").map((line) => line.kind); // ["hunk", "removed", "added"]
 */
export function diffLines(diff: string): readonly DiffLine[] {
  return diff
    .split("\n")
    .filter((line, at, lines) => line !== "" || at < lines.length - 1)
    .map((line) => {
      if (line.startsWith("--- ") || line.startsWith("+++ ")) return { kind: "file", text: line };
      if (line.startsWith("@@")) return { kind: "hunk", text: line };
      if (line.startsWith("-")) return { kind: "removed", text: line.slice(1) };
      if (line.startsWith("+")) return { kind: "added", text: line.slice(1) };
      return { kind: "same", text: line.slice(1) };
    });
}
