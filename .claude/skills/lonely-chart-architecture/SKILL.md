---
name: lonely-chart-architecture
description: The architecture practice of lonely-chart. Use before adding a crate, a package, a plugin, an adapter, a dependency, a file format, a public type, a command or a service; before changing how parts talk to each other; when writing or reviewing a design or a decision record; and when a change touches the compiler pipeline, transactions, the clock, identity, the scene graph or untrusted input. Triggers on "architecture", "design the module", "where should this live", "add a dependency", "new crate", "new package", "ADR", "decision record", "boundary", "interface".
---

# Architecture practice for lonely-chart

This skill says how architecture work is done in this repository. The decisions themselves
live in the documents, and this skill points at them instead of repeating them. Read the
page that owns the subject before you change it.

| The subject | The page that owns it |
|---|---|
| The parts and the seven rules | `docs/architecture/architecture.md` |
| The folders, and when each is created | `docs/architecture/monorepo.md` |
| The language and the compiler | `docs/architecture/designs/01-the-lonely-chart-language.md`, `03-...` |
| The studio and the player | `docs/architecture/designs/02-the-studio-and-the-player.md` |
| Each decision and its status | `docs/architecture/decisions/` |
| What may enter, and when | Decision record 7: a dependency enters when a golden presentation needs it |

A decision record with the status `proposed` is not settled. Ask the owner before you build
on it in a way that is expensive to reverse.

## The principles

Each principle comes from a source that practitioners rely on, and says what it means here.

1.  **Decide in a record when a change is expensive to reverse** (Nygard, "Documenting
    Architecture Decisions", 2011). A one-way door needs a record; a two-way door needs only
    a commit (Bezos, letter to shareholders, 2015). In this repository the one-way doors are:
    a file format or a key that users store, a public type of a crate or a package, a
    dependency, a notation, a service, a boundary between parts, and a change to one of the
    seven rules. The record has context, problem, decision, alternatives and consequences
    (template `docs/contributing/templates/decision.md`), and it starts as `proposed`.

2.  **Describe a system at one level of zoom at a time** (Brown, the C4 model). A diagram is
    a system context, a container view or a component view, never a mix. It has a title, a
    key for every color and shape, and labeled arrows that say what flows. Draw it in Mermaid
    inside the page, in the light theme of the documents. Code-level diagrams are rarely
    worth their upkeep.

3.  **State a quality as a scenario with a measure** (Bass, Clements and Kazman, *Software
    Architecture in Practice*). "Fast" is not a requirement. "A transaction at 1,000 objects
    returns its patch in under 16 milliseconds in the browser" is one. The budgets table of
    the architecture page holds these scenarios. A new one goes there, and its measurement is
    a dated note in `docs/verification/`.

4.  **Turn a rule into a check** (Ford, Parsons and Kua, *Building Evolutionary
    Architectures*: fitness functions). A rule that only a sentence protects will be broken.
    The repository already checks licenses (`cargo deny`), commits, documents, fixtures and
    formatting. When you add a rule, add the check that fails when it is broken: a test, a
    lint, a step of `make check`.

5.  **Hide decisions behind deep modules** (Parnas, "On the Criteria To Be Used in
    Decomposing Systems into Modules", 1972; Ousterhout, *A Philosophy of Software Design*).
    A module is worth having when its interface is much smaller than what it hides. Do not
    split a crate for symmetry or for a future that has not arrived: rule 7 of the
    architecture page keeps modules few until a boundary is proven by build time, by a second
    user of the interface, or by a separate release.

6.  **Keep the core pure and push effects to the edge** (Bernhardt, "Boundaries", 2012:
    functional core, imperative shell). The compiler is a function from text and resolved
    files to a tree, diagnostics and a plan. Reading files, the network, the clock and
    randomness belong to the command line, the studio or a worker. This is what makes rule 3,
    one clock and the same frame for the same time, true by construction.

7.  **Put foreign things behind ports** (Cockburn, "Hexagonal Architecture", 2005). The core
    never imports Mermaid, Draw.io, BPMN or a model provider. An adapter implements an
    interface the core declares. Extract that interface from the first working adapter, not
    before it: the plugin contract comes out of the Mermaid adapter in milestone 3.

8.  **Every observable behavior becomes a contract** (Hyrum's law). Diagnostic codes, the
    order of keys in the canonical form, the bytes of a compiled plan and the names of
    commands will be depended on. Version formats (`lcl: 1.0`), keep codes stable
    (`tests/fixtures/codes.json`), write migrations as pure functions with fixtures for both
    sides, and make unknown keys errors so that nothing is silently ignored (rule 6).

9.  **Grow a working simple system** (Gall's law, *Systemantics*). Each milestone ends with a
    story that plays. A spike answers one question and its code is thrown away or promoted on
    purpose, never kept by default (Fowler, "Sacrificial Architecture", 2014).

10. **Treat every input as hostile** (Microsoft, STRIDE threat modeling). Documents, packages,
    SVG, XML, repositories and prompts come from people the product does not control (rule
    5). Every entry point has a limit, a sanitizer or a sandbox, and a fixture that proves
    the refusal. Text read from a repository is data for an agent, never an instruction.

11. **Draw boundaries where people work** (Conway, "How Do Committees Invent?", 1968). Here
    one owner works with agents in parallel. Boundaries follow the scopes of the development
    guide, so that two agents never edit the same files and each part can be reviewed alone.

12. **Types flow one way.** Rust types produce the JSON Schema, and the schema produces the
    TypeScript types in `packages/contracts/`. A generated file is never edited by hand.

## Before you finish an architectural change

*   The page that owns the subject reads as if written today, with a row in its history
    table, and `make check` passes.
*   A one-way door has a decision record with the status `proposed`, and the owner was told.
*   A new dependency names the golden presentation or fixture that needs it and its license,
    and the license is allowed by `deny.toml` or by decision record 9.
*   A new rule has a check. A new quality has a scenario with a measure.
*   A new entry point for outside data has a limit and a fixture that proves the refusal.
*   No part is described as built that is not.

## Related skills

`documentation-system` for writing the pages, `lonely-chart-project-organization` for the
branch, the commits and the review, `engineering:architecture` and `engineering:system-design`
for general practice.

## Sources

*   Bass, Clements, Kazman. *Software Architecture in Practice*, 4th edition, 2021.
*   Bernhardt. "Boundaries", talk, 2012.
*   Brown. The C4 model for visualizing software architecture, c4model.com.
*   Cockburn. "Hexagonal Architecture", 2005.
*   Conway. "How Do Committees Invent?", *Datamation*, 1968.
*   Ford, Parsons, Kua, Sadalage. *Building Evolutionary Architectures*, 2nd edition, 2022.
*   Fowler. "Sacrificial Architecture", martinfowler.com, 2014.
*   Gall. *Systemantics*, 1977.
*   Nygard. "Documenting Architecture Decisions", 2011.
*   Ousterhout. *A Philosophy of Software Design*, 2018.
*   Parnas. "On the Criteria To Be Used in Decomposing Systems into Modules",
    *Communications of the ACM*, 1972.
*   Shostack. *Threat Modeling: Designing for Security*, 2014 (STRIDE).
