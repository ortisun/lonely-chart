---
title: "0004: The project folder is the first storage, and the server comes with teams"
type: decision
area: architecture
number: 4
status: proposed
date: 2026-12-10
---

# 0004: The project folder is the first storage, and the server comes with teams

Status: proposed on 2026-12-10.

**Context.** [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
names PostgreSQL, object storage, tenants and single sign-on. It also asks for local and
self-hosted use, for `.lonely-chart/` to live in Git, and for packages that open without the
server that made them.

**Problem.** A database, accounts and permissions built before the editor exists delay every
golden presentation and prove nothing about the idea the product stands on.

**Decision.** Until Phase 4 a project is a folder of files: LCL sources, assets, native
diagram sources and a lockfile. `lonely-chart serve` starts a local server that serves the
studio and reads and writes that folder. Git is the version history. Storage is reached
through one interface (read, write, list, watch), with the file system as its first
implementation. An index that can be rebuilt from the files (recent projects, search,
the evidence store of Phase 2) may live in a local SQLite file that Git ignores. The hosted
server, with PostgreSQL behind the same interface, is built when several people need to
share a project.

**Alternatives.**

*   *The hosted server first.* It matches the prompt's stack list. It puts accounts,
    migrations and deployment ahead of the first playable story.
*   *Storage in the browser only.* No installation. Files could not be kept in Git or
    reached by the command line and the agents.

**Consequences.**

*   Phases 1 to 3 need no account, no database and no network.
*   Every table of the later server carries a tenant identifier from its first migration,
    which costs little then and much afterwards.
*   Features that need a server (presence, comments, permissions, registries) are in Phase 4.
*   The studio must handle a file that changed on disk while it was open.
