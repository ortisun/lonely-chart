---
title: "0041: A product without a licensed logo is named by a badge"
type: decision
area: architecture
number: 41
status: accepted
date: 2026-12-12
---

# 0041: A product without a licensed logo is named by a badge

Status: accepted on 2026-12-12 by an agent. The owner had told agents to build the whole
roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), and
chose name badges for the products whose logos carry no license the same day
([the brief of the request](../../project/briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md)).
The record changes Decisions 3 and 5 of
[design 27](../designs/27-technology-icons-and-brand-marks.md), which named such products
"in text over a generic drawing".

**Context.** The owner asked for the logos of AWS, Google Cloud, Kafka, the programming
languages and the tools of design and messaging. Only 116 of the 3,477 logos of Simple Icons
carry a license that [decision record 9](0009-the-product-is-open-source-under-the-mit-license.md)
allows ([the note](../../verification/2026-12-12-technology-icons.md)). The others stay their
owners', and some owners, Amazon, Microsoft, Oracle and OpenAI among them, asked Simple Icons
to remove their logos. A story about technology still has to show which product a box is.

**Problem.** How a story shows a product whose logo the project cannot redistribute is
expensive to reverse: stories name the products by identifiers, the plan carries the form,
and the renderer, the drawer, the PDF and the showroom draw it.

**Decision.**

*   **A badge.** A product is shown by a badge: its name, written in the theme's typeface,
    bold, on its brand color, in a box as round as it is high, like a badge of shields.io. A
    badge draws no logo, so it needs no license from the owner: naming a product to refer to
    it is the nominative use that trademark law allows. The pages that list badges say that
    the names belong to their owners and that a story is not endorsed by them.
*   **The set.** `lonely-chart/badges` is an asset set of a new kind, `kind: badges`, whose
    entries have an `id`, a `title`, the name the badge shows, an optional `color` and
    optional `tags`, and no file. A document places a badge as it places any asset, with
    `asset: badges.postgresql`, and the drawer finds it by its name.
*   **The names and colors.** 3,477 badges take the `title`, `hex` and aliases of the data
    file of Simple Icons 16.40.0, `data/simple-icons.json`, which is under CC0 1.0; no
    drawing of Simple Icons is read. An identifier is the name in lowercase words joined by
    `-`, such as `node-js` and `c-plus-plus`; the second of two products of one name takes
    the words of Simple Icons' slug, such as `backstage-casting`.
*   **The products Simple Icons does not hold.** 60 badges name products that a story about
    technology needs and that Simple Icons does not hold, most because their owners asked it
    to remove their logos: Amazon, AWS and 24 of their services, Microsoft Azure and 9 of
    its services, Microsoft and 8 of its products, C#, Java, OpenAI, ChatGPT, Oracle and
    Oracle Database, IBM and IBM Db2, Salesforce, Slack, LinkedIn, Heroku, gRPC, SQL and
    COBOL. They have no color: the project
    takes a removal as a sign of risk (design 27, Decision 3), and names them only in words.
    Their badges are drawn in the theme's colors, a box of the theme with its line.
*   **The ink.** The name is written in white or in black, whichever has the more contrast
    with the badge's color. One of the two always has 4.58:1 or more against any color, so
    every name reads at the 4.5:1 that WCAG asks of text, whatever color the owner chose.
*   **The edge.** Where the badge's color has less than 3:1 against the canvas, the badge
    takes an outline of the theme's line, as a shape must (WCAG 1.4.11): the near-black of
    Kafka on the dark canvas, the white of a product on the light one.
*   **The language.** A badge takes no `stroke` and no `stroke-width`: its color is its
    product's. The compiler refuses them with `LCL-R062`, as `LCL-R061` refuses them on a
    mark.
*   **The plan.** An asset of the plan gains `badge`, with `name` and, when it has one,
    `color`. Its `drawing` holds only its frame, 40 units high and wide enough for its name,
    and no paths: a player that does not know badges draws nothing rather than something
    wrong.

**Alternatives.**

*   **The logos, redrawn or taken from collections that call them free.** Refused: a logo
    redrawn is still its owner's, and Devicon and svglogos license drawings their curators
    do not own (design 27, Decision 3).
*   **A generic drawing with the product's name as its label.** What design 27 planned. Not
    taken alone: a label under a server icon does not say "this is a product" at a glance,
    and the owner asked for components that look like the product. An author can still write
    `{asset: icons.server, text: Amazon EC2}`.
*   **The colors of the removed products, from an older release of Simple Icons.** The data
    of Simple Icons 12.0.0 still gives the colors of Amazon's products, under CC0. Not taken:
    the owners asked for the removal, and a color is not needed to name a product.
*   **A badge drawn in the product's typeface.** Refused: a name in its owner's lettering
    and color is close to a word mark, which is a logo.
*   **Text in an SVG file of a set, one for each product.** Not taken: 3,500 files of text
    turned into paths would weigh several megabytes, and the theme's typeface would be lost.
*   **A new key `badge:` on an appearance.** Not taken: `asset` already places a drawing
    found by a search in the drawer, versioned with its set; a badge is one more kind of it.

**Consequences.**

*   A document writes `- {assets: lonely-chart/badges, version: 0.1.0}` and draws
    `asset: badges.postgresql`. The badge catalog lists all 3,537.
*   The compiler's module grows by 54 KB in gzip. The asset sets have now added 176 KB of
    the budget of about 200 KB that decision record 40 keeps; 24 KB are left for the
    licensed logos before a set moves to a bundle.
*   The first document of a process that imports the badges reads the manifest of 3,537
    entries, in about 34 ms on the command line.
*   The drawer shows the first 60 drawings of a set of more than 200 until a word is typed,
    so it opens with 156 tiles instead of 5,003.
*   A new release of Simple Icons is imported again with `tools/import_badges.py`. A product
    it renames changes an identifier, a breaking change of the set. A product it removes
    stays in the set only if added to the project's list, without a color.
