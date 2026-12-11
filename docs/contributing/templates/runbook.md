---
title: "Template: a section of the runbook"
type: template
area: contributing
date: 2026-11-28
summary: "The shape of one case of the runbook: how a failure shows, what it means and what to do."
---

# Template: a section of the runbook

The runbook is one page with one section for each case. A new case is a new section placed
with the other cases of the same part. Each section is read by someone under pressure: the
steps come first and the explanation after.

```markdown
## <The case, as the operator sees it: "The instance halted with REFERENCE_UNAVAILABLE">

**How it shows.** <The log event, the line of the command's output, the exit code.>

**What it means.** <One or two sentences.>

**What to do.**

1.  <A command, complete.> <What it should print.>
2.  <...>

**How to know it is repaired.** <The command and the output that prove it.>

**If that does not work.** <The next thing to try, or what to collect before asking.>
```
