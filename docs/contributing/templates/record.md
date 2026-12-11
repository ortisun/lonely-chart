---
title: "Template: a verification note"
type: template
area: contributing
date: 2026-11-28
summary: "The opening of a dated note of something that was measured or run."
---

# Template: a verification note

A note records what a measurement found on its day. Name the file with the day first, add a
row to [the register](../../verification/README.md), and run
`uv run python tools/check_docs.py --write-timeline`. The note is not rewritten later: what
followed is added at the end with its own date.

```markdown
---
title: "<What was measured, as a noun phrase>"
type: record
area: verification
number: <only for a verification that a design numbered>
date: <the day it was run>
---

# <The same title>

**Date:** <2026-11-28>.

**What was run:** <the command or the script, and the commit>.

**On what:** <the data (instrument, interval, span) or the environment>.

**The result: <one or two sentences, in bold, with the figures that matter.>**

**What it does not cover:** <what was not measured, and what must not be concluded.>

## The figures

<Tables, each figure with its unit and its period.>

## How it was done

<The method, so that another person can repeat it. A script that proves the figures lives
beside this note and shares no code with the system.>

## What follows

<What this changes in a living page, a design or the plan, with links.>
```
