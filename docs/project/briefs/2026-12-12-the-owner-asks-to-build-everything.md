---
title: "The owner asks to build everything"
type: brief
area: project
date: 2026-12-12
summary: "The owner asks agents to build the whole roadmap without stopping or asking, deciding with experts; the studio no longer waits for the usability sessions."
---

# The owner asks to build everything

The agents reported that the parts of milestone 2 no person sees were done, and that what
remained waited for the owner: release 0.1.0, the five usability sessions, and the studio
those sessions would shape. The owner answered with an instruction that changes the order of
the roadmap. This page keeps the instruction as given and says what it changed.

## The instruction, as received

> Seguir e nao parar até ter implementado tudo. Nao me perguntar mais nada. Decida com os
> experts.

In English: keep going and do not stop until everything is built. Do not ask me anything
more. Decide with the experts.

## How it is read

*   **Everything** is the roadmap: the rest of milestone 2, then milestones 3 to 8, each
    item from its fixture or test, with its documents and its entry in the showroom.
*   **Decide with the experts** extends the delegation of 2026-12-11
    ([the brief](2026-12-11-the-owner-delegates-the-pending-decisions.md)) to every question
    the build meets: independent expert reviews read the documents and the code without the
    agent's recommendation, the agent decides, and a decision record or a design says so,
    with "accepted under the owner's delegation" in its status.
*   **It does not cover the acts `CLAUDE.md` reserves:** cutting a release, pushing a tag
    and merging into `main` stay the owner's. Release 0.1.0 is ready to cut whenever the
    owner chooses.
*   **It does not replace people.** The usability sessions need real people who have not
    seen the product; no agent plays them. They are run later, on the built studio rather
    than on the prototype, and their findings correct what was built.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| The parts of milestone 2 a person sees waited for the five usability sessions, run after release 0.1.0 | The studio is built now, in the order of design 2's build steps; the sessions are run on the built studio, and their findings enter as corrections | [The roadmap](../roadmap.md), milestone 2 |
| One milestone is open at a time | Milestones 2 and 3 are open together, one agent on each, because building everything without stopping needs both agents at work and their files barely overlap; later milestones open as one of the two finishes | [The roadmap, "How the work is done"](../roadmap.md#how-the-work-is-done) |
| An agent stopped to report what waited for the owner | An agent goes on to the next item of the roadmap, and reports at the end | The agents' memory |
| Questions the owner was to answer, such as design 2's questions 1 and 2 | Decided by the agent after expert reviews, and open to correction by the sessions and by the owner | [Design 10](../../architecture/designs/10-the-studio.md) |
