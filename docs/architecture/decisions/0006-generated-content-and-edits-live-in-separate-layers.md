---
title: "0006: Generated content and human edits live in separate layers"
type: decision
area: architecture
number: 6
status: superseded
date: 2026-12-10
---

# 0006: Generated content and human edits live in separate layers

Status: superseded on 2026-12-12 by [decision record 34](0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md),
which decides the form of the layers and of an override. Proposed on 2026-12-10. It applies from Phase 2, when content is first generated from
a repository. Reviewed on 2026-12-11 under the owner's delegation of the pending decisions
and kept proposed ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)): the file of overrides is a format authors store,
and a generator that changes a value an author overrode needs a three-way comparison, not
the one merge this record counts. The Payment Lifecycle presentation of milestone 4 decides
it by the edits authors make. Until then, Phase 1 keeps two of its rules as guidance: an
identifier comes from what an object stands for, and a generator owns its own files.

**Context.** [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
asks that a story generated from a repository be refreshed after a code change without
losing the author's manual edits and layouts, through a three-way semantic merge that
surfaces conflicts.

**Problem.** A merge of two versions of the same file is the hardest way to keep both. Each
regeneration risks a conflict in every object the author touched, and an author who resolves
conflicts weekly stops regenerating.

**Decision.** A generated document is written to files that only the generator writes. The
author's changes to generated objects are stored in an override layer: a separate LCL file
that names an object by its identifier and states only the properties it changes (a
position, a title, a hidden flag, an added note). The compiler composes the layers in order.
A regeneration replaces the generated layer and leaves the override layer alone. Identifiers
of generated objects derive from what the object stands for (repository, symbol, route),
never from its position in a list, so they survive regeneration.

A real merge is needed in one case only: the thing an override points at no longer exists or
changed its identity. The compiler reports that as a diagnostic on the override, and the
author decides.

**Alternatives.**

*   *Three-way merge of whole documents.* General, and it makes every regeneration a review
    of conflicts.
*   *Markers inside one file for the generated regions.* Fewer files. A stray edit inside a
    region is silently lost on the next run.

**Consequences.**

*   An author's own objects and scenes live in their own files and are never touched by the
    generator.
*   The semantic difference between two generated layers is a plain comparison by
    identifier, which also serves the visual difference the prompt asks for.
*   The quality of the feature depends on stable identifiers. A renamed function needs a rule
    (the analyzer's rename detection, or an alias written by the author).
