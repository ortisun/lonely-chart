---
title: "The owner asks for MCP for lonely-chart and lonely-wiki"
type: brief
area: project
date: 2026-12-23
summary: "The owner asks to plan and create MCP for lonely-chart and lonely-wiki; for lonely-chart it becomes three tools that take an agent from a subject to a story, and the kit of skills of design 29."
---

# The owner asks for MCP for lonely-chart and lonely-wiki

On this day `lonely-chart mcp` served seven tools to an agent: it could sweep and discover a
repository, read its flows and facts, check a document, propose a change and build the
offline file ([the tools for agents](../../reference/agent-tools.md)). The kit of skills that
[design 29](../../architecture/designs/29-presentations-of-the-flows.md) specified,
`apps/agent-kit/`, did not exist. The owner asked for MCP for the two products. This page
keeps the request as given and says how it was read and what was decided for lonely-chart.

## The request, as received

> Planeje e crie mcp para o lonely chart e lonely wiki

In English: plan and create MCP for lonely-chart and lonely-wiki.

## How it is read

*   **MCP** is the Model Context Protocol, by which an agent's client calls the tools of a
    program it starts. For lonely-chart the server exists, so the request is read as what an
    agent still cannot do through it, and as the kit that installs the server with the
    skills that say how to use it.
*   **lonely-wiki** is a separate product in its own repository. Its server is planned and
    built there, by another session, and this repository holds nothing of it.
*   **What an agent could not do.** The seven tools start from a repository of code. An agent
    asked to explain a subject, with no repository, had no tool that teaches the language,
    none that starts a document, and none that reads a story back as it plays. It would have
    written the file with a tool of its own, unchecked, wherever it chose.
*   **The kit** is Build step 9 of design 29: the manifests and the skills, and a check that
    holds the skills to the four rules of Contract 6.

## What was decided

The owner asked that the work go to its end without questions, with each decision taken as
an expert would take it and written down
([the delegation](2026-12-11-the-owner-delegates-the-pending-decisions.md)).

| Decision | Reason | Where it is |
|---|---|---|
| Three tools join the seven: `guide`, `storyboard` and `draft` | They are the three steps the path from a subject lacked: learn the language, start the document, read it back | [The tools for agents](../../reference/agent-tools.md) |
| The reader is named `storyboard`, not `outline` | The outline is the player's text of what is on screen at a moment, which the runtime computes; the tool gives the scenes of a story in order, which the glossary calls the storyboard | [The glossary](../../reference/glossary.md) |
| `guide` answers from what the compiler and the libraries hold | A text written for the tool would drift from the language; the schema, the libraries, the templates and the codes cannot | [Design 29, what the build changed](../../architecture/designs/29-presentations-of-the-flows.md#7-what-the-build-changed) |
| `draft` writes a new document and never writes over a file | A new file changes nothing a person wrote, so it does not need the person's step that a change needs; a document that exists still changes only by a proposal | [Decision record 50](../../architecture/decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md), proposed |
| The kit holds four skills, and three wait | `present-the-flows` and `fit-an-audience` need the pattern of slides, and `resolve-a-gap` needs a place to add a step to a flow; a skill that names what is not built would mislead an agent | [The roadmap](../roadmap.md) |
| The kit's server starts over `${CLAUDE_PROJECT_DIR}`, not `.` | The documents of Claude Code do not say in which folder a plugin's server starts, and they say this variable is the folder of the project | [Design 29, what the build changed](../../architecture/designs/29-presentations-of-the-flows.md#7-what-the-build-changed) |
| No evaluation by a model is built | An evaluation that runs an agent needs a model and an account, which `make check` does not have; the check holds what a machine can read of a skill | [The roadmap](../roadmap.md) |

## What stays with the owner

*   Decision record 50 is proposed. The tool `draft` is built on it, behind one function and
    one entry of the list of tools, so that refusing the record removes it without touching
    the other tools.
*   The first release that carries the kit, and whether the kit is listed in a marketplace
    of plugins.

## Related pages

*   [Write a story with an agent](../../guide/language/write-a-story-with-an-agent.md)
*   [Work with an agent](../../guide/repository/work-with-an-agent.md)
*   [The verification note](../../verification/2026-12-24-an-agent-writes-a-story-through-the-server.md)
