---
title: "The write of serve"
type: record
area: verification
date: 2026-12-12
---

# The write of serve

**Date:** 2026-12-12.

**What was run:** `cargo test -p lonely-chart`, whose tests `serve_saves_a_document_byte_for_byte`,
`serve_refuses_a_write_without_the_studios_request`,
`serve_refuses_a_write_outside_the_documents_or_past_the_limit` and
`serve_makes_a_new_document_only_where_none_is` start the binary and send it raw requests; and
a session of `curl` against `lonely-chart serve`, on the branch `feature/serve-write` cut from
`develop` at `84c91ed`.

**On what:** fixture 2 of the language, `02-comments-and-layout`, with its comments, in a
folder that also holds a file outside the documents, a file that is not a document, a link to
a file and a link to a folder; an Apple M3 Max with macOS and Rust 1.98.0.

**The result: fixture 2, read and saved unchanged through `serve`, is the same bytes on disk,
and an edit is written whole by a new file and a rename. Each of 14 unsafe requests, one for
each defense, is refused with its status and a sentence, and leaves the document and the file
outside as they were; a preflight from another origin is refused.**

**What it does not cover:** a browser, as against raw requests; two saves at the same moment,
which the digest orders but which were not raced; and a file system other than APFS.

## The figures

| Request | Status |
|---|---|
| A wrong secret | 404 |
| Another `Host` | 421 |
| Another `Origin` | 403 |
| No `Origin` | 403 |
| No `X-Lonely-Chart: 1` | 403 |
| `Content-Type: text/plain` | 403 |
| A stale digest in `If-Match` | 412 |
| No `If-Match` | 412 |
| A climb out of the folder, `..%2foutside.lcl` | 404 |
| A link to a file, `linked.lcl` | 404 |
| A new file through a linked folder | 404 |
| A file that is not a document, `notes.txt` | 404 |
| A body announced past 8 MiB | 413 |
| A body without `text` | 400 |
| `OPTIONS` from another origin, as a preflight | 403 |
| A second creation of the same new document | 412 |

| Save | Result |
|---|---|
| Fixture 2 read, then saved unchanged | The same bytes on disk, the same digest |
| An edit saved with the digest read | Written, a new digest, no temporary file left |
| A read with `If-None-Match` of the digest | 304 |
| A new document with `If-None-Match: *` | 201, then 412 for the same path |

## How it was done

The tests are in `apps/cli/tests/cli.rs` and the rules in `apps/cli/src/api.rs`, whose own
tests check the digest, the reading of a tag and the names a new document may have. The run of
`curl` is the worked example of
[Preview a folder with serve](../guide/player/preview-a-folder-with-serve.md#read-and-save-a-document-as-the-studio-does).

## What follows

*   [Design 10](../architecture/designs/10-the-studio.md), build step 3, is built; the
    autosave of the studio, step 6, uses it.
*   [The threat model](../architecture/threat-model.md), row of the local server, names the
    defenses of the write.
