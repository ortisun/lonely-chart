---
name: lonely-chart-documentation
description: The documentation practice of lonely-chart. Use whenever a change implements a feature, corrects a bug, changes performance, adds a diagnostic, a command, a key, a crate or a dependency, or touches any page under docs/ or any public item of the code. Gives what each kind of change must document, how to write tutorials, guides, references, concepts, diagnostics, code documentation and diagrams that experts would call rich, and the checks that enforce it. Triggers on "document", "docs", "documentation", "README", "guide", "reference", "rustdoc", "doc comment", "error message", "diagnostic message", "changelog", "feature done", "bug fixed".
---

# Documentation practice for lonely-chart

The owner's rule (`CLAUDE.md`): a feature or a correction is not done until its documents are
written, and the documents are rich. This skill says how. The rule and its table of what each
kind of change brings live in `docs/contributing/documentation-standard.md`, section "What a
change documents"; the same page holds the folders, the kinds of page and the rules of
writing. Read it before writing. The user-level `documentation-system` skill is the base of
that standard.

## The order of work

1.  **Before the code, write the reader's question.** For a feature: who uses it, and what
    do they type or click? For a correction: what did the reader see, and what was promised?
    A fixture or a test fixes the answer (README driven development, Preston-Werner, 2010).
2.  **Find the page that owns each subject** by searching `docs/` for the names involved.
    Edit it in place. Create a page only for a new part of the system.
3.  **Write each kind the change needs** (the table in the standard). A change a person
    uses usually needs a guide section, a reference entry and a glossary word. A change in
    how the system is built needs a concept page.
4.  **Run every example you show** and paste the real output. Prefer an example that a test
    runs: a doctest, a fixture, a command in a test of the command line.
5.  **Sweep**: the folder's index, the glossary, the roadmap, `mkdocs.yml`, the history table
    of each page changed, the timeline after a record.
6.  **Run `make check`.** It refuses a feature without pages (`docs-follow`), public code
    without documentation (`missing_docs`, `rustdoc`), a diagnostic without its entry
    (`fixtures`), and a page that breaks the standard (`docs`).
7.  **Report the pages changed**, or say that none was.

## The principles

1.  **Four kinds of page for four needs** (Procida, Diátaxis). A tutorial teaches by doing,
    a guide helps a task, a reference lists every item, a concept explains why. A page that
    mixes them serves no reader. Here: tutorials in `overview/`, guides in `guide/<area>/`,
    references in `reference/`, concepts in `architecture/` and in the guide.

2.  **Every page is page one** (Baker, *Every Page is Page One*, 2013). A reader arrives from a
    search or a link. The opening paragraph says what the page is about and what the reader
    finds, with no history, and the page links to what it assumes.

3.  **Act first, then explain** (Carroll, *The Nurnberg Funnel*, 1990, minimalism). A guide
    starts from the reader's task, gives the steps as orders, shows the result of each, and
    says what to do when it goes wrong. Explanation that the task does not need goes to a
    concept page.

4.  **Readers scan** (Redish, *Letting Go of the Words*, 2012). Headings say what the section
    holds, the important word comes first, a table replaces a paragraph of comparisons, and
    a list holds items, never an argument.

5.  **One style, written down** (Google developer documentation style guide; Microsoft
    Writing Style Guide). Present tense, active voice, second person in guides, plain words,
    one word for one thing, sentence-case headings, code in code format, no em dash, and
    American spelling. The standard's "How to write" section is this project's style guide.

6.  **Show a real example for every claim a reader acts on** (Bhatti, Corleissen,
    Lambourne, Nunez, Waterhouse, *Docs for Developers*, 2021). A command with its real
    output, a document with the diagnostics it gives, a function with a doctest. An example
    that is not run drifts; one that a test runs cannot.

7.  **Documentation lives with the code and is checked like code** (Write the Docs, "Docs as
    Code"; Martraire, *Living Documentation*, 2019). Pages change in the same branch as the
    code, a check refuses what a machine can see, and what can be generated from one source
    (the timeline, the reference of codes against `codes.json`) is generated or compared.

8.  **Document the public surface of the code** (Rust API Guidelines, "Documentation";
    the rustdoc book). Every public item says what it is for (`missing_docs`). A crate and a
    module open with an example (C-CRATE-DOC, C-EXAMPLE). A function documents its
    `# Panics` and `# Errors` (C-FAILURE). Items link to their neighbors with intra-doc links
    (C-LINK). Examples use `?` rather than `unwrap` where they can (C-QUESTION-MARK).

9.  **A diagnostic is documentation the reader meets at the worst moment** (Czaplicki,
    "Compiler Errors for Humans", 2015). The message says what is wrong in the reader's
    words, where, and what to do, in one or two sentences. It shows the reader's own text,
    names the related place, and offers a fix only when the fix is certain. Its reference
    entry adds the reason for the rule and an example.

10. **A diagram has one level of zoom and a sentence after it** (Brown, the C4 model). It has
    a title or an introducing sentence, a key for every color and shape, labeled arrows, and
    is drawn in Mermaid in the page, in the light theme of the documents.

11. **Decisions and measurements are records, kept apart** (Nygard, 2011; the standard).
    A choice that is expensive to reverse is a decision record. A figure is a dated
    verification note, and the living page states the figure with a link to it.

12. **Release notes speak to the user** (Keep a Changelog 1.1.0). The summary of a `feat` or
    `fix` commit becomes a line of `CHANGELOG.md`, so it says what changed for a user, not
    what was edited. A breaking change says, in its footer, what the user does.

## Rich, checked page by page

A page is rich when a reader of its kind can stop reading with the answer. Check before you
finish:

*   **Tutorial**: a person who never saw the product reaches a working result by following
    it, and every step shows what they should see.
*   **Guide**: it starts from the task. Each step is an order with its result. It has a
    worked example from a real run, the ways the task fails with the diagnostic each one
    gives, and links to the reference for every item it uses.
*   **Reference**: it is complete (a check compares it to its source when one exists), every
    entry has the same shape, and each entry has an example.
*   **Concept**: what it is, a diagram of the parts, the rules with their reasons, what it is
    not, and the records behind it.
*   **Code**: every public item is documented, modules open with a doctest, panics and
    errors are stated.
*   **Every page**: front matter, an opening that stands alone, the limits and what is not
    built, a history row for this change, no finding from `tools/check_docs.py`.

## Before you finish

*   `make check` passes, including `docs-follow`, `rustdoc` and `fixtures`.
*   Each kind of page the standard's table asks for this change exists or was updated.
*   Every example shown was run on this branch, and its output is the real one.
*   No page describes as built what is not.
*   The report of the task lists the pages changed.

## Related skills

`documentation-system` for the standard itself, `lonely-chart-architecture` for decision
records and diagrams of structure, `lonely-chart-ux-patterns` for the words of errors and
controls, `lonely-chart-visual-design` for figures and screenshots,
`lonely-chart-project-organization` for what done means.

## Sources

*   Baker. *Every Page is Page One*. XML Press, 2013.
*   Bhatti, Corleissen, Lambourne, Nunez, Waterhouse. *Docs for Developers: An Engineer's
    Field Guide to Technical Writing*. Apress, 2021.
*   Brown. The C4 model for visualizing software architecture, c4model.com.
*   Carroll. *The Nurnberg Funnel: Designing Minimalist Instruction for Practical Computer
    Skill*. MIT Press, 1990.
*   Czaplicki. "Compiler Errors for Humans", elm-lang.org, 2015.
*   Google. Google developer documentation style guide, developers.google.com/style.
*   Keep a Changelog 1.1.0, keepachangelog.com.
*   Martraire. *Living Documentation*. Addison-Wesley, 2019.
*   Microsoft. Microsoft Writing Style Guide, learn.microsoft.com/style-guide.
*   Nygard. "Documenting Architecture Decisions", 2011.
*   Preston-Werner. "Readme Driven Development", 2010.
*   Procida. Diátaxis, a systematic approach to technical documentation, diataxis.fr.
*   Redish. *Letting Go of the Words*, 2nd edition. Morgan Kaufmann, 2012.
*   The Rust API Guidelines, "Documentation", rust-lang.github.io/api-guidelines.
*   The rustdoc book, doc.rust-lang.org/rustdoc.
*   Write the Docs. "Docs as Code", writethedocs.org.
