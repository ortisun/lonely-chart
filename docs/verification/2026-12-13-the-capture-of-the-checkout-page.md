---
title: "The capture of the checkout page"
type: record
area: verification
number: 7
date: 2026-12-13
---

# The capture of the checkout page

**Date:** 2026-12-13.

**What was run:** `lonely-chart explore --capture` on the sample payment platform
(`examples/repositories/payment-platform`, revision `076d833`), through the test
`a_click_on_pay_is_seen_sending_the_three_operations_of_a_payment`
(`crates/lcl-discover/tests/capture.rs`) and the test of the command line
`explore_capture_writes_a_picture_and_records_the_story_plays_and_packs`
(`apps/cli/tests/cli.rs`), on the branch `feature/capture-evidence` cut from `develop` at
`088c7dca`. On Linux both ran with `LONELY_CHART_SANDBOX_REQUIRED=1` and
`LONELY_CHART_CAPTURE_REQUIRED=1`, so a missing sandbox or browser fails rather than skips.

**On what:**

*   macOS 26 on an Apple M3 Max, Node.js 26, Seatbelt, and the headless shell of Chrome for
    Testing 157.0.8103.50 that `npx @puppeteer/browsers install chrome-headless-shell@stable`
    installed.
*   Ubuntu 24.04 for arm64 in a container with `--privileged`, in a virtual machine of
    Colima (4 processors, 6 GiB), Node.js 26.0.0, bubblewrap from Ubuntu, and the headless
    shell that `npx playwright install --with-deps chromium-headless-shell` installed
    (`chromium_headless_shell-1259`).

**The result: on both systems the browser, inside the sandbox, saw a click on
`[data-test="pay"]` send `POST /payments`, `POST /payments/{id}/authorize` and
`POST /payments/{id}/capture`, in that order, and the capture wrote one record of kind
`capture`, class `observed`, cited by `createPayment`, `authorizePayment` and
`capturePayment`, with a picture of 2,560 by 1,600 pixels. A second capture wrote the same
layer. The capture test took 4.5 seconds on macOS and 6.5 seconds on Linux, the start of
the application and of the browser included.**

**What it does not cover:** a page larger than the window (the checkout page fits in it);
an application that is not started by `node <file>`; a browser other than the headless
shell; Windows, where `explore` does not run; a laptop slower than this one.

## The figures

| What | macOS | Linux |
|---|---|---|
| The capture test, whole | 4.48 s | 6.48 s |
| The tests of `explore` in the command line (two) | 4.02 s | 3.30 s |
| The picture | 2,560 × 1,600 pixels, 43,516 bytes | 2,560 × 1,600 pixels |
| The region of the button Pay | `864, 859, 832, 81` | the same in the test |
| A screenshot alone, in the first spike | 0.24 s | not measured |

The region was checked by eye on the macOS picture: its rectangle lies on the blue button
Pay, below the field of the card token.

## What the runs found

*   **Seatbelt needs one Mach service for Chromium.** The first run on macOS under the profile
    of the tests stopped at the start of the browser: Chromium registers and looks up a
    service whose name starts with `org.chromium.Chromium.MachPortRendezvousServer` to start
    its processes. The capture's profile allows that prefix alone, for both
    `mach-register` and `mach-lookup`.
*   **Google Chrome cannot run in the sandbox.** Its crash reporter writes under
    `~/Library/Application Support` and its profile takes a lock there; both are refused.
    The capture accepts only a browser that names itself `HeadlessChrome/`.
*   **A browser in the home folder broke the probe on Linux.** The first run on Ubuntu
    bound the browser's folder, `/root/.cache/ms-playwright/...`, at its own path, which made
    the home folder appear inside the sandbox; the probe read it, and the capture refused
    to run, as decision record 36 asks. The folder is now bound at
    `/opt/lonely-chart/browser`, and the second run passed.
*   **A name the tests use is not a place of the page.** The first capture wrote no record:
    `pay` appeared in `src/page.ts` and in `test/http.test.ts`, so the element had two
    holders. Files of tests are now left out of the search.

## Records

[Decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)
holds the choices these runs check.
