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

> **Note.** The checks that enforce these rules (a hook for commit messages, the release
> command) are not built. They are part of the repository skeleton of Phase 0 in
> [the roadmap](../project/roadmap.md). Until then the rules are followed by hand.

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

1.  Start from `develop`.

    ```bash
    git switch develop
    git pull
    git switch -c feature/<subject>
    ```

2.  Commit in small steps, each with a message in the form of the next section.
3.  Update the pages that describe what changed
    ([the documentation standard](documentation-standard.md)) and run the checks.
4.  Open a pull request into `develop`.

### Release a version

1.  Create `release/<version>` from `develop`. The version comes from the commits since the
    last tag, by the rules of [the versions](#the-versions).
2.  On that branch, set the version number and write the release notes. Only corrections
    are committed here.
3.  Merge the branch into `main` with a merge commit, and tag the merge `v<version>`.
4.  Merge the branch into `develop`, so that the corrections are not lost.

### Repair a released version

1.  Create `hotfix/<version>` from `main`, with the patch number increased.
2.  Commit the correction with its test.
3.  Merge into `main` with the tag, then into `develop`.

## The commit messages

A commit message follows Conventional Commits 1.0.0.

```text
<type>(<scope>): <summary>

<body: what changed and why, when the summary is not enough>

<footers>
```

The summary is in the imperative, starts in lowercase, has no final period and fits in 72
characters.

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
what to do:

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

While the major number is 0 the product is in initial development: a breaking change raises
the minor number, and the breaking commit is still marked with `!`. Version 1.0.0 is the
first release in which the language, the package formats and the command line are promised
to stay compatible.

Three things carry a version, each for a different reader.

| What | Where the number is | What a break means |
|---|---|---|
| The product: the command line, the studio, the player, and every crate and package of the repository, under one number | The tag on `main`, and the workspace manifests | A command, an option or a programming interface changed or left |
| The language | The first line of a document, `lcl: <major>.<minor>` | A document that was valid is refused or means something else. It has no patch number, because a correction of the compiler changes the product version |
| A content library, a theme, a motion library | Its manifest, and the lockfile of each document that imports it | A component, a property, a state or a token that documents use changed or left |

A release of the product states which language versions it reads. A content library states
the language version it needs.

## Limits

*   The hook, the check in continuous integration and the release command are not built.
*   The repository has no release yet. The first one is 0.1.0, at the end of milestone 1.

## History

| Date | What changed |
|---|---|
| 2026-12-10 | First written, from the owner's decision on commits, versions and branches. |
