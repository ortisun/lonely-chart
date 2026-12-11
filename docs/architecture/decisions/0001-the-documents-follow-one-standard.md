---
title: "0001: The documents follow one standard, ordered by learning and by date"
type: decision
area: architecture
number: 1
status: proposed
date: 2026-12-10
---

# 0001: The documents follow one standard, ordered by learning and by date

Status: proposed on 2026-12-10. The pages of the project already follow it, because the
owner's own documentation skill prescribes it for a new project. The owner confirms or
changes it.

**Context.** The project starts with planning pages only: a brief, its review, designs,
decision records and a roadmap. [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
asks for documents that stay close to the code, are versioned and do not sprawl.

**Problem.** Pages written without a rule for where a change goes grow by layers, and a
reader cannot tell the present system from its history.

**Decision.** `docs/` follows [the documentation standard](../../contributing/documentation-standard.md).
Living pages describe the system as it is now, in the order a reader learns it. Records
(briefs, designs, decision records, verification notes) carry their day and are not
rewritten. `tools/check_docs.py` reports what departs from the standard and writes
[the timeline](../../project/timeline.md).

**Alternatives.**

*   *A single planning file at the root.* It is quick to write and becomes the place where
    the request, the decisions and the present design are mixed.
*   *One architecture decision record for each choice.* The prompt warns against it. A record
    is written only for a choice that is expensive to reverse.

**Consequences.** A task ends with the owning page, its index and the navigation updated.
A page for a part that is not built says so where the reader meets it.
