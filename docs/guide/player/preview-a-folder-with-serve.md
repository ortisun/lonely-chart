---
title: "Preview a folder with serve"
type: guide
area: player
date: 2026-12-11
summary: "Start lonely-chart serve on a folder, open the list of its documents, play one, and see an edit after a reload; what the server refuses and why."
---

# Preview a folder with serve

`lonely-chart serve` plays the documents of a folder in the browser while you write them.
It lists the documents of the folder, compiles a document each time its page is opened, and
shows its errors when it has any, so the loop is: edit in a text editor, save, reload. This
page starts the server on the examples of the repository, plays the OSI Model, and says what
the server refuses.

## What it does

```mermaid
flowchart LR
    editor["a text editor"] -- "saves" --> folder["the folder<br/>*.lcl"]
    folder -- "read when a page is asked for" --> serve["lonely-chart serve<br/>127.0.0.1 only"]
    serve -- "list of documents" --> browser["the browser"]
    serve -- "player + plan,<br/>or the errors" --> browser
```

The diagram shows the loop: the server reads the folder only when the browser asks for a
page, so what the browser shows is the folder as it is at that moment. The server writes
nothing, and the player it sends is the one of [the offline file](share-a-story-as-one-file.md).

## Start the server

Give it a folder, or one `.lcl` file:

```bash
lonely-chart serve examples
```

```text
Serving `examples` at http://127.0.0.1:4747/<secret>/
Open that address in a browser: it works for this session only. Press Control-C to stop.
```

From a clone of the repository, run it as `cargo run -q -p lonely-chart -- serve examples`.
The last part of the address, `<secret>` here, is 32 hexadecimal digits made for this run;
open the address as printed. When the port 4747 is taken, choose another with
`--port`, or `--port 0` to let the system choose; the address printed has the port in use.
A script that reads only the address, with `| head -1`, leaves the server running.

## Play a document

The address opens the list of the folder's documents. A document that compiles is named by
its title, with its path beside it; one with an error is named by its path, with the number
of its errors. A folder with the OSI Model and a draft that names something it does not
define lists:

| On the list | What opening it shows |
|---|---|
| **The OSI model, and what TCP/IP implements** · `golden/osi-model/document.lcl` | The player with the story, as in [Play a story](play-a-story.md) |
| **drafts/payment.lcl** · 1 error: open it to see where | "This document cannot be played", the errors as `validate` prints them, and a link back to all documents |

Edit a document and save it, then reload its page in the browser: the server compiles the
file again for that request. On the owner's laptop a request for the page of the OSI Model,
compile included, took a median of 0.68 milliseconds
([the note](../../verification/2026-12-11-serve.md)).

## What the server refuses

The server is for the person at the computer, and a web page open in the same browser must
not reach it. It answers only:

| Condition | Otherwise |
|---|---|
| On `127.0.0.1`, so no other machine reaches it | No connection |
| With a `Host` of `127.0.0.1:<port>` or `localhost:<port>`, so a site whose name resolves to this machine cannot read its pages (DNS rebinding) | `421 Misdirected Request` |
| Under the secret of the session, so a page that guesses the port cannot name an address | `404 Not Found` |
| A path that is one of the folder's documents, looked up in the list, never joined to the folder | `404 Not Found` |
| `GET` and `HEAD`: it only reads | `405 Method Not Allowed` |

Every page carries a content security policy: the server's own pages run no script, the
player runs only its own, and no other site may show a page of the server in a frame.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| ``There is no `.lcl` file in `<path>`. Give a document, or a folder that holds one.`` and the status 2 | The path holds no document. Give the folder of your documents |
| ``The server cannot listen on 127.0.0.1:4747: … Choose another port with `--port`.`` and the status 2 | Another program uses the port, often a second `serve`. Stop it, or give `--port` |
| `There is nothing at this address.` in the browser | The address is not the one printed by this run: the secret changes each time the server starts. Copy the address again |
| The page shows the old version of a document | Reload it: a page is compiled when it is asked for |

## Limits

*   **No automatic reload.** The page does not follow the file; reload it after saving.
*   **The player only.** The studio that `serve` will also host is not built
    ([design 2](../../architecture/designs/02-the-studio-and-the-player.md)).
*   **One person, one computer.** The server is not for sharing over a network; to give a
    story to someone, send its [offline file](share-a-story-as-one-file.md).

## Related pages

*   [The commands](../../reference/commands.md#serve): `serve`, its options and its status.
*   [The threat model](../../architecture/threat-model.md): the local server among the
    entry points.
*   [Share a story as one file](share-a-story-as-one-file.md): the page the server sends for
    a document.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | Correction: a script that reads only the first line, with `| head -1`, leaves the server running. |
| 2026-12-11 | First written, with `serve` ([the note](../../verification/2026-12-11-serve.md)). |
