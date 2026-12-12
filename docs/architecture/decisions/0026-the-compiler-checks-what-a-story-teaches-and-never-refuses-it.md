---
title: "0026: The compiler checks what a story teaches, in a sixth pass that never refuses a story"
type: decision
area: architecture
number: 26
status: accepted
date: 2026-12-12
---

# 0026: The compiler checks what a story teaches, in a sixth pass that never refuses a story

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md):
"Decida por mim. Use os melhores experts na decisao.") and the owner's instruction to build
the whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
two independent reviews, one by an expert in multimedia learning and one by an architect of
this compiler, which reached it apart. The owner may reverse it.

**Context.** Milestone 3 of [the roadmap](../../project/roadmap.md) asks for a didactic
linter that reports, without a model, an objective no scene covers, a scene over a set
number of new elements, a symbol used before it is introduced, and a transition with no form
for reduced motion. The compiler had five passes, parse, schema, resolution, semantic and
lowering, each with a letter for its codes, and a pass ran only when the passes before it
gave no error ([the compiler](../compiler.md)). The studio compiles a document on every edit
through the WebAssembly build of the same compiler.

**Problem.** Where the findings live decides who sees them, whether they can stop a story
from compiling, and which codes authors store, in scripts that read the output or in a list
of findings a story accepts. Codes are a contract (Hyrum's law), so moving them later breaks
those documents.

**Decision.** The compiler gets a sixth pass, `didactic`, after `semantic` and before
lowering. Its codes are `LCL-D` and three digits. A didactic finding is a warning or an
info, never an error, so a story that teaches badly still compiles and plays, and `validate`
keeps its status 0. The pass runs in every host that compiles, the command line, `serve`
and the WebAssembly compiler of the studio, with no option to turn it on or off. A document
has no key to silence a finding yet. The fourth finding of the roadmap has no code: lowering
gives every effect a reduced form, and a test fails when an effect lacks one.

**Alternatives.**

| Option | Why not |
|---|---|
| Codes `LCL-V006` and up in the semantic pass | Every `V` code is an error and means the compiler proved something wrong. Mixing opinions on teaching into it makes the letter, the pass and the severity disagree, and selecting "all didactic findings" by prefix impossible |
| A command of its own, `lonely-chart lint` | The studio would need a second entry into the compiler to show the findings, and a check a person must ask for is a check that is not run |
| A mode of `validate` | The same: the findings would be missing from `build`, `serve` and the studio unless asked for |
| Findings as errors when they are certain, such as an objective no scene covers | A teaching opinion would stop a presentation from compiling, while a draft is still being written |
| A key `lint: {ignore: [...]}` on a document now | A key that users store is a one-way door, and adding it later is an additive change of the language. No golden presentation needs it: their one finding is an info the story accepts on purpose |

**Consequences.**

*   `PASSES` holds six passes, and the reference of diagnostics has a section
    "Didactic: `LCL-D`". `tools/check_fixtures.py` refuses a `D` code whose severity is
    `error`, which turns the rule into a check.
*   The semantic pass, lowering and the didactic pass share one walk over the paths of a
    story, in `crates/lcl/src/story.rs`.
*   Existing valid fixtures gain the findings that are true of them, in their
    `expected.json`, and the golden presentations are held to no error, no warning, and the
    infos each one names (`crates/lcl/tests/golden.rs`).
*   When a golden presentation needs to accept a warning, a key comes after clippy's
    `expect`: an `allow` list on a story or a scene, each entry with its code and its
    reason, an unknown code refused by the schema, an entry that silences nothing reported
    as an info, and the command line counting what was allowed. That is a new record.
*   The rules and the limit of new things are in
    [design 20](../designs/20-the-didactic-pass.md); a change of the limit is a change of
    that design, not of this record.
