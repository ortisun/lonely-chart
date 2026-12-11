---
title: "Template: a guide page"
type: template
area: contributing
date: 2026-11-28
summary: "The headings of a page that explains one part of the system and how to use it."
---

# Template: a guide page

Copy the block below into a new file in the area's folder under `guide/`, fill it, add the
page to the area's index and to `mkdocs.yml` at its place in the learning order. The rules are
in [the documentation standard](../documentation-standard.md).

```markdown
---
title: "<The subject, as a reader would name it>"
type: guide
area: <area>
date: <the day it is first written, as 2026-11-28>
summary: "<one sentence of at most 200 characters that says what the reader finds>"
---

# <The same title>

<Two to four sentences: what this part of the system is, what the reader can do with it, and
what this page holds. No history.>

## What it does

<The idea in plain words. What goes in, what comes out, and the question it answers. Explain
each term of a specialist field where it first appears, or link to the glossary.>

## How it works

<The mechanism, in the order things happen. A diagram for a flow or a structure, then a
sentence that says what the diagram shows. Each rule with its reason beside it.>

## <A task, starting with a verb: "Collect the quotes">

<The command, complete, in a `bash` block. Then what it prints, from a real run, in a `text`
block. Then how to read the output. One section for each task, in the order they are done.>

## What it writes

<A table of the files or records: the path from the root of the repository, what each holds,
and what replaces it.>

## Limits

<What it does not do, what was not checked, what is planned and not built. Each with a link to
the note or the roadmap line that says so.>

## What was measured

<Only the figures a reader needs to trust or to use the part, each with its date, its period
and a link to the verification note. The method and the detail stay in the note.>

## Related pages

*   <The reference pages: its commands, its settings.>
*   <The design that specified it, the decisions it follows.>

## History

| Date | What changed |
|---|---|
| <date> | First written. |
```
