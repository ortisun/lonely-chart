---
title: "The owner asks for a thousand icons and logos"
type: brief
area: project
date: 2026-12-12
summary: "The owner asks for at least a thousand icons of technologies and languages, minding their licenses, and chooses name badges, the icons of Tabler and the 116 logos whose license allows them."
---

# The owner asks for a thousand icons and logos

After the first set of technology drawings entered, `lonely-chart/messaging` with seven
concepts and the logo of Apache Kafka, the owner asked for far more, and for care with the
licenses. This page keeps the request, the questions asked back, the owner's answers, and the
plan that follows from them.

## The instruction, as received

> Importou poucos icones. Quero no minimo 1000 icones de tecnologias, linguagens de
> programaçao, e assim por diante. Observe também essas licenças

Followed by:

> Icones e logos

In English: few icons were imported. I want at least a thousand icons of technologies,
programming languages and so on. Mind their licenses too. Icons and logos.

## What the licenses allow

The licenses were read on 2026-12-12, before anything was planned
([the note](../../verification/2026-12-12-technology-icons.md)).

| Source | What it holds | What its license allows |
|---|---|---|
| [Simple Icons](https://simpleicons.org/) 16.40.0 | 3,477 logos of products, with each owner's name and color | The repository is CC0, but its disclaimer says a logo without a license of its own is not CC0: it stays its owner's. Only 116 logos carry a license that [decision record 9](../../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md) allows: Apache 2.0 49, MIT 30, CC BY 4.0 19, CC0 12, BSD 3-Clause 5, Unlicense 1. The rest are under no license, share-alike, non-commercial, GPL or the owner's own terms |
| [Tabler Icons](https://tabler.io/icons) 3.57.0 | 5,561 icons in 24 by 24, under MIT | Every icon, to copy and change, with the license text. 1,430 are of technology, and 388 in the category Brand are other companies' logos redrawn, which MIT cannot license |
| The names and colors of Simple Icons | The name and the hexadecimal color of each of the 3,477 products, in `simple-icons.json` | Facts, under CC0: a name written in the product's own letters and a color are not a logo |

## The questions asked back

1.  **Which logos may enter?** The answer offered three ways: only the logos with an allowed
    license; badges with the product's name and color for every product, with the icons and
    the licensed logos; or a command that imports the owners' own icon packs on the author's
    computer, never kept in the repository.
2.  **Could the project draw its own logos, based on the existing ones?** The owner asked
    this. The answer: a drawing made from a logo is a derivative of it and is still its
    owner's trademark, so it solves neither the license nor the trademark.

## The owner's answers

The owner chose **"Selos + ícones + 116 logos (Recomendado)"**: name badges for every product,
the technology icons of Tabler, and the 116 logos whose license allows them, all kept in the
repository, with no license risk. The owner did not choose the command that imports the
owners' packs.

## Where it is answered

The work is three branches, each merged when its checks pass:

1.  **The technology icons.** `lonely-chart/icons`, 1,430 outline icons of Tabler under MIT,
    with the importer, the license text that travels with every page, and the catalog
    ([decision record 39](../../architecture/decisions/0039-the-technology-icons-are-tablers-compiled-into-the-compiler.md),
    [the icon catalog](../../reference/icon-catalog.md)).
2.  **The name badges.** A new kind of drawing: a product's name in the project's typography,
    with its color, for the 3,477 products, with a decision record of its own.
3.  **The licensed logos.** The logos of the 116 whose owner's rules allow them, drawn in
    their color by [decision record 38](../../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md).
    The 37 logos of the Apache Software Foundation come from its own files, not from Simple
    Icons, which crops them. The guidelines of the other 79 were read the same day: 4 refuse
    a logo in one color (Bootstrap, GNU Bash, NixOS, Solidity) and 3 are unclear (Vega,
    Vivaldi, Vuetify), so these 7 stay out.

AWS, Google Cloud and most programming languages, Python, Java, Go, Rust and TypeScript
among them, have no logo under an allowed license. They enter as badges, beside an icon of
Tabler such as a cloud, a server or a file of TypeScript.
