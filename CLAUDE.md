# lonely-chart

A tool for explaining complex things as stories over one model. The repository holds the plan,
the checks, the language fixtures in `tests/fixtures/`, the compiler of LCL in `crates/lcl/`
(every pass, the formatter and transactions), its browser build in `crates/lcl-wasm/` loaded by
`packages/compiler`, the command line in `apps/cli/`
with the commands `validate`, `fmt`, `build`, `unpack` and `serve`, the reader and writer of
bundles (`.lcpkg`) in `crates/lcl-package/`, the generated schemas and TypeScript types of the plan and of the compiler's answers in `packages/contracts/`, the player
(`packages/visual-runtime`, `packages/renderer-svg`, `packages/player`, in a pnpm workspace,
with the light and dark themes in `libraries/themes/`), the editor's core in `packages/editor` and
the controls of the studio in `packages/design-system`, the official component libraries in
`libraries/components/`, compiled into the compiler and imported by name, the asset sets in
`libraries/assets/`, checked by `make assets`, and the first golden presentation in
`examples/golden/`. `build --html` writes the offline file, whose template of the player is
generated into `apps/cli/assets/` by `pnpm offline`. The shell of the studio is in
`apps/studio`, built by `pnpm studio` into `apps/cli/assets/studio/` and served by `serve`;
it edits a document in code, selects and moves on the canvas, and saves it; the other canvas
tools are not built yet. Start with
`docs/README.md`.

Run `make check` before a commit: it runs what continuous integration runs. Install the
commit message hook once with `make hooks`.

## Branches, commits and versions

Decided by the owner on 2026-12-10
([decision record 8](docs/architecture/decisions/0008-conventional-commits-semantic-versions-and-gitflow.md)).
The rules in full are in [the development guide](docs/contributing/development.md).

*   **Gitflow.** Work on `feature/<subject>` branches cut from `develop`. `main` receives
    only merges of `release/<version>` and `hotfix/<version>` branches, each with a tag
    `v<version>`. Never commit to `main` or `develop` directly. Finish a feature with
    `git merge --no-ff` into `develop`, after `make check` passes.
*   **A branch and a worktree for every change.** Every feature or fix opens a new branch
    in a new worktree beside the repository,
    `git worktree add -b feature/<subject> ../lc-<subject> develop`, and is worked on only
    there; the main checkout is not switched. After the merge into `develop`, close both: in the
    worktree, now on `develop`, `git branch -d feature/<subject>`; then, from the main
    checkout, `git worktree remove ../lc-<subject>`. The owner
    decided it on 2026-12-12
    ([the brief](docs/project/briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md)).
*   **Conventional Commits.** `<type>(<scope>): <summary>`, with the types and scopes of the
    development guide. A breaking change has `!` and a `BREAKING CHANGE:` footer.
*   **No co-author.** A commit message and a pull request description carry no
    `Co-Authored-By` trailer and no attribution line, even when a tool suggests one. The
    owner decided it on 2026-12-11, and the commit check refuses the trailer.
*   **Semantic Versioning.** The product, the language and each content library carry their
    own version. While the major number is 0, a breaking change raises the minor number.
*   **Releases.** `tools/release.py` computes the version from the commits and drafts
    `CHANGELOG.md` (Keep a Changelog). The owner cuts the release by
    [the release guide](docs/operations/release.md). An agent may run `next` and `notes`,
    which only read.

## Who builds, and the license

*   The owner builds the product alone, with agents. An agent works on a feature branch and
    merges it into `develop` itself when the work is done and `make check` passes. It does
    not merge into `main`, cut a release, push a tag, or accept a proposed decision record. A build step starts with its fixture or test
    ([the roadmap](docs/project/roadmap.md#how-the-work-is-done)).
*   The product is open source under the MIT license, and its own content is under CC0 1.0
    ([decision record 9](docs/architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
    Add only dependencies with a permissive license. A weak copyleft license needs the
    license review first. Never link or bundle GPL or AGPL code, and never add an asset
    with share-alike, non-commercial, no-derivatives or no-repackaging terms. The exceptions
    are the folders of trademarks held outside the project's licenses at the owner's choice:
    `libraries/assets/logos/`, written only by `tools/import_logos.py`
    ([decision record 44](docs/architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)),
    and `aws/`, `azure/`, `gcp/` and `brands/`, the clouds' icons and logos that keep their
    owners' colors, written only by `tools/import_cloud.py`
    ([decision record 46](docs/architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)).

## The skills of the project

Load the skill of the work at hand from `.claude/skills/`. Each one gives the practice that
experts in its field recommend, applied to this project, and points at the pages that hold
the decisions.

| Skill | Load it when |
|---|---|
| `lonely-chart-project-organization` | Starting any task, branching, committing, reviewing, splitting work between agents, releasing |
| `lonely-chart-architecture` | Adding a crate, a package, a plugin, a dependency, a format, a command or a boundary, or writing a design or a decision record |
| `lonely-chart-visual-design` | Changing anything a person sees: themes, tokens, components, diagrams, charts, assets, motion |
| `lonely-chart-documentation` | Implementing a feature, correcting a bug, adding a diagnostic, a command, a key or a crate, or writing any page or doc comment |
| `lonely-chart-ux-patterns` | Designing a flow, a control, a shortcut, an error, a first run, the player, or a usability session |

## The showroom follows every change

**A creation or a correction of what a person sees updates the showroom in the same branch.**
The owner made it a rule on 2026-12-11
([the brief](docs/project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). The showroom,
`packages/player/showroom.html`, shows every golden presentation, every timeline of the
gallery, a specimen of every capability of the animation engine, every asset and both themes.
A new object, animation or camera move gets a specimen in
`packages/player/src/showroom/specimens/<area>.ts`; a correction updates the specimen that
shows the corrected behavior. Golden presentations, assets and color tokens enter by
themselves. The test of the showroom refuses a name of the engine that no specimen shows, and
`make showroom-follow` refuses a branch whose `feat` or `fix` commits of a visible scope
change nothing in the showroom
([what a change shows](docs/contributing/development.md#what-a-change-shows)).

## The plan decides what is built

*   A dependency, a notation, a theme or a service enters when a golden presentation needs
    it ([decision record 7](docs/architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)).
    Name the fixture in the change that adds it, and record the license.
*   A decision record with the status "proposed" is not settled. Ask the owner before
    building on it in a way that is expensive to reverse.
*   Do not describe as built what is not, and add no control or command that does nothing.
*   A folder of [the monorepo](docs/architecture/monorepo.md) is created when its first real
    content arrives.

## The documents follow one standard

**A feature or a correction is not done until its documents are written, and they are
rich.** The owner made it a rule on 2026-12-11
([the brief](docs/project/briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)).
Load the `lonely-chart-documentation` skill, and write in the same branch what
[the documentation standard, "What a change documents"](docs/contributing/documentation-standard.md#what-a-change-documents)
asks for the kind of change: the guide page with a worked example that was run, the complete
reference entry, the concept page with a diagram, the documentation of every public item
with examples that `cargo test` runs, the glossary words, a verification note for a figure.
A correction rewrites the sentences that described the wrong behavior and adds a test. A
refactoring updates the pages it makes wrong. `make check` refuses a branch whose `feat`,
`fix` or `perf` commits change no page, public code without documentation, and a
diagnostic without its entry in the reference.

*   **Two orders, kept apart.** The living pages (`docs/overview/`, `docs/guide/<area>/`,
    `docs/reference/`, `docs/operations/`, the concept pages of `docs/architecture/`, the
    roadmap and the risks) describe the system as it is now. The records
    (`docs/project/briefs/`, `docs/architecture/designs/`, `docs/architecture/decisions/`,
    `docs/verification/`) carry their day and are not rewritten.
*   **A change goes where its subject is, never at the end.** Edit the page that owns the
    subject so that it reads as if written today, and add a row to its `## History` table.
    No section "Update of <date>", no label "new", no second page beside the first.
*   **Then sweep the related pages:** the folder's index, the glossary, the roadmap, and
    `mkdocs.yml` when a living page was added.
*   **Something measured is a new dated note** in `docs/verification/`. A decision that is
    expensive to reverse is a new decision record.
*   **Every page has a kind, front matter and a template** in `docs/contributing/templates/`.
    Plain words, present tense, a rule with its reason, a claim with its evidence, words in
    full, American spelling, no em dash.
*   **Run the report before a commit that touches `docs/`:**
    `uv run python tools/check_docs.py`, and `--write-timeline` after adding a brief, a
    design, a decision or a note. Leave no finding of your own change.
*   **The report of a task lists the pages it changed,** and says so when it changed none.
