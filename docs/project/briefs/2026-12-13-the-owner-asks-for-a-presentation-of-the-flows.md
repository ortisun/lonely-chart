---
title: "The owner asks for a presentation of the flows of a repository"
type: brief
area: project
date: 2026-12-13
summary: "The owner asks for a structure of skills and plugins with which lonely-chart sweeps a whole project and defines the drawings and slides of a presentation of its flows; answered by design 29."
---

# The owner asks for a presentation of the flows of a repository

Until this day `lonely-chart discover` read the TypeScript and the OpenAPI description of a
repository and wrote one drawing, every entity on one canvas, with scenes that reveal them in
order. Files of other kinds were walked and left unread, and nothing said what a flow is. The
owner asked for a structure that lets the tool read the whole project and define, by itself,
the drawings and the slides of a presentation of its flows. This page keeps the request as
given and says how it was read and decided.

## The request, as received

> Quero definir uma estrutura de skills e plugins para que através da estrutura do projeto,
> essa ferramenta seja capaz de definir os desenhos.
>
> Definir os desenhos e slides para uma apresentacao dos fluxos
>
> Deve ser capaz de varrer todo o projeto para essa finalidade.

In English: I want to define a structure of skills and plugins so that, from the structure of
the project, this tool can define the drawings. Define the drawings and the slides for a
presentation of the flows. It must be able to sweep the whole project for this purpose.

## How it is read

*   **The tool** is lonely-chart, and **the project** is the repository it reads, as in
    milestone 4 ([design 26](../../architecture/designs/26-from-a-repository-to-a-story.md)).
*   **Sweep the whole project** is every file of the repository, each one given a kind and
    either read by an analyzer or named in a report as not understood. A sweep that reads
    some files and is silent about the rest would break the rule that nothing is discarded
    silently ([the architecture](../../architecture/architecture.md#the-rules)).
*   **The flows** are the paths a request, a command, a message or a job takes through the
    code, from the place it enters to the place it ends: an answer, a change kept in a
    store, a call to another system.
*   **The drawings** are views of the document, drawn for each flow by rules that are
    written down. **The slides** are the scenes of a story.
*   **Plugins** are code of the product, deterministic and tested: the analyzers that read a
    kind of file, and the recipes that draw a kind of view. **Skills** are written
    instructions for an agent, which reaches the product only through its commands and the
    tools of its MCP server. The two words name different things on purpose: a skill never
    runs inside the product, and a plugin never calls a model.

## How it was decided

Under the delegation of 2026-12-11 and the instruction of 2026-12-12 to decide with experts
([the brief](2026-12-12-the-owner-asks-to-build-everything.md)), the structure is specified
in [design 29](../../architecture/designs/29-presentations-of-the-flows.md). The design gives
the whole presentation without a model, so that it is reproducible, testable and out of reach
of text planted in a repository; the skills add what needs judgment, such as the words for
an audience, as proposals the person accepts.

Two independent reviews read the first draft against the code of discovery and the sample
repository: one by an expert in program analysis and the security of tools for agents, one
by an expert in teaching software through diagrams. Both sent it back, and every change they
required was adopted:

*   **The facts were too poor to trace the sample.** The reader of TypeScript records only
    calls to a bare name, so `store.save` never appeared; the guard of `requireStatus` reads
    its status from an argument; the read of a payment has no function of its own; the
    script of the checkout page is a string. Calls became call sites with receiver and
    arguments, and dispatches, catches and transitions with their owner entered the
    vocabulary; analyzers gained a phase that links names across files.
*   **Flows started too deep.** Starting at the domain function lost the store and the
    answers. Entry points now come from the code, the path every request shares is drawn
    once, and a match by name alone is `inferred`.
*   **The sweep was not the whole project.** Hidden folders were skipped, limits stopped the
    run, and a limit of time made the output depend on the machine. The sweep reads the
    revision from Git, degrades at its budgets, and counts things, never time.
*   **The presentation was too long.** All flows in full gave 25 to 30 slides for a small
    repository. The life of the record became the agenda, similar flows are shown as their
    difference, reads go into one slide, and a pattern of slides with a budget, a third kind
    of plugin, selects and groups by rule.
*   **An agent could accept its own proposal** in a client that grants every permission.
    Acceptance left MCP for a command and a button, the server got a fixed root, and text
    from the repository reaches an agent only when asked, short and scanned for secrets.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| `discover` reads TypeScript and OpenAPI and passes over the other files without a word | Every file of the repository is swept and given a kind; what no analyzer reads is listed in a report of coverage | [Design 29](../../architecture/designs/29-presentations-of-the-flows.md), Decision 1 |
| A generated story is one canvas with every entity, revealed in order | A generated story presents the flows within a budget of slides: the map, the record, its states as the agenda, the path every request shares, each flow as the drawings its recipes choose, and what the story rests on | [Design 29](../../architecture/designs/29-presentations-of-the-flows.md), Decisions 3 to 6 |
| The assistant and the MCP server were one build step of design 26 | They are specified with the skills that use them, and an agent proposes while only the person accepts | [Design 29](../../architecture/designs/29-presentations-of-the-flows.md), Decision 7 |
