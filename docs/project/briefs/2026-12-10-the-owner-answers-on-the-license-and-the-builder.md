---
title: "The owner's answers on the license and on who builds"
type: brief
area: project
date: 2026-12-10
summary: "The owner's answers to two questions of the review: the license is the most permissive possible, and one person builds the product with agents."
---

# The owner's answers on the license and on who builds

The owner answered two of the questions that
[the review of the master prompt](2026-12-10-review-of-the-master-prompt.md#questions-for-the-owner)
left open. This page keeps the answers as given and says which pages each one changed.

## The answers, as received

> 1. Mais permissivo possivel. 2. EU com agents.

In English: the license is the most permissive possible, and the owner builds the product
alone, with agents.

## What each answer changed

| Question of the review | Answer | Where it is written |
|---|---|---|
| 1. Is the product open source, and under which license? | Open source, as permissive as possible | [Decision record 9](../../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md) reads this as the MIT license for code and a public-domain dedication for the project's own content. The policy for dependencies is in [the architecture](../../architecture/architecture.md#dependencies-and-their-state), and the one for assets in [the monorepo](../../architecture/monorepo.md#the-rules) |
| 2. Who builds it? | One person with agents | [The roadmap](../roadmap.md#how-the-work-is-done) says how the work is arranged around one reviewer, and [risk 17](../risks.md) changed from unknown capacity to the limit of one person's attention |

## What is still open

Questions 3 to 6 of the review: who the first user is, whether decision records 1 to 7
stand, which model provider is the first adapter, and whether the documents stay in English.
