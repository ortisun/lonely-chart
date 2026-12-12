---
title: "Design 25: The diagram gallery"
type: design
area: architecture
number: 25
status: built
date: 2026-12-12
summary: "One small, correct reference for each notation the compiler reads, in libraries/diagrams/: a document, its native file, and a fidelity report a test compares, shown in the showroom and copied by authors."
---

# Design 25: The diagram gallery

*   **Status:** Drafted and built on 2026-12-12, in Build steps 1 to 4.
*   **What works:** `libraries/diagrams/` holds three references, `flowchart`, `sequence` and
    `block-diagram`. Each compiles in its folder with no diagnostic, gives the fidelity
    report written beside it, which `crates/lcl/tests/gallery.rs` compares, and plays in the
    showroom's section Diagram gallery. An author copies a folder to start a story.
*   **Owner's request:** milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out):
    "The diagram gallery has its first references", and the plan of
    [the monorepo](../monorepo.md#the-diagram-gallery): "one small, correct reference for
    each notation the product supports: the LCL file, the native source when there is one,
    and the expected fidelity report". Decided by an agent under
    [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md);
    every choice below is cheap to reverse, since the gallery is content and a test, so no
    decision record was written.
*   **The page for a user:** [Start from a reference of the diagram gallery](../../guide/libraries/start-from-a-diagram-reference.md).

## 1. Goals

*   **A starting point for each notation.** An author who wants a sequence diagram copies a
    story that already plays, rather than reading the grammar first (learning by example,
    the minimalism of [the documentation standard](../../contributing/documentation-standard.md)).
*   **A conformance suite.** A reader that maps a notation differently, by a change of its
    code, fails a test that names the part that moved.
*   **Only what is built.** A notation enters with its reader, never as a promise.

Not a goal: a command or a control that copies a reference, which waits for the studio to
create documents; a reference of a notation that has no reader yet.

## 2. Decisions

*   **Decision 1. Three references, for the three notations the compiler reads.** A Mermaid
    flowchart, a Mermaid sequence diagram, and a canvas of LCL laid out by the compiler,
    which is the product's own notation for a block diagram. C4 diagrams, state machines and
    BPMN, which the monorepo page names as first notations, enter with their readers, when a
    golden presentation needs them
    ([decision record 7](../decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)).
*   **Decision 2. Each reference uses every construct its reader draws.** The flowchart has
    every shape and line, the sequence every tip, a call to oneself, a note, `autonumber`
    and `#n` addresses; so the suite covers the reader, and an author sees each construct
    once. Each stays small: at most nine nodes, thirteen messages or eight boxes, so it fits
    a 16:9 frame at a size that reads, and each scene shows at most seven new things.
*   **Decision 3. A reference gives no diagnostic at all.** Not a warning, not an info: a
    reference is what correct looks like. What a reader drops or refuses is shown by the
    fixtures of the language (82 to 91), not by the gallery.
*   **Decision 4. The fidelity report is the plan's appearances, without positions.** For
    each appearance, what it draws and the part of the file it maps (kind, address,
    backdrop, shape, text, line, head), or for a laid-out canvas whether it became a box or
    a connector. Positions and routes are left out, so the report changes only when the
    mapping does; automatic layout has its own tests. The report is written by the test
    itself with `LONELY_CHART_WRITE_GALLERY=1`, so it is never written by hand, and a change
    is read in the difference.
*   **Decision 5. The folder is what an author copies.** `document.lcl`, `diagrams/`, and the
    two files that describe the reference, `fidelity.json` and `README.md`. A test refuses a
    file of `diagrams/` that no view reads.
*   **Decision 6. The showroom shows each reference,** compiled from the folder by the same
    plugin and with the same refusal of links as the golden presentations, in a section of
    its own, so the rule that the showroom follows every change holds for the gallery.
*   **Decision 7. `make check` covers it with what exists:** `validate libraries` and
    `fmt --check libraries` already walk the folder, and the test runs with the compiler's.

## 3. Contracts

*   **Contract 1. The folder.** `libraries/diagrams/<notation>/` with the files of
    [the reference page](../../reference/diagram-gallery.md#the-files-of-a-reference).
*   **Contract 2. The report.** The keys of
    [the fidelity report](../../reference/diagram-gallery.md#the-fidelity-report).
*   **Contract 3. The showroom.** `diagramDocuments` of `packages/player/src/golden-stories.ts`
    and `DIAGRAMS` of the module `virtual:golden-stories`.

## 4. Build steps

*   **Build step 1.** The three references, played in Chrome until each reads at the size of
    the player. Built.
*   **Build step 2.** The test, its reports, and the test that the reference page lists every
    appearance. Built.
*   **Build step 3.** The showroom's section and the test of its documents. Built.
*   **Build step 4.** The guide, the reference page, this design and the sweeps. Built.

## 5. Verifications

*   **Verification 1.** `cargo test -p lcl --test gallery`: no diagnostic, the reports, the
    files of each folder, and the reference page.
*   **Verification 2.** `pnpm --filter @lonely-chart/player test`: the gallery's documents,
    with a link refused and a linked folder skipped.
*   **Verification 3.** The three references played to their last scene in the showroom
    ([the note](../../verification/2026-12-12-the-diagram-gallery.md)).

## 6. Open questions

*   **Question 1.** A command or a control that starts a story from a reference, when the
    studio creates documents.
*   **Question 2.** The references of C4, state machines and BPMN, with their readers.

## 7. What the build changed

*   Writing the sequence reference showed that `LCL-R040` offered the reverse of an ambiguous
    pair as its fix when the file had one link the other way round, such as
    `issuer>processor` for `processor>issuer`, which has two. The message now lists the
    links of the pair and offers no fix, and fixture 90 holds the case.
*   The flowchart was first laid out from the top down, in seven layers, and its text was too
    small in a 16:9 frame; it reads at five layers from left to right.
