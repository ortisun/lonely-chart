---
title: "0033: Discovery reads TypeScript with Tree-sitter, in a crate of its own"
type: decision
area: architecture
number: 33
status: accepted
date: 2026-12-12
---

# 0033: Discovery reads TypeScript with Tree-sitter, in a crate of its own

Status: accepted on 2026-12-12 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
an independent review by an expert in Rust tooling, static analysis and supply chains, who
compared the candidates on the sample repository and on hostile input. The owner may
reverse it.

**Context.** Build step 3 of [design 26](../designs/26-from-a-repository-to-a-story.md)
asks for `lonely-chart discover`, which reads a repository of TypeScript and writes a
document whose every claim cites its evidence. It needs exported functions and classes with
their exact lines, the names of tests, and the calls between functions. The design names
Tree-sitter as the candidate and leaves the choice to this step. The golden presentation
Payment Lifecycle, generated from the sample repository `examples/repositories/payment-platform/`,
is what needs the reader ([decision record 7](0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)).

**Problem.** A repository is untrusted (rule 5 of [the architecture](../architecture.md)),
so the reader parses hostile bytes. It must give exact lines, keep what it can of a broken
file, and not crash on a deeply nested one. The compiler must stay pure and keep building to
WebAssembly, so the reader must not become one of its dependencies.

**Decision.**

1.  **Tree-sitter reads TypeScript:** `tree-sitter` 0.27 and `tree-sitter-typescript`
    0.23, both under MIT. They add 15 crates to the workspace, all under MIT, Apache-2.0,
    Zlib, or Unlicense or MIT, which `deny.toml` allows, and they compile C with `cc`.
2.  **In a crate of its own, `crates/lcl-discover`,** which depends on `lcl` and which only
    `apps/cli` depends on. `make boundaries`, run by `make check` and continuous
    integration, fails when `lcl` or `lcl-wasm` depends on `tree-sitter`, `cc` or
    `lcl-discover`.
3.  **Every count has a limit:** 1 MiB a file, 64 MiB in all, 5,000 files, 32 folders deep,
    2 seconds of parsing a file (through the parser's progress callback), 10,000 records.
    Links are never followed; hidden folders and `node_modules`, `dist`, `build`,
    `coverage`, `out` and `target` are never entered. The tree is walked with a cursor in a
    loop, never by recursion.
4.  **Only names of code, literal test names, paths and line numbers are taken.** Comments
    are never read, so the instruction planted in a comment of the sample cannot reach a
    document.
5.  **Every text the document would hold is scanned for secrets before anything is
    written,** and a secret stops the command with the place it came from, never the
    secret. The scan knows the canary of the sample, private keys, the tokens of common
    services by their prefix, and long random strings.
6.  **The revision is read from the files of Git,** `HEAD`, the references and
    `packed-refs`, without running `git`, whose settings in a repository can run a command.
7.  **Routes are not read from code.** Operations come from `openapi.json`, as
    `documented`, and join the function whose name is their `operationId`.

**Alternatives.**

*   **oxc,** pure Rust under MIT: no C compiler, but about 80 crates and a build five times
    longer in the review, a new major version at almost every release, and a parser that
    returns an empty program for a file with one unclosed list. At 50,000 nested parentheses,
    a file of about 100 KB, it aborted the process with a stack overflow, which no code can
    catch. Tree-sitter keeps its stack on the heap and read 1,000,000 levels in 0.44 seconds.
*   **swc,** under Apache-2.0: a large tree of crates, frequent breaking releases, and a
    recursive parser like oxc's.
*   **A reader of our own for a subset:** it breaks on generics, regular expressions and
    template literals, and its first year would go to bugs others solved.
*   **Discovery inside `apps/cli`:** a command handler would carry a library with its own
    limits and tests, which `explore` and the server of the Model Context Protocol will reuse,
    and the boundary could not be checked by crate.
*   **Running `git rev-parse`:** simpler, and unsafe on an untrusted repository.

**Consequences.**

*   Building the command line needs a C compiler. The runners of continuous integration and
    the machines of contributors have one; the WebAssembly build does not need it.
*   A reader of another language is a new grammar of Tree-sitter in this crate, entered when
    a repository needs it.
*   The first build found one fault of the walk, kept as a test: the depth of Tree-sitter's
    cursor is counted by walking its stack, so asking it at every node made a deeply nested
    file quadratic. The walk counts its own depth.
*   What is not built is said where a reader meets it: types, calls through an object,
    `paths` of `tsconfig.json`, `.tsx` and JavaScript, running tests, regeneration.
