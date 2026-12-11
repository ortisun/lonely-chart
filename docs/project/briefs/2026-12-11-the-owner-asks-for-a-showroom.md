---
title: "The owner asks for a showroom"
type: brief
area: project
date: 2026-12-11
summary: "The owner's request for a showroom of every example and capability of the product, and the rule that every creation or correction updates it."
---

# The owner asks for a showroom

The owner asked for one page that shows everything the product can do, and made keeping it
current a rule of every change. This page keeps the instruction as given and says which
pages and checks it changed.

## The instruction, as received

> Crie um show room com todos exemplos e capacidades. deixe como regra a atualizacao so
> showroom sempre que houver criacao ou correcoes.

In English: create a showroom with every example and capability. Make it a rule that the
showroom is updated whenever something is created or corrected.

## What it changed

| Rule before | Rule now | Where it is written |
|---|---|---|
| The examples of the product were spread across the golden presentations, the gallery of timelines, the tests and the pages | One page, the showroom, shows every golden presentation, every timeline of the gallery, every capability of the animation engine, every asset of the asset sets and both themes | [Browse the showroom](../../guide/player/browse-the-showroom.md), [the player, "The showroom"](../../reference/player.md#the-showroom) |
| A change brought its documents, and nothing asked it to show itself | A creation or a correction of what a person sees adds or updates its entry in the showroom, in the same branch | `CLAUDE.md`, [the development guide, "What a change shows"](../../contributing/development.md#what-a-change-shows) |
| No check saw what the showroom lacks | A test refuses an object or an animation of the engine that no entry of the showroom shows. Assets and golden presentations enter the showroom by themselves. `make showroom-follow` refuses a branch whose `feat` or `fix` commits of a scope a person sees change nothing in the showroom | `packages/player/test/showroom.test.ts`, `tools/check_showroom_follow.py`, `Makefile` |
