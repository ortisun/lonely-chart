---
title: "0034: An author's document reads a generated layer and overrides it by identifier"
type: decision
area: architecture
number: 34
status: accepted
date: 2026-12-12
---

# 0034: An author's document reads a generated layer and overrides it by identifier

Status: accepted on 2026-12-12 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
an independent review by a panel of experts in configuration languages and generated code,
who compared it with Kustomize, the cascade of CSS, the override files of Docker Compose and
Terraform, JSON Merge Patch and JSON Patch, Jsonnet, CUE and the overlays of Nix. It
replaces [decision record 6](0006-generated-content-and-edits-live-in-separate-layers.md),
which stays proposed with a pointer here. The owner may reverse it.

**Context.** Milestone 4 of [the roadmap](../../project/roadmap.md#milestone-4-a-story-is-generated-and-stays-true)
asks that Payment Lifecycle be "generated, corrected by hand, and regenerated after a code
change". `lonely-chart discover` writes a generated document
([decision record 33](0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md));
Build step 5 of [design 26](../designs/26-from-a-repository-to-a-story.md) asks for the
author's edits in a file of their own, a regeneration that keeps every edit, and `stale` for
a claim whose pointer no longer holds. Decision record 6 proposed layers and was kept
proposed for two reasons: the file of overrides is a format authors store, and a generator
that changes a value an author overrode seemed to need a three-way comparison.

**Problem.** Where the author's corrections live, what they may change, how the compiler
composes them with the generated document, and what a regeneration does, so that no edit is
ever lost and no regeneration asks the author to resolve conflicts.

**Decision.**

1.  **The author's document is the root, and it reads the generated layer.** A story's
    folder holds `document.lcl`, the author's, and `generated/<repository>.lcl`, written only
    by the generator. The author's document names it with `generated: [{repository: <id>}]`.
    The compiler reads that one fixed path through the package, as it reads a library of the
    author's own ([decision record 31](0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)),
    with no search. The generated layer is a complete document that compiles alone; a
    generated layer that names `generated` or `overrides` is refused, so layers never chain.
2.  **Corrections sit under one key, `overrides`, in the shape of a document.** An override
    names a generated object by its identifier and gives only the keys it changes. The first
    keys an override may change are the words a person reads: the `title` and `description`
    of an entity, the `label` of a relation, the `note` of a record, and `hidden` on an
    appearance of a generated view. A pointer (`path`, `symbol`, `lines`, `repository`), a
    list of evidence and a scene are never overridden. The same shape means a path of the
    studio, `model/entities/capture-payment/title`, becomes the path of its override by a
    prefix, `overrides/model/entities/capture-payment/title`.
3.  **One namespace, an override always wins, and nothing is deleted.** The author's own
    objects and the generated ones share their identifiers: an author's object with a
    generated identifier is `LCL-R002`, never a silent override. An override that names no
    generated object, or names one of the author's own, is an error. Hiding an appearance
    is the most an override removes, since the model describes the code; a hidden entity
    also leaves the appearances of its relations and the reveals of the generated story.
4.  **The composed document is checked as one.** Resolution, the semantic and didactic
    passes and lowering run on the author's document with the generated layer's objects
    first in each list and the overrides applied. A diagnostic whose place is in the
    generated layer is reported at the `generated` item, with the line of the generated file,
    as the problem of a library is reported at its import. A step of the generated story has
    no `source`, since the studio cannot edit it in the author's file.
5.  **A regeneration rewrites only the generated layer, from three inputs.** The repository
    at its new revision, the identifiers and revisions of the generated layer it replaces,
    and the identifiers the author's document names. A record keeps the identifier it had
    when it points at the same thing (its path and symbol, operation or test names). A
    record whose pointer is gone is kept, with its `revision` and `stale` set to the
    revision where it last held, when the author's document names it or an entity that
    cites it; otherwise it is dropped. An entity the author names is kept while its code is
    gone, so the author's document still compiles. The author's file is never written.
6.  **No three-way merge is needed.** An override stores no copy of the value it replaced:
    it is a change that wins. No value is edited on both sides, so a regeneration never
    conflicts with an edit. The one thing an author must hear, a generated value that
    changed under an override, is a plain comparison of the old and the new generated layer
    restricted to the overridden keys, which the generator reports.

**Alternatives.**

*   *Objects with the same identifier merge implicitly,* as the override files of Terraform
    and Docker Compose. A generated object that later takes an author's identifier captures
    the author's object without a word, a list is ambiguous (does `evidence` add or
    replace?), and deletion needs markers. A key of its own makes each of these a
    diagnostic.
*   *One file, with a stored base for a three-way merge, or the studio's log of
    transactions replayed.* Every regeneration becomes a review of conflicts, which is what
    decision record 6 refused, and a log of operations is not a file a person can read.
*   *Jsonnet, CUE or the overlays of Nix.* They run code in a document, which rule 4 of
    [the architecture](../architecture.md) forbids, and the unification of CUE cannot say
    "the author wins".
*   *Generated regions marked inside one file.* A stray edit inside a region is lost on the
    next run.

**Consequences.**

*   The first cut holds `generated` for a repository, the keys of decision 2, sticky
    identifiers, stale records, kept entities, and the report of overridden values that
    changed. Each later addition (raising a claim after a check by hand, with the revision
    checked; overriding a scene, a position or a component; adding to a list of evidence)
    is a new key, so a stored file stays valid.
*   Identifiers of generated objects must not move when other code changes: the generator
    keeps the identifier a record or an entity had in the layer it replaces. A rename is a
    deletion and an addition, reported, never guessed.
*   A host that compiles a story gives the compiler the generated file: the command line
    and `serve` read it from the folder, the studio receives its text, and a bundle carries
    it.
*   The generated story is a draft that discovery chunks by position; the author tells the
    story in stories of their own, which use the generated identifiers.
