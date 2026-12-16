---
title: "Share a story as one file"
type: guide
area: player
date: 2026-12-11
summary: "Write the offline file of a story with build --html, open it in a browser with no server and no network, and send it to someone."
---

# Share a story as one file

The offline file is one HTML page that holds the player and the plan of a story, and, unless
it is written for an audience only, the text of its document and the compiler to edit it. A
viewer opens it in a browser, from a mail or a folder, with no server, no network and no copy
of the repository. This page writes the offline file of the OSI Model, opens it, and says
what the file can and cannot do.

## What it does

`lonely-chart build --html` writes the plan of a document as `build` always does, then a
second file beside it, `<name>.html`. That page is the player of the version of lonely-chart
that wrote it, with the plan inside it. It plays the same story as the player of
[Play a story](play-a-story.md), with the same controls and keys. It also carries the text of
the document, comments included, and the compiler, so **Edit** opens the source beside the
stage and saves a new copy of the file ([Edit a presentation](edit-a-presentation.md)).
`--play-only` writes the file without them.

```mermaid
flowchart LR
    doc["document.lcl"] -- "lonely-chart build --html" --> plan["document.plan.json"]
    doc -- "lonely-chart build --html" --> page["document.html<br/>(player + plan<br/>+ text + compiler)"]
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
Each offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.
Checked 1 file: no problems. Built 1 plan.
```

A path to a folder writes one offline file for each document under it. Building again gives
the same bytes. The file of the OSI Model is 1,946,901 bytes, 636,547 compressed, most of it
the editor and the compiler; with `--play-only` it is 587,887 bytes, 170,371 compressed
([the note](../../verification/2026-12-12-editing-a-presentation.md)).

## Open it

Open `document.html` in a browser: double-click it, or drag it onto a window. The page shows
the story at its first scene, paused, with its scenes listed on the right. Press **Play** or
Space. The controls, the keys, the outline and **Reduce motion** are those of
[Play a story](play-a-story.md#follow-the-story).

The page does not offer **Open a plan**: it plays the plan it holds and no other.

## Send it

Send the file as it is: by mail, in a chat, on a shared drive. The person who receives it
needs only a browser. The file holds the whole text of the document, its comments included,
and the texts of the files it reads, so send it only where that text may go. To send a story
to an audience that should see only what it shows, write it without the source:

```bash
lonely-chart build --html --play-only examples/golden/osi-model
```

```text
Wrote `examples/golden/osi-model/document.plan.json`.
Wrote `examples/golden/osi-model/document.html`.
Checked 1 file: no problems. Built 1 plan.
```

That file still holds the story's titles, labels and notes, as it shows them. A story that cites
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
the compilation of WebAssembly (`'wasm-unsafe-eval'`, for the compiler it carries, left out
with `--play-only`), and images at the `blob:` addresses it makes itself to draw the PNG of
[Export frame](export-a-frame.md), and nothing else. It makes no request (`connect-src
'none'`): it loads no font, no image and no script from anywhere, and sends nothing. A
document's text cannot change that, because the plan and the text sit in the page as data
that the browser never runs, with every `<` written as `\u003c`
([the threat model](../../architecture/threat-model.md)). A link to the line of a record of evidence is followed only
when the viewer clicks it, opens in a new tab and sends no referrer
([Read what a claim rests on](play-a-story.md#read-what-a-claim-rests-on)).

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| `Built 0 plans; 1 document with an error has no plan.` and no `.html` | The document has an error, so it has no plan and no offline file. Correct the error that `validate` prints, then build again |
| `` `…/document.html` is not written: it is a symbolic link or a special file. Remove it, then build again. `` with the status 2 | Something other than a regular file has the name of the offline file. The command does not write through it, so that a folder from someone else cannot lead it to write elsewhere. Remove it and build again |
| The page says "This plan cannot be played" | The plan inside the page could not be read. This happens when the file was edited by hand; build it again |
| **Edit** says "This file does not carry the compiler, so it cannot be edited." | The file was written with `--play-only`. Build it again without it |

## Limits

*   **Tried in Chrome, and its slide show in Firefox and WebKit.** The file plays without a
    network in Chrome
    ([the note](../../verification/2026-12-11-the-offline-file-plays-without-a-network.md)).
    On 2026-12-12 the file of the OSI Model was presented as a slide show in Firefox 162 and
    WebKit 27.2, the engine of Safari, and every key of the show answered
    ([the note](../../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)); its
    policy without a network, Safari itself and phones have not been tried.
*   **One document, one file.** A file holds one plan and the text of its document, with
    the texts of the files it reads, but not the libraries it imports. To move the sources
    and their files with their checksums, make a bundle with `build --package`
    ([Move a story to another machine](../language/move-a-story-to-another-machine.md)).
*   **The file plays only its own plan.** A plan dropped on it is opened by the browser in
    place of the page, not played.
*   **The limits of the player hold:** exploring selects entities but not branches, the
    arrow keys reach objects but not their connectors, and no control to choose the theme, which follows the viewer's system as the
    player does ([Play a story](play-a-story.md#limits)).
*   **The page is in English** for its controls, whatever the language of the document.

## Related pages

*   [The commands](../../reference/commands.md#build): `build` and its options `--html` and
    `--play-only`.
*   [Put a story in a page](put-a-story-in-a-page.md): show the file inside another page.
*   [Edit a presentation](edit-a-presentation.md): edit the file's story and save a copy.
*   [The player](../../reference/player.md#the-offline-file): what the page holds and its policy.
*   [The runtime and the player](../../architecture/runtime-and-player.md#the-offline-file):
    how the template is made and filled.
*   [Decision record 11](../../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md):
    why the command line carries the player.

## History

| Date | What changed |
|---|---|
| 2026-12-16 | A link to [Put a story in a page](put-a-story-in-a-page.md). |
| 2026-12-12 | The limit "Tried in Chrome only": the slide show of the file ran in Firefox and WebKit ([the note](../../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)). |
| 2026-12-12 | The file carries the text of its document and the compiler, to edit it and save a copy; `--play-only` leaves them out ([decision record 37](../../architecture/decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md)). |
| 2026-12-12 | A story that cites evidence carries and shows its repository's address and paths; its links open only on a click, with no referrer. |
| 2026-12-12 | The policy allows the `blob:` images of **Export frame**, and a bundle carries the sources between machines. |
| 2026-12-11 | The file carries the license notices of the product and of `d3-color`, which it had carried with no notice. |
| 2026-12-11 | The file explores entities, as the player does. |
| 2026-12-11 | The file takes no dropped plan; the page of `pnpm player` does. |
| 2026-12-11 | The file carries the keyboard cursor of the canvas, as the player does. |
| 2026-12-11 | The file follows the viewer's light or dark appearance, as the player does ([the dark theme](../../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | First written, with `build --html` ([the note](../../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
