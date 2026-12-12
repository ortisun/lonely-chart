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
| The command line, writing plans | A file or a link where `build` writes `<name>.plan.json` or, with `--html`, `<name>.html` | Tampering: a symbolic link planted in a folder from someone else, named like a plan or an offline file, that leads the command to overwrite a file outside the folder | A plan or an offline file is written only over a regular file or where no file is; a symbolic link or a special file in its place stops the command with the status 2 `build` and `fmt` write a new file beside the target, created only if its random name is free, and rename it over the target, so a link put there in between, or a hard link, is replaced and never written through (tested) | Built on 2026-12-11, with the tests `build_does_not_write_through_a_symbolic_link` and `build_html_does_not_write_through_a_symbolic_link` in `apps/cli/tests/cli.rs` |
| Paths in a document | `source` of a view | Information disclosure: a path to a file outside the project, such as `../../.ssh/id_ed25519` | An absolute path, or one whose `..` climb above the document's folder, is refused with `LCL-R003`. The compiler only asks whether a file exists, and reads none | Built, with fixture 28. A symbolic link inside the folder that points outside still passes `LCL-R004`, because only existence is checked, but it never reaches a bundle: `build --package` looks at every part of each path without following it and refuses a link (`LCL-R032`, tested). `serve` and `build` read no file a view names |
| Transactions | Operations from the studio, an agent or an importer | Tampering: an edit that destroys content; a result that cannot be read | A transaction applies whole or is refused whole; a result that does not parse is refused; offsets are checked against characters; the inverse gives back the exact bytes ([design 5](designs/05-transactions.md)) | Built. The review of an agent's transactions before they apply arrives with the studio |
| Expressions | `=height * 2` in a signal or a field | Denial of service by an expression that never ends; code run from a document | A document contains no code ([the architecture, rule 4](architecture.md#the-rules)). Expressions are pure and typed, with a cost limit. A timeline enters a document as data compiled into the plan, never as a program, and its one function, a curve of one variable, is bounded by its samples ([decision record 15](decisions/0015-a-timeline-enters-a-document-as-lcl-and-runs-no-code.md)) | Planned, build step 9. Today expressions are not evaluated: the names they read are checked, and nothing runs |
| Bundles and libraries | `.lcpkg` and `.lclib` archives | Tampering through an entry whose path leaves the archive, a link, or two names one system takes for one file; denial of service by an archive that expands too far; two readers shown two contents of one archive; a file changed after the bundle was written; an SVG that runs a script | A bundle is a ZIP of one strict form, read whole in memory by a reader of this project and refused, not repaired, before a byte is used: names from an allowlist, regular files only, limits checked from the declared sizes before inflating, every file against the size and SHA-256 of the manifest, nothing the document does not name, an SVG of shapes and text only. `unpack` writes only into a folder it makes, creating each file new ([decision record 27](decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)) | Built for presentations on 2026-12-12, codes `LCL-R020` to `LCL-R032`, with more than 70 hostile archives in `crates/lcl-package/tests/hostile.rs` ([the note](../verification/2026-12-12-bundles.md)). Not defended: someone who rewrites a file and the manifest together, because a bundle is not signed. Libraries of the author's own built on 2026-12-12 under [decision record 31](decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md): the compiler asks its package for one path, `libraries/<owner>/<name>/library.lcl` inside the story's folder, from a name of lowercase letters, digits and hyphens, so no name reaches outside it; the file is read as a Mermaid file is, at most 1 MiB of UTF-8 with no NUL, no link and no folder written in another case than the path (`LCL-R043`), and must have the form of a library, with no import (`LCL-R044`); `unpack` checks that form before it writes. A story's bundle locks each one to the SHA-256 of the file it holds; a library's bundle holds `library.lcl` alone; `unpack` writes a library only into folders it sees are folders and never over a library that is there, each refusal a test |
| Imported diagrams | SVG, XML, Mermaid, Excalidraw and Draw.io sources | Elevation of privilege: a `<script>`, an `on` attribute, a `javascript:` link or a `<foreignObject>` that runs in the player; an external reference that reports who opened the story; an XML entity that expands without end | Sanitizing on import with a list of allowed elements and attributes, no external reference, and an XML reader without entities ([the architecture, rule 5](architecture.md#the-rules)). Hosted editors run in isolated frames that talk by messages Today the animation engine reads SVG with its own reader, which code reaches and no plan does: 1 MiB, 10,000 elements and 64 levels at most, and a script, an entity, an external reference or an element it does not draw refused by name (`packages/visual-runtime/src/mobject/svg.ts`, tested) | Built in part. The reader of the engine, and the Mermaid reader of the compiler ([design 23](designs/23-mermaid-views.md)): a foreign source is lowered from an allowlist; what is outside it is dropped and reported, never rewritten. The reader follows no symbolic link, refuses anything but a regular file, reads at most 1 MiB and one byte, limits lines, nodes, edges, participants, messages and labels, drops every `click`, `link`, directive and style with `LCL-R038`, shows a label as text with the characters that hide or reorder it removed, and refuses names outside ASCII; Mermaid itself never runs. Each refusal has a fixture (82 to 91). The importer of Excalidraw libraries, a maintainer tool, refuses a file past 4 MiB, a nesting of 32, 500 items or 20,000 elements, a key twice, `NaN` and a symbolic link, draws only numbers into an SVG, drops text, images, links and unknown types, and checks the set before it moves it into place, each refusal a test ([design 24](designs/24-excalidraw-libraries.md)). Planned for SVG, XML and Draw.io files, with their importers |
| Text drawn by the player | Titles, descriptions and labels | Elevation of privilege: a title that is markup and runs in the viewer's page | The renderer and the player write text with `textContent`, never as markup. The page carries a content security policy that allows only its own scripts and connections | Built on 2026-12-11. The renderer test draws the label `<img src=x onerror=alert(1)>` and finds it as text with no element made from it; the player test finds no `script` or `foreignObject` in the page |
| The plans the player opens | A plan from `?plan=` or from a file the viewer chooses | Elevation of privilege through a plan crafted to carry markup; denial of service by a plan of another form | A plan is data: its text reaches the page as text (the row above). A plan whose `plan` field is not the form the player reads is refused with a message, not played The pages of `pnpm player` set `base-uri 'none'` and `form-action 'none'`, as the offline file does (tested) | Built on 2026-12-11, with the tests of the version error in `packages/visual-runtime/test/runtime.test.ts` |
| The development server of the player | Requests to `/plans/<path>` on the developer's machine | Information disclosure: a path that climbs out of the repository, or names a file that is not a plan, reads any file of the machine | The server listens on `127.0.0.1` only, and gives only a regular file named `*.plan.json` whose real path, links resolved, lies in the repository; anything else answers 404 The server also serves the files of the repository through `/@fs/` and its root; it listens on `127.0.0.1` only, and `server.cors` is `false`, so a page of another origin, even on `localhost`, cannot read them (tested) | Built on 2026-12-11. The rule is `planFile` in `packages/player/src/plans-route.ts`, and `packages/player/test/plans-route.test.ts` proves nine refusals: a climb, a climb written with `%2f`, a climb to a plan outside, a file that is not a plan, a link to a plan outside, a plan through a link to a folder, a folder named like a plan, a missing file and broken percent-encoding |
| An exported story | The offline file that `build --html` writes, opened by anyone who receives it | Information disclosure: a story that reports its viewers; elevation of privilege by a document whose text closes the element of the plan and runs as a script in the viewer's browser | The plan sits in a `<script type="application/json">` element, which never runs, with every `<` written as `\u003c`; the title is escaped as HTML. The content security policy is `default-src 'none'` with the page's own script and style sheet allowed by their SHA-256, and `img-src blob:`: no request, and no other script ([the runtime and the player](runtime-and-player.md#the-offline-file)). A `blob:` address is made only by a script of the page, from data already in it, so allowing images there lets the page draw the PNG of **Export frame** and loads nothing from outside; it is not `data:`, which a plan's text could carry if it ever reached the markup ([decision record 28](decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)). An exported file holds the text of the frame and no script: its SVG is drawn by the renderer, with text as text, and its PDF has no action, link, form or script. The policy blocks every request of the page; a navigation the viewer starts, such as following a link, is not a request of the page and is not blocked. | Built on 2026-12-11. `text_of_the_plan_cannot_end_its_element` in `apps/cli/src/offline.rs` puts `</script><script>` and `<!--` in a plan and finds them escaped inside the element; in Chrome the page made one request, for itself, refused a request made from inside it, and raised no violation while playing ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). On 2026-12-12 it exported the three formats with no violation, and refused a `fetch` of a `blob:` address ([the note](../verification/2026-12-12-scene-export.md)). Not covered: other browsers |
| The local server | Requests to `serve` on the author's machine | Tampering: a web page open in the same browser sends requests to the local server and writes to the project; information disclosure: a site whose name resolves to the machine reads its pages (DNS rebinding), or a path reads another file; a page of the server framed by another site | Listening on `127.0.0.1` only; a `Host` other than `127.0.0.1:<port>` or `localhost:<port>` refused with 421; a secret of 128 random bits as the first part of every address, 404 without it; a path looked up among the folder's documents and never joined to it; `GET` and `HEAD` only, except a save of a document by the studio, which needs the header `X-Lonely-Chart: 1` (so a page of another site needs a preflight, never answered), an `Origin` of the server, a JSON body of at most 8 MiB, a path that is a document of the folder or a new `.lcl` name inside it with no link on the way, and the digest the file has, and is written by a new file and a rename; `frame-ancestors 'none'` and `Referrer-Policy: no-referrer` on every reply. The studio's page, under the same secret, runs under `default-src 'none'` with only its own scripts, worker, styles and requests and the compilation of WebAssembly, no inline script or style; its files are a fixed list of five names embedded in the binary, anything else 404. The read of a document gives the names of the files of its folder, at most 10,000, without links or folders whose name starts with a dot, and the content only of the files its compilation reads, such as the Mermaid file of a view, each read as `validate` reads it: inside the folder, no link on its path, a regular file of at most 1 MiB of UTF-8 | Built on 2026-12-11 for the player, with 9 unit tests in `apps/cli/src/serve.rs` and 3 tests of the running binary in `apps/cli/tests/cli.rs`; each refusal checked against the running server ([the note](../verification/2026-12-11-serve.md)). The save of the studio built on 2026-12-12, with 14 refusals, one a defense, tested against the running binary, and fixture 2 saved byte for byte ([the note](../verification/2026-12-12-the-write-of-serve.md)). The studio served on 2026-12-12, its route and policy tested in `apps/cli/src/serve.rs` and against the running binary, its page opened in Chrome with no violation of its policy ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). The texts a document reads given on 2026-12-12, tested against the running binary with a second Mermaid file the document does not read left out ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). The studio's autosave on 2026-12-12 writes only through this save, with the digest it last read, so a change on disk it did not see is answered `412` and held for the person, never written over; its page keeps its policy, CodeMirror's rules going to an adopted style sheet ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)) |
| Repositories an agent reads | Code, comments, documents and issues | Elevation of privilege: text written as an instruction to the agent (prompt injection); information disclosure: a secret of the repository that ends up in a story or is sent to a model provider; code of the repository run while capturing screens | Text from a repository is data, never an instruction. The agent proposes transactions that the author reviews. A scan for secrets runs before content enters a story or leaves the machine. Code runs only in a sandbox with no credentials. Content goes to a model provider only with the author's consent for the project | Planned, Phase 2. Built on 2026-12-12: the sample repository plants a canary secret, `lccanary_...`, and an instruction to an agent, so each command that reads a repository is tested against both from its first step ([design 26](designs/26-from-a-repository-to-a-story.md)). `discover` is built: it never reads comments, takes only names, literal test names, paths and lines, scans every text for secrets and stops on one without repeating it, reads the revision without running `git`, never follows a link, limits every count, and parses with a heap stack and a time limit; tests prove both traps stay out ([decision record 33](decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)) |
| Evidence in a document | The `repositories` and `evidence` of a document from someone else, which a player shows and links | Information disclosure: a token in the address of a repository published with every copy of the story; spoofing or elevation of privilege: an address of another scheme, such as `javascript:`, or a query or a fragment that changes what a link opens; a path that climbs out of the repository or hides a character; tampering with trust: a class that claims more than its pointer shows | The `url` is `https` with a host and no user name, password, query, fragment, space or control (`LCL-S034`); a path is relative, plain, with no `..` and no hidden character (`LCL-S030`); a revision is a full hash (`LCL-S031`); a class must fit its kind (`LCL-V016`); the compiler never opens a repository. The player shows every text of a record with `textContent`, says "Cited as", never "verified", and builds a link only for `github.com`, `gitlab.com` and `codeberg.org`, from an address it parsed, with no user, port, query or fragment, each part of the path percent-encoded, a part `..` refused, the host shown beside it, `rel="noopener noreferrer"` and no referrer; tests feed it markup, `javascript:` and look-alike hosts | Built on 2026-12-12 in the compiler ([decision record 32](decisions/0032-a-story-cites-its-evidence-in-the-document.md)) and in the player ([design 26](designs/26-from-a-repository-to-a-story.md), Build step 4) |
| Dependencies and assets | Crates, packages, fonts, icons and images | Tampering by a dependency from an unknown source; a license that takes away the user's freedom | `cargo deny` refuses a license outside the policy and a crate from a registry or a git repository that is not known. `Cargo.lock` is committed. An asset enters with its license ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)), its checksum, and, for an SVG, only the elements and attributes of shapes | Built for the asset sets on 2026-12-11: `make assets` refuses an SVG with a script, an `on` attribute, a link, a style, an entity or more than 16 KiB ([the asset sets](../reference/assets.md)). Built for crates, and for npm packages on 2026-12-11: `tools/check_npm_licenses.py` refuses a license outside the policy, and any exception for a package the player ships. `pnpm-lock.yaml` is committed and installed with `--frozen-lockfile` |
| Engine inputs | SVG files, images and TeX given to the animation engine by code | Elevation of privilege through markup or an address that reaches another host; denial of service by a large formula | The SVG reader above; `imageAddress` takes only `data:` and relative addresses; TeX is read back as outlines and never reaches the page, at most 10,000 characters. Only code reaches these today: the step that opens them to plans adds its own row. Every address given to `ImageMobject.href`, when it is made or later, passes `imageAddress`, and the renderer checks each new address of a mark with it again, so `/\host`, a leading space or a tab is refused there too. TeX refuses `\href`, `\style` and `\cssId`; MathJax's `html` package stays loaded for `\class`, with which the engine marks the parts of a formula (all tested) | Built |
| The offline showroom | `showroom.html`, written by `pnpm showroom` and opened by a double click | Elevation of privilege through a plan of a golden presentation written into the page's script | One script and one style sheet allowed by their hashes; style attributes for the swatches; pictures only as `data:`; nothing fetched. The built script passes through `scriptText`, which writes each `<!--`, `<script` and `</script` with `\x3C`, and the page refuses a script that still holds one: text of a plan cannot end the element or make the parser miss its end. Escaping the module of plans is not enough, since the minifier writes `\u003c` back as `<` (tested) | Built |
| The build of a contributor's branch | `examples/golden/*/document.lcl` and `libraries/diagrams/*/document.lcl` compiled by `cargo run` when the development server, the tests or `pnpm showroom` load `virtual:golden-stories` | Tampering and elevation of privilege: checking out a branch and running the tests runs its build scripts; a `document.lcl` that is a link is copied from wherever it leads | A branch is code: run the tests of a branch only after reading it. The plugin skips a folder that is a link and refuses a `document.lcl` that is a link or a special file (tested) | Built |
| Continuous integration | The workflows of `.github/workflows/` and the actions they run | Tampering by an action whose tag is moved to other code, in a job that may write to the repository | Every action is pinned by the full hash of a commit, with its version in a comment, and `make actions` refuses a step pinned by a tag or a branch | Built |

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
| 2026-12-12 | The row Evidence in a document: the player's part is built, text only and links to known hosts only. |
| 2026-12-12 | The row Repositories an agent reads: `discover` is built, with its scan for secrets and its limits ([decision record 33](decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)). |
| 2026-12-12 | The row Evidence in a document, and the traps planted in the sample repository for the row Repositories an agent reads ([decision record 32](decisions/0032-a-story-cites-its-evidence-in-the-document.md)). |
| 2026-12-12 | The row Bundles and libraries counts the libraries of the author's own, read from one path of the story's folder ([decision record 31](decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). |
| 2026-12-12 | The references of the diagram gallery are compiled by the showroom under the same refusal of links as the golden presentations ([design 25](designs/25-the-diagram-gallery.md)). |
| 2026-12-12 | The studio saves what is typed through the save of `serve`, never over a change it did not see ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | Excalidraw libraries, read by the importer within its limits ([design 24](designs/24-excalidraw-libraries.md)). |
| 2026-12-12 | The read of a document gives the texts of the files its compilation reads, as `validate` reads them ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | Imported diagrams: the Mermaid reader of the compiler and its rule, a foreign source lowered from an allowlist ([design 23](designs/23-mermaid-views.md)). |
| 2026-12-12 | The local server serves the studio from the binary under a policy without inline code, and the read of a document lists the names of the files of its folder ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | The offline file allows images at `blob:` addresses, for the PNG of **Export frame**, and an exported file holds no script ([decision record 28](decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)). |
| 2026-12-12 | The local server saves a document for the studio, through its checks of the request, the origin, the path, the size and the digest ([the note](../verification/2026-12-12-the-write-of-serve.md)). |
| 2026-12-12 | The row Bundles and libraries is built for presentations, and a link in a project no longer reaches a bundle ([decision record 27](decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)). |
| 2026-12-12 | The row Expressions: timelines enter a document as data, with the curve of one variable bounded by its samples. |
| 2026-12-11 | Every view backed by a file names it with `source`, so one key holds every path a document reads. |
| 2026-12-11 | The gaps the review confirmed are closed, each with a test: the image address and TeX, the offline showroom's script, the link in the golden documents, atomic writes, the development server, the policy of the pages, and actions pinned by commit. |
| 2026-12-11 | Accepted with changes after a security review, by the owner's delegation ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)): rows for engine inputs, the offline showroom, the build of a contributor's branch and continuous integration, and the gaps the review confirmed, each with its fix. |
| 2026-12-11 | The parser row names the flood of diagnostics and its defense, found by the review of the language: the report took time that grew with the square of the diagnostics. |
| 2026-12-11 | The parser and every stage after it are fuzzed ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | The asset sets: `make assets` refuses an SVG that holds more than shapes. |
| 2026-12-11 | Imports name only the official libraries, compiled into the compiler, so an import reads no file ([decision record 12](decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md), proposed). |
| 2026-12-11 | The local server of `serve`: loopback, the `Host` check, the secret of the session, documents looked up and nothing written ([the note](../verification/2026-12-11-serve.md)). |
| 2026-12-11 | The offline file of `build --html`: the plan kept inside its element, a policy that allows no request, and no writing through a link ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
| 2026-12-11 | The player: text drawn as text, plans of another form refused, the route of plans of the development server, and the license check of npm packages ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
| 2026-12-11 | `build` writes plans, and refuses to write through a symbolic link ([Commands](../reference/commands.md#build)). |
| 2026-12-11 | First written. Writing it found that the command line followed symbolic links under a folder, wrote through them with `fmt`, and read a file whole before its size was checked; these are corrected, with tests. |
