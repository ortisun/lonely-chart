---
title: "0003: LCL is a strict subset of YAML, read by the project's own lossless parser"
type: decision
area: architecture
number: 3
status: amended
date: 2026-12-10
---

# 0003: LCL is a strict subset of YAML, read by the project's own lossless parser

Status: proposed on 2026-12-10 and accepted on 2026-12-11 with the changes below, by the
owner's delegation of the pending decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)), on the evidence of
[the parser spike](../../verification/2026-12-11-the-parser-spike.md). Amended on 2026-12-12 by
the owner in [decision record 39](0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md):
XML is the primary spelling of LCL and this subset of YAML is the second, read into the same
tree.

**Context.** [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
asks for a YAML syntax, source locations in every diagnostic, comments and formatting
preserved where feasible, deterministic serialization, and protection against hostile input.
Full YAML has features that work against each of these: anchors and aliases allow a small
file to expand without bound, tags can name types the reader did not expect, and plain
scalars are typed by guessing, so one file reads differently from one reader to the next: a
YAML 1.1 reader takes `no` as false, a YAML 1.2 reader takes it as text, and both take `1.0`
as a number.

**Problem.** The visual editor rewrites the file on every change. If it cannot keep the
author's comments and layout, nobody will edit a file by hand twice. A parser that keeps
every byte and every position is needed in Rust
([decision record 2](0002-one-compiler-in-rust-for-native-and-browser.md)), and the reviewer
knows of no mature one for full YAML.

**Decision.** LCL (Lonely Chart Language) accepts a documented subset of YAML 1.2: block and
flow mappings and sequences, plain and quoted scalars, block scalars and comments. It rejects
anchors, aliases, tags, directives, several documents in one file, duplicate keys and
complex keys. A scalar gets its type from the schema of the field it fills, never from its
spelling. The project writes its own parser for this subset. The parser produces a concrete
syntax tree that holds every character, and an edit changes only the nodes it touches.
Every LCL file is valid YAML, so existing editors highlight it. Not every YAML file is valid
LCL, and the diagnostic says which construct is refused.

**Alternatives.**

*   *An existing Rust YAML crate.* Less code to write. The ones the reviewer knows drop
    comments or positions. The spike tried yaml-edit 0.3.6, which keeps them: it gave none of
    the subset's diagnostics and has no place to recover after an error
    ([the parser spike](../../verification/2026-12-11-the-parser-spike.md)).
*   *A new syntax.* It could be smaller and stricter still. Authors and agents already write
    YAML, and editors already support it.
*   *JSON.* It has no comments, and a person does not enjoy writing it.

**Consequences.**

*   The project owns a parser: a grammar, fixtures and a fuzzing target
    ([design 1](../designs/01-the-lonely-chart-language.md)).
*   A file copied from another YAML tool may be refused until its anchors are expanded.
*   Limits on depth, size and scalar length are part of the grammar. They were not enough:
    a document under the size limit could give tens of thousands of diagnostics, and their
    report took minutes, so a fourth limit, 100 diagnostics a document (`LCL-P017`), is part
    of the compiler.
*   Generic YAML tools see a valid YAML file and type its scalars by spelling: a JSON Schema
    in an editor reads `title: no` as a boolean. Editor support never types scalars through
    a JSON Schema, and only the project's formatter rewrites a file.
