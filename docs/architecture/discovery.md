---
title: "Discovery"
type: concept
area: architecture
date: 2026-12-13
summary: "How lonely-chart reads a repository: the sweep of every file, the analyzers that turn files into facts, and the tracer that follows each flow from its entry point."
---

# Discovery

Discovery reads a repository and writes what it found as a document of LCL whose every
claim cites its evidence. It is built in four stages: a sweep of every file, analyzers that
turn files into facts, a tracer that follows the flows through the facts, and the writer of
the document. This page explains each stage, the rules they keep, and why the tracer knows
no language. [Discover a repository](../guide/repository/discover-a-repository.md) runs it.

## The idea

A person asks about a system by what happens: "what happens when a payment is captured?"
Discovery answers from the code alone, without running it. In the sample payment platform,
the answer is a flow: the server receives `POST /payments/{id}/capture`, `route` finds the
payment, the `switch` of `change` picks `capturePayment`, whose guard lets only an
authorized payment through, and `PaymentStore.save` keeps the result. The answers are 404,
409 and 422. Each step cites the line of its call.

## The parts

```mermaid
flowchart LR
    repo["repository<br/>at a revision"] --> sweep["sweep<br/>every file, a kind"]
    sweep --> inventory["inventory<br/>and coverage"]
    sweep --> analyzers["analyzers<br/>typescript, openapi,<br/>manifests, markdown"]
    analyzers --> facts["facts<br/>calls, entry points,<br/>guards, transitions"]
    facts --> tracer["tracer<br/>flows from<br/>entry points"]
    tracer --> flows["flows<br/>steps, answers, gaps"]
    facts --> recipes["recipes<br/>map, record, states,<br/>every-request,<br/>sequence, decision"]
    flows --> recipes
    recipes --> writer
    facts --> writer["writer<br/>entities, relations,<br/>records, views"]
    writer --> layer["generated layer<br/>.lcl.xml"]
    writer --> mermaid["Mermaid files<br/>generated/&lt;repository&gt;/"]
```

Each box is a stage or what it writes; the arrows are the order they run in.

*   **The sweep** lists every file the index of Git tracks, gives each a kind from its path
    and first bytes, and reports what no analyzer reads as coverage
    ([the inventory](../reference/inventory.md)).
*   **The analyzers** are plugins compiled into `crates/lcl-discover`, behind the trait
    `Analyzer`. Each claims files, reads one at a time into facts, then links the names of
    all its files. The analyzer of TypeScript reads with Tree-sitter, and resolves a call
    through the imports and the types the code writes
    ([the facts](../reference/facts.md)).
*   **The tracer**, `crates/lcl-discover/src/flows.rs`, reads facts alone. It finds the
    entry points, walks each flow from its entry point, and names its gaps
    ([the flows](../reference/flows.md)).
*   **The recipes**, `crates/lcl-discover/src/recipes.rs`, read the facts and the flows
    and draw the views of a presentation, behind the trait `Recipe`: each one says which
    subjects it applies to and draws a view of each, a canvas or a Mermaid file, with the
    entities and relations its parts draw ([Recipes](#recipes)).
*   **The writer** turns the model and the views into the generated layer and the Mermaid
    files, which the compiler checks together before anything is written.

### How the tracer walks

The tracer starts at what the code declares. A route a framework registers, such as
`app.post("/loans", borrow)`, is a flow that starts at its handler. A server with no routes,
such as the payment platform's `createServer` callback, holds a **dispatcher**: a function
whose comparisons of the method and of the number of parts of the path, or whose `switch`
on a value, decide which branch a request takes. Each operation of the interface
description is traced from the server with its method and path, and the dispatcher's
decisions pick the branch: `parts.length === 1` and `method !== "POST"` lead to create, the
case `"capture"` of `change` to capture. The steps before the first dispatcher, and the
answers to every error, form one flow of their own, `every-request`.

A walk follows the calls in the order they run, depth first. A call inside the arguments of
another runs first, so `createPayment(store.nextId())` gives `nextId` before
`createPayment`. Three kinds of call fold into the step that makes them, so a flow reads as
the steps a person names:

*   a function written in place, such as a callback;
*   a helper of the same module that decides nothing, and a check that only refuses, such
    as `requireStatus`, whose guard then reads the literal the call passed: "only an
    authorized payment";
*   a quiet helper that calls nothing and changes no record, such as `ok(body)`.

## Recipes

A recipe is a rule that draws one kind of view, with a test of when it applies, so a
repository gets the views its shape calls for and no other. Six are built
([design 29](designs/29-presentations-of-the-flows.md#decision-4-drawings-come-from-recipes-chosen-by-the-shape-of-the-flows)):

| Recipe | Applies when | Draws | Drawn as |
|---|---|---|---|
| `map` | The code has a module an analyzer read | `map`: each module, and an arrow where one calls another | A canvas |
| `record` | A flow changes a type of record the code declares | `record-<record>`: its fields, and the records it holds | A canvas |
| `states` | A field takes 3 values or more in the transitions the code writes | `states-<record>-<field>`: each value, and each transition labeled by its flows | A canvas |
| `every-request` | The code dispatches or catches, and the flow `every-request` has steps | `every-request`: those steps and the answer to each error | A Mermaid sequence |
| `sequence` | A flow passes through 3 modules or more | `sequence-<flow>`: its steps as messages between modules, each guard on its message | A Mermaid sequence |
| `decision` | A flow has 2 refusals or more, or reaches 2 states or more | `decision-<flow>`: each check as a question, the refusal on `no`, the state at the end | A Mermaid flowchart |

```mermaid
flowchart LR
    module["module entity<br/>module-src-payments"] --- map["map<br/>a box"]
    module --- sequence["sequence-capture<br/>a participant"]
    state["state entity<br/>payment-status-captured"] --- states["states-payment-status<br/>a box"]
    state --- decision["decision-capture<br/>the end"]
```

Two views that draw one thing bind the same entity, so the player morphs one into the
other: a module is one entity on the map and in every sequence, a state one entity on the
states and in every decision. Each line of the figure joins an entity to a view that draws
it.

*   **An identifier comes from the subject.** `module-src-payments` from the module's path,
    `payment-record` from the record's name, `sequence-capture` from the flow, so a
    regeneration keeps what an author's document names.
*   **Every part cites what it rests on.** An entity a recipe draws cites the declarations
    of its module, its type or its transition, as records of the kind `source`.
*   **A Mermaid file is read before it is written.** The compiler's reader checks each
    file with the layer, and a file it refuses stops discovery with nothing written.
*   **A recipe draws, it does not order.** The slides that reveal these views in an order
    for an audience come from a pattern of slides, which is not built yet.

## The rules

*   **Only the code is evidence.** An operation of a description is a flow only when a
    branch of the code matches its method and path; one that matches nothing is a gap of
    the coverage, and one joined by a function's name alone is marked `inferred`. A
    description can be wrong; the code is what runs.
*   **A flow is never completed by a guess.** A walk that cannot go on ends in a gap at the
    call it stopped at: `unresolved`, `bound` at 6 calls deep or 40 steps, `cycle`, or
    `outside-coverage`. A reader sees where the story stops.
*   **The tracer knows no language.** It reads facts, so a new language is a new analyzer
    and nothing else (design 29, Goal 4).
*   **The same revision gives the same flows.** Every list is sorted, every identifier is
    made from what the code holds, and no budget counts time.
*   **Text people wrote is data.** Comments are never read, and a literal enters a fact only
    when it has the form of a name, a code or a path, so a planted instruction cannot reach
    a flow ([the threat model](threat-model.md)).

## What it is not

*   **Not a call graph.** A call graph joins every function to every function it may call,
    and mixes every operation in one tree, because it does not evaluate which branch a
    method and a path take. A flow is one path, from one entry point.
*   **Not a runtime trace.** Nothing of the repository runs while discovery reads it.
    `explore` runs it afterwards, in the sandbox, and `explore --capture` records what a
    browser saw a click send as `observed` evidence on the entities of those operations
    ([decision record 48](decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md));
    the steps of a flow between them are not traced at run time.
*   **Not a type checker.** The analyzer of TypeScript reads the types the code writes and
    follows imports by relative path; it does not infer the type of an expression, so a
    call through a value of unknown type is `unresolved`.

## Related pages

*   [Discover a repository](../guide/repository/discover-a-repository.md): run discovery,
    read the inventory, the facts, the flows and the views the recipes draw.
*   [The inventory](../reference/inventory.md), [the facts](../reference/facts.md) and
    [the flows](../reference/flows.md): every key.
*   [Design 26](designs/26-from-a-repository-to-a-story.md): the first cut of discovery.
*   [Design 29](designs/29-presentations-of-the-flows.md): the sweep, the analyzers, the
    tracer, and the presentations they lead to.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | Recipes: the six recipes that draw the views of a presentation, and how two views share an entity. |
| 2026-12-13 | What it is not: `explore --capture` records `observed` evidence, not a trace of a flow. |
| 2026-12-13 | First written, with the tracer of design 29. |
