---
title: "0044: The logos of products are held as trademarks, outside the project's licenses"
type: decision
area: architecture
number: 44
status: accepted
date: 2026-12-12
---

# 0044: The logos of products are held as trademarks, outside the project's licenses

Status: accepted on 2026-12-12. The owner chose it: "Eu quero mesmo são os logos de cada
tecnologia. Mesmo as com licenças", what I really want are the logos of each technology, even
those with licenses, and then "all inside the repository" among the three ways offered
([the brief](../../project/briefs/2026-12-12-the-owner-asks-for-every-logo-loaded-on-demand.md)).
An agent wrote the record. It makes an exception to the rule of
[decision record 9](0009-the-product-is-open-source-under-the-mit-license.md) that an asset
from outside is as free as the bank, for one folder, and leaves the rest of record 9 as it is.
It changes the consequence of [decision record 41](0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)
that only 116 logos may enter.

**Context.** Simple Icons 16.40.0 holds 3,477 logos of products. Its package is under CC0 1.0,
but each logo stays the trademark of its owner, and Simple Icons records a license for 226 of
them, the owner's own terms. Record 9 lets in only the 116 whose license it allows, so the
project named the others by a badge, their name on their color. The owner asked for the logos
themselves. Their owners' rules mostly allow a logo to refer to its product, which is what a
story about technology does with it, but none of that is a license to redistribute. Amazon,
Microsoft, Oracle and OpenAI asked Simple Icons to remove theirs, so it holds no logo of AWS,
Azure, Java or OpenAI. Decision record 42 had moved the drawings of every set out of the
compiler's WebAssembly module, so a large set no longer weighs on a page that does not use it.

**Problem.** Whether the repository holds drawings that are not under its licenses is
expensive to reverse: stories name the logos by identifiers, the command line carries them,
and every page, notice and check that speaks of the licenses would have to say otherwise
again.

**Decision.**

*   **One folder of trademarks.** `libraries/assets/logos/`, the set `lonely-chart/logos`,
    holds the 3,477 logos of Simple Icons 16.40.0, each in its brand color. It is outside the
    project's licenses: the code stays under MIT and the project's own content under CC0 1.0,
    and the folder is under neither. Its manifest's license is `LicenseRef-Trademark`, and its
    `LICENSE` is a notice: the logos are their owners' trademarks, the project gives no
    license to them, and each is listed by the license Simple Icons records for it.
*   **Every entry is a mark.** Each has `trademark: true`, its `color`, its `source` as
    Simple Icons records it, its owner's `guidelines` when Simple Icons gives them, and the
    `license` Simple Icons records, whatever it is. A logo under a Creative Commons license
    with attribution records its `attribution`. The `owner` may be left out, since Simple
    Icons does not record who owns each logo; the compiler then calls the logo "the mark of a
    product". The logos are drawn as decision record 38 draws a mark: in their color, never
    the theme's, on a plate where the canvas would hide them, with no `stroke` (`LCL-R061`).
*   **The restrictive ones enter, marked.** 75 logos carry terms that record 9 refuses for the
    project's content: 48 share-alike, 7 non-commercial, 2 no-derivatives without
    non-commercial, and 18 under the GPL or the AGPL. They enter as the owner asked, and the
    catalog lists them in a table of their own, so an author sees the terms before publishing.
*   **The same identifiers as the badges.** `logos.postgresql` and `badges.postgresql` name
    one product: one rule, in `tools/import_badges.py`, gives both.
*   **The check keeps the exception to one folder.** `make assets` accepts
    `LicenseRef-Trademark` only in the folders of `TRADEMARK_SETS`, `logos` alone, refuses it
    anywhere else, and asks every entry there to be a mark. A logo may weigh 64 KiB, against
    16 KiB for a drawing of the project, because a logo is drawn as its owner draws it; the
    compiler's bound on the path data of one drawing rises from 64 KiB to 128 KiB to fit the
    largest, the logo of Elsevier, at 71 KB once flattened.
*   **The import writes it whole.** `tools/import_logos.py` writes the folder from the package
    of Simple Icons, with its notice and the rows of [the logo catalog](../../reference/logo-catalog.md),
    and refuses a drawing that is not paths alone.

**Alternatives.**

*   **Only the 116 under an allowed license.** What record 41 left. Refused by the owner: the
    products a story names most, PostgreSQL, Docker, Kubernetes, Python, have no such license.
*   **A command that imports the logos on the author's computer, never in the repository.**
    Offered and not chosen. It would keep the repository clean of other people's marks, but
    each author would run an import, and the studio's drawer, the showroom and the golden
    presentations could not show a logo.
*   **Leaving out the 75 under restrictive terms.** Weighed. The owner asked for the logos
    "even those with licenses"; the terms are recorded and shown instead, and leaving them
    out later is one run of the import.
*   **Changing the license of the project.** Not needed, and not asked: the folder is held
    beside the code, not under its license, and the code's license does not change.

**Consequences.**

*   A document writes `- {assets: lonely-chart/logos, version: 0.1.0}` and draws
    `asset: logos.postgresql`. [The logo catalog](../../reference/logo-catalog.md) lists all
    3,477, and the drawer finds them by name.
*   The repository and the command line carry drawings that are not under the project's
    licenses. The command line holds every set compiled in, so its binary carries the logos,
    the 18 under the GPL or the AGPL included, as data beside the code. The brief's answer
    takes that as an aggregate that does not change the code's license; it is not legal
    advice, and [the risks](../../project/risks.md) keep it, with the takedown of a mark.
*   An owner may ask for its logo to be removed, as Amazon asked Simple Icons. The import is
    run again from a release of Simple Icons without it, or the logo is left out by hand in
    the import, and its identifier stops resolving: a breaking change of the set, which a
    story answers by using the badge of the same identifier.
*   The WebAssembly module does not grow: the set reaches a page as a bundle of 6.1 MB, 2.3 MB
    in gzip, fetched when a document imports it or the drawer opens (decision record 42). An
    editable offline file of a document that imports the logos carries that bundle.
*   `CLAUDE.md`, whose rule on assets restates record 9, and the README of
    `libraries/assets/` name the exception.
*   The command line reads the 3,477 drawings the first time a document imports the set, in
    about 0.17 s, and its binary grows from 11.2 MB to 17.6 MB
    ([the note](../../verification/2026-12-12-product-logos.md)).
