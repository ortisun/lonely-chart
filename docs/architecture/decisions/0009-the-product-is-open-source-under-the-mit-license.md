---
title: "0009: The product is open source under the MIT license, and its own content is in the public domain"
type: decision
area: architecture
number: 9
status: amended
date: 2026-12-10
---

# 0009: The product is open source under the MIT license, and its own content is in the public domain

Status: accepted on 2026-12-10. Decided by the owner, asked which license the product has:
"Mais permissivo possivel"
([the owner's answers](../../project/briefs/2026-12-10-the-owner-answers-on-the-license-and-the-builder.md)).
The owner set the principle. The two licenses named here are the reading of it, and the
owner can change either before the first release. Amended on 2026-12-11 by the owner's
delegation of the pending decisions, after the license review was read again at its sources
([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)): the rule for fonts was added.

**Context.** [The review of the master prompt](../../project/briefs/2026-12-10-review-of-the-master-prompt.md)
asked for the license first, because it decides which dependencies may enter, what the asset
bank may hold and whether other people can build on the libraries.

**Problem.** "As permissive as possible" has to become named licenses for three kinds of
file: code, the project's own content (assets, component libraries, themes, templates,
examples) and the documents.

**Decision.**

*   **Code and documents are under the MIT license.** The file `LICENSE` at the root holds
    it. Its one condition is that copies keep the copyright and permission notice.
*   **The project's own content under `libraries/` and `examples/` is dedicated to the
    public domain with CC0 1.0.** An author who drags a shape or starts from a template owes
    no attribution in the story they make. Each asset set states it in its manifest.
*   **A dependency must not take that freedom away from a user.** Permissive licenses (MIT,
    ISC, BSD, Apache-2.0, Zlib, 0BSD) are allowed. A weak copyleft license (EPL-2.0,
    MPL-2.0, LGPL) is allowed for a dependency used unmodified and kept identifiable, after
    the license review records what a distribution must carry. A strong copyleft license
    (GPL, AGPL) is never linked or bundled: such a tool may only be a separate program that
    the user installs. A license that restricts commercial or production use is refused.
*   **An asset from outside must be as free as the bank.** CC0, the permissive software
    licenses and CC BY 4.0 with its attribution recorded are allowed. Share-alike,
    non-commercial and no-derivatives terms are refused, and so are terms that allow use
    and forbid repackaging.
*   **A font must be as free as the code that carries it.** A font used unmodified may be
    under the SIL Open Font License 1.1 or the GUST Font License, with its notice carried, as
    well as under a permissive software license. A font whose origin and license disagree is
    kept out of what the product distributes until the disagreement is settled at the
    source.
*   **What the product distributes carries the notices of what it bundles.** A release and
    an exported story include the notices of their third-party parts.

**Alternatives.**

*   *0BSD or MIT-0 for code.* They drop the notice condition and are the most permissive
    licenses in the literal sense. MIT is known to every reader and every tool, and its
    condition costs a user one file. This is the change to make if the owner wants no
    condition at all.
*   *Apache-2.0.* It adds an explicit patent grant and more conditions on a distributor,
    which makes it less permissive in the owner's sense.
*   *CC0 for code as well.* Its authors advise against it for software, and it is not on
    the list of approved open source licenses.
*   *CC BY 4.0 for the project's content.* Every story made with a template would owe an
    attribution line.

**Consequences.**

*   A check of dependency licenses against the allowed list is part of the repository
    skeleton of Phase 0 ([the roadmap](../../project/roadmap.md)).
*   ELK.js, under EPL-2.0, can be used unmodified. The license review confirms what an
    exported story that contains it must carry.
*   FFmpeg is called as a separate program and is not bundled. The GPL build of PlantUML is
    not bundled.
*   Popular icon and illustration sets with share-alike or no-repackaging terms stay out of
    the bank, which makes the project draw more of its own assets.
*   Anyone may build a closed product on lonely-chart. The owner accepts this by choosing a
    permissive license.
