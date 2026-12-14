---
title: "0048: Explore captures the running application with a headless Chromium in the sandbox"
type: decision
area: architecture
number: 48
status: accepted
date: 2026-12-13
---

# 0048: Explore captures the running application with a headless Chromium in the sandbox

Status: accepted on 2026-12-13 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
an independent review by experts in browser automation, application security and the
project's architecture. The owner may reverse it. It extends
[decision record 32](0032-a-story-cites-its-evidence-in-the-document.md) with a fifth kind
of evidence and a fifth class, and
[decision record 36](0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)
with a second program in its sandbox.

**Context.** Build step 6 of [design 26](../designs/26-from-a-repository-to-a-story.md)
asks `explore` to run the application and see it: which page a person opens, which element
they click, and which operations of the interface that click sends. Its tests already run in
the sandbox of decision record 36, and a test that passes makes a record `test-backed`. No
record could say "a browser saw this", and nothing of the application's screens reached a
story. The sample's checkout page (`examples/repositories/payment-platform`, `src/page.ts`)
names its controls with `data-test` attributes, as many applications do for their tests.

**Problem.** Which browser runs, how lonely-chart talks to it, where it runs, what it
records, and how a picture reaches the person who plays the story, when the application's
code is untrusted and a browser is a large program that runs it.

**Decision.**

1.  **One browser: the headless shell of Chrome for Testing**, version 120 or newer, found
    by `--browser`, then the variable `LONELY_CHART_BROWSER`, then the newest one Puppeteer
    or Playwright installed in their caches. lonely-chart does not download it and does
    not search `PATH`: the person installs it with
    `npx @puppeteer/browsers install chrome-headless-shell@stable`. A browser that does not
    name itself `HeadlessChrome/<version>` is refused, so the person's own Google Chrome,
    with its profile and its crash reporter in the home folder, is never driven.
2.  **The browser runs in the same sandbox as the application.** Seatbelt on macOS and
    bubblewrap on Linux, as for the tests, with the probe of decision record 36 run first
    under the capture's own profile. The sandbox lets the code reach one port of
    `localhost`, the application's, and on macOS also the one Mach service Chromium needs
    to start its processes (`org.chromium.Chromium.MachPortRendezvousServer`). On Linux
    the browser's folder is bound read-only at `/opt/lonely-chart/browser`, so a browser
    installed in the home folder does not make the home folder appear inside. Chromium's
    own sandbox is turned off (`--no-sandbox`), since it cannot nest inside the sandbox of
    the operating system, which is the boundary that is checked.
3.  **The Chrome DevTools Protocol over a pipe, through a launcher.** The browser talks on
    the file descriptors 3 and 4 (`--remote-debugging-pipe`), not on a port, so no other
    program of the machine can drive it. A launcher in JavaScript, run by the same Node.js,
    starts the application and the browser and passes the messages between its standard
    streams and the pipe, so the command line keeps the rule that its Rust has no `unsafe`.
    lonely-chart treats each message as untrusted: one is at most 32 MiB, a run at most
    512 MiB, a page loads in at most 10 seconds and the browser starts in at most 15.
4.  **The browser reaches only the application.** Every request of another origin is
    failed before it leaves (the `Fetch` domain), and counted in the report.
5.  **What is captured.** Each page given with `--page`, `/` by default, at 1280 by 800
    pixels of the page and 2 pixels of the picture to one, the whole page up to 8,000 pixels
    high. On each page, each button and link with a `data-test` name of letters, digits,
    `-` and `_` is clicked once, on a fresh load, and the requests it sends to the
    application, after 500 milliseconds of quiet, are matched to the operations of the
    interface, literal segments before parameters. Only an element whose click sent an
    operation, and whose name appears in one source file that is not a test, becomes a
    record. The picture keeps only the pixels of the PNG (the chunks `IHDR`, `PLTE`,
    `IDAT` and `IEND`).
6.  **The record.** The kind `capture` holds `image`, `route`, and optionally `selector`,
    `region` (`x, y, width, height` in the picture's pixels) and `requests` (operations in
    the order they were sent). Only a capture takes the class `observed`; it also takes
    `inferred` and `unverified`. An entity that one of the operations names cites the
    record, and an entity of the page's route cites a record of the page alone. The note
    names the browser and its version. A new capture replaces every capture record of the
    layer, in one transaction, and removes the pictures no record names.
7.  **Paths in a generated layer are relative to the story's folder**, the parent of
    `generated/`, so a picture is `generated/captures/root.png` both in the layer and in the
    author's document that reads it. The compiler checks that the picture is in the folder
    (`LCL-R003`, `LCL-R004`), and a bundle packs it.
8.  **The page carries the pictures, the player shows them.** `build --html` and `serve`
    put each picture the captures name in the page as a `data:image/png` address, in a map
    from its path, read without following a link, refused when it is not a PNG or is larger
    than 6 MiB. The evidence panel shows it cropped around the element, outlined, with a
    description as its alternative text. The policy of the offline file allows `img-src
    data:`; it still allows no network.
9.  **No scan reads a picture.** The report says to look at each picture before sharing
    the story, since a page can show a secret.

**Alternatives.**

*   *Playwright or Puppeteer as a library.* Each would add Node.js packages to the command
    line and run them outside the sandbox. The protocol over a pipe needs a few hundred lines
    and no dependency.
*   *A port for the protocol* (`--remote-debugging-port`). Any program of the machine
    could connect to it while the capture runs.
*   *The person's Google Chrome.* It keeps a profile lock and a crash reporter in the home
    folder, which the sandbox refuses, and it is the browser where the person is signed in.
*   *The browser outside the sandbox, the application inside.* The browser runs the
    application's scripts, so it must be confined as the application is.
*   *Firefox or WebKit.* Each has its own protocol; one browser is enough for the golden
    presentations, and a second can be added behind the same request.
*   *A crate to decode PNG.* Filtering the chunks needs neither decoding nor a dependency.
*   *The picture as a file beside the offline page.* The offline file is one file that
    plays and edits with nothing beside it
    ([decision record 37](0037-an-offline-file-carries-its-source-and-the-compiler.md)), and
    a bundle already carries the picture beside the document.

**Consequences.**

*   A claim can be `observed`, the strongest class, and a person sees the picture of what
    was observed beside the claim.
*   `explore --capture` needs Node.js, the sandbox and the headless shell. Without the
    browser it says how to install it and runs nothing. It was measured on macOS and on
    Ubuntu 24.04 ([the note](../../verification/2026-12-13-the-capture-of-the-checkout-page.md)),
    and continuous integration runs it on Linux and fails rather than skip.
*   On macOS the sandbox now narrows the network of a capture to one port; the tests keep
    `localhost` as before.
*   An element without a `data-test` name is not clicked, and a page reached only by a
    click, a form or a sign-in is not captured. Those wait for a golden presentation that
    needs them.
*   A picture enlarges the offline file by its size and a third.
