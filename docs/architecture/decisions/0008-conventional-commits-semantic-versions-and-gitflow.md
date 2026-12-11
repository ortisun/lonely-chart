---
title: "0008: The project follows Conventional Commits, Semantic Versioning and Gitflow"
type: decision
area: architecture
number: 8
status: accepted
date: 2026-12-10
---

# 0008: The project follows Conventional Commits, Semantic Versioning and Gitflow

Status: accepted on 2026-12-10. Decided by the owner: "O projeto precisa seguir conventional
commits, semantic version e gitflow."

**Context.** The repository had one commit on `main` and no rule for branches, commit
messages or version numbers. The product will publish several things that other people pin:
a command-line binary, a player, a language and content libraries.

**Problem.** A document, a library and a lockfile name versions. Those numbers must say
whether an upgrade can break a story, and the history must say what each release contains.

**Decision.** Three conventions apply from the first commit after this record.

*   **Conventional Commits.** Every commit message has a type, an optional scope and a
    summary, and marks a breaking change.
*   **Semantic Versioning.** A version is `MAJOR.MINOR.PATCH`. The type of the commits since
    the last release decides which number grows.
*   **Gitflow.** `main` holds released versions, each with a tag. `develop` holds the next
    release. Work happens on `feature/` branches from `develop`. A `release/` branch prepares
    a version, and a `hotfix/` branch repairs a released one.

[The development guide](../../contributing/development.md) gives the rules in full: the
types and scopes, what is versioned, and the life of each branch.

**Alternatives.** The owner decided, and no alternative was weighed in this record.

**Consequences.**

*   The repository gains a `develop` branch, and `main` receives only merges of release and
    hotfix branches.
*   A check of commit messages runs in continuous integration and in a local hook, added
    with the repository skeleton of Phase 0 ([the roadmap](../../project/roadmap.md)).
*   The release notes and the next version number can be derived from the commits.
*   The language has its own version, apart from the product's, because a document names
    the language version it was written for
    ([design 1](../designs/01-the-lonely-chart-language.md)).
