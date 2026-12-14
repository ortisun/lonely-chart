---
title: "Accept in the studio, from a proposal of an agent to the document"
type: record
area: verification
date: 2026-12-14
---

# Accept in the studio, from a proposal of an agent to the document

**Date:** 2026-12-14.

**What was run:** the binary of the branch `feature/studio-accept`, built for debugging.
`lonely-chart mcp --root .` wrote one proposal through the tool `propose`. Then
`lonely-chart serve osi` served the folder, and a script of the Chrome DevTools Protocol
drove the studio in the headless shell of Chrome for Testing 157.0.8103.50, at 1440 by 900
pixels, once in the light theme and once in the dark one. The script opened the document,
pressed **Review**, then **Accept**, then **Close**, then **Code**, and pictured each step.
The address `/<secret>/api/proposals/<path>` was also called with `curl`.

**On what:** a copy of `examples/golden/osi-model` in a scratch folder, put back to the
golden text before each run. The proposal set the title of the entity `transport` to
"Transport, end to end", with the summary "Say that the transport layer carries data from
one end to the other.", and was written as `proposals/document-7bfd0b32d06d.json`. The
machine was an Apple M3 Max with macOS 26.7.3 and Rust 1.98.0.

**The result: in both themes the banner named the proposal, the dialog showed its
difference, and Accept wrote the document. The dialog then said "Applied the proposal to
document.lcl.xml. Checked 1 file: no problems.", the banner went, the save state stayed
"Saved", and the code region held the accepted text. Accepting the same proposal again
answered `409`, and a request from another origin `403`.**

**What it does not cover:** a proposal whose document changed, a renamed proposal and a
proposal reached by a link were refused in the tests of `apps/cli/src/review.rs`, not in the
browser. Accept while an edit is not saved was checked in `apps/studio/test/proposals.test.tsx`,
not in the browser. The proposal was written by the tool, not by an agent's client. No reader
of the screen was used; the words said to one were read from the page.

## The figures

| Step | What the page showed or `serve` answered |
|---|---|
| The document opened | The banner, tone info: "An agent proposes a change to this document." and **Review** |
| **Review** | "Proposals of an agent", the summary, "1 operation, in `proposals/document-7bfd0b32d06d.json`", the hunk `@@ -22,7 +22,7 @@` with the line of `transport` removed and added, **Accept** and **Close** |
| **Accept** | "Applied the proposal to `document.lcl.xml`. Checked 1 file: no problems." and "No proposal waits for this document." |
| **Close**, 3 seconds after | No banner; "Saved"; the file holds `title="Transport, end to end"` once |
| **Code** | The code region holds `title="Transport, end to end"`: the studio took the file's new text and wrote nothing over it |
| `GET` with `curl` | `200`, one proposal, `"state":"ready"`, with its difference |
| `POST` `{"name": "document-7bfd0b32d06d.json"}` | `200`, `{"digest":"3aca-cc4c2aa38196799d","document":"document.lcl.xml","message":"Applied …"}` |
| The same `POST` again | `409`, "`document.lcl.xml` changed since the proposal was written, …" |
| `POST` with `Origin: http://evil.example` | `403`, "A write must come from a page of this server, and its Origin says it does not." |
| `GET` after | `"state":"applied"` |

## What the session found

The first pictures showed two faults:

*   **The floating tools of the canvas stood over the dialog.** The veil of a dialog,
    `.ds-overlay`, had no layer, and the tools stand at layer 2. Every dialog of the studio,
    the dialog Problems included, had the same fault. The veil now stands at layer 10, and
    `apps/studio/test/layers.test.ts` fails when a layer of the studio reaches it.
*   **The line the proposal changed was cut at the dialog's edge.** The difference scrolled
    sideways, so "Transport, end" showed and "to end" did not. The lines now wrap.

Both are corrected on the branch, and the pictures of the guide come from the run after the
corrections.

## How it was done

The script waited 6 seconds for the page, read the banner's text, pressed the buttons by
their names, waited 1.2 to 3 seconds after each, and read the text of the dialog, of the
live region and of `.cm-content`. After each run the scratch copy was put back to the golden
text, which the proposal still matched.

## What follows

[Work with an agent](../guide/repository/work-with-an-agent.md#in-the-studio) shows these
pictures, and [the studio](../reference/studio.md#the-proposals-of-an-agent) describes each
part.
