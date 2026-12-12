---
title: "0037: An offline file carries its source and the compiler"
type: decision
area: architecture
number: 37
status: accepted
date: 2026-12-12
---

# 0037: An offline file carries its source and the compiler

Status: accepted on 2026-12-12 by an agent, under the owner's delegation
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
two independent reviews, one by an expert in the security of web pages and content security
policies, one by an expert in the experience of editors. The owner may reverse it.

**Context.** The owner asked that every presentation be editable, saved and continued
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-edit-every-presentation.md)).
The offline file that `build --html` writes held the player and the plan, under a policy
that allowed its own script and style sheet and no request
([decision record 11](0011-the-command-line-carries-the-player-as-a-generated-page.md)). A
plan cannot be turned back into its text: the comments, the order and the layout of the
author are gone. So a file that is to be edited must carry the text, and the compiler that
turns it into a plan, since the file runs with no server.

**Problem.** What the offline file carries, under which policy, and how a person who wants a
file only to show gets one without the text.

**Decision.**

1.  **An offline file carries, by default, the text of its document**, the texts of the
    files that document reads (such as the Mermaid file of a view), the names of the files
    beside it that it may name, and the compiler's WebAssembly module, about 1 MB, in base64.
    Each sits in an element that never runs: `<script type="application/json">` for the
    text, with every `<` written as `<`, and `<script type="application/wasm">` for the
    module. The module is decoded only when the person presses **Edit**.
2.  **The policy gains `'wasm-unsafe-eval'` and keeps `connect-src 'none'`.** WebAssembly
    needs the first to compile; it allows no evaluation of a string of JavaScript. The file
    still makes no request.
3.  **`build --html --play-only` writes the file without them**, with `lc-edit` set to `null`,
    an empty compiler element and a policy without `'wasm-unsafe-eval'`. The command prints,
    when it writes an editable file, "Each offline file carries the text of its document,
    comments included, to edit it. Write one without it for an audience with
    `--play-only`."
4.  **A save makes a new copy of the file**, never the page serialized from its DOM: the
    page reads its template back from its own markup, checks that its script and style sheet
    still have the hashes its policy names, and fills it as the binary does.

**Alternatives refused.**

*   *A file without the source by default, and `--editable` to add it.* The request asks that
    every presentation be editable; an author who sends a file to a colleague to continue it
    would otherwise have to know a flag. The warning and `--play-only` serve the other case.
*   *The plan alone, edited by a structured editor.* A plan has lost the comments and the
    author's layout, and the language is the source of truth of the project.
*   *Loading the compiler from a server when the file is opened.* The file would need a
    network and a `connect-src` to an outside host, which it never had.
*   *Saving the draft in the browser's storage.* A draft in `localStorage` outlives the file
    and is read by any page of the same origin, which for `file:` is every file on disk in
    some browsers.

**Consequences.**

*   An offline file is larger: 1,927,052 bytes for the OSI Model, 631,019 with gzip, against
    570,030 with `--play-only`
    ([the note](../../verification/2026-12-12-editing-a-presentation.md)).
*   Anyone who has the file can read the comments of its document. The guide, the threat
    model and the command's output say so.
*   The notices of the file include the crates linked into the compiler's module, since the
    file carries it ([decision record 9](0009-the-product-is-open-source-under-the-mit-license.md)).
*   A copy saved from a file is byte for byte the file the binary writes for the same text,
    which a test checks, so a copy can be edited and saved again without drifting.
