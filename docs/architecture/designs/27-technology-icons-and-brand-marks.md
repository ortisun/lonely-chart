---
title: "Design 27: Technology icons and brand marks"
type: design
area: architecture
number: 27
status: partly-built
date: 2026-12-12
summary: "Technology icons and company marks: sets by domain in one color with a brand color, a set of the author's own imported as in Excalidraw, a catalog, and kits."
---

# Design 27: Technology icons and brand marks

*   **Status:** Drafted on 2026-12-12. Built in part the same day: Build step 1, Build
    step 2 for the `messaging` set, the technology icons of `lonely-chart/icons` in
    place of the concept icons of Build step 3, and the name badges of `lonely-chart/badges`
    for the products without a licensed logo, with the changes of section 7.
*   **What works:** today, a document places the drawings of three official sets with
    `asset` ([decision record 35](../decisions/0035-a-document-places-an-asset-of-an-imported-set.md)),
    the studio's drawer offers them, and a maintainer imports an Excalidraw library as a new
    official set ([design 24](24-excalidraw-libraries.md)). None of those drawings is a
    product, a company or a language.
*   **Owner's request:** [the brief](../../project/briefs/2026-12-12-the-owner-asks-for-technology-icons-and-logos.md):
    "plan the use of icons and logos of companies and technologies in drawings and
    presentations", with "a mechanism to add new shapes and technology components, similar to
    what Excalidraw allows", and components for "Kafka, AWS, GCP, AI, design systems,
    programming languages, messaging".
*   **The page for a user:** [Place an asset on a canvas](../../guide/language/place-an-asset.md#show-a-product-by-its-mark),
    "Show a product by its mark". Each later stage writes its guide page when it is built.

## 1. Goals

*   **Goal 1. An author names a technology and sees its mark.** A box of a canvas view shows
    Kafka, Google Cloud, PostgreSQL, Python or Figma with `asset: messaging.kafka`, found in
    the drawer by a word, in the light and the dark theme.
*   **Goal 2. Generic concepts sit beside the marks.** A queue, a topic, an event stream, an
    object store, a function, a language model, an agent, a vector store, a design token or a
    component are drawn in the same domain set as the products that implement them, so a
    story can say "a queue" before it says "RabbitMQ".
*   **Goal 3. Anyone adds a drawing, as in Excalidraw.** An author drops an Excalidraw
    library, an SVG or a folder of SVG files on the drawer, reads what the import changed,
    and places the result at once. The drawings live in the story's folder and travel with
    its bundle.
*   **Goal 4. Sets are shared.** An author browses a public catalog of sets from the drawer,
    adds one to a story, and publishes a set of their own by a pull request, as
    [libraries.excalidraw.com](https://libraries.excalidraw.com) works.
*   **Goal 5. A technology component draws itself.** A component such as a Kafka topic, with
    its states, names the drawing that draws it, so placing the component places the mark.
*   **Goal 6. The law and the brand are respected.** Every drawing carries a license allowed
    by [decision record 9](../decisions/0009-the-product-is-open-source-under-the-mit-license.md);
    a product mark is flagged, drawn without distortion, and an export says which marks a
    story shows and that they belong to their owners.

Out of scope: drawings in several colors in the official sets (Question 2); the official
icon collections of AWS, Google Cloud and Azure inside the repository (Decision 5); raster
logos; a registry with accounts and versions resolved on a server, which stays in Phase 4
([decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).

## 2. Decisions

### Where the drawings come from

*   **Decision 1. Sets by domain, each holding concepts and marks.** The official sets are
    named by what a story is about, not by where a drawing came from: `cloud`, `messaging`,
    `databases`, `ai`, `languages`, `design`, `containers`, `observability`, `security` and
    `web`. A set holds the generic concept drawn for the project (`messaging.queue`,
    `messaging.topic`) and the marks of the products of that domain (`messaging.kafka`,
    `messaging.rabbitmq`). An author thinks "messaging", not "Simple Icons", and the alias a
    document writes reads as a sentence. Refused: one large `technology` set (thousands of
    names under one alias, one version for unrelated changes), and sets named by source
    (`simple-icons.kafka`), which leak an origin into every document.
*   **Decision 2. Brand marks come from Simple Icons, chosen one by one, each under its own
    license.** Simple Icons (release 16.40.0, 3,477 marks) draws every mark as one path in
    one color on a 24 grid, and records for each its brand color (`hex`), its source and,
    for 847 of them, the owner's brand guidelines. That is the form the bank already
    requires: shapes in `currentColor`. The collection is under CC0 1.0, but its disclaimer
    says not every mark is: 226 marks carry a `license` of their own; 75 of those are GPL,
    AGPL, share-alike, non-commercial or no-derivatives terms the bank refuses, and 36 more
    (23 custom terms, 7 MPL-2.0, 5 older versions of CC BY, 1 Unlicense) need a reading
    before they enter ([the note](../../verification/2026-12-12-the-sources-of-technology-marks.md)). So a mark
    enters only when its own `license`, or the collection's CC0 where it has none, passes
    [decision record 9](../decisions/0009-the-product-is-open-source-under-the-mit-license.md),
    and only when a golden presentation or a sample names it
    ([decision record 7](../decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)),
    with `license`, `source`, `author`, `trademark: true`, `owner` and the guidelines in its
    entry. Apache Kafka enters under Apache-2.0 and Storybook under MIT, by their own fields.
    Refused: copying the whole collection, 16 MB of marks compiled into the compiler for
    nobody; and colored logo collections, which Decision 7 cannot draw.
*   **Decision 3. A mark Simple Icons removed does not enter from anywhere else.** Simple
    Icons removed every Microsoft mark, Azure included, in 13.0.0 (2024), about 30 marks of
    Amazon and AWS in 15.0.0 (2025), and OpenAI in 16.0.0 (2025), for want of the owner's
    permission, and Java in 7.0.0 (2022) after a letter from Oracle's attorney. Devicon and
    svglogos still hold some of them under MIT or CC0, but those licenses are the curators',
    who cannot license a mark they do not own. The project takes a removal as the strongest
    signal of risk it has: such a mark is drawn by no official set, and a box shows the
    product by its name in text over a generic drawing. A mark whose owner gives a license
    of its own may enter under that license, read at the owner's site: the Rust Foundation
    gives its logo under CC BY 4.0, with changes indicated, which the bank allows with its
    attribution, where Simple Icons' field says share-alike.
*   **Decision 4. Concept icons are drawn for the project, or imported from Lucide or
    Tabler.** The studio already uses Lucide under ISC
    ([decision record 16](../decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md));
    Tabler is under MIT. Both draw outlines on a 24 grid with a stroke of 2, the bank's own
    style. An icon of a concept that neither holds, such as a design token or a vector
    store, is drawn for the project under CC0.
*   **Decision 5. The official icons of the clouds stay out of the repository, and AWS and
    Azure are named in words.** AWS allows its architecture icons "to create architecture
    diagrams", grants no redistribution, and its trademark guidelines forbid altering a logo
    "in any manner, including color". Microsoft allows the Azure icons in diagrams and
    documentation only, "reserves all other rights", and asks that they be used "as they
    would appear within Azure". Google's page of icons states no terms at all. None can be
    copied into an MIT repository, and the renderer recolors what it draws. So the `cloud`
    set holds the Google Cloud mark, which Simple Icons holds, and
    generic drawings of the services every cloud offers; a box shows a service with such a
    drawing and its name in text: `{asset: cloud.object-store, text: Amazon S3}`. An author
    who wants the official icons imports them into a set of their own, which keeps their
    colors (Decision 18). Refused: a `fetch` recipe that downloads the collections for every
    author ([the monorepo, rule 3](../monorepo.md#the-rules)), because the product would be
    redistributing them on the owners' behalf; and the libraries of AWS, Google Cloud and
    Azure icons in Excalidraw's catalog, labeled MIT by people who cannot license those
    drawings.

### How a mark is drawn

*   **Decision 6. A mark is drawn in one color, the theme's by default.** A mark follows the
    rule of every asset: its paths take the appearance's `stroke` or the theme's line color.
    A story of ten products then reads as one drawing, and the color stays free to tell a
    state or a category apart, as the visual design of the project
    asks. Most brand guidelines allow a one-color version of a mark.
*   **Decision 7. A brand color is a word of `stroke`.** The manifest entry of a mark gives
    `color`, its brand color from Simple Icons. An appearance writes `stroke: brand` to draw
    the mark in it. The compiler writes the color into the plan, and the player draws it only
    when it has a contrast of at least 3:1 with the background of the theme shown
    (success criterion 1.4.11), and the theme's line color otherwise: the near-black of
    Kafka (`#231F20`) falls back in the dark theme, and the yellow of Hugging Face
    (`#FFD21E`) in the light one. `brand` on a drawing without `color` is an error.
    Refused: any color written in the SVG file of an official set, which the check refuses
    for a reason that still holds; drawings of several colors in the official sets
    (Question 2).
*   **Decision 8. Marks are filled, concepts are outlined, and the two do not pretend to be
    one style.** A set's manifest says `style: outline` or `style: filled` for each entry,
    the drawer shows the two in separate rows, and the renderer gives a filled mark no
    stroke. The visual design's rule of "one icon set, one stroke" holds for each style.

### How an author adds drawings

*   **Decision 9. A set of the author's own lives in the story's folder.** As a library of
    the author's own does ([decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)),
    the set `acme/brand` is the folder `assets/acme/brand/` of the folder that holds the
    document, with a `manifest.yaml` and its SVG files, read through the package and never
    outside the story. A document imports it as it imports an official set, `assets:
    acme/brand`; `build --package` carries it, locked by version and SHA-256; `unpack` writes
    the bundle of a set into another story. The owner `lonely-chart` stays reserved. One
    rule for libraries and sets keeps the story's folder the one place a compilation reads.
*   **Decision 10. The importer moves into `crates/lcl-package`.** Design 24 kept the
    conversion pure so that it could move. The Rust importer reads an Excalidraw library, an
    SVG file, a folder of SVG files, or an Iconify JSON collection, draws every item in
    `currentColor` with the rules of design 24, writes the fidelity report, and refuses the
    hostile input design 24 refuses, with the same fixtures. The Python tool calls it, so one
    conversion serves the maintainer, the command line and the studio, and the two
    allowlists of SVG, the check's and the bundles', become one.
*   **Decision 11. `lonely-chart assets import` writes a set into a story.** `lonely-chart
    assets import <file or folder> --into <story folder> --set <owner>/<name> --license
    <id>` writes `assets/<owner>/<name>/`, refuses a set that exists, and prints the
    fidelity report. `--add` adds new drawings to a set of the author's own and raises its
    minor version. `--trademark` flags every drawing as a product mark.
*   **Decision 12. The drawer imports by a drop.** In the studio, an Excalidraw library, an
    SVG or a folder dropped on the drawer, or chosen with **Add drawings**, opens a dialog
    that asks for the name of the set, the license, and whether the drawings are product
    marks, then shows the fidelity report before anything is written. `serve` runs the same
    import and writes the set; the drawer shows it under **This story**, and the author
    places a drawing at once. A drawing that loses most of what it showed is named in the
    report before it is kept.
*   **Decision 13. A selection becomes a drawing.** **Save as a drawing** on a selection of
    the canvas, as Excalidraw's "add to library", writes the boxes and lines selected as one
    SVG of a set of the author's own, drawn by the renderer into paths. It is built after
    Decision 12, because it needs the renderer's paths read back through the importer.

### How sets are shared

*   **Decision 14. A catalog is a repository and a generated index, not a server.** A public
    repository holds one folder for each set, each a set as Decision 9 describes, with its
    README and a picture of its drawings. A pull request adds or changes a set; continuous
    integration runs the check of the bank, the importer's limits and the license policy,
    and a person reviews the marks. A static page and an `index.json`, with the name,
    version, license, size and SHA-256 of each set's bundle, are generated on every merge.
    It is how Excalidraw's libraries are shared, and it needs no account, no server and no
    service ([decision record 7](../decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)).
*   **Decision 15. The drawer browses the catalog only when the author asks.** **Browse the
    catalog** fetches the index, shows its sets, and on **Add to this story** downloads the
    bundle, checks its SHA-256 against the index and the bundle whole by
    [decision record 27](../decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md),
    and unpacks it as Decision 9 says. Nothing else in the product reaches the network:
    the player, the offline file and `build` never fetch, and a story that uses a catalog
    set compiles offline from its own folder.

### How a component draws itself

*   **Decision 16. A kit joins a library and its drawings under one name.** A kit is a
    library of components and the asset set of the same name, imported once: `library:
    acme/billing` then gives the components of `libraries/acme/billing/library.lcl` and the
    drawings of `libraries/acme/billing/assets/`, both under the alias `billing`. A component
    may name the drawing that draws it, `asset: kafka`, from its own kit; an appearance of
    the component then takes that drawing unless it writes `shape` or `asset` of its own.
    The official kit `lonely-chart/messaging` joins the official library and the official set
    of that name, both compiled into the compiler, with `topic`, `partition`,
    `consumer-group` and `queue`, when Payment Lifecycle needs them. A library still imports
    no library, so no order or cycle is added to
    [decision record 31](../decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md),
    and one name never means two things in a document. Refused: letting a library import an
    asset set, which brings back an order of resolution for no gain.

### What the law asks

*   **Decision 17. A mark is never distorted, and its owner is named.** The renderer already
    keeps a drawing's proportions in its box. An entry with `trademark: true` also gives
    `owner`, the company that holds the mark, and `guidelines`, the address of its brand
    rules when Simple Icons records one. The drawer marks such drawings "product mark" and
    shows the owner. Export frame and `build --html` list the marks a story shows and say
    that each belongs to its owner and that the story is not endorsed by them, which is
    what nominative use asks. A mark whose owner asks for its removal is removed in a minor
    version of its set, with a line in the set's history.
*   **Decision 18. A set of the author's own may hold drawings under their owner's terms,
    in their own colors.** The import requires a license, and accepts
    `LicenseRef-<owner>-terms` with a `terms` address for a drawing under its owner's own
    terms, such as an official AWS or Azure icon. Such a drawing is imported with its colors
    kept (`colors: kept` in its entry), because its terms forbid recoloring it: the plan
    carries the paint of each path, and the renderer draws it as it is, in both themes,
    neither recolored nor given `stroke: brand`. Such a set may live in a story and travel in
    its bundle, which the author shares under their own reading of those terms, and
    `build --package` says so. `make assets` refuses it in the repository and the catalog
    refuses it, so the bank stays as free as
    [decision record 9](../decisions/0009-the-product-is-open-source-under-the-mit-license.md)
    asks. Refused: forbidding such sets, which would leave the author who must show the
    official AWS icons to their team without the tool; and recoloring them, which breaks the
    terms the author relies on.

## 3. Contracts

*   **Contract 1. The manifest keys.** An entry gains `style` (`outline` or `filled`,
    required in a new set, `outline` when absent), `color` (a hexadecimal color, for a mark),
    `owner` (required with `trademark: true`), `guidelines` (an address), and, in a set of
    the author's own only, `colors: kept` and `terms` (Decision 18). A set's
    manifest gains nothing; the `set` of a set of the author's own is `<owner>/<name>`.
*   **Contract 2. The language.** `imports` takes `assets: <owner>/<name>` for a set of the
    author's own; `stroke` takes the word `brand` on an asset; a component takes `asset:
    <id>` from its kit's set. Every other key keeps its meaning.
*   **Contract 3. The plan.** An asset of the plan gains `style`, `color` when the appearance
    writes `brand`, `trademark` and `owner`, so the player can draw the mark and list it on
    export without the manifest; a drawing with its colors kept gives each path its `paint`,
    a hexadecimal color the renderer draws as written. The plan's version follows
    [decision record 10](../decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md).
*   **Contract 4. The folder of a story.**

    ```text
    my-story/
      document.lcl
      assets/
        acme/
          brand/
            manifest.yaml
            logo.svg
      libraries/
        acme/
          billing/
            library.lcl
            assets/            # the drawings of the kit acme/billing, Decision 16
    ```

*   **Contract 5. The diagnostics.** A set of the author's own reuses the codes of a library
    of the author's own for a folder or a file that cannot be read, with the word "set";
    `brand` on a drawing without `color`, a mark without `owner`, and a set under terms of
    its owner in the repository are new codes, each with its entry in
    [the diagnostics](../../reference/diagnostics.md) and a fixture.
*   **Contract 6. The sources, read on 2026-12-12** ([the note](../../verification/2026-12-12-the-sources-of-technology-marks.md)).
    Each row is read again at its source before the first drawing from it enters.

    | Source | Terms of the files | May enter the repository | What it gives |
    |---|---|---|---|
    | Simple Icons 16.40.0 | CC0 1.0 for the collection; 226 marks carry their own `license`, 75 of them refused by the policy and 36 to be read; marks remain their owners' trademarks | Yes, one by one, under the mark's own license (Decisions 2 and 3) | 3,477 one-color marks on a 24 grid, with brand colors and 847 links to guidelines; no Microsoft, Amazon, AWS, OpenAI or Java mark |
    | Lucide | ISC, the icons from Feather under MIT | Yes | 2,181 outlined icons, the studio's own |
    | Tabler Icons | MIT | Yes | 6,934 outlined and filled icons |
    | Phosphor | MIT | Yes, if Lucide and Tabler lack an icon | 9,072 icons in six weights |
    | Devicon | MIT, given by its curators for marks they do not own | No mark Simple Icons removed (Decision 3); otherwise not needed while Simple Icons holds it | 657 technologies, colored and plain |
    | svglogos (gilbarbara/logos) | CC0, given by its curator for marks they do not own | No: colored, and holds removed marks | 1,529 colored logos |
    | AWS Architecture Icons | Use "to create architecture diagrams"; no redistribution granted; color may not be altered | No (Decision 5); in a set of the author's own with colors kept (Decision 18) | Colored service icons, updated each quarter |
    | Google Cloud icons | No terms stated on the page | No, until terms are stated | Colored service icons |
    | Azure architecture icons | Use in diagrams and documentation only; all other rights reserved; used as they appear in Azure | No (Decision 5); in a set of the author's own with colors kept (Decision 18) | Colored service icons |
    | Excalidraw libraries | MIT, agreed by each submitter when publishing | Through the importer, library by library, except libraries of vendor icons (Decision 5) | 232 libraries of hand-drawn shapes |
    | Iconify | Each of its 289 sets under its own license, in `collections.json` | An Iconify JSON file is a source format of the importer (Decision 10), never a service the product calls | One JSON format for every set above |

*   **Contract 7. The first marks.** The marks a stage brings are those the golden
    presentations and their samples name, then those the owner lists:

    | Set | Concepts drawn | Marks, each read at its source before it enters |
    |---|---|---|
    | `messaging` | queue, topic, partition, event, stream, producer, consumer | Apache Kafka (Apache-2.0), Apache Pulsar (Apache-2.0), RabbitMQ, NATS |
    | `cloud` | object store, function, virtual machine, managed Kubernetes, load balancer, CDN, gateway, region | Google Cloud. AWS and Azure by name in text (Decision 5) |
    | `databases` | relational, document, key-value, cache, vector store | PostgreSQL, Redis |
    | `ai` | model, agent, prompt, embedding, retrieval, evaluation | Anthropic, Claude, Hugging Face. OpenAI by name in text (Decision 3) |
    | `languages` | source file, package, compiler, runtime | Python, Go, TypeScript; Rust from the Rust Foundation under CC BY 4.0 (Decision 3). Java and C# by name in text |
    | `design` | token, component, palette, typography, grid, variant | Figma, Storybook (MIT) |
    | `containers` | image, registry, node, pod | Docker, Kubernetes |

    A row names a mark found in Simple Icons 16.40.0 on 2026-12-12. Its license, its owner's
    guidelines and whether a one-color version is allowed are read again on the day it enters
    (Verification 2).

## 4. Build steps

Each stage is a branch of its own, starts with its fixture, and is merged before the next
starts. The stages are in the order an author meets them.

*   **Build step 1. A brand color and the style of a drawing.** Fixtures of a document that
    places a filled mark with `stroke: brand`, and its error without `color`; the manifest
    keys of Contract 1 in the check; `color`, `style`, `trademark` and `owner` in the plan;
    the contrast rule in the renderer; a specimen in the showroom in both themes.
*   **Build step 2. The `messaging` and `ai` sets.** The concepts drawn for the project and
    the first marks of Contract 7 from Simple Icons, each read at its source, with a
    verification note of the license reading; the reference of the asset sets and the
    showroom follow by themselves.
*   **Build step 3. The other domain sets** of Contract 7, one branch each, when a golden
    presentation or a sample names their drawings.
*   **Build step 4. The importer in Rust.** `crates/lcl-package` reads Excalidraw libraries,
    SVG files and Iconify collections with the fixtures of design 24 and new ones for SVG
    and Iconify; the Python tool calls it; the two allowlists of SVG become one.
*   **Build step 5. A set of the author's own.** Fixtures of a story with `assets/acme/brand/`,
    its bundle, its `unpack`, and each refusal; `lonely-chart assets import`; the decision
    record of Decision 9.
*   **Build step 6. The drawer imports by a drop.** The dialog of Decision 12, the section
    **This story**, and a usability check with a real Excalidraw library.
*   **Build step 7. Drawings in their own colors** (Decision 18). A fixture of a set of the
    author's own under `LicenseRef-` terms with `colors: kept`; the paint of each path in
    the plan and the renderer; the warning of `build --package`; the refusal of
    `make assets`; a specimen in the showroom drawn from a drawing made for the test, never
    from a vendor's icon.
*   **Build step 8. The list of marks on export.** Export frame and `build --html` say which
    marks a story shows and whose they are.
*   **Build step 9. Save a selection as a drawing** (Decision 13).
*   **Build step 10. The catalog.** The catalog's repository, its check and its generated
    index, then **Browse the catalog** in the drawer, with the decision record of Decisions
    14 and 15. It waits until a second author has a set to share.
*   **Build step 11. The first kit,** `lonely-chart/messaging`, when Payment Lifecycle needs
    a topic with partitions, with the decision record of Decision 16.

## 5. Verifications

*   **Verification 1.** Every mark of the official sets, drawn by the player in the light and
    the dark theme in its color and in its brand color, with the contrast of each brand
    color against both backgrounds computed and the fallback seen.
*   **Verification 2.** The license and the trademark of every mark read at its source on
    the day it enters, recorded in a note.
*   **Verification 3.** An Excalidraw library from its public catalog and a folder of SVG
    files imported into a story in the studio, placed, bundled, unpacked on a clean folder
    and played offline.
*   **Verification 4.** The size the compiler's WebAssembly module gains for each official
    set, against the budget, which decides when a set stops being compiled in (Question 1).
*   **Verification 5.** A drawing with its colors kept, drawn in the light and the dark
    theme, its colors unchanged in the SVG, PNG and PDF of Export frame.
*   **Verification 6.** A hostile set of the author's own in a bundle: every refusal of
    design 24 and of decision record 27 holds.

## 6. Open questions

*   **Question 1.** When the official marks pass a budget of the WebAssembly module, say
    200 KB, do the domain sets stay compiled in, or move to bundles the command line carries
    and the compiler reads through its package? Answered by Verification 4 on 2026-12-12:
    they stay compiled in while the module grows by less than about 200 KB in gzip. The
    1,430 icons of Tabler add 122 KB
    ([decision record 40](../decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md),
    [the note](../../verification/2026-12-12-technology-icons.md)).
*   **Question 2.** Should an official set hold a drawing in several colors, for a logo whose
    meaning is its colors? Decision 18 builds the drawing of the plan with a paint for each
    path, for sets of the author's own. Recommended: not in the official sets before a golden
    presentation needs one, because a colored mark holds no contrast rule in the dark theme.
*   **Question 3.** Is the catalog of Decision 14 a repository of the project, or should the
    sets of the author's own be offered to the catalog of Excalidraw too, in its format?
    Answered by the owner when Build step 10 starts.
*   **Question 4.** Does a set of the author's own under its owner's terms (Decision 18) need
    a warning in the studio before it is bundled? Recommended: yes, on `build --package`.

## 7. What the build changed

*   **Build steps 1 and 2** are built on 2026-12-12 for the `messaging` set, with seven
    concepts drawn for the project and one mark. Reading the owners' files and rules changed
    the way a mark is drawn, which
    [decision record 38](../decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)
    settles ([the note](../../verification/2026-12-12-product-marks.md)):
    *   **Decision 6 and Decision 7 are replaced.** A mark is drawn in its owner's `color`,
        never the theme's, so there is no word `brand`. Where that color has less than 3:1
        against what is behind it, the mark stands on a plate of the theme's text or canvas
        color, inside its box. `stroke` and `stroke-width` on a mark are the error
        `LCL-R061`, where Contract 5 planned an error for `brand` on a drawing without a
        color.
    *   **A mark is its owner's published logo.** The ASF asks for "the unmodified ASF product
        logo" and publishes Kafka's logo only with its word. So `kafka` is the whole logo,
        written as SVG from the ASF's `kafka.pdf` with nothing changed, not the symbol of
        Simple Icons that Contract 6 named. Simple Icons stays a source for a mark whose owner
        publishes a symbol alone.
    *   **Fewer marks than Contract 7 lists.** Apache Pulsar is left out: its official logo
        has two colors, and an official set draws one (Question 2). RabbitMQ is left out:
        Broadcom keeps its logo "solely for use by Broadcom". NATS is left out until its owner
        is read. The set's README says how a story shows each one by name.
    *   **The manifest and the plan.** The manifest gains `owner`, `color` and `guidelines`,
        but not `style`. A mark is known by `trademark: true`, and the renderer fills or
        strokes each path as its file does. The plan's asset gains `mark`, with `owner`,
        `color` and `guidelines`, where Contract 3 planned `style`, `color`, `trademark` and
        `owner`.
    *   **The spotlight** rings a mark in its color instead of recoloring it.
    *   **The sets' tools.** The compiler's reader of SVG paths now reads the flags of an arc
        written without a separator, such as `a.956.956 0 01-.962-.962`, which drawings
        from outside use. The fixtures of the language take numbers of three digits, from
        100.
    *   **The showroom** draws a concept through a mask of the theme's text color. Before,
        every drawing of the section Assets showed black in the dark theme.
*   **The technology icons** are built on 2026-12-12, after the owner asked for at least a
    thousand icons with care for their licenses
    ([the brief](../../project/briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md)).
    They change the plan of the domain sets, which
    [decision record 40](../decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)
    settles ([the note](../../verification/2026-12-12-technology-icons.md)):
    *   **One set of icons, not a set of concepts for each domain.** `lonely-chart/icons`
        holds 1,430 outline icons of Tabler Icons under MIT, in its technology categories:
        servers, devices, databases, code, version control, charts, systems and the files of
        a type. A domain set of Contract 7 adds only the concepts Tabler does not draw, as
        `messaging` does.
    *   **Marks of products do not come from Simple Icons by default.** Only 116 of its 3,477
        logos carry a license the project allows. A product without one is shown by a badge
        with its name and color, the next step of the brief, not by a mark.
    *   **The license text travels.** A set under MIT or Apache 2.0 carries its `LICENSE`,
        which `make assets` requires, and the offline file, the studio's worker and the
        showroom carry it with their notices. That is the license text of Build step 8; the
        trademark notice in a story's credits and on export is not built.
    *   **The compiler** writes its list of sets from the folders with a build script,
        compiles the manifests without `sha256`, `source` and `author`, and reads a set the
        first time a document asks for it.
    *   **The drawer** finds an asset by its title or identifier before its tags, so a search
        among 1,466 drawings shows the drawing it names first.
*   **The name badges** are built on 2026-12-12, the second step of the brief. They change
    Decisions 3 and 5, which named a product without a mark "in text", and
    [decision record 41](../decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)
    settles them ([the note](../../verification/2026-12-12-name-badges.md)):
    *   **A product without a licensed logo is named by a badge.** `lonely-chart/badges`
        holds 3,537 badges, each a product's name, bold, in the theme's typeface, on its
        brand color, with the name in white or black, whichever reads on it. The names and
        colors of 3,477 come from the data of Simple Icons 16.40.0, under CC0; no drawing of
        Simple Icons is read.
    *   **The products Simple Icons removed are named without a color.** AWS and its
        services, Azure, Microsoft, Java, C#, OpenAI, Oracle and 17 others, 60 in all, have
        badges drawn in the theme's colors. Decision 3 still holds for their logos and
        colors.
    *   **A set of a new kind.** A manifest gains `kind: badges`, whose entries have no file;
        the plan's asset gains `badge`, with `name` and `color`, and a drawing with a frame
        and no paths. `stroke` and `stroke-width` on a badge are the error `LCL-R062`.
    *   **The drawer** shows the first 60 drawings of a set of more than 200 until a word is
        typed, and the badges as wrapping pills at the size of its text.
    *   **The budget** of Question 1 has 24 KB in gzip left after the badges.
*   **Not built:**
    *   the `ai` set and the other domain sets of Contract 7, for the concepts the icons do
        not draw;
    *   Build steps 4 to 11, and Build step 3 beyond the icons;
    *   the trademark notice in a story's credits and on export (Build step 8). The
        reviewer of decision record 38 found that the ASF policy and section 4 of the Apache
        License ask for it. Until Build step 8 is built, the set's README carries it.
