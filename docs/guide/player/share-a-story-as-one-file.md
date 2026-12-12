---
title: "Share a story as one file"
type: guide
area: player
date: 2026-12-11
summary: "Write the offline file of a story with build --html, open it in a browser with no server and no network, and send it to someone."
---

# Share a story as one file

The offline file is one HTML page that holds the player and the plan of a story. A viewer
opens it in a browser, from a mail or a folder, with no server, no network and no copy of the
repository. This page writes the offline file of the OSI Model, opens it, and says what the
file can and cannot do.

## What it does

`lonely-chart build --html` writes the plan of a document as `build` always does, then a
second file beside it, `<name>.html`. That page is the player of the version of lonely-chart
that wrote it, with the plan inside it. It plays the same story as the player of
[Play a story](play-a-story.md), with the same controls and keys.

```mermaid
flowchart LR
    doc["document.lcl"] -- "lonely-chart build --html" --> plan["document.plan.json"]
    doc -- "lonely-chart build --html" --> page["document.html<br/>(player + plan)"]
    page -- "sent by mail, a chat or a folder" --> browser["a browser<br/>(no server, no network)"]
```

The diagram shows the two files the command writes and where the second one goes: the page
needs nothing beside it.

## Write the offline file

From the root of the repository, or with the binary `lonely-chart` anywhere:

```bash
cargo run -q -p lonely-chart -- build --html examples/golden/osi-model
```

```text
Wrote `examples/golden/osi-model/document.plan.json`.
Wrote `examples/golden/osi-model/document.html`.
Checked 1 file: no problems. Built 1 plan.
```

A path to a folder writes one offline file for each document under it. Building again gives
the same bytes. The file of the OSI Model is 66,661 bytes, 13,496 compressed
([the note](../../verification/2026-12-11-the-offline-file-plays-without-a-network.md)).

## Open it

Open `document.html` in a browser: double-click it, or drag it onto a window. The page shows
the story at its first scene, paused, with its scenes listed on the right. Press **Play** or
Space. The controls, the keys, the outline and **Reduce motion** are those of
[Play a story](play-a-story.md#follow-the-story).

The page does not offer **Open a plan**: it plays the plan it holds and no other.

## Send it

Send the file as it is: by mail, in a chat, on a shared drive. The person who receives it
needs only a browser. The file holds the document's text as it appears in the story, its
titles, labels and notes, so send it only where that text may go. A story that cites
[evidence](../language/cite-evidence.md) also carries its repository's address, the paths
of its files, the names of its symbols and tests and its revision, and shows them to the
person who explores an entity: leave `url` out of a story about a private repository before
you send it outside its team.

The file keeps playing after lonely-chart changes, because it carries its own player. To
give someone a later version of the story, build again and send the new file.

The file also carries, in a comment at its end, the license notice of lonely-chart and of the
third-party code inside its player, today the color module of D3, `d3-color`, under the ISC
license. Those licenses ask that every copy keep the notice, so send the file whole. A person
who opens the source of the page reads it:

```text
lonely-chart (MIT)

MIT License
...

Third-party software in this file, with its license:

d3-color 3.1.1 (ISC)

Copyright 2010-2026 Mike Bostock
...
```

## What the page may do

The page carries a content security policy that allows its own script, its own style sheet,
and images at the `blob:` addresses it makes itself to draw the PNG of
[Export frame](export-a-frame.md), and nothing else. It makes no request: it loads no font,
no image and no script from anywhere, and sends nothing. A document's text cannot change that, because the plan sits in
the page as data that the browser never runs, with every `<` written as `\u003c`
([the threat model](../../architecture/threat-model.md)). A link to the line of a record of evidence is followed only
when the viewer clicks it, opens in a new tab and sends no referrer
([Read what a claim rests on](play-a-story.md#read-what-a-claim-rests-on)).

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| `Built 0 plans; 1 document with an error has no plan.` and no `.html` | The document has an error, so it has no plan and no offline file. Correct the error that `validate` prints, then build again |
| `` `…/document.html` is not written: it is a symbolic link or a special file. Remove it, then build again. `` with the status 2 | Something other than a regular file has the name of the offline file. The command does not write through it, so that a folder from someone else cannot lead it to write elsewhere. Remove it and build again |
| The page says "This plan cannot be played" | The plan inside the page could not be read. This happens when the file was edited by hand; build it again |

## Limits

*   **Tried in Chrome only.** Firefox, Safari and phones have not been tried with the file
    ([the note](../../verification/2026-12-11-the-offline-file-plays-without-a-network.md)).
*   **One document, one file.** A file holds one plan, not the sources it was built from.
    To move the sources and their files with their checksums, make a bundle with
    `build --package` ([Move a story to another machine](../language/move-a-story-to-another-machine.md)).
*   **The file plays only its own plan.** A plan dropped on it is opened by the browser in
    place of the page, not played.
*   **The limits of the player hold:** exploring selects entities but not branches, the
    arrow keys reach objects but not their connectors, and no control to choose the theme, which follows the viewer's system as the
    player does ([Play a story](play-a-story.md#limits)).
*   **The page is in English** for its controls, whatever the language of the document.

## Related pages

*   [The commands](../../reference/commands.md#build): `build` and its option `--html`.
*   [The player](../../reference/player.md#the-offline-file): what the page holds and its policy.
*   [The runtime and the player](../../architecture/runtime-and-player.md#the-offline-file):
    how the template is made and filled.
*   [Decision record 11](../../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md):
    why the command line carries the player.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | A story that cites evidence carries and shows its repository's address and paths; its links open only on a click, with no referrer. |
| 2026-12-12 | The policy allows the `blob:` images of **Export frame**, and a bundle carries the sources between machines. |
| 2026-12-11 | The file carries the license notices of the product and of `d3-color`, which it had carried with no notice. |
| 2026-12-11 | The file explores entities, as the player does. |
| 2026-12-11 | The file takes no dropped plan; the page of `pnpm player` does. |
| 2026-12-11 | The file carries the keyboard cursor of the canvas, as the player does. |
| 2026-12-11 | The file follows the viewer's light or dark appearance, as the player does ([the dark theme](../../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | First written, with `build --html` ([the note](../../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
