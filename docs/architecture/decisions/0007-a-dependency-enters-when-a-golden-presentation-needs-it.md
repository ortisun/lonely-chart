---
title: "0007: A dependency or a service enters when a golden presentation needs it"
type: decision
area: architecture
number: 7
status: accepted
date: 2026-12-10
---

# 0007: A dependency or a service enters when a golden presentation needs it

Status: proposed on 2026-12-10 and accepted on 2026-12-11 with the change below, by the
owner's delegation of the pending decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)).

**Context.** [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
names more than forty libraries, engines and services, most of them with the words
"evaluate", "optional" or "only when justified". It also defines five golden presentations as
executable acceptance fixtures.

**Problem.** Without a rule, each named item is argued separately, and the ones that are
interesting to integrate get integrated.

**Decision.** A library, an engine, a notation, a theme or a service is added to the
repository when a golden presentation, or a milestone of
[the roadmap](../../project/roadmap.md) that leads to one, cannot pass without it. The pull
request that adds it names the fixture that needs it and records the license. An item named
by the prompt that no fixture needs yet is listed as postponed in
[the architecture](../architecture.md), with the measurement or the fixture that would
bring it in.

A provisional fixture may stand in for a golden presentation that is not written yet: a named
timeline of the gallery of the player that `make check` records and checks, bound to a named
golden presentation of the roadmap. When that presentation is written it uses the
dependency, or the dependency leaves. A specimen of the showroom never counts, because the
showroom has a specimen of every capability by rule. MathJax and the modules of D3 entered
this way, for Essence of Derivatives and the networks of milestone 2
([decision record 13](0013-one-engine-records-timelines-after-manim-in-the-runtime.md)).

**Alternatives.**

*   *Proofs of concept for every candidate in Phase 0.* The prompt can be read that way.
    Most of the proofs would answer questions that no milestone asks yet.
*   *Decide case by case.* This is the absence of a rule.

**Consequences.**

*   Phase 0 has spikes only for the choices that Phase 1 depends on.
*   A sixth golden presentation is how a new domain enters the plan.
*   Some integrations the prompt lists may never be built.
