---
title: "0049: An agent proposes a change as a file that only a person applies"
type: decision
area: architecture
number: 49
status: accepted
date: 2026-12-13
---

# 0049: An agent proposes a change as a file that only a person applies

Status: accepted on 2026-12-14 by the owner, who accepted it as written when asked in
the conversation of an agent. It was proposed on 2026-12-13 by an agent building Build step 8 of
[design 29](../designs/29-presentations-of-the-flows.md) under the owner's delegation of
2026-12-11 ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)).
It settles the form of a proposal and of the server that Decision 7 of design 29 names.

**Context.** Design 29 decided that the tools for agents are served by the command
`lonely-chart mcp --root <folder>`, that every path stays inside the root, and that an
agent proposes and never accepts: a tool `propose` writes a proposal into `proposals/` and
the person accepts it with `lonely-chart apply` or with **Accept** in the studio. It left
open what a proposal holds on disk and how the server speaks the protocol. The Model Context
Protocol is JSON-RPC 2.0 over the standard input and output, one message a line; its
versions are named by date, the newest being 2025-11-25. Transactions already exist
([design 5](../designs/05-transactions.md)): operations that name what they change by path,
applied whole or not at all, serializable as JSON.

**Problem.** A proposal is a file that people keep, that a terminal shows, and that the
studio will read: once written by others, its form is hard to change. Three dangers had to be
closed by the form itself. The document can change between the proposal and its
acceptance, and an operation that names a path may then change something else. Text in a
proposal reaches a terminal, where control characters can hide or rewrite what the person
reads. And an agent that runs with every permission granted must still be unable to keep a
change.

**Decision.** A proposal is a JSON file in `proposals/` of the folder that holds the
document, version 1, with exactly six keys and no other: `version`; `document`, the path
from that folder with `/`, never leaving it; `digest`, the SHA-256 of the document's bytes
the operations were written against; `result`, the SHA-256 of the bytes they give;
`summary`, one sentence of at most 500 characters with no control character; and
`operations`, the operations of a transaction as the compiler serializes them. Its Rust type
is `lcl::transaction::proposal::Proposal`, and its JSON Schema is
`packages/contracts/proposal.schema.json`, from which the TypeScript type of the studio is
generated. `lonely-chart apply` refuses a proposal whose document's digest differs, or whose
operations give another result than `result`, writes nothing then, and shows the summary and
the difference with every control character escaped before it writes. The tool `propose`
refuses operations that leave more errors than the document has, and never writes the
document. The server is written in the command line with `serde_json`, without a library of
the protocol: it answers `initialize`, `ping`, `tools/list` and `tools/call`, speaks the
versions 2025-11-25, 2025-06-18, 2025-03-26 and 2024-11-05, scans every string of every
answer for secrets, and runs its own commands `discover` and `build` in a child process for
the tools that write, so that a tool writes what the command writes.

**Alternatives.**

*   **A proposal as a patch of text, the output of `diff`.** A person reads a patch well,
    but applying one needs fuzz when lines moved, and it carries no meaning to check: it
    would change a document that changed since. Refused; the difference is shown, and the
    operations are what is applied.
*   **The digest of `api.rs`, a hash of 64 bits.** It tells a change of a file apart while
    the studio saves, and protects nothing. A proposal crosses machines and people, so it
    takes SHA-256, which `lcl-package` already computes. Refused.
*   **A proposal that keeps nothing but the operations, checked by recompiling.** Without
    the digest, operations written against an older document apply to a newer one whenever
    their paths still exist. Refused.
*   **A library of the protocol for Rust.** The surface used is four methods and two
    notifications; a library adds a dependency that no golden presentation needs
    ([decision record 7](0007-a-dependency-enters-when-a-golden-presentation-needs-it.md))
    and the versions of the protocol change faster than its libraries. Refused until a
    feature of the protocol beyond tools is needed.
*   **The tools that write calling the functions of the command line in the process.**
    Those functions print to the standard output, which carries the protocol, and another
    branch was changing them. Refused for `discover` and `build`; the read-only tools run in
    the process, since they write nothing and print nothing.

**Consequences.** A proposal written today is read by every later version that reads
version 1, and a change of its form is a new version with a migration. Two people, or a
person and an agent, can no longer overwrite each other through a proposal: the second
proposal over the same document is refused once the first is applied. **Accept** in the
studio reads the same type and must apply the same checks; it is the next step. The server's
answers stay text and structured content; resources, prompts and sampling of the protocol
are not offered. A tool's answer that holds a string that looks like a secret is refused
whole, which can refuse an answer that is safe, such as a long hexadecimal identifier in a
document; the revision of a discovery is let through because it is the commit it was read
at.
