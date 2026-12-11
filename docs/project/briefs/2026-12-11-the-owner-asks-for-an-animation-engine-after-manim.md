---
title: "The owner asks for an animation engine after Manim"
type: brief
area: project
date: 2026-12-11
summary: "The owner's request: study Manim, the library behind the 3Blue1Brown videos, and rebuild its capabilities natively for the browser, as one engine with the rest of the product."
---

# The owner asks for an animation engine after Manim

The owner asked for the capabilities of Manim, rebuilt for the browser and made one with the
patterns of this project. This page keeps the request and the two instructions that followed
it as given, and says what each one changed.

## The request, as received

> Quero que os melhores experts analisem o que foi feito no manin, que é apresentado no canal
> 3bluebrow, e refaçam todas as capacidades em algo nativo do browser/d3. Se aprofunde nos
> padroes desse projeto para que fique uma solucao coesa e solida. Faca como uma engine
> apartada caso fique melhor em termos arquiteturais.

In English: I want the best experts to analyze what was done in Manim, which is shown on the
3Blue1Brown channel, and to rebuild all its capabilities in something native to the browser
and D3. Go deep into the patterns of this project so that the solution is cohesive and
solid. Make it a separate engine if that is better in terms of architecture.

## The first instruction that followed

While the work was laid out as a package of its own, the owner wrote:

> Deixe uma engine só... quero que tenhamos uma engine que crie animacoes, svg etc...

In English: Keep one engine only. I want us to have one engine that creates animations, SVG
and so on.

## The second instruction that followed

> o melhor é realmente usarmos o d3?

In English: is it really best to use D3?

The answer given, which the owner let stand: not as the foundation. D3 draws through
`d3-selection` and moves through `d3-transition`, which keeps a clock of its own, and the
product has one clock (the architecture, rule 3). The modules of D3 that only compute enter
as mathematics for the runtime, as the architecture already planned, and the engine draws
native SVG through the renderer the product has.

## A third instruction, on the first page of the repository

During the same work the owner wrote:

> Aproveite pra melhorar o readme principal. Ele deve ser a nossa "landing page de
> documentação".

In English: take the chance to improve the main README. It must be our "landing page of the
documentation".

## What it changed

| Before | Now | Where it is written |
|---|---|---|
| The runtime computed the frames of a story from a plan, and was "not a general animation library" | The same runtime also records a timeline of objects and animations written as a program, after Manim, and gives its frame at any time. A frame carries the marks of a timeline beside the nodes of a story, and one renderer draws both | [Design 6](../../architecture/designs/07-the-animation-engine.md), [the animation engine](../../architecture/animation-engine.md), [the runtime and the player](../../architecture/runtime-and-player.md) |
| The work started as a package apart, `packages/animation-engine` | One engine: the objects, the animations and the timeline live in `packages/visual-runtime`, the drawing in `packages/renderer-svg`, and the page that plays a timeline in `packages/player` | [Decision record 13](../../architecture/decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md), proposed |
| D3 was planned as "math for the runtime", with no module installed | The modules of D3 that compute are dependencies of the runtime, and `d3-selection` and `d3-transition` stay out | [The architecture](../../architecture/architecture.md#the-technology-choices), decision record 13 |
| The README of the repository held one long paragraph on the state of the build | The README is the first page of the documentation: what the product is, a picture of it, how to run it, what is built, and where to read next | `README.md` |
