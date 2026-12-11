---
title: "The owner lets agents merge into develop"
type: brief
area: project
date: 2026-12-11
summary: "The owner's instruction: an agent merges a finished feature branch into develop on its own, by Gitflow, and commits and pull requests carry no co-author."
---

# The owner lets agents merge into develop

The owner changed one rule of the way the work is done and fixed the form of commits and
pull requests. This page keeps the instruction as given and says which pages it changed.

## The instruction, as received

> A regra de merge em develop pode ser autonomo, quero que siga as convencoes de gitflow,
> commit sem coauthoring, pr sem coauthoring. convencoes de commits (conventional commits)

In English: the merge into `develop` can be autonomous; follow the Gitflow conventions;
commits without a co-author; pull requests without a co-author; the conventions of
Conventional Commits.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| An agent does not merge into `develop` | An agent merges a finished `feature/*` branch into `develop` with `git merge --no-ff`, after `make check` passes on the result, and deletes the branch, as Gitflow finishes a feature. Merging into `main`, releasing and tagging stay with the owner | [The roadmap](../roadmap.md#how-the-work-is-done), [the development guide](../../contributing/development.md#work-on-a-change), `CLAUDE.md` |
| Commits ended with a `Co-Authored-By` trailer naming the agent | A commit message and a pull request description name no co-author and carry no attribution line. `tools/check_commits.py` refuses the trailer | [The development guide](../../contributing/development.md#the-commit-messages), `CLAUDE.md` |

The fifteen commits written before the instruction were on branches that had not been
pushed or merged. Their `Co-Authored-By` trailers were removed before the merge into
`develop`, so the history follows the rule from its first commit.

## What it did not change

Gitflow, Conventional Commits and Semantic Versioning were already the rules of
[decision record 8](../../architecture/decisions/0008-conventional-commits-semantic-versions-and-gitflow.md).
Pushing to GitHub is not part of the instruction.
