---
title: "Template: a decision record"
type: template
area: contributing
date: 2026-11-28
summary: "The headings of a record of one decision that is expensive to reverse."
---

# Template: a decision record

A decision record is written when a choice would be expensive to reverse. Its number is the
next one in `architecture/decisions/`. After it is accepted its text does not change; only its
status does, and a later record says what replaced it. Add its line to
[the index of decisions](../../architecture/decisions/README.md), run
`uv run python tools/check_docs.py --write-timeline`, and edit every living page the decision
changes.

```markdown
---
title: "<number>: <the decision, as a statement>"
type: decision
area: architecture
number: <number>
status: <proposed | accepted | amended | superseded | withdrawn>
date: <the day it was decided>
---

# <number>: <the decision, as a statement>

Status: <accepted on 2026-11-28>. <Who decided, and in whose words when the owner did.>
<Which records it replaces or changes.>

**Context.** <What was true when the choice came up.>

**Problem.** <What had to be chosen, and why it could not be left open.>

**Decision.** <What was chosen, in one paragraph a reader can quote.>

**Alternatives.** <Each one that was weighed, and why it was not taken.>

**Consequences.** <What becomes easier, what becomes harder, what must now be built or kept.>
```
