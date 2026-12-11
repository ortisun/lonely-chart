---
title: "The offline file plays without a network: size, requests and the security policy"
type: record
area: verification
date: 2026-12-11
---

# The offline file plays without a network: size, requests and the security policy

**Date:** 2026-12-11.

**What was run:** `lonely-chart build --html examples/golden/osi-model`, `pnpm offline` and
`pnpm offline:check`, the tests of the command line and of the player, and the file written
in Chrome, on the branch `feature/offline-package`, cut from `develop` at `dc9d163`.

**On what:** the OSI Model (`examples/golden/osi-model`); Chrome 158.0.8127.108 on the
owner's laptop (macOS on Apple silicon), headless for the file opened from the disk and
visible for the file served by a bare static server.

**The result: the offline file of the OSI Model is 66,661 bytes, 13,496 with gzip. Opened
from the disk it shows the story and its six scenes; served alone it makes one request, for
itself, plays to the end of its last scene, and refuses a request made from inside the page.
Seeking through every scene with motion and with reduced motion raised no violation of its
security policy.**

**What it does not cover:** Firefox, Safari and phones; a plan whose text holds `<` in a
browser (the tests of the command line check the escaped bytes, not a browser); a screen
reader; a document of more than one story or of hundreds of nodes. The time to open the file
was not measured.

## The figures

**The size,** compressed with `gzip -9`:

| File | Bytes | Compressed |
|---|---|---|
| The template, `apps/cli/assets/offline-player.html` | 29,338 | 10,746 |
| The plan of the OSI Model, `document.plan.json` | 37,331 | |
| The offline file of the OSI Model, `document.html` | 66,661 | 13,496 |

The offline file is the template plus the plan and the title, less the two markers. The plan
of the OSI Model holds no `<`, so escaping added nothing to it.

**Opened from the disk.** Headless Chrome opened `file://…/document.html` with
`--dump-dom` after 3 seconds of virtual time. The page it gave holds the heading "The OSI
model, and what TCP/IP implements" and six buttons of scenes, and Chrome reported no error of
the content security policy. The Chrome extension that drives the visible browser cannot
open a `file://` address, so the visible run used a server.

**Served alone.** `python3 -m http.server` served a folder that held only `document.html`,
on `127.0.0.1:5174`. In the visible tab:

| What was done | What was seen |
|---|---|
| Load the page | One request, `document.html`, 200 |
| Space, then 8 seconds | Scene 3 of 6, "Down the sender", the message moving down the sender's layers |
| 16 more seconds | Scene 6 of 6 at 5.2 of 5.2 seconds, the last frame of "What TCP/IP implements" |
| `fetch('/document.html')` from the page | Refused: "Failed to fetch", for a file the server has |
| An image from the same server | Refused |
| `seek` every 100 ms of each of the six scenes, then every 250 ms with reduced motion | No `securitypolicyviolation` event |
| `fetch('/x')` after that | One event, `connect-src`, which shows the listener heard the policy |

The list of requests also showed one `data:` entry for each screenshot taken. They are not
the page's: the template holds no `data:` address, the policy allows no image at all, and no
violation was raised for them.

**The tests.** `cargo test -p lonely-chart` runs 5 tests of `apps/cli/src/offline.rs` (each
marker once in the template, the title escaped, a plan whose text holds `</script>` and `<!--`
kept inside its element, a policy that allows no request) and 3 tests of the command line
for `--html` (the file written beside the plan and the same bytes on a second build; no file
without the option or for a document with an error; no writing through a symbolic link).
`pnpm test` runs 6 tests of `packages/player/test/offline.test.ts`, among them the page of
the player starting from an embedded plan in jsdom with a `fetch` that fails, and the message
for an embedded plan that is not JSON.

**The template is the player of the branch.** `pnpm offline:check` rebuilt the player three
times and found the committed template equal each time.

## How it was done

The template was generated with `pnpm offline`, which builds the player with Vite 8.4.2 in
memory, checks that it gives one script and one style sheet, hashes each with SHA-256 for the
policy, and writes the page. The command line was then built and run on the OSI Model. In
the visible tab, the player was driven through the keyboard and through
`window.lonelyChart`, and violations were collected with a listener of
`securitypolicyviolation` on the document.

A first template allowed images from `data:` addresses. The list of requests showed `data:`
entries, and the template was rebuilt without that permission to find their source; they
remained, one per screenshot, with no violation, and the permission stayed out.

## What follows

*   The command is described in [the commands](../reference/commands.md#build) and in
    [Share a story as one file](../guide/player/share-a-story-as-one-file.md).
*   [Decision record 11](../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md)
    waits for the owner.
*   Firefox, Safari and a phone are still to be tried with the same file.
