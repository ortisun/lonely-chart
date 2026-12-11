---
title: "0010: The compiled plan is versioned JSON, generated from the Rust types"
type: decision
area: architecture
number: 10
status: accepted
date: 2026-12-11
---

# 0010: The compiled plan is versioned JSON, generated from the Rust types

Status: accepted on 2026-12-11. Proposed by an agent building the lowering stage, and
accepted by the owner as written: "Sim aceito"
([the owner's acceptance](../../project/briefs/2026-12-11-the-owner-accepts-decision-record-10.md)).

**Context.** The lowering stage is built (build step 6 of
[design 1](../designs/01-the-lonely-chart-language.md)). It gives the scene description and
the execution plan as Rust values in memory, the type `lcl::lowering::Plan`. No command
writes a plan yet: `lonely-chart build` writes it when the command is built, and the
TypeScript player reads it. The lowering also fills what a document does not write: an
action without a duration lasts 500 milliseconds, and its easing follows its direction.

**Problem.** Once a plan is written to a file or crosses into the browser, its bytes become
a contract between the compiler and the player, and users will keep built plans
([the architecture practice](../architecture.md), Hyrum's law). Its form, its version and
the defaults baked into it are expensive to change after that.

**Decision.** A plan crosses a boundary as JSON with a field `plan` that holds the version
of its form, starting at `0` while the form may still change and `1` when the first golden
presentation plays from it. The JSON Schema of the plan is generated from the Rust types,
and the TypeScript types of `packages/contracts/` are generated from the schema, so that
the types flow one way. Times are integers of milliseconds. Defaults are written into the
plan, so that the player never guesses: the duration of an action that names none is 500
milliseconds, and its easing is ease-out for what enters, ease-in for what leaves and
ease-in-out for what moves or changes.

**Alternatives.**

*   *A binary form, such as MessagePack or a custom one.* Smaller, but a person cannot read
    it in a pull request or a bug report, and the plan of a story is small next to its
    images.
*   *The player reads the document and lowers it itself.* Two implementations of the same
    rules, in two languages, would drift; decision record 2 chose one compiler for this
    reason.
*   *Leave defaults to the player.* The player then decides timing that the compiler cannot
    see, and a checkpoint's time would differ between them.
*   *Take the default duration from the theme.* Right in the long run, since a theme already
    owns motion tokens, but no theme is built. The plan then carries the theme's value
    instead of the constant, with no change to its form.

**Consequences.** The `build` command needs a serializer: `serde` and `serde_json`, both
under the MIT or Apache 2.0 license, enter as dependencies of `crates/lcl` with the command,
named by the OSI golden presentation. A test compares the generated schema with the
committed one, so that a change to the form is seen in review. A change to the form after
version 1 raises the version and comes with a migration of stored plans.
