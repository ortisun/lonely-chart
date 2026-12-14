---
title: "The product"
type: concept
area: overview
date: 2026-12-10
summary: "What lonely-chart is for, who uses it, what it does, the rules it keeps, how its success is measured and the five golden presentations that define done."
---

# The product

lonely-chart is a tool for explaining complex things: a software system, a protocol, a
derivation, a market. An author describes the subject once and tells it as a story in which
the audience can stop, look closer and come back. This page says who the product is for,
what it does, the rules it keeps and how anyone will know that it works.

> **Important.** This page describes the whole product. Its first parts are built: the
> language and its compiler, the commands, the player and the animation engine. What is
> built, and the order of the rest, is in [the roadmap](../project/roadmap.md).

## The idea

Explanations of complex subjects are usually a sequence of separate pictures. A slide shows a
flowchart, the next shows a sequence diagram, the next a screenshot, and the audience has to
work out that the box, the arrow and the button are the same step. The pictures also go
stale, and nothing says which statement was checked against the real system.

lonely-chart keeps one model of the subject. An entity of the model appears in many views,
and a transition between views shows the same entity changing form: the box of the flowchart
becomes the message of the sequence diagram, which becomes the region of the screenshot.
Each statement about an entity links to its evidence and says how strong that evidence is.
The model is a text file in LCL (Lonely Chart Language), so a person, a command and an agent
can all write it, and a review can compare two versions.

## The readers and the authors

| Person | What they want | What the product gives them |
|---|---|---|
| An engineer or architect who explains a system | A story that stays true as the code changes | A story generated from the repository, with every claim linked to source, tests or captures |
| A teacher of a technical subject | To build intuition before the formal statement | Components that behave (a packet, a Pod, an equation), and motion that shows one change at a time |
| A person who does not program | To make a clear story without learning a language | A canvas, templates and an assistant. The language stays out of sight |
| A member of the audience | To understand, at their own pace | A player where they can explore a detail and return to where the story was |
| An agent | To build or update a story for a person | Typed tools over the same transactions the editor uses |

The first user the plan assumes is the engineer or teacher who explains systems
([question 3 of the review](../project/briefs/2026-12-10-review-of-the-master-prompt.md#questions-for-the-owner)).

## What it does

Each capability names the phase of [the roadmap](../project/roadmap.md) that delivers it.

| Capability | In short | Phase |
|---|---|---|
| The language and its compiler | One validated text model for every kind of story | 1 |
| The player | Plays a story in a browser: forward, backward, by chapter, with exploration and return | 1 |
| The studio | A canvas editor with an inspector, a storyboard, an asset drawer and a synchronized code editor | 1 |
| Smart components | Objects with properties, ports and states, such as a packet that gains headers | 1 |
| Storytelling patterns and a didactic linter | Templates for common explanations, and findings such as an overloaded scene or an objective no scene covers | 1 and 3 |
| Diagrams from other tools | Mermaid first: a flowchart or a sequence diagram is a view, its nodes and messages bound to the model, built on 2026-12-12 ([Draw a view from a Mermaid file](../guide/language/draw-a-view-from-a-mermaid-file.md)); then BPMN, Excalidraw and Draw.io | 1 and 3 |
| Portable packages | A story with its assets in one file that opens offline | 1 |
| Stories from a repository | Analysis of source, interfaces and tests, real screenshots from the application's own tests, links from each claim to its evidence | 2 |
| An assistant that proposes | Storyboards, scenes and changes as proposals the author reviews | 2 |
| Mathematics | Equations as trees whose terms move and transform, tied to graphs and sliders | 3 |
| Market explanations | Candles, zones, hypothetical trades and a replay that hides the future | 3 |
| Documentation mode | Text with embedded live scenes from the same model | 3 |
| Teams | A shared server, collaboration, permissions, registries | 4 |

## The rules

1.  **Understanding is the outcome.** The product is judged by whether an audience
    understands, not by how much it animates. A motion that explains nothing is a linter
    finding.
2.  **One model, many views.** A thing is described once. This is what makes transitions
    meaningful and updates cheap.
3.  **Claims carry evidence.** A statement is observed, source-backed, test-backed,
    documented, inferred, unverified or stale, and the story shows which. The product never
    presents an invented endpoint, rule or screenshot as real.
4.  **The author approves.** An agent proposes. Nothing an agent writes is published without
    a person accepting it.
5.  **A story is a file.** It can be versioned, compared, packaged and opened without the
    server that made it.
6.  **The same input plays the same way.** Seeking, replay and export depend on it.
7.  **A simulation says it is one.** An illustrated process is not an executed process. A
    derivation step is verified, conditional, numerical or unverified, and labeled. A market
    replay separates what was knowable at the time from hindsight.

## How success is measured

The master prompt asks for measures of use, not scores from a model. None has been measured.

| Measure | How it is taken | First taken |
|---|---|---|
| Time for a new author to make a first three-scene story | Usability sessions with a stopwatch | Phase 0, on the prototype |
| Task completion in the studio | The share of session tasks finished without help | Milestone 2 |
| Comprehension | Questions answered by viewers after a golden presentation, against the same content as static slides | Milestone 2 |
| Truth of generated stories | The share of generated claims whose evidence a reviewer confirms, on the sample repository | Phase 2 |
| Cost of an update | Manual edits lost after a regeneration | Phase 2, target zero |

## The golden presentations

Five stories define what "works" means. Each is a file in the repository, plays in the
continuous integration of every change, and can be edited, packaged and opened offline. The
order is the order of building, which differs from the order in the prompt because each
story here needs what the one before it proved.

| Order | Story | What it proves |
|---|---|---|
| 1 | OSI Model | The language, the player, components with states (a packet gaining and losing headers), reveal and morph |
| 2 | Kubernetes Internals | The editor, drill-down across levels of detail, state machines, branches for failure and recovery, checkpoints |
| 3 | Payment Lifecycle | Stories from a repository: several notations of one model, real screenshots, evidence, and an update that keeps manual edits |
| 4 | Essence of Derivatives | Equations that transform term by term, a slider that moves the graph and the formula together, labeled verification |
| 5 | Market Structure and Trading | Replay with a market clock, no leak of future data, hypothetical trades with their costs, hindsight kept apart |

The first two are built. A sixth, "A refund, from the sketch to the process", came with
drawings from other tools, before the third: it proves that a story can be told over the
drawings a team already keeps in Excalidraw, Draw.io and BPMN, whose tags open a picture, a
diagram beside them, or a dive into a process two levels deep, as Prezi does
([design 30](../architecture/designs/30-drawings-with-hooks.md),
[the presentation](../../examples/golden/refund-journey/README.md)).

## The license

lonely-chart is open source. The code and the documents are under the MIT license, and the
project's own assets, component libraries, themes, templates and examples are dedicated to
the public domain, so a story made with them owes no attribution
([decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).

## What it is not

*   **Not a slide tool.** There are no slides. There are scenes over one persistent canvas.
*   **Not a brokerage or a trading system.** It sends no order.
*   **Not a process engine.** A BPMN diagram is explained, not executed.
*   **Not a proof assistant.** It labels what was checked and by what.
*   **Not affiliated** with the products that inspired it. Its components and brand are its
    own.

## Related pages

*   [The master prompt](../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
    and [its review](../project/briefs/2026-12-10-review-of-the-master-prompt.md).
*   [The architecture](../architecture/architecture.md).
*   [The glossary](../reference/glossary.md).

## History

| Date | What changed |
|---|---|
| 2026-12-14 | The golden presentation of a refund journey, over drawings with hooks, is built. |
| 2026-12-12 | Mermaid views are built. |
| 2026-12-11 | The note that nothing is built is replaced: the first parts are, and the roadmap says which. |
| 2026-12-10 | The license ([decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)). |
| 2026-12-10 | First written, as the plan before any code. |
