---
title: "0032: A story cites its evidence in the document"
type: decision
area: architecture
number: 32
status: accepted
date: 2026-12-12
---

# 0032: A story cites its evidence in the document

Status: accepted on 2026-12-12 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
an independent review by experts in architecture, provenance and security that read the
first draft without the agent's recommendation. The review kept the evidence in the document
and the full hashes, and changed the classes, freshness, the revision, the forms and the
codes, as said below. The owner may reverse it.

**Context.** Milestone 4 of [the roadmap](../../project/roadmap.md#milestone-4-a-story-is-generated-and-stays-true)
asks that "each generated entity and relation links to evidence with a claim class", and
that "a reviewer can open the source line, the test or the capture behind any claim". The
architecture names the classes: observed, source-backed, test-backed, documented, inferred,
unverified and stale ([the architecture](../architecture.md#evidence-and-the-knowledge-graph)).
Design 1 sketched a record with `repository`, `revision`, `path` and `symbol`
([design 1, contract 1](../designs/01-the-lonely-chart-language.md#3-contracts)). The
compiler reads no repository and must not start to
([design 26](../designs/26-from-a-repository-to-a-story.md), goal 3).

**Problem.** Authors and generators will write evidence into documents, and readers will
trust a story by it. The keys, the classes and the rules that tie a class to what it points
at are kept once written; a class that claims more than its pointer shows misleads the
reader the feature exists for.

**Decision.**

*   **Two top-level lists.** `repositories` declares each repository: an `id`, the full hash
    of the commit its claims were read at as `revision`, and an optional `title`, `url` (its
    home page) and `root` (the subfolder of a monorepo that paths start from). `evidence`
    holds records: an `id`, a `kind`, a `claim`, the `repository` and `path` it points into,
    the keys of its kind, and an optional `revision`, `stale` and `note`. An entity and a
    relation cite records with `evidence: [<ids>]`. The plan carries both lists and the ids.
*   **Four kinds now, each with its own keys.** `source` (`symbol`, optional `lines`),
    `interface` (`operation`, such as `POST /payments`), `test` (`test`, the list of names
    from the outermost `describe` to the test, since one name can repeat) and `document`.
    `capture` and the class `observed` enter with the command that captures screens; nothing
    offers a kind that nothing can make.
*   **The class says how strong the claim is, and fits the kind.** `source` takes
    `source-backed`, `documented`, `inferred` and `unverified`; `interface` takes
    `documented`, `inferred` and `unverified`, since a description written by hand states
    intent; `test` takes `test-backed`, which means a test asserts the claim and passed in a
    recorded run, `inferred` and `unverified`; `document` takes `documented`, `inferred` and
    `unverified`. Anything else is an error.
*   **Freshness is a key, not a class.** A claim whose pointer no longer holds keeps its
    class and gains `stale: <revision>`, the last revision where it held, written by the
    commands that read the repository. The class `stale` the architecture listed is not a
    class: folded into it, the strength a re-check could restore would be lost.
*   **A revision per repository, and per record when it differs.** One reading of a
    repository shares one revision; a record read at another commit, such as a stale one,
    says its own, so its link still opens the lines that were claimed.
*   **Plain places.** A path relative to the repository's root, parts between `/`, none
    empty, `.` or `..`, no `\`, no leading or trailing `/`, no `:` in the first part, no
    control character and no character that hides or reorders text, kept as written with no
    normalization; a revision of 40 or 64 lowercase hexadecimal characters; lines as
    `[first, last]`, whole numbers from 1; an operation as a method OpenAPI names, one space,
    and a path from `/`; a `url` in `https` with a host and no user name, password, query or
    fragment, since a token in a URL would travel in every bundle; a symbol as names joined
    by `.`.
*   **The compiler checks form, not truth.** It never opens the repository. Whether a
    pointer still holds is checked by the commands that read the repository.
*   **The codes.** `LCL-S004` and `LCL-S005` for a key a kind does not have or lacks, as for
    views; `LCL-S030` to `LCL-S035` for the forms; `LCL-V016` for a class that does not fit
    its kind; `LCL-R046`, a warning, for a record nothing cites; `LCL-R001` and `LCL-R002` for
    references and duplicates, as for every id.

**Alternatives.**

*   **Evidence in a file beside the document**, such as `evidence.json`, written by the
    generator. It keeps documents short, but a story read alone, in a bundle or in the
    browser, would lose what it rests on, and a second format would need its own checks.
    The layers of [decision record 6](0006-generated-content-and-edits-live-in-separate-layers.md)
    already let a generator own its own file of LCL.
*   **Only a revision on each record**, as design 1 sketched. Every record of one reading
    repeats the same hash, and a regeneration rewrites them all. **Only a revision per
    repository**, as first drafted: a regeneration that moves it re-dates the records that no
    longer hold, and their links open lines that no longer say what was claimed. Both
    together, the record's overriding the repository's, keep each record's truth.
*   **A short hash or a branch as the revision.** Easier to type, and a branch moves and a
    short hash can come to name two commits, so a reviewer could open the wrong code.
*   **`stale` as a class**, as the architecture first listed it. Simpler, and it loses what
    the claim was, and lets an author write a freshness no author can know.
*   **Every class on every kind**, leaving the judgment to the author. Simpler to check,
    and it lets `test-backed` sit on a line of source, or `source-backed` on an interface
    description written by hand, which are the overclaims the classes exist to prevent.

**Consequences.**

*   The language gains two top-level keys and a key on entities and relations; the
    canonical form places `repositories` and `evidence` after `imports` and before
    `components`, so the pointers come before what cites them.
*   The plan's form changes while its version is 0
    ([decision record 10](0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)),
    and the contracts' schemas and TypeScript types are generated again.
*   The player can show a viewer what a claim rests on (design 26, Build step 4), and must
    show the classes as cited, never as verified, and every text of a record as text.
*   The architecture's list of classes loses `stale`, which becomes a key.
*   A capture, its region and the class `observed` are a later addition to the choices,
    which no document written today is broken by.
