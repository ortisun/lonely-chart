---
title: "0012: An import resolves to an official library compiled into the compiler"
type: decision
area: architecture
number: 12
status: accepted
date: 2026-12-11
---

# 0012: An import resolves to an official library compiled into the compiler

Status: proposed on 2026-12-11 by an agent building the `networking` library of milestone 1,
and accepted the same day with the change below, by the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). It builds the imports of
[design 1, contract 1](../designs/01-the-lonely-chart-language.md) for libraries, and leaves
the packages of `crates/lcl-package`, planned for milestone 3, to replace how a library is
found. Amended on 2026-12-12 by [decision record 31](0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md): a library of the author's own is found in the
story's folder.

**Context.** Milestone 1 of [the roadmap](../../project/roadmap.md#milestone-1-a-story-plays-from-text)
asks for the `networking` library under `libraries/`, and the OSI Model declared its packet
in the document "until imports are resolved". Design 1 writes an import as `library`,
`version` and an alias, and decision 3 of that design qualifies an identifier from an
import by the alias. The compiler reads no file itself: the command line gives it a folder,
and a browser gives it the files it holds ([decision record 2](0002-one-compiler-in-rust-for-native-and-browser.md),
proposed). Packages, a lockfile and registries are planned for milestone 3 and Phase 4.

**Problem.** A document that imports `lonely-chart/networking` must get the same components
on the command line, in `serve` and in the browser build, with no network and no file
outside its package. Authors store the import, its version and the qualified names in their
documents, so how a version is matched and how a component is named are kept once written.

**Decision.**

*   **The official libraries are compiled into the compiler.** Each is an LCL document in
    `libraries/components/<name>/library.lcl`, with only `document`, whose `version` is the
    library's version, and `components`. `crates/lcl` includes the text at compile time, in
    `lcl::library::OFFICIAL`. The resolution stage finds an import there, so an import reads
    no file and the browser build gives the native answer.
*   **An import names a library, a version and an optional alias.** `as` gives the alias;
    without it, the alias is the part of the name after the last `/`. The alias is an
    identifier of the document, like an entity's, and a component of the library is named
    `alias.identifier`. A library's components do not enter the document's namespace
    otherwise, so a library cannot clash with the document's own identifiers.
*   **A version is a caret requirement of Semantic Versioning.** The library satisfies an
    import when it has the same major version, the same minor version while the major is 0,
    and is no older than asked. Otherwise the import is `LCL-R006`, with no fix.
*   **The plan carries what it uses.** The components of a library that an entity names enter
    the plan with their qualified identifier, after the document's own components, so the
    player needs nothing new.

**Alternatives.**

*   **Read the library from a folder,** found from an option or by climbing from the document
    to a `libraries/` folder. A binary installed outside the repository has no such folder,
    and a browser would need the files sent with every document. Not taken for the official
    libraries; a folder is how a library of the author's own may come with packages.
*   **Copy the library's components into the document** when it is imported, as a template.
    The document would no longer follow the library's corrections, and an edit to the copy
    would be lost on the next import. Not taken.
*   **Put the components of a library in the document's namespace,** so a document writes
    `packet`. Two libraries with a component of the same name would clash, and so would a
    library that gains a component named like an entity of the document. Not taken.
*   **Match the version exactly.** Every correction of a library would break every document
    until its import was edited. Not taken.

**Consequences.**

*   A library ships with the compiler: a new version of a library is a new version of the
    command line. While a library's major version is 0, the compiler also holds its previous
    minor version, so that a breaking release of a library does not strand every document
    written for the one before with `LCL-R006`; the text of a library is small, so holding
    two costs little. An older version than that is not held.
*   An official library is compiled by `make content` and by a test of `crates/lcl`, which
    refuses a library with a diagnostic, a key other than `document` and `components`, or no
    version.
*   A library of the author's own cannot be imported until packages exist. Its components
    are declared in the document.
*   A `theme` import is checked for its shape only; themes are not resolved by this
    decision.
*   The packages of milestone 3 change where a library is found, not how an import is
    written, matched or named.
