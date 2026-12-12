---
title: "Design 20: The didactic pass"
type: design
area: architecture
number: 20
status: built
date: 2026-12-12
summary: "A sixth pass of the compiler checks what a story teaches, without a model: objectives covered, at most seven new things a scene, nothing used before it is shown; never an error."
---

# Design 20: The didactic pass

*   **Status:** Drafted and built on 2026-12-12, in Build steps 1 to 4.
*   **What works:** every compile, in `validate`, `build`, `serve` and the WebAssembly
    compiler, reports the seven findings `LCL-D001` to `LCL-D007`; the showroom lists the
    findings of each story under its tile.
*   **Owner's request:** milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out):
    "The didactic linter reports the findings that need no model: an objective no scene
    covers, a scene over a set number of new elements, a symbol used before it is
    introduced, a transition with no reduced-motion form." The decisions below were taken
    with two independent expert reviews, under
    [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md).
*   **The page for a user:** [Check a document, "Check what a story teaches"](../../guide/language/check-a-document.md#check-what-a-story-teaches).

## 1. Goals

*   **Goal 1.** An author learns, from the compiler, where a story breaks a rule that the
    research on learning from pictures and words gives with confidence: an objective with
    no scene, a scene with too much that is new, an action the viewer cannot see.
*   **Goal 2.** No finding stops a story from compiling or playing. A draft is allowed to
    teach badly.
*   **Goal 3.** The findings are the same in every host, and they cost little enough to run
    on every edit in the studio.
*   **Goal 4.** The golden presentations get no finding they do not accept on purpose.

Out of scope: anything that needs a model, such as whether a narration matches the picture,
whether a scene shows what its objective asks, or whether a word in a text names an entity
before it is shown.

## 2. Decisions

*   **Decision 1. A pass of its own, with the letter `D`, never an error**
    ([decision record 26](../decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)).
*   **Decision 2. What counts as new.** A thing is new in a scene when it is an entity or a
    relation of the model shown for the first time on every path to that point. A thing
    met before and hidden since is not new again: the viewer met it once. A group frame and
    a shape of a view only are not counted, because they frame or copy what the model holds.
    The relations of one label count once in a scene, and the entities of one component
    revealed in one action count once: a pattern repeated is learned once (Sweller, element
    interactivity). The review counted the seven `covers` lines of the OSI Model as one idea
    used seven times. Refused: counting every appearance, which fired on five of the
    fifteen golden scenes.
*   **Decision 3. The limit is seven, as a warning, and fixed.** Working memory holds about
    four chunks unaided (Cowan, 2001). A diagram stays on screen and takes part of that load
    (Larkin and Simon, 1987), and reveals come one after another, so the viewer can rehearse;
    seven is the number a viewer follows with that support. A limit of four fired on a third
    of the golden scenes, and the review judged none of those real. The limit is
    `NEW_ELEMENTS_LIMIT` of `crates/lcl/src/didactic/mod.rs`. A limit per story, for an
    expert audience (the expertise reversal effect), is not offered yet: it would be a key
    users store, and no golden presentation needs it.
*   **Decision 4. "A symbol used before it is introduced" is "used before it is shown".**
    The language has no formulas yet, so the finding is about what the viewer can see:
    an action on a target not shown (`LCL-D005`), a camera on a target not shown
    (`LCL-D006`), and a connector revealed with a hidden end (`LCL-D007`). An action before a
    `reveal` of the same target later in the same scene is staging and passes: a thing can
    be moved into place, given its state, or lit before it appears. A camera has no such
    allowance, because it has already stopped when the reveal comes. Names of entities in
    free text are not matched: "You" matches "what you asked for". This comes back with
    formulas, whose symbols are exact.
*   **Decision 5. Every path counts.** A target must be shown on every path that reaches
    the action, as a compiler checks that a variable is set on every path, because any
    viewer can take any path. The message adds "on some of the paths that lead here" when it
    is shown on one path and not another. A scene that starts `from-checkpoint` starts from
    what the end of that scene showed, as the player does.
*   **Decision 6. Objectives.** An objective no scene covers is a warning (`LCL-D001`). An
    objective covered only on scenes a viewer may skip is an info (`LCL-D002`): a detour that
    goes deeper is often what the author means. A scene of a story with objectives that
    covers none is an info (`LCL-D003`), after the coherence principle (Mayer). A story with
    no objectives gets no finding about them: a short demonstration is legitimate. A scene
    that covers an objective and shows nothing for it is not reported: nothing links an
    objective to the model, so the pass would guess.
*   **Decision 7. No finding for reduced motion.** Lowering gives every effect a reduced
    form, so a finding could never fire. The unit test
    `every_effect_of_the_language_has_a_reduced_form` of `crates/lcl/src/lowering/mod.rs`
    lowers every effect the schema accepts and fails when one has no form in which nothing
    moves. A finding comes when effects can come from outside the compiler, with motion
    libraries.
*   **Decision 8. One walk over the paths.** The semantic pass, lowering and this pass share
    `walk` of `crates/lcl/src/story.rs`, a fixed point over the scenes with a value for an
    unreached scene, the first, the change a scene makes, and how two paths meet. Refused: a
    third copy of the walk.

## 3. Contracts

*   **Contract 1. The codes.**

    | Code | Severity | Where it points |
    |---|---|---|
    | `LCL-D001` No scene covers an objective | warning | The `id` of the objective |
    | `LCL-D002` An objective is covered on some paths only | info | The `id` of the objective |
    | `LCL-D003` A scene covers no objective | info | The `id` of the scene |
    | `LCL-D004` A scene shows too many new things | warning | The `id` of the scene; the message lists what is new |
    | `LCL-D005` An action acts on something not shown | warning | The target in the action |
    | `LCL-D006` A camera frames something not shown | warning | The target of the zoom or the pan |
    | `LCL-D007` A connector is revealed with a hidden end | warning | The relation in the reveal |

    Each is explained, with an example that a test runs, in
    [the reference of diagnostics](../../reference/diagnostics.md#didactic-lcl-d).
*   **Contract 2. Shown.** A thing is shown after a `reveal` of it or of a group that holds
    it, until a `hide` of it or a `fade` of it to 0. A group is shown when every member is.
    What a `reveal` shows in the same `together`, or in the same list, counts as shown for
    every action of that step. A transition shows nothing by itself: the player keeps what
    is shown across views. A target written `view/name` is the appearance `name`.
*   **Contract 3. No error.** `tools/check_fixtures.py` refuses a code `LCL-D` whose
    severity in `tests/fixtures/codes.json` is `error`.

## 4. Build steps

*   **Build step 1.** The shared walk, with the semantic pass and lowering moved onto it,
    their tests unchanged. Built.
*   **Build step 2.** The pass, its seven codes, fixtures 80 and 81, the tests of
    `crates/lcl/tests/didactic.rs`, and the findings that are true of the existing fixtures.
    Built.
*   **Build step 3.** The golden presentations: the first scene of Kubernetes Internals,
    which showed eight new things, is two scenes; the golden test accepts only the infos a
    presentation names. Built.
*   **Build step 4.** The showroom lists the findings of each story under its tile. Built.

## 5. Verifications

*   **Verification 1.** The cost of the pass on the golden presentations and on a story of
    500 entities and 100 scenes, natively and in WebAssembly, and the growth of the
    WebAssembly module. Run on 2026-12-12
    ([the note](../../verification/2026-12-12-the-didactic-pass.md)).
*   **Verification 2.** The findings on the golden presentations against the review's
    prediction. Run on 2026-12-12: the OSI Model has none; Kubernetes Internals had the
    warning and the info the review predicted, and keeps the info.

## 6. Open questions

*   **Question 1.** A limit of new things per story, for an expert audience. Answered when
    a golden presentation for experts needs it (decision record 7).
*   **Question 2.** A way to accept a warning in a document, after clippy's `expect`.
    Answered the same way.
*   **Question 3.** Symbols of formulas used before they are introduced. Answered with
    milestone 5, when formulas enter a document.

## 7. What the build changed

*   **The first measurement failed its budget and changed the code.** The first version
    read each scene's actions again on every sweep of the walk and held what was seen in
    sets of strings: 31 ms on the story of 500 entities and 100 scenes. Each scene is now
    read once into steps over numbered things, what is seen is held in sets of bits, and new
    things are counted only on the run that reports: 0.43 ms, with the same 110 findings
    ([the note](../../verification/2026-12-12-the-didactic-pass.md)).
*   **A target qualified by its view** was not recognized at first, and gave five false
    findings on the OSI Model. It is the appearance after the slash (contract 2).
