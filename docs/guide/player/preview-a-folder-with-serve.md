---
title: "Preview a folder with serve"
type: guide
area: player
date: 2026-12-11
summary: "Start lonely-chart serve on a folder, open the list of its documents, play one, edit it beside the story or in a text editor, and what the server refuses and why."
---

# Preview a folder with serve

`lonely-chart serve` plays the documents of a folder in the browser while you write them.
It lists the documents of the folder and compiles a document each time its page is opened.
The page plays it and edits its source beside the stage, saving it to the folder, so the
loop is: press E, type, watch ([Edit a presentation](edit-a-presentation.md)). A text editor
works too: save, then reload. This page starts the server on the examples of the repository,
plays the OSI Model, and says what the server refuses.

## What it does

```mermaid
flowchart LR
    editor["a text editor"] -- "saves" --> folder["the folder<br/>*.lcl"]
    folder -- "read when a page is asked for" --> serve["lonely-chart serve<br/>127.0.0.1 only"]
    serve -- "list of documents" --> browser["the browser"]
    serve -- "player + plan,<br/>or the player and the errors" --> browser
    browser -- "a save of the source" --> serve
```

The diagram shows the loop: the server reads the folder only when the browser asks for a
page, so what the browser shows is the folder as it is at that moment. The server writes a
document only when a page of its own saves it, and the player it sends is the one of
[the offline file](share-a-story-as-one-file.md).

## Start the server

Give it a folder, or one document, `.lcl.xml` or `.lcl`:

```bash
lonely-chart serve examples
```

```text
Serving `examples` at http://127.0.0.1:4747/<secret>/
Open http://127.0.0.1:4747/<secret>/studio/ to start a story or edit one in the studio, or the first address to play the documents. Both work for this session only. Press Control-C to stop.
```

From a clone of the repository, run it as `cargo run -q -p lonely-chart -- serve examples`.
The last part of the address, `<secret>` here, is 32 hexadecimal digits made for this run;
open the address as printed. When the port 4747 is taken, choose another with
`--port`, or `--port 0` to let the system choose; the address printed has the port in use.
A script that reads only the address, with `| head -1`, leaves the server running.

## Play a document

The address opens the list of the folder's documents, under a link **Open the studio** to
the studio's home page ([Start a story from the home page](../studio/start-a-story-from-the-home-page.md)). A document that compiles is named by
its title, with its path beside it; one with an error is named by its path, with the number
of its errors. A folder with the OSI Model and a draft that names something it does not
define lists:

| On the list | What opening it shows |
|---|---|
| **The OSI model, and what TCP/IP implements** · `golden/osi-model/document.lcl.xml` | The player with the story, as in [Play a story](play-a-story.md) |
| **drafts/payment.lcl** · 1 error: open it to see where | "This document cannot be played", a link back to all documents, and the source open beside it with the error underlined; the story plays as soon as the text compiles |

Beside each document, **Open in the studio** opens it in the studio that `serve` carries,
which follows the file without a reload
([Open a document in the studio](../studio/open-a-document-in-the-studio.md)).

Press **Edit** or E in the player to change the document where it plays: each change shows
in the story at once and is saved to the file a second later
([Edit a presentation](edit-a-presentation.md)). Or edit it in a text editor and save it,
then reload its page in the browser: the server compiles the file again for that request. On the owner's laptop a request for the page of the OSI Model,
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
| `GET` and `HEAD`, except `PUT` on the address of the documents, under the checks below | `405 Method Not Allowed` |

Every page carries a content security policy: the server's own pages run no script, the
player runs only its own, compiles only the compiler of the server and connects only to the
server, and no other site may show a page of the server in a frame.

## Read and save a document, as the studio does

The studio and the source of the player read a document through the address
`/<secret>/api/documents/<path>` of the same server, and save it there
([Edit a document in code](../studio/edit-a-document-in-code.md)). A program can do the same. This run, on
2026-12-12, served a folder holding `payment.lcl`, read it, saved a longer title, then tried
to save again with the digest it had read first, then from another origin:

```bash
curl -s -H 'X-Lonely-Chart: 1' http://127.0.0.1:4790/<secret>/api/documents/payment.lcl
```

```text
{"digest":"43-13f8d794fd4f608f","files":["payment.lcl"],"path":"payment.lcl","text":"lcl: 1.0\ndocument:\n  id: payment-flow\n  title: How a payment moves\n","texts":{},"version":"43-13f8d794fd4f608f"}
```

```bash
curl -s -i -X PUT -H 'X-Lonely-Chart: 1' -H 'Origin: http://127.0.0.1:4790' \
  -H 'Content-Type: application/json' -H 'If-Match: 43-13f8d794fd4f608f' \
  --data '{"text":"lcl: 1.0\ndocument:\n  id: payment-flow\n  title: How a payment moves, step by step\n"}' \
  http://127.0.0.1:4790/<secret>/api/documents/payment.lcl
```

```text
HTTP/1.1 200 OK
{"digest":"51-f30d1662d826995e","path":"payment.lcl"}
```

The same save again, still naming `43-13f8d794fd4f608f`, answers
`412 Precondition Failed` with
`{"digest":"51-f30d1662d826995e","message":"The file changed on disk since the studio read it. Read it again before saving."}`,
so a save never overwrites what changed since it was read. From `Origin: http://evil.example`
it answers `403 Forbidden` with "A write must come from a page of this server, and its Origin
says it does not." The file on disk holds the longer title, written by a new file and a
rename, so a reader never sees half of it.

A save is refused unless it carries the header `X-Lonely-Chart: 1`, an `Origin` of this
server, `Content-Type: application/json`, a body of `{"text": "..."}` of at most 8 MiB, a path
that is a document of the folder or a new `.lcl` name inside it, and the digest the file has
in `If-Match`, or `If-None-Match: *` for a new document.
[Commands, `serve`](../../reference/commands.md#serve) gives the status of each refusal.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| ``There is no file or folder `<path>`. Check the path.`` and the status 2 | The path does not exist. Give the folder of your documents; an empty folder is served, and the studio's home page starts a story in it |
| ``The server cannot listen on 127.0.0.1:4747: … Choose another port with `--port`.`` and the status 2 | Another program uses the port, often a second `serve`. Stop it, or give `--port` |
| `There is nothing at this address.` in the browser | The address is not the one printed by this run: the secret changes each time the server starts. Copy the address again |
| The page shows the old version of a document | Reload it: a page is compiled when it is asked for |

## Limits

*   **The player does not follow the file.** An edit made in its source shows at once; a
    change saved by another editor shows after a reload, and its source sees it at its next
    save, as a conflict. The studio follows the file by itself
    ([Open a document in the studio](../studio/open-a-document-in-the-studio.md)).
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
| 2026-12-12 | The list shows the golden presentations as `document.lcl.xml`, the documents of XML ([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | The player edits the document beside the story and saves it, and a document with an error opens in the player with its source ([Edit a presentation](edit-a-presentation.md)). |
| 2026-12-12 | A folder with no document is served, for the studio's home page. |
| 2026-12-12 | `serve` prints the address of the studio's home page, and its list links to it. |
| 2026-12-12 | The studio saves through the address of the documents, so the limit that it does not save is removed ([the note](../../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | The read of a document gives `texts` and `version` ([the note](../../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The list links each document to the studio, and the read of a document gives the files of its folder ([the note](../../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | Read and save a document through the address of the documents, with its refusals ([the note](../../verification/2026-12-12-the-write-of-serve.md)). |
| 2026-12-11 | Correction: a script that reads only the first line, with `| head -1`, leaves the server running. |
| 2026-12-11 | First written, with `serve` ([the note](../../verification/2026-12-11-serve.md)). |
