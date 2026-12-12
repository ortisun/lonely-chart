---
title: "Design 9: Timelines in a document"
type: design
area: architecture
number: 9
status: drafted
date: 2026-12-12
summary: "A timeline enters a document as LCL compiled into the plan: signals and bindings for updaters, kinds from official libraries, no code in the player. Built in milestone 5."
---

# Design 9: Timelines in a document

*   **Status:** Drafted and decided on 2026-12-12 by an agent under the owner's delegation,
    after three independent expert reviews, of language design, of architecture and
    security, and of tools for explanatory animation, which reached the same answer apart
    ([decision record 15](../decisions/0015-a-timeline-enters-a-document-as-lcl-and-runs-no-code.md)).
    It answers [design 7, question 1](07-the-animation-engine.md#6-open-questions). Build
    step 1, this page and the record, is done; nothing else is built.
*   **What works:** nothing a user can run. A timeline is still a program in TypeScript built
    into the player's page, and a document cannot hold one
    ([the animation engine](../animation-engine.md#what-it-is-not)).
*   **Owner's request:** [the brief of the delegated decisions](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md):
    "Inside milestone 2, design 7's first question is answered on paper", and the owner's
    words of that day, "Decida por mim. Use os melhores experts na decisao."
*   **The page for a user:** none yet. The guide page is written with build step 3, in
    milestone 5.

## 1. Goals

*   **Goal 1.** A story mixes scenes of boxes and arrows with scenes of mathematics, and it
    reads as one story: one clock, one outline, checkpoints and choices, and a morph that
    crosses from one kind of scene to the other.
*   **Goal 2.** Each writer of milestone 2 and after can write a timeline: a person on the
    canvas who never sees code, a person writing text, an agent that must repair its output
    against diagnostics, and the authors of the official libraries.
*   **Goal 3.** The seven rules of [the architecture](../architecture.md#the-rules) hold,
    rule 4 above all: a document contains no code.
*   **Goal 4.** The slider of milestone 5 works: "A slider for `h` moves the secant line, the
    graph and the formula together" ([the roadmap](../../project/roadmap.md#milestone-5-mathematics)).
*   **Out of scope:** the build itself, which starts in milestone 5 from a golden
    presentation; the editor's controls for a timeline; video export; solids in a document;
    third-party code of any kind.

## 2. Decisions

*   **Decision 1. A timeline enters a document as LCL, compiled into the plan.** The
    compiler checks it, gives its diagnostics at their spans, writes its canonical form, and
    lowers it into the plan; transactions edit it like any other part. Refused: a timeline
    kept as a program in a package. A canvas cannot drag a position computed inside a
    program, since a transaction edits keys found by path
    ([design 5](05-transactions.md)); the formatter cannot write TypeScript in a canonical
    form; errors would appear in the browser at recording time, not at compile time; an
    object named by the order it arrives breaks rule 2; and an agent that writes a program
    writes code that runs in the player, which rule 4 and the row "Expressions" of
    [the threat model](../threat-model.md) exist to prevent.
*   **Decision 2. No new part of a document.** Objects are entities whose components come
    from a library and appearances in a canvas view; animations are actions of scenes. A
    plot's coordinates are in the units of its axes because an appearance names the axes it
    stands on (`on: axes`), not because the view is of another kind. So a scene of a plot
    has the same story, outline, checkpoints and morphs as a scene of boxes. Refused: a
    section `timelines:` apart, whose steps would be a second clock in the document, and a
    view kind `plot`, which would split one canvas into two.
*   **Decision 3. Updaters become bindings.** What Manim does with a `ValueTracker` and an
    updater is a signal and an expression: `h` is a signal, `set` animates it, and a position
    or a number that reads `h` is bound to it ([design 1, decision 5](01-the-lonely-chart-language.md#2-decisions);
    fixture 10 already writes one). A binding is evaluated at the time of the frame, from the
    value each signal has at that time, so it can be sought (rule 3), and a slider of the
    player is a control that sets a signal. Refused: closures, `become`, and Manim's `dt`
    updaters, which design 7 already refuses for the same reason.
*   **Decision 4. One function an author writes: a curve of one variable.** A component
    `math.function` declares its free variable (`of: x`), and its `value` is an expression
    that may read it: `value: =x * x / 2`. Other expressions call it by its identifier:
    `=parabola(1 + h)`. The variable is bound by the component, not defined by the author;
    the call cannot recurse, because the compiler already refuses a cycle among bindings;
    and its cost is the samples times the cost of the expression. This is the one widening
    of design 1, decision 5, which says an expression cannot define a function. Refused:
    functions defined by the author in general, which Dhall and CUE also refuse to stay
    total.
*   **Decision 5. Kinds come only from official libraries, and no third-party code runs in
    the player.** An object kind (`math.axes`, `math.secant`) is a component of an official
    library compiled into the compiler and imported with a version
    ([decision record 12](../decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md));
    the engine implements it in the runtime. A plugin that brings code of its own is a later
    design, with a sandbox, written when a golden presentation shows the need. Refused now:
    a sandboxed frame or a worker, which cannot answer a frame synchronously and would loosen
    the policy of the offline file, `default-src 'none'` with hashes; and a JavaScript
    interpreter in WebAssembly, ten to fifty times slower than the browser's and larger than
    the budget of the offline file.
*   **Decision 6. The compiler writes the schedule.** Every duration is a constant, and the
    compiler writes each default into the plan from the version of the library: Manim's run
    time of one second and its `smooth` rate never move a stored story. So the compiler
    knows when every step starts and when every checkpoint falls, and the player never
    guesses ([decision record 10](../decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).
    A duration that reads a signal is refused.
*   **Decision 7. The runtime records the plan when it loads it.** A function of the runtime
    builds the engine's objects from the plan and drives the existing `Stage`, so there is
    one engine ([decision record 13](../decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)).
    Refused: an engine written again in Rust, the two engines that record 13 refused, whose
    sines and cosines would also differ between native and WebAssembly builds unless they
    came from one library; and frames recorded ahead of time, megabytes a story, sampled
    rather than sought, without identity, and needing JavaScript in a command line that
    carries none ([decision record 11](../decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md)).
*   **Decision 8. Every object has an identifier from the model.** An object of a timeline
    is an entity or an appearance with its identifier, and a term of a formula has an
    occurrence identifier (`expanded/a#1`, [design 1, decision 3](01-the-lonely-chart-language.md#2-decisions)),
    so a morph matches by identifier. Refused: names given by the order objects arrive, and
    parts selected by their index (`getParts().slice(2, 5)`).
*   **Decision 9. The product's words, not Manim's.** A document writes the verbs it already
    has: `reveal` with an effect (`create`, `write`, `fade`), `morph` matched by entity, and
    `set`. Manim's names stay the names of the TypeScript interface. A step's words become a
    key `caption` on a scene or an action, so the outline and the captions of the player come
    from the same text.
*   **Decision 10. The same plan, the same ports and the same time give the same frame.** A
    text of a timeline from a plan is measured by the runtime's estimate or by metrics the
    theme carries, never by a canvas of the browser, so a frame does not change from one
    machine to another. A formula is carried as TeX source; the player turns it into
    outlines with the version of MathJax it carries, and the plan names that version.
*   **Decision 11. The runtime refuses a plan past its limits.** A plan can reach the player
    without the compiler (`?plan=`), so the runtime keeps its own limits on samples, objects
    and steps, the same as the compiler's, and refuses past them with a message, as it
    already refuses a plan of another form.
*   **Decision 12. The part of the plan stays unstable until milestone 5 proves it.** The
    plan is at version 0; the part a timeline adds is left out of the form of version 1
    until Essence of Derivatives plays from it.

## 3. Contracts

These are the targets of the build, not promises yet. Their exact keys are fixed by build
step 3.

*   **Contract 1. The document.** The gallery's `derivative`
    (`packages/player/src/gallery/derivative.ts`) written as LCL. Every key below that LCL
    lacks today is marked; the rest exists.

    ```yaml
    lcl: 1.0
    document: {id: essence-of-derivatives, title: Essence of derivatives, language: en}
    imports:
      - {library: lonely-chart/math, version: 0.1.0}        # the library is new
    model:
      signals:
        - {id: h, initial: 2, range: [0.01, 2]}
      entities:
        - {id: parabola, component: math.function, of: x, value: =x * x / 2}   # decision 4
        - {id: secant, component: math.secant, curve: parabola, at: 1, run: =h}
    views:
      - id: graph
        kind: canvas
        appearances:
          - {id: axes, shape: math.axes, x: [-1, 4, 1], y: [-1, 6, 1], at: [300, 140], size: [945, 756]}
          - {entity: parabola, on: axes, over: [-1, 3.4], label: "y = x²/2"}   # on: new
          - {entity: secant, on: axes}
          - {id: slope, shape: math.number, value: =secant.slope, prefix: "slope =", at: [1500, 80]}
    stories:
      - id: main
        scenes:
          - id: h-shrinks
            view: graph
            actions:
              - reveal: {target: [axes, parabola], effect: create, duration: 1.5s}   # create: new
              - reveal: [secant, slope]
              - set: {signal: h, to: 0.01, duration: 4s, easing: smooth}
                caption: As h shrinks, the slope falls toward 1.               # caption: new
    ```

    The compiler refuses `run: =h` over a range that holds 0, because `math.secant` divides
    by its run: the domain case of milestone 5 becomes a diagnostic.
*   **Contract 2. The plan.** Each object with its kind, its identifier and its typed
    properties, bindings as checked expressions, each step with its start and duration in
    milliseconds, and the version of MathJax when a formula is present. No field of the plan
    holds a function, a script or a module address.
*   **Contract 3. The runtime.** One internal function, in the manner of
    `recordFromPlan(part, ports) => Timeline`, that reuses `record`, `Stage` and `Timeline`
    unchanged. The engine's TypeScript interface stays internal and free to change.

## 4. Build steps

1.  **This design and decision record 15.** Done on 2026-12-12.
2.  **Expressions,** [design 1, build step 9](01-the-lonely-chart-language.md#4-build-steps):
    the parser, the types, the evaluator and the cost limit, with decision 4's curve. Built
    when a golden presentation first needs a binding. It runs the measure of 200 bindings a
    frame that Phase 0 left open.
3.  **The library `lonely-chart/math` and the first scene,** when milestone 5 opens:
    `math.axes`, `math.function`, `math.secant` and `math.number`, the keys marked new in
    contract 1, the part of the plan, and `examples/golden/essence-of-derivatives` with the
    scene of contract 1 as its fixture.
4.  **The runtime records the plan,** and the player of a story draws marks beside nodes.
    The gallery's `derivative` becomes the oracle of verification 1.
5.  **Formulas and their terms,** the gallery's `formula` written as LCL, after design 1's
    question 4 fixes how a term gets its identifier.

## 5. Verifications

1.  **Equivalence.** The scene of contract 1 gives frames equal as JSON to the gallery's
    `derivative` at sampled times, forward, backward and recorded again.
2.  **The schedule.** The duration and the step starts the compiler writes equal the
    `durationMs` and `steps` the runtime records.
3.  **Every kind is shown.** Each kind of the library has a case in the runtime and a
    specimen in the showroom, and an unknown kind is refused.
4.  **No code.** The schema of the plan has no field of a function, a script or a module;
    the player's bundle has no `eval`, no `new Function` and no `import()` of plan data; and
    a check refuses an offline template whose policy is other than `default-src 'none'`
    with hashes.
5.  **Limits.** Each limit of decision 11 has a test that proves the refusal.
6.  **Parity.** The fixtures of timelines join the comparison of the native compiler with
    WebAssembly, and a frame's hash is equal in Node and in Chrome with the runtime's
    estimate of text.
7.  **Budgets.** The time to record a plan when it loads, and the size of the offline file
    with the engine, measured in a verification note.

## 6. Open questions

*   **Question 1.** Whether a bounded repetition with a count known at compile time enters
    the language, for a Riemann sum or a grid, or whether a component with a count property
    (`math.riemann: {n: 8}`) is always enough. Answered when a golden presentation needs one;
    components come first.
*   **Question 2.** How the studio edits a position bound to a signal: the handle drives the
    signal, as in Sketch-n-Sketch, or is locked and shows the expression. Answered by the
    design of the editor in milestone 2 and by the usability sessions.
*   **Question 3.** Whether the offline file carries MathJax only for a plan with a formula,
    and the license of its fonts. Answered when milestone 5 opens.
*   **Question 4.** Whether solids and the camera's angles fit a canvas view with `on:`, or
    need a view of their own. Answered when a golden presentation needs a solid.

## 7. What the build changed

*   **Build step 2** is built in the compiler on 2026-12-12: expressions are read, checked
    and written into the plan as trees, with the signals of the model
    ([the expressions](../../reference/expressions.md)). The plan carries a binding as
    `{"expression", "tree"}`, so the runtime evaluates a tree and never reads LCL, as
    decision 1 asks. The same day the runtime evaluates the trees at every frame, as decision
    3 asks, and the measure of 200 bindings a frame is run
    ([the note](../../verification/2026-12-12-two-hundred-bindings-a-frame.md)). Decided by an agent under the owner's
    instruction, each a two-way door: the runtime writes a tree once as a flat program for a
    stack, five times faster than walking the tree at the cost limit; a value that is not
    finite leaves its part out of the frame; and question 2 is answered for now by what the
    studio already does, a part whose place is an expression is not moved by a drag, and
    the message points to the code, until the usability sessions show that a handle should
    drive the signal. Decision 4's curve is not built.
