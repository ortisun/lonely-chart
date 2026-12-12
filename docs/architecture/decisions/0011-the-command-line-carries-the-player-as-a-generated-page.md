---
title: "0011: The command line carries the player as a generated page"
type: decision
area: architecture
number: 11
status: accepted
date: 2026-12-11
---

# 0011: The command line carries the player as a generated page

Status: proposed on 2026-12-11 by an agent building the offline file of milestone 1, and
accepted the same day with the changes below, by the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). It changes no earlier record; it adds the option `--html` beside the
commands of [design 1, contract 4](../designs/01-the-lonely-chart-language.md).

**Context.** Milestone 1 of [the roadmap](../../project/roadmap.md#milestone-1-a-story-plays-from-text)
asks that `build` write one offline HTML file that plays without a network. The player is
TypeScript, built by Vite into one script and one style sheet
([the runtime and the player](../runtime-and-player.md)); `pnpm offline:check` gives the
size of the template it compares. The command line is a Rust binary,
and a person who has only the binary has no Node, no pnpm and no clone of the repository.
Design 1 already names an option `--package`, which writes a bundle: a compressed archive
with the sources, the assets and their checksums (contract 5). That bundle is for moving a
project between tools, not for a viewer to open.

**Problem.** The binary must be able to write a page that holds the player, and the player
inside it must be the one the repository's tests run. How the player reaches the binary
decides what a release must build, what a contributor must install to build the command
line, and what a viewer's browser is asked to trust. Once people share offline files, the
form of the page is kept in their mail and their folders.

**Decision.** The player is built into a template, a complete HTML page with one marker for
the title and one for the plan, by `packages/player/scripts/offline.mjs` (`pnpm offline`).
The template is committed in `apps/cli/assets/offline-player.html`, and the command line
includes it in the binary at compile time. `pnpm offline:check`, run by `make check`, fails
when the committed template differs from the player built now. `lonely-chart build --html`
fills the template with the document's title, escaped as HTML, and its plan, with every `<`
written as `\u003c`, and writes `<name>.html` beside the plan. The page's content security
policy allows its own script and style sheet by their SHA-256 and nothing else, so it makes
no request. The bundle of `--package` stays as design 1 specifies it, and is not built.

**Alternatives.**

*   **Build the player when the binary is compiled,** from a `build.rs` that runs pnpm. Every
    build of the command line would then need Node and the packages of the workspace,
    including the builds that do not touch the player, and a failure of the network would
    break a Rust build. Not taken.
*   **Write the offline file from a Node command** instead of the binary. A viewer's author
    would need Node to share a story, and the command line would no longer be the one tool
    milestone 1 promises. Not taken.
*   **Load the player from a web address** and put only the plan in the file. The file would
    not play without a network, and it would trust a server the viewer does not control.
    Not taken.
*   **Name the option `--package`.** That name is the bundle of contract 5, which holds
    sources and is read by tools; one name for two files would mislead. Not taken.

**Consequences.**

*   The command line plays nothing itself and still writes a page that plays: a person needs
    only the binary and a browser.
*   A change to the player changes the committed template. Its diff is
    generated code, reviewed through the source; the check keeps the two from drifting.
*   The page is built by Vite 8 and must stay one script and one style sheet. The script
    refuses a build that splits, and a template whose script would end its element early.
*   The offline file carries the player of the version that wrote it, so an old file keeps
    playing after the player changes. It is never upgraded in place; building again writes a
    new one.
*   The content security policy is the defense of the page: a plan's text cannot load
    anything. Any later feature that needs a request (fonts, images of a library) needs a
    new rule in that policy and an entry in [the threat model](../threat-model.md).
*   The offline file is output only: no tool of the product reads one back, so the layout of
    its markers is free to change and never becomes a contract.
*   The file carries, in a comment after its body, the license notices of the product and of
    every package its player bundles, which `pnpm offline` reads from the packages
    ([decision record 9](0009-the-product-is-open-source-under-the-mit-license.md)).
