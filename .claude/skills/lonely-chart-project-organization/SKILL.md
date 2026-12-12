---
name: lonely-chart-project-organization
description: How work on lonely-chart is organized, from a task to a release. Use at the start of any task in this repository, when choosing what to build next, creating a branch, committing, opening or reviewing a pull request, splitting work between agents, running a spike, reporting the end of a task, or preparing a release. Triggers on "what next", "start a task", "branch", "commit", "pull request", "review", "parallel agents", "spike", "milestone", "release", "changelog", "definition of done".
---

# Project organization for lonely-chart

One owner builds lonely-chart with agents. Agents can write in parallel, and one person
reviews, so the owner's attention is the scarce resource and the work is arranged around it
(`docs/project/roadmap.md`, "How the work is done"). This skill gives the path of a task
from its start to a release, and the practices behind each step.

## Start a task

1.  **Read the rules**: `CLAUDE.md`, then the open milestone or Phase 0 item in
    `docs/project/roadmap.md`, then the design and the build step it belongs to.
2.  **Find or write the fixture first** (Beck, *Test-Driven Development by Example*). A build
    step starts with its fixture or its test: it says what done means before the code
    exists. A fixture that the owner has not reviewed is shown to the owner before the code
    that answers it grows large.
3.  **Check the decision records it rests on.** A record with the status `proposed` is not
    settled: ask before building on it in a way that is expensive to reverse.
4.  **Cut a branch in a worktree of its own**: `feature/<subject>` from `develop`, one
    subject a branch, checked out in a new folder beside the repository, and work only
    there. Finish and merge the branch before starting the next one, so that branches do
    not stack. Other agents work in the main checkout and in their own worktrees at the same
    time; a worktree of one's own keeps a switch or a merge from landing on their work
    (`docs/project/briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md`).

    ```bash
    git worktree add -b feature/<subject> ../lc-<subject> develop
    cd ../lc-<subject>
    ```

## Keep the work small

*   **Small batches** (Reinertsen, *The Principles of Product Development Flow*; Forsgren,
    Humble and Kim, *Accelerate*). A small change is reviewed faster, breaks less and is
    easier to revert. A pull request that a reviewer cannot read in one sitting is split
    (Google, Engineering Practices, "Small CLs").
*   **Limit work in progress** (Anderson, *Kanban*). One milestone is open at a time, and an
    agent holds one branch. Finish before starting.
*   **Time-box a spike** (Singer, *Shape Up*: the appetite). A spike states its question and
    its time first, answers in a dated note in `docs/verification/`, and its code is thrown
    away or promoted on purpose.

## Commit

*   **Conventional Commits** with the types and scopes of
    `docs/contributing/development.md`. The hook refuses a message out of form.
*   **One logical change a commit**, each passing `make check`, so that any commit can be
    reverted alone and `git bisect` works.
*   **The body says why** when the summary cannot. The diff already says what.
*   **No co-author.** No `Co-Authored-By` trailer and no attribution line, in a commit or
    in a pull request, even when a tool suggests one. The check refuses the trailer.

## Finish a feature

Gitflow finishes a feature by merging it into `develop` and deleting it; here the merge
also closes the feature's worktree. The agent that did the work does this itself, without
asking, once its checks pass:

```bash
# in ../lc-<subject>, with everything committed
git switch develop
git merge --no-ff feature/<subject>
make check
git branch -d feature/<subject>
cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
git worktree remove ../lc-<subject>
```

Delete the branch inside the feature's worktree, while it is on `develop`: `git branch -d`
checks the merge against the branch checked out where it runs, so from a checkout on
another feature branch it refuses even a merged branch. Never answer that with `-D`, and
never use `--force` on a worktree with changes that are not committed. If
`git switch develop` is refused because another worktree has `develop` checked out
(`git worktree list` names it), merge there only when it is on `develop` and clean, delete
the branch there, then remove the worktree.

If `make check` fails on `develop` after the merge, repair it on a new feature branch at
once. Once the repository is on GitHub, the merge goes through a pull request into `develop`
with the template, and the pull request carries no attribution either. Merging into `main`,
releasing and tagging stay with the owner.

## Done means

A change is done when all of these hold. The milestone criteria of the roadmap ("What closes
any milestone") add to them.

*   Its fixture or test passes, and `make check` passes.
*   The documents the change needs are written in the same branch, rich and with examples
    that were run: the table "What a change documents" of the documentation standard says
    which (`lonely-chart-documentation` skill). Each page reads as if written today, with a
    row in its history table, and a new record was added to the timeline. `make check`
    refuses a branch whose `feat`, `fix` or `perf` commits change no page.
*   A creation or a correction of what a person sees is shown in the showroom, in the same
    branch: a specimen for a new capability of the engine, the specimen of a corrected
    behavior updated. `make check` refuses a `feat` or `fix` of a visible scope that leaves
    the showroom as it was (`showroom-follow`), and the test of the showroom refuses a name
    of the engine no specimen shows ([what a change shows](docs/contributing/development.md#what-a-change-shows)).
*   A one-way door has a decision record, and the owner was told.
*   Nothing visible does nothing, and no page describes as built what is not.
*   The feature's worktree and branch are removed after the merge.
*   The report lists the commits, the branch, what was verified and how, what was not, and
    the pages changed.

## Review

A pull request uses the template in `.github/pull_request_template.md`. A reviewer, human or
agent, looks in this order (Google, Engineering Practices, "What to look for in a code
review"): the design, the behavior against its fixture, complexity, tests, names, comments,
and documents. A comment says whether it blocks. An agent never approves its own work as the
owner's review.

## Work with several agents

*   **One worktree an agent**, so that no two agents share a checkout.
*   **Split by scope**, so that no two agents edit the same files. The scopes of the
    development guide are the parts.
*   **Brief each agent** with its goal, the files it may change, the fixture that defines
    done, what is already ruled out, and how to report.
*   **Each agent integrates its own feature** into `develop` when it is done. An agent
    does not merge into `main`, cut a release, push a tag, or accept a decision record.
*   **Batch the questions** for the owner, each with a recommendation, rather than one at a
    time.

## Release

The owner releases by `docs/operations/release.md`: the version is computed from the commits
by Semantic Versioning, `tools/release.py prepare` drafts the section of `CHANGELOG.md`
(Keep a Changelog), and the release branch merges into `main` with a tag, then back into
`develop`. An agent may run `uv run python tools/release.py next` and `notes`, which only
read, to tell the owner what a release would contain.

## Track the plan

*   The roadmap is the backlog. Do not open issues on GitHub or add a tracker without the
    owner.
*   A risk discovered while working goes into `docs/project/risks.md`.
*   A question for the owner that blocks a design goes into the open questions of that
    design.

## Sources

*   Anderson. *Kanban*, 2010.
*   Beck. *Test-Driven Development by Example*, 2002.
*   Conventional Commits 1.0.0, conventionalcommits.org.
*   Driessen. "A successful Git branching model", nvie.com, 2010.
*   Forsgren, Humble, Kim. *Accelerate*, 2018.
*   Google. Engineering Practices documentation, google.github.io/eng-practices.
*   Keep a Changelog 1.1.0, keepachangelog.com.
*   Reinertsen. *The Principles of Product Development Flow*, 2009.
*   Semantic Versioning 2.0.0, semver.org.
*   Singer. *Shape Up*, Basecamp, 2019.
