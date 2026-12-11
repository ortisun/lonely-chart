---
title: "A plan dropped on the page: the OSI Model plays from a dropped file, and a wrong file is named"
type: record
area: verification
date: 2026-12-11
---

# A plan dropped on the page: the OSI Model plays from a dropped file, and a wrong file is named

**Date:** 2026-12-11.

**What was run:** the tests of `packages/player`, `pnpm offline`, and the page of
`pnpm player` in Chrome, on the branch `feature/drop-a-plan`, cut from `develop` at `016fde5`.

**On what:** the plan of the OSI Model; the owner's laptop, an Apple M3 Max, with the system
in a dark appearance; Chrome 158.

**The result: on the empty page, a drag of the plan showed the invitation over the whole
page, and the drop played the OSI Model with its title, the address unchanged. A file named
`document.lcl` gave "The file document.lcl is not a plan." with **Open a plan**. The
invitation reads in both themes. The offline file grows by 736 bytes with gzip.**

**What it does not cover:** a drag from the file manager by a person. The browser's own
`DragEvent` was sent with a real `DataTransfer` holding the file, because the automation
cannot drag from outside the browser; the page cannot tell the two apart, but the moment the
browser gives the files is not observed. Not covered either: Firefox and Safari, a drop on a
phone, and a folder dropped from the file manager.

## In Chrome

The page was opened at `http://127.0.0.1:5173/` with no `?plan=`. The plan was fetched from
the development server, wrapped in a `File` named `document.plan.json` and added to a
`DataTransfer`, then sent as `dragenter` on the heading and `drop` on the body:

| Event | Accepted (`defaultPrevented`) | Invitation | Page afterwards |
|---|---|---|---|
| `dragenter`, 37,353 bytes of plan | yes | shown | the empty state, dimmed behind it |
| `drop` of the same file | yes | hidden | "The OSI model, and what TCP/IP implements · lonely-chart", "Seven layers", scene 1 of 6; the address still `/` |
| `drop` of `document.lcl` | yes | hidden | "This plan cannot be played", the sentence of the file, "Open another plan, or drop one on this page." and **Open a plan** |

On the screenshots the frame is a dashed line of `color.focus`, `#82aaf5` on the dark canvas
and `#1d5bd1` on the light one, whose contrast is 7.63:1 and 5.59:1
([the dark theme](2026-12-11-the-dark-theme.md)). The words "Drop the plan to play it" are in
`color.text.default` over the canvas at 90% opacity, so the page behind them is dimmed and
does not compete. The light theme was seen by setting the page's light tokens through the
development server's own `theme.ts`, since the system stayed dark.

## Two faults the first version had

*   **The message showed backticks.** The first sentence was written as
    "`` `document.lcl` is not a plan``", and the page writes its messages as plain text, so
    the backticks showed. It now reads "The file document.lcl is not a plan."
*   **A message left the story's listeners alive.** A dropped file that could not be played
    replaced the page without disposing the player, so its keys would still have acted on
    elements no longer shown. The page now disposes the player before any message, and a test
    checks it.

A third was found while writing the concept page: a plan dropped while `?plan=` still loads
would have been replaced when the load ended. Each request now takes a number, and a slower
one gives way to a later one. The test of it fails without that rule, with "The slow plan"
in the title, and passes with it.

## The size

Measured with `gzip -c`:

| File | Before | After | With gzip, before | With gzip, after |
|---|---|---|---|---|
| `apps/cli/assets/offline-player.html` | 36,825 bytes | 38,872 bytes | 12,771 bytes | 13,507 bytes |

The offline file never takes a drop, but the module is in its script, since the page decides
at start which source it has.

## The tests

`pnpm test` passed with 77 tests, 8 more than before, all in `packages/player/test/drop.test.ts`:
choosing the plan among dropped files and the three refusals; accepting a drag of files and
not one of text; the invitation kept across inner elements and hidden on leaving and on
dropping; the OSI Model played from a drop on the empty page; a wrong file and a file that is
not JSON named, with **Open a plan**; the story stopped when a dropped file cannot be played;
and a plan dropped while the address loads kept when the load ends.
