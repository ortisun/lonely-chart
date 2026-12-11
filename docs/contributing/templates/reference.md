---
title: "Template: a reference page"
type: template
area: contributing
date: 2026-11-28
summary: "The shape of a page that lists every item of one kind, complete, for lookup."
---

# Template: a reference page

A reference page is complete and uniform: every item, each in the same shape. There is one
reference page for each kind of item, and a new item is added to it at its place in the page's
order (its group, then alphabetical), never at the end.

```markdown
---
title: "<The kind of item, in the plural, such as: Commands>"
type: reference
area: <area>
date: <the day it is first written, as 2026-11-28>
summary: "<one sentence of at most 200 characters that says what the reader finds>"
---

# <The same title>

<Two to four sentences: what kind of item the page lists, that the list is complete, how it is
ordered, and where the explanation of the items is (a link to the guide).>

## How to read an entry

<The shape of an entry, once: what each column or line means.>

## <A group of items>

### `<item>`

<One sentence of what it is.>

| | |
|---|---|
| **Syntax** | `<...>` |
| **Default** | `<...>` |
| **Limits** | <...> |
| **Since** | <date, with a link to the design or note> |

<What the system does with it. An example from a real run.>

## History

| Date | What changed |
|---|---|
| <date> | First written. |
```
