---
title: "The owner asks for rich documentation"
type: brief
area: project
date: 2026-12-11
summary: "The owner's rule: a new feature or a bug correction creates or updates its documentation, with the best documentation practice, so the project has rich documents."
---

# The owner asks for rich documentation

The owner made documentation a rule of every change. This page keeps the instruction as
given and says which pages and checks it changed.

## The instruction, as received

> Quero que esse seja uma regra do projeto. QUando implementar uma nova feature, ou corrigir
> algum bug, crie ou atualize a documentação, usando as melhores skills de documentação
> disponiveis no mercado. Quero documentacoes ricas desse projeto.

In English: I want this to be a rule of the project. When you implement a new feature or
correct a bug, create or update the documentation, using the best documentation skills
available. I want rich documentation for this project.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| Every change updates the pages that describe it, with no list of what a change must bring and no check | Each kind of change brings named documents: a guide page with a worked example, a complete reference entry, a concept page with a diagram, the documentation of public code with examples that run, a verification note for a figure | [The documentation standard, "What a change documents"](../../contributing/documentation-standard.md#what-a-change-documents), `CLAUDE.md` |
| The practice of writing documents came from the owner's documentation skill alone | A project skill, `lonely-chart-documentation`, gathers the practice of Diátaxis, the Google and Microsoft style guides, *Docs for Developers*, the Rust API guidelines and others, with its sources | `.claude/skills/lonely-chart-documentation/SKILL.md`, [the development guide](../../contributing/development.md#the-skills-for-agents) |
| No check refused a change without documents | `make docs-follow` refuses a branch whose `feat`, `fix` or `perf` commits change no page. The lint `missing_docs` and `make rustdoc` refuse public code without documentation. `make fixtures` refuses a diagnostic code without its entry in the reference | `Makefile`, `.github/workflows/ci.yml`, [the development guide](../../contributing/development.md#set-up-the-repository) |

The rule was applied at once to the parser built the same day. The parser gained
[the reference of diagnostics](../../reference/diagnostics.md) and
[the page on the compiler](../../architecture/compiler.md). Writing an example for each code
found three defects in the parser, which were corrected with a test each.
