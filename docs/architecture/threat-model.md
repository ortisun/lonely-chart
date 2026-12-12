---
title: "The threat model"
type: concept
area: architecture
date: 2026-12-11
summary: "What a hostile document, folder, package, diagram, repository or prompt can do to an author or a viewer, the entry points it comes through, and the defense of each, built or planned."
---

# The threat model

lonely-chart reads files that other people wrote: a document in a cloned repository, a
bundle downloaded from a site, an SVG pasted into the studio, a repository an agent
analyzes. This page lists what the product protects, every entry point where outside
content comes in, what a hostile input can do there, and the defense of each, marked as
built, with its test, or planned, with the build step that brings it. It is the threat
model of Phase 0 of [the roadmap](../project/roadmap.md#phase-0-proofs), and it grows with
each entry point that is built.

## The idea

The product protects five things:

| Asset | What could happen to it |
|---|---|
| The author's machine and the files outside the project | A document reads a secret file, or a command writes outside the folder it was given |
| The author's project | An edit, an agent or an import destroys or changes content without the author seeing it |
| The viewer's browser | A story runs a script in the viewer's page, or sends what the viewer does to someone else |
| The availability of the tools | A file makes `validate` hang in continuous integration, or makes the studio drop every frame |
| The truth of a story | An agent, misled by text it read, puts false claims in a story that cites evidence |

The threats are sorted with STRIDE (Shostack, *Threat Modeling*, 2014): spoofing,
tampering, repudiation, information disclosure, denial of service and elevation of
privilege. In this product most threats are tampering, information disclosure and denial
of service, because there are no accounts yet: everything runs on the author's machine or
in the viewer's browser.

## The parts

```mermaid
flowchart LR
    subgraph outside["Outside, not trusted"]
        doc["Documents and folders<br/>from others"]
        pkg["Bundles and libraries"]
        foreign["SVG, XML, Mermaid,<br/>Draw.io sources"]
        repo["Repositories and<br/>text an agent reads"]
        web["Other web pages<br/>open in the browser"]
    end
    subgraph product["lonely-chart"]
        cli["Command line<br/>reads folders, writes files"]
        core["Core: crates/lcl<br/>pure, reads no file"]
        sanitizer["Importers<br/>sanitize on import"]
        agent["Agent tools<br/>propose transactions"]
        server["serve<br/>local server"]
        player["Player and studio<br/>in the browser"]
    end
    doc -- "text" --> cli
    cli -- "text, file sizes" --> core
    pkg -- "archive" --> cli
    foreign -- "markup" --> sanitizer
    sanitizer -- "scene nodes" --> core
    repo -- "data, never instructions" --> agent
    agent -- "transactions to review" --> core
    web -. "requests to localhost" .-> server
    core -- "plan and patches" --> player
```

The diagram shows each trust boundary that outside content crosses on its way in. The
core, the crate `lcl`, sits behind every boundary: it reads no file, opens no connection
and runs no code from a document, and asks a `Package` whether a file exists
([the compiler](compiler.md)). Each arrow into the product is an entry point of the table
below.

| Entry point | What comes in | Threats | Defense | State |
|---|---|---|---|---|
| The parser | The text of a document | Denial of service by size, depth, a long scalar or a flood of diagnostics; a crash | The limits of [design 3, contract 2](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts): 8 MiB a file (`LCL-P012`), 64 levels (`LCL-P011`), 1 MiB a scalar (`LCL-P013`); and 100 diagnostics a document (`LCL-P017`), with the line index of a file built once and a long line shown as a window of 120 characters, in `validate`, `build` and the pages of `serve`. Any input gives a tree, never a panic | Built. 5,000 random texts give a tree each, a line of 100,000 brackets gives one diagnostic, and the fuzzer of design 1, verification 4 sends 1,500 mutants of the fixtures through every stage on every check, 200,000 with `make fuzz`, with no panic and none over 70 milliseconds ([the compiler, "The rules"](compiler.md#the-rules), [the fuzzer](../verification/2026-12-11-the-fuzzer.md)). A file of 40,000 errors on 40,000 lines is reported in 0.01 seconds, where it took 18, and one line of 40,000 repeated keys in 0.03, where it took 16 and wrote 24 megabytes; the tests of the parser and of the command line keep both |
| The command line, reading a folder | Files named `.lcl`, which may be links, devices or huge | Information disclosure and tampering through a symbolic link that leads outside the folder; denial of service by a device such as `/dev/zero` or a file of gigabytes | Under a folder, a symbolic link or a special file is skipped and reported. A file that is not a regular file is refused before it is opened. A file larger than 8 MiB is refused by its size, unread | Built on 2026-12-11, with the tests `a_symbolic_link_in_a_folder_is_skipped_and_its_target_is_left_alone`, `a_file_that_is_not_a_regular_file_is_refused_unread` and `a_file_larger_than_the_limit_is_refused_by_its_size` in `apps/cli/tests/cli.rs` |
| The command line, writing plans | A file or a link where `build` writes `<name>.plan.json` or, with `--html`, `<name>.html` | Tampering: a symbolic link planted in a folder from someone else, named like a plan or an offline file, that leads the command to overwrite a file outside the folder | A plan or an offline file is written only over a regular file or where no file is; a symbolic link or a special file in its place stops the command with the status 2 | Built on 2026-12-11, with the tests `build_does_not_write_through_a_symbolic_link` and `build_html_does_not_write_through_a_symbolic_link` in `apps/cli/tests/cli.rs` |
| Paths in a document | `source` and `asset` of a view | Information disclosure: a path to a file outside the project, such as `../../.ssh/id_ed25519` | An absolute path, or one whose `..` climb above the document's folder, is refused with `LCL-R003`. The compiler only asks whether a file exists, and reads none | Built, with fixture 28. Not yet defended: a symbolic link inside the package that points outside passes `LCL-R004`, because only existence is checked. Build step 11 must resolve every link before it reads an asset into a bundle, and refuse a target outside the package |
| Transactions | Operations from the studio, an agent or an importer | Tampering: an edit that destroys content; a result that cannot be read | A transaction applies whole or is refused whole; a result that does not parse is refused; offsets are checked against characters; the inverse gives back the exact bytes ([design 5](designs/05-transactions.md)) | Built. The review of an agent's transactions before they apply arrives with the studio |
| Expressions | `=height * 2` in a signal or a field | Denial of service by an expression that never ends; code run from a document | A document contains no code ([the architecture, rule 4](architecture.md#the-rules)). Expressions are pure and typed, with a cost limit | Planned, build step 9. Today expressions are not evaluated: the names they read are checked, and nothing runs |
| Bundles and libraries | `.lcpkg` and `.lclib` archives | Tampering through an entry whose path leaves the archive; denial of service by an archive that expands too far; a file changed after it was signed | Entries checked for traversal, expanded size and ratio, and checksum, before a byte is written ([design 1, contract 5](designs/01-the-lonely-chart-language.md)) | Planned, build step 11, with design 1, verification 5 as its test. An import today names only an official library, compiled into the compiler, so it reads no file and no archive ([decision record 12](decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md), proposed) |
| Imported diagrams | SVG, XML, Mermaid and Draw.io sources | Elevation of privilege: a `<script>`, an `on` attribute, a `javascript:` link or a `<foreignObject>` that runs in the player; an external reference that reports who opened the story; an XML entity that expands without end | Sanitizing on import with a list of allowed elements and attributes, no external reference, and an XML reader without entities ([the architecture, rule 5](architecture.md#the-rules)). Hosted editors run in isolated frames that talk by messages | Planned, with the first importer, the Mermaid adapter of milestone 3 |
| Text drawn by the player | Titles, descriptions and labels | Elevation of privilege: a title that is markup and runs in the viewer's page | The renderer and the player write text with `textContent`, never as markup. The page carries a content security policy that allows only its own scripts and connections | Built on 2026-12-11. The renderer test draws the label `<img src=x onerror=alert(1)>` and finds it as text with no element made from it; the player test finds no `script` or `foreignObject` in the page |
| The plans the player opens | A plan from `?plan=` or from a file the viewer chooses | Elevation of privilege through a plan crafted to carry markup; denial of service by a plan of another form | A plan is data: its text reaches the page as text (the row above). A plan whose `plan` field is not the form the player reads is refused with a message, not played | Built on 2026-12-11, with the tests of the version error in `packages/visual-runtime/test/runtime.test.ts` |
| The development server of the player | Requests to `/plans/<path>` on the developer's machine | Information disclosure: a path that climbs out of the repository, or names a file that is not a plan, reads any file of the machine | The server listens on `127.0.0.1` only, and gives only a regular file named `*.plan.json` whose real path, links resolved, lies in the repository; anything else answers 404 | Built on 2026-12-11. The rule is `planFile` in `packages/player/src/plans-route.ts`, and `packages/player/test/plans-route.test.ts` proves nine refusals: a climb, a climb written with `%2f`, a climb to a plan outside, a file that is not a plan, a link to a plan outside, a plan through a link to a folder, a folder named like a plan, a missing file and broken percent-encoding |
| An exported story | The offline file that `build --html` writes, opened by anyone who receives it | Information disclosure: a story that reports its viewers; elevation of privilege by a document whose text closes the element of the plan and runs as a script in the viewer's browser | The plan sits in a `<script type="application/json">` element, which never runs, with every `<` written as `\u003c`; the title is escaped as HTML. The content security policy is `default-src 'none'` with the page's own script and style sheet allowed by their SHA-256: no request, and no other script ([the runtime and the player](runtime-and-player.md#the-offline-file)) | Built on 2026-12-11. `text_of_the_plan_cannot_end_its_element` in `apps/cli/src/offline.rs` puts `</script><script>` and `<!--` in a plan and finds them escaped inside the element; in Chrome the page made one request, for itself, refused a request made from inside it, and raised no violation while playing ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). Not covered: other browsers |
| The local server | Requests to `serve` on the author's machine | Tampering: a web page open in the same browser sends requests to the local server and writes to the project; information disclosure: a site whose name resolves to the machine reads its pages (DNS rebinding), or a path reads another file; a page of the server framed by another site | Listening on `127.0.0.1` only; a `Host` other than `127.0.0.1:<port>` or `localhost:<port>` refused with 421; a secret of 128 random bits as the first part of every address, 404 without it; a path looked up among the folder's documents and never joined to it; `GET` and `HEAD` only, and nothing written; `frame-ancestors 'none'` and `Referrer-Policy: no-referrer` on every reply | Built on 2026-12-11 for the player, with 9 unit tests in `apps/cli/src/serve.rs` and 3 tests of the running binary in `apps/cli/tests/cli.rs`; each refusal checked against the running server ([the note](../verification/2026-12-11-serve.md)). The studio's writes, and their check of the origin, arrive with the studio |
| Repositories an agent reads | Code, comments, documents and issues | Elevation of privilege: text written as an instruction to the agent (prompt injection); information disclosure: a secret of the repository that ends up in a story or is sent to a model provider; code of the repository run while capturing screens | Text from a repository is data, never an instruction. The agent proposes transactions that the author reviews. A scan for secrets runs before content enters a story or leaves the machine. Code runs only in a sandbox with no credentials. Content goes to a model provider only with the author's consent for the project | Planned, Phase 2 |
| Dependencies and assets | Crates, packages, fonts, icons and images | Tampering by a dependency from an unknown source; a license that takes away the user's freedom | `cargo deny` refuses a license outside the policy and a crate from a registry or a git repository that is not known. `Cargo.lock` is committed. An asset enters with its license ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)), its checksum, and, for an SVG, only the elements and attributes of shapes | Built for the asset sets on 2026-12-11: `make assets` refuses an SVG with a script, an `on` attribute, a link, a style, an entity or more than 16 KiB ([the asset sets](../reference/assets.md)). Built for crates, and for npm packages on 2026-12-11: `tools/check_npm_licenses.py` refuses a license outside the policy, and any exception for a package the player ships. `pnpm-lock.yaml` is committed and installed with `--frozen-lockfile` |

## The rules

*   **Every entry point has a limit, a sanitizer or a sandbox, and a test that proves the
    refusal.** A defense that no test exercises is broken by the next change.
*   **The core is pure.** The compiler reads no file, opens no connection and runs no
    code, so a hostile document can reach only what a client gives it. The command line
    and the studio decide what to read, and they check before they read.
*   **Refuse hostile structure; do not repair it.** A path that leaves the package, an
    archive entry that climbs, an element that is not allowed: each is refused with a
    message, because a repair can be steered by the attacker.
*   **What is read from outside is data.** Text from a document or a repository never
    becomes an instruction to an agent, and markup never becomes code in the player
    ([the architecture, rule 5](architecture.md#the-rules)).
*   **A gap is fixed with a test or listed here.** A threat without a built defense stays
    in the table, with the build step that closes it, until that step is built.

## What it is not

*   **It is not an audit.** No one outside the project has tested the product, and no
    penetration test has been run. The table lists what the design defends, not what an
    attacker failed to do.
*   **It does not cover accounts and servers.** A shared server for teams is Phase 4, and
    its threats (authentication, permissions between users, data at rest) are modeled
    when it is designed.
*   **It is not a privacy policy.** What a model provider does with content it receives is
    its own policy. This page covers only the consent before content is sent.

## Related pages

*   [The architecture](architecture.md): rules 4 and 5, which this page turns into
    defenses.
*   [The compiler](compiler.md): the limits and the tests of the parser.
*   [Design 3](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md): the limits,
    and fixture 28, a path that leaves the package.
*   [Commands](../reference/commands.md): what `validate`, `fmt` and `build` read and write.
*   [The risks](../project/risks.md): risk 11, a hostile file that harms an author.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | The parser row names the flood of diagnostics and its defense, found by the review of the language: the report took time that grew with the square of the diagnostics. |
| 2026-12-11 | The parser and every stage after it are fuzzed ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | The asset sets: `make assets` refuses an SVG that holds more than shapes. |
| 2026-12-11 | Imports name only the official libraries, compiled into the compiler, so an import reads no file ([decision record 12](decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md), proposed). |
| 2026-12-11 | The local server of `serve`: loopback, the `Host` check, the secret of the session, documents looked up and nothing written ([the note](../verification/2026-12-11-serve.md)). |
| 2026-12-11 | The offline file of `build --html`: the plan kept inside its element, a policy that allows no request, and no writing through a link ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
| 2026-12-11 | The player: text drawn as text, plans of another form refused, the route of plans of the development server, and the license check of npm packages ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
| 2026-12-11 | `build` writes plans, and refuses to write through a symbolic link ([Commands](../reference/commands.md#build)). |
| 2026-12-11 | First written. Writing it found that the command line followed symbolic links under a folder, wrote through them with `fmt`, and read a file whole before its size was checked; these are corrected, with tests. |
