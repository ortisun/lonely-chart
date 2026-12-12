---
title: "The owner asks for a worktree per branch"
type: brief
area: project
date: 2026-12-12
summary: "The owner's rule: every feature or correction opens its own branch in its own worktree, and the merge into develop ends by removing both."
---

# The owner asks for a worktree per branch

The owner added one rule to the way a change travels through the repository. This page
keeps the instruction as given, says why it holds, and says which pages it changed.

## The instruction, as received

> Quero que adicione a regra do projeto para em toda feature ou fix, abrir nova branch e
> worktree. Ao final do merge, fechar a branch e worktree

In English: add the project rule that every feature or fix opens a new branch and a new
worktree; at the end of the merge, close the branch and the worktree.

## Why it holds

Several agents work on the repository at the same time, each on its own branch. When they
share one checkout, the branch of that checkout changes under each of them: on 2026-12-11 a
merge run in the main checkout landed on another agent's feature branch instead of
`develop` and had to be undone. A worktree gives each branch its own folder, its own index
and its own build outputs, so a `git switch`, a merge or a `make check` in one cannot change
what another agent is looking at. Git keeps one copy of the history for all of them, so a
worktree costs only the files of its checkout.

Removing the worktree and the branch after the merge keeps the list short. Gitflow already
deletes a finished feature branch; a worktree left behind holds the branch, so Git refuses to
delete it, and an old folder beside the repository is later taken for live work.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| A change starts with `git switch -c feature/<subject>` in the checkout at hand | A change starts with `git worktree add -b feature/<subject> ../lc-<subject> develop`, and all its work is done in that folder. A `hotfix/<version>` branch gets a worktree the same way, from `main`. The main checkout is not switched | [The development guide](../../contributing/development.md#work-on-a-change), [the roadmap](../roadmap.md#how-the-work-is-done), `CLAUDE.md`, the skill `lonely-chart-project-organization` |
| Finishing a feature merges it into `develop` and deletes the branch | Finishing a feature merges it into `develop`, then removes its worktree with `git worktree remove` and deletes the branch with `git branch -d`, in that order, since Git does not delete a branch a worktree holds | The same pages |

## What it did not change

Gitflow, Conventional Commits, the merge into `develop` by the agent that did the work, and
the checks before it stay as
[decision record 8](../../architecture/decisions/0008-conventional-commits-semantic-versions-and-gitflow.md)
and [the earlier instruction](2026-12-11-the-owner-lets-agents-merge-into-develop.md) set
them. Merging into `main`, releasing and tagging stay with the owner. The worktrees that
existed before the rule are not moved; each is removed when its branch is merged.
