---
title: "The repository"
type: index
area: repository
date: 2026-12-12
summary: "Generating a story from a repository and keeping it true: discover what a repository holds, and read the evidence each claim rests on."
---

# The repository

These pages explain how lonely-chart turns a repository of code into a story whose every
claim says where it comes from. They are in the order the work is done: discover first, then
correct what discovery wrote from a document of your own, regenerate it when the code
changes, run its tests in a sandbox to back its claims, and let an agent do this work
through tools whose changes you accept.

| Page | What you learn |
|---|---|
| [Discover a repository](discover-a-repository.md) | Run `lonely-chart discover` on a repository of TypeScript, read the document it writes, and correct what it refuses |
| [Correct a generated story](correct-a-generated-story.md) | Keep what discovery writes as a generated layer, correct it from your own document, and regenerate it after the code changes without losing a correction |
| [Explore a repository](explore-a-repository.md) | Run a repository's own tests inside the sandbox of the operating system, and mark `test-backed` each claim whose test passed |
| [Work with an agent](work-with-an-agent.md) | Serve the tools to an agent with `lonely-chart mcp`, or with the kit in Claude Code, let it discover, check and propose changes inside one folder, and accept what it proposes with `lonely-chart apply` |

## History

| Date | What changed |
|---|---|
| 2026-12-24 | Work with an agent starts the server with the kit in Claude Code. |
| 2026-12-13 | Work with an agent. |
| 2026-12-12 | Explore a repository. |
| 2026-12-12 | Correct a generated story covers regeneration. |
| 2026-12-12 | Correct a generated story, with generated layers and overrides ([decision record 34](../../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | First written, with discovery. |
