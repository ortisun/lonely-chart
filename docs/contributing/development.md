---
title: "The development guide"
type: guide
area: contributing
date: 2026-12-10
summary: "How a change travels through the repository: the branches of Gitflow, the form of a commit message, and how version numbers are chosen."
---

# The development guide

A change to lonely-chart starts on a branch, is described by commit messages of one form and
ends in a release with a version number. This page gives the branches, the commit format and
the versioning rules that the owner set in
[decision record 8](../architecture/decisions/0008-conventional-commits-semantic-versions-and-gitflow.md).

## Set up the repository

The repository needs `rustup`, which installs the Rust version pinned in
`rust-toolchain.toml` with the target `wasm32-unknown-unknown` for the compiler in the
browser, `uv` for the Python tools, `cargo-deny` for the license check
(`cargo install cargo-deny`), and for the TypeScript packages Node 22 or later with pnpm
10.26.1, the version that `packageManager` in `package.json` names (`corepack enable`
installs it), and Google Chrome for [the browser playthrough](../architecture/runtime-and-player.md#the-browser-playthrough),
found at its usual place or named in `LONELY_CHART_CHROME`; without it that test is skipped
on your machine, never in continuous integration. `make check` installs the npm packages from `pnpm-lock.yaml`; to work on the
player, run `pnpm install` once and `pnpm player`
([Play a story](../guide/player/play-a-story.md)). After a change to the player, run
`pnpm offline` so that the command line carries the new player in the offline file, and
commit `apps/cli/assets/offline-player.html` with the change. After a change to the answers
of `crates/lcl-wasm`, write their schema again with
`LCL_WRITE_SCHEMA=1 cargo test -p lcl-wasm --test schema`, then the TypeScript types with
`pnpm contracts`, and commit both
([the compiler in the browser](../reference/compiler.md#crateslcl-wasm)).

1.  Install the hook that checks commit messages, once after cloning.

    ```bash
    make hooks
    ```

2.  Before opening a pull request, run what continuous integration runs.

    ```bash
    make check
    ```

    ```text
    cargo fmt --all --check
    cargo clippy --workspace --all-targets -- -D warnings
    cargo clippy -p lcl-wasm --target wasm32-unknown-unknown -- -D warnings
    cargo test --workspace
    ...
    uv run --with pytest --with ruamel.yaml==0.19.1 python -m pytest -q tools
    107 passed in 1.55s
    pnpm install --frozen-lockfile --silent
    pnpm -s contracts:check
    packages/contracts/src/plan.ts matches plan.schema.json.
    packages/contracts/src/compiler.ts matches compiler.schema.json.
    pnpm -s offline:check
    apps/cli/assets/offline-player.html matches the player.
    pnpm -s tokens:check
    pnpm -s studio:check
    apps/cli/assets/studio matches the studio.
    pnpm -s typecheck
    pnpm -s test
    ...
          Tests  95 passed (95)
    uv run python tools/check_npm_licenses.py
    Checked 79 npm packages: every license is allowed.
    cargo deny check
    advisories ok, bans ok, licenses ok, sources ok
    uv run python tools/check_actions.py
    Checked 2 workflows: no problems.
    uv run python tools/check_docs.py --strict
    221 pages (12 brief, 10 concept, 27 decision, 18 design, 35 guide, 20 index, 2 plan, 74 record, 14 reference, 1 standard, 8 template)
    0 findings in 0 pages
    RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps
    ...
    uv run python tools/check_docs_follow.py --range "<base>..HEAD"
    uv run --with ruamel.yaml==0.19.1 python tools/check_fixtures.py --yaml --reference --locations
    116 fixtures, 103 in XML and 13 in YAML, 125 files of XML located, 0 problems
    cargo run -q -p lonely-chart -- validate libraries
    Checked 1 file: no problems.
    cargo run -q -p lonely-chart -- fmt --check libraries
    Checked 1 file: every one is in the canonical form.
    cargo run -q -p lonely-chart -- validate examples
    Checked 1 file: no problems.
    cargo run -q -p lonely-chart -- fmt --check examples
    Checked 1 file: every one is in the canonical form.
    uv run --with ruamel.yaml==0.19.1 python tools/check_content.py --reference docs/reference/assets.md
    Checked 3 asset sets with 28 assets: no problems.
    cd examples/repositories/payment-platform && node --test
    ...
    ℹ pass 19
    pnpm exec tsc -p examples/repositories/payment-platform/tsconfig.json
    The compiler and its WebAssembly build depend on no crate of discovery.
    ```

`make help` lists the other commands. `make fuzz` runs the fuzzer of the compiler for
200,000 mutants, about a minute; give `LCL_FUZZ_SEED=<number>` to run a failure again.

Continuous integration (`.github/workflows/ci.yml`) runs on every pull request and on every
push to `main` and `develop`.

| Job | What it refuses |
|---|---|
| `rust` | Unformatted code, a clippy warning, natively or for the browser, a public item without documentation, a failing test or example of the documentation, a mutant of a fixture that panics the compiler, gives two answers or that the formatter changes (1,500 a run, from a fixed seed; [the fuzzer](../architecture/compiler.md#the-rules)), a broken link in the documentation of the code, a skill of the kit for agents without its front matter, its sections or one of its four rules, or that names a tool the server does not offer (`make agent-kit`, [the kit](../reference/agent-tools.md#the-kit-for-agents)), a document under `libraries/` or `examples/` with a diagnostic or not in the canonical form (`make content`), and a dependency of the compiler or its WebAssembly build on Tree-sitter, `cc` or `lcl-discover` (`make boundaries`, [decision record 33](../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)) |
| `typescript` | TypeScript types that differ from the schemas of the plan, of the compiler's answers and of a proposal (`pnpm contracts:check`), a template of the offline file that differs from the player (`pnpm offline:check`), a CSS file of the tokens that differs from the themes (`pnpm tokens:check`), an embedded studio that differs from its sources (`pnpm studio:check`), a type error, a failing test of the runtime, the renderer, the player or the compiler in the browser, which compares its answers with the native ones, a golden presentation that does not play to its end and back with the frames of `packages/player/test/golden/` ([the golden playthrough](../architecture/runtime-and-player.md#the-golden-playthrough)), a state of the page that breaks [the accessibility checks](../architecture/runtime-and-player.md#the-accessibility-checks), an offline file that in Google Chrome asks for anything, reports an error, does not play to its end and back, lets a label out of its shape or a text below its contrast ([the browser playthrough](../architecture/runtime-and-player.md#the-browser-playthrough)), an npm package whose license is outside the policy (`tools/check_npm_licenses.py`), and a sample repository of `examples/repositories/` whose tests fail or whose types do not check (`make repositories`, [design 26](../architecture/designs/26-from-a-repository-to-a-story.md)). The tests build their plans with the command line and the compiler's WebAssembly module, so the job installs Rust and its WebAssembly target too |
| `licenses` | A Rust dependency whose license is not in `deny.toml`, a known security advisory, a crate from an unknown source. The list in `deny.toml` is the policy of [decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md) |
| `tools-and-docs` | A failing test of the tools, a step of a workflow that runs an action by a tag or a branch instead of the full hash of a commit (`make actions`: write `uses: <action>@<40 hexadecimal characters> # <version>`, since whoever controls an action can move its tag), a finding of the documentation standard, an asset set that breaks [rule 2 of the monorepo](../architecture/monorepo.md#the-rules) (`make assets`), a language fixture whose span misses its text, whose code is not in the registry, or whose valid document of YAML is not YAML 1.2 ([design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)), a file of XML under `tests/` or `examples/` whose `xsi:schemaLocation` misses the XSD of the checkout ([the fixtures](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures)), a code without its entry in [the reference of diagnostics](../reference/diagnostics.md) |
| `commits` | A commit of the pull request whose message breaks [the rules of commit messages](#the-commit-messages), and a pull request with a `feat`, `fix` or `perf` commit that changes no page under `docs/` ([what a change documents](documentation-standard.md#what-a-change-documents)) |
| `release` | A pull request into `main` whose `Cargo.toml` or `CHANGELOG.md` does not carry the version of its branch ([the release guide](../operations/release.md)) |
| `gitflow` | A pull request from a branch that may not merge into its target, by the table of [the branches](#the-branches) |

## The skills for agents

Agents load the skills of the project from `.claude/skills/`, and a person can read them as
checklists. Each skill gives the practice that experts in its field recommend, with its
sources, and points at the pages that hold this project's decisions instead of repeating
them.

| Skill | What it covers |
|---|---|
| `lonely-chart-project-organization` | The path of a task: fixture first, branch, small batches, commits, what done means, review, several agents, release |
| `lonely-chart-architecture` | Decision records, C4 diagrams, quality scenarios, rules turned into checks, deep modules, a pure core, adapters behind ports, hostile input |
| `lonely-chart-visual-design` | Tokens and themes, color and contrast, type, layout, diagrams, charts, icons, motion |
| `lonely-chart-documentation` | What each kind of change documents, and how to write rich tutorials, guides, references, concepts, diagnostics and code documentation, after Diátaxis, the Google and Microsoft style guides, *Docs for Developers* and the Rust API guidelines |
| `lonely-chart-ux-patterns` | The usability heuristics, direct manipulation on the canvas, undo, errors, first run, accessibility, learning principles for stories, usability sessions |

These skills teach the agents that build lonely-chart. The skills of `apps/agent-kit/` are
another thing: content, under CC0 1.0, for the agents of the people who use lonely-chart.
They are never copied into `.claude/skills/`, and `make agent-kit` holds them to their rules
([the kit](../reference/agent-tools.md#the-kit-for-agents)).

A pull request uses `.github/pull_request_template.md`, which asks for the same evidence.

## The branches

The repository follows Gitflow.

| Branch | Starts from | Merges into | Holds |
|---|---|---|---|
| `main` | | | Released versions only. Every commit on it is a merge with a version tag |
| `develop` | `main`, once | | The next release. It always builds and passes the checks |
| `feature/<subject>` | `develop` | `develop` | One change: a feature, a correction, a document |
| `release/<version>` | `develop` | `main` and `develop` | The preparation of a version: the number, the notes, corrections found while testing |
| `hotfix/<version>` | `main` | `main` and `develop` | A correction to a released version that cannot wait for the next release |

A branch name uses lowercase words joined by hyphens: `feature/lossless-parser`,
`release/0.2.0`, `hotfix/0.2.1`.

### Work on a change

Every change, a feature or a correction, gets a new branch in a worktree of its own, and the
worktree and the branch are removed once the branch is merged
([the owner's rule](../project/briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md)).
Several agents work on the repository at once; in a worktree of its own, a switch, a merge
or a build of one cannot change the files another is reading.

1.  Start from `develop`, in a new worktree beside the repository, named `lc-<subject>`
    after the branch. Work, commit and run the checks there, and leave the main checkout on
    the branch it is on.

    ```bash
    git fetch
    git worktree add -b feature/<subject> ../lc-<subject> develop
    cd ../lc-<subject>
    ```

    A `hotfix/<version>` branch gets its worktree the same way, from `main`:
    `git worktree add -b hotfix/<version> ../lc-hotfix-<version> main`.
2.  Commit in small steps, each with a message in the form of the next section. When the
    change means a golden presentation to look different at a checkpoint, write the new
    frames and read their difference before committing it:

    ```bash
    pnpm vitest run packages/player/test/golden.test.ts -u
    git diff packages/player/test/golden/
    ```

    A difference that the change did not mean is a fault of the change.
3.  Write the documents the change needs, in the same branch: a feature and a correction
    are not done without them
    ([what a change documents](documentation-standard.md#what-a-change-documents)). Then
    commit and run `make check`, which refuses a branch whose `feat`, `fix` or `perf`
    commits change no page (`make docs-follow`).
4.  Show the change in the showroom, in the same branch
    ([what a change shows](#what-a-change-shows)).
5.  Finish the feature into `develop` with a merge commit, then remove its worktree and
    delete its branch. The owner or the agent that did the work may do it
    ([the owner's instruction](../project/briefs/2026-12-11-the-owner-lets-agents-merge-into-develop.md)).
    Once the branch is on GitHub, the merge goes through a pull request into `develop`.

    ```bash
    # in ../lc-<subject>, with everything committed
    git switch develop
    git merge --no-ff feature/<subject>
    make check
    git branch -d feature/<subject>
    cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."   # the main checkout
    git worktree remove ../lc-<subject>
    ```

    The branch is deleted inside the feature's worktree, while it is on `develop`:
    `git branch -d` deletes only a branch merged into the branch checked out where it runs,
    so in a checkout on another feature branch it refuses even a merged one. Never reach for
    `-D` instead. `git worktree remove` refuses a folder with changes not committed, which
    protects them, and `git worktree prune` forgets a worktree whose folder was deleted by
    hand.

    Git refuses `git switch develop` when another worktree has `develop` checked out:
    `git worktree list` names it. Merge in that worktree only when it is on `develop` and
    `git status` shows nothing to commit, delete the branch there, then remove the feature's
    worktree.

### What a change shows

The showroom is the page that shows everything the product can do
([browse the showroom](../guide/player/browse-the-showroom.md)). The owner made it a rule on
2026-12-11 that it follows every creation and every correction
([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)), so that one
page always shows the product as it is.

| The change | What it does to the showroom |
|---|---|
| A new object, animation or camera move of the animation engine | A specimen in `packages/player/src/showroom/specimens/<area>.ts` that uses it and names it in `shows` |
| A correction of how the engine, the renderer or the player draws or plays | The specimen that shows the corrected behavior, updated so it shows it right, or a new one |
| A new timeline of the gallery | Nothing more: the showroom lists the gallery |
| A new golden presentation or asset | Nothing more: the showroom reads `examples/golden/` and `libraries/assets/` |
| A new color token of a theme | Nothing more: the showroom reads the token files |

Two checks hold the rule. The test `packages/player/test/showroom.test.ts` refuses a name of
the engine that no specimen shows, unless `EXEMPT` gives the reason it needs none.
`make showroom-follow` refuses a branch whose `feat` or `fix` commits of a scope a person
sees (`runtime`, `renderer`, `player`, `libraries`, `examples`, `studio`, `editor`,
`design-system`, `domains`, `adapters`) change nothing under
`packages/player/src/showroom/`, unless every file they change is a page, an asset or a
golden presentation. On a branch `feature/x` whose one commit, `fix(renderer): close the
path`, changes a file of the renderer and nothing in the showroom, the check says:

```bash
uv run python tools/check_showroom_follow.py --range develop..feature/x
```

```text
948f41e130 fix(renderer): close the path: the range changes nothing under packages/player/src/showroom/. Add or update the entry of the showroom that shows it (docs/contributing/development.md#what-a-change-shows)
```

A commit with no scope, for a change across several parts, is not seen by the check: the
author shows it in the showroom all the same.

### Release a version and repair one

A release starts `release/<version>` from `develop`, where `tools/release.py` writes the
version into `Cargo.toml` and drafts the section of `CHANGELOG.md` from the commits. It ends
with a merge into `main`, the tag `v<version>`, and a merge back into `develop`. A hotfix
starts `hotfix/<version>` from `main` and ends the same way. The owner does both; the steps,
the checks and the commands are in [the release guide](../operations/release.md).

## The commit messages

A commit message follows Conventional Commits 1.0.0.

```text
<type>(<scope>): <summary>

<body: what changed and why, when the summary is not enough>

<footers>
```

The summary is in the imperative and starts in lowercase (an acronym such as `SVG` may open
it), and it has no final period. The first line fits in 72 characters. A blank line separates
it from the body. The hook and continuous integration refuse a message that breaks one of
these rules, through `tools/check_commits.py`. A merge commit written by Git is accepted as
it is.

A message names no co-author: it has no `Co-Authored-By` trailer and no attribution line,
and neither has the description of a pull request. The check refuses the trailer
([the owner's instruction](../project/briefs/2026-12-11-the-owner-lets-agents-merge-into-develop.md)).

| Type | For | Effect on the version |
|---|---|---|
| `feat` | A new capability for a user of the product, the language or a library | Minor |
| `fix` | A correction of wrong behavior | Patch |
| `perf` | A change that makes something faster with the same behavior | Patch |
| `docs` | Pages under `docs/`, comments, the readme | None |
| `refactor` | A change of structure with the same behavior | None |
| `test` | Tests and fixtures only | None |
| `build` | The build, the dependencies, the toolchains | None |
| `ci` | The workflows of continuous integration | None |
| `chore` | Maintenance that fits none of the above | None |
| `revert` | The reversal of an earlier commit, named in the body | The opposite of what it reverts |

The scope names the part of the repository a reader would look in. The scopes are the names
of [the monorepo](../architecture/monorepo.md): `lcl`, `package`, `cli`, `studio`, `runtime`,
`renderer`, `player`, `editor`, `design-system`, `adapters`, `domains`, `knowledge`,
`repository`, `agent`, `libraries`, `examples`, `docs`, `tools`. A change across several
parts has no scope.

A breaking change has `!` after the type or the scope and a footer that says what breaks and
what to do. The check refuses one without the other:

```text
feat(lcl)!: type every scalar by the schema of its field

BREAKING CHANGE: `title: no` is now the text "no", not the boolean false.
Documents that relied on YAML's guessing need the value the schema expects.
```

More examples:

```text
feat(renderer): morph between two appearances of one entity
fix(lcl): report the span of a dangling reference inside a flow mapping
docs: add the review of the master prompt and the roadmap
test(package): refuse an archive entry whose path leaves the bundle
```

## The versions

A version follows Semantic Versioning 2.0.0: `MAJOR.MINOR.PATCH`.

*   **Major** grows when a release breaks something a user depends on.
*   **Minor** grows when a release adds a capability and breaks nothing.
*   **Patch** grows when a release only corrects.

Until the first release the workspace version is 0.0.0. While the major number is 0 the
product is in initial development: a breaking change raises
the minor number, and the breaking commit is still marked with `!`. Version 1.0.0 is the
first release in which the language, the package formats and the command line are promised
to stay compatible.

Three things carry a version, each for a different reader.

| What | Where the number is | What a break means |
|---|---|---|
| The product: the command line, the studio, the player, and every crate and package of the repository, under one number | The tag on `main`, and the workspace manifests | A command, an option or a programming interface changed or left |
| The language | The first line of a document, `lcl: <major>.<minor>` | A document that was valid is refused or means something else. It has no patch number, because a correction of the compiler changes the product version |
| A content library, an asset set, a theme, a motion library, the kit for agents | Its manifest; for a library of components, the `version` of `document` in its `library.lcl.xml`, and the `version` of each import of it; for an asset set, the attribute `version` of `<manifest>` in its `manifest.xml`; for the kit, the `version` of `apps/agent-kit/.claude-plugin/plugin.json`, with a row in the history of its page | A component, a property, a state, a transition, an asset or a token that documents use changed or left; for the kit, a skill that left or changed its name |

A release of the product states which language versions it reads. A content library states
the language version it needs, in its first line. Until packages exist, the official
libraries of components are compiled into the command line, so a release of the product
carries one version of each ([decision record 12](../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)).

## Limits

*   The workflows of continuous integration and of the release have not yet run on GitHub.
    They were checked by running their commands locally.
*   The pnpm workspace and the license check of JavaScript dependencies are created with
    the first TypeScript package.
*   The repository has no release yet. The first one is 0.1.0, at the end of milestone 1.

## History

| Date | What changed |
|---|---|
| 2026-12-24 | `make agent-kit` checks the kit for agents, which carries a version of its own; the skills of the kit are told apart from the skills of the project. |
| 2026-12-14 | The counts of `make fixtures` with the fixture of drill-downs. |
| 2026-12-13 | The job `typescript` checks the TypeScript type of a proposal against its schema too. |
| 2026-12-13 | The counts of `make fixtures` with the two fixtures of pictures. |
| 2026-12-13 | The counts of `make fixtures` with the three fixtures of hooks. |
| 2026-12-13 | The counts of `make fixtures` with the four fixtures of BPMN views. |
| 2026-12-13 | The counts of `make fixtures` with the four fixtures of Excalidraw views. |
| 2026-12-13 | The counts of `make fixtures` with the six fixtures of Draw.io views. |
| 2026-12-13 | `make fixtures` checks that every file of XML under `tests/` and `examples/` names the XSD of the checkout, and counts the fixtures in each spelling. |
| 2026-12-13 | An asset set carries its version in its `manifest.xml` ([decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-12 | A library of components carries its version in its `library.lcl.xml` ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The branch of a finished feature is deleted in its worktree, on `develop`, before the worktree is removed: elsewhere `git branch -d` refuses it. |
| 2026-12-12 | Every change gets a new branch in a worktree of its own, and the merge ends by removing the worktree and the branch ([the owner's rule](../project/briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md)). |
| 2026-12-12 | `make check` and the job `rust` check that the compiler and its WebAssembly build depend on no crate of discovery (`make boundaries`). |
| 2026-12-12 | `make check` and the job `typescript` run the tests of the sample repository `examples/repositories/payment-platform/` and check its types (`make repositories`, [design 26](../architecture/designs/26-from-a-repository-to-a-story.md)). |
| 2026-12-12 | `make check` and the job `typescript` check that the embedded studio matches its sources (`pnpm studio:check`); after changing the studio or what it bundles, run `pnpm studio`. |
| 2026-12-11 | `make actions` refuses an action of a workflow that is not pinned by the hash of a commit. |
| 2026-12-11 | The job `typescript` and `make check` also write the offline showroom (`pnpm showroom`), which proves that it builds. |
| 2026-12-11 | A creation or a correction of what a person sees updates the showroom: the section "What a change shows", `make showroom-follow` in `make check` and in the job `commits` ([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). |
| 2026-12-11 | Google Chrome joins the setup, for the browser playthrough in the job `typescript` ([the note](../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | The job `rust` runs the fuzzer, and `make fuzz` runs a long one ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | The job `typescript` refuses a state of the page that breaks the accessibility checks ([the note](../verification/2026-12-11-the-accessibility-checks.md)). |
| 2026-12-11 | The golden playthrough: its row in the job `typescript`, and how to write new frames when a change means them ([the note](../verification/2026-12-11-the-golden-playthrough.md)). |
| 2026-12-11 | `make assets` checks the asset sets of `libraries/assets/`, in `make check` and the job `tools-and-docs`; an asset set carries its version in its manifest. |
| 2026-12-11 | `make content` checks `libraries/` as well as `examples/`; a library of components carries its version in its `library.lcl`. |
| 2026-12-11 | The toolchain carries the WebAssembly target; `make lint` also lints `crates/lcl-wasm` for the browser, and the TypeScript tests compare the compiler in the browser with the native one. |
| 2026-12-11 | `make check` and the job `typescript` check that the template of the offline file matches the player (`pnpm offline:check`); after changing the player, run `pnpm offline`. |
| 2026-12-11 | Node and pnpm join the setup; `make check` and the job `typescript` check the TypeScript packages and the licenses of npm packages. |
| 2026-12-11 | `make content` checks the documents under `examples/` ([the monorepo, rule 1](../architecture/monorepo.md#the-rules)). |
| 2026-12-11 | `make check` also refuses public code without documentation, a branch whose features change no page, and a diagnostic without its entry in the reference. The skill `lonely-chart-documentation` ([the owner's rule](../project/briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)). |
| 2026-12-11 | An agent finishes its feature into `develop`, and a commit names no co-author ([the owner's instruction](../project/briefs/2026-12-11-the-owner-lets-agents-merge-into-develop.md)). |
| 2026-12-11 | The skills for agents and the template of a pull request. |
| 2026-12-11 | A release is computed and prepared by `tools/release.py`, with `CHANGELOG.md` and the job `release` ([the release guide](../operations/release.md)). |
| 2026-12-11 | `make check` also checks the language fixtures, with ruamel.yaml as a tool of the check. |
| 2026-12-10 | The setup of the repository: `make check`, the commit message hook, and the checks of continuous integration. |
| 2026-12-10 | First written, from the owner's decision on commits, versions and branches. |
